/** Above a drill: send it to the owner, or send it back with a note. Publishing stays in PublishPanel. */
import { useCallback, useEffect, useState } from "react";
import type { CloudSession } from "./cloud";
import type { Draft, Lang } from "./types";
import "./publish.css";

export interface Review {
  id: string;
  revision: number;
  status: "review" | "changes";
  note: string;
  author: string;
}

export const REVIEW_COPY: Record<Lang, {
  send: string; sendAgain: string; sent: string; fromTeam: (who: string) => string; returned: string;
  note: string; back: string; failed: string; conflict: string;
}> = {
  pl: {
    send: "Wyślij do sprawdzenia", sendAgain: "Wyślij ponownie", sent: "Wysłane do sprawdzenia. Każda zmiana cofa je do szkicu.",
    fromTeam: (who) => `Do sprawdzenia, od: ${who}. Publikujesz dokładnie tę wersję.`, returned: "Do poprawy: ",
    note: "Co poprawić", back: "Odeślij do poprawy", failed: "Nie udało się. Spróbuj ponownie.",
    conflict: "Ćwiczenie zmieniło się w międzyczasie. Odśwież panel.",
  },
  en: {
    send: "Send for review", sendAgain: "Send again", sent: "Sent for review. Any change takes it back to a draft.",
    fromTeam: (who) => `To review, from: ${who}. You publish exactly this version.`, returned: "To correct: ",
    note: "What to correct", back: "Send back", failed: "That did not work. Try again.",
    conflict: "The drill changed in the meantime. Reload the panel.",
  },
  es: {
    send: "Enviar a revisión", sendAgain: "Enviar otra vez", sent: "Enviado a revisión. Cualquier cambio lo devuelve a borrador.",
    fromTeam: (who) => `Por revisar, de: ${who}. Publicas exactamente esta versión.`, returned: "Por corregir: ",
    note: "Qué corregir", back: "Devolver", failed: "No se pudo completar. Inténtalo de nuevo.",
    conflict: "El ejercicio cambió mientras tanto. Recarga el panel.",
  },
};

export function useReviews(session: CloudSession) {
  const [items, setItems] = useState<Review[]>([]);
  const reload = useCallback(async () => {
    try {
      const data = await session.read("admin_reviews", {});
      setItems(Array.isArray(data) ? (data as Review[]) : []);
    } catch {
      // Without the list the drill still saves and publishes as before.
    }
  }, [session]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { items, reload };
}

export function ReviewBar({ draft, lang, session, reviews, save }: {
  draft: Draft;
  lang: Lang;
  session: CloudSession;
  reviews: ReturnType<typeof useReviews>;
  save: () => Promise<Draft | null>;
}) {
  const t = REVIEW_COPY[lang];
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const found = reviews.items.find((item) => item.id === draft.id);
  // A save after sending takes the drill back to a draft, so an older review no longer holds.
  const review = found?.status === "review" && found.revision !== draft.revision ? undefined : found;

  // The owner writes their own drills and publishes them; only somebody else's work is reviewed.
  if (session.owner && review?.status !== "review") return null;

  const run = async (task: () => Promise<unknown>) => {
    setBusy(true);
    setProblem(null);
    try {
      await task();
      await reviews.reload();
    } catch (error) {
      setProblem((error as { code?: string }).code === "conflict" ? t.conflict : t.failed);
    } finally {
      setBusy(false);
    }
  };
  const send = () => run(async () => {
    const current = await save();
    if (!current) return; // The save bar already explains why.
    await session.read("admin_submit_draft", { p_id: current.id, p_revision: current.revision });
  });

  return (
    <section className="adm-publish" aria-busy={busy}>
      <div className="adm-publish__text">
        {review?.status === "review" && <p role="status">{session.owner ? t.fromTeam(review.author) : t.sent}</p>}
        {review?.status === "changes" && <p role="status">{t.returned}{review.note}</p>}
        {session.owner && (
          <label className="adm-ov-field">
            <span>{t.note}</span>
            <input maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} />
          </label>
        )}
        {problem && <p className="adm-publish__problem" role="alert">{problem}</p>}
      </div>
      <div className="adm-actions">
        {session.owner ? (
          <button
            type="button"
            className="adm-btn"
            disabled={busy || !note.trim()}
            onClick={() => void run(() => session.read("admin_return_draft", { p_id: draft.id, p_revision: draft.revision, p_note: note.trim() }))}
          >
            {t.back}
          </button>
        ) : (
          <button type="button" className="adm-btn adm-btn-primary" disabled={busy || review?.status === "review"} onClick={() => void send()}>
            {review?.status === "changes" ? t.sendAgain : t.send}
          </button>
        )}
      </div>
    </section>
  );
}
