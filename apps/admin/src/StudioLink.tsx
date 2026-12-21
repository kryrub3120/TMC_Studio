import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { renderBoardSvg } from "@tmc/board-svg";
import {
  MAX_DOCUMENT_BYTES,
  validateBoardDocument,
  type BoardDocument,
} from "@tmc/core";
import type { Draft, Lang } from "./types";
import "./studio.css";

/** Studio editor route from apps/web (WebApp.tsx + netlify.toml). It reads `lang` before render. */
const STUDIO_BOARD_URL = "https://tmcstudio.app/board";

export function studioUrl(lang: Lang): string {
  const url = new URL(STUDIO_BOARD_URL);
  url.searchParams.set("lang", lang);
  return url.href;
}

export type StudioBoardParseResult =
  | { ok: true; board: BoardDocument; warnings: string[] }
  | { ok: false; kind: "empty" | "json" | "invalid"; errors: string[] };

/**
 * Parses a file exported by TMC Studio ("Export board" → `exportDocument`, a plain BoardDocument JSON:
 * version, name, steps[], pitchConfig). Validation is the same `validateBoardDocument` used before cloud saves.
 */
export function parseStudioBoardText(text: string): StudioBoardParseResult {
  const content = text.replace(/^\uFEFF/, "");
  if (!content.trim()) return { ok: false, kind: "empty", errors: [] };

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return { ok: false, kind: "json", errors: [] };
  }

  const validation = validateBoardDocument(parsed);
  if (!validation.ok)
    return { ok: false, kind: "invalid", errors: validation.errors };

  const raw = parsed as BoardDocument;
  const now = new Date().toISOString();
  const index = raw.currentStepIndex;
  const board: BoardDocument = {
    ...raw,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : now,
    currentStepIndex:
      Number.isInteger(index) && index >= 0 && index < raw.steps.length
        ? index
        : 0,
  };
  return { ok: true, board, warnings: validation.warnings };
}

interface StudioCopy {
  regionLabel: string;
  heading: string;
  hint: string;
  noBoard: string;
  chooseFile: string;
  fileHint: string;
  removeDiagram: string;
  openStudio: string;
  openStudioHint: string;
  importSuccess: (fileName: string) => string;
  stepsCount: (count: number) => string;
  warnings: (count: number) => string;
  moreErrors: (count: number) => string;
  previewLabel: (name: string) => string;
  untitledDiagram: string;
  previewFailed: string;
  errors: {
    empty: string;
    invalidJson: string;
    invalid: string;
    tooLarge: string;
    read: string;
  };
}

const COPY: Record<Lang, StudioCopy> = {
  pl: {
    regionLabel: "Diagram z TMC Studio",
    heading: "Diagram z TMC Studio",
    hint: "Wyeksportuj planszę z TMC Studio do pliku i wczytaj ją tutaj. Plik zostaje na tym komputerze — nic nie jest wysyłane.",
    noBoard: "Brak diagramu",
    chooseFile: "Wybierz plik z eksportu",
    fileHint: "Plik planszy wyeksportowany z TMC Studio (Eksportuj planszę)",
    removeDiagram: "Usuń diagram",
    openStudio: "Otwórz w TMC Studio",
    openStudioHint:
      "Otwiera TMC Studio w nowej karcie. Szkic i plik nie są wysyłane.",
    importSuccess: (fileName) => `Wczytano diagram z pliku: ${fileName}`,
    stepsCount: (count) => `Liczba kroków: ${count}`,
    warnings: (count) => `Ostrzeżenia (${count})`,
    moreErrors: (count) => `…i jeszcze ${count}`,
    previewLabel: (name) => `Podgląd diagramu: ${name}`,
    untitledDiagram: "Diagram bez nazwy",
    previewFailed: "Nie udało się wyświetlić podglądu diagramu.",
    errors: {
      empty: "Plik jest pusty.",
      invalidJson: "Plik nie jest poprawnym JSON-em.",
      invalid: "Plik nie jest poprawnym diagramem z TMC Studio.",
      tooLarge: "Plik jest za duży (limit 5 MB).",
      read: "Nie udało się odczytać pliku.",
    },
  },
  en: {
    regionLabel: "Diagram from TMC Studio",
    heading: "Diagram from TMC Studio",
    hint: "Export the board from TMC Studio to a file and load it here. The file stays on this computer — nothing is sent.",
    noBoard: "No diagram",
    chooseFile: "Choose exported file",
    fileHint: "Board file exported from TMC Studio (Export board)",
    removeDiagram: "Remove diagram",
    openStudio: "Open in TMC Studio",
    openStudioHint:
      "Opens TMC Studio in a new tab. The draft and file are not sent.",
    importSuccess: (fileName) => `Diagram loaded from file: ${fileName}`,
    stepsCount: (count) => `Steps: ${count}`,
    warnings: (count) => `Warnings (${count})`,
    moreErrors: (count) => `…and ${count} more`,
    previewLabel: (name) => `Diagram preview: ${name}`,
    untitledDiagram: "Untitled diagram",
    previewFailed: "Could not display the diagram preview.",
    errors: {
      empty: "The file is empty.",
      invalidJson: "The file is not valid JSON.",
      invalid: "The file is not a valid TMC Studio diagram.",
      tooLarge: "The file is too large (5 MB limit).",
      read: "Could not read the file.",
    },
  },
  es: {
    regionLabel: "Diagrama de TMC Studio",
    heading: "Diagrama de TMC Studio",
    hint: "Exporta la pizarra de TMC Studio a un archivo y cárgala aquí. El archivo se queda en este equipo: no se envía nada.",
    noBoard: "Sin diagrama",
    chooseFile: "Elegir archivo exportado",
    fileHint: "Archivo de pizarra exportado de TMC Studio (Exportar pizarra)",
    removeDiagram: "Quitar diagrama",
    openStudio: "Abrir en TMC Studio",
    openStudioHint:
      "Abre TMC Studio en una pestaña nueva. El borrador y el archivo no se envían.",
    importSuccess: (fileName) =>
      `Diagrama cargado desde el archivo: ${fileName}`,
    stepsCount: (count) => `Pasos: ${count}`,
    warnings: (count) => `Avisos (${count})`,
    moreErrors: (count) => `…y ${count} más`,
    previewLabel: (name) => `Vista previa del diagrama: ${name}`,
    untitledDiagram: "Diagrama sin nombre",
    previewFailed: "No se pudo mostrar la vista previa del diagrama.",
    errors: {
      empty: "El archivo está vacío.",
      invalidJson: "El archivo no es un JSON válido.",
      invalid: "El archivo no es un diagrama válido de TMC Studio.",
      tooLarge: "El archivo es demasiado grande (límite de 5 MB).",
      read: "No se pudo leer el archivo.",
    },
  },
};

const MAX_VISIBLE_ERRORS = 5;

type ImportStatus =
  | { kind: "idle" }
  | { kind: "success"; fileName: string; warnings: string[] }
  | { kind: "error"; message: string; details: string[] };

function readFileText(file: File): Promise<string> {
  if (typeof file.text === "function") return file.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(reader.error ?? new Error("read failed"));
    reader.readAsText(file);
  });
}

export type StudioBoardFileResult =
  StudioBoardParseResult | { ok: false; kind: "size"; errors: string[] };

/** Reads a locally picked TMC Studio export. Nothing leaves the browser. */
export async function parseStudioBoardFile(
  file: File,
): Promise<StudioBoardFileResult> {
  if (file.size > MAX_DOCUMENT_BYTES)
    return { ok: false, kind: "size", errors: [] };
  return parseStudioBoardText(await readFileText(file));
}

export interface StudioLinkProps {
  draft: Draft;
  lang: Lang;
  onChange: (next: Draft) => void;
}

/** Local TMC Studio diagram import for one draft: picks a JSON export, validates it with @tmc/core and never sends data. */
export function StudioLink({ draft, lang, onChange }: StudioLinkProps) {
  const t = COPY[lang];
  const hintId = useId();
  const statusId = useId();
  const [status, setStatus] = useState<ImportStatus>({ kind: "idle" });
  const seqRef = useRef(0);
  const latestDraft = useRef(draft);
  latestDraft.current = draft;

  // A different draft starts with a clean status; pending file reads from the previous draft are ignored.
  useEffect(() => {
    seqRef.current += 1;
    setStatus({ kind: "idle" });
  }, [draft.id]);

  const board = draft.board;
  const preview = useMemo(() => {
    if (!board) return { html: "", failed: false };
    try {
      const html = renderBoardSvg(board, {
        library: draft.kind,
        title: t.previewLabel(board.name || t.untitledDiagram),
      });
      return { html, failed: false };
    } catch {
      return { html: "", failed: true };
    }
  }, [board, draft.kind, t]);

  async function importFile(file: File | undefined) {
    if (!file) return;
    const seq = ++seqRef.current;
    try {
      const result = await parseStudioBoardFile(file);
      if (seq !== seqRef.current) return;
      if (!result.ok) {
        const message =
          result.kind === "size"
            ? t.errors.tooLarge
            : result.kind === "empty"
              ? t.errors.empty
              : result.kind === "json"
                ? t.errors.invalidJson
                : t.errors.invalid;
        setStatus({ kind: "error", message, details: result.errors });
        return;
      }
      onChange({ ...latestDraft.current, board: result.board });
      setStatus({
        kind: "success",
        fileName: file.name,
        warnings: result.warnings,
      });
    } catch {
      if (seq === seqRef.current)
        setStatus({ kind: "error", message: t.errors.read, details: [] });
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    // Allow picking the same file again after fixing the diagram in Studio.
    input.value = "";
    void importFile(file);
  }

  function removeDiagram() {
    seqRef.current += 1;
    onChange({ ...latestDraft.current, board: null });
    setStatus({ kind: "idle" });
  }

  const details = status.kind === "error" ? status.details : [];
  const hiddenDetails = Math.max(0, details.length - MAX_VISIBLE_ERRORS);

  return (
    <section className="adm-studio" role="group" aria-label={t.regionLabel}>
      <div className="adm-studio__preview">
        {preview.html ? (
          <div className="adm-studio__svg">
            <img
              alt=""
              style={{ width: "100%" }}
              src={
                "data:image/svg+xml;charset=utf-8," +
                encodeURIComponent(preview.html)
              }
            />
          </div>
        ) : (
          <p className="adm-studio__preview-empty">
            {preview.failed ? t.previewFailed : t.noBoard}
          </p>
        )}
      </div>

      <div className="adm-studio__info">
        <div className="adm-studio__head">
          <h3 className="adm-studio__title">{t.heading}</h3>
          {board ? (
            <span className="adm-studio__meta">
              {board.name || t.untitledDiagram} ·{" "}
              {t.stepsCount(board.steps.length)}
            </span>
          ) : null}
        </div>
        <p className="adm-studio__hint" id={hintId}>
          {t.hint}
        </p>

        {status.kind === "success" ? (
          <div
            className="adm-studio__status adm-studio__status--ok"
            id={statusId}
            role="status"
          >
            <p>{t.importSuccess(status.fileName)}</p>
            {status.warnings.length > 0 ? (
              <div className="adm-studio__warnings">
                <p>{t.warnings(status.warnings.length)}</p>
                <ul>
                  {status.warnings
                    .slice(0, MAX_VISIBLE_ERRORS)
                    .map((warning) => (
                      <li key={warning}>
                        <code>{warning}</code>
                      </li>
                    ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}

        {status.kind === "error" ? (
          <div
            className="adm-studio__status adm-studio__status--error"
            id={statusId}
            role="alert"
          >
            <p>{status.message}</p>
            {details.length > 0 ? (
              <ul>
                {details.slice(0, MAX_VISIBLE_ERRORS).map((error) => (
                  <li key={error}>
                    <code>{error}</code>
                  </li>
                ))}
              </ul>
            ) : null}
            {hiddenDetails > 0 ? <p>{t.moreErrors(hiddenDetails)}</p> : null}
          </div>
        ) : null}
      </div>

      <div className="adm-studio__actions">
        <label className="adm-studio__file" title={t.fileHint}>
          <input
            className="adm-studio__file-input"
            type="file"
            onChange={handleFileChange}
            aria-label={t.chooseFile}
            aria-describedby={hintId}
          />
          <span className="adm-studio__btn adm-studio__btn--primary">
            {t.chooseFile}
          </span>
        </label>
        {board ? (
          <button
            type="button"
            className="adm-studio__btn"
            onClick={removeDiagram}
          >
            {t.removeDiagram}
          </button>
        ) : null}
        <a
          className="adm-studio__btn adm-studio__btn--link"
          href={studioUrl(lang)}
          target="_blank"
          rel="noopener noreferrer"
          title={t.openStudioHint}
        >
          {t.openStudio} <span aria-hidden="true">↗</span>
        </a>
      </div>
    </section>
  );
}
