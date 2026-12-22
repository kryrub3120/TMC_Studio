/** The family that @fontsource-variable/inter registers in the web app. */
const DEFAULT_TEXT_FONT_STACK = "'Inter Variable', Inter, system-ui, -apple-system, sans-serif";

/**
 * Turns a document font family into a canvas font stack. Texts store "Inter",
 * but the app loads Inter as "Inter Variable"; without fallbacks Safari drew
 * bubbles and "Detail" in its default serif face.
 */
export function textFontStack(family: string | undefined): string {
  const name = family?.trim();
  if (!name || name === 'Inter' || name === 'Inter Variable') return DEFAULT_TEXT_FONT_STACK;
  if (name.includes(',')) return name;
  return `${name}, system-ui, sans-serif`;
}
