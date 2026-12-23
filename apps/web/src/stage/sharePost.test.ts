import { describe, expect, it } from 'vitest';
import type { Show } from './ShowRenderer';
import { hasNames, postWithLink, SHARE_LINK, withoutNames, xPostUrl } from './sharePost';

const player = { id: 'p1', type: 'player', team: 'home', position: { x: 1, y: 2 }, number: 7, label: 'Kowalski', showLabel: true };
const show = { steps: [{ elements: [player] }] } as unknown as Show;

describe('sharePost', () => {
  it('takes player names out of the data and keeps the numbers', () => {
    expect(hasNames(show)).toBe(true);
    const nameless = withoutNames(show);
    expect(JSON.stringify(nameless)).not.toContain('Kowalski');
    expect(nameless.steps[0].elements[0]).toMatchObject({ number: 7, showLabel: false });
    expect(hasNames(nameless)).toBe(false);
    // The show on the screen keeps them.
    expect(JSON.stringify(show)).toContain('Kowalski');
  });

  it('puts the link after the text, also in the address for X', () => {
    expect(postWithLink(' Rondo 4v2 ')).toBe(`Rondo 4v2 ${SHARE_LINK}`);
    expect(postWithLink('  ')).toBe(SHARE_LINK);
    const url = new URL(xPostUrl('Rondo 4v2 & press'));
    expect(url.origin + url.pathname).toBe('https://x.com/intent/tweet');
    expect(url.searchParams.get('text')).toBe('Rondo 4v2 & press');
    expect(url.searchParams.get('url')).toBe(SHARE_LINK);
  });
});
