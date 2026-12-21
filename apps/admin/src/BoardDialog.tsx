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
}: {
  draft: Draft;
  lang: Lang;
  close: () => void;
  save: (board: BoardDocument) => void;
  error?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const read = useRef<() => BoardDocument>();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const t = tools[lang];
  const cancel = () => {
    if (!ready || confirm(t.discard)) close();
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
        <button className="adm-btn" onClick={cancel}>
          {t.cancel}
        </button>
        <div>
          <strong>{draft.title || draft.kind}</strong>
          <small>{t.local}</small>
        </div>
        <button
          className="adm-btn adm-btn-primary"
          disabled={!ready}
          onClick={() => {
            try {
              if (read.current) save(read.current());
            } catch {
              setFailed(true);
            }
          }}
        >
          {t.done}
        </button>
      </div>
      {(failed || error) && <p role="alert">{error || t.error}</p>}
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
