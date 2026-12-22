import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handler as subscribe } from '../subscribe';
import { handler as confirm } from '../confirm-subscription';
import { handler as unsubscribe } from '../unsubscribe';
import { hash, unsubscribeUrl } from '../_subscriptions';

const input = { email: ' Coach@Example.org ', locale: 'es', consent: true, website: '' };
const post = (body: object, ip = 'test') => subscribe({ httpMethod: 'POST', headers: {
  origin: 'https://tacticsmadeclear.store', 'x-nf-client-connection-ip': ip,
}, body: JSON.stringify(body) } as never, {} as never);
const submitConfirmation = (token: string, lang = 'es') => confirm({
  httpMethod: 'POST', headers: { origin: 'https://tacticsmadeclear.store' },
  body: new URLSearchParams({ token, lang }).toString(),
} as never, {} as never);

function visit(link: string) {
  const url = new URL(link);
  const handler = url.pathname.endsWith('/unsubscribe') ? unsubscribe : confirm;
  return handler({ httpMethod: 'GET', queryStringParameters: Object.fromEntries(url.searchParams) } as never, {} as never);
}

describe('e-book double opt-in', () => {
  let mail: { TextBody: string; HtmlBody: string; Tag: string };
  let row: Record<string, string>;
  let query: URLSearchParams;
  const request = vi.fn();
  beforeEach(() => {
    vi.stubEnv('SUPABASE_URL', 'https://db.example.org');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'local-test');
    vi.stubEnv('POSTMARK_SERVER_TOKEN', 'mock-only');
    vi.stubGlobal('fetch', request.mockReset().mockImplementation(async (url: string, init: { body: string }) => {
      if (String(url).startsWith('https://api.postmarkapp.com/')) {
        mail = JSON.parse(init.body);
        return new Response('{}');
      }
      query = new URL(url).searchParams;
      row = JSON.parse(init.body);
      return Response.json([{ id: '1' }]);
    }));
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('ignores a honeypot and rejects missing consent, invalid languages and excess requests', async () => {
    for (const body of [{ ...input, website: 'bot' }, { ...input, consent: false }, { ...input, locale: 'de' },
      { ...input, email: 'a@b.c,other@b.c' }, {}]) {
      expect((await post(body, 'bot'))?.statusCode).toBe('website' in body && body.website ? 202 : 400);
    }
    expect((await post(input, 'bot'))?.statusCode).toBe(429);
    expect(request).not.toHaveBeenCalled();
  });

  it('redirects legacy GET links without consuming the token', async () => {
    const token = 'a'.repeat(43);
    const response = await visit('https://tmcstudio.app/.netlify/functions/confirm-subscription?lang=pl&token=' + token);
    expect(response?.statusCode).toBe(302);
    expect(response?.headers?.Location).toBe('https://tacticsmadeclear.store/pl/ebook/confirm?token=' + token);
    expect(request).not.toHaveBeenCalled();
  });

  it('returns 400 for a malformed POST token without querying subscribers', async () => {
    const result = await submitConfirmation('bad', 'en');
    expect(result?.statusCode).toBe(400);
    expect(result?.body).toBe('This link is invalid or expired.');
    expect(request).not.toHaveBeenCalled();
  });

  it('rejects confirmation from an untrusted origin or with only a query token', async () => {
    const token = 'a'.repeat(43);
    const event = { httpMethod: 'POST', headers: { origin: 'https://example.org' },
      body: new URLSearchParams({ token }).toString(), queryStringParameters: { token } };
    expect((await confirm(event as never, {} as never))?.statusCode).toBe(403);
    expect((await confirm({ ...event, headers: {}, body: '' } as never, {} as never))?.statusCode).toBe(400);
    expect(request).not.toHaveBeenCalled();
  });

  it.each([['ebook_defence', 'Defensa en 10 fases'], ['ebook_throwin', 'Saques de banda en ataque']])(
    'keeps %s confirmation and unsubscribe scoped to the selected book', async (list, title) => {
      expect((await post({ ...input, list, email: list + '@example.org' }, list))?.statusCode).toBe(202);
      expect(row.list).toBe(list);
      expect(mail.TextBody).toContain(title);
      expect(mail.HtmlBody).not.toContain('50 rondos');
      const [link, remove] = mail.TextBody.match(/https:\/\/\S+/g)!;
      const params = new URL(link).searchParams;
      expect(params.get('list')).toBe(list);
      await confirm({ httpMethod: 'POST', headers: { origin: 'https://tacticsmadeclear.store' }, body: params.toString() } as never, {} as never);
      expect(query.get('list')).toBe('eq.' + list);
      await visit(remove);
      expect(query.get('list')).toBe('eq.' + list);
    },
  );

  it('refuses unrelated mailing lists', async () => {
    expect((await post({ ...input, list: 'newsletter_rondo' }, 'newsletter'))?.statusCode).toBe(400);
    expect(request).not.toHaveBeenCalled();
  });

  it('sends two distinct links, stores only a hash and confirms once within the time window', async () => {
    expect((await post(input))?.statusCode).toBe(202);
    expect(mail.Tag).toBe('confirm-subscription');
    expect(mail.HtmlBody).toContain('Confirmar mi inscripción');
    const [confirmUrl, removeUrl] = mail.TextBody.match(/https:\/\/\S+/g)!;
    const token = new URL(confirmUrl).searchParams.get('token')!;
    expect(token).toMatch(/^[a-zA-Z0-9_-]{43}$/);
    expect(confirmUrl).toBe('https://tacticsmadeclear.store/es/ebook/confirm?token=' + token);
    expect(row).toMatchObject({ email: 'coach@example.org', locale: 'es', list: 'ebook_rondo_50',
      confirmed_at: null, consent_version: 'ebook-50-2026-12-v1', confirm_token_hash: hash(token) });
    expect(JSON.stringify(row)).not.toContain(token);
    const issued = row.consent_at;
    const result = await submitConfirmation(token);
    expect(result?.statusCode).toBe(200);
    expect(result?.headers?.['Access-Control-Allow-Origin']).toBe('https://tacticsmadeclear.store');
    expect(result?.body).toBe('Suscripción confirmada. Te escribiremos el día del lanzamiento.');
    expect(query.get('confirm_token_hash')).toBe('eq.' + hash(token));
    expect(query.get('unsubscribed_at')).toBe('is.null');
    expect(query.get('confirmed_at')).toBe('is.null');
    expect(query.get('consent_at')).toMatch(/^gte\./);
    expect(row.confirmed_at).toBeTruthy();
    expect(row.confirm_token_hash).toBeNull();
    request.mockResolvedValueOnce(Response.json([]));
    expect((await submitConfirmation(token))?.statusCode).toBe(400);
    expect(removeUrl).not.toContain(token);
    expect((await visit(removeUrl.replace('token=', 'token=bad')))?.statusCode).toBe(400);
    expect((await visit(removeUrl))?.statusCode).toBe(200);
    expect(query.get('email')).toBe('eq.coach@example.org');
    expect(query.get('list')).toBe('eq.ebook_rondo_50');
    expect(query.get('consent_at')).toBe('lte.' + issued);
    expect(row.unsubscribed_at).toBeTruthy();
    expect(row.confirm_token_hash).toBeNull();
  });

  it('does not reset active subscriptions or send a duplicate email', async () => {
    request.mockResolvedValueOnce(Response.json({ code: '23505' }, { status: 409 }))
      .mockResolvedValueOnce(Response.json([]));
    expect((await post(input))?.statusCode).toBe(202);
    expect(new URL(request.mock.calls[1][0]).searchParams.get('or')).toBe('(confirmed_at.is.null,unsubscribed_at.not.is.null)');
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('does not report success when Postmark fails', async () => {
    vi.stubEnv('POSTMARK_SERVER_TOKEN', '');
    expect((await post({ ...input, email: 'other@example.org' }))?.statusCode).toBe(503);
  });

  it('welcome unsubscribe covers existing lists only and hides the address', async () => {
    const link = unsubscribeUrl('coach@example.org', 'pl', 'all');
    expect(link).not.toContain('coach');
    expect((await visit(link))?.statusCode).toBe(200);
    expect(query.get('email')).toBe('eq.coach@example.org');
    expect(query.has('list')).toBe(false);
    expect(query.get('consent_at')).toMatch(/^lte\./);
  });
});
