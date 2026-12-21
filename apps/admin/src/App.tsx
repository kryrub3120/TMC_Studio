import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Editor } from "./Editor";
import { Preview } from "./Preview";
import { Forum } from "./Forum";
import { StudioLink } from "./StudioLink";
import { loadDrafts, saveDraft } from "./storage";
import type { Draft, Lang } from "./types";
import {
  COPY,
  LANGS,
  LANG_NAMES,
  createEmptyDraft,
  draftFingerprint,
  duplicateDraft,
  errorMessage,
  filterDrafts,
  newDraftId,
  readStoredLang,
  storeLang,
} from "./site";
import "./shell.css";
import "./dark.css";
import "./tablet.css";
import { BoardDialog } from "./BoardDialog";
import { tools } from "./boardCopy";

const AUTOSAVE_DELAY_MS = 600;

type Tab = "edit" | "forum";
type SaveState = "idle" | "pending" | "saved" | "error";

interface SaveStatus {
  state: SaveState;
  message?: string;
}

function LangSwitch({
  lang,
  onChange,
}: {
  lang: Lang;
  onChange: (lang: Lang) => void;
}) {
  const copy = COPY[lang];
  return (
    <div className="adm-lang" role="group" aria-label={copy.languageLabel}>
      {LANGS.map((code) => (
        <button
          key={code}
          type="button"
          className={`adm-lang-btn${code === lang ? " is-active" : ""}`}
          aria-pressed={code === lang}
          title={LANG_NAMES[code]}
          onClick={() => onChange(code)}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

function Brand({ lang }: { lang: Lang }) {
  const copy = COPY[lang];
  return (
    <div className="adm-brand">
      <span className="adm-brand-mark" aria-hidden="true">
        TMC
      </span>
      <span className="adm-brand-text">
        <span className="adm-brand-name">{copy.appName}</span>
        <span className="adm-brand-sub">{copy.tagline}</span>
      </span>
    </div>
  );
}

export function App() {
  const [lang, setLang] = useState<Lang>(() => readStoredLang());
  const handleLang = useCallback((next: Lang) => {
    setLang(next);
    storeLang(next);
  }, []);

  if (!import.meta.env.DEV && import.meta.env.MODE !== "ipad-preview") {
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
  const [drawing, setDrawing] = useState(false);
  const [dark, setDark] = useState(() => {
    try {
      const theme = localStorage.getItem("tmc-admin-theme");
      return theme
        ? theme === "dark"
        : matchMedia("(prefers-color-scheme: dark)").matches;
    } catch {
      return false;
    }
  });
  useEffect(() => {
    const theme = dark ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("tmc-admin-theme", theme);
    } catch {
      /* session only */
    }
  }, [dark]);
  const [tab, setTab] = useState<Tab>("edit");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [query, setQuery] = useState("");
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
      const created = saveDraft({ ...createEmptyDraft(newDraftId()), kind });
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

  const visibleDrafts = useMemo(
    () => filterDrafts(drafts, query),
    [drafts, query],
  );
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
        <button
          type="button"
          className="adm-btn"
          onClick={() => setDark(!dark)}
        >
          {dark ? "☀ " + t.light : "☾ " + t.dark}
        </button>
        <LangSwitch lang={lang} onChange={onLangChange} />
      </header>

      {tab === "forum" ? (
        <main className="adm-single">
          <Forum lang={lang} />
        </main>
      ) : (
        <div className="adm-workspace">
          <aside className="adm-sidebar" aria-label={copy.list.heading}>
            <div className="adm-sidebar-head">
              <div className="adm-sidebar-title">
                <h2>{copy.list.heading}</h2>
                <span className="adm-count">
                  {visibleDrafts.length}/{drafts.length}
                </span>
              </div>
              <div className="adm-field">
                <label className="adm-label" htmlFor="adm-search">
                  {copy.list.searchLabel}
                </label>
                <input
                  id="adm-search"
                  className="adm-input"
                  type="search"
                  value={query}
                  placeholder={copy.list.searchPlaceholder}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <div className="adm-actions">
                {(["rondo", "throwin"] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    className="adm-btn adm-btn-primary"
                    onClick={() => createDraft(kind)}
                  >
                    + {copy.list.kinds[kind]}
                  </button>
                ))}
                <button
                  type="button"
                  className="adm-btn"
                  onClick={duplicateSelected}
                  disabled={!draft}
                >
                  {copy.list.duplicateButton}
                </button>
              </div>
            </div>
            <div className="adm-list">
              {drafts.length === 0 && (
                <div className="adm-list-empty">
                  <strong>{copy.list.empty}</strong>
                  <span>{copy.list.emptyHint}</span>
                </div>
              )}
              {drafts.length > 0 && visibleDrafts.length === 0 && (
                <div className="adm-list-empty">
                  <strong>{copy.list.noResults}</strong>
                </div>
              )}
              {visibleDrafts.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`adm-item${item.id === selectedId ? " is-active" : ""}`}
                  aria-current={item.id === selectedId ? "true" : undefined}
                  onClick={() => selectDraft(item.id)}
                >
                  <span className="adm-item-title">
                    {item.title.trim() || copy.list.untitled}
                  </span>
                  <span className="adm-item-meta">
                    <span className="adm-chip">
                      {copy.list.kinds[item.kind]}
                    </span>
                    <span
                      className={`adm-chip${item.access === "premium" ? " adm-chip-premium" : ""}`}
                    >
                      {copy.list.access[item.access]}
                    </span>
                    <span className="adm-rev">
                      {copy.list.revisionPrefix} {item.revision}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </aside>
          <main className="adm-editor-area">
            <div className="adm-dev-notice" role="note">
              {copy.devNotice}
            </div>
            {loadError && (
              <div className="adm-alert" role="alert">
                {copy.errors.load}
                {loadError}
              </div>
            )}
            {actionError && (
              <div className="adm-alert" role="alert">
                {actionError}
              </div>
            )}
            <div className="adm-savebar">
              <span
                className={`adm-save-status is-${save.state}`}
                role="status"
                aria-live="polite"
              >
                <span className="adm-dot" aria-hidden="true" />
                {statusText}
              </span>
              {draft && (
                <div className="adm-quick">
                  <button
                    className="adm-btn"
                    onClick={() => {
                      if (flushCurrent()) setDrawing(true);
                    }}
                  >
                    {draft.board ? t.edit : t.draw}
                  </button>
                  <button
                    className="adm-btn adm-btn-primary"
                    onClick={retrySave}
                  >
                    {t.save}
                  </button>
                </div>
              )}
              {drawing && draft && (
                <BoardDialog
                  draft={draft}
                  lang={lang}
                  error={save.message}
                  close={() => setDrawing(false)}
                  save={(board) => {
                    const next = { ...draft, board, projectId: null };
                    if (commitSave(next, ++saveSeq.current)) setDrawing(false);
                  }}
                />
              )}
              {save.state === "error" && draft && (
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={retrySave}
                >
                  {copy.autosave.retry}
                </button>
              )}
            </div>
            {draft ? (
              <div className="adm-editor-stack">
                <details className="adm-studio-strip">
                  <summary>{t.file}</summary>
                  <StudioLink draft={draft} lang={lang} onChange={setDraft} />
                </details>
                <div className="adm-columns">
                  <section
                    className="adm-panel"
                    aria-label={copy.editor.heading}
                  >
                    <header className="adm-panel-head">
                      <h2>{copy.editor.heading}</h2>
                    </header>
                    <div className="adm-panel-body">
                      <Editor draft={draft} lang={lang} onChange={setDraft} />
                    </div>
                  </section>
                  <section
                    className="adm-panel"
                    aria-label={copy.preview.heading}
                  >
                    <header className="adm-panel-head">
                      <h2>{copy.preview.heading}</h2>
                    </header>
                    <div className="adm-panel-body">
                      <Preview draft={draft} lang={lang} />
                    </div>
                  </section>
                </div>
              </div>
            ) : (
              <div className="adm-empty">
                <div className="adm-empty-card">
                  <h2>{copy.emptyState.title}</h2>
                  <p>{copy.emptyState.body}</p>
                  {(["rondo", "throwin"] as const).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      className="adm-btn adm-btn-primary"
                      onClick={() => createDraft(kind)}
                    >
                      + {copy.list.kinds[kind]}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </main>
        </div>
      )}
    </div>
  );
}
