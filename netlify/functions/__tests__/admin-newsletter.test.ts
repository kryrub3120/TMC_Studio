import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handler } from '../admin-newsletter';

describe('admin-newsletter', () => {
  let mails: { path: string; body: unknown }[];
  let result: Record<string, unknown> | null;
  let allowed: boolean;

  const call = async (body: object) => {
    const response = await handler({ httpMethod: 'POST', headers: { origin: 'https://admin.tmcstudio.app', authorization: 'Bearer t' }, body: JSON.stringify(body) } as never, {} as never);
    return { status: response!.statusCode, body: JSON.parse(response!.body!) };
  };

  beforeEach(() => {
    mails = [];
    result = null;
    allowed = true;
    vi.stubEnv('SUPABASE_URL', 'https://db.example.org');
    vi.stubEnv('SUPABASE_ANON_KEY', 'anon');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service');
    vi.stubEnv('POSTMARK_SERVER_TOKEN', 'pm');
    vi.stubEnv('POSTMARK_BROADCAST_STREAM', 'broadcast');
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL, init: RequestInit = {}) => {
      const url = new URL(String(input));
      if (url.hostname === 'api.postmarkapp.com') {
        mails.push({ path: url.pathname, body: JSON.parse(String(init.body)) });
        return Response.json(url.pathname === '/email/batch' ? [{ ErrorCode: 0 }, { ErrorCode: 406 }] : { ErrorCode: 0 });
      }
      if (url.pathname.endsWith('/admin_newsletter_allowed')) {
        return allowed ? new Response(null, { status: 204 }) : Response.json({ code: '42501' }, { status: 403 });
      }
      if (url.pathname.endsWith('/admin_newsletter_create')) return Response.json('n1');
      if (url.pathname.endsWith('/newsletters')) return Response.json({ subject: 'Stored', body: '<b>body</b>', locale: 'pl' });
      if (url.pathname.endsWith('/newsletter_claim')) return Response.json(['a@example.org', 'b@example.org']);
      if (url.pathname.endsWith('/newsletter_result')) { result = JSON.parse(String(init.body)); return Response.json(0); }
      if (url.pathname.endsWith('/auth/v1/user')) return Response.json({ id: 'u', email: 'me@example.org' });
      throw new Error(`unexpected ${url.pathname}`);
    }));
  });

  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('sends the stored message on the broadcast stream with an unsubscribe link', async () => {
    const response = await call({ action: 'send', subject: 'x', body: 'y', list: 'ebook_rondo_50', locale: 'pl' });
    expect(response).toMatchObject({ status: 200, body: { sent: 1, left: 0 } });
    const [first] = mails[0]!.body as { Subject: string; HtmlBody: string; MessageStream: string }[];
    expect(first).toMatchObject({ Subject: 'Stored', MessageStream: 'broadcast' });
    expect(first!.HtmlBody).toContain('{{{ pm:unsubscribe }}}');
    expect(first!.HtmlBody).toContain('&lt;b&gt;body');
    expect(result).toMatchObject({ p_sent: ['a@example.org'], p_unsubscribed: ['b@example.org'], p_failed: [] });
  });

  it('sends a test only to the caller, and nothing real while the stream is off', async () => {
    vi.stubEnv('POSTMARK_BROADCAST_STREAM', '');
    expect(await call({ action: 'send', subject: 'x', body: 'y', list: 'ebook_rondo_50' })).toMatchObject({ status: 503, body: { code: 'sending-off' } });
    expect(mails).toHaveLength(0);
    expect(await call({ action: 'test', subject: 'x', body: 'y', to: 'victim@example.org' })).toMatchObject({ status: 200, body: { to: 'me@example.org' } });
    expect(mails[0]!.body).toMatchObject({ To: 'me@example.org' });
  });

  it('does nothing without the role', async () => {
    allowed = false;
    expect((await call({ action: 'test', subject: 'x', body: 'y' })).status).toBe(403);
    expect(mails).toHaveLength(0);
  });
});
