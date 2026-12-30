import { describe, expect, it } from 'vitest';
import { parseSquadList } from './parseSquadList';

describe('a pasted list of teams', () => {
  it('takes one name a line and skips what is there already or twice', () => {
    expect(parseSquadList('U8\r\n\n u15 \nU9\tJan\nu9', ['U15'])).toEqual([
      { name: 'U8', kind: 'new' },
      { name: 'u15', kind: 'exists' },
      { name: 'U9', kind: 'new' },
      { name: 'u9', kind: 'repeated' },
    ]);
  });

  it('holds back a name that is too long or looks like an e-mail', () => {
    expect(parseSquadList(`${'a'.repeat(41)}\ntrener@klub.pl`, []).map((row) => row.kind)).toEqual(['long', 'invalid']);
  });
});
