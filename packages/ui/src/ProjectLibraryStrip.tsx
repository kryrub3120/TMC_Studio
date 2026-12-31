/**
 * Project library as a horizontal strip under the pitch.
 * The board stays visible; a click shows the project on it, a double click (or tap,
 * or Enter on the shown card) opens it and hides the strip. Right click, long press
 * or "···" opens a radial menu. Folder management, tags and bulk actions stay in the
 * full library (ProjectsDrawer), reached with onExpand.
 */

import { useLayer } from './backStack.js';
import { CloseButton } from "./CloseButton.js";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { ProjectType } from "@tmc/core";
import { ConfirmModal } from "./ConfirmModal";
import { TrashView } from "./TrashView";
import { ProjectPreview, type FolderItem, type ProjectItem } from "./ProjectsDrawer";
import { ProjectBadge, useProjectMeta } from "./ProjectBadge";
import { useTranslation } from "./i18n.js";
import { scrollHorizontalStrip } from "./horizontalWheel.js";

export interface ProjectLibraryStripProps {
  /** The list picked in the left menu: everything, or one kind. */
  section?: "all" | ProjectType;
  onSectionChange?: (section: "all" | ProjectType) => void;
  /** The calendar of session plans, offered beside their list. */
  renderCalendar?: (close: () => void) => ReactNode;
  /** The coming days with a dot where a plan is, above the plans. */
  renderDays?: () => ReactNode;
  /** Opens the exercise fields of the graphic on the pitch. */
  onDescribeBoard?: () => void;
  /** Puts the graphic or drill on the pitch into this training; absent when there is none. */
  onAddToPlan?: (planId: string) => void;
  projects: ProjectItem[];
  folders?: FolderItem[];
  currentProjectId: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  onClose: () => void;
  onExpand: () => void;
  /** Shows the project on the pitch; the strip stays open. */
  onSelectProject: (id: string) => void;
  /** Opens the project and hides the strip. */
  onOpenProject: (id: string) => void;
  /** The full form of an exercise or a session plan. */
  onOpenDetails?: (id: string) => void;
  onCreateProject: (type?: ProjectType, sourceGraphicProjectId?: string) => void;
  onRenameProject: (id: string, name: string) => void;
  onDeleteProject: (id: string) => void;
  /** Projects in Trash; without it there is no Trash button. */
  trash?: ProjectItem[];
  onRestoreProject?: (id: string) => void;
  onDeleteForever?: (ids: string[]) => void;
  onDuplicateProject: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onMoveToFolder: (id: string, folderId: string | null) => void;
  onCreateFolder?: () => void;
  onSignIn: () => void;
}

const TYPES = ["all", "graphic", "exercise", "session"] as const;
const NEW_TYPES = ["graphic", "exercise", "session"] as const;
const WHEEL = 276;
const WHEEL_FOLDERS = 4;
const LONG_PRESS_MS = 500;
const DOUBLE_MS = 500;
const DOUBLE_SLOP = 30;

/** A plan is also found by its date and by the names of its exercises. */
function planText(project: ProjectItem): string {
  const plan = project.sessionPlanDetails;
  if (project.projectType !== "session" || !plan) return "";
  const [year, month, day] = plan.date.split("-");
  return [plan.date, day ? `${day}.${month}.${year}` : "", ...plan.exercises.map((item) => item.name)].join(" ").toLowerCase();
}

const chip = "h-11 shrink-0 whitespace-nowrap rounded-xl px-3 text-sm font-semibold transition-colors";
const chipOff = "bg-surface2 text-text hover:bg-surface2/70";

const ICONS = {
  open: "M5 12h14M13 6l6 6-6 6",
  rename: "M4 20l4-1L20 7l-3-3L5 16z",
  folder: "M3 7V5h6l2 2h10v12H3z",
  copy: "M8 8h13v13H8zM15 5V3H3v12h2",
  star: "M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3-5.6-3.1-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z",
  del: "M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7m4-7v7",
  back: "M19 12H5M11 6l-6 6 6 6",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  details: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h3",
  none: "M5 5l14 14M19 5 5 19",
  more: "M3 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M17 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
};

function Icon({ d, filled = false, size = 22 }: { d: string; filled?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke={filled ? "none" : "currentColor"} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const SHORTCUT_SECTIONS: Record<string, ProjectType> = { "1": "graphic", "2": "exercise", "3": "session" };
const tile = "flex w-40 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-accent/60 bg-accent/10 px-2 text-sm font-bold text-accent hover:bg-accent/20 xl:w-44";

type Menu = { id: string; x: number; y: number; view: "main" | "folder" | "rename"; page: number };
type WheelItem = { label: string; icon: string; run: () => void; tone?: "danger" | "active" };

export function ProjectLibraryStrip({
  section,
  onSectionChange,
  renderCalendar,
  renderDays,
  onDescribeBoard,
  onAddToPlan,
  projects,
  folders = [],
  currentProjectId,
  isAuthenticated,
  isLoading,
  onClose,
  onExpand,
  onSelectProject,
  onOpenProject,
  onOpenDetails,
  onCreateProject,
  onRenameProject,
  onDeleteProject,
  trash,
  onRestoreProject,
  onDeleteForever,
  onDuplicateProject,
  onToggleFavorite,
  onMoveToFolder,
  onCreateFolder,
  onSignIn,
}: ProjectLibraryStripProps) {
  const { t, language } = useTranslation();
  const meta = useProjectMeta();
  // A plan is picked by its day, so its card leads with the date.
  const subtitle = (project: ProjectItem) => {
    const plan = project.projectType === "session" ? project.sessionPlanDetails : undefined;
    if (!plan?.date) return meta(project);
    const [year, month, day] = plan.date.split("-").map(Number);
    const minutes = plan.exercises.reduce((sum, item) => sum + item.durationMinutes, 0);
    const date = new Date(year, month - 1, day).toLocaleDateString(language, { weekday: "short", day: "numeric", month: "numeric" });
    return minutes ? `${date} · ${minutes} min` : date;
  };
  const [ownType, setOwnType] = useState<"all" | ProjectType>(section ?? "all");
  const type = section ?? ownType;
  const setType = (next: "all" | ProjectType) => { setOwnType(next); onSectionChange?.(next); };
  const [calendar, setCalendar] = useState(false);
  const [inTrash, setInTrash] = useState(false);
  const [folderId, setFolderId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [name, setName] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const press = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);
  const longPressed = useRef(false);
  // Where and when the last card click was. The second click of a pair opens that
  // project even if saving has meanwhile moved another card under the pointer.
  const lastClick = useRef<{ id: string; x: number; y: number; at: number } | null>(null);
  const wheelRef = useRef<HTMLDivElement>(null);
  // HTML5 drag competes with the long press on touch screens.
  const [finePointer] = useState(() => typeof window !== "undefined" && window.matchMedia?.("(pointer: fine)").matches);

  useEffect(() => {
    setFolderId(null);
    setQuery("");
    setCreating(false);
    setCalendar(false);
    setInTrash(false);
  }, [type]);

  const search = query.trim().toLowerCase();
  const rank = (project: ProjectItem) => (project.isPinned ? 2 : 0) + (project.isFavorite ? 1 : 0);
  const shown = projects
    .filter((project) =>
      (type === "all" || (project.projectType ?? "graphic") === type) &&
      (!folderId || project.folderId === folderId) &&
      (!search ||
        project.name.toLowerCase().includes(search) ||
        project.description?.toLowerCase().includes(search) ||
        project.tags?.some((tag) => tag.toLowerCase().includes(search)) ||
        planText(project).includes(search)))
    .sort((a, b) => rank(b) - rank(a) || new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  const current = projects.find((project) => project.id === currentProjectId);
  const create = (next: ProjectType) => {
    setCreating(false);
    // A new exercise starts from the graphic on the pitch, as in the full library.
    onCreateProject(next, next === "exercise" && current && (current.projectType ?? "graphic") === "graphic" ? current.id : undefined);
  };

  // While a list is open: 1 2 3 switch it, N makes a new one, K shows the calendar.
  const shortcut = useRef<(key: string) => boolean>(() => false);
  shortcut.current = (key) => {
    if (SHORTCUT_SECTIONS[key]) setType(SHORTCUT_SECTIONS[key]);
    else if (key === "n") { if (type === "all") setCreating(true); else create(type); }
    else if (key === "k" && type === "session" && renderCalendar) setCalendar((open) => !open);
    else if (key === "escape" && calendar) setCalendar(false);
    else return false;
    return true;
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.repeat) return;
      if ((event.target as HTMLElement).closest?.('input, textarea, select, [contenteditable="true"]')) return;
      if (document.querySelector('[aria-modal="true"], [role="menu"]')) return;
      if (!shortcut.current(event.key.toLowerCase())) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  const openMenu = useCallback((id: string, x: number, y: number) => {
    const half = WHEEL / 2 + 4;
    const clamp = (value: number, max: number) => Math.max(half, Math.min(max - half, value));
    setMenu({ id, x: clamp(x, window.innerWidth), y: clamp(y, window.innerHeight), view: "main", page: 0 });
  }, []);

  const cancelPress = () => {
    if (press.current) clearTimeout(press.current.timer);
    press.current = null;
  };
  useEffect(() => cancelPress, []);

  const target = menu ? projects.find((project) => project.id === menu.id) : undefined;
  const close = () => setMenu(null);
  useLayer(Boolean(target), close);

  // While the menu is open, its keys must not reach the board (Delete, arrows, Escape).
  const open = Boolean(target);
  const renaming = menu?.view === "rename";
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setMenu(null);
      } else if (!renaming && !["Tab", "Enter", " "].includes(event.key)) {
        event.stopPropagation();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, renaming]);
  useLayoutEffect(() => {
    wheelRef.current?.querySelector("button")?.focus();
  }, [menu?.id, menu?.view, menu?.page]);

  const saveName = () => {
    const next = name.trim();
    if (target && next && next !== target.name) onRenameProject(target.id, next);
    close();
  };

  const wheelItems = (): WheelItem[] => {
    if (!menu || !target) return [];
    if (menu.view === "folder") {
      const pages = Math.max(1, Math.ceil(folders.length / WHEEL_FOLDERS));
      const move = (id: string | null) => () => { onMoveToFolder(target.id, id); close(); };
      return [
        ...folders.slice(menu.page * WHEEL_FOLDERS, (menu.page + 1) * WHEEL_FOLDERS).map((folder): WheelItem => ({
          label: folder.name, icon: ICONS.folder, run: move(folder.id), tone: target.folderId === folder.id ? "active" : undefined,
        })),
        { label: t("projects.noFolder"), icon: ICONS.none, run: move(null), tone: target.folderId ? undefined : "active" },
        ...(pages > 1 ? [{ label: t("projects.strip.more"), icon: ICONS.more, run: () => setMenu({ ...menu, page: (menu.page + 1) % pages }) }] : []),
        { label: t("projects.back"), icon: ICONS.back, run: () => setMenu({ ...menu, view: "main" }) },
      ];
    }
    return [
      { label: t("projects.strip.open"), icon: ICONS.open, run: () => { close(); onOpenProject(target.id); }, tone: "active" },
      { label: t("projects.strip.rename"), icon: ICONS.rename, run: () => { setName(target.name); setMenu({ ...menu, view: "rename" }); } },
      { label: t("projects.folder"), icon: ICONS.folder, run: () => setMenu({ ...menu, view: "folder", page: 0 }) },
      { label: t("projects.delete"), icon: ICONS.del, run: () => { close(); setDeleteId(target.id); }, tone: "danger" },
      { label: t("projects.duplicate"), icon: ICONS.copy, run: () => { close(); onDuplicateProject(target.id); } },
      { label: t(target.isFavorite ? "projects.strip.unfavorite" : "projects.strip.favorite"), icon: ICONS.star, run: () => { close(); onToggleFavorite(target.id); } },
      ...(onOpenDetails && (target.projectType === "exercise" || target.projectType === "session")
        ? [{ label: t("projects.details"), icon: ICONS.details, run: () => { close(); onOpenDetails(target.id); } }]
        : []),
    ];
  };
  const items = wheelItems();

  if (inTrash && trash && onRestoreProject && onDeleteForever) return (
    <section data-testid="library-strip" aria-label={t("projects.trash.title")}
      className="relative min-w-0 shrink-0 border-t border-border bg-surface p-2.5">
      <TrashView layout="row" items={trash} projects={projects} onRestore={onRestoreProject}
        onDeleteForever={onDeleteForever} onBack={() => setInTrash(false)} />
    </section>
  );

  return (
    <section data-tour="projects-panel" data-testid="library-strip" aria-label={t("projects.title")}
      className="relative flex min-w-0 shrink-0 flex-col gap-2.5 border-t border-border bg-surface p-2.5 text-text">
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto [scrollbar-width:none]" onWheel={scrollHorizontalStrip}>
          {type === "all" ? TYPES.map((next) => (
            <button key={next} type="button" data-testid={`library-type-${next}`} aria-pressed={type === next} onClick={() => setType(next)}
              className={`${chip} ${type === next ? "bg-text text-bg" : chipOff}`}>
              {t(`projects.type.${next}`)}
            </button>
          )) : <h2 className="shrink-0 px-1 text-base font-extrabold">{t(type === "session" ? "projects.strip.mySessions" : `projects.strip.section.${type}`)}</h2>}
          <span className="mx-0.5 h-7 w-px shrink-0 bg-border" />
          {folders.map((folder) => (
            <button key={folder.id} type="button" data-testid="library-folder" aria-pressed={folderId === folder.id}
              onClick={() => setFolderId(folderId === folder.id ? null : folder.id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const id = event.dataTransfer.getData("application/x-tmc-project");
                if (id) onMoveToFolder(id, folder.id);
              }}
              className={`${chip} flex items-center gap-2 ${folderId === folder.id ? "bg-accent/20 text-text ring-2 ring-inset ring-accent" : chipOff}`}>
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: folder.color }} />
              {folder.name}
            </button>
          ))}
          {onCreateFolder && isAuthenticated && (
            <button type="button" onClick={onCreateFolder} aria-label={t("projects.newFolder")} title={t("projects.newFolder")} className={`${chip} ${chipOff} w-11`}>
              +
            </button>
          )}
        </div>
        <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label={t("projects.search")}
          placeholder={type === "session" ? t("projects.strip.searchSessions") : t("projects.search")}
          className={`h-11 shrink-0 rounded-xl border border-border bg-bg px-3 text-base text-text outline-none placeholder:text-muted focus:border-accent xl:w-52 ${type === "session" ? "w-52" : "w-28"}`} />
        {type === "session" && renderCalendar && (
          <button type="button" data-testid="library-calendar" aria-expanded={calendar} onClick={() => setCalendar(!calendar)}
            className={`${chip} ${chipOff} flex items-center gap-2 ${calendar ? "ring-2 ring-inset ring-accent" : ""}`}>
            <Icon d={ICONS.calendar} size={18} />
            {t("projects.strip.wholeMonth")}
          </button>
        )}
        <button type="button" data-testid="library-expand" onClick={onExpand} aria-label={t("projects.strip.all")} title={t("projects.strip.all")}
          className={`${chip} ${chipOff} flex w-11 items-center justify-center !px-0`}>
          <Icon d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
        </button>
        <CloseButton data-testid="library-close" onClick={onClose} aria-label={t("projects.close")} />
      </div>

      {calendar && type === "session" && renderCalendar && (
        <div role="dialog" aria-label={t("projects.strip.calendar")} data-testid="library-calendar-panel"
          className="absolute bottom-full right-3 z-50 mb-2 w-[340px] max-w-[calc(100vw-24px)] rounded-3xl border border-border bg-surface p-3 shadow-2xl">
          {renderCalendar(() => setCalendar(false))}
        </div>
      )}

      {type === "session" && renderDays?.()}

      <div className="flex min-h-[148px] gap-2.5 overflow-x-auto p-0.5 [scrollbar-width:thin]" onWheel={scrollHorizontalStrip}>
          {creating && type === "all" ? (
            <div className={`${tile} !gap-1.5 !bg-surface2/40 py-2`}>
              {NEW_TYPES.map((next) => (
                <button key={next} type="button" data-testid={`create-${next}-project`} onClick={() => create(next)} className="h-11 w-full rounded-xl bg-accent text-sm font-bold text-bg">
                  + {t(`projects.type.${next}`)}
                </button>
              ))}
            </div>
          ) : (
            <button type="button" data-testid="library-new" aria-expanded={type === "all" ? creating : undefined} className={tile}
              onClick={() => type === "all" ? setCreating(true) : create(type)}>
              + {t(`projects.strip.newOf.${type}`)}
            </button>
          )}
          {trash && isAuthenticated && !(creating && type === "all") && (
            <button type="button" data-testid="library-trash-open" onClick={() => setInTrash(true)}
              className="flex w-20 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-border bg-surface2/40 px-1 text-sm font-bold text-muted hover:text-text">
              <Icon d={ICONS.del} />
              {t("projects.trash.title")}
              {trash.length > 0 && <span className="rounded-full bg-surface2 px-2 text-xs text-text">{trash.length}</span>}
            </button>
          )}
          {type === "exercise" && onDescribeBoard && (current?.projectType ?? "graphic") === "graphic" && (
            <button type="button" data-testid="library-describe" className={`${tile} !border-border !bg-surface2 !text-text`} onClick={onDescribeBoard}>
              {t("projects.strip.describeBoard")}
            </button>
          )}
          {shown.map((project) => {
            const current = project.id === currentProjectId;
            return (
              <article key={project.id} data-testid="library-card" draggable={finePointer}
                onDragStart={(event) => event.dataTransfer.setData("application/x-tmc-project", project.id)}
                onContextMenu={(event) => { event.preventDefault(); cancelPress(); openMenu(project.id, event.clientX, event.clientY); }}
                onPointerDown={(event) => {
                  longPressed.current = false;
                  if (event.pointerType === "mouse") return;
                  const { clientX: x, clientY: y } = event;
                  cancelPress();
                  press.current = { x, y, timer: setTimeout(() => { longPressed.current = true; openMenu(project.id, x, y); }, LONG_PRESS_MS) };
                }}
                onPointerMove={(event) => {
                  if (press.current && Math.hypot(event.clientX - press.current.x, event.clientY - press.current.y) > 8) cancelPress();
                }}
                onPointerUp={cancelPress}
                onPointerCancel={cancelPress}
                className={`relative w-40 shrink-0 touch-manipulation self-start select-none overflow-hidden rounded-2xl bg-surface2 [-webkit-touch-callout:none] xl:w-44 ${current ? "outline outline-[3px] -outline-offset-[3px] outline-accent" : ""}`}>
                <button type="button" aria-current={current || undefined} className="block w-full text-left"
                  onClick={(event) => {
                    if (longPressed.current) { longPressed.current = false; return; }
                    const { clientX: x, clientY: y, detail, timeStamp: at } = event;
                    // Enter or Space: show first, open when it is already shown.
                    if (detail === 0) return current ? onOpenProject(project.id) : onSelectProject(project.id);
                    const last = lastClick.current;
                    if (last && at - last.at < DOUBLE_MS && Math.hypot(x - last.x, y - last.y) < DOUBLE_SLOP) {
                      lastClick.current = null;
                      return onOpenProject(last.id);
                    }
                    lastClick.current = { id: project.id, x, y, at };
                    onSelectProject(project.id);
                  }}>
                  <span className="pointer-events-none relative block aspect-[16/10] overflow-hidden bg-bg">
                    <ProjectPreview project={project} projects={projects} />
                    <ProjectBadge project={project} className="absolute left-1.5 top-1.5" />
                    {current && (
                      <span data-testid="library-open-hint" className="absolute bottom-1 left-1 right-12 rounded-lg bg-bg/90 px-1.5 py-1 text-center text-xs font-bold leading-tight text-text">
                        {t(finePointer ? "projects.strip.openHintMouse" : "projects.strip.openHintTouch")}
                      </span>
                    )}
                  </span>
                  <span className="block px-2.5 py-1.5">
                    <span className="block truncate text-[13px] font-semibold">{project.name}</span>
                    <span className="block min-h-4 truncate text-xs text-muted">
                      {project.isFavorite ? "★ " : ""}{project.isPinned ? "📌 " : ""}{subtitle(project)}
                    </span>
                  </span>
                </button>
                {onAddToPlan && project.projectType === "session" && (
                  <button type="button" data-testid="library-add-graphic" onClick={() => onAddToPlan(project.id)}
                    className="min-h-11 w-full border-t border-border px-2 text-xs font-bold text-accent hover:bg-accent/10">
                    {t("projects.strip.addGraphic")}
                  </button>
                )}
                <button type="button" aria-label={t("projects.projectActions", { name: project.name })} aria-haspopup="menu"
                  onClick={(event) => {
                    const box = event.currentTarget.getBoundingClientRect();
                    openMenu(project.id, box.left + box.width / 2, box.top + box.height / 2);
                  }}
                  className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-bg/90"><Icon d={ICONS.more} filled size={18} /></span>
                </button>
                {current && (
                  <span className="pointer-events-none absolute inset-x-0 top-0 aspect-[16/10]">
                    <button type="button" data-testid="library-trash" aria-label={`${t("projects.delete")}: ${project.name}`}
                      onClick={() => setDeleteId(project.id)}
                      className="pointer-events-auto absolute bottom-0 right-0 flex h-11 w-11 items-center justify-center">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-600 text-white"><Icon d={ICONS.del} size={18} /></span>
                    </button>
                  </span>
                )}
              </article>
            );
          })}
          {shown.length === 0 && (
        <div className="flex min-w-0 flex-1 items-center justify-center gap-4 text-sm text-muted">
          {!isAuthenticated ? (
            <>
              <span>{t("projects.authRequired")}</span>
              <button type="button" onClick={onSignIn} className={`${chip} ${chipOff}`}>{t("projects.signIn")}</button>
            </>
          ) : isLoading ? (
            <span role="status">{t("projects.strip.loading")}</span>
          ) : !search && !folderId ? (
            <span>{t("projects.createFirst")}</span>
          ) : (
            <>
              <span>{t("projects.strip.noMatch")}</span>
              <button type="button" onClick={() => { setType("all"); setFolderId(null); setQuery(""); }} className={`${chip} ${chipOff}`}>
                {t("projects.strip.showAll")}
              </button>
            </>
          )}
        </div>
          )}
      </div>

      {menu && target && (
        <>
          <div className="fixed inset-0 z-[60] bg-black/40" onClick={close} onContextMenu={(event) => { event.preventDefault(); close(); }} />
          {menu.view === "rename" ? (
            <form className="fixed z-[61] flex w-[min(420px,calc(100vw-16px))] -translate-y-1/2 gap-2 rounded-full border border-accent bg-surface p-2 shadow-2xl"
              style={{ left: Math.max(8, Math.min(window.innerWidth - 428, menu.x - 210)), top: menu.y }}
              onSubmit={(event) => { event.preventDefault(); saveName(); }}>
              <input autoFocus value={name} onChange={(event) => setName(event.target.value)} maxLength={120} aria-label={t("projects.projectName")}
                className="h-12 min-w-0 flex-1 rounded-full border border-border bg-bg px-4 text-base font-semibold text-text outline-none" />
              <button type="submit" className="h-12 rounded-full bg-accent px-5 text-sm font-bold text-bg">{t("projects.done")}</button>
            </form>
          ) : (
            <div ref={wheelRef} role="menu" data-testid="library-wheel" aria-label={t("projects.projectActions", { name: target.name })}
              className="fixed z-[61] rounded-full border border-accent/60 bg-surface shadow-2xl"
              style={{ width: WHEEL, height: WHEEL, left: menu.x - WHEEL / 2, top: menu.y - WHEEL / 2 }}>
              <span className="pointer-events-none absolute left-1/2 top-1/2 w-[86px] -translate-x-1/2 -translate-y-1/2 truncate text-center text-xs font-semibold text-muted">
                {target.name}
              </span>
              {items.map((item, index) => {
                const angle = (index * 2 * Math.PI) / items.length;
                return (
                  <button key={item.label + index} type="button" role="menuitem" onClick={item.run}
                    className="absolute flex h-[68px] w-20 flex-col items-center justify-center gap-0.5 text-xs font-semibold"
                    style={{ left: WHEEL / 2 - 41 + 94 * Math.sin(angle), top: WHEEL / 2 - 35 - 94 * Math.cos(angle) }}>
                    <span className={`flex h-[46px] w-[46px] items-center justify-center rounded-full ${item.tone === "danger" ? "bg-red-600 text-white" : item.tone === "active" ? "bg-accent text-bg" : "bg-surface2 text-accent"}`}>
                      <Icon d={item.icon} />
                    </span>
                    <span className="max-w-full truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {deleteId && (
        <ConfirmModal
          isOpen
          title={t("projects.deleteTitle", { name: projects.find((project) => project.id === deleteId)?.name ?? "" })}
          description={t("projects.deleteDescription")}
          confirmLabel={t("projects.delete")}
          cancelLabel={t("confirm.cancel")}
          danger
          onConfirm={() => { onDeleteProject(deleteId); setDeleteId(null); }}
          onCancel={() => setDeleteId(null)}
        />
      )}
    </section>
  );
}
