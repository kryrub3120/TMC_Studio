import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handler } from '../admin-clubs';

describe('admin-clubs', () => {
  let mail: { To: string; TextBody: string } | null;
  let answer: () => Response;

  const call = async (body: object) => {
    const result = await handler({ httpMethod: 'POST', headers: { origin: 'https://admin.tmcstudio.app', authorization: 'Bearer t' }, body: JSON.stringify(body) } as never, {} as never);
    return { status: result!.statusCode, body: JSON.parse(result!.body!) };
  };

  beforeEach(() => {
    mail = null;
    answer = () => Response.json({ token: 'abc', club: 'Orły' });
    vi.stubEnv('SUPABASE_URL', 'https://db.example.org');
    vi.stubEnv('SUPABASE_ANON_KEY', 'anon');
    vi.stubEnv('POSTMARK_SERVER_TOKEN', 'pm');
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL, init: RequestInit = {}) => {
      if (new URL(String(input)).hostname === 'api.postmarkapp.com') { mail = JSON.parse(String(init.body)); return new Response('{}'); }
      return answer();
    }));
  });

  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('mails the Studio invitation to the invited person', async () => {
    const result = await call({ action: 'invite', clubId: 'c', email: ' Ann@Example.org ', lang: 'pl' });
    expect(result).toMatchObject({ status: 200, body: { sent: true, link: 'https://tmcstudio.app/invite?token=abc&lang=pl' } });
    expect(mail!.To).toBe('ann@example.org');
    expect(mail!.TextBody).toContain(result.body.link);
  });

  it('sends nothing when the club was created at once', async () => {
    answer = () => Response.json({ token: null, club: 'Orły' });
    expect((await call({ action: 'create', name: 'Orły', seats: 5, email: 'a@example.org' })).body).toEqual({ link: null, sent: false });
    expect(mail).toBeNull();
  });

  it('passes on the refusal of the database and sends nothing', async () => {
    answer = () => Response.json({ code: 'TM004' }, { status: 400 });
    expect(await call({ action: 'invite', clubId: 'c', email: 'a@example.org' })).toMatchObject({ status: 400, body: { code: 'no-seat' } });
    answer = () => Response.json({ code: '42501' }, { status: 403 });
    expect((await call({ action: 'invite', clubId: 'c', email: 'a@example.org' })).status).toBe(403);
    expect(mail).toBeNull();
  });
});
