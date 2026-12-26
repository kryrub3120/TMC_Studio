/**
 * What the coach wanted to save, kept while they sign in or pay: both can load
 * the page anew, a sign-in link even in another tab.
 */

import type { FileLook } from './buildShow';

export type SaveFormat = 'film25' | 'film2d' | 'gif' | 'image' | 'pdf' | 'jpg' | 'svg';

/** The whole animation, one step of it, or each step as a file of its own. */
export type SaveScope = 'film' | 'step' | 'steps';

export interface ShowIntent {
  /** `createdAt` of the document; another project never takes over the intent. */
  doc: string;
  step: number;
  format: SaveFormat;
  /** Missing means the whole animation. */
  scope?: SaveScope;
  /** The step chosen for saving. */
  scene?: number;
  /** Seen from straight above. */
  flat: boolean;
  /** The pitch in the file, when not as on the board. */
  orientation?: 'portrait' | 'landscape';
  /** The look of the file, when not as on the board. */
  look?: FileLook;
  cycle: 'monthly' | 'yearly';
  /** Saving a file (also when missing) or posting it with a text. */
  action?: 'save' | 'share';
  /** The side of "Share" the coach was on. */
  tab?: 'link' | 'film';
  /** The text of the post and whether player names go with it. */
  text?: string;
  names?: boolean;
  /** What the page was left for. */
  via: 'login' | 'checkout';
  at: number;
}

export type ResumeStatus = 'login' | 'activating' | 'paid' | 'delayed' | 'cancelled';
export type ShowResume = ShowIntent & { status: ResumeStatus };

const KEY = 'tmc-show-intent';
/** A sign-in link or a payment taken up later than this starts afresh. */
const LIFETIME_MS = 60 * 60 * 1000;
const FORMATS: readonly string[] = ['film25', 'film2d', 'gif', 'image', 'pdf', 'jpg', 'svg'];

export function saveShowIntent(intent: Omit<ShowIntent, 'at'>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...intent, at: Date.now() }));
  } catch {
    // Without storage the coach taps "save" once more after coming back.
  }
}

export function readShowIntent(): ShowIntent | null {
  try {
    const intent = JSON.parse(localStorage.getItem(KEY) ?? 'null') as ShowIntent | null;
    if (!intent) return null;
    if (FORMATS.includes(intent.format) && typeof intent.doc === 'string' && Date.now() - intent.at < LIFETIME_MS) return intent;
  } catch {
    // A broken entry is as good as none.
  }
  clearShowIntent();
  return null;
}

export function clearShowIntent(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
