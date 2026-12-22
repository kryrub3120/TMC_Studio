import { useTranslation } from "@tmc/ui";

/** Player numbers match the inspector, quick edit and squad rules: 1–99. */
export const MIN_PLAYER_NUMBER = 1;
export const MAX_PLAYER_NUMBER = 99;

function isValidNumber(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function clampPlayerNumber(value: number): number {
  return Math.max(
    MIN_PLAYER_NUMBER,
    Math.min(MAX_PLAYER_NUMBER, Math.round(value)),
  );
}

/**
 * Next player number for one tap. Missing numbers start at 1 and the result
 * never leaves 1–99, so repeated taps stop at the limit instead of drifting.
 */
export function stepPlayerNumber(
  current: number | null | undefined,
  delta: -1 | 1,
): number {
  if (!isValidNumber(current)) return MIN_PLAYER_NUMBER;
  return clampPlayerNumber(current + delta);
}

type Props = {
  value: number | null | undefined;
  /** Apply delta to the freshest value (functional state update). */
  onStep: (delta: -1 | 1) => void;
};

/**
 * Touch-friendly replacement for the numeric keyboard in the player's More
 * menu: minus/plus buttons with 44 px targets and a live number readout.
 */
export function PlayerNumberStepper({ value, onStep }: Props) {
  const { t } = useTranslation();
  const shown = isValidNumber(value) ? value : null;
  const canDecrease = shown !== null && shown > MIN_PLAYER_NUMBER;
  const canIncrease = shown === null || shown < MAX_PLAYER_NUMBER;
  return (
    <div
      role="group"
      aria-label={t("inspector.number")}
      className="flex shrink-0 items-center gap-1"
    >
      <button
        type="button"
        data-testid="touch-number-minus"
        aria-label={t("inspector.decreaseNumberAria")}
        disabled={!canDecrease}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-white/10 text-xl leading-none active:bg-white/30 disabled:opacity-40"
        onClick={() => onStep(-1)}
      >
        −
      </button>
      <output
        data-testid="touch-number-value"
        aria-label={t("inspector.number")}
        className="inline-flex h-11 min-w-8 items-center justify-center rounded-xl bg-white/10 px-1 text-base font-semibold tabular-nums"
      >
        {shown ?? "–"}
      </output>
      <button
        type="button"
        data-testid="touch-number-plus"
        aria-label={t("inspector.increaseNumberAria")}
        disabled={!canIncrease}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-white/10 text-xl leading-none active:bg-white/30 disabled:opacity-40"
        onClick={() => onStep(1)}
      >
        +
      </button>
    </div>
  );
}
