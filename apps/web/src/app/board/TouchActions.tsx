import { useTranslation } from "@tmc/ui";
import { useBoardStore } from "../../store";
import "./touchActions.css";

const paths = {
  copy: "M8 8h13v13H8z M15 5V3H3v12h2",
  look: "M2 12Q12-1 22 12Q12 25 2 12Z M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6",
  ball: "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20 M12 8l4 3-1.5 4.5h-5L8 11z",
  straight: "M3 12h17 M15 6l6 6-6 6",
  delete: "M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7m4-7v7",
};
type Icon = keyof typeof paths;
function Glyph({ icon }: { icon: Icon }) {
  return (
    <svg
      aria-hidden="true"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[icon]} />
    </svg>
  );
}

export function TouchDelete({
  count = 1,
  close,
}: {
  count?: number;
  close: () => void;
}) {
  const { language } = useTranslation();
  const label = { pl: "Usuń", en: "Delete", es: "Borrar" }[language];
  return (
    <button
      type="button"
      className="touch-trash"
      data-testid="touch-delete"
      aria-label={count > 1 ? label + " (" + count + ")" : label}
      onClick={() => {
        useBoardStore.getState().deleteSelected();
        close();
      }}
    >
      <Glyph icon="delete" />
      {count > 1 && <span>{count}</span>}
    </button>
  );
}

/** The copy becomes the selection, so another tap makes the next one. */
export function TouchCopy({ count }: { count: number }) {
  const { t } = useTranslation();
  const label = t("contextMenu.duplicate");
  return (
    <button
      type="button"
      className="touch-act"
      data-testid="touch-duplicate"
      aria-label={count > 1 ? label + " (" + count + ")" : label}
      onClick={() => useBoardStore.getState().duplicateSelected()}
    >
      <Glyph icon="copy" />
    </button>
  );
}

export function TouchFaceBall({ id }: { id: string }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className="touch-act"
      data-testid="touch-face-ball"
      aria-label={t("contextMenu.faceBall")}
      onClick={() => useBoardStore.getState().facePlayersToBall(id)}
    >
      <Glyph icon="look" />
      <span className="max-sm:hidden">{t("contextMenu.faceBall")}</span>
      <span className="sm:hidden">{t("contextMenu.faceBallShort")}</span>
    </button>
  );
}

/** With the ball followed: whether this player follows it, too. */
export function TouchFollow({ id, follows }: { id: string; follows: boolean }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className="touch-act"
      data-testid="touch-follow"
      aria-pressed={follows}
      onClick={() => useBoardStore.getState().setFollowsBall([id], !follows)}
    >
      <Glyph icon="ball" />
      {t(follows ? "contextMenu.unfollowBallShort" : "contextMenu.followBallShort")}
    </button>
  );
}

export function TouchStraighten({ id }: { id: string }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className="touch-act"
      data-testid="touch-straighten"
      onClick={() => useBoardStore.getState().setMotionPath(id)}
    >
      <Glyph icon="straight" />
      {t("contextMenu.straighten")}
    </button>
  );
}
