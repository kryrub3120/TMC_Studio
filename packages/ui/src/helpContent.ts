/** Questions of the help panel. The texts are `helpPanel.q.<id>` in the locales. */
import type { Plan } from './tutorialSteps.js';

export type HelpCta = 'pricing' | 'save' | 'signup' | 'teamPanel' | 'billing';

export interface HelpQuestion {
  id: string;
  topics: string[];
  /** Number of steps (`s1`, `s2` …) in the answer. */
  steps: number;
  /** The real button of the editor that "Show me" rings. */
  show?: string;
  /** Shortcut id and its default key. */
  keys?: [string, string][];
  cta?: HelpCta;
  /** Omit to show it for every plan. */
  plans?: Plan[];
}

export const HELP_TOPICS = ['start', 'draw', 'squad', 'anim', 'drills', 'files', 'libraries', 'account'] as const;
export const TOP_QUESTIONS = ['player', 'anim', 'nosave'];

export const HELP_QUESTIONS: HelpQuestion[] = [
  { id: 'player', topics: ['start', 'draw'], steps: 3, show: '[data-testid="rail-add"]', keys: [['add-home-player', 'P'], ['add-away-player', 'Shift+P']] },
  { id: 'arrow', topics: ['start', 'draw'], steps: 2, show: '[data-testid="rail-add"]', keys: [['add-pass-arrow', 'A'], ['add-run-arrow', 'R'], ['add-shoot-arrow', 'S']] },
  { id: 'anim', topics: ['start', 'anim'], steps: 3, show: '[data-tip-keys="add-step"]', keys: [['add-step', 'N']] },
  { id: 'steps', topics: ['anim'], steps: 2, show: '[data-testid="step-options"]' },
  { id: 'wheel', topics: ['draw'], steps: 2 },
  { id: 'zoom', topics: ['draw'], steps: 2, show: '[data-testid="zoom-widget"]' },
  { id: 'share', topics: ['anim', 'files'], steps: 3, show: '[data-testid="topbar-share"]' },
  { id: 'hidden', topics: ['draw'], steps: 2, show: '[data-testid="view-button"]' },
  { id: 'lineups', topics: ['squad'], steps: 3, show: '[data-testid="rail-squad"]', keys: [['lineup-1', 'Alt+1']] },
  { id: 'slots', topics: ['squad', 'account'], steps: 2, show: '[data-testid="rail-squad"]', cta: 'pricing' },
  { id: 'tilt', topics: ['anim'], steps: 2, show: '[data-testid="view-tilted"]' },
  { id: 'drill', topics: ['drills'], steps: 3, show: '[data-testid="rail-exercise"]' },
  { id: 'plan', topics: ['drills'], steps: 3, show: '[data-testid="rail-session"]' },
  { id: 'save', topics: ['start', 'files'], steps: 2, show: '[data-testid="save-status"]', keys: [['save', '⌘S']] },
  { id: 'nosave', topics: ['files'], steps: 3, keys: [['save', '⌘S']], cta: 'save' },
  { id: 'export', topics: ['files'], steps: 2, show: '[data-tip-keys^="export-png"]', cta: 'pricing' },
  { id: 'noexport', topics: ['files'], steps: 3, show: '[data-tip-keys^="export-png"]' },
  { id: 'one', topics: ['libraries'], steps: 2 },
  { id: 'import', topics: ['libraries'], steps: 3 },
  { id: 'pass', topics: ['libraries', 'account'], steps: 3 },
  { id: 'free', topics: ['start', 'account'], steps: 3, cta: 'pricing', plans: ['guest', 'free'] },
  { id: 'register', topics: ['start', 'account'], steps: 2, cta: 'signup', plans: ['guest'] },
  { id: 'change', topics: ['account'], steps: 2, show: '[data-testid="topbar-user-button"]', cta: 'billing', plans: ['pro', 'team'] },
  { id: 'cancel', topics: ['account'], steps: 3, show: '[data-testid="topbar-user-button"]', cta: 'billing', plans: ['pro', 'team'] },
  { id: 'club', topics: ['account'], steps: 3, show: '[data-testid="topbar-user-button"]', cta: 'teamPanel', plans: ['team'] },
];

export const questionsForPlan = (plan: Plan) =>
  HELP_QUESTIONS.filter((question) => !question.plans || question.plans.includes(plan));

/** Search without regard to capitals and accents, so "lawka" finds "ławka". */
export const plain = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');

export function searchHelp(questions: HelpQuestion[], query: string, t: (key: string) => string): HelpQuestion[] {
  const needle = plain(query.trim());
  if (!needle) return questions;
  const title = (item: HelpQuestion) => plain(t(`helpPanel.q.${item.id}.q`));
  const text = (item: HelpQuestion) => [
    title(item),
    ...Array.from({ length: item.steps }, (_, index) => plain(t(`helpPanel.q.${item.id}.s${index + 1}`))),
    ...item.topics.map((topic) => plain(t(`helpPanel.topics.${topic}`))),
  ].join(' ');
  // Hits in the question itself come first.
  return questions
    .filter((item) => text(item).includes(needle))
    .sort((a, b) => Number(title(b).includes(needle)) - Number(title(a).includes(needle)));
}
