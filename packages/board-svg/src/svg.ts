export function escapeXml(value: string): string {
  // XML forbids these control characters in text nodes.
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(
    /[&<>"']/g,
    (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[character]!,
  );
}

/** Allow SVG colors without permitting a document to inject markup or external paint URLs. */
export function paint(value: string | undefined, fallback: string): string {
  return value && /^(?:#[\da-f]{3,8}|[a-z]+|(?:rgb|hsl)a?\([\d.,%+\s-]+\))$/i.test(value)
    ? value
    : fallback;
}

/** Persisted documents can contain optional numeric fields from older client versions. */
export function finite(value: number | undefined, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
