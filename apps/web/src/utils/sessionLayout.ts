/**
 * The A4 pages of a training plan as a list of things to draw, in points. The
 * same list is painted into the PDF (sessionPrint.ts) and into the preview of
 * the print window, so what the coach sees is the file.
 */
import type { SessionCard, SessionCardExercise } from './sessionCard';

export const PAGE_WIDTH = 595.28;
export const PAGE_HEIGHT = 841.89;
const MARGIN = 32;
const TOP = 28;
const WIDTH = PAGE_WIDTH - MARGIN * 2;
/** Room for content on a page; the mark stands under it. */
export const CONTENT_HEIGHT = 774;
const INK = '#111b2e';
const MUTED = '#55647d';
const RULE = '#cfd8e6';
const FOCUS = '#0b6b4f';
const BLOCKS = ['#ffd166', '#75efd0', '#acfa68', '#9cc9ff'];
const LOGO_WIDTH = 130;
const LOGO_HEIGHT = 43;

export type Font = 'regular' | 'bold' | 'display';
export type Measure = (text: string, size: number, font: Font) => number;

export type Op =
  | { kind: 'text'; x: number; y: number; width: number; text: string; size: number; font: Font; color: string }
  | { kind: 'rect'; x: number; y: number; width: number; height: number; fill?: string; stroke?: string }
  | { kind: 'line'; x: number; y: number; width: number; color: string }
  | { kind: 'dot'; x: number; y: number; radius: number; color: string }
  | { kind: 'image'; x: number; y: number; width: number; height: number; image: number | 'logo' };

export const PRINT_LAYOUTS = ['sheet', 'minimal', 'medium', 'full'] as const;
export type PrintLayout = (typeof PRINT_LAYOUTS)[number];
export const PRINT_PARTS = ['squad', 'notes', 'staff', 'load'] as const;
export type PrintPart = (typeof PRINT_PARTS)[number];

/** What the one page of "for the training" may leave out, in the order it goes. */
export type Omitted = 'progression' | 'equipment' | 'content' | 'organization' | 'points' | 'objective' | 'staffTasks';

export interface PrintLabels {
  goal: string;
  load: string;
  staff: string;
  beforeTraining: string;
  note: string;
  content: string;
  organization: string;
  progression: string;
  equipment: string;
}

export interface PrintInput {
  card: SessionCard;
  layout: PrintLayout;
  parts: Record<PrintPart, boolean>;
  /** Black on white: no filled blocks. */
  forPrint: boolean;
  labels: PrintLabels;
  /** Width to height of the picture of every exercise; 0 where there is none. */
  pictures: number[];
  /** Width to height of the club badge; 0 when none is printed. */
  logo: number;
  measure: Measure;
}

export interface PrintPages {
  pages: Op[][];
  omitted: Omitted[];
  /** The one page was made smaller, so that nothing is cut off. */
  shrunk: boolean;
}

/** One line, or lines that must stay together. `ops` count from the top of the row. */
interface Row {
  height: number;
  ops: Op[];
}

const moved = (ops: Op[], dx: number, dy: number): Op[] => ops.map((op) => ({ ...op, x: op.x + dx, y: op.y + dy }));
const heightOf = (rows: Row[]) => rows.reduce((sum, row) => sum + row.height, 0);

interface Fields {
  category?: boolean;
  objective?: boolean;
  content?: boolean;
  organization?: boolean;
  points?: number;
  progression?: boolean;
  equipment?: boolean;
  staffTasks?: boolean;
}

/** Writes rows of one column. A picture on the left makes the lines beside it shorter. */
function column(measure: Measure, width: number) {
  const rows: Row[] = [];
  let height = 0;
  /** The lines above this height stand beside the picture. */
  let floatBottom = 0;
  let indent = 0;
  const left = () => (height < floatBottom ? indent : 0);
  const push = (row: Row) => {
    rows.push(row);
    height += row.height;
  };

  const text = (
    value: string,
    { size = 9, font = 'regular' as Font, color = INK, label = '', inset = 0, bullet = false, fill = '', stroke = '' } = {},
  ) => {
    const lineHeight = size * 1.36;
    const head = label ? `${label}: ` : '';
    const headWidth = head ? measure(head, size, 'bold') : 0;
    let first = true;
    for (const paragraph of value.split('\n')) {
      const words = paragraph.split(/\s+/).filter(Boolean);
      while (words.length) {
        const x = left() + inset;
        const lead = first && head ? headWidth : 0;
        const room = width - x - lead;
        let line = words.shift()!;
        // A word longer than the line is cut where the line ends.
        if (measure(line, size, font) > room) {
          let cut = line.length - 1;
          while (cut > 1 && measure(line.slice(0, cut), size, font) > room) cut -= 1;
          words.unshift(line.slice(cut));
          line = line.slice(0, cut);
        } else {
          while (words.length && measure(`${line} ${words[0]}`, size, font) <= room) line += ` ${words.shift()}`;
        }
        const lineWidth = measure(line, size, font);
        const ops: Op[] = [];
        if (fill || stroke) {
          ops.push({ kind: 'rect', x: x - 3, y: 0, width: lead + lineWidth + 6, height: lineHeight, fill: fill || undefined, stroke: stroke || undefined });
        }
        if (bullet && first) ops.push({ kind: 'dot', x: x - 7, y: lineHeight / 2, radius: 1.3, color: INK });
        if (lead) ops.push({ kind: 'text', x, y: size, width: headWidth, text: head, size, font: 'bold', color });
        ops.push({ kind: 'text', x: x + lead, y: size, width: lineWidth, text: line, size, font, color });
        push({ height: lineHeight, ops });
        first = false;
      }
    }
  };

  return {
    text,
    gap: (value: number) => push({ height: value, ops: [] }),
    add: push,
    float: (op: Op & { kind: 'image' }, gap: number) => {
      indent = op.width + gap;
      floatBottom = height + op.height;
      push({ height: 0, ops: [{ ...op, x: 0, y: 0 }] });
    },
    rows: () => {
      // The picture and the lines beside it never break apart.
      if (!floatBottom) return rows;
      const together: Row = { height: 0, ops: [] };
      let index = 0;
      while (index < rows.length && together.height < floatBottom) {
        together.ops.push(...moved(rows[index].ops, 0, together.height));
        together.height += rows[index].height;
        index += 1;
      }
      together.height = Math.max(together.height, floatBottom);
      return [together, ...rows.slice(index)];
    },
  };
}

function exerciseRows(
  input: PrintInput, index: number, width: number, pictureWidth: number, fields: Fields, wrapAround: boolean,
): Row[] {
  const { card, measure, parts, labels, forPrint, pictures } = input;
  const item: SessionCardExercise = card.exercises[index];
  const ratio = pictures[index];
  const beside = ratio ? pictureWidth + 11 : 0;
  // Beside the picture to the end, or around it in the narrow columns.
  const textWidth = wrapAround ? width : width - beside;
  const writer = column(measure, textWidth);
  writer.gap(6);
  if (ratio && wrapAround) {
    writer.float({ kind: 'image', x: 0, y: 0, width: pictureWidth, height: pictureWidth / ratio, image: index }, 9);
  }
  writer.text([item.time, `${index + 1}. ${item.name}`].filter(Boolean).join('  '), { size: 11, font: 'bold' });
  writer.text([...item.meta, fields.category ? item.category : ''].filter(Boolean).join(' · '), { color: MUTED });
  if (fields.objective && item.objective) writer.text(item.objective, { font: 'bold', color: forPrint ? INK : FOCUS });
  if (parts.notes && item.note) {
    writer.gap(1.5);
    writer.text(item.note, { font: 'bold', label: labels.note, inset: 3, fill: forPrint ? '' : '#fff0b8', stroke: forPrint ? INK : '' });
    writer.gap(1.5);
  }
  if (fields.content && item.content) writer.text(item.content, { label: fields.progression ? labels.content : '' });
  if (fields.organization && item.organization) writer.text(item.organization, { label: fields.progression ? labels.organization : '' });
  if (fields.points) for (const point of item.points.slice(0, fields.points)) writer.text(point, { inset: 10, bullet: true });
  if (fields.progression && item.progression) writer.text(item.progression, { label: labels.progression });
  if (fields.equipment && item.equipment) writer.text(item.equipment, { label: labels.equipment });
  if (fields.staffTasks && parts.staff && item.staffTasks) writer.text(item.staffTasks, { label: labels.staff });
  writer.gap(6);

  let rows = writer.rows();
  if (ratio && !wrapAround) {
    const height = pictureWidth / ratio;
    const together: Row = { height: 0, ops: [{ kind: 'image', x: 0, y: 6, width: pictureWidth, height, image: index }] };
    let taken = 0;
    while (taken < rows.length && together.height < height + 12) {
      together.ops.push(...moved(rows[taken].ops, beside, together.height));
      together.height += rows[taken].height;
      taken += 1;
    }
    together.height = Math.max(together.height, height + 12);
    rows = [together, ...rows.slice(taken)];
  }
  if (rows[0]) rows[0] = { height: rows[0].height, ops: [{ kind: 'line', x: 0, y: 0, width, color: RULE }, ...rows[0].ops] };
  return rows;
}

/** Title, club and badge, the facts of the day, what the training is for, who is there. */
function headRows(input: PrintInput): Row[] {
  const { card, measure, parts, labels, forPrint, logo } = input;
  const logoScale = logo ? Math.min(LOGO_WIDTH / logo, LOGO_HEIGHT) : 0;
  const logoWidth = logoScale * logo;
  // A wide badge carries the name of the club already.
  const club = logo > 2 ? '' : card.club;
  const clubWriter = column(measure, WIDTH * 0.3);
  if (club) clubWriter.text(club, { size: 10, font: 'bold' });
  const clubOps = clubWriter.rows();
  const clubWidth = Math.max(0, ...clubOps.flatMap((row) => row.ops.map((op) => (op.kind === 'text' ? op.width : 0))));
  const side = clubWidth + (logoWidth ? logoWidth + (clubWidth ? 8 : 0) : 0);
  const sideHeight = Math.max(logo ? logoScale : 0, heightOf(clubOps));

  const title = column(measure, side ? WIDTH - side - 14 : WIDTH);
  title.text(card.title, { size: 23, font: 'display' });
  const head: Row = { height: 0, ops: [] };
  for (const row of title.rows()) {
    head.ops.push(...moved(row.ops, 0, head.height));
    head.height += row.height;
  }
  let y = Math.max(0, (sideHeight - heightOf(clubOps)) / 2);
  for (const row of clubOps) {
    for (const op of row.ops) {
      // Set to the right, next to the badge.
      if (op.kind === 'text') head.ops.push({ ...op, x: WIDTH - (logoWidth ? logoWidth + 8 : 0) - op.width, y: y + op.y });
    }
    y += row.height;
  }
  if (logo) head.ops.push({ kind: 'image', x: WIDTH - logoWidth, y: 0, width: logoWidth, height: logoScale, image: 'logo' });
  head.height = Math.max(head.height, sideHeight);

  const writer = column(measure, WIDTH);
  writer.add(head);
  writer.gap(3);
  const facts = card.facts.join(' · ');
  if (card.when) writer.text(card.when, { size: 10, font: 'bold' });
  if (facts) writer.text(facts, { size: 10 });
  writer.gap(4);
  if (card.goal) writer.text(card.goal, { label: labels.goal });
  if (parts.load && card.load) writer.text(card.load, { label: labels.load });
  if (card.staff) writer.text(card.staff, { label: labels.staff });
  if (parts.staff && card.beforeTraining) writer.text(card.beforeTraining, { label: labels.beforeTraining });

  if (parts.squad && card.squad.length) {
    const labelWidth = Math.min(WIDTH * 0.28, Math.max(0, ...card.squad.map((group) => measure(group.label, 9, 'bold'))) + 10);
    const box = column(measure, WIDTH - labelWidth - 16);
    const names: Op[] = [];
    let height = 4;
    for (const group of card.squad) {
      const players = column(measure, WIDTH - labelWidth - 16);
      players.text(group.players);
      const label = column(measure, labelWidth - 6);
      label.text(group.label, { font: 'bold' });
      let at = height;
      for (const row of label.rows()) {
        names.push(...moved(row.ops, 8, at));
        at += row.height;
      }
      let end = height;
      for (const row of players.rows()) {
        names.push(...moved(row.ops, 8 + labelWidth, end));
        end += row.height;
      }
      height = Math.max(at, end) + 1;
    }
    height += 3;
    box.add({
      height,
      ops: [{ kind: 'rect', x: 0, y: 0, width: WIDTH, height, ...(forPrint ? { stroke: '#8b97aa' } : { fill: '#f1f4f8' }) }, ...names],
    });
    writer.gap(4);
    writer.add(box.rows()[0]);
  }
  writer.gap(6);
  return writer.rows();
}

/** Organisation, equipment and lineups for the whole training. */
function noteRows(input: PrintInput): Row[] {
  const { card, measure, parts } = input;
  if (!parts.notes || !card.notes.length) return [];
  const writer = column(measure, WIDTH);
  writer.add({ height: 6, ops: [{ kind: 'line', x: 0, y: 1, width: WIDTH, color: RULE }] });
  for (const note of card.notes) writer.text(note.text, { label: note.title });
  return writer.rows();
}

/** One block per exercise, as wide as its share of the time. */
function timelineRows(input: PrintInput): Row[] {
  const { card, measure, forPrint } = input;
  const total = card.exercises.reduce((sum, item) => sum + item.minutes, 0);
  if (!total) return [];
  const gap = 2;
  const count = card.exercises.length;
  const least = Math.min(20, (WIDTH - gap * (count - 1)) / count);
  const spare = WIDTH - gap * (count - 1) - least * count;
  let x = 0;
  const ops: Op[] = card.exercises.flatMap((item, index): Op[] => {
    const width = least + spare * (item.minutes / total);
    const label = `${index + 1}   ${item.minutes}’`;
    const labelWidth = measure(label, 8, 'bold');
    const block: Op[] = [{
      kind: 'rect', x, y: 0, width, height: 18, ...(forPrint ? { stroke: INK } : { fill: BLOCKS[index % BLOCKS.length] }),
    }];
    if (labelWidth <= width - 6) block.push({ kind: 'text', x: x + 4, y: 12, width: labelWidth, text: label, size: 8, font: 'bold', color: '#08231f' });
    x += width + gap;
    return block;
  });
  return [{ height: 18, ops }, { height: 6, ops: [] }];
}

const EVERYTHING: Required<Fields> = {
  category: true, objective: true, content: true, organization: true, points: 99, progression: true, equipment: true, staffTasks: true,
};

interface Step {
  columns: number;
  picture: number;
  fields: Fields;
  omitted: Omitted[];
}

/** For the one page: from everything to the least, the first that fits is printed. */
const STEPS: Step[] = (() => {
  const steps: Step[] = [];
  let fields: Fields = { ...EVERYTHING };
  let omitted: Omitted[] = [];
  const order = [undefined, 'progression', 'equipment', 'content', 'organization', 'points', 'objective'] as const;
  for (const key of order) {
    if (key) {
      fields = { ...fields, [key]: key === 'points' ? 2 : false };
      omitted = [...omitted, key];
    }
    for (const [columns, picture] of [[1, 200], [1, 170], [1, 145], [1, 122], [1, 104], [2, 88], [2, 74]]) {
      steps.push({ columns, picture, fields, omitted });
    }
  }
  for (const picture of [66, 54, 44, 34]) {
    steps.push({ columns: 2, picture, fields: { ...fields, staffTasks: false }, omitted: [...omitted, 'staffTasks'] });
  }
  return steps;
})();

/** Whether any exercise has what was left out: an empty field is not missing. */
function really(input: PrintInput, key: Omitted): boolean {
  return input.card.exercises.some((item) => {
    if (key === 'points') return item.points.length > 2;
    if (key === 'staffTasks') return input.parts.staff && Boolean(item.staffTasks);
    return Boolean(item[key]);
  });
}

function sheetRows(input: PrintInput, step: Step): Row[] {
  const gap = 16;
  const width = (WIDTH - gap * (step.columns - 1)) / step.columns;
  const blocks = input.card.exercises.map((_, index) =>
    exerciseRows(input, index, width, step.picture, step.fields, step.columns > 1));
  const grid: Row[] = [];
  for (let start = 0; start < blocks.length; start += step.columns) {
    const row: Row = { height: 0, ops: [] };
    blocks.slice(start, start + step.columns).forEach((block, place) => {
      let y = 0;
      for (const line of block) {
        row.ops.push(...moved(line.ops, (width + gap) * place, y));
        y += line.height;
      }
      row.height = Math.max(row.height, y);
    });
    grid.push(row);
  }
  return [...headRows(input), ...grid, ...noteRows(input)];
}

function onePage(rows: Row[]): { ops: Op[]; shrunk: boolean } {
  const height = heightOf(rows);
  const scale = Math.min(1, CONTENT_HEIGHT / height);
  let y = 0;
  const ops = rows.flatMap((row) => {
    const placed = moved(row.ops, 0, y);
    y += row.height;
    return placed;
  });
  return {
    shrunk: scale < 1,
    ops: ops.map((op): Op => {
      const at = { x: MARGIN + op.x * scale, y: TOP + op.y * scale };
      if (op.kind === 'text') return { ...op, ...at, size: op.size * scale, width: op.width * scale };
      if (op.kind === 'line') return { ...op, ...at, width: op.width * scale };
      if (op.kind === 'dot') return { ...op, ...at, radius: op.radius * scale };
      return { ...op, ...at, width: op.width * scale, height: op.height * scale };
    }),
  };
}

/** Blocks under one another. A block that fits on a page is never split. */
function flow(blocks: Row[][], running: Row[]): Op[][] {
  const pages: Op[][] = [[]];
  let y = 0;
  const turn = () => {
    pages.push([]);
    y = 0;
    for (const row of running) place(row);
  };
  function place(row: Row) {
    pages[pages.length - 1].push(...moved(row.ops, MARGIN, TOP + y));
    y += row.height;
  }
  const fresh = CONTENT_HEIGHT - heightOf(running);
  for (const block of blocks) {
    const height = heightOf(block);
    if (y + height > CONTENT_HEIGHT && height <= fresh) turn();
    for (const row of block) {
      if (y + row.height > CONTENT_HEIGHT && y > heightOf(running)) turn();
      place(row);
    }
  }
  return pages;
}

export function layoutSession(input: PrintInput): PrintPages {
  if (input.layout === 'sheet') {
    let step = STEPS[0];
    let rows = sheetRows(input, step);
    for (let index = 1; heightOf(rows) > CONTENT_HEIGHT && index < STEPS.length; index += 1) {
      step = STEPS[index];
      rows = sheetRows(input, step);
    }
    const page = onePage(rows);
    return { pages: [page.ops], omitted: step.omitted.filter((key) => really(input, key)), shrunk: page.shrunk };
  }

  const [picture, fields]: [number, Fields] = {
    minimal: [84, {}],
    medium: [178, { objective: true, organization: true, points: 99, staffTasks: true }],
    full: [205, EVERYTHING],
  }[input.layout] as [number, Fields];
  const head = [...headRows(input), ...(input.layout === 'minimal' ? [] : timelineRows(input))];
  const running = column(input.measure, WIDTH);
  running.text([input.card.title, input.card.when].filter(Boolean).join(', '), { font: 'bold' });
  running.gap(4);
  const blocks = [head, ...input.card.exercises.map((_, index) => exerciseRows(input, index, WIDTH, picture, fields, false)), noteRows(input)];
  return { pages: flow(blocks, running.rows()), omitted: [], shrunk: false };
}
