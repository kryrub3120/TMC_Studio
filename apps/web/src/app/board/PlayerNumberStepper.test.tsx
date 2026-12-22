/**
 * Touch More menu edits the player number with minus/plus instead of a numeric
 * keyboard, keeps 1–99 limits and counts every quick tap.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LanguageProvider, type Language } from "@tmc/ui";
import { en } from "../../../../../packages/ui/src/locales/en";
import { pl } from "../../../../../packages/ui/src/locales/pl";
import { es } from "../../../../../packages/ui/src/locales/es";
import {
  MAX_PLAYER_NUMBER,
  MIN_PLAYER_NUMBER,
  PlayerNumberStepper,
  stepPlayerNumber,
} from "./PlayerNumberStepper";
import { TouchTools } from "./TouchTools";

function renderStepper(language: Language, value: number | null) {
  return renderToStaticMarkup(
    <LanguageProvider initialLanguage={language}>
      <PlayerNumberStepper value={value} onStep={() => {}} />
    </LanguageProvider>,
  );
}

function buttonTag(html: string, testId: string): string {
  const match = html.match(
    new RegExp(`<button[^>]*data-testid="${testId}"[^>]*>`),
  );
  if (!match) throw new Error(`Missing button ${testId}`);
  return match[0];
}

function isDisabled(html: string, testId: string): boolean {
  return /\sdisabled=""/.test(buttonTag(html, testId));
}

describe("player number stepper", () => {
  it("counts every quick tap from 7 to 10", () => {
    let number: number | null = 7;
    for (let i = 0; i < 3; i += 1) number = stepPlayerNumber(number, 1);
    expect(number).toBe(10);
  });

  it("stops at the 1–99 limits", () => {
    expect(stepPlayerNumber(97, 1)).toBe(98);
    expect(stepPlayerNumber(98, 1)).toBe(99);
    expect(stepPlayerNumber(MAX_PLAYER_NUMBER, 1)).toBe(MAX_PLAYER_NUMBER);
    expect(stepPlayerNumber(2, -1)).toBe(1);
    expect(stepPlayerNumber(MIN_PLAYER_NUMBER, -1)).toBe(MIN_PLAYER_NUMBER);
    expect(stepPlayerNumber(-5, -1)).toBe(MIN_PLAYER_NUMBER);
  });

  it("starts a missing number at 1", () => {
    expect(stepPlayerNumber(null, 1)).toBe(MIN_PLAYER_NUMBER);
    expect(stepPlayerNumber(undefined, 1)).toBe(MIN_PLAYER_NUMBER);
    expect(stepPlayerNumber(null, -1)).toBe(MIN_PLAYER_NUMBER);
  });

  it("disables the button that would leave the range", () => {
    const low = renderStepper("en", MIN_PLAYER_NUMBER);
    expect(isDisabled(low, "touch-number-minus")).toBe(true);
    expect(isDisabled(low, "touch-number-plus")).toBe(false);
    expect(low).toContain('<output data-testid="touch-number-value"');
    expect(low).toContain(">1</output>");

    const high = renderStepper("en", MAX_PLAYER_NUMBER);
    expect(isDisabled(high, "touch-number-minus")).toBe(false);
    expect(isDisabled(high, "touch-number-plus")).toBe(true);

    const none = renderStepper("en", null);
    expect(isDisabled(none, "touch-number-minus")).toBe(true);
    expect(isDisabled(none, "touch-number-plus")).toBe(false);
    expect(none).toContain(">–</output>");
  });

  it.each([
    ["pl", pl],
    ["en", en],
    ["es", es],
  ] as const)(
    "%s has no numeric keyboard and uses translated labels",
    (language, locale) => {
      const html = renderStepper(language, 7);
      expect(html).not.toContain("<input");
      expect(html).not.toContain('type="number"');
      expect(html).toContain(`aria-label="${locale.inspector.number}"`);
      expect(html).toContain(
        `aria-label="${locale.inspector.decreaseNumberAria}"`,
      );
      expect(html).toContain(
        `aria-label="${locale.inspector.increaseNumberAria}"`,
      );
      expect(html).toContain(">7</output>");
    },
  );
});

describe("TouchTools player number edit", () => {
  const player = {
    id: "p1",
    type: "player" as const,
    team: "home" as const,
    position: { x: 100, y: 100 },
    number: 9,
    label: "Jan",
  };

  function renderTools(language: Language) {
    return renderToStaticMarkup(
      <LanguageProvider initialLanguage={language}>
        <TouchTools
          selectInkAt={() => false}
          extended
          player={player}
          origin={{ x: 100, y: 100 }}
          pan={{ x: 0, y: 0 }}
          scale={1}
          width={1024}
          height={768}
          close={() => {}}
        />
      </LanguageProvider>,
    );
  }

  it("uses minus/plus instead of the number keyboard and keeps the name field", () => {
    const html = renderTools("pl");
    expect(html).toContain('data-testid="touch-number-minus"');
    expect(html).toContain('data-testid="touch-number-value"');
    expect(html).toContain('data-testid="touch-number-plus"');
    expect(html).not.toContain('name="number"');
    expect(html).not.toContain('type="number"');
    expect(html).toContain('name="label"');
    expect(html).toContain('value="Jan"');
  });
});
