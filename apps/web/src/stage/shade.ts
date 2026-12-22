/** Hex colour mixed with black (negative amount) or white. Other formats stay as they are. */
export function shade(color: string, amount: number): string {
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(color.trim());
  const hex = short ? short.slice(1).map((c) => c + c).join('') : /^#([0-9a-f]{6})$/i.exec(color.trim())?.[1];
  if (!hex) return color;
  const target = amount < 0 ? 0 : 255;
  const channel = (at: number) => {
    const value = parseInt(hex.slice(at, at + 2), 16);
    return Math.round(value + (target - value) * Math.abs(amount));
  };
  return `rgb(${channel(0)},${channel(2)},${channel(4)})`;
}
