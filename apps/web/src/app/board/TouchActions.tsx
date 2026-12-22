import { useTranslation } from "@tmc/ui";
import { useBoardStore } from "../../store";
import "./touchActions.css";

const paths = {
  run: "M3 19 13 9 M17 5l2-2 M11 3h8v8",
  pass: "M3 20 20 3 M9 3h11v11",
  curve: "M3 20Q3 4 20 5 M14 1l6 4-5 6",
  dribble: "M3 21c-3-7 10-2 7-9s10-2 10-9 M13 4l7-1 1 7",
  scale:
    "M4 10V4h6 M4 4l6 6 M20 14v6h-6 M20 20l-6-6 M13 4q7 1 7 7 M4 13q1 7 7 7",
  copy: "M8 8h13v13H8z M15 5V3H3v12h2",
  more: "M3 6h5m4 0h9M3 18h10m4 0h4M8 4h4v4H8zM13 16h4v4h-4z",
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
      <path
        d={paths[icon]}
        strokeDasharray={icon === "run" ? "4 3" : undefined}
      />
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

type Action = { icon: Exclude<Icon, "delete" | "look" | "ball" | "straight">; label: string; run: () => void };
type MenuProps = {
  x: number;
  y: number;
  width: number;
  height: number;
  name: string;
  close: () => void;
  actions: Action[];
};

export function PlayerWheel({
  x,
  y,
  width,
  height,
  name,
  close,
  actions,
}: MenuProps) {
  const { language } = useTranslation();
  const short = {
    pl: { scale: "Skala", dribble: "Prowadź" },
    en: { scale: "Scale", dribble: "Dribble" },
    es: { scale: "Escala", dribble: "Conducir" },
  }[language];
  const radial = Math.min(x, width - x, y, height - y) >= 142;
  const left = radial ? x - 138 : Math.max(4, Math.min(width - 284, x - 140));
  const top = radial
    ? y - 138
    : y > height / 2
      ? Math.max(4, y - 184)
      : Math.min(height - 148, y + 40);
  return (
    <div
      role="group"
      aria-label={name}
      data-testid="touch-tools"
      className={radial ? "player-wheel" : "player-wheel compact"}
      style={{ left, top: Math.max(4, top) }}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      {actions.map(({ icon, label, run }, index) => {
        const angle = ((index < 4 ? index : index + 1) * Math.PI) / 4;
        return (
          <button
            type="button"
            key={icon}
            aria-label={label}
            onClick={run}
            data-testid={"touch-" + icon}
            style={
              radial
                ? {
                    left: 104 + 98 * Math.sin(angle),
                    top: 106 - 98 * Math.cos(angle),
                  }
                : undefined
            }
          >
            <span>
              <Glyph icon={icon} />
            </span>
            {icon === "scale" || icon === "dribble" ? short[icon] : label}
          </button>
        );
      })}
      <TouchDelete close={close} />
    </div>
  );
}
