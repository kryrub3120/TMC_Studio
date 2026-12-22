import { PlayerWheel, TouchDelete } from "./TouchActions";
import { FieldIcon, type FieldIconName } from "./FieldIcons";
import { PlayerTransform } from "./PlayerTransform";
import { TouchInk } from "./TouchInk";
import { TouchArrowPreview } from "./TouchArrowPreview";
import {
  PlayerNumberStepper,
  clampPlayerNumber,
  stepPlayerNumber,
} from "./PlayerNumberStepper";
import { useRef, useState } from "react";
import { useTranslation } from "@tmc/ui";
import type {
  PlayerElement,
  Position,
  ArrowType,
  EquipmentType,
} from "@tmc/core";
import { standingDirection } from "@tmc/core";
import { useBoardStore } from "../../store";
import { hasAutoFacing } from "../../utils/autoFacing";

const accessible = {
  pl: {
    field: "Narzędzia boiska",
    player: "Narzędzia zawodnika",
    smaller: "Pomniejsz zawodnika",
    larger: "Powiększ zawodnika",
    home: "Swoi — dodaj zawodnika",
    away: "Rywale — dodaj zawodnika",
  },
  en: {
    field: "Pitch tools",
    player: "Player tools",
    smaller: "Decrease player size",
    larger: "Increase player size",
    home: "Home — add player",
    away: "Away — add player",
  },
  es: {
    field: "Herramientas del campo",
    player: "Herramientas del jugador",
    smaller: "Reducir jugador",
    larger: "Ampliar jugador",
    home: "Local — añadir jugador",
    away: "Rival — añadir jugador",
  },
};

const labels = {
  pl: [
    "Ruch",
    "Podanie",
    "Prowadzenie",
    "Więcej",
    "Obrót",
    "Kopia",
    "Usuń",
    "Wróć",
    "Swoi",
    "Rywale",
    "Piłka",
    "Strefa",
    "Tekst",
    "Pachołek",
    "Przeciągnij do celu",
    "Anuluj",
    "Numer",
    "Nazwa",
    "Zapisz",
    "Kolor",
    "Łuk",
    "Rysuj",
    "Elipsa",
    "Skala i obrót",
    "Sprzęt",
    "Bramka",
    "Manekin",
    "Pachołek",
    "Drabinka",
    "Obręcz",
    "Płotek",
    "Tyczka",
  ],
  en: [
    "Run",
    "Pass",
    "Dribble",
    "More",
    "Rotate",
    "Copy",
    "Delete",
    "Back",
    "Home",
    "Away",
    "Ball",
    "Zone",
    "Text",
    "Cone",
    "Drag to target",
    "Cancel",
    "Number",
    "Name",
    "Save",
    "Color",
    "Curve",
    "Draw",
    "Ellipse",
    "Scale & rotate",
    "Equipment",
    "Goal",
    "Mannequin",
    "Cone",
    "Ladder",
    "Hoop",
    "Hurdle",
    "Pole",
  ],
  es: [
    "Carrera",
    "Pase",
    "Conducción",
    "Más",
    "Girar",
    "Copiar",
    "Borrar",
    "Volver",
    "Local",
    "Rival",
    "Balón",
    "Zona",
    "Texto",
    "Cono",
    "Arrastra al destino",
    "Cancelar",
    "Número",
    "Nombre",
    "Guardar",
    "Color",
    "Curva",
    "Dibujar",
    "Elipse",
    "Escala y giro",
    "Equipo",
    "Portería",
    "Maniquí",
    "Cono",
    "Escalera",
    "Aro",
    "Valla",
    "Pica",
  ],
};
const equipmentTypes: EquipmentType[] = [
  "goal",
  "mannequin",
  "cone",
  "ladder",
  "hoop",
  "hurdle",
  "pole",
];
type Props = {
  selectInkAt: (x: number, y: number) => boolean;
  extended: boolean;
  player?: PlayerElement;
  origin: Position;
  pan: Position;
  scale: number;
  width: number;
  height: number;
  close: () => void;
};
/** Two rows of tiles with their padding. */
const LYING_MENU_HEIGHT = 134;
/** The zoom bar lies over the lower edge of the board. */
const ZOOM_BAR_HEIGHT = 72;

export function TouchTools({
  selectInkAt,
  extended,
  player,
  origin,
  pan,
  scale,
  width,
  height,
  close,
}: Props) {
  const { language } = useTranslation();
  const l = labels[language];
  const names = accessible[language];
  const [more, setMore] = useState(extended && !!player);
  const [ink, setInk] = useState(false);
  const [equipment, setEquipment] = useState(false);
  const [transform, setTransform] = useState(false);
  const [arrow, setArrow] = useState<ArrowType | "curve">();
  const [end, setEnd] = useState<Position>();
  const [number, setNumber] = useState<number | null>(() =>
    typeof player?.number === "number" && Number.isFinite(player.number)
      ? clampPlayerNumber(player.number)
      : null,
  );
  const pointer = useRef<number | null>(null);
  const board = useBoardStore.getState();
  const orientation = useBoardStore((s) => s.document.playerOrientationSettings);
  const showingVision = !!(orientation?.enabled && orientation.showVision && player?.showVision !== false);
  const visionLabels = {
    pl: ["Pokaż wizję", "Ukryj wizję"],
    en: ["Show vision", "Hide vision"],
    es: ["Mostrar visión", "Ocultar visión"],
  }[language];
  const x = origin.x * scale + pan.x,
    y = origin.y * scale + pan.y;
  const button = (
    label: string,
    action: () => void,
    id?: string,
    name?: string,
  ) => (
    <button
      type="button"
      key={label}
      data-testid={id}
      aria-label={name}
      className="inline-flex min-h-[44px] min-w-[44px] grow shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-white/10 px-2 active:bg-white/30"
      onClick={action}
    >
      {label}
    </button>
  );
  // A phone lying down has no height for four rows, so the pitch menu gets two long ones.
  const lying = !player && height < 480 && width >= 640;
  /** In the pitch menu everything has the same size, one row for one subject. */
  const tile = (icon: FieldIconName, label: string, action: () => void, id: string, span = 3, name?: string) => (
    <button type="button" key={id} data-testid={id} aria-label={name} onClick={action}
      className="flex min-h-[56px] min-w-0 flex-col items-center justify-center gap-1 whitespace-nowrap rounded-2xl bg-white/10 text-xs font-semibold active:bg-white/30"
      style={{ gridColumn: `span ${lying ? (equipment || span === 3 && !id.startsWith("touch-arrow-") ? 7 : 8) : span}` }}>
      <FieldIcon name={icon} />
      {label}
    </button>
  );
  const arrows: [ArrowType, string][] = [
    ["pass", l[1]],
    ["run", { pl: "Bieg", en: "Run", es: "Carrera" }[language]],
    ["shoot", { pl: "Strzał", en: "Shot", es: "Tiro" }[language]],
    ["dribble", { pl: "Drybling", en: "Dribble", es: "Regate" }[language]],
  ];
  function place(action: () => void) {
    const previous = board.cursorPosition;
    board.setCursorPosition(origin);
    action();
    board.setCursorPosition(previous);
    close();
  }
  function point(e: React.PointerEvent) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }
  if (transform && player)
    return (
      <PlayerTransform
        player={hasAutoFacing(board.document) ? { ...player, orientation: standingDirection(player, board.elements) } : player}
        x={x}
        y={y}
        scale={scale}
        cancel={l[15]}
        close={() => setTransform(false)}
      />
    );
  if (ink)
    return (
      <TouchInk
        selectInkAt={selectInkAt}
        pan={pan}
        scale={scale}
        width={width}
        height={height}
        close={close}
      />
    );
  if (arrow)
    return (
      <div
        data-testid="touch-draw"
        role="group"
        aria-label={l[14]}
        className="absolute inset-0 z-30 touch-none"
        onPointerDown={(e) => {
          if (!e.isPrimary) {
            pointer.current = null;
            setEnd(undefined);
            return;
          }
          pointer.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          setEnd(point(e));
        }}
        onPointerMove={(e) => {
          if (pointer.current === e.pointerId) setEnd(point(e));
        }}
        onPointerCancel={() => {
          pointer.current = null;
          setEnd(undefined);
        }}
        onPointerUp={(e) => {
          if (pointer.current !== e.pointerId) return;
          pointer.current = null;
          setEnd(undefined);
          const p = point(e);
          if (
            p.x < 0 ||
            p.y < 0 ||
            p.x > width ||
            p.y > height ||
            Math.hypot(p.x - x, p.y - y) < 20 * scale
          )
            return;
          board.startDrawing(origin);
          board.updateDrawing({
            x: (p.x - pan.x) / scale,
            y: (p.y - pan.y) / scale,
          });
          const dx = (p.x - x) / scale,
            dy = (p.y - y) / scale;
          board.finishArrowDrawing(
            arrow === "curve" ? "pass" : arrow,
            arrow === "curve"
              ? { x: origin.x + dx / 2 - dy / 4, y: origin.y + dy / 2 + dx / 4 }
              : undefined,
          );
          close();
        }}
      >
        <svg className="pointer-events-none absolute inset-0 h-full w-full">
          <circle
            cx={x}
            cy={y}
            r={22}
            stroke="white"
            fill="none"
            strokeWidth={2}
          />
          {end && <TouchArrowPreview start={{ x, y }} end={end} kind={arrow} />}
        </svg>
        <div
          className="absolute left-1/2 top-2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-xl bg-slate-950 p-1 text-sm text-white"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {l[14]}
          {button(l[15], () => setArrow(undefined))}
        </div>
      </div>
    );
  if (player && !more)
    return (
      <PlayerWheel
        x={x}
        y={y}
        width={width}
        height={height}
        close={close}
        name={names.player}
        actions={[
          { icon: "run", label: l[0], run: () => setArrow("run") },
          { icon: "pass", label: l[1], run: () => setArrow("pass") },
          { icon: "dribble", label: l[2], run: () => setArrow("dribble") },
          { icon: "curve", label: l[20], run: () => setArrow("curve") },
          { icon: "copy", label: l[5], run: board.duplicateSelected },
          { icon: "scale", label: l[23], run: () => setTransform(true) },
          { icon: "more", label: l[3], run: () => setMore(true) },
        ]}
      />
    );
  const w = Math.min(width - 8, lying ? 680 : more ? 324 : 364);
  // Anchor the near edge to the tapped spot. Each locale wraps into its own
  // number of rows, so a fixed height can cover the player or clip actions.
  const above = y > height / 2;
  const available = (above ? y : height - y) - 40;
  return (
    <div
      data-testid="touch-tools"
      role="group"
      aria-label={equipment ? l[24] : player ? names.player : names.field}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
      className={`absolute z-30 gap-1.5 overflow-auto rounded-[26px] bg-slate-950 p-2 text-sm text-white shadow-xl ${player ? "flex flex-wrap" : lying ? "grid grid-cols-[repeat(56,minmax(0,1fr))] !gap-x-0.5" : "grid grid-cols-12"}`}
      style={{
        width: w,
        maxHeight: lying ? height - 8 : Math.max(52, available),
        left: Math.max(4, Math.min(width - w - 4, x - w / 2)),
        ...(lying ? { top: Math.max(4, Math.min(height - LYING_MENU_HEIGHT - ZOOM_BAR_HEIGHT, above ? y - 36 - LYING_MENU_HEIGHT : y + 36)) } : above ? { bottom: height - y + 36 } : { top: y + 36 }),
      }}
    >
      {player ? (
        <>
          <TouchDelete close={close} />
          {button(
            "−",
            () => board.resizeSelected(0.9),
            undefined,
            names.smaller,
          )}
          {button(
            "+",
            () => board.resizeSelected(1.1),
            undefined,
            names.larger,
          )}
          {button(l[4], () => board.setPlayerOrientation([player.id], 45))}
          {button(l[5], board.duplicateSelected)}
          <button type="button" className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-emerald-300/15 font-semibold text-emerald-200"
            data-testid="touch-vision-toggle" onClick={() => {
              if (board.isElementLocked(player.id)) return;
              board.showVision([player.id], !showingVision, 'step');
              close();
            }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>
              {showingVision && <path d="M3 3L21 21"/>}
            </svg>
            {visionLabels[showingVision ? 1 : 0]}
          </button>
          <form
            className="flex w-full flex-col gap-1"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const label = String(data.get("label")).trim();
              board.updateSelectedElement({
                number,
                label,
                showLabel: !!label,
                ...((
                  e.currentTarget.elements.namedItem(
                    "color",
                  ) as HTMLInputElement
                ).dataset.changed
                  ? { color: String(data.get("color")) }
                  : {}),
              });
              setMore(false);
            }}
          >
            <div className="flex w-full items-center gap-1">
              <PlayerNumberStepper
                value={number}
                onStep={(delta) =>
                  setNumber((current) => stepPlayerNumber(current, delta))
                }
              />
              <input
                aria-label={l[17]}
                placeholder={l[17]}
                className="h-11 min-w-0 flex-1 rounded-xl px-2 text-base text-black"
                name="label"
                maxLength={24}
                defaultValue={player.label}
              />
            </div>
            <div className="flex w-full items-center gap-1">
              <input
                aria-label={l[19]}
                className="h-11 w-11"
                type="color"
                onChange={(e) => {
                  e.target.dataset.changed = "true";
                }}
                name="color"
                defaultValue={player.color ?? "#2563eb"}
              />
              <button
                className="min-h-11 flex-1 rounded-xl bg-emerald-300 px-2 font-semibold text-slate-950"
                type="submit"
              >
                {l[18]}
              </button>
            </div>
          </form>
          {button(l[7], () => setMore(false))}
        </>
      ) : equipment ? (
        <>
          {equipmentTypes.map((type, i) =>
            tile(type, l[25 + i], () => place(() => board.addEquipmentAtCursor(type)), "touch-equipment-" + type),
          )}
          {tile("back", l[7], () => setEquipment(false), "touch-equipment-back")}
        </>
      ) : (
        <>
          {tile("home", l[8], () => place(() => board.addPlayerAtCursor("home")), "touch-home", 4, names.home)}
          {tile("away", l[9], () => place(() => board.addPlayerAtCursor("away")), "touch-away", 4, names.away)}
          {tile("ball", l[10], () => place(board.addBallAtCursor), "touch-ball", 4)}
          {arrows.map(([type, label]) => tile(type, label, () => setArrow(type), "touch-arrow-" + type))}
          {tile("zone", l[11], () => place(() => board.addZoneAtCursor()), "touch-zone")}
          {tile("ellipse", l[22], () => place(() => board.addZoneAtCursor("ellipse")), "touch-ellipse")}
          {tile("draw", l[21], () => setInk(true), "touch-ink-start")}
          {tile("text", l[12], () => place(board.addTextAtCursor), "touch-text")}
          {(["cone", "goal", "mannequin"] as const).map((type) =>
            tile(type, l[25 + equipmentTypes.indexOf(type)], () => place(() => board.addEquipmentAtCursor(type)), "touch-" + type),
          )}
          {tile("equipment", l[24], () => setEquipment(true), "touch-equipment")}
        </>
      )}
    </div>
  );
}
