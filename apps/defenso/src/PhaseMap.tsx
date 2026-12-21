import { type DefencePhase, type SiteLanguage, pathForRoute } from '@tmc/site-kit';
import { fieldPhases, phaseCopy, phases, rolePhases } from './phases';

const HIGHLIGHT = '#7A3FF2';

/** Our goal is on the left, the opponent attacks towards it. One shape per section, on a 200 × 124 pitch. */
function Area({ phase }: { phase: DefencePhase }) {
  const band = (x: number, width: number) => <rect x={x} y="8" width={width} height="108" />;
  const jump = (from: number, to: number) => (
    <path d={`M${from} 40H${to - 5}m-7-7 7 7-7 7M${from} 84H${to - 5}m-7-7 7 7-7 7`} fill="none" stroke="#fff" strokeWidth="3" strokeOpacity="1" />
  );
  switch (phase) {
    case 'goal_kick': return <><rect x="150" y="26" width="44" height="72" /><circle cx="183" cy="62" r="4" fill="#fff" fillOpacity="1" stroke="none" /></>;
    case 'high': return band(131, 63);
    case 'middle_to_high': return <>{band(80, 90)}{jump(88, 165)}</>;
    case 'middle': return band(69, 62);
    case 'low_to_middle': return <>{band(24, 90)}{jump(32, 109)}</>;
    case 'low': return band(6, 63);
    case 'box': return <rect x="6" y="36" width="26" height="52" />;
    case 'transition': return <path d="M150 10 34 46v32l116 36z" />;
    case 'individual': return <><circle cx="100" cy="62" r="25" /><circle cx="92" cy="62" r="7" fill="#6529D9" fillOpacity="1" stroke="#fff" /><circle cx="110" cy="62" r="7" fill="#101D26" fillOpacity="1" stroke="#fff" /></>;
    case 'goalkeeper': return <><path d="M6 30Q58 34 58 62T6 94z" /><circle cx="18" cy="62" r="6" fill="#ACFA68" fillOpacity="1" stroke="#101D26" /></>;
  }
}

export function DefencePitch({ phase }: { phase?: DefencePhase }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 200 124" className="block h-auto w-full">
      <rect width="200" height="124" fill="#2d8a3e" />
      {[0, 44, 88, 132, 176].map((x) => <rect key={x} x={x} width="22" height="124" fill="#288334" />)}
      {phase && <g fill={HIGHLIGHT} fillOpacity=".72" stroke="#fff" strokeOpacity=".9" strokeWidth="1"><Area phase={phase} /></g>}
      <g fill="none" stroke="#fff" strokeWidth="1.1" strokeOpacity=".88">
        <rect x="6" y="8" width="188" height="108" />
        <path d="M100 8v108M6 36h26v52H6M194 36h-26v52h26M6 54H2v16h4m188-16h4v16h-4" />
        <circle cx="100" cy="62" r="14" />
      </g>
    </svg>
  );
}

/** Centres of the numbered links on the home map, in per cent of the pitch. */
const markers: Record<DefencePhase, readonly [number, number]> = {
  goal_kick: [90, 50], high: [75, 50], middle_to_high: [62, 78], middle: [50, 50], low_to_middle: [37, 78],
  low: [25, 50], box: [12.5, 32], transition: [62, 20], individual: [37, 20], goalkeeper: [8, 58],
};

/** Overview pitch: every section is a numbered link; the numbers match the section list below. */
export function PhaseMap({ language, title, direction, hint }: {
  language: SiteLanguage; title: string; direction: string; hint: string;
}) {
  return (
    <nav aria-label={title}>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p aria-hidden="true" className="font-bold">{title}</p>
        <p className="text-sm text-muted">{direction}</p>
      </div>
      <div className="relative isolate overflow-hidden rounded-2xl shadow-lg">
        <DefencePitch />
        <svg aria-hidden="true" focusable="false" viewBox="0 0 200 124" className="absolute inset-0 size-full">
          <path d="M69 8v108M131 8v108" stroke="#fff" strokeOpacity=".6" strokeDasharray="3 3" />
          <g fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
            <path d="M92 97h16m-4-4 4 4-4 4M133 97h16m-4-4 4 4-4 4" transform="translate(-7 0)" />
            <path d="M114 25H98m4-4-4 4 4 4" />
          </g>
        </svg>
        <ul>
          {phases.map((phase, index) => (
            <li key={phase}>
              <a href={pathForRoute(language, { name: 'phase', phase })} title={phaseCopy[language][phase].name}
                className="defence-marker" style={{ left: `${markers[phase][0]}%`, top: `${markers[phase][1]}%` }}>
                <span aria-hidden="true">{index + 1}</span><span className="sr-only">{phaseCopy[language][phase].name}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-2 text-sm text-muted">{hint}</p>
    </nav>
  );
}

/** All sections as cards, split into the pitch heights and the moments and roles. */
export function PhaseGrid({ language, fieldTitle, rolesTitle, counts, count }: {
  language: SiteLanguage;
  fieldTitle: string;
  rolesTitle: string;
  /** Published drills per section, once the library index is loaded. */
  counts?: Partial<Record<string, number>>;
  count: (drills: number) => string;
}) {
  return [[fieldTitle, fieldPhases], [rolesTitle, rolePhases]].map(([title, group]) => (
    <div key={title as string} className="mt-6">
      <h3 className="text-lg font-extrabold">{title as string}</h3>
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {(group as readonly DefencePhase[]).map((phase) => (
          <li key={phase} className="min-w-0">
            <a href={pathForRoute(language, { name: 'phase', phase })}
              className="block h-full overflow-hidden rounded-xl border border-border bg-surface hover:border-accent-text focus-visible:-outline-offset-4">
              <DefencePitch phase={phase} />
              <span className="block p-3">
                <span className="flex items-start gap-2">
                  <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-accent-ink">{phases.indexOf(phase) + 1}</span>
                  <strong className="min-w-0 break-words text-sm leading-snug sm:text-base">{phaseCopy[language][phase].name}</strong>
                </span>
                <span className="mt-1 hidden text-sm text-muted sm:block">{phaseCopy[language][phase].short}</span>
                {counts && <span className="mt-2 block text-xs font-bold text-accent-text">{count(counts[phase] ?? 0)}</span>}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  ));
}
