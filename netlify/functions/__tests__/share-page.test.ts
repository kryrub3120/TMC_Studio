import { describe, expect, it } from 'vitest';
import { createSharePage, originOf } from '../share-page';

const id = 'a'.repeat(32);
const html = '<html><head><title>TMC</title><meta property="og:title" content="TMC"></head><body></body></html>';
const page = (title: string | null) => createSharePage({
  title: async () => title,
  preview: async () => (title === null ? null : 'QUJD'),
  shell: async () => ({ html, headers: { 'x-frame-options': 'DENY' } }),
}, 'https://tmcstudio.app');

const get = async (handler: ReturnType<typeof page>, path: string) =>
  (await handler({ path, headers: { host: 'tmcstudio.app' } } as never, {} as never))!;

describe('share page', () => {
  it('gives the link preview its title and picture', async () => {
    const response = await get(page('Rondo <4 na 2>'), `/a/${id}`);
    expect(response.statusCode).toBe(200);
    expect(response.body).toContain('<title>Rondo &lt;4 na 2&gt;</title>');
    expect(response.body).toContain(`<meta property="og:image" content="https://tmcstudio.app/a/${id}/preview.jpg">`);
    expect(response.body).not.toContain('content="TMC"');
    expect(response.headers).toMatchObject({ 'x-frame-options': 'DENY', 'Cache-Control': 'no-store' });
  });

  it('serves the picture', async () => {
    expect(await get(page('x'), `/a/${id}/preview.jpg`)).toMatchObject({ statusCode: 200, body: 'QUJD', isBase64Encoded: true });
  });

  it('answers 410 for a link that was switched off, also for the picture', async () => {
    expect((await get(page(null), `/a/${id}`)).statusCode).toBe(410);
    expect((await get(page(null), `/a/${id}/preview.jpg`)).statusCode).toBe(410);
    expect((await get(page('x'), '/a/nothing')).statusCode).toBe(410);
  });

  it('fetches the app only from our own addresses', () => {
    expect(originOf('deploy-preview-1--tmc-studio.netlify.app', 'f')).toBe('https://deploy-preview-1--tmc-studio.netlify.app');
    expect(originOf('evil.example', 'f')).toBe('f');
    expect(originOf('tmcstudio.app.evil.example', 'f')).toBe('f');
  });
});

describe('share page of a session', () => {
  it('asks for the session and links to /s/', async () => {
    const asked: string[] = [];
    const handler = createSharePage({
      title: async (_id, kind) => { asked.push(kind); return 'Trening'; },
      preview: async (_id, kind) => { asked.push(kind); return 'QUJD'; },
      shell: async () => ({ html, headers: {} }),
    }, 'https://tmcstudio.app');
    expect((await get(handler, `/s/${id}`)).body).toContain(`content="https://tmcstudio.app/s/${id}/preview.jpg"`);
    await get(handler, `/s/${id}/preview.jpg`);
    expect(asked).toEqual(['s', 's']);
  });
});
