import type { ReactNode } from "react";
import { useTranslation } from "@tmc/ui";

type IconName =
  | "tap"
  | "hold"
  | "doubleTap"
  | "pitch"
  | "drag"
  | "resize"
  | "arrow"
  | "transform"
  | "view"
  | "undo"
  | "draw"
  | "cancel"
  | "focus";

type GuideItem = { icon: IconName; title: string; text: string };
type GuideCopy = { items: GuideItem[]; done: string };

const glyphs: Record<IconName, ReactNode> = {
  tap: (
    <path d="M9 12V6a2 2 0 1 1 4 0v5l3.8 1.4a2 2 0 0 1 1.3 2.4l-.8 3.2a3 3 0 0 1-2.9 2.2h-4.1a3 3 0 0 1-2.4-1.2L5 15.6a1.7 1.7 0 0 1 2.4-2.4L9 15" />
  ),
  hold: (
    <>
      <circle cx="12" cy="13" r="7.5" />
      <path d="M12 9v4l2.5 1.8M10 2h4" />
    </>
  ),
  doubleTap: (
    <>
      <circle cx="8" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="16" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <path d="M5 8a8 8 0 0 1 14 0M5 16a8 8 0 0 0 14 0" />
    </>
  ),
  pitch: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M12 5v14" />
      <circle cx="12" cy="12" r="2" />
    </>
  ),
  drag: (
    <path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
  ),
  resize: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
      <path d="M20.5 20.5l-6-6M20.5 15v5.5H15" />
    </>
  ),
  arrow: <path d="M5 19 19 5M11 5h8v8" />,
  transform: (
    <>
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <path d="M19 12a7 7 0 0 1-12 4.9M5 12a7 7 0 0 1 12-4.9M17 3v4h-4M7 21v-4h4" />
    </>
  ),
  view: (
    <>
      <circle cx="8" cy="8" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="16" cy="16" r="1.4" fill="currentColor" stroke="none" />
      <path d="M11 11l6-6M17 5h-4m4 0v4M13 13l-6 6M7 19h4m-4 0v-4" />
    </>
  ),
  undo: <path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />,
  draw: <path d="M4 20l4.2-1 10.4-10.4a2.1 2.1 0 0 0-3-3L5.2 16zM13.5 6.5l3 3" />,
  cancel: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9 9l6 6M15 9l-6 6" />
    </>
  ),
  focus: (
    <>
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
      <circle cx="12" cy="12" r="2" />
    </>
  ),
};

const copy: Record<"pl" | "en" | "es", GuideCopy> = {
  pl: { done: "Rozumiem", items: [
    { icon: "tap", title: "Stuknij zawodnika", text: "W menu kołowym wybierz strzałkę lub „Więcej”, żeby ukryć wizję." },
    { icon: "doubleTap", title: "Stuknij dwa razy", text: "Na murawie dodasz element lub zaczniesz rysować. Na zawodniku otworzysz menu." },
    { icon: "hold", title: "Przytrzymaj", text: "Na zawodniku otworzysz więcej opcji." },
    { icon: "resize", title: "Zmień rozmiar i kierunek", text: "Przeciągnij narożnik strefy lub koniec wachlarza zawodnika." },
    { icon: "draw", title: "Usuń kreskę", text: "Stuknij linię, a potem czerwony kosz." },
    { icon: "undo", title: "Cofnij lub ponów", text: "Użyj strzałek na dole lub stuknij puste boisko dwoma albo trzema palcami." },
    { icon: "view", title: "Powiększ boisko", text: "W trybie Focus użyj + i − w prawym dolnym rogu." },
    { icon: "pitch", title: "Otwórz skład", text: "Stuknij pasek składu lub przesuń go w górę. Znajdziesz tam też formacje i czyszczenie tablicy." },
  ] },
  en: { done: "Got it", items: [
    { icon: "tap", title: "Tap a player", text: "Choose an arrow or open More to hide vision." },
    { icon: "doubleTap", title: "Double tap", text: "Add an object or draw on empty grass. On a player, open the menu." },
    { icon: "hold", title: "Press and hold", text: "See more player options." },
    { icon: "resize", title: "Resize or rotate", text: "Drag a zone corner or the tip of a player’s vision cone." },
    { icon: "draw", title: "Erase a stroke", text: "Tap the line, then the red bin." },
    { icon: "undo", title: "Undo or redo", text: "Use the bottom arrows or tap empty grass with two or three fingers." },
    { icon: "view", title: "Zoom the pitch", text: "In Focus use + and − at the bottom right." },
    { icon: "pitch", title: "Open the squad", text: "Tap the squad button or swipe it up for formations and Clear board." },
  ] },
  es: { done: "Entendido", items: [
    { icon: "tap", title: "Toca un jugador", text: "Elige una flecha o abre Más para ocultar la visión." },
    { icon: "doubleTap", title: "Toca dos veces", text: "Añade un objeto o dibuja en el campo libre. Sobre un jugador se abre el menú." },
    { icon: "hold", title: "Mantén pulsado", text: "Verás más opciones del jugador." },
    { icon: "resize", title: "Cambia tamaño o dirección", text: "Arrastra una esquina de la zona o el extremo del cono de visión." },
    { icon: "draw", title: "Borra un trazo", text: "Toca la línea y luego la papelera roja." },
    { icon: "undo", title: "Deshacer y rehacer", text: "Usa las flechas de abajo o toca el campo libre con dos o tres dedos." },
    { icon: "view", title: "Ajusta el zoom", text: "En Focus usa + y − abajo a la derecha." },
    { icon: "pitch", title: "Abre la plantilla", text: "Toca la plantilla o deslízala hacia arriba para ver formaciones y borrar la pizarra." },
  ] },
};

function Glyph({ name }: { name: IconName }) {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {glyphs[name]}
    </svg>
  );
}

export function TouchGestureGuide({ close }: { close: () => void }) {
  const { language } = useTranslation();
  const guide = copy[language];
  return (
    <div data-testid="touch-gesture-guide" className="space-y-3 text-white">
      <ul className="grid gap-2">
        {guide.items.map((item) => (
          <li
            key={item.title}
            className="flex items-start gap-2.5 rounded-xl bg-white/[0.04] px-2.5 py-2 ring-1 ring-inset ring-white/5"
          >
            <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-emerald-300/10 text-emerald-300 ring-1 ring-inset ring-emerald-300/25">
              <Glyph name={item.icon} />
            </span>
            <span className="text-[13px] leading-snug text-slate-300">
              <strong className="font-semibold text-white">
                {item.title}
              </strong>{" "}
              {item.text}
            </span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={close}
        data-testid="touch-gesture-guide-close"
        className="min-h-11 w-full rounded-xl bg-emerald-300 px-4 text-sm font-semibold text-slate-950 active:bg-emerald-200"
      >
        {guide.done}
      </button>
    </div>
  );
}
