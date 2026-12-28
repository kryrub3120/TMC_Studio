import { describe, expect, it } from 'vitest';
import { sharedLinkId } from './Overview';

describe('sharedLinkId', () => {
  const id = '0123456789abcdef0123456789abcdef';
  it('takes the id from the address a person pastes', () => {
    expect(sharedLinkId(` https://tmcstudio.app/a/${id} `)).toBe(id);
    expect(sharedLinkId(`https://tmcstudio.app/a/${id}/?utm=x`)).toBe(id);
    expect(sharedLinkId(`https://tmcstudio.app/s/${id}`)).toBe(id);
    expect(sharedLinkId(id)).toBe(id);
  });
  it('refuses anything else', () => {
    expect(sharedLinkId('https://tmcstudio.app/board')).toBeNull();
    expect(sharedLinkId(`${id}ff`)).toBeNull();
  });
});
