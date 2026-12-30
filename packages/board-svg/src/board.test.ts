import { describe, expect, it } from 'vitest';
import {
  createDocument,
  DEFAULT_LINE_SETTINGS,
  DEFAULT_PITCH_SETTINGS,
  DEFAULT_TEAM_SETTINGS,
  PITCH_THEMES,
  type BoardElement,
} from '@tmc/core';
import { boardOgSvg, renderBoardSvg } from './index.js';
import { renderBoardOgPng } from './node.js';

const rondo: BoardElement[] = [
  { id: 'zone', type: 'zone', position: { x: 170, y: 90 }, width: 280, height: 280, shape: 'rect', fillColor: '#ffffff', opacity: .08, borderStyle: 'dashed' },
  { id: 'seven', type: 'player', team: 'home', position: { x: 310, y: 90 }, number: 7 },
  { id: 'six', type: 'player', team: 'away', position: { x: 310, y: 230 }, number: 6 },
  { id: 'ball', type: 'ball', position: { x: 334, y: 98 }, radius: 8 },
];
const pass: BoardElement = {
  id: 'pass', type: 'arrow', arrowType: 'pass', startPoint: { x: 334, y: 98 },
  endPoint: { x: 440, y: 220 }, number: 1,
};
const run: BoardElement = {
  id: 'run', type: 'arrow', arrowType: 'run', startPoint: { x: 230, y: 220 },
  curveControl: { x: 340, y: 280 }, endPoint: { x: 340, y: 390 }, number: 2,
};

const svgLines = (svg: string) => svg.replaceAll('><', '>\n<');

function diagram(view: 'plain' | 'half' | 'penalty-area', elements: BoardElement[]) {
  const size = view === 'plain' ? { width: 600, height: 430 } : { width: 680, height: 640 };
  const board = createDocument('Diagram', { ...size, padding: 20, gridSize: 10 });
  board.pitchSettings = {
    ...DEFAULT_PITCH_SETTINGS,
    orientation: view === 'plain' ? 'landscape' : 'portrait',
    view,
  };
  board.steps = [
    { id: 'first', name: 'Setup', elements: [...elements, pass], duration: 1000 },
    { id: 'second', name: 'Run', elements: [...elements, pass, run], duration: 1000 },
  ];
  board.currentStepIndex = 1;
  return board;
}

describe('DOM-free board rendering', () => {
  it.each(['indoor', 'chalk', 'futsal'] as const)('draws the %s surface of the board, not grass', (theme) => {
    const board = diagram('half', rondo);
    board.pitchSettings = { ...board.pitchSettings!, ...PITCH_THEMES[theme], theme, view: 'half', orientation: 'portrait' };
    for (const svg of [renderBoardSvg(board), boardOgSvg(board)]) {
      expect(svg).toContain(`fill="${PITCH_THEMES[theme].primaryColor}"`);
      expect(svg).not.toMatch(/#2d8a3e|#288334/);
      expect(svg.includes(PITCH_THEMES[theme].stripeColor)).toBe(PITCH_THEMES[theme].showStripes);
    }
    expect(renderBoardSvg(board, { mono: true })).not.toContain(PITCH_THEMES[theme].primaryColor);
  });

  it('follows the stripes switch and own line colour', () => {
    const board = diagram('plain', rondo);
    expect(renderBoardSvg(board)).toContain('#288334');
    board.pitchSettings!.showStripes = false;
    expect(renderBoardSvg(board)).not.toContain('#288334');
    board.pitchSettings = { ...board.pitchSettings!, view: 'full', primaryColor: '#ffffff', lineColor: '#000000' };
    expect(renderBoardSvg(board)).toContain('stroke="#000000" stroke-opacity');
  });

  it('uses document team colors on request and keeps brand colors by default', () => {
    const board = diagram('plain', rondo);
    board.teamSettings = {
      ...DEFAULT_TEAM_SETTINGS,
      home: { ...DEFAULT_TEAM_SETTINGS.home, primaryColor: '#ff0000' },
      away: { ...DEFAULT_TEAM_SETTINGS.away, primaryColor: '#0000ff' },
    };
    const fills = (svg: string) => Array.from(svg.matchAll(/<g fill="([^"]+)" stroke=/g), match => match[1]);
    expect(fills(renderBoardSvg(board))).toEqual(['#ff6b2c', '#0b1220']);
    // A picture of the coach's own board is lit like the editor: the colour sits in the middle of the light.
    const shirts = (svg: string) => Array.from(svg.matchAll(/<stop offset="\.5" stop-color="([^"]+)"/g), match => match[1]);
    expect(shirts(renderBoardSvg(board, { teamColors: 'document' }))).toEqual(['#ff0000', '#0000ff']);
  });

  it('matches player overrides, legacy goalkeepers and missing team settings in Studio', () => {
    const board = diagram('plain', [
      { id: 'one', type: 'player', team: 'home', position: { x: 50, y: 50 }, number: 1, isGoalkeeper: false, color: '#123456' },
      { id: 'keeper', type: 'player', team: 'away', position: { x: 100, y: 50 }, number: 1, color: '#123456' },
      ...rondo.slice(1, 3),
    ]);
    delete board.teamSettings;
    const svg = renderBoardSvg(board, { teamColors: 'document' });
    expect(svg).toContain('<stop offset=".5" stop-color="#123456"/>');
    expect(svg).toContain(`<stop offset=".5" stop-color="${DEFAULT_TEAM_SETTINGS.away.goalkeeperColor}"/>`);
    expect(svg).toContain(`<stop offset=".5" stop-color="${DEFAULT_TEAM_SETTINGS.home.primaryColor}"/>`);
    expect(svg).toContain(`<stop offset=".5" stop-color="${DEFAULT_TEAM_SETTINGS.away.primaryColor}"/>`);
  });

  it('renders a rondo on a plain pitch', () => {
    expect(svgLines(renderBoardSvg(diagram('plain', rondo), { stepIndex: 0 }))).toMatchSnapshot();
  });

  it('renders a numbered throw-in sequence on a half pitch', () => {
    expect(svgLines(renderBoardSvg(diagram('half', rondo), { library: 'throwin' }))).toMatchSnapshot();
  });

  it('renders only the starting formation for a Premium preview', () => {
    const board = diagram('penalty-area', rondo.slice(1));
    board.steps[1].elements.push({ id: 'late', type: 'player', team: 'home', position: { x: 4, y: 4 }, number: 99 });
    const svg = renderBoardSvg(board, { library: 'throwin', setupOnly: true, stepIndex: 1 });
    expect(svg).not.toContain('stroke-dasharray');
    expect(svg).not.toContain('>99<');
    expect(svgLines(svg)).toMatchSnapshot();
  });

  it('emphasizes only the selected numbered action when both appear on one step', () => {
    const board = diagram('half', rondo);
    const first = renderBoardSvg(board, { library: 'throwin', activeAction: 1 });
    const second = renderBoardSvg(board, { library: 'throwin', activeAction: 2 });
    expect(first).toContain('<g opacity=".25"><path d="M230 220');
    expect(second).toContain('<g opacity=".25"><path d="M334 98');
    expect(first).not.toContain('<g opacity=".25"><path d="M334 98');
    expect(second).not.toContain('<g opacity=".25"><path d="M230 220');
  });

  it('draws passes as solid lines and runs as dashed lines, like the editor', () => {
    const svg = renderBoardSvg(diagram('plain', []), { stepIndex: 1 });
    const paths = svg.match(/<path d="M[^"]*"[^>]*stroke-linecap="round"[^>]*\/>/g) ?? [];
    expect(paths).toHaveLength(2);
    expect(paths[0]).not.toContain('stroke-dasharray');
    expect(paths[1]).toContain('stroke-dasharray');
  });

  it('draws every pitch marking that TMC Studio draws', () => {
    const board = diagram('half', []);
    board.steps[0].elements = [];
    const half = renderBoardSvg(board, { stepIndex: 0 });
    // Penalty arc, corner arcs, goal, spot, and the halfway line with its circle and spot 52.5 m from goal.
    expect(half).toMatch(/<path d="M165 266\.8\d+a91\.5 91\.5 0 0 1 0 146/);
    expect(half).toContain('<path d="M12 0A12 12 0 0 1 0 12');
    expect(half).toContain('<path d="M525 0v680"/>');
    expect(half).toContain('<circle cx="525" cy="340" r="91.5"/>');
    // No line across the cut edge of the board.
    expect(half).toContain('<path d="M640 0H0V680H640"/>');

    const full = createDocument('Full', { width: 1050, height: 680, padding: 40, gridSize: 10 });
    full.steps[0].elements = [];
    const svg = renderBoardSvg(full);
    expect(svg.match(/a91\.5 91\.5 0 0/g)).toHaveLength(2);
    expect(svg.match(/A12 12 0 0/g)).toHaveLength(4);
    full.pitchSettings = { ...DEFAULT_PITCH_SETTINGS, lines: { ...DEFAULT_LINE_SETTINGS, showCornerArcs: false, showPenaltySpots: false } };
    expect(renderBoardSvg(full)).not.toMatch(/A12 12|a91\.5/);
  });

  it('fits the selected step including zones and arrow endpoints, with a full pitch fallback', () => {
    const board = diagram('plain', rondo);
    expect(renderBoardSvg(board, { fitToElements: true, stepIndex: 0 })).toContain('viewBox="138 40 344 362"');
    board.steps[0].elements = [];
    expect(renderBoardSvg(board, { fitToElements: true, stepIndex: 0 })).toContain('viewBox="0 0 640 470"');
  });

  it('draws arms and the vision cone when body orientation is on', () => {
    const board = diagram('plain', [{ id: 'p', type: 'player', team: 'home', position: { x: 100, y: 100 }, number: 4, orientation: 90 }]);
    expect(renderBoardSvg(board)).not.toContain('fill-opacity=".28"');
    board.playerOrientationSettings = { enabled: true, showArms: true, showVision: true, zoomThreshold: 40 };
    const svg = renderBoardSvg(board);
    // Facing right (90°): the wedge spans from -30° to +30° around the x axis.
    expect(svg).toContain('<path d="M0 0L93.53 -54A108 108 0 0 1 93.53 54Z"');
    // Both arms, turned right and drawn before the body, so they never cover the number.
    expect(svg).toMatch(/<g transform="rotate\(0\)"[^>]*><polygon.*<polygon.*<\/g><g fill/);
    board.steps[1].elements[0] = { ...board.steps[1].elements[0], showVision: false } as BoardElement;
    expect(renderBoardSvg(board)).not.toContain('fill-opacity=".28"');
  });

  it('turns only the triangle body to face the player orientation, keeping the number upright', () => {
    const board = diagram('plain', [{ id: 'p', type: 'player', team: 'home', position: { x: 100, y: 100 }, number: 4, shape: 'triangle', orientation: 90 }]);
    const svg = renderBoardSvg(board);
    expect(svg).toMatch(/<g fill="[^"]+" stroke="[^"]+" stroke-width="3"><path transform="rotate\(90\)" d="M0 -18 18 18 -18 18Z"\/><\/g>/);
    const number = svg.match(/<text x="0" y="[^"]+"[^>]*>4<\/text>/)?.[0];
    expect(number).toBeDefined();
    expect(number).not.toContain('rotate');
  });

  it('keeps the triangle path unchanged at orientation 0', () => {
    const board = diagram('plain', [{ id: 'p', type: 'player', team: 'home', position: { x: 100, y: 100 }, number: 4, shape: 'triangle', orientation: 0 }]);
    const svg = renderBoardSvg(board);
    expect(svg).toMatch(/<g fill="[^"]+" stroke="[^"]+" stroke-width="3"><path d="M0 -18 18 18 -18 18Z"\/><\/g>/);
  });

  it('does not rotate a square player at orientation 90', () => {
    const board = diagram('plain', [{ id: 'p', type: 'player', team: 'home', position: { x: 100, y: 100 }, number: 4, shape: 'square', orientation: 90 }]);
    const svg = renderBoardSvg(board);
    expect(svg).toMatch(/<g fill="[^"]+" stroke="[^"]+" stroke-width="3"><rect x="-18" y="-18" width="36" height="36" rx="3"\/><\/g>/);
  });

  it('escapes labels and blocks external SVG paint references', () => {
    const board = diagram('plain', [
      { id: 'test', type: 'player', team: 'home', position: { x: 1, y: 2 }, label: '<tag & "quote">', showLabel: true, color: 'url(https://example.com/paint.svg)' },
    ]);
    const svg = renderBoardSvg(board, { title: '<title input>' });
    expect(svg).toContain('&lt;tag &amp; &quot;quote&quot;&gt;');
    expect(svg).toContain('<title>&lt;title input&gt;</title>');
    expect(svg).not.toContain('https://');
  });

  it('normalizes malformed optional numbers in persisted board JSON', () => {
    const board = diagram('plain', rondo);
    const raw = JSON.parse(JSON.stringify(board));
    raw.pitchConfig.padding = 'invalid padding';
    raw.steps[0].elements[1].radius = 'invalid radius';
    raw.steps[0].elements.at(-1).curveControl = { x: 'invalid control', y: 30 };
    const svg = renderBoardSvg(raw, { stepIndex: 0 });
    expect(svg).not.toMatch(/invalid|NaN/);
    expect(svg).toContain('viewBox="0 0 680 510"');
    expect(svg).toContain('Q0 30');
  });

  it('rasterizes a 1200×630 PNG in Node', () => {
    const png = renderBoardOgPng(diagram('half', rondo), { library: 'throwin', setupOnly: true });
    expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
  });

  it('writes names beside players, not on them or on their neighbours, on a Studio board', () => {
    const named = (id: string, x: number, label: string): BoardElement =>
      ({ id, type: 'player', team: 'home', position: { x, y: 200 }, number: 9, label, showLabel: true });
    const svg = renderBoardSvg(diagram('plain', [named('a', 200, 'Lewandowski'), named('b', 244, 'Zieliński')]), { teamColors: 'document' });
    const pills = [...svg.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)" height="18"/g)]
      .map((match) => match.slice(1).map(Number) as [number, number, number]);
    expect(pills).toHaveLength(2);
    const covers = (x: number, y: number, w: number, h: number, x2: number, y2: number, w2: number, h2: number) =>
      x < x2 + w2 - 3 && x2 < x + w - 3 && y < y2 + h2 - 3 && y2 < y + h - 3;
    for (const [x, y, width] of pills) {
      for (const player of [200, 244]) expect(covers(x, y, width, 18, player - 18, 182, 36, 36)).toBe(false);
    }
    const [a, b] = pills as [[number, number, number], [number, number, number]];
    expect(covers(a[0], a[1], a[2], 18, b[0], b[1], b[2], 18)).toBe(false);
    expect(svg.match(/>9<\/text>/g)).toHaveLength(2);
  });
});

describe('a black-and-white picture', () => {
  it('draws every team differently, the second one white', () => {
    const players = (['home', 'away', 'team3', 'team4'] as const).map((team, i) => ({
      id: team, type: 'player' as const, team, number: 7, position: { x: 100 + 60 * i, y: 100 },
    }));
    const board = createDocument();
    board.steps[0].elements = players;
    const svg = renderBoardSvg(board, { mono: true, teamColors: 'document' });
    const bodies = [...svg.matchAll(/<path d="M[^"]+Z" fill="([^"]+)" stroke="#0b0b0b" stroke-width="([\d.]+)"/g)].map((m) => `${m[1]} ${m[2]}`);
    expect(bodies).toEqual(['#0b0b0b 2', '#ffffff 3.4', 'url(#mono-stripes) 2.6', '#bdbdbd 2.2']);
  });
});
