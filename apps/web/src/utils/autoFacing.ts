import type { BoardDocument } from '@tmc/core';
import { QUICK_ANIMATION_ENABLED } from '../config/featureFlags';

/**
 * In an animated document players without a direction watch the ball (or the
 * opponents) and face their run. A single board keeps them facing up, as before.
 */
export function hasAutoFacing(document: BoardDocument): boolean {
  return QUICK_ANIMATION_ENABLED && document.steps.length > 1;
}
