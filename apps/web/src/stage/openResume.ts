/** Back to the show the coach left to sign in or to pay. */

import { useBoardStore } from '../store';
import { usePlaybackStore } from '../store/usePlaybackStore';
import { readShowIntent, type ResumeStatus } from './showIntent';

/** True when the show takes over, so no other window has to say anything. */
export function openResume(status: ResumeStatus): boolean {
  const intent = readShowIntent();
  if (!intent || intent.via !== (status === 'login' ? 'login' : 'checkout')) return false;
  const board = useBoardStore.getState();
  if (board.document.createdAt !== intent.doc) return false;
  const playback = usePlaybackStore.getState();
  playback.setResume({ ...intent, status });
  if (!playback.isShowOpen) {
    if (intent.step < board.document.steps.length) board.goToStep(intent.step);
    playback.setShowOpen(true);
  }
  return true;
}
