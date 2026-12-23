import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handler } from '../admin-invite';

describe('admin-invite', () => {
  let stored: { p_token_hash: string; p_email: string } | null;
  let mail: { To: string; TextBody: string } | null;
  let owner: boolean;

  const call = async (body: object) => {
    const result = await handler({ httpMethod: 'POST', headers: { origin: 'https://admin.tmcstudio.app', authorization: 'Bearer t' }, body: JSON.stringify(body) } as never, {} as never);
    return { status: result!.statusCode, body: JSON.parse(result!.body!) };
  };

  beforeEach(() => {
    stored = mail = null;
    owner = true;
    vi.stubEnv('SUPABASE_URL', 'https://db.example.org');
    vi.stubEnv('SUPABASE_ANON_KEY', 'anon');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service');
    vi.stubEnv('POSTMARK_SERVER_TOKEN', 'pm');
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL, init: RequestInit = {}) => {
      const url = new URL(String(input));
      if (url.hostname === 'api.postmarkapp.com') { mail = JSON.parse(String(init.body)); return new Response('{}'); }
      if (url.pathname.endsWith('/admin_people_by_customer')) {
        return owner ? Response.json({}) : Response.json({ code: '42501' }, { status: 403 });
      }
      stored = JSON.parse(String(init.body));
      return new Response(null, { status: 204 });
    }));
  });

  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('stores only the hash and mails the link to the invited address', async () => {
    const result = await call({ email: ' Ann@Example.org ', role: 'viewer', lang: 'en' });
    expect(result).toMatchObject({ status: 200, body: { sent: true } });
    const token = new URL(result.body.link).searchParams.get('invite')!;
    expect(stored!.p_email).toBe('ann@example.org');
    expect(stored!.p_token_hash).toBe(createHash('sha256').update(token).digest('hex'));
    expect(mail!.To).toBe('ann@example.org');
    expect(mail!.TextBody).toContain(result.body.link);
  });

  it('does nothing for anyone but the owner', async () => {
    owner = false;
    expect((await call({ email: 'a@example.org', role: 'viewer' })).status).toBe(403);
    expect(stored).toBeNull();
    expect(mail).toBeNull();
  });
});
