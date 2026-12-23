import { useState } from "react";
import { useTranslation } from "@tmc/ui";
import type { PlayerElement } from "@tmc/core";
import { useBoardStore } from "../../../store";
import {
  PlayerNumberStepper,
  clampPlayerNumber,
  stepPlayerNumber,
} from "../PlayerNumberStepper";

const words = {
  pl: { name: "Nazwa", color: "Kolor", save: "Zapisz" },
  en: { name: "Name", color: "Color", save: "Save" },
  es: { name: "Nombre", color: "Color", save: "Guardar" },
};

/** Number, name and colour of one player, opened from the wheel. */
export function PlayerForm({ player, saved }: { player: PlayerElement; saved: () => void }) {
  const l = words[useTranslation().language];
  const [number, setNumber] = useState<number | null>(() =>
    typeof player.number === "number" && Number.isFinite(player.number)
      ? clampPlayerNumber(player.number)
      : null,
  );
  return (
    <form
      className="flex w-full flex-col gap-1"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const label = String(data.get("label")).trim();
        useBoardStore.getState().updateSelectedElement({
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
        saved();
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
          aria-label={l.name}
          placeholder={l.name}
          className="h-11 min-w-0 flex-1 rounded-xl px-2 text-base text-black"
          name="label"
          maxLength={24}
          defaultValue={player.label}
        />
      </div>
      <div className="flex w-full items-center gap-1">
        <input
          aria-label={l.color}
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
          {l.save}
        </button>
      </div>
    </form>
  );
}
