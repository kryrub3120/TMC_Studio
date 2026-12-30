import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { boardOgSvg } from "@tmc/board-svg";
import { needsTranslation, translateMissing } from "./autoTranslate";
import { isCloudError, type CloudSession, type Publication } from "./cloud";
import { arrowsWithoutStep, drawnPlayers } from "./drawingHints";
import { fieldLabel } from "./Editor";
import { missingFields } from "./fields";
import { DRILL_URLS, type Draft, type Lang } from "./types";
import "./publish.css";

const POLL_MS = 15_000;
const POLL_LIMIT = 40;

export const PUBLISH_COPY: Record<Lang, {
  chip: string; publish: string; publishChanges: string; publishAgain: string; takeDown: string; confirm: string;
  open: string; missing: string; notPublished: string; hidden: string; changed: string; live: string;
  checking: string; translate: string; translating: string; translated: string; untranslated: string; publishing: string; takingDown: string; building: string; removing: string; slow: string; notBuilt: string;
  arrows: (numbers: string) => string; noNumber: string; players: (drawn: number, typed: string) => string;
  failed: string; errors: Record<"conflict" | "title-taken" | "incomplete" | "no-access" | "session-expired" | "network" | "not-configured", string>;
}> = {
  pl: {
    chip: "Na stronie", publish: "Opublikuj", publishChanges: "Opublikuj zmiany", publishAgain: "Opublikuj ponownie",
    takeDown: "Zdejmij ze strony", confirm: "Zdjąć to ćwiczenie ze strony? Szkic zostanie w panelu.",
    open: "Zobacz na stronie", missing: "Do publikacji brakuje: ",
    notPublished: "Tego ćwiczenia nie ma jeszcze na stronie.", hidden: "Ćwiczenie jest zdjęte ze strony.",
    changed: "Na stronie jest wcześniejsza wersja.", live: "Ta wersja jest na stronie.",
    checking: "Sprawdzam stronę…", translate: "Przetłumacz na EN i ES", translating: "Tłumaczę na angielski i hiszpański…",
    translated: "Przetłumaczone. Teksty są na dole formularza.",
    untranslated: "Tłumaczenie się nie udało. Opublikować tylko po polsku?", publishing: "Publikuję…", takingDown: "Zdejmuję ze strony…",
    building: "Opublikowane. Strona się odświeża, zwykle trwa to kilka minut.",
    removing: "Zdjęte. Strona się odświeża, zwykle trwa to kilka minut.",
    slow: "Strona odświeża się dłużej niż zwykle. Spróbuj ponownie za chwilę.",
    notBuilt: "Zapisane, ale strona nie zaczęła się odświeżać. Kliknij jeszcze raz.",
    arrows: (numbers) => `Strzałki bez opisu kroku: ${numbers}. Na stronie zostaną blade. Dodaj krok o tym numerze albo daj strzałce numer istniejącego kroku.`,
    noNumber: "bez numeru",
    players: (drawn, typed) => `Zawodnicy: na rysunku ${drawn}, w formularzu ${typed}.`,
    failed: "Nie udało się. Spróbuj ponownie.",
    errors: {
      conflict: "Szkic zmienił się w innym oknie. Odśwież panel i spróbuj ponownie.",
      "title-taken": "Inne ćwiczenie ma już taki tytuł. Zmień tytuł.",
      incomplete: "Brakuje wymaganych pól lub rysunku.",
      "no-access": "Publikować może tylko właściciel panelu.",
      "session-expired": "Sesja wygasła. Zaloguj się ponownie.",
      network: "Brak połączenia. Spróbuj ponownie.",
      "not-configured": "Tłumacz nie jest jeszcze podłączony: brakuje klucza OpenRouter.",
    },
  },
  en: {
    chip: "On the site", publish: "Publish", publishChanges: "Publish changes", publishAgain: "Publish again",
    takeDown: "Take down", confirm: "Take this drill off the site? The draft stays in the panel.",
    open: "View on the site", missing: "Needed before publishing: ",
    notPublished: "This drill is not on the site yet.", hidden: "This drill has been taken down.",
    changed: "The site shows an earlier version.", live: "This version is on the site.",
    checking: "Checking the site…", translate: "Translate to EN and ES", translating: "Translating to English and Spanish…",
    translated: "Translated. The texts are at the bottom of the form.",
    untranslated: "The translation failed. Publish only in Polish?", publishing: "Publishing…", takingDown: "Taking down…",
    building: "Published. The site is refreshing, usually within a few minutes.",
    removing: "Taken down. The site is refreshing, usually within a few minutes.",
    slow: "The site is taking longer than usual to refresh. Try again in a moment.",
    notBuilt: "Saved, but the site did not start refreshing. Click once more.",
    arrows: (numbers) => `Arrows without a step: ${numbers}. They will stay pale on the site. Add a step with that number or give the arrow the number of an existing step.`,
    noNumber: "no number",
    players: (drawn, typed) => `Players: ${drawn} on the drawing, ${typed} in the form.`,
    failed: "That did not work. Try again.",
    errors: {
      conflict: "The draft changed in another window. Reload the panel and try again.",
      "title-taken": "Another drill already has this title. Change the title.",
      incomplete: "Required fields or the drawing are missing.",
      "no-access": "Only the panel owner can publish.",
      "session-expired": "Your session has expired. Sign in again.",
      network: "No connection. Try again.",
      "not-configured": "The translator is not connected yet: the OpenRouter key is missing.",
    },
  },
  es: {
    chip: "En la web", publish: "Publicar", publishChanges: "Publicar cambios", publishAgain: "Publicar de nuevo",
    takeDown: "Retirar de la web", confirm: "¿Retirar este ejercicio de la web? El borrador se queda en el panel.",
    open: "Ver en la web", missing: "Falta para publicar: ",
    notPublished: "Este ejercicio aún no está en la web.", hidden: "El ejercicio está retirado de la web.",
    changed: "En la web hay una versión anterior.", live: "Esta versión está en la web.",
    checking: "Comprobando la web…", translate: "Traducir a EN y ES", translating: "Traduciendo al inglés y al español…",
    translated: "Traducido. Los textos están al final del formulario.",
    untranslated: "La traducción ha fallado. ¿Publicar solo en polaco?", publishing: "Publicando…", takingDown: "Retirando…",
    building: "Publicado. La web se está actualizando, suele tardar unos minutos.",
    removing: "Retirado. La web se está actualizando, suele tardar unos minutos.",
    slow: "La web tarda más de lo normal en actualizarse. Inténtalo de nuevo en un momento.",
    notBuilt: "Guardado, pero la web no empezó a actualizarse. Haz clic otra vez.",
    arrows: (numbers) => `Flechas sin paso: ${numbers}. En la web se verán tenues. Añade un paso con ese número o pon a la flecha el número de un paso existente.`,
    noNumber: "sin número",
    players: (drawn, typed) => `Jugadores: ${drawn} en el dibujo, ${typed} en el formulario.`,
    failed: "No se pudo completar. Inténtalo de nuevo.",
    errors: {
      conflict: "El borrador cambió en otra ventana. Recarga el panel e inténtalo de nuevo.",
      "title-taken": "Otro ejercicio ya tiene este título. Cambia el título.",
      incomplete: "Faltan campos obligatorios o el dibujo.",
      "no-access": "Solo el propietario del panel puede publicar.",
      "session-expired": "La sesión ha caducado. Inicia sesión de nuevo.",
      network: "Sin conexión. Inténtalo de nuevo.",
      "not-configured": "El traductor aún no está conectado: falta la clave de OpenRouter.",
    },
  },
};

/** The link preview image. Premium shows the starting position only, like the public thumbnail. */
async function previewImage(draft: Draft): Promise<string> {
  if (!draft.board) throw new Error("no board");
  const svg = boardOgSvg(draft.board, { library: draft.kind, setupOnly: draft.access === "premium", stepIndex: 0 });
  const image = new Image(1200, 630);
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  canvas.getContext("2d")!.drawImage(image, 0, 0, 1200, 630);
  return canvas.toDataURL("image/png").split(",")[1]!;
}

export function usePublications(session: CloudSession) {
  const [items, setItems] = useState<Publication[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const reload = useCallback(async () => {
    if (!session.owner) return;
    try {
      setItems(await session.publications());
      setError(null);
    } catch (reason) {
      setError(reason);
    }
  }, [session]);
  useEffect(() => {
    void reload();
  }, [reload]);
  const publishedIds = useMemo(
    () => new Set(items.filter((item) => item.status === "published").map((item) => item.draftId)),
    [items],
  );
  return { items, error, publishedIds, reload, busyId, setBusyId };
}

export function PublishPanel({ draft, lang, session, saved, publications, save, onChange }: {
  draft: Draft;
  lang: Lang;
  session: CloudSession;
  saved: boolean;
  publications: ReturnType<typeof usePublications>;
  save: () => Promise<Draft | null>;
  onChange: (next: Draft) => void;
}) {
  const t = PUBLISH_COPY[lang];
  const [busy, setBusy] = useState<"translate" | "publish" | "unpublish" | null>(null);
  const [translated, setTranslated] = useState(false);
  const latest = useRef(draft);
  latest.current = draft;
  const [problem, setProblem] = useState<string | null>(null);
  const [site, setSite] = useState<"checking" | "waiting" | "current" | "slow">("checking");
  const [round, setRound] = useState(0);

  const publication = publications.items.find((item) => item.draftId === draft.id);
  const status = publication?.status ?? "reserved";
  const missing = missingFields(draft);
  const arrows = arrowsWithoutStep(draft);
  const drawn = drawnPlayers(draft);
  const upToDate = status === "published" && saved && publication?.revision === draft.revision;

  // Ask the server until the rebuilt site shows the last change. Also resumes after a page reload.
  useEffect(() => {
    if (status === "reserved") return;
    let timer: ReturnType<typeof setTimeout>;
    let active = true;
    let attempts = 0;
    const check = async () => {
      let live = false;
      try {
        live = (await session.publish({ action: "status", draftId: draft.id })).live === true;
      } catch {
        // A failed check is not a failed publication. Try again below.
      }
      if (!active) return;
      attempts += 1;
      if (live) setSite("current");
      else if (attempts >= POLL_LIMIT) setSite("slow");
      else {
        setSite("waiting");
        timer = setTimeout(() => void check(), POLL_MS);
      }
    };
    setSite("checking");
    void check();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [status, round, draft.id, session]);

  const explain = (error: unknown) => {
    const code = isCloudError(error) ? error.code : null;
    return code && code in t.errors ? t.errors[code as keyof typeof t.errors] : t.failed;
  };

  /** Fills in missing English and Spanish texts. The caller saves the draft. */
  const translateDraft = async () => {
    if (!needsTranslation(latest.current)) return;
    setBusy("translate");
    const apply = await translateMissing(latest.current, session.translate);
    onChange(apply(latest.current));
  };

  const translateOnly = async () => {
    if (busy) return;
    setProblem(null);
    setTranslated(false);
    try {
      await translateDraft();
      setTranslated(true);
    } catch (error) {
      setProblem(explain(error));
    } finally {
      setBusy(null);
    }
  };

  const run = async (action: "publish" | "unpublish") => {
    if (busy || (action === "unpublish" && !window.confirm(t.confirm))) return;
    setBusy(action);
    publications.setBusyId(draft.id);
    setProblem(null);
    setTranslated(false);
    try {
      let result;
      if (action === "publish") {
        try {
          await translateDraft();
        } catch (error) {
          if (!window.confirm(`${explain(error)}\n\n${t.untranslated}`)) return;
        }
        setBusy("publish");
        const current = await save();
        if (!current) return; // The save bar already explains why.
        const image = await previewImage(current);
        result = await session.publish({ action, draftId: current.id, revision: current.revision, image });
      } else {
        result = await session.publish({ action, draftId: draft.id });
      }
      if (!result.building) setProblem(t.notBuilt);
    } catch (error) {
      setProblem(explain(error));
    } finally {
      await publications.reload();
      setRound((value) => value + 1);
      setBusy(null);
      publications.setBusyId(null);
    }
  };

  let message = t.notPublished;
  if (busy) message = { translate: t.translating, publish: t.publishing, unpublish: t.takingDown }[busy];
  else if (translated) message = t.translated;
  else if (status !== "reserved" && site === "checking") message = t.checking;
  else if (status !== "reserved" && site === "waiting") message = status === "hidden" ? t.removing : t.building;
  else if (status !== "reserved" && site === "slow") message = t.slow;
  else if (status === "hidden") message = t.hidden;
  else if (status === "published") message = upToDate ? t.live : t.changed;

  const label = status === "published" ? (upToDate ? t.publishAgain : t.publishChanges) : t.publish;
  const url = status === "published" && publication?.slug ? `${DRILL_URLS[draft.kind]}${publication.slug}/` : null;

  return (
    <section className="adm-publish" data-state={status} aria-busy={busy !== null}>
      <div className="adm-publish__text">
        <p role="status">
          {publication?.slug && <strong>{publication.code}</strong>} {message}
          {url && site === "current" && <> <a href={url} target="_blank" rel="noreferrer">{t.open}</a></>}
        </p>
        {missing.length > 0 && (
          <p className="adm-publish__missing">
            {t.missing}{missing.map((key) => fieldLabel(key, draft.kind, lang)).join(", ")}
          </p>
        )}
        {arrows.length > 0 && <p className="adm-publish__missing">{t.arrows(arrows.map((number) => number || t.noNumber).join(", "))}</p>}
        {drawn !== null && <p className="adm-publish__missing">{t.players(drawn, draft.players.trim())}</p>}
        {(problem || publications.error !== null) && (
          <p className="adm-publish__problem" role="alert">{problem ?? t.failed}</p>
        )}
      </div>
      <div className="adm-actions">
        {status === "published" && (
          <button type="button" className="adm-btn" disabled={busy !== null} onClick={() => void run("unpublish")}>
            {t.takeDown}
          </button>
        )}
        {needsTranslation(draft) && (
          <button type="button" className="adm-btn" disabled={busy !== null} onClick={() => void translateOnly()}>
            {t.translate}
          </button>
        )}
        <button
          type="button"
          className={`adm-btn${upToDate ? "" : " adm-btn-primary"}`}
          disabled={busy !== null || missing.length > 0}
          onClick={() => void run("publish")}
        >
          {label}
        </button>
      </div>
    </section>
  );
}
