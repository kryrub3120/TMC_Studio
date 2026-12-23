import { describe, expect, it } from 'vitest';
import { needsSquadBench } from './squadBench';

describe('needsSquadBench', () => {
  it('keeps the bench on a phone, both ways up', () => {
    expect(needsSquadBench('sm', 844)).toBe(true);
    expect(needsSquadBench('md', 390)).toBe(true);
  });

  it('hides it where the editor has the Squad panel', () => {
    expect(needsSquadBench('md', 1024)).toBe(false);
    expect(needsSquadBench('xl', 900)).toBe(false);
  });
});
