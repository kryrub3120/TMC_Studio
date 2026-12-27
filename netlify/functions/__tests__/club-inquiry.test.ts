import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handler } from '../club-inquiry';

const valid = { name: 'Ewa', email: 'ewa@example.com', club: 'AP Przykład', teams: '11-20', needs: 'Raport http://spam.example', language: 'pl' };
let ip = 0;
const post = (body: object) => handler({
  httpMethod: 'POST', headers: { origin: 'https://tmcstudio.app', 'x-nf-client-connection-ip': `10.0.0.${++ip}` }, body: JSON.stringify(body),
} as never, {} as never) as Promise<{ statusCode: number }>;

describe('club-inquiry', () => {
  const mails: Array<Record<string, string>> = [];
  beforeEach(() => {
    mails.length = 0;
    vi.stubEnv('POSTMARK_SERVER_TOKEN', 'token');
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: { body: string }) => {
      mails.push(JSON.parse(init.body));
      return { ok: true };
    }));
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('sends the question to us and a confirmation without the sender\'s text', async () => {
    expect((await post(valid)).statusCode).toBe(200);
    expect(mails).toHaveLength(2);
    expect(mails[0]).toMatchObject({ To: 'support@tacticsmadeclear.store', ReplyTo: 'ewa@example.com', Subject: '[Klub] AP Przykład (11-20)' });
    expect(mails[1].To).toBe('ewa@example.com');
    expect(mails[1].TextBody).not.toContain('spam');
  });

  it('refuses a missing or unknown field', async () => {
    for (const body of [{ ...valid, name: '' }, { ...valid, club: ' ' }, { ...valid, teams: '3' }, { ...valid, email: 'x' }]) {
      expect((await post(body)).statusCode).toBe(400);
    }
    expect(mails).toHaveLength(0);
  });

  it('answers a script with success and sends nothing', async () => {
    expect((await post({ ...valid, website: 'x' })).statusCode).toBe(200);
    expect(mails).toHaveLength(0);
  });
});
