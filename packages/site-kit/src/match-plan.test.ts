import { expect, it } from 'vitest';
import { assignZone, signalConflict } from './training-plan';

const item = { id: 'a', minutes: null, drill_id: 'a', custom_title: 'A', notes: null };
it('replaces a zone, clears the previous signal and keeps pitch order', () => {
  const high = { ...item, zone: 'high', signal: 'One' };
  const items = assignZone([high], 'low', item);
  expect(assignZone(items, 'high', { ...item, id: 'b' }).map(i => [i.zone, i.id, i.signal]))
    .toEqual([['low','a',null],['high','b',null]]);
  expect(assignZone(items,'low')).toEqual([high]);
});
it('warns across zones, ignoring case and whitespace but skips empty signals', () => {
  const a = { ...item, zone: 'high', signal: ' Red  flag ' };
  const b = { ...item, zone: 'several', signal: 'red flag' };
  expect(signalConflict([a,b],a)).toBe(true);
  expect(signalConflict([a],a)).toBe(false);
  expect(signalConflict([{ ...a, signal: '' }],{ ...b, signal: ' ' })).toBe(false);
});
