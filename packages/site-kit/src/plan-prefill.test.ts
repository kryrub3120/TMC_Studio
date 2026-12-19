import { expect, it } from 'vitest';
import { drillIdsFromSearch } from './plan-prefill';

it.each([
  ['?drills=b,a,c', ['b', 'a', 'c']],
  ['?drill=a', ['a']],
  ['?drill=a&drills=b,c', ['b', 'c']],
  ['?drills=&drill=a', []],
  ['', []],
  ['?drill=', []],
  ['?drills=,a,,b,a,b,', ['a', 'b']],
  ['?drills=%20b%20%2C+%2C+a%20%2Cb', ['b', 'a']],
] as const)('reads drill ids from "%s"', (search, expected) => {
  expect(drillIdsFromSearch(search)).toEqual(expected);
});

it('limits the result to the first 30 unique non-empty ids', () => {
  const ids = Array.from({ length: 32 }, (_, i) => String(i));
  expect(drillIdsFromSearch(`?drills=,0,0,${ids.join(',')}`)).toEqual(ids.slice(0, 30));
});
