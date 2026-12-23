/**
 * What goes on the training card (the session PDF). Only filled fields make it
 * onto the card; the drawing is in sessionPdf.ts.
 */
import type { BoardDocument, CoachingProfile, SessionExerciseItem, SessionPlanDetails } from '@tmc/core';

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
  meta: string;
  minutes: number;
  body: Labelled[];
  board?: BoardDocument;
}

export interface SessionCard {
  title: string;
  subtitle: string;
  club: string;
  logo?: string;
  facts: { value: string; label: string }[];
  lead: Labelled[];
  exercises: SessionCardExercise[];
  sections: { title: string; lines: Labelled[] }[];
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

  const coaches = details.staff.split(',').map((value) => value.trim()).filter(Boolean).length;
  const facts = [
    { value: total ? `${total} min` : '', label: session('totalTime') },
    { value: filled(details.playerCount), label: session('cardPlayers') },
    { value: coaches ? String(coaches) : '', label: session('staff') },
    { value: filled(details.microcycleDay), label: session('microcycleDay') },
  ].filter((fact) => fact.value);

  let elapsed = 0;
  const exercises = details.exercises.map((item: SessionExerciseItem, index): SessionCardExercise => {
    const source = projects.find((candidate) => candidate.id === item.projectId);
    const own = source?.exerciseDetails ?? source?.document?.exerciseDetails ?? item.previewDocument?.exerciseDetails;
    const graphic = projects.find((candidate) => candidate.id === own?.sourceGraphicProjectId);
    const time = clockAfter(details.startTime, elapsed);
    elapsed += item.durationMinutes;
    const intervals = item.intervalSets
      ? `${item.intervalSets} × ${item.intervalWorkMinutes ?? 0} min, ${t('coaching.exercise.restMinutes')} ${item.intervalRestMinutes ?? 0}`
      : '';
    return {
      title: `${index + 1}. ${item.name}`,
      meta: [time, `${item.durationMinutes} min`, intervals].filter(Boolean).join(' · '),
      minutes: item.durationMinutes,
      body: labelled([
        [undefined, own?.objective],
        [undefined, filled(own?.organization) || source?.description || item.previewDocument?.description || undefined],
        [t('coaching.exercise.coachingPoints'), own?.coachingPoints],
        [undefined, item.notes],
      ]),
      board: graphic?.document ?? source?.document ?? item.previewDocument,
    };
  });

  const sections = [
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
    { title: session('equipmentNotes'), lines: labelled([[undefined, details.equipmentNotes]]) },
    { title: session('organizationNotes'), lines: labelled([[undefined, details.organizationNotes]]) },
    { title: session('lineupNotes'), lines: labelled([[undefined, details.lineupNotes]]) },
  ].filter((section) => section.lines.length);

  return {
    title: filled(name) || session('eyebrow'),
    subtitle,
    club: filled(profile?.clubName),
    logo: profile?.logoDataUrl,
    facts,
    lead: labelled([
      [session('objectives'), details.objectives],
      [session('venue'), details.venue],
      [session('staff'), details.staff],
      [session('microcycle'), details.microcycle],
      [session('mesocycle'), details.mesocycle],
      ['TD', details.totalDistance],
      ['HSD', details.highSpeedDistance],
      ['Sprint', details.sprintDistance],
    ]),
    exercises,
    sections,
  };
}
