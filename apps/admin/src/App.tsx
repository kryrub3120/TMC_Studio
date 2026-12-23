import { useCallback, useEffect, useRef, useState } from "react";
import { CloudGate } from "./CloudGate";
import { CloudWorkspace } from "./CloudWorkspace";
import {
  Brand,
  LangSwitch,
  WorkspaceLayout,
  useAdminTheme,
} from "./CloudWorkspaceShared";
import { Forum } from "./Forum";
import { loadDrafts, saveDraft } from "./storage";
import { KINDS, type Draft, type Lang } from "./types";
import {
  COPY,
  newDraft,
  draftFingerprint,
  duplicateDraft,
  errorMessage,
  newDraftId,
  readStoredLang,
  storeLang,
} from "./site";
import "./shell.css";
import "./dark.css";
import "./tablet.css";
import { tools } from "./boardCopy";

const AUTOSAVE_DELAY_MS = 600;

const CLOUD_ENABLED = import.meta.env.VITE_ADMIN_CLOUD === "true";
const IPAD_PREVIEW = import.meta.env.MODE === "ipad-preview";

type Tab = "edit" | "forum";
type SaveState = "idle" | "pending" | "saved" | "error";

interface SaveStatus {
  state: SaveState;
  message?: string;
}

export function App() {
  const [lang, setLang] = useState<Lang>(() => readStoredLang());
  const handleLang = useCallback((next: Lang) => {
    setLang(next);
    storeLang(next);
  }, []);

  if (CLOUD_ENABLED && !IPAD_PREVIEW) {
    return (
      <CloudGate lang={lang}>
        {(session, security) => (
          <CloudWorkspace
            key={JSON.stringify([session.userId, session.owner, session.kinds])}
            lang={lang}
            onLangChange={handleLang}
            session={session}
            onOpenSecurity={security.open}
            countDevices={security.countDevices}
          />
        )}
      </CloudGate>
    );
  }

  if (!import.meta.env.DEV && !IPAD_PREVIEW) {
    const copy = COPY[lang];
    return (
      <div className="adm-root" lang={lang}>
        <header className="adm-topbar">
          <Brand lang={lang} />
          <span className="adm-spacer" />
          <LangSwitch lang={lang} onChange={handleLang} />
        </header>
        <main className="adm-locked">
          <section className="adm-locked-card">
            <span className="adm-pill adm-pill-warn">{copy.prodBadge}</span>
            <h1>{copy.prodTitle}</h1>
            <p>{copy.prodBody}</p>
          </section>
        </main>
      </div>
    );
  }

  return <DevWorkspace lang={lang} onLangChange={handleLang} />;
}

function DevWorkspace({
  lang,
  onLangChange,
}: {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
}) {
  const copy = COPY[lang];
  const t = tools[lang];
  const { dark, toggle } = useAdminTheme();
  const [drawing, setDrawing] = useState(false);
  const [tab, setTab] = useState<Tab>("edit");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [save, setSave] = useState<SaveStatus>({ state: "idle" });
  const savedFingerprint = useRef<string | null>(null);
  const saveSeq = useRef(0);
  const loadedRef = useRef(false);

  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    try {
      const stored = loadDrafts();
      const first = stored[0] ?? null;
      setDrafts(stored);
      setSelectedId(first?.id ?? null);
      setDraft(first);
      savedFingerprint.current = first ? draftFingerprint(first) : null;
      setSave({ state: "idle" });
    } catch (error) {
      setLoadError(errorMessage(error));
    }
  }, []);

  const commitSave = useCallback(
    (snapshot: Draft, seq: number) => {
      if (seq !== saveSeq.current) return false;
      try {
        const saved = saveDraft(snapshot);
        if (seq !== saveSeq.current) return;
        savedFingerprint.current = draftFingerprint(saved);
        setDrafts((prev) =>
          prev.some((item) => item.id === saved.id)
            ? prev.map((item) => (item.id === saved.id ? saved : item))
            : [...prev, saved],
        );
        setDraft((current) => {
          if (current?.id === saved.id && drawing) return saved;
          if (!current || current.id !== saved.id) return current;
          return draftFingerprint(current) === draftFingerprint(snapshot)
            ? saved
            : { ...current, revision: saved.revision };
        });
        setSave({ state: "saved" });
        return true;
      } catch (error) {
        if (seq !== saveSeq.current) return;
        setSave({ state: "error", message: errorMessage(error) });
        return false;
      }
    },
    [drawing],
  );

  useEffect(() => {
    if (!draft) return;
    if (draftFingerprint(draft) === savedFingerprint.current) return;
    const seq = ++saveSeq.current;
    setSave({ state: "pending" });
    const timer = window.setTimeout(
      () => commitSave(draft, seq),
      AUTOSAVE_DELAY_MS,
    );
    return () => window.clearTimeout(timer);
  }, [draft, commitSave]);

  const flushCurrent = useCallback(() => {
    if (draft && draftFingerprint(draft) !== savedFingerprint.current) {
      return commitSave(draft, ++saveSeq.current);
    }
    return true;
  }, [draft, commitSave]);

  useEffect(() => {
    const guard = (event: BeforeUnloadEvent) => {
      if (!flushCurrent()) {
        event.preventDefault();
        event.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [flushCurrent]);

  const selectDraft = (id: string) => {
    if (id === selectedId) return;
    if (!flushCurrent()) return;
    saveSeq.current += 1;
    const next = drafts.find((item) => item.id === id) ?? null;
    setSelectedId(next?.id ?? null);
    setDraft(next);
    savedFingerprint.current = next ? draftFingerprint(next) : null;
    setSave({ state: "idle" });
  };

  const createDraft = (kind: Draft["kind"]) => {
    setActionError(null);
    if (!flushCurrent()) return;
    try {
      saveSeq.current += 1;
      const created = saveDraft(newDraft(kind));
      savedFingerprint.current = draftFingerprint(created);
      setDrafts((prev) => [...prev, created]);
      setSelectedId(created.id);
      setDraft(created);
      setSave({ state: "saved" });
      setTab("edit");
    } catch (error) {
      setActionError(`${copy.errors.create}${errorMessage(error)}`);
    }
  };

  const duplicateSelected = () => {
    if (!draft) return;
    setActionError(null);
    if (!flushCurrent()) return;
    try {
      saveSeq.current += 1;
      const cloned = saveDraft(
        duplicateDraft(
          draft,
          newDraftId(),
          copy.list.copySuffix,
          copy.list.untitled,
        ),
      );
      savedFingerprint.current = draftFingerprint(cloned);
      setDrafts((prev) => [...prev, cloned]);
      setSelectedId(cloned.id);
      setDraft(cloned);
      setSave({ state: "saved" });
    } catch (error) {
      setActionError(`${copy.errors.duplicate}${errorMessage(error)}`);
    }
  };

  const retrySave = () => {
    if (!draft) return;
    setSave({ state: "pending" });
    commitSave(draft, ++saveSeq.current);
  };

  const statusText =
    save.state === "error"
      ? `${copy.autosave.errorPrefix}${save.message ?? ""}`
      : copy.autosave[save.state];

  return (
    <div className="adm-root" lang={lang}>
      <header className="adm-topbar">
        <Brand lang={lang} />
        <nav className="adm-tabs" role="tablist" aria-label={copy.tabsLabel}>
          {(["edit", "forum"] as const).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className={`adm-tab${tab === key ? " is-active" : ""}`}
              onClick={() => setTab(key)}
            >
              {copy.tabs[key]}
            </button>
          ))}
        </nav>
        <span className="adm-spacer" />
        <button type="button" className="adm-btn" onClick={toggle}>
          {dark ? "☀ " + t.light : "☾ " + t.dark}
        </button>
        <LangSwitch lang={lang} onChange={onLangChange} />
      </header>

      {tab === "forum" ? (
        <main className="adm-single">
          <Forum lang={lang} />
        </main>
      ) : (
        <WorkspaceLayout
          lang={lang}
          copy={copy}
          drafts={drafts}
          selectedId={selectedId}
          draft={draft}
          notice={copy.devNotice}
          loadError={loadError ? `${copy.errors.load}${loadError}` : null}
          actionError={actionError}
          status={{ state: save.state, text: statusText }}
          retryVisible={save.state === "error" && draft !== null}
          retryLabel={copy.autosave.retry}
          onSelect={selectDraft}
          onCreate={createDraft}
          onDuplicate={duplicateSelected}
          allowedKinds={KINDS}
          onDraftChange={setDraft}
          onManualSave={retrySave}
          drawing={drawing}
          onOpenDrawing={() => {
            if (flushCurrent()) setDrawing(true);
          }}
          onCloseDrawing={() => setDrawing(false)}
          onSaveBoard={(board) => {
            if (!draft) return false;
            const next = { ...draft, board, projectId: null };
            return commitSave(next, ++saveSeq.current);
          }}
          boardError={save.message}
        />
      )}
    </div>
  );
}
