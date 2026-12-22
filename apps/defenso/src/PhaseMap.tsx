import { useState } from 'react';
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
    case 'individual': return <circle cx="53" cy="91" r="25" />;
    case 'goalkeeper': return <path d="M6 30Q58 34 58 62T6 94z" />;
  }
}

// Starting positions from the ten sample boards, spaced for small cards.
// Coordinates use the same left-to-right orientation even for cropped boards.
type Point = [number, number];
const situations: Record<DefencePhase, { defenders: Point[]; attackers: Point[]; keepers: Point[]; ball: Point }> = {
  goal_kick: {
    defenders: [[115,102],[103,72],[103,49],[114,23],[135,62],[144,81],[144,43],[156,91],[160,62],[156,30]],
    attackers: [[180,43],[180,81],[160,18],[160,106],[153,68],[137,49],[137,88],[109,31],[108,62],[108,95]],
    keepers: [[45,62],[188,62]],
    ball: [180,62],
  },
  high: {
    defenders: [[149,62],[146,87],[146,37],[124,62],[128,81],[128,43]],
    attackers: [[171,47],[171,78],[156,21],[156,103],[140,68]],
    keepers: [[189,62]],
    ball: [165,41],
  },
  middle_to_high: {
    defenders: [[74,97],[70,73],[70,51],[74,27],[97,94],[94,72],[94,52],[97,30],[117,56],[113,72]],
    attackers: [[142,49],[142,78],[128,21],[128,103],[125,64],[108,43],[108,81],[88,21],[81,62],[88,103]],
    keepers: [[27,62],[181,62]],
    ball: [117,64],
  },
  middle: {
    defenders: [[72,91],[69,72],[69,52],[72,33],[92,87],[88,70],[88,54],[92,37]],
    attackers: [[122,49],[121,78],[110,21],[110,103],[106,62],[83,22],[78,62],[83,102]],
    keepers: [],
    ball: [114,49],
  },
  low_to_middle: {
    defenders: [[38,87],[33,70],[33,54],[38,37],[56,84],[51,68],[51,54],[56,38]],
    attackers: [[70,24],[70,100],[74,59],[64,75],[96,72],[40,62],[96,49]],
    keepers: [],
    ball: [56,75],
  },
  low: {
    defenders: [[31,84],[27,71],[27,55],[31,40],[47,81],[44,68],[44,56],[47,43]],
    attackers: [[63,24],[63,100],[71,62],[60,49],[60,75],[38,27],[34,63],[38,97]],
    keepers: [],
    ball: [63,62],
  },
  box: {
    defenders: [[17,68],[19,56],[22,43],[33,92],[35,62]],
    attackers: [[39,102],[26,73],[29,54],[31,37],[45,65]],
    keepers: [[10,61]],
    ball: [41,95],
  },
  transition: {
    defenders: [[96,72],[96,49],[113,62],[131,97],[135,72],[142,37]],
    attackers: [[124,69],[117,78],[103,27],[99,60],[103,100]],
    keepers: [[31,62]],
    ball: [128,62],
  },
  individual: {
    defenders: [[31,87]],
    attackers: [[60,102],[76,81]],
    keepers: [],
    ball: [70,86],
  },
  goalkeeper: {
    defenders: [[63,83],[59,70],[59,51]],
    attackers: [[80,65],[62,60],[68,92]],
    keepers: [[26,62]],
    ball: [72,65],
  },
};

function Players({ phase }: { phase: DefencePhase }) {
  const { defenders, attackers, keepers, ball } = situations[phase];
  const team = (points: Point[], color: string) => points.map(([x, y]) =>
    <circle key={x + '-' + y} cx={x} cy={y} r="3.6" fill={color} />);
  return (
    <g stroke="#fff" strokeWidth="1.1" data-formation={phase}>
      {team(defenders, '#4C16B5')}
      {team(attackers, '#101D26')}
      {team(keepers, '#D6FA59')}
      <circle cx={ball[0]} cy={ball[1]} r="2.6" fill="#fff" stroke="#101D26" />
    </g>
  );
}

export function DefencePitch({ phase, overview = false }: { phase?: DefencePhase; overview?: boolean }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 200 124" className="block h-auto w-full">
      <rect width="200" height="124" fill="#2d8a3e" />
      {[0, 44, 88, 132, 176].map((x) => <rect key={x} x={x} width="22" height="124" fill="#288334" />)}
      {phase && <g data-highlight={phase} fill={HIGHLIGHT} fillOpacity={overview ? .68 : .5} stroke="#fff" strokeOpacity=".9" strokeWidth="1"><Area phase={phase} /></g>}
      <g fill="none" stroke="#fff" strokeWidth="1.1" strokeOpacity=".88">
        <rect x="6" y="8" width="188" height="108" />
        <path d="M100 8v108M6 36h26v52H6M194 36h-26v52h26M6 54H2v16h4m188-16h4v16h-4" />
        <path d="M6 48h9v28H6M194 48h-9v28h9M32 51a14 14 0 0 1 0 22M168 51a14 14 0 0 0 0 22" />
        <path d="M10 8a4 4 0 0 1-4 4M190 8a4 4 0 0 0 4 4M6 112a4 4 0 0 1 4 4M194 112a4 4 0 0 0-4 4" />
        <circle cx="100" cy="62" r="14" />
        {[23, 100, 177].map((x) => <circle key={x} cx={x} cy="62" r="1.6" fill="#fff" stroke="none" />)}
      </g>
      {/* The map always shows two teams: the mid block until a section is chosen. */}
      {(phase || overview) && <Players phase={phase ?? 'middle'} />}
    </svg>
  );
}

const zones = ['low', 'middle', 'high', 'box'] as const;
const zoneNames = {
  pl: ['Niska', 'Średnia', 'Wysoka', 'Pole karne'],
  en: ['Low block', 'Mid block', 'High press', 'Box'],
  es: ['Baja', 'Media', 'Alta', 'Área'],
};
const otherPhases = ['goal_kick', 'transition', 'low_to_middle', 'middle_to_high', 'individual', 'goalkeeper'] as const;

export function PhaseMap({ language, title, direction, hint, selected, onSelect, clear, results }: {
  language: SiteLanguage; title: string; direction: string; hint: string;
  selected?: DefencePhase; onSelect: (phase: DefencePhase) => void; clear: string; results: string;
}) {
  const [preview, setPreview] = useState<DefencePhase>();
  const active = preview ?? selected;
  const control = (phase: DefencePhase, text: string) => (
    <button key={phase} type="button" className="defence-zone" data-phase={phase}
      aria-label={phaseCopy[language][phase].name.toLowerCase().includes(text.toLowerCase())
        ? phaseCopy[language][phase].name : text + ' – ' + phaseCopy[language][phase].name}
      aria-pressed={selected === phase}
      aria-controls="results" onClick={() => { setPreview(undefined); onSelect(phase); }}
      onPointerEnter={event => { if (event.pointerType === 'mouse') setPreview(phase); }}
      onPointerLeave={() => setPreview(undefined)}
      onFocus={event => { if (event.currentTarget.matches(':focus-visible')) setPreview(phase); }}
      onBlur={() => setPreview(undefined)}>
      <span>{text}</span>
    </button>
  );
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{title}</legend>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p aria-hidden="true" className="font-bold">{title}</p>
        <p className="text-sm text-muted">{direction}</p>
      </div>
      <div className="defence-map relative isolate overflow-hidden rounded-2xl shadow-lg">
        <DefencePitch phase={active} overview />
        <svg aria-hidden="true" viewBox="0 0 200 124" className="absolute inset-0 size-full">
          <path d="M69 8v108M131 8v108" stroke="#fff" strokeOpacity=".75" strokeDasharray="3 3" />
        </svg>
        {zones.map((zone, index) => control(zone, zoneNames[language][index]))}
      </div>
      <div className="defence-moments mt-3">
        {otherPhases.map(phase => control(phase, phaseCopy[language][phase].name))}
      </div>
      <div className="mt-3 flex min-h-8 flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        {selected ? <>
          <a className="font-bold text-accent-text underline" href="#results">{results} ↓</a>
          <a className="font-bold text-accent-text underline" href={pathForRoute(language, { name: 'phase', phase: selected })}>
            {phaseCopy[language][selected].name} →
          </a>
          <button type="button" className="underline" onClick={() => onSelect(selected)}>{clear}</button>
        </> : <p className="text-muted">{hint}</p>}
      </div>
    </fieldset>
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
