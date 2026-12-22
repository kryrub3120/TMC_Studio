export const pitchZones = ['ultra_low', 'low', 'middle', 'high'] as const;
export type PitchZone = typeof pitchZones[number];

const zoneBounds = {
  ultra_low: [6, 36], low: [36, 69], middle: [69, 131], high: [131, 194],
} as const;

export function Pitch({ example = false, highlight }: { example?: boolean; highlight?: PitchZone }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 200 124" className="block h-auto w-full">
      <rect width="200" height="124" fill="#2d8a3e" />
      {[0, 44, 88, 132, 176].map((x) => <rect key={x} x={x} width="22" height="124" fill="#288334" />)}
      {highlight && <rect x={zoneBounds[highlight][0]} y="8" width={zoneBounds[highlight][1] - zoneBounds[highlight][0]}
        height="108" fill="#235bea" fillOpacity=".53" />}
      <g fill="none" stroke="#fff" strokeWidth="1.1" strokeOpacity=".88">
        <rect x="6" y="8" width="188" height="108" />
        <path d="M100 8v108M6 36h26v52H6M194 36h-26v52h26M6 54H2v16h4m188-16h4v16h-4" />
        <path d="M6 48h9v28H6M194 48h-9v28h9M32 51a14 14 0 0 1 0 22M168 51a14 14 0 0 0 0 22" />
        <path d="M10 8a4 4 0 0 1-4 4M190 8a4 4 0 0 0 4 4M6 112a4 4 0 0 1 4 4M194 112a4 4 0 0 0-4 4" />
        <circle cx="100" cy="62" r="14" />
        {[23, 100, 177].map((x) => <circle key={x} cx={x} cy="62" r="1.6" fill="#fff" stroke="none" />)}
      </g>
      <path d="M36 8v108M69 8v108M131 8v108" fill="none" stroke="#fff" strokeWidth="1" strokeOpacity=".62" strokeDasharray="3 3" />
      {example && (
        <g stroke="#fff" strokeWidth="1.2">
          <path d="M160 9Q173 24 176 46" fill="none" />
          <circle cx="160" cy="9" r="4.5" fill="#235bea" />
          <circle cx="176" cy="46" r="4.5" fill="#235bea" />
        </g>
      )}
    </svg>
  );
}

export function ZoneMap({ title, direction, hint, names, descriptions, selected, onSelect, clearLabel, pages }: {
  title: string;
  direction: string;
  hint: string;
  names: readonly string[];
  descriptions: readonly string[];
  selected: string;
  onSelect: (zone: PitchZone) => void;
  /** Shown while a zone is selected; clears the zone filter. */
  clearLabel?: string;
  /** Links to the zone pages, kept apart from the filter buttons on the map (T2). */
  pages?: { label: string; href: (zone: PitchZone) => string };
}) {
  return (
    <fieldset id="throwin-zones" className="min-w-0">
      <legend className="sr-only">{title}</legend>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p aria-hidden="true" className="font-bold">{title}</p>
        <p className="text-sm text-muted">{direction}</p>
      </div>
      <div className="relative isolate overflow-hidden rounded-2xl shadow-lg">
        <Pitch example />
        <div className="throwin-zones absolute inset-0 grid">
          {pitchZones.map((zone, index) => (
            <button type="button" key={zone} aria-pressed={selected === zone}
              aria-describedby="zone-map-hint" onClick={() => onSelect(zone)}
              className="throwin-zone min-w-0 text-left text-white">
              <span className="block w-full break-words px-1 pb-3 text-xs font-extrabold leading-tight sm:px-2 sm:text-sm">
                {names[index]}
                <span className="hidden text-xs font-semibold min-[1100px]:block">{descriptions[index]}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted" id="zone-map-hint">{hint}</p>
        {selected && clearLabel && (
          <button type="button" className="text-sm font-bold text-accent-text underline underline-offset-4"
            onClick={() => onSelect(selected as PitchZone)}>{clearLabel}</button>
        )}
      </div>
      {pages && (
        <nav aria-label={pages.label} className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
          <span className="font-bold">{pages.label}</span>
          {pitchZones.map((zone, index) => (
            <a key={zone} href={pages.href(zone)} className="font-semibold text-accent-text underline underline-offset-4">
              {names[index]}<span aria-hidden="true"> →</span>
            </a>
          ))}
        </nav>
      )}
    </fieldset>
  );
}
