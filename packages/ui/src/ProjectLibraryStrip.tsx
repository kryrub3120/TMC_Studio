/**
 * Project library as a horizontal strip under the pitch.
 * The board stays visible; a click shows the project on it. Right click, long press
 * or "···" opens a radial menu. Folder management, tags and bulk actions stay in the
 * full library (ProjectsDrawer), reached with onExpand.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { ProjectType } from "@tmc/core";
import { ConfirmModal } from "./ConfirmModal";
import { ProjectPreview, type FolderItem, type ProjectItem } from "./ProjectsDrawer";
import { ProjectBadge, useProjectMeta } from "./ProjectBadge";
import { useTranslation } from "./i18n.js";
import { useLayer } from "./backStack.js";
import { scrollHorizontalStrip } from "./horizontalWheel.js";

export interface ProjectLibraryStripProps {
  /** What the list shows; the left menu or the chips choose it. */
  type: "all" | ProjectType;
  onType: (type: "all" | ProjectType) => void;
  /** Chips for the type, where there is no left menu. */
  chooseType?: boolean;
  /** Calendar of the plan list. `showDay` narrows the list to one day. */
  renderCalendar?: (showDay: (date: string) => void) => ReactNode;
  /** The exercise fields of the board that is open. */
  onDescribeBoard?: () => void;
  projects: ProjectItem[];
  folders?: FolderItem[];
  currentProjectId: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  onClose: () => void;
  onExpand: () => void;
  onSelectProject: (id: string) => void;
  /** The full form of an exercise or a session plan. */
  onOpenDetails?: (id: string) => void;
  onCreateProject: (type?: ProjectType, sourceGraphicProjectId?: string) => void;
  onRenameProject: (id: string, name: string) => void;
  onDeleteProject: (id: string) => void;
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

type Menu = { id: string; x: number; y: number; view: "main" | "folder" | "rename"; page: number };
type WheelItem = { label: string; icon: string; run: () => void; tone?: "danger" | "active" };

/** Local calendar day, the form a plan stores it in. */
const dayValue = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
const planDay = (project: ProjectItem) =>
  project.sessionPlanDetails?.date ?? project.document?.sessionPlanDetails?.date ?? "";
const atNoon = (day: string) => new Date(`${day}T12:00:00`);

export function ProjectLibraryStrip({
  type,
  onType,
  chooseType = true,
  renderCalendar,
  onDescribeBoard,
  projects,
  folders = [],
  currentProjectId,
  isAuthenticated,
  isLoading,
  onClose,
  onExpand,
  onSelectProject,
  onOpenDetails,
  onCreateProject,
  onRenameProject,
  onDeleteProject,
  onDuplicateProject,
  onToggleFavorite,
  onMoveToFolder,
  onCreateFolder,
  onSignIn,
}: ProjectLibraryStripProps) {
  const { t, language } = useTranslation();
  const meta = useProjectMeta();
  const [day, setDay] = useState<string | null>(null);
  const [calendar, setCalendar] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const [folderId, setFolderId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [menu, setMenu] = useState<Menu | null>(null);
  const [name, setName] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const press = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);
  const longPressed = useRef(false);
  const wheelRef = useRef<HTMLDivElement>(null);
  // HTML5 drag competes with the long press on touch screens.
  const [canDrag] = useState(() => typeof window !== "undefined" && window.matchMedia?.("(pointer: fine)").matches);

  useEffect(() => {
    setFolderId(null);
    setQuery("");
    setDay(null);
    setCalendar(false);
  }, [type]);

  const today = dayValue(new Date());
  const tomorrow = dayValue(new Date(Date.now() + 86_400_000));
  const search = query.trim().toLowerCase();
  const matches = (project: ProjectItem) => {
    const date = project.projectType === "session" ? planDay(project) : "";
    const exercise = project.exerciseDetails;
    return [
      project.name, project.description, ...(project.tags ?? []),
      exercise?.category, exercise?.objective, exercise?.sourceDrillCode,
      ...(project.sessionPlanDetails?.exercises.map((item) => item.name) ?? []),
      date && atNoon(date).toLocaleDateString(language, { weekday: "long", day: "numeric", month: "long" }),
      date && atNoon(date).toLocaleDateString(language, { day: "2-digit", month: "2-digit", year: "numeric" }),
    ].some((text) => text?.toLowerCase().includes(search));
  };
  const rank = (project: ProjectItem) => (project.isPinned ? 2 : 0) + (project.isFavorite ? 1 : 0);
  // Plans go by their day: the coming ones from the nearest, then the past from the newest, undated last.
  const byDay = (a: string, b: string) => {
    const group = (date: string) => (!date ? 2 : date >= today ? 0 : 1);
    return group(a) - group(b) || (group(a) === 0 ? a.localeCompare(b) : b.localeCompare(a));
  };
  const shown = projects
    .filter((project) =>
      (type === "all" || (project.projectType ?? "graphic") === type) &&
      (!folderId || project.folderId === folderId) &&
      (!day || planDay(project) === day) &&
      (!search || matches(project)))
    .sort((a, b) => (type === "session" ? byDay(planDay(a), planDay(b)) : rank(b) - rank(a))
      || new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  const cardMeta = (project: ProjectItem) => {
    const date = project.projectType === "session" ? planDay(project) : "";
    if (!date) return meta(project);
    const relative = date === today ? `${t("boardRail.today")}, ` : date === tomorrow ? `${t("boardRail.tomorrow")}, ` : "";
    const minutes = (project.sessionPlanDetails?.exercises ?? []).reduce((sum, item) => sum + item.durationMinutes, 0);
    const label = atNoon(date).toLocaleDateString(language, { weekday: "short", day: "numeric", month: "numeric" });
    return `${relative}${label} · ${minutes} min`;
  };

  const create = useCallback((next: ProjectType) => {
    const current = projects.find((project) => project.id === currentProjectId);
    setCalendar(false);
    // A new exercise starts from the graphic on the pitch, as in the full library.
    onCreateProject(next, next === "exercise" && current && (current.projectType ?? "graphic") === "graphic" ? current.id : undefined);
  }, [projects, currentProjectId, onCreateProject]);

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
      { label: t("projects.strip.open"), icon: ICONS.open, run: () => { close(); onSelectProject(target.id); }, tone: "active" },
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

  // Keys of the open list. They stop here: the same ones pick formations and tools on the board.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || open || deleteId) return;
      const element = event.target as HTMLElement;
      const handle = () => { event.preventDefault(); event.stopPropagation(); };
      if (calendar && event.key === "Escape") { handle(); setCalendar(false); return; }
      if (element.closest?.("input, textarea, select")) return;
      if (!calendar && document.querySelector('[role="dialog"], [role="menu"]')) return;
      const picked = { Digit1: "graphic", Digit2: "exercise", Digit3: "session" }[event.code] as ProjectType | undefined;
      if (picked) { handle(); onType(picked); }
      else if (event.code === "KeyN" && type !== "all") { handle(); create(type); }
      else if (event.code === "KeyK" && type === "session" && renderCalendar) { handle(); setCalendar((value) => !value); }
      else if ((event.key === "ArrowLeft" || event.key === "ArrowRight") && rootRef.current?.contains(element)) {
        const all = [...rootRef.current.querySelectorAll<HTMLElement>("[data-lib]")];
        const from = all.indexOf(element);
        if (from < 0) return;
        handle();
        all[from + (event.key === "ArrowLeft" ? -1 : 1)]?.focus();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, deleteId, calendar, type, onType, create, renderCalendar]);

  // Back closes the list, then whatever is open over it. Escape is handled here and in the app shell.
  useLayer(true, onClose);
  useLayer(calendar, () => setCalendar(false));

  const newTypes = type === "all" ? NEW_TYPES : [type];

  return (
    <section ref={rootRef} data-tour="projects-panel" data-testid="library-strip" aria-label={t("projects.title")}
      className="relative flex min-w-0 shrink-0 flex-col gap-2.5 border-t border-border bg-surface p-2.5 text-text">
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto [scrollbar-width:none]" onWheel={scrollHorizontalStrip}>
          {chooseType ? TYPES.map((next) => (
            <button key={next} type="button" data-testid={`library-type-${next}`} aria-pressed={type === next} onClick={() => onType(next)}
              className={`${chip} ${type === next ? "bg-text text-bg" : chipOff}`}>
              {t(`projects.type.${next}`)}
            </button>
          )) : (
            <h2 data-testid="library-title" data-type={type} className="shrink-0 px-1.5 text-base font-extrabold">
              {t(type === "all" ? "boardRail.library" : `boardRail.menu.${type}`)}
            </h2>
          )}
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
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("projects.search")} aria-label={t("projects.search")}
          className="h-11 w-28 shrink-0 rounded-xl border border-border bg-bg px-3 text-base text-text outline-none placeholder:text-muted focus:border-accent xl:w-52" />
        {type === "session" && renderCalendar && (
          <button type="button" data-testid="library-calendar" aria-expanded={calendar} onClick={() => setCalendar(!calendar)}
            className={`${chip} ${calendar ? "bg-accent/20 text-text ring-2 ring-inset ring-accent" : chipOff} flex items-center gap-2`}>
            <Icon d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5" size={18} />
            {t("boardRail.calendar")}
          </button>
        )}
        <button type="button" data-testid="library-expand" onClick={onExpand} aria-label={t("projects.strip.all")} title={t("projects.strip.all")}
          className={`${chip} ${chipOff} flex w-11 items-center justify-center !px-0`}>
          <Icon d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
        </button>
        <button type="button" data-testid="library-close" onClick={onClose} aria-label={t("projects.close")}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface2">
          <Icon d={ICONS.none} />
        </button>
      </div>

      {calendar && renderCalendar && (
        <div role="dialog" aria-label={t("boardRail.calendar")} className="absolute bottom-full right-2 z-50 mb-2 flex w-[350px] flex-col gap-2 rounded-3xl border border-border bg-surface p-3 shadow-2xl">
          {renderCalendar((date) => { setDay(date); setCalendar(false); })}
        </div>
      )}

      <div className="flex min-h-[148px] gap-2.5 overflow-x-auto p-0.5 [scrollbar-width:thin]" onWheel={scrollHorizontalStrip}>
          <div className="sticky left-0 z-10 flex w-40 shrink-0 flex-col gap-1.5 bg-surface xl:w-44">
            {newTypes.map((next) => (
              <button key={next} type="button" data-lib data-testid={`create-${next}-project`} onClick={() => create(next)}
                className="min-h-11 flex-1 rounded-2xl border-2 border-dashed border-accent bg-accent/10 px-2 text-sm font-extrabold text-accent">
                + {t(`projects.strip.create.${next}`)}
              </button>
            ))}
            {type === "exercise" && onDescribeBoard && (
              <button type="button" data-lib data-testid="library-describe-board" onClick={onDescribeBoard} className={`${chip} ${chipOff}`}>
                {t("projects.strip.describeBoard")}
              </button>
            )}
          </div>
          {shown.map((project) => {
            const current = project.id === currentProjectId;
            return (
              <article key={project.id} data-testid="library-card" draggable={canDrag}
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
                className={`relative w-40 shrink-0 select-none overflow-hidden rounded-2xl bg-surface2 [-webkit-touch-callout:none] xl:w-44 ${current ? "outline outline-[3px] -outline-offset-[3px] outline-accent" : ""}`}>
                <button type="button" data-lib aria-current={current || undefined} className="block w-full text-left"
                  onClick={() => {
                    if (longPressed.current) { longPressed.current = false; return; }
                    onSelectProject(project.id);
                  }}>
                  <span className="pointer-events-none relative block aspect-[16/10] overflow-hidden bg-bg">
                    <ProjectPreview project={project} projects={projects} />
                    <ProjectBadge project={project} className="absolute left-1.5 top-1.5" />
                  </span>
                  <span className="block px-2.5 py-1.5">
                    <span className="block truncate text-[13px] font-semibold">{project.name}</span>
                    <span className="block min-h-4 truncate text-xs text-muted">
                      {project.isFavorite ? "★ " : ""}{project.isPinned ? "📌 " : ""}{cardMeta(project)}
                    </span>
                  </span>
                </button>
                <button type="button" aria-label={t("projects.projectActions", { name: project.name })} aria-haspopup="menu"
                  onClick={(event) => {
                    const box = event.currentTarget.getBoundingClientRect();
                    openMenu(project.id, box.left + box.width / 2, box.top + box.height / 2);
                  }}
                  className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-bg/90"><Icon d={ICONS.more} filled size={18} /></span>
                </button>
              </article>
            );
          })}
          {shown.length === 0 && (
            <div className="flex flex-1 items-center justify-center gap-4 text-sm text-muted">
              {!isAuthenticated ? (
                <>
                  <span>{t("projects.authRequired")}</span>
                  <button type="button" onClick={onSignIn} className={`${chip} ${chipOff}`}>{t("projects.signIn")}</button>
                </>
              ) : isLoading ? (
                <span role="status">{t("projects.strip.loading")}</span>
              ) : projects.length === 0 ? (
                <span>{t("projects.createFirst")}</span>
              ) : (
                <>
                  <span>{t("projects.strip.noMatch")}</span>
                  <button type="button" onClick={() => { onType("all"); setFolderId(null); setQuery(""); setDay(null); }} className={`${chip} ${chipOff}`}>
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
          title={t("projects.deleteTitle")}
          description={t("projects.deleteDescription", { name: projects.find((project) => project.id === deleteId)?.name ?? "" })}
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
