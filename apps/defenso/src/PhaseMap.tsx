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
    case 'goal_kick': return <rect x="150" y="26" width="44" height="72" />;
    case 'high': return band(131, 63);
    case 'middle_to_high': return <>{band(80, 90)}{jump(88, 165)}</>;
    case 'middle': return band(69, 62);
    case 'low_to_middle': return <>{band(24, 90)}{jump(32, 109)}</>;
    case 'low': return band(6, 63);
    case 'box': return <rect x="6" y="36" width="26" height="52" />;
    case 'transition': return <path d="M150 10 34 46v32l116 36z" />;
    case 'individual': return <circle cx="100" cy="62" r="25" />;
    case 'goalkeeper': return <path d="M6 30Q58 34 58 62T6 94z" />;
  }
}

type Point = [number, number];
const situations: Record<DefencePhase, { defenders: Point[]; attackers: Point[]; ball: Point }> = {
  goal_kick: { defenders: [[143,44],[143,80],[159,62]], attackers: [[172,37],[172,87],[186,62]], ball: [178,62] },
  high: { defenders: [[136,36],[136,88],[149,61]], attackers: [[158,39],[166,68],[159,94]], ball: [158,66] },
  middle_to_high: { defenders: [[89,61],[112,30],[112,94]], attackers: [[149,60],[169,32],[169,92]], ball: [141,61] },
  middle: { defenders: [[81,44],[81,80],[102,32],[102,62],[102,92]], attackers: [[121,46],[121,79]], ball: [114,50] },
  low_to_middle: { defenders: [[33,62],[52,30],[52,94]], attackers: [[93,60],[118,32],[118,92]], ball: [85,61] },
  low: { defenders: [[29,45],[29,78],[49,32],[49,62],[49,92]], attackers: [[65,48],[65,82]], ball: [58,51] },
  box: { defenders: [[16,49],[19,70],[29,57]], attackers: [[26,44],[28,78],[44,31]], ball: [37,34] },
  transition: { defenders: [[44,62],[77,48],[77,76],[117,35],[117,89]], attackers: [[96,61],[133,46],[133,78]], ball: [88,61] },
  individual: { defenders: [[89,62]], attackers: [[110,62]], ball: [103,68] },
  goalkeeper: { defenders: [[18,62],[39,44],[39,80]], attackers: [[55,56],[66,83]], ball: [47,58] },
};

function Players({ phase }: { phase: DefencePhase }) {
  const { defenders, attackers, ball } = situations[phase];
  return (
    <g stroke="#fff" strokeWidth="1.5">
      {defenders.map(([x, y], i) => <circle key={x + '-' + y} cx={x} cy={y} r="5"
        fill={phase === 'goalkeeper' && i === 0 ? '#ACFA68' : '#5020B8'} />)}
      {attackers.map(([x, y]) => <circle key={x + '-' + y} cx={x} cy={y} r="5" fill="#101D26" />)}
      <circle cx={ball[0]} cy={ball[1]} r="3" fill="#fff" stroke="#101D26" strokeWidth="1" />
    </g>
  );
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
        <path d="M6 48h9v28H6M194 48h-9v28h9M32 51a14 14 0 0 1 0 22M168 51a14 14 0 0 0 0 22" />
        <path d="M10 8a4 4 0 0 1-4 4M190 8a4 4 0 0 0 4 4M6 112a4 4 0 0 1 4 4M194 112a4 4 0 0 0-4 4" />
        <circle cx="100" cy="62" r="14" />
        {[23, 100, 177].map((x) => <circle key={x} cx={x} cy="62" r="1.6" fill="#fff" stroke="none" />)}
      </g>
      {phase && <Players phase={phase} />}
    </svg>
  );
}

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
      <div className="defence-map relative isolate overflow-hidden rounded-2xl shadow-lg">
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
                className="defence-marker" data-phase={phase}>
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
