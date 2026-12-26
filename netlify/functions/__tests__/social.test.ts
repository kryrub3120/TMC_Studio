import type { HandlerContext, HandlerEvent, HandlerResponse } from '@netlify/functions';
import { describe, expect, it, vi } from 'vitest';
import { createSocialRedirect, destination } from '../social-redirect';
import { createSocialPage, languageOf } from '../social-page';

const event = (path: string, headers: Record<string, string> = {}, httpMethod = 'GET') =>
  ({ path, httpMethod, headers: { 'user-agent': 'Mozilla/5.0 (iPhone) Instagram', ...headers } }) as unknown as HandlerEvent;
const run = async (handler: ReturnType<typeof createSocialRedirect>, request: HandlerEvent) =>
  (await handler(request, {} as HandlerContext)) as HandlerResponse;

describe('short link', () => {
  it('counts a visit and goes to the page of the post', async () => {
    const hit = vi.fn().mockResolvedValue('/a/abc');
    const response = await run(createSocialRedirect(hit), event('/r/plecy-ig'));
    expect(hit).toHaveBeenCalledWith('plecy-ig', true);
    expect(response.statusCode).toBe(302);
    expect(response.headers?.Location).toBe('/a/abc?z=plecy-ig');
  });

  it('does not count a preview robot, a HEAD request or endless refreshing', async () => {
    const hit = vi.fn().mockResolvedValue('/');
    const handler = createSocialRedirect(hit);
    await run(handler, event('/r/one', { 'user-agent': 'facebookexternalhit/1.1' }));
    await run(handler, event('/r/one', {}, 'HEAD'));
    expect(hit.mock.calls.map((call) => call[1])).toEqual([false, false]);
    for (let i = 0; i < 5; i += 1) await run(handler, event('/r/two', { 'x-nf-client-connection-ip': '10.0.0.1' }));
    expect(hit.mock.calls.slice(2).map((call) => call[1])).toEqual([true, true, true, false, false]);
  });

  it('never leaves our own pages', () => {
    expect(destination('//evil.example', 'x1')).toBe('/');
    expect(destination('https://evil.example/', 'x1')).toBe('/');
    expect(destination('https://rondopedia.com.evil.example/', 'x1')).toBe('/');
    expect(destination('https://rondopedia.com/pl/', 'x1')).toBe('https://rondopedia.com/pl/');
    expect(destination(null, 'x1')).toBe('/');
  });

  it('goes home when the database is down', async () => {
    const response = await run(createSocialRedirect(() => Promise.reject(new Error('down'))), event('/r/plecy'));
    expect(response.headers?.Location).toBe('/');
  });
});

describe('/ig page', () => {
  it('lists the posts with their own links and escapes the titles', async () => {
    const handler = createSocialPage(async () => [{ title: '<b>Rondo</b>', code: 'rondo-ig', animationId: 'f'.repeat(32) }]);
    const response = await run(handler, event('/ig', { 'accept-language': 'pl-PL,pl;q=0.9' }));
    expect(response.body).toContain('href="/r/rondo-ig"');
    expect(response.body).toContain('&lt;b&gt;Rondo&lt;/b&gt;');
    expect(response.body).toContain('lang="pl"');
  });

  it('still leads to the Studio when nothing can be read', async () => {
    const response = await run(createSocialPage(() => Promise.reject(new Error('down'))), event('/ig'));
    expect(response.statusCode).toBe(200);
    expect(response.body).toContain('href="/board"');
    expect(languageOf(undefined)).toBe('en');
  });
});
