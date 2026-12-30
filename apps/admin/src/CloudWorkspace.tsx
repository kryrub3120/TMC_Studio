import { useEffect, useState, type ReactNode } from "react";
import type { BoardDocument } from "@tmc/core";
import { AUTH_COPY } from "./auth";
import type { CloudSession } from "./cloud";
import {
  Brand,
  LangSwitch,
  WorkspaceLayout,
  useAdminTheme,
} from "./CloudWorkspaceShared";
import {
  CONFLICT_NOT_FOUND_ERROR,
  DELETE_CONFLICT_ERROR,
  FORBIDDEN_ACTION_ERROR,
  useCloudDrafts,
  type CloudSaveState,
} from "./useCloudDrafts";
import { PUBLISH_COPY, PublishPanel, usePublications } from "./PublishPanel";
import { ReviewBar, useReviews } from "./Review";
import { COPY, errorMessage } from "./site";
import { tools } from "./boardCopy";
import { Overview, readSection, type Section } from "./Overview";
import { sectionsFor, type TeamRole } from "./roles";
import { TEAM_COPY } from "./teamCopy";
import { OVERVIEW_COPY } from "./overviewCopy";
import type { Lang } from "./types";

export interface CloudCopy {
  tagline: string;
  accountLabel: string;
  roleOwner: string;
  roleEditor: string;
  librariesLabel: string;
  noLibraries: string;
  noLibrariesBody: string;
  notice: string;
  loading: string;
  signOut: string;
  signOutPending: string;
  signingOut: string;
  signOutErrorPrefix: string;
  queue: (count: number) => string;
  statusIdle: string;
  statusPending: string;
  statusSaving: string;
  statusSaved: string;
  statusConflict: string;
  statusErrorPrefix: string;
  retry: string;
  conflictAlert: string;
  conflictKeepLocal: string;
  conflictUseServer: string;
  conflictNotFound: string;
  kindNotAllowed: string;
  deleteConflict: string;
  deletePublished: string;
  deleteInUse: string;
  loadErrorPrefix: string;
  retryLoad: string;
  boardNote: string;
}

export const CLOUD_COPY: Record<Lang, CloudCopy> = {
  pl: {
    tagline: "Warsztat treści w chmurze",
    accountLabel: "Konto",
    roleOwner: "Właściciel",
    roleEditor: "Edytor",
    librariesLabel: "Biblioteki",
    noLibraries: "brak",
    noLibrariesBody:
      "Twoje konto nie ma przypisanej żadnej biblioteki. Poproś właściciela o dostęp.",
    notice:
      "Tryb chmury: szkice zapisują się na Twoim koncie. Autozapis i zapis ręczny trafiają do kolejki, a zmiany zostają w pamięci do czasu udanego zapisu.",
    loading: "Wczytywanie szkiców z chmury…",
    signOut: "Wyloguj",
    signOutPending:
      "Masz niezapisane zmiany. Wylogować się i porzucić oczekujące zapisy?",
    signingOut: "Wylogowywanie…",
    signOutErrorPrefix: "Nie udało się wylogować: ",
    queue: (count) => `Oczekujące zapisy: ${count}`,
    statusIdle: "Wszystko zapisane w chmurze",
    statusPending: "Zmiany czekają na zapis…",
    statusSaving: "Zapisywanie w chmurze…",
    statusSaved: "Zapisano w chmurze",
    statusConflict: "Konflikt wersji",
    statusErrorPrefix: "Zapis wstrzymany: ",
    retry: "Ponów zapis",
    conflictAlert:
      "Szkic został zmieniony w chmurze. Zmiany czekają w otwartej karcie. Wybierz wersję przed jej zamknięciem.",
    conflictKeepLocal: "Zapisz moją wersję",
    conflictUseServer: "Wczytaj wersję z chmury",
    conflictNotFound:
      "Nie znaleziono szkicu w chmurze. Odśwież listę i spróbuj ponownie.",
    deleteConflict: "Szkic zmienił się w chmurze, więc nie został usunięty. Odśwież stronę i sprawdź go przed usunięciem.",
    deletePublished: "To ćwiczenie jest na stronie. Najpierw zdejmij je ze strony.",
    deleteInUse: "Nie można usunąć: trener zapisał to ćwiczenie albo jest ono w planie lub kolekcji. Zostaje ukryte.",
    kindNotAllowed: "To konto nie ma dostępu do tej biblioteki.",
    loadErrorPrefix: "Nie udało się wczytać szkiców z chmury: ",
    retryLoad: "Wczytaj ponownie",
    boardNote: "TMC Admin · chmura, zapis na Twoim koncie",
  },
  en: {
    tagline: "Cloud content workshop",
    accountLabel: "Account",
    roleOwner: "Owner",
    roleEditor: "Editor",
    librariesLabel: "Libraries",
    noLibraries: "none",
    noLibrariesBody:
      "This account has no library assigned. Ask the owner for access.",
    notice:
      "Cloud mode: drafts are saved to your account. Autosave and manual save go through a write queue, and changes stay in memory until the save succeeds.",
    loading: "Loading drafts from the cloud…",
    signOut: "Sign out",
    signOutPending:
      "You have unsaved changes. Sign out and discard pending saves?",
    signingOut: "Signing out…",
    signOutErrorPrefix: "Could not sign out: ",
    queue: (count) => `Queued saves: ${count}`,
    statusIdle: "All changes saved in the cloud",
    statusPending: "Changes waiting to save…",
    statusSaving: "Saving to the cloud…",
    statusSaved: "Saved to the cloud",
    statusConflict: "Version conflict",
    statusErrorPrefix: "Save paused: ",
    retry: "Retry save",
    conflictAlert:
      "This draft was changed in the cloud. Choose which version to save before closing the tab.",
    conflictKeepLocal: "Save my version",
    conflictUseServer: "Load cloud version",
    conflictNotFound:
      "The draft was not found in the cloud. Refresh the list and try again.",
    deleteConflict: "The draft changed in the cloud, so it was not deleted. Refresh the page and check it first.",
    deletePublished: "This drill is on the site. Take it off the site first.",
    deleteInUse: "Cannot delete: a coach saved this drill, or it is in a plan or collection. It stays hidden.",
    kindNotAllowed: "This account has no access to this library.",
    loadErrorPrefix: "Could not load drafts from the cloud: ",
    retryLoad: "Reload",
    boardNote: "TMC Admin · cloud, saved to your account",
  },
  es: {
    tagline: "Taller de contenido en la nube",
    accountLabel: "Cuenta",
    roleOwner: "Propietario",
    roleEditor: "Editor",
    librariesLabel: "Bibliotecas",
    noLibraries: "ninguna",
    noLibrariesBody:
      "Esta cuenta no tiene ninguna biblioteca asignada. Pide acceso al propietario.",
    notice:
      "Modo nube: los borradores se guardan en tu cuenta. El autoguardado y el guardado manual pasan por una cola, y los cambios permanecen en memoria hasta que el guardado se completa.",
    loading: "Cargando borradores de la nube…",
    signOut: "Cerrar sesión",
    signOutPending:
      "Tienes cambios sin guardar. ¿Cerrar sesión y descartar los guardados pendientes?",
    signingOut: "Cerrando sesión…",
    signOutErrorPrefix: "No se pudo cerrar sesión: ",
    queue: (count) => `Guardados pendientes: ${count}`,
    statusIdle: "Todo guardado en la nube",
    statusPending: "Cambios pendientes de guardar…",
    statusSaving: "Guardando en la nube…",
    statusSaved: "Guardado en la nube",
    statusConflict: "Conflicto de versión",
    statusErrorPrefix: "Guardado en pausa: ",
    retry: "Reintentar guardado",
    conflictAlert:
      "Este borrador cambió en la nube. Elige qué versión guardar antes de cerrar la pestaña.",
    conflictKeepLocal: "Guardar mi versión",
    conflictUseServer: "Cargar versión de la nube",
    conflictNotFound:
      "No se encontró el borrador en la nube. Actualiza la lista e inténtalo de nuevo.",
    deleteConflict: "El borrador cambió en la nube y no se eliminó. Actualiza la página y revísalo antes.",
    deletePublished: "Este ejercicio está en el sitio. Retíralo primero.",
    deleteInUse: "No se puede eliminar: un entrenador lo guardó o está en un plan o una colección. Sigue oculto.",
    kindNotAllowed: "Esta cuenta no tiene acceso a esta biblioteca.",
    loadErrorPrefix: "No se pudieron cargar los borradores de la nube: ",
    retryLoad: "Cargar de nuevo",
    boardNote: "TMC Admin · nube, guardado en tu cuenta",
  },
};

function statusText(
  state: CloudSaveState,
  message: string | undefined,
  copy: CloudCopy,
): string {
  switch (state) {
    case "error":
      return `${copy.statusErrorPrefix}${message ?? ""}`;
    case "conflict":
      return copy.statusConflict;
    case "pending":
      return copy.statusPending;
    case "saving":
      return copy.statusSaving;
    case "saved":
      return copy.statusSaved;
    default:
      return copy.statusIdle;
  }
}

function translateActionError(
  code: string | null,
  copy: CloudCopy,
): string | null {
  if (!code) return null;
  if (code === FORBIDDEN_ACTION_ERROR) return copy.kindNotAllowed;
  if (code === CONFLICT_NOT_FOUND_ERROR) return copy.conflictNotFound;
  if (code === DELETE_CONFLICT_ERROR) return copy.deleteConflict;
  if (code === "still-published") return copy.deletePublished;
  if (code === "drill-in-use") return copy.deleteInUse;
  return code;
}

export function CloudWorkspace({
  lang,
  onLangChange,
  session,
  onOpenSecurity,
  countDevices,
}: {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  session: CloudSession;
  onOpenSecurity: () => void;
  countDevices: () => Promise<number | null>;
}) {
  const copy = COPY[lang];
  const cloudCopy = CLOUD_COPY[lang];
  const t = tools[lang];
  const { dark, toggle } = useAdminTheme();
  const cloud = useCloudDrafts(session);
  const publishing = usePublications(session);
  const reviews = useReviews(session);
  // The main admin can look at the panel the way a team role sees it.
  const [preview, setPreview] = useState<TeamRole | null>(null);
  const role = preview ?? session.role;
  const roles = preview ? [preview] : session.roles;
  const own = session.owner ? session.role : session.roles.length ? session.roles : session.role;
  const sections = sectionsFor(preview ?? own);
  const [section, setSection] = useState<Section>(() => {
    const wanted = readSection();
    const allowed = sectionsFor(own);
    return allowed.includes(wanted) ? wanted : allowed[0] ?? "drills";
  });
  const [drawing, setDrawing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  useEffect(() => {
    setDrawing(false);
  }, [cloud.selectedId]);

  // Re-read after the security dialog closes, so the reminder on the dashboard is current.
  const [devices, setDevices] = useState<number | null>(null);
  useEffect(() => {
    let cancelled = false;
    if (section === "dashboard")
      void countDevices().then((count) => !cancelled && setDevices(count));
    return () => {
      cancelled = true;
    };
  }, [section, countDevices]);

  const openSection = (next: Section) => {
    setSection(next);
    window.history.replaceState(null, "", `#${next}`);
  };

  const showAs = (next: TeamRole | null) => {
    setPreview(next);
    openSection(sectionsFor(next ?? own)[0] ?? "drills");
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    if (
      cloud.pendingCount > 0 &&
      typeof window !== "undefined" &&
      !window.confirm(cloudCopy.signOutPending)
    ) {
      return;
    }
    setSignOutError(null);
    setSigningOut(true);
    try {
      await session.signOut();
    } catch (error) {
      setSignOutError(`${cloudCopy.signOutErrorPrefix}${errorMessage(error)}`);
    } finally {
      setSigningOut(false);
    }
  };

  const libraryLabels = cloud.allowedKinds.map((kind) => copy.list.kinds[kind]);

  const alertParts: string[] = [];
  const translatedAction = translateActionError(cloud.actionError, cloudCopy);
  if (translatedAction) alertParts.push(translatedAction);
  if (signOutError) alertParts.push(signOutError);
  if (cloud.status.state === "conflict") {
    alertParts.push(cloudCopy.conflictAlert);
  }
  const actionErrorNode: ReactNode =
    alertParts.length > 0 ? alertParts.join(" ") : null;

  const statusActions =
    cloud.status.state === "conflict" && cloud.draft ? (
      <div className="adm-actions">
        <button
          type="button"
          className="adm-btn adm-btn-primary adm-btn-sm"
          disabled={cloud.resolvingConflict}
          onClick={cloud.resolveConflictKeepLocal}
        >
          {cloudCopy.conflictKeepLocal}
        </button>
        <button
          type="button"
          className="adm-btn adm-btn-sm"
          disabled={cloud.resolvingConflict}
          onClick={cloud.resolveConflictUseServer}
        >
          {cloudCopy.conflictUseServer}
        </button>
      </div>
    ) : null;

  return (
    <div className="adm-root" lang={lang}>
      <header className="adm-topbar adm-cloud-header">
        <Brand lang={lang} tagline={cloudCopy.tagline} />
        <span className="adm-spacer" />
        <span className="adm-pill adm-pill-dev">
          {session.owner
            ? cloudCopy.roleOwner
            : session.role
              ? session.roles.map((id) => TEAM_COPY[lang].roles[id].name).join(", ")
              : cloudCopy.roleEditor}
        </span>
        <span
          className="adm-pill adm-pill-dev"
          title={cloudCopy.librariesLabel}
        >
          {cloudCopy.librariesLabel}:{" "}
          {libraryLabels.length > 0
            ? libraryLabels.join(" · ")
            : cloudCopy.noLibraries}
        </span>
        <div
          className="adm-brand-text"
          title={session.email}
          style={{ maxWidth: 220, overflow: "hidden" }}
        >
          <span className="adm-brand-sub">{cloudCopy.accountLabel}</span>
          <span
            className="adm-brand-name"
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {session.email}
          </span>
        </div>
        <button type="button" className="adm-btn" onClick={onOpenSecurity}>
          {AUTH_COPY[lang].security}
        </button>
        <button
          type="button"
          className="adm-btn"
          onClick={() => {
            void handleSignOut();
          }}
          disabled={signingOut}
        >
          {signingOut ? cloudCopy.signingOut : cloudCopy.signOut}
        </button>
        <button type="button" className="adm-btn" onClick={toggle}>
          {dark ? "☀ " + t.light : "☾ " + t.dark}
        </button>
        <LangSwitch lang={lang} onChange={onLangChange} />
      </header>
      {preview && (
        <div className="adm-ov-preview">
          <span>{TEAM_COPY[lang].previewing(TEAM_COPY[lang].roles[preview].name)}</span>
          <button type="button" className="adm-ov-btn" onClick={() => showAs(null)}>{TEAM_COPY[lang].back}</button>
        </div>
      )}
      <div className={sections.length > 1 ? "adm-shell" : "adm-shell adm-shell-single"}>
      {sections.length > 1 && (
        <nav className="adm-nav" aria-label={OVERVIEW_COPY[lang].navLabel}>
          {sections.map((id) => (
            <button
              key={id}
              type="button"
              className="adm-nav-item"
              aria-current={section === id ? "page" : undefined}
              onClick={() => openSection(id)}
            >
              {OVERVIEW_COPY[lang].sections[id]}
            </button>
          ))}
        </nav>
      )}
      {sections.length === 0 && <main className="adm-ov"><p>{TEAM_COPY[lang].nothingYet}</p></main>}
      {sections.length > 0 && section !== "drills" && <Overview
          role={role}
          roles={roles}
          onPreview={showAs}
          lang={lang}
          session={session}
          section={section}
          devices={devices}
          onSecurity={onOpenSecurity}
          onOpen={openSection}
        />}
      {/* Stays mounted, so an unsaved draft survives a visit to another section. */}
      <div className="adm-shell-main" hidden={section !== "drills" || !sections.includes("drills")}>
      <WorkspaceLayout
        lang={lang}
        copy={copy}
        drafts={cloud.drafts}
        selectedId={cloud.selectedId}
        draft={cloud.draft}
        notice={
          <>
            {cloudCopy.notice}
            {cloud.pendingCount > 0 && (
              <>
                {" "}
                <span className="adm-pill adm-pill-warn">
                  {cloudCopy.queue(cloud.pendingCount)}
                </span>
              </>
            )}
          </>
        }
        loadError={
          cloud.loadError ? (
            <>
              {cloudCopy.loadErrorPrefix}
              {cloud.loadError}{" "}
              <button
                type="button"
                className="adm-btn adm-btn-sm"
                onClick={cloud.retryLoad}
              >
                {cloudCopy.retryLoad}
              </button>
            </>
          ) : null
        }
        actionError={actionErrorNode}
        status={{
          state: cloud.status.state,
          text: statusText(cloud.status.state, cloud.status.message, cloudCopy),
        }}
        statusActions={statusActions}
        retryVisible={cloud.status.state === "error" && cloud.draft !== null}
        retryLabel={cloudCopy.retry}
        onSelect={cloud.selectDraft}
        onCreate={cloud.createDraft}
        onDuplicate={() =>
          cloud.duplicateSelected(copy.list.copySuffix, copy.list.untitled)
        }
        onDelete={() => {
          const title = cloud.draft?.title.trim() || copy.list.untitled;
          if (!window.confirm(copy.list.deleteConfirm(title))) return;
          void cloud.deleteSelected().then(() => publishing.reload());
        }}
        deleteDisabled={publishing.busyId !== null && publishing.busyId === cloud.selectedId}
        allowedKinds={
          cloud.loading || cloud.loadError ? [] : cloud.allowedKinds
        }
        onDraftChange={cloud.updateDraft}
        onManualSave={cloud.saveNow}
        drawing={drawing && cloud.draft !== null}
        onOpenDrawing={() => {
          if (cloud.draft) setDrawing(true);
        }}
        onCloseDrawing={() => setDrawing(false)}
        onSaveBoard={async (board: BoardDocument) => {
          const current = cloud.draft;
          if (!current) return false;
          cloud.updateDraft({ ...current, board, projectId: null });
          const outcome = await cloud.saveSelected();
          return outcome === "saved";
        }}
        boardError={
          cloud.status.state === "error" || cloud.status.state === "conflict"
            ? statusText(cloud.status.state, cloud.status.message, cloudCopy)
            : undefined
        }
        publishPanel={
          cloud.draft ? (
            <>
              <ReviewBar
                key={`review-${cloud.draft.id}`}
                draft={cloud.draft}
                lang={lang}
                session={session}
                reviews={reviews}
                save={cloud.saveForPublish}
              />
              {session.owner && (
                <PublishPanel
                  key={cloud.draft.id}
                  draft={cloud.draft}
                  lang={lang}
                  session={session}
                  saved={cloud.status.state === "idle" || cloud.status.state === "saved"}
                  publications={publishing}
                  save={cloud.saveForPublish}
                  onChange={cloud.updateDraft}
                />
              )}
            </>
          ) : null
        }
        publishedIds={publishing.publishedIds}
        publishedLabel={PUBLISH_COPY[lang].chip}
        boardNote={cloudCopy.boardNote}
        emptyBody={
          cloud.loading
            ? cloudCopy.loading
            : cloud.allowedKinds.length === 0
              ? cloudCopy.noLibrariesBody
              : undefined
        }
      />
      </div>
      </div>
    </div>
  );
}
