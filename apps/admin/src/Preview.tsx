import { useEffect, useId, useMemo, useState } from "react";
import { renderBoardSvg } from "@tmc/board-svg";
import type { BoardDocument } from "@tmc/core";
import type { Draft, Lang } from "./types";
import { defenceFields, defenceLabel } from "./defence";
import "./preview.css";

interface CardCopy {
  previewLabel: string;
  kind: Record<Draft["kind"], string>;
  free: Record<Draft["kind"], string>;
  premium: string;
  players: Record<Draft["kind"], string>;
  area: string;
  setup: string;
  setupThrowin: string;
  step: string;
  diagram: Record<Draft["kind"], string>;
  description: string;
  coaching: string;
  mistakes: string;
  progression: string;
  easier: string;
  harder: string;
  variants: string;
  previous: string;
  next: string;
  play: string;
  pause: string;
  printCard: Record<Draft["kind"], string>;
  noDiagram: string;
  noSteps: string;
  untitled: string;
  emptyTitle: string;
  emptyHint: string;
  revision: string;
}

const copy: Record<Lang, CardCopy> = {
  en: {
    previewLabel: "Card preview",
    kind: { rondo: "Rondo", throwin: "Throw-in", defence: "Defence" },
    free: {
      rondo: "Free in full",
      throwin: "Free in full",
      defence: "Free in full",
    },
    premium: "Premium",
    players: {
      rondo: "Players",
      throwin: "Players involved",
      defence: "Players",
    },
    area: "Area",
    setup: "Setup",
    setupThrowin: "Starting positions",
    step: "Step",
    diagram: {
      rondo: "Rondo diagram",
      throwin: "Throw-in diagram",
      defence: "Drill diagram",
    },
    description: "Description and rules",
    coaching: "Coaching points",
    mistakes: "Common mistakes",
    progression: "Progression",
    easier: "Easier",
    harder: "Harder",
    variants: "Variations",
    previous: "Previous step",
    next: "Next step",
    play: "Play steps",
    pause: "Pause",
    printCard: {
      rondo: "Pitch-side card",
      throwin: "A4 match card",
      defence: "A4 drill card",
    },
    noDiagram: "No diagram yet",
    noSteps: "No steps yet",
    untitled: "Untitled draft",
    emptyTitle: "Nothing to preview yet",
    emptyHint:
      "Fill in the title, description or add a diagram to see the card.",
    revision: "Revision",
  },
  pl: {
    previewLabel: "Podgląd karty",
    kind: { rondo: "Rondo", throwin: "Wrzut z autu", defence: "Obrona" },
    free: {
      rondo: "Za darmo, w całości",
      throwin: "Za darmo, w całości",
      defence: "Za darmo, w całości",
    },
    premium: "Premium",
    players: {
      rondo: "Zawodnicy",
      throwin: "Zawodnicy w akcji",
      defence: "Zawodnicy",
    },
    area: "Pole",
    setup: "Ustawienie",
    setupThrowin: "Ustawienie wyjściowe",
    step: "Krok",
    diagram: {
      rondo: "Diagram ronda",
      throwin: "Diagram schematu autu",
      defence: "Diagram ćwiczenia",
    },
    description: "Opis i zasady",
    coaching: "Punkty coachingowe",
    mistakes: "Typowe błędy",
    progression: "Progresja",
    easier: "Łatwiej",
    harder: "Trudniej",
    variants: "Warianty",
    previous: "Poprzedni krok",
    next: "Następny krok",
    play: "Odtwórz kroki",
    pause: "Wstrzymaj",
    printCard: {
      rondo: "Karta na boisko",
      throwin: "Karta meczowa A4",
      defence: "Karta ćwiczenia A4",
    },
    noDiagram: "Brak diagramu",
    noSteps: "Brak kroków",
    untitled: "Szkic bez tytułu",
    emptyTitle: "Nie ma jeszcze czego pokazać",
    emptyHint: "Uzupełnij tytuł, opis albo dodaj diagram, aby zobaczyć kartę.",
    revision: "Wersja",
  },
  es: {
    previewLabel: "Vista previa de la ficha",
    kind: { rondo: "Rondo", throwin: "Saque de banda", defence: "Defensa" },
    free: {
      rondo: "Gratis y completo",
      throwin: "Gratis y completa",
      defence: "Gratis y completo",
    },
    premium: "Premium",
    players: {
      rondo: "Jugadores",
      throwin: "Jugadores que intervienen",
      defence: "Jugadores",
    },
    area: "Espacio",
    setup: "Colocación",
    setupThrowin: "Posiciones iniciales",
    step: "Paso",
    diagram: {
      rondo: "Diagrama del rondo",
      throwin: "Diagrama del saque",
      defence: "Diagrama del ejercicio",
    },
    description: "Descripción y reglas",
    coaching: "Puntos clave",
    mistakes: "Errores comunes",
    progression: "Progresión",
    easier: "Más fácil",
    harder: "Más difícil",
    variants: "Variantes",
    previous: "Paso anterior",
    next: "Paso siguiente",
    play: "Reproducir pasos",
    pause: "Pausar",
    printCard: {
      rondo: "Ficha para la banda",
      throwin: "Ficha de partido A4",
      defence: "Ficha del ejercicio A4",
    },
    noDiagram: "Aún no hay diagrama",
    noSteps: "Aún no hay pasos",
    untitled: "Borrador sin título",
    emptyTitle: "Aún no hay nada que previsualizar",
    emptyHint:
      "Completa el título, la descripción o añade un diagrama para ver la ficha.",
    revision: "Versión",
  },
};

function cleanList(items: string[]): string[] {
  return items.map((item) => item.trim()).filter(Boolean);
}

function Notes({
  title,
  items,
  className = "",
}: {
  title: string;
  items: string[];
  className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <section className={`adm-preview__notes ${className}`.trim()}>
      <h2>{title}</h2>
      <ul>
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

function Diagram({
  board,
  kind,
  title,
  stepIndex,
  setupOnly,
  activeAction,
  emptyLabel,
}: {
  board: BoardDocument | null;
  kind: Draft["kind"];
  title: string;
  stepIndex: number;
  setupOnly: boolean;
  activeAction?: number;
  emptyLabel: string;
}) {
  const markup = useMemo(
    () =>
      board
        ? renderBoardSvg(board, {
            library: kind,
            title,
            stepIndex,
            setupOnly,
            activeAction,
          })
        : "",
    [board, kind, title, stepIndex, setupOnly, activeAction],
  );
  if (!board) {
    return (
      <div className="adm-preview__diagram adm-preview__diagram--empty">
        <p>{emptyLabel}</p>
      </div>
    );
  }
  // renderBoardSvg escapes every text node and validates paint colors, so this never injects raw user HTML.
  return (
    <div className="adm-preview__diagram">
      <img
        alt=""
        style={{ width: "100%" }}
        src={"data:image/svg+xml;charset=utf-8," + encodeURIComponent(markup)}
      />
    </div>
  );
}

export function Preview({ draft, lang }: { draft: Draft; lang: Lang }) {
  const t = copy[lang];
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const sliderId = useId();

  const title = draft.title.trim();
  const description = draft.description.trim();
  const players = draft.players.trim();
  const zone = draft.zone.trim();
  const steps = cleanList(draft.steps);
  const coaching = cleanList(draft.coaching);
  const mistakes = cleanList(draft.mistakes);
  const easier = cleanList(draft.easier);
  const harder = cleanList(draft.harder);
  const variants = cleanList(draft.variants);
  const boardSteps = draft.board?.steps.length ?? 0;
  const lastStep = Math.max(steps.length, Math.max(0, boardSteps - 1));

  useEffect(() => {
    setStep(0);
    setPlaying(false);
  }, [draft.id]);

  useEffect(() => {
    if (step > lastStep) setStep(lastStep);
  }, [lastStep, step]);

  useEffect(() => {
    if (draft.kind !== "throwin" || !playing || step >= lastStep) return;
    const timer = window.setTimeout(() => {
      setStep(step + 1);
      if (step + 1 >= lastStep) setPlaying(false);
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [draft.kind, playing, step, lastStep]);

  function select(index: number) {
    setPlaying(false);
    setStep(index);
  }

  const empty =
    !title &&
    !description &&
    !players &&
    !zone &&
    !defenceFields.some(field => draft[field]) &&
    !draft.board &&
    steps.length === 0 &&
    coaching.length === 0 &&
    mistakes.length === 0 &&
    easier.length === 0 &&
    harder.length === 0 &&
    variants.length === 0;

  if (empty) {
    return (
      <section
        className="adm-preview adm-preview--empty"
        data-kind={draft.kind}
        lang={lang}
        aria-label={t.previewLabel}
      >
        <div className="adm-preview__empty">
          <h2>{t.emptyTitle}</h2>
          <p>{t.emptyHint}</p>
        </div>
      </section>
    );
  }

  const stepLabel = (index: number) =>
    index === 0
      ? draft.kind === "throwin"
        ? t.setupThrowin
        : t.setup
      : `${t.step} ${index}`;
  const caption =
    step === 0
      ? draft.kind === "throwin"
        ? t.setupThrowin
        : t.setup
      : (steps[step - 1] ?? `${t.step} ${step}`);
  const isDrill = draft.kind !== "throwin";
  const facts: [string, string][] = [];
  if (players) facts.push([t.players[draft.kind], players]);
  if (zone && isDrill) facts.push([t.area, zone]);
  const hasDiagram = Boolean(draft.board) || lastStep > 0;
  const activeAction = draft.kind === "throwin" && step > 0 ? step : undefined;

  return (
    <section
      className="adm-preview"
      data-kind={draft.kind}
      lang={lang}
      aria-label={t.previewLabel}
    >
      <div className="adm-preview__grid">
        <article className="adm-preview__main">
          <div className="adm-preview__tags">
            <span className="adm-preview__tag">{t.kind[draft.kind]}</span>
            {draft.kind === "defence" && defenceFields.map(field => {
              const option = defenceLabel(field, draft[field], lang);
              return option && <span className="adm-preview__tag" key={field}>{option}</span>;
            })}
            {draft.kind === "throwin" && zone && (
              <span className="adm-preview__tag">{zone}</span>
            )}
            <span
              className={`adm-preview__access adm-preview__access--${draft.access}`}
            >
              {draft.access === "premium" ? t.premium : t.free[draft.kind]}
            </span>
          </div>
          <div>
            <h1
              className={
                title
                  ? "adm-preview__title"
                  : "adm-preview__title adm-preview__title--empty"
              }
            >
              {title || t.untitled}
            </h1>
            {description && (
              <p className="adm-preview__summary">{description}</p>
            )}
          </div>
          {facts.length > 0 && (
            <dl className="adm-preview__facts">
              {facts.map(([label, value]) => (
                <div className="adm-preview__fact" key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <figure className="adm-preview__card">
            {isDrill && hasDiagram && (
              <div
                className="adm-preview__controls"
                role="group"
                aria-label={t.diagram[draft.kind]}
              >
                {Array.from({ length: lastStep + 1 }, (_, index) => (
                  <button
                    key={index}
                    type="button"
                    aria-pressed={step === index}
                    className={`adm-preview__step-button${step === index ? " adm-preview__step-button--active" : ""}`}
                    onClick={() => select(index)}
                  >
                    {stepLabel(index)}
                  </button>
                ))}
              </div>
            )}
            {draft.kind === "throwin" && (
              <div
                className="adm-preview__controls"
                role="group"
                aria-label={t.diagram[draft.kind]}
              >
                <button
                  type="button"
                  className="adm-preview__btn adm-preview__btn--primary"
                  aria-label={playing ? t.pause : t.play}
                  disabled={lastStep === 0}
                  onClick={() => {
                    if (!playing && step >= lastStep) setStep(0);
                    setPlaying(!playing);
                  }}
                >
                  <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>
                </button>
                <button
                  type="button"
                  className="adm-preview__btn"
                  aria-label={t.previous}
                  disabled={step === 0}
                  onClick={() => select(step - 1)}
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="adm-preview__btn"
                  aria-label={t.next}
                  disabled={step === lastStep}
                  onClick={() => select(step + 1)}
                >
                  ›
                </button>
                <label className="adm-preview__slider" htmlFor={sliderId}>
                  {t.step} {step} / {lastStep}
                  <input
                    id={sliderId}
                    type="range"
                    min={0}
                    max={lastStep}
                    value={step}
                    disabled={lastStep === 0}
                    onChange={(event) => select(Number(event.target.value))}
                  />
                </label>
              </div>
            )}
            {isDrill && !hasDiagram ? (
              <div className="adm-preview__diagram adm-preview__diagram--empty">
                <p>{t.noDiagram}</p>
              </div>
            ) : (
              <Diagram
                board={draft.board}
                kind={draft.kind}
                title={t.diagram[draft.kind]}
                stepIndex={step}
                setupOnly={isDrill ? step === 0 && lastStep > 0 : step === 0}
                activeAction={activeAction}
                emptyLabel={t.noDiagram}
              />
            )}
            {isDrill ? (
              <figcaption className="adm-preview__caption">
                {caption}
              </figcaption>
            ) : (
              <>
                <p className="adm-preview__caption" aria-live="polite">
                  {caption}
                </p>
                {lastStep > 0 ? (
                  <ol className="adm-preview__steps">
                    <li>
                      <button
                        type="button"
                        className={`adm-preview__step-row${step === 0 ? " adm-preview__step-row--active" : ""}`}
                        aria-current={step === 0 ? "step" : undefined}
                        onClick={() => select(0)}
                      >
                        {t.setupThrowin}
                      </button>
                    </li>
                    {Array.from({ length: lastStep }, (_, index) => {
                      const number = index + 1;
                      return (
                        <li key={number}>
                          <button
                            type="button"
                            className={`adm-preview__step-row${step === number ? " adm-preview__step-row--active" : ""}`}
                            aria-current={step === number ? "step" : undefined}
                            onClick={() => select(number)}
                          >
                            <span className="adm-preview__step-number">
                              {number}
                            </span>
                            <span>{steps[index] ?? `${t.step} ${number}`}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <p className="adm-preview__hint">{t.noSteps}</p>
                )}
              </>
            )}
          </figure>
          {isDrill && steps.length > 0 && (
            <section>
              <h2 className="adm-preview__section-title">{t.description}</h2>
              <ol className="adm-preview__description-steps">
                {steps.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ol>
            </section>
          )}
          {(coaching.length > 0 || mistakes.length > 0) && (
            <div className="adm-preview__notes-grid">
              <Notes title={t.coaching} items={coaching} />
              <Notes title={t.mistakes} items={mistakes} />
            </div>
          )}
          {(easier.length > 0 || harder.length > 0) && (
            <section className="adm-preview__progression">
              <h2 className="adm-preview__section-title">{t.progression}</h2>
              <div className="adm-preview__notes-grid">
                <Notes
                  title={t.easier}
                  items={easier}
                  className="adm-preview__notes--surface"
                />
                <Notes
                  title={t.harder}
                  items={harder}
                  className="adm-preview__notes--surface"
                />
              </div>
            </section>
          )}
          <Notes title={t.variants} items={variants} />
          <p className="adm-preview__meta">
            {draft.id && <span>{draft.id}</span>}
            <span>
              {t.revision} {draft.revision}
            </span>
          </p>
        </article>
        <aside className="adm-preview__sidebar">
          <div className="adm-preview__side-card">
            <h2>{t.printCard[draft.kind]}</h2>
            <div className="adm-preview__print">
              <p className="adm-preview__print-title">{title || t.untitled}</p>
              <Diagram
                board={draft.board}
                kind={draft.kind}
                title={t.diagram[draft.kind]}
                stepIndex={0}
                setupOnly
                emptyLabel={t.noDiagram}
              />
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
