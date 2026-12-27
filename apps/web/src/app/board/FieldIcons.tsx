import type { ReactNode } from "react";

export type FieldIconName =
  | "home"
  | "away"
  | "ball"
  | "zone"
  | "ellipse"
  | "pass"
  | "run"
  | "shoot"
  | "dribble"
  | "draw"
  | "text"
  | "cone"
  | "equipment"
  | "goal"
  | "mannequin"
  | "ladder"
  | "hoop"
  | "hurdle"
  | "rebounder"
  | "pole"
  | "back";

// Sylwetka zawodnika wspólna dla „Swoi” i „Rywale” — rozróżnia je kolor tonu.
const player = (
  <>
    <circle cx="12" cy="7.5" r="3.5" />
    <path d="M5 20a7 7 0 0 1 14 0" />
  </>
);

const icons: Record<FieldIconName, ReactNode> = {
  home: player,
  away: player,
  ball: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5 15.6 10.1 14.2 14.3H9.8L8.4 10.1Z" />
      <path d="M12 3v4.5M19.9 7.8 15.6 10.1M18.2 18.5 14.2 14.3M5.8 18.5 9.8 14.3M4.1 7.8 8.4 10.1" />
    </>
  ),
  zone: (
    <rect
      x="3.5"
      y="5.5"
      width="17"
      height="13"
      rx="2"
      fill="currentColor"
      fillOpacity="0.18"
    />
  ),
  ellipse: (
    <ellipse
      cx="12"
      cy="12"
      rx="9"
      ry="6.5"
      fill="currentColor"
      fillOpacity="0.18"
    />
  ),
  pass: <path d="M4 20 20 4M10 4h10v10" />,
  run: (
    <>
      <path d="M4 20 16 8" strokeDasharray="3.5 4.5" />
      <path d="M10 4h10v10" />
    </>
  ),
  shoot: (
    <>
      <path d="M3 18 17 7M6.5 21.5 19.5 11" />
      <path d="M13 4.5 21 5l-1.5 8" />
    </>
  ),
  dribble: <path d="M3 20q-1-5 3-4t3-4 3-3 3-4M13 4h7v7" />,
  draw: (
    <>
      <path d="M4 20h4L20.5 7.5l-4-4L4 16Z" />
      <path d="M14.5 5.5 18.5 9.5" opacity="0.65" />
    </>
  ),
  text: <path d="M5 7V5h14v2M12 5v14M9 19h6" />,
  cone: (
    <>
      <path d="M12 4.5 18 18H6Z" />
      <path d="M8.6 13h6.8" opacity="0.65" />
      <path d="M4 20h16" />
    </>
  ),
  equipment: (
    <>
      <circle cx="9.5" cy="14" r="5" />
      <path d="M13.6 10.6 20 7.2v5.6l-6.4 1.4" />
    </>
  ),
  goal: (
    <>
      <path d="M4 19V7h16v12" />
      <path d="M8 7v12M16 7v12M4 11h16" opacity="0.65" />
    </>
  ),
  mannequin: (
    <>
      <circle cx="12" cy="5" r="2.3" />
      <rect x="8.8" y="8" width="6.4" height="9.5" rx="3.2" />
      <path d="M12 17.5V20M8.5 20h7" />
    </>
  ),
  ladder: <path d="M6.5 4v16M17.5 4v16M6.5 8.5h11M6.5 12.5h11M6.5 16.5h11" />,
  hoop: (
    <>
      <ellipse cx="12" cy="12" rx="9" ry="6.2" />
      <ellipse cx="12" cy="12" rx="5.4" ry="3.4" opacity="0.65" />
    </>
  ),
  rebounder: <path d="M7 6h10l3 13H4zM12 6v13M5.5 13h13" />,
  hurdle: <path d="M5.5 8h13M5.5 8v12M18.5 8v12M3 20h5M16 20h5" />,
  back: <path d="M20 12H5M11 5.5 4.5 12l6.5 6.5" />,
  pole: (
    <>
      <circle cx="12" cy="4" r="1.5" />
      <path d="M12 5.5v12.5" />
      <ellipse cx="12" cy="19.5" rx="4.2" ry="1.6" />
    </>
  ),
};

// Styl jak w TouchActions.tsx: kontur 24×24, `currentColor`, zaokrąglone końce.
// Kolory drużyn dla „Swoi”/„Rywale”, akcent dla pozostałych akcji.
const tones: Partial<Record<FieldIconName, string>> = {
  home: "text-team-home-light",
  away: "text-team-away-light",
  run: "text-orange-400",
  shoot: "text-red-400",
  dribble: "text-sky-400",
  pass: "text-white",
};

export function FieldIcon({
  name,
  className,
}: {
  name: FieldIconName;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={[
        "shrink-0",
        className ?? tones[name] ?? "text-emerald-300",
      ].join(" ")}
    >
      {icons[name]}
    </svg>
  );
}
