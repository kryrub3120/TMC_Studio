import { createDocument, createPlayer, createBall, createArrow } from '../../packages/core/dist/index.js';
import { renderBoardSvg } from '../../packages/board-svg/dist/index.js';

const names = {
  rondo: [
    ['Gra na dwa kontakty', 'Two-touch rondo', 'Rondo a dos toques'],
    ['Podanie przez środek', 'Split the press', 'Pase entre líneas'],
    ['Odbiór w parze', 'Press in pairs', 'Presión en pareja'],
    ['Zmiana po odbiorze', 'Switch on recovery', 'Cambio tras recuperar'],
  ],
  throwin: [
    ['Ściana przy linii', 'Touchline one-two', 'Pared en la banda'],
    ['Wyjście spod presji', 'Escape the press', 'Salida bajo presión'],
    ['Zgranie do środka', 'Inside lay-off', 'Descarga al centro'],
    ['Powrót do obrońcy', 'Back to the defender', 'Vuelta al defensa'],
  ],
};

function diagram(name, rondo, i, count) {
  const board = createDocument(name);
  const x = [760, 550, 265, 100][i];
  const positions = rondo ? Array.from({ length: count - 2 }, (_, n) => {
    const angle = n * 2 * Math.PI / (count - 2);
    return [565 + 362 * Math.cos(angle), 380 + 255 * Math.sin(angle)];
  }) : [[x, 42], [x + 190, 215], [x + 40, 363], [x + 230, 550]];
  const opponents = rondo ? [[460, 315], [665, 420]] : [[x + 70, 180], [x + 165, 380]];
  const players = [...positions, ...opponents].map(([x, y], index) => createPlayer({
    position: { x, y }, number: index + 1, shape: 'circle', radius: 32,
    team: index < positions.length ? 'home' : 'away',
    color: index < positions.length ? (rondo ? '#ff662a' : '#2b5bff') : '#112036',
  }));
  const seq = [0, 1, rondo ? count - 3 : 2];
  board.steps = seq.map((index, n) => {
    const point = players[index].position;
    const elements = [...players, createBall({ x: point.x + 40, y: point.y })];
    if (n) {
      const arrow = createArrow(players[seq[n - 1]].position);
      elements.push({ ...arrow, endPoint: point, color: '#ffffff', strokeWidth: 7 });
    }
    return { ...board.steps[0], id: board.steps[0].id + n, elements };
  });
  return board;
}

export const rows = ['rondo', 'throwin'].flatMap(library => names[library].map((titles, i) => {
  const rondo = library === 'rondo';
  const code = (rondo ? 'R' : 'A') + '-900' + i;
  const count = rondo ? [6, 8, 10, 14][i] : 6;
  const board = diagram(titles[0], rondo, i, count);
  return {
    id: code, code, library, access: 'free', level: 'intermediate', age_groups: ['u12_u13','u14_u15'],
    main_goal: (rondo ? ['possession','between_lines','press_win_ball','transitions']
      : ['territory','beat_press','cross_box_entry','possession'])[i],
    extra_goals: [], sort_weight: 4 - i, thumb_path: code + '.svg',
    rondo_details: rondo ? { format: (count - 2) + 'v2', players: count, rondo_type: 'classic' } : null,
    throwin_details: rondo ? null : { zone: ['high','middle','low','ultra_low'][i], players_in_action: count,
      solution_type: ['combination','short_forward_line','short_inside','short_back'][i] },
    drill_assets: { board_document: board },
    drill_translations: ['pl','en','es'].map((locale,j) => {
      const summary = rondo ? ['Utrzymaj piłkę pod presją dwóch obrońców.', 'Keep the ball against two defenders.', 'Conserva el balón frente a dos defensores.'][j]
        : ['Stwórz dwie opcje podania dla wrzucającego.', 'Offer two passing options to the thrower.', 'Ofrece dos apoyos al lanzador.'][j];
      const next = ['Zagraj do partnera i otwórz nową linię podania.', 'Pass and open a new passing lane.', 'Pasa y abre otra línea de pase.'][j];
      return { locale, title: titles[j], summary, slug: 'demo-' + code.toLowerCase(), tags: [],
        area: rondo ? (10 + 2*i) + ' × ' + (10 + 2*i) + ' m' : null,
        duration_note: '3 × 2 min', drill_contents: {
          description: summary, setup: summary, signal: rondo ? null : ['Piłka nad głową','Ball overhead','Balón sobre la cabeza'][j],
          steps: [{ n: 1, body: ['Znajdź wolnego partnera.', 'Find a free teammate.', 'Busca un compañero libre.'][j] }, { n: 2, body: next }],
          roles: [], easier: [], harder: [], variants: [], mistakes: [], coaching_points: [next],
        } };
    }),
  };
}));

export function thumbnail(row) {
  return renderBoardSvg(row.drill_assets.board_document, { library: row.library, setupOnly: true });
}

export function records(url) {
  const table = url.pathname.split('/').pop();
  const eq = key => url.searchParams.get(key)?.slice(3);
  if (url.searchParams.has('offset') && url.searchParams.get('offset') !== '0') return [];
  if (table === 'dictionary_terms') return ['u12_u13','u14_u15'].map((code,i) => {
    const label = ['U12–U13','U14–U15'][i];
    return { list: 'age', code, label_pl: label, label_en: label, label_es: label };
  });
  if (table === 'drills') return rows.filter(r => (!eq('library') || eq('library') === r.library)
    && (!eq('code') || eq('code').toUpperCase() === r.code));
  const row = rows.find(r => r.id === eq('drill_id'));
  if (!row) return [];
  if (table === 'drill_assets') return [row.drill_assets];
  if (table === 'drill_translations') return row.drill_translations;
  if (table === 'drill_contents') return row.drill_translations.filter(t => t.locale === eq('locale')).map(t => t.drill_contents);
  return [];
}
