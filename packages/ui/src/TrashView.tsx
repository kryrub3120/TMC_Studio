/** Trash: deleted projects wait here for 7 days. Used by the list under the pitch and by the full library. */

import { useState } from "react";
import { ConfirmModal } from "./ConfirmModal";
import { ProjectPreview, type ProjectItem } from "./ProjectsDrawer";
import { useTranslation } from "./i18n.js";

export const TRASH_DAYS = 7;

export function trashDaysLeft(deletedAt: string, now = Date.now()): number {
  return Math.ceil((new Date(deletedAt).getTime() + TRASH_DAYS * 86_400_000 - now) / 86_400_000);
}

interface TrashViewProps {
  items: ProjectItem[];
  /** The live projects: a session plan draws its picture from them. */
  projects: ProjectItem[];
  onRestore: (id: string) => void;
  onDeleteForever: (ids: string[]) => void;
  onBack: () => void;
  /** A row under the pitch, or a grid in the full library. */
  layout: "row" | "grid";
}

export function TrashView({ items, projects, onRestore, onDeleteForever, onBack, layout }: TrashViewProps) {
  const { t } = useTranslation();
  // The ids that wait for "yes, for good".
  const [asking, setAsking] = useState<string[] | null>(null);
  const button = "h-11 shrink-0 whitespace-nowrap rounded-xl px-3 text-sm font-semibold";

  return (
    <div data-testid="trash-view" className="flex min-w-0 flex-col gap-2.5 text-text">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <button type="button" data-testid="trash-back" onClick={onBack} className={`${button} bg-surface2`}>
          ← {t("projects.title")}
        </button>
        <h2 className="shrink-0 px-1 text-base font-extrabold">{t("projects.trash.title")}</h2>
        <p className="min-w-0 flex-1 text-xs text-muted">{t("projects.trash.note")}</p>
        {items.some((item) => !item.shared) && (
          <button type="button" data-testid="trash-empty" onClick={() => setAsking(items.filter((item) => !item.shared).map((item) => item.id))} className={`${button} bg-surface2 text-red-400`}>
            {t("projects.trash.empty")}
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">{t("projects.trash.isEmpty")}</p>
      ) : (
        <div className={layout === "row" ? "flex min-h-[148px] gap-2.5 overflow-x-auto p-0.5" : "grid grid-cols-2 gap-3 xl:grid-cols-3"}>
          {items.map((item) => {
            const days = trashDaysLeft(item.deletedAt!);
            return (
              <article key={item.id} data-testid="trash-card" className={`min-w-0 self-start overflow-hidden rounded-2xl bg-surface2 ${layout === "row" ? "w-44 shrink-0" : ""}`}>
                <span className="relative block aspect-[16/10] overflow-hidden bg-bg opacity-55">
                  <ProjectPreview project={item} projects={projects} />
                </span>
                <div className="px-2.5 py-1.5">
                  <p className="truncate text-[13px] font-semibold">{item.name}</p>
                  <p className={`text-xs ${days < 3 ? "text-red-400" : "text-muted"}`}>
                    {days <= 1 ? t("projects.trash.lastDay") : t("projects.trash.daysLeft", { count: days })}
                  </p>
                  {item.deletedBy && <p className="truncate text-xs text-muted">{t("projects.trash.deletedBy", { name: item.deletedBy })}</p>}
                  <div className="mt-1.5 flex gap-1.5">
                    <button type="button" data-testid="trash-restore" onClick={() => onRestore(item.id)} className={`${button} flex-1 bg-accent text-bg`}>
                      {t("projects.trash.restore")}
                    </button>
                    {/* A club's work is never removed by one person; it goes after 7 days. */}
                    {!item.shared && <button type="button" data-testid="trash-delete" onClick={() => setAsking([item.id])}
                      aria-label={`${t("projects.trash.forever")}: ${item.name}`} title={t("projects.trash.forever")}
                      className={`${button} flex w-11 items-center justify-center bg-bg !px-0 text-red-400`}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7m4-7v7" />
                      </svg>
                    </button>}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {asking && (
        <ConfirmModal
          isOpen
          title={t("projects.trash.foreverTitle")}
          description={t("projects.trash.foreverText", { count: asking.length })}
          confirmLabel={t("projects.trash.forever")}
          cancelLabel={t("confirm.cancel")}
          danger
          onConfirm={() => { onDeleteForever(asking); setAsking(null); }}
          onCancel={() => setAsking(null)}
        />
      )}
    </div>
  );
}
