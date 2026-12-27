import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LEGAL_VERSION } from '../../../packages/ui/src/legal-details';
import { welcomeNewAccount } from '../../../packages/ui/src/welcome-account';
import { sendWelcomeAccountEmail } from '../_accountEmails';
import { renderEmail, type SendEmailInput } from '../_postmark';

const mocks = vi.hoisted(() => ({ getUserById: vi.fn(), update: vi.fn(), send: vi.fn() }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: {
      getUser: async () => ({ data: { user: { id: 'u1', email: 'coach@example.com' } }, error: null }),
      admin: { getUserById: mocks.getUserById, updateUserById: mocks.update },
    },
  }),
}));
vi.mock('../_accountEmails', async (original) => {
  const actual = await original<typeof import('../_accountEmails')>();
  return { ...actual, sendWelcomeAccountEmail: vi.fn(actual.sendWelcomeAccountEmail) };
});
vi.mock('../_postmark', async (original) => ({
  ...(await original<typeof import('../_postmark')>()),
  sendTransactionalEmail: mocks.send,
}));

import { handler } from '../welcome-account';

const NOW = new Date('2026-12-29T12:00:00Z');
const user = (over: Record<string, unknown> = {}) => ({
  id: 'u1', email: 'coach@example.com', email_confirmed_at: '2026-12-29T11:00:00Z',
  created_at: '2026-12-29T11:00:00Z', app_metadata: { provider: 'google' }, user_metadata: {}, ...over,
});
const call = async () => {
  const response = await handler({
    httpMethod: 'POST', body: JSON.stringify({ locale: 'pl' }),
    headers: { origin: 'https://tmcstudio.app', authorization: 'Bearer token' },
  } as never, {} as never);
  return JSON.parse((response as { body: string }).body) as { sent: boolean };
};

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  vi.stubEnv('SUPABASE_URL', 'http://localhost');
  vi.stubEnv('SUPABASE_ANON_KEY', 'local-test');
  mocks.getUserById.mockResolvedValue({ data: { user: user() }, error: null });
  mocks.update.mockReset().mockResolvedValue({ error: null });
  mocks.send.mockReset().mockResolvedValue(true);
});

describe('welcome-account', () => {
  it('records the accepted terms and sends one welcome e-mail with the terms attached', async () => {
    expect(await call()).toEqual({ sent: true });
    expect(mocks.update).toHaveBeenCalledWith('u1', { app_metadata: {
      terms_version: LEGAL_VERSION, terms_accepted_at: '2026-12-29T11:00:00Z', welcomed_at: NOW.toISOString(),
    } });
    const input = mocks.send.mock.calls[0][0] as SendEmailInput;
    expect(input).toMatchObject({ to: 'coach@example.com', template: 'account-welcome', language: 'pl', site: 'tmc' });
    expect(input.attachments?.[0].content).toContain('Regulamin');
  });

  it.each([
    ['an account from before the launch', { created_at: '2026-12-01T00:00:00Z' }],
    ['an already welcomed account', { app_metadata: { welcomed_at: '2026-12-29T11:00:00Z' } }],
    ['an unconfirmed address', { email_confirmed_at: null }],
  ])('sends nothing to %s', async (_name, over) => {
    mocks.getUserById.mockResolvedValue({ data: { user: user(over) }, error: null });
    expect(await call()).toEqual({ sent: false });
    expect(mocks.send).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it('releases the claim when the e-mail was not accepted', async () => {
    mocks.send.mockResolvedValue(false);
    expect(await call()).toEqual({ sent: false });
    expect(mocks.update).toHaveBeenLastCalledWith('u1', { app_metadata: expect.objectContaining({ welcomed_at: null }) });
  });

  it('renders in every language without marketing or unsubscribe links', async () => {
    for (const language of ['pl', 'en', 'es'] as const) {
      const send = vi.fn(async (_input: SendEmailInput) => true);
      await sendWelcomeAccountEmail('coach@example.com', language, 'rondo', send);
      const [input] = send.mock.calls[0];
      const email = renderEmail(input.template, input.language, input.site, input.vars);
      expect(email.textBody).not.toMatch(/\{\{|unsubscribe/);
      expect(email.textBody).toContain('https://tacticsmadeclear.store/');
    }
    expect(sendWelcomeAccountEmail).toBeDefined();
  });
});

describe('welcomeNewAccount (client)', () => {
  const session = (id: string, created_at: string) => ({ access_token: 't', user: { id, created_at, app_metadata: {} } });

  it('asks once for a new account and never for an old one', async () => {
    const fetchImpl = vi.fn(async () => ({ ok: true }) as Response);
    await welcomeNewAccount(session('old', '2026-11-01T00:00:00Z'), 'pl', '', fetchImpl as never);
    await welcomeNewAccount(session('new', '2026-12-29T00:00:00Z'), 'pl', '', fetchImpl as never);
    await welcomeNewAccount(session('new', '2026-12-29T00:00:00Z'), 'pl', '', fetchImpl as never);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
