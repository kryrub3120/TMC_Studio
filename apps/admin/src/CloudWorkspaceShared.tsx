import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { BoardDocument } from "@tmc/core";
import { BoardDialog } from "./BoardDialog";
import { Editor } from "./Editor";
import { Preview } from "./Preview";
import { StudioLink } from "./StudioLink";
import { tools } from "./boardCopy";
import { COPY, LANG_NAMES, LANGS, filterDrafts, type ShellCopy } from "./site";
import type { Draft, Lang } from "./types";

export function Brand({ lang, tagline }: { lang: Lang; tagline?: string }) {
  const copy = COPY[lang];
  return (
    <div className="adm-brand">
      <span className="adm-brand-mark" aria-hidden="true">
        TMC
      </span>
      <span className="adm-brand-text">
        <span className="adm-brand-name">{copy.appName}</span>
        <span className="adm-brand-sub">{tagline ?? copy.tagline}</span>
      </span>
    </div>
  );
}

export function LangSwitch({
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

export function useAdminTheme() {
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
  return { dark, toggle: () => setDark((value) => !value) };
}

export type WorkspaceSaveState =
  "idle" | "pending" | "saving" | "saved" | "error" | "conflict";

const STATUS_CLASS: Record<WorkspaceSaveState, string> = {
  idle: "idle",
  pending: "pending",
  saving: "pending",
  saved: "saved",
  error: "error",
  conflict: "error",
};

export interface WorkspaceLayoutProps {
  lang: Lang;
  copy: ShellCopy;
  drafts: Draft[];
  selectedId: string | null;
  draft: Draft | null;
  notice: ReactNode;
  loadError: ReactNode;
  actionError: ReactNode;
  status: { state: WorkspaceSaveState; text: string };
  statusActions?: ReactNode;
  retryVisible: boolean;
  retryLabel: string;
  onSelect: (id: string) => void;
  onCreate: (kind: Draft["kind"]) => void;
  onDuplicate: () => void;
  /** Only the cloud workspace deletes drafts. */
  onDelete?: () => void;
  deleteDisabled?: boolean;
  allowedKinds: readonly Draft["kind"][];
  onDraftChange: (next: Draft) => void;
  onManualSave: () => void;
  drawing: boolean;
  onOpenDrawing: () => void;
  onCloseDrawing: () => void;
  onSaveBoard: (
    board: BoardDocument,
  ) => boolean | void | Promise<boolean | void>;
  boardError?: string;
  boardNote?: string;
  emptyBody?: string;
  publishPanel?: ReactNode;
  /** Ids of drafts that are on a public site. */
  publishedIds?: ReadonlySet<string>;
  publishedLabel?: string;
}

/**
 * Shared draft workspace UI used by both the local prototype and the cloud
 * workspace: sidebar list, save bar, board dialog, Studio link, editor and
 * preview. Containers only provide state and async handlers.
 */
export function WorkspaceLayout({
  lang,
  copy,
  drafts,
  selectedId,
  draft,
  notice,
  loadError,
  actionError,
  status,
  statusActions,
  retryVisible,
  retryLabel,
  onSelect,
  onCreate,
  onDuplicate,
  onDelete,
  deleteDisabled,
  allowedKinds,
  onDraftChange,
  onManualSave,
  drawing,
  onOpenDrawing,
  onCloseDrawing,
  onSaveBoard,
  boardError,
  boardNote,
  emptyBody,
  publishPanel,
  publishedIds,
  publishedLabel,
}: WorkspaceLayoutProps) {
  const t = tools[lang];
  const [query, setQuery] = useState("");
  const visibleDrafts = useMemo(
    () => filterDrafts(drafts, query),
    [drafts, query],
  );

  return (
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
            {allowedKinds.map((kind) => (
              <button
                key={kind}
                type="button"
                className="adm-btn adm-btn-primary"
                onClick={() => onCreate(kind)}
              >
                + {copy.list.kinds[kind]}
              </button>
            ))}
            <button
              type="button"
              className="adm-btn"
              onClick={onDuplicate}
              disabled={!draft || !allowedKinds.includes(draft.kind)}
            >
              {copy.list.duplicateButton}
            </button>
            {onDelete && (
              <button
                type="button"
                className="adm-btn"
                onClick={onDelete}
                disabled={!draft || deleteDisabled || publishedIds?.has(draft.id)}
                title={draft && publishedIds?.has(draft.id) ? copy.list.deleteBlocked : undefined}
              >
                {copy.list.deleteButton}
              </button>
            )}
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
              onClick={() => onSelect(item.id)}
            >
              <span className="adm-item-title">
                {item.title.trim() || copy.list.untitled}
              </span>
              <span className="adm-item-meta">
                <span className="adm-chip">{copy.list.kinds[item.kind]}</span>
                <span
                  className={`adm-chip${item.access === "premium" ? " adm-chip-premium" : ""}`}
                >
                  {copy.list.access[item.access]}
                </span>
                {publishedIds?.has(item.id) && (
                  <span className="adm-chip adm-chip-live">{publishedLabel}</span>
                )}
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
          {notice}
        </div>
        {loadError && (
          <div className="adm-alert" role="alert">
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
            className={`adm-save-status is-${STATUS_CLASS[status.state]}`}
            role="status"
            aria-live="polite"
          >
            <span className="adm-dot" aria-hidden="true" />
            {status.text}
          </span>
          {draft && (
            <div className="adm-quick">
              <button className="adm-btn" onClick={onOpenDrawing}>
                {draft.board ? t.edit : t.draw}
              </button>
              <button
                className="adm-btn adm-btn-primary"
                onClick={onManualSave}
              >
                {t.save}
              </button>
            </div>
          )}
          {drawing && draft && (
            <BoardDialog
              draft={draft}
              lang={lang}
              error={boardError}
              note={boardNote}
              close={onCloseDrawing}
              save={async (board) => {
                const result = await onSaveBoard(board);
                if (result !== false) onCloseDrawing();
                return result;
              }}
            />
          )}
          {retryVisible && draft && (
            <button
              type="button"
              className="adm-btn adm-btn-sm"
              onClick={onManualSave}
            >
              {retryLabel}
            </button>
          )}
          {statusActions}
        </div>
        {draft ? (
          <div className="adm-editor-stack">
            {publishPanel}
            <details className="adm-studio-strip">
              <summary>{t.file}</summary>
              <StudioLink draft={draft} lang={lang} onChange={onDraftChange} />
            </details>
            <div className="adm-columns">
              <section className="adm-panel" aria-label={copy.editor.heading}>
                <header className="adm-panel-head">
                  <h2>{copy.editor.heading}</h2>
                </header>
                <div className="adm-panel-body">
                  <Editor draft={draft} lang={lang} onChange={onDraftChange} />
                </div>
              </section>
              <section className="adm-panel" aria-label={copy.preview.heading}>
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
              <p>{emptyBody ?? copy.emptyState.body}</p>
              {allowedKinds.map((kind) => (
                <button
                  key={kind}
                  type="button"
                  className="adm-btn adm-btn-primary"
                  onClick={() => onCreate(kind)}
                >
                  + {copy.list.kinds[kind]}
                </button>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
