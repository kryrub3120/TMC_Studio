import { useEffect, useRef, useState } from "react";
import type { BoardDocument } from "@tmc/core";
import type { Lang, Draft } from "./types";
import { tools } from "./boardCopy";

type BoardWindow = Window & {
  openBoard: (
    board: Draft["board"],
    title: string,
    lang: Lang,
  ) => () => BoardDocument;
};
export function BoardDialog({
  draft,
  lang,
  close,
  save,
  error,
  note,
}: {
  draft: Draft;
  lang: Lang;
  close: () => void;
  save: (board: BoardDocument) => boolean | void | Promise<boolean | void>;
  error?: string;
  /** Storage description shown under the title; local prototype omits it. */
  note?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const read = useRef<(() => BoardDocument) | undefined>(undefined);
  const savingRef = useRef(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const t = tools[lang];
  const cancel = () => {
    if (savingRef.current) return;
    if (!ready || confirm(t.discard)) close();
  };
  const submit = async () => {
    if (savingRef.current || !ready) return;
    savingRef.current = true;
    setSaving(true);
    setFailed(false);
    try {
      if (!read.current) {
        setFailed(true);
        return;
      }
      const result = await save(read.current());
      if (result === false) setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      dialog.close();
      window.removeEventListener("beforeunload", warn);
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="adm-board"
      aria-label={t.draw}
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
    >
      <div className="adm-boardbar">
        <button className="adm-btn" onClick={cancel} disabled={saving}>
          {t.cancel}
        </button>
        <div>
          <strong>{draft.title || draft.kind}</strong>
          <small>{note ?? t.local}</small>
        </div>
        <button
          className="adm-btn adm-btn-primary"
          disabled={!ready || saving}
          onClick={() => {
            void submit();
          }}
        >
          {saving ? t.saving : t.done}
        </button>
      </div>
      {(failed || error) && !saving && <p role="alert">{error || t.error}</p>}
      <iframe
        title="TMC Studio"
        src="./admin-board.html"
        onLoad={(e) => {
          try {
            const win = e.currentTarget.contentWindow as BoardWindow;
            read.current = win.openBoard(
              draft.board,
              draft.title || draft.kind,
              lang,
            );
            setReady(true);
          } catch {
            setFailed(true);
          }
        }}
      />
    </dialog>
  );
}
