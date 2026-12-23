/**
 * The bench under the pitch doubles the "Squad" panel, so it stays only where
 * the editor has no such panel: a phone, also turned on its side.
 */
export const needsSquadBench = (breakpoint: string, height: number): boolean =>
  breakpoint === 'sm' || height <= 500;
