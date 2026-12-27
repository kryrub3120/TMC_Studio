import { TouchInk } from "./TouchInk";
import { useBoardPoints } from '../../store/useViewTurnStore';
import { TouchArrowPreview } from "./TouchArrowPreview";
import { PlayerTransform } from "./PlayerTransform";
import { PlayerForm } from "./wheel/PlayerForm";
import { RadialMenu, type RadialItem } from "./wheel/RadialMenu";
import { WheelIcon, type WheelIconName } from "./wheel/WheelIcon";
import { FieldIcon, type FieldIconName } from "./FieldIcons";
import { useRef, useState, type ReactNode } from "react";
import { SHARED_COLORS, useTranslation } from "@tmc/ui";
import type {
  ArrowType,
  BoardElement,
  EquipmentType,
  PlayerElement,
  Position,
  TextAlign,
} from "@tmc/core";
import {
  hasSetDirection,
  isArrowElement,
  isPlayerElement,
  isTextElement,
  isZoneElement,
  standingDirection,
  gazeOf,
} from "@tmc/core";
import { useBoardStore } from "../../store";
import { hasAutoFacing } from "../../utils/autoFacing";

const hints = {
  pl: ["Przeciągnij do celu", "Anuluj"],
  en: ["Drag to target", "Cancel"],
  es: ["Arrastra al destino", "Cancelar"],
};
const equipmentTypes: EquipmentType[] = [
  "cone",
  "goal",
  "mannequin",
  "ladder",
  "hoop",
  "hurdle",
  "pole",
  "rebounder",
];

type Props = {
  selectInkAt: (x: number, y: number) => boolean;
  /** The element the wheel was opened on; without it the wheel is for the empty pitch. */
  target?: BoardElement;
  /** Opened by the mouse: what needs two fingers gets buttons instead. */
  mouse?: boolean;
  origin: Position;
  pan: Position;
  scale: number;
  width: number;
  height: number;
  close: () => void;
  editText: (id: string) => void;
  /** Opens the look of a text (colour, plate, size), the same as from its toolbar. */
  styleText?: (id: string) => void;
};

export function TouchTools({
  selectInkAt,
  target: opened,
  mouse,
  origin,
  pan,
  scale,
  width,
  height,
  close,
  editText,
  styleText,
}: Props) {
  const { language, t } = useTranslation();
  const w = (key: string) => t(`wheel.${key}`);
  const l = hints[language];
  const elements = useBoardStore((s) => s.elements);
  const selectedIds = useBoardStore((s) => s.selectedIds);
  const points = useBoardPoints(pan, scale);
  const autoNumber = useBoardStore((s) => s.isAutoNumbering);
  const orientation = useBoardStore((s) => s.document.playerOrientationSettings);
  const isElementLocked = useBoardStore((s) => s.isElementLocked);
  const target = opened && elements.find((el) => el.id === opened.id);
  const several = !!target && selectedIds.length > 1;
  const player = !several && target && isPlayerElement(target) ? target : undefined;
  const [path, setPath] = useState<string[]>([]);
  const [mode, setMode] = useState<"number" | "color" | "transform" | "ink">();
  const [arrow, setArrow] = useState<ArrowType | "curve">();
  const [end, setEnd] = useState<Position>();
  const pointer = useRef<number | null>(null);
  const board = useBoardStore.getState();
  const { x, y } = points.screen(origin);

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
  /** One action on the selection, then the wheel is done. */
  const done = (action: () => void) => () => {
    action();
    close();
  };
  const item = (
    id: string,
    icon: WheelIconName,
    key: string,
    run: () => void,
    more?: Partial<RadialItem>,
  ): RadialItem => ({ id, icon: <WheelIcon name={icon} />, text: w(key), run, ...more });
  const tile = (id: string, icon: FieldIconName, key: string, run: () => void, name?: string): RadialItem => ({
    id,
    icon: <FieldIcon name={icon} />,
    text: w(key),
    name: name && w(name),
    run,
  });
  const open = (id: string) => () => setPath([...path, id]);

  if (mode === "transform" && player)
    return (
      <PlayerTransform
        player={hasAutoFacing(board.document) ? { ...player, orientation: standingDirection(player, board.elements) } : player}
        x={x}
        y={y}
        scale={scale}
        cancel={l[1]}
        close={() => setMode(undefined)}
      />
    );
  if (mode === "ink")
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
        aria-label={l[0]}
        className="absolute inset-0 z-40 touch-none"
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
          const tip = points.board(p);
          board.updateDrawing(tip);
          const dx = tip.x - origin.x,
            dy = tip.y - origin.y;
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
          {l[0]}
          <button type="button" className="min-h-11 rounded-full bg-white/10 px-3 active:bg-white/30" onClick={() => setArrow(undefined)}>
            {l[1]}
          </button>
        </div>
      </div>
    );

  const popup = (label: string, children: ReactNode) => {
    const size = Math.min(width - 8, 324);
    const above = y > height / 2;
    return (
      <div
        data-testid="touch-tools"
        role="group"
        aria-label={label}
        onKeyDown={(e) => {
          if (e.key === "Escape") close();
        }}
        className="absolute z-40 flex flex-wrap gap-1.5 overflow-auto rounded-[26px] bg-slate-950 p-2 text-sm text-white shadow-xl"
        style={{
          width: size,
          maxHeight: Math.max(52, (above ? y : height - y) - 40),
          left: Math.max(4, Math.min(width - size - 4, x - size / 2)),
          ...(above ? { bottom: height - y + 36 } : { top: y + 36 }),
        }}
      >
        {children}
        <button type="button" data-testid="touch-popup-back" className="min-h-11 w-full rounded-full bg-white/10 active:bg-white/30" onClick={() => setMode(undefined)}>
          {w("back")}
        </button>
      </div>
    );
  };
  if (mode === "number" && player)
    return popup(
      w("playerTools"),
      <>
          <PlayerForm player={player} saved={() => setMode(undefined)} />
      </>,
    );
  if (mode === "color") {
    const current = target && ("fillColor" in target ? target.fillColor : "color" in target ? target.color : undefined);
    return popup(
      w("color"),
      <div className="flex w-full flex-wrap justify-center gap-1.5">
        {SHARED_COLORS.map((color) => (
          <button
            type="button"
            key={color}
            data-testid={"wheel-color-" + color.slice(1)}
            aria-label={color}
            aria-pressed={current?.toLowerCase() === color.toLowerCase()}
            className="h-11 w-11 rounded-full border-2 border-white/60 aria-pressed:border-emerald-300 aria-pressed:ring-2 aria-pressed:ring-emerald-300"
            style={{ backgroundColor: color }}
            onClick={done(() => board.setSelectedColor(color))}
          />
        ))}
        <input
          type="color"
          aria-label={w("customColor")}
          className="h-11 w-11"
          defaultValue={current?.startsWith("#") && current.length === 7 ? current : "#2563eb"}
          onBlur={(e) => {
            if (e.target.dataset.changed) board.setSelectedColor(e.target.value);
          }}
          onChange={(e) => {
            e.target.dataset.changed = "true";
          }}
        />
      </div>,
    );
  }

  const locked = !!target && selectedIds.length > 0 && selectedIds.every((id) => isElementLocked(id));
  const off = { disabled: locked };
  const copy = item("copy", "copy", "copy", done(board.duplicateSelected));
  const lock = item(
    "lock",
    locked ? "unlock" : "lock",
    locked ? "unlock" : "lock",
    done(locked ? board.unlockSelected : board.lockSelected),
    { pressed: locked },
  );
  const order = item("order", "order", "order", open("order"), off);
  const color = item("color", "color", "color", () => setMode("color"), off);
  const size = (smaller: () => void, larger: () => void): RadialItem[] => [
    item("smaller", "smaller", "smaller", smaller, off),
    item("larger", "larger", "larger", larger, off),
  ];
  // With the ball followed, the chosen players can leave it or follow it again.
  const followers = orientation?.followBall
    ? elements.filter((el): el is PlayerElement => selectedIds.includes(el.id) && isPlayerElement(el) && !isElementLocked(el.id))
    : [];
  const follows = followers.some((p) => !hasSetDirection(p));
  const follow = followers.length
    ? item("follow", "follow", "followBall", done(() => board.setFollowsBall(followers.map((p) => p.id), !follows)), { pressed: follows })
    : undefined;
  const orderRing: RadialItem[] = (
    [
      ["front", "front"],
      ["forward", "forward"],
      ["backward", "backward"],
      ["toBack", "back"],
    ] as const
  ).map(([key, direction]) => item(key, key, key, () => board.reorderSelected(direction)));

  const arrowTile = (type: ArrowType | "curve", icon: WheelIconName, key: string, id: string) =>
    item(id, icon, key, () => setArrow(type));

  let rings: Record<string, RadialItem[]> = {};
  if (!target) {
    rings = {
      "": [
        tile("home", "home", "home", () => place(() => board.addPlayerAtCursor("home")), "homeName"),
        tile("away", "away", "away", () => place(() => board.addPlayerAtCursor("away")), "awayName"),
        tile("ball", "ball", "ball", () => place(board.addBallAtCursor)),
        tile("arrows", "pass", "arrow", open("arrows")),
        tile("zones", "zone", "zone", open("zones")),
        tile("equipment", "equipment", "equipment", open("equipment")),
        item("field-more", "more", "more", open("field-more")),
      ],
      arrows: (
        [
          ["pass", "pass", "pass"],
          ["run", "run", "run"],
          ["dribble", "dribble", "dribble"],
          ["shoot", "shoot", "shoot"],
        ] as const
      ).map(([type, icon, key]) => tile("arrow-" + type, icon, key, () => setArrow(type)))
        .concat(arrowTile("curve", "curve", "curve", "arrow-curve")),
      zones: [
        tile("zone", "zone", "rect", () => place(() => board.addZoneAtCursor())),
        tile("ellipse", "ellipse", "ellipse", () => place(() => board.addZoneAtCursor("ellipse"))),
      ],
      equipment: equipmentTypes.map((type) =>
        tile("equipment-" + type, type, type, () => place(() => board.addEquipmentAtCursor(type))),
      ),
      "field-more": [
        tile("text", "text", "text", () => place(board.addTextAtCursor)),
        tile("ink-start", "draw", "draw", () => setMode("ink")),
        { ...tile("team3", "home", "team3", () => place(() => board.addPlayerAtCursor("team3"))), name: w("team3Name") },
        { ...tile("team4", "away", "team4", () => place(() => board.addPlayerAtCursor("team4"))), name: w("team4Name") },
        item("paste", "paste", "paste", done(board.pasteClipboard)),
        item("select-all", "selectAll", "selectAll", done(board.selectAll), { name: w("selectAllName") }),
        item("auto-number", "number", "autoNumber", done(board.toggleAutoNumbering), { pressed: autoNumber }),
      ],
    };
  } else if (several) {
    rings = {
      "": [
        item("group", "group", "group", done(board.createGroup)),
        item("ungroup", "ungroup", "ungroup", done(board.ungroupSelection)),
        copy,
        item("scale", "scale", "scale", open("scale"), off),
        lock,
        ...(follow ? [follow] : []),
      ],
      scale: size(() => board.resizeSelected(0.9), () => board.resizeSelected(1.1)),
    };
  } else if (player) {
    const vision = !!(orientation?.enabled && orientation.showVision && player.showVision !== false);
    rings = {
      "": [
        arrowTile("run", "run", "move", "run"),
        arrowTile("pass", "pass", "pass", "pass"),
        arrowTile("dribble", "dribble", "dribble", "dribble"),
        arrowTile("curve", "curve", "curve", "curve"),
        item("vision-toggle", vision ? "lookOff" : "look", "vision",
          done(() => board.showVision([player.id], !vision, "step")),
          { name: w(vision ? "hideVision" : "showVision"), pressed: vision }),
        item("scale", "scale", "scale", mouse ? open("scale") : () => setMode("transform"), off),
        item("more", "more", "more", open("more")),
      ],
      scale: size(() => board.resizeSelected(0.9), () => board.resizeSelected(1.1)),
      more: [
        item("team", "team", "team", done(() => board.updateSelectedElement({ team: player.team === "home" ? "away" : "home" })), off),
        copy,
        item("number", "number", "number", () => setMode("number"), off),
        color,
        lock,
        order,
        item("looks", "look", "looks", open("looks"), off),
      ],
      looks: [
        ...(follow ? [follow] : []),
        item("shape", "shape", "shape", done(board.cyclePlayerShape), off),
        item("turn", "rotate", "rotate", () => board.setPlayerOrientation([player.id], 45)),
      ],
    };
  } else {
    const basics = [copy, lock, order];
    if (isArrowElement(target)) {
      rings[""] = [
        item("arrow-number", "number", "number", done(() => board.toggleArrowNumber(target.id)), { ...off, pressed: !!target.showNumber }),
        item("renumber", "renumber", "renumber", done(board.renumberAllArrowsWithHistory)),
        item("auto-number", "number", "autoNumber", done(board.toggleAutoNumbering), { pressed: autoNumber }),
        color,
        ...basics,
      ];
    } else if (isZoneElement(target)) {
      rings[""] = [item("shape", "shape", "shape", done(board.cycleZoneShape), off), color, ...basics];
    } else if (isTextElement(target)) {
      const align = target.textAlign ?? "left";
      rings[""] = [
        item("edit", "edit", "edit", done(() => editText(target.id)), off),
        // The colour of a text is in its look: a plain swatch would change what the plate does not show.
        styleText ? item("color", "color", "color", done(() => styleText(target.id)), off) : color,
        item("align", "alignLeft", "align", open("align"), off),
        ...basics,
      ];
      rings.align = (
        [
          ["left", "alignLeft"],
          ["center", "alignCenter"],
          ["right", "alignRight"],
          ["justify", "alignJustify"],
        ] as [TextAlign, WheelIconName][]
      ).map(([value, key]) =>
        item("align-" + value, key, key, done(() => board.updateTextProperties(target.id, { textAlign: value })), { pressed: align === value }),
      );
    } else if (target.type === "equipment") {
      rings[""] = [
        color,
        item("turn", "rotate", "rotate", () => board.rotateSelected(15), off),
        item("scale", "scale", "scale", open("scale"), off),
        ...basics,
      ];
      rings.scale = size(() => board.scaleSelectedEquipmentBy(1 / 1.1), () => board.scaleSelectedEquipmentBy(1.1));
    } else if (target.type === "ball") {
      rings[""] = [
        item("face-ball", "look", "lookHere", done(() => board.facePlayersToBall(target.id))),
        ...basics,
      ];
    } else {
      rings[""] = [color, ...basics];
    }
  }
  rings.order = orderRing;

  // The wheel opens up over the vision cone, so its grip can be seen and taken.
  let keepClear: Position | undefined;
  if (player && orientation?.enabled && orientation.showVision && player.showVision !== false) {
    const facing = hasAutoFacing(board.document) ? standingDirection(player, board.elements) : player.orientation ?? 0;
    const angle = ((facing + gazeOf(player, orientation) - 90) * Math.PI) / 180;
    // The grip sits at the far end of the cone, six radii out (see PlayerNode).
    const reach = (player.radius ?? 18) * 6;
    keepClear = points.screen({ x: origin.x + Math.cos(angle) * reach, y: origin.y + Math.sin(angle) * reach });
  }

  const ring = path[path.length - 1] ?? "";
  const title = !target
    ? undefined
    : several
      ? String(selectedIds.length)
      : player
        ? player.number !== null && player.number !== undefined
          ? String(player.number)
          : player.label || w("player")
        : w(
            isArrowElement(target) ? "arrow"
              : isZoneElement(target) ? "zone"
              : isTextElement(target) ? "text"
              : target.type === "equipment" ? target.equipmentType
              : target.type === "ball" ? "ball"
              : "drawing",
          );
  return (
    <RadialMenu
      key={ring}
      keepClear={keepClear}
      x={x}
      y={y}
      width={width}
      height={height}
      label={w(!target ? "fieldTools" : player ? "playerTools" : "elementTools")}
      title={title}
      items={rings[ring] ?? []}
      close={close}
      center={
        ring
          ? {
              id: ring === "equipment" ? "touch-equipment-back" : "touch-back",
              name: w("back"),
              kind: "back",
              run: () => setPath(path.slice(0, -1)),
            }
          : target
            ? {
                id: "touch-delete",
                name: w("delete"),
                kind: "delete",
                count: selectedIds.length,
                run: done(board.deleteSelected),
              }
            : { id: "touch-close", name: w("close"), kind: "close", run: close }
      }
    />
  );
}
