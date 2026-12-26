/**
 * What goes on the training card (the session PDF). Only filled fields make it
 * onto the card; the drawing is in sessionPdf.ts.
 */
import type { BoardDocument, CoachingProfile, ExerciseDetails, SessionExerciseItem, SessionPlanDetails } from '@tmc/core';

type Translate = (key: string, params?: Record<string, string | number>) => string;

/** A library project an exercise of the plan may point at. */
export interface SessionCardSource {
  id: string;
  description?: string | null;
  document?: BoardDocument;
  exerciseDetails?: BoardDocument['exerciseDetails'];
}

export interface Labelled {
  label?: string;
  text: string;
}

export interface SessionCardExercise {
  title: string;
  /** Name without the number, for the block of the timeline. */
  name: string;
  /** Start time, empty when the plan has none. */
  time: string;
  meta: string;
  minutes: number;
  /** What the exercise teaches, printed in colour under the title. */
  focus: string;
  body: string[];
  /** Coaching points, one bullet each. */
  points: string[];
  board?: BoardDocument;
}

export interface Fact {
  label: string;
  value: string;
}

export interface SessionCard {
  title: string;
  subtitle: string;
  club: string;
  logo?: string;
  facts: Fact[];
  lead: Labelled[];
  exercises: SessionCardExercise[];
  /** Squad and tasks of the staff: a name, then what goes with it. */
  lists: { title: string; lines: Labelled[] }[];
  /** Short notes printed side by side at the end. */
  notes: { title: string; text: string }[];
}

/** One exercise on its own page. */
export interface ExerciseCard {
  title: string;
  subtitle: string;
  club: string;
  logo?: string;
  facts: Fact[];
  left: { title: string; text: string }[];
  right: { title: string; points: string[] }[];
  board?: BoardDocument;
}

export interface SessionCardInput {
  name: string;
  details: SessionPlanDetails;
  profile?: CoachingProfile;
  projects: SessionCardSource[];
  language: string;
  t: Translate;
}

/** `17:30` plus minutes, or an empty string when there is no start time. */
export function clockAfter(start: string, minutes: number): string {
  const match = /^(\d{1,2}):(\d{2})/.exec(start);
  if (!match) return '';
  const total = (Number(match[1]) * 60 + Number(match[2]) + minutes) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function longDate(value: string, language: string): string {
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return value;
  const text = new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : language, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(new Date(year, month - 1, day));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const filled = (value: string | undefined) => (value ?? '').trim();

/** One point per line, without the bullet the coach may have typed. */
export const bulletLines = (value: string | undefined) => (value ?? '')
  .split('\n')
  .map((line) => line.replace(/^\s*(?:[•·*–-]\s+|•)/, '').trim())
  .filter(Boolean);

/** The automatic name ends with the date, which the card prints under it anyway. */
function withoutDate(name: string, date: string): string {
  const [year, month, day] = date.split('-');
  if (!day) return name;
  const written = `${day}.${month}.${year}`;
  if (!name.endsWith(written)) return name;
  return name.slice(0, -written.length).replace(/[\s,–-]+$/, '') || name;
}

function labelled(pairs: [string | undefined, string | undefined][]): Labelled[] {
  return pairs.flatMap(([label, text]) => (filled(text) ? [{ label, text: filled(text) }] : []));
}

export function buildSessionCard({ name, details, profile, projects, language, t }: SessionCardInput): SessionCard {
  const session = (key: string) => t(`coaching.session.${key}`);
  const total = details.exercises.reduce((sum, item) => sum + item.durationMinutes, 0);
  const end = total ? clockAfter(details.startTime, total) : '';
  const start = clockAfter(details.startTime, 0);
  const subtitle = [
    details.date ? longDate(details.date, language) : '',
    start && (end ? `${start}–${end}` : start),
  ].filter(Boolean).join(', ');

  const card = (key: string) => t(`coaching.card.${key}`);
  const staff = details.staff.split(',').map((value) => value.trim()).filter(Boolean).join(', ');
  const facts = [
    { label: card('time'), value: total ? `${total} min` : '' },
    { label: card('players'), value: filled(details.playerCount) },
    { label: session('microcycleDay'), value: filled(details.microcycleDay) },
    { label: session('venue'), value: filled(details.venue) },
    { label: session('staff'), value: staff },
  ].filter((fact) => fact.value);

  let elapsed = 0;
  const exercises = details.exercises.map((item: SessionExerciseItem, index): SessionCardExercise => {
    const source = projects.find((candidate) => candidate.id === item.projectId);
    const own = source?.exerciseDetails ?? source?.document?.exerciseDetails ?? item.previewDocument?.exerciseDetails;
    const graphic = projects.find((candidate) => candidate.id === own?.sourceGraphicProjectId);
    const time = clockAfter(details.startTime, elapsed);
    elapsed += item.durationMinutes;
    const intervals = item.intervalSets
      ? `${item.intervalSets} × ${item.intervalWorkMinutes ?? 0} min, ${card('rest').toLowerCase()} ${item.intervalRestMinutes ?? 0} min`
      : '';
    return {
      title: `${index + 1}. ${item.name}`,
      name: item.name,
      time,
      meta: [`${item.durationMinutes} min`, intervals].filter(Boolean).join(', '),
      minutes: item.durationMinutes,
      focus: filled(own?.objective) || filled(own?.category),
      body: [
        filled(own?.organization) || filled(source?.description ?? '') || filled(item.previewDocument?.description),
        filled(item.notes),
      ].filter(Boolean),
      points: bulletLines(own?.coachingPoints),
      board: graphic?.document ?? source?.document ?? item.previewDocument,
    };
  });

  const lists = [
    {
      title: session('squad'),
      lines: details.squadGroups.flatMap((group) => (filled(group.players)
        ? [{ label: filled(group.label), text: group.players.split('\n').map((line) => line.trim()).filter(Boolean).join(', ') }]
        : [])),
    },
    {
      title: session('workOrganization'),
      lines: details.staffAssignments.flatMap((assignment) => {
        const tasks = [
          filled(assignment.beforeTraining) && `${session('beforeTraining')}: ${filled(assignment.beforeTraining)}`,
          ...details.exercises.map((_, index) => {
            const task = filled(assignment.exerciseResponsibilities[index]);
            return task && `${session('exerciseShort')} ${index + 1}: ${task}`;
          }),
        ].filter(Boolean).join(' · ');
        return tasks ? [{ label: filled(assignment.staffName) || session('coach'), text: tasks }] : [];
      }),
    },
  ].filter((list) => list.lines.length);

  const notes = [
    { title: session('equipmentNotes'), text: filled(details.equipmentNotes) },
    { title: session('organizationNotes'), text: filled(details.organizationNotes) },
    { title: session('lineupNotes'), text: filled(details.lineupNotes) },
  ].filter((note) => note.text);

  return {
    title: withoutDate(filled(name), details.date) || session('eyebrow'),
    subtitle,
    club: filled(profile?.clubName),
    logo: profile?.logoDataUrl,
    facts,
    lead: labelled([
      [session('objectives'), details.objectives],
      [session('microcycle'), details.microcycle],
      [session('mesocycle'), details.mesocycle],
      ['TD', details.totalDistance],
      ['HSD', details.highSpeedDistance],
      ['Sprint', details.sprintDistance],
    ]),
    exercises,
    lists,
    notes,
  };
}

export interface ExerciseCardInput {
  name: string;
  details: ExerciseDetails;
  description: string;
  board?: BoardDocument;
  profile?: CoachingProfile;
  t: Translate;
}

export function buildExerciseCard({ name, details, description, board, profile, t }: ExerciseCardInput): ExerciseCard {
  const exercise = (key: string) => t(`coaching.exercise.${key}`);
  const card = (key: string) => t(`coaching.card.${key}`);
  const sets = details.intervalSets ?? 0;
  const focus = [filled(details.objective), filled(details.category)].find(Boolean) ?? '';
  // A long objective is a paragraph, not a line under the name.
  const short = focus.length <= 140 && !focus.includes('\n');
  return {
    title: filled(name) || exercise('workspaceTitle'),
    subtitle: short ? focus : '',
    club: filled(profile?.clubName),
    logo: profile?.logoDataUrl,
    facts: [
      { label: card('time'), value: details.durationMinutes ? `${details.durationMinutes} min` : '' },
      { label: exercise('sets'), value: sets ? `${sets} × ${details.intervalWorkMinutes ?? 0} min` : '' },
      { label: card('rest'), value: sets ? `${details.intervalRestMinutes ?? 0} min` : '' },
      { label: card('players'), value: filled(details.players) },
    ].filter((fact) => fact.value),
    left: [
      { title: exercise('objective'), text: short ? '' : focus },
      { title: exercise('description'), text: filled(description) },
      { title: exercise('organization'), text: filled(details.organization) },
      { title: exercise('equipment'), text: filled(details.equipment) },
    ].filter((part) => part.text),
    right: [
      { title: exercise('coachingPoints'), points: bulletLines(details.coachingPoints) },
      { title: exercise('progression'), points: bulletLines(details.progression) },
    ].filter((part) => part.points.length),
    board,
  };
}
