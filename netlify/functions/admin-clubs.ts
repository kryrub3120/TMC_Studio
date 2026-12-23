/**
 * TMC Admin: creates a club or invites a person to one, and sends the Studio invitation e-mail.
 * The database function runs with the caller's own token and decides who may do it, so this
 * function needs no service role. The link is also returned in case the message does not arrive.
 */
import type { Handler, HandlerEvent } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';
import { getCorsHeaders, handlePreflight } from './_cors';
import { buildOrganizationInvitationEmail, normalizeInvitationLocale } from './_organizationInvitation';
import { EMAIL_FROM_ADDRESS } from './_postmark';
import { checkRateLimit } from './_rateLimit';

const REFUSALS: Record<string, string> = {
  '22023': 'invalid-input',
  TM001: 'club-without-access',
  TM002: 'already-member',
  TM003: 'already-pending',
  TM004: 'no-seat',
};

async function send(to: string, mail: { subject: string; htmlBody: string; textBody: string }): Promise<boolean> {
  const token = process.env.POSTMARK_SERVER_TOKEN;
  if (!token) return false;
  try {
    const response = await fetch('https://api.postmarkapp.com/email', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Postmark-Server-Token': token },
      body: JSON.stringify({
        From: `TMC Studio <${EMAIL_FROM_ADDRESS}>`, To: to, Subject: mail.subject,
        HtmlBody: mail.htmlBody, TextBody: mail.textBody,
        MessageStream: 'outbound', Tag: 'organization-invitation', TrackOpens: false, TrackLinks: 'None',
      }),
      signal: AbortSignal.timeout(8_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export const handler: Handler = async (event: HandlerEvent) => {
  const cors = getCorsHeaders(event.headers.origin);
  if (!cors) return { statusCode: 403, body: JSON.stringify({ code: 'origin' }) };
  const preflight = handlePreflight(event);
  if (preflight) return preflight;
  const reply = (statusCode: number, body: object) => ({ statusCode, ...cors, body: JSON.stringify(body) });
  if (event.httpMethod !== 'POST') return reply(405, { code: 'method' });

  const ip = event.headers['x-nf-client-connection-ip'] ?? 'unknown';
  if (!checkRateLimit(`admin-clubs:${ip}`, { maxRequests: 30, windowMs: 60_000 }).allowed) {
    return reply(429, { code: 'rate-limited' });
  }
  const { SUPABASE_URL: url, SUPABASE_ANON_KEY: anonKey } = process.env;
  if (!url || !anonKey) {
    console.error('admin-clubs: missing Supabase configuration');
    return reply(500, { code: 'unavailable' });
  }
  const authorization = event.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) return reply(401, { code: 'session-expired' });

  let input: Record<string, unknown>;
  try {
    input = JSON.parse(event.body ?? '') ?? {};
  } catch {
    return reply(400, { code: 'invalid-input' });
  }
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  if (!email || (input.action !== 'create' && input.action !== 'invite')) return reply(400, { code: 'invalid-input' });

  const user = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authorization } },
  });
  const { data, error } = input.action === 'create'
    ? await user.rpc('admin_create_club', {
        p_name: input.name, p_email: email, p_seats: input.seats, p_days: input.days ?? null, p_reason: input.reason ?? null,
      })
    : await user.rpc('admin_club_invite', { p_organization_id: input.clubId, p_email: email });
  if (error) {
    if (error.code === '42501') return reply(403, { code: 'no-access' });
    if (error.code?.startsWith('PGRST3')) return reply(401, { code: 'session-expired' });
    const refusal = REFUSALS[error.code];
    if (refusal) return reply(400, { code: refusal });
    console.error(`admin-clubs: ${input.action}: ${error.code}`);
    return reply(500, { code: 'unavailable' });
  }

  const { token, club } = data as { token: string | null; club: string };
  // No token: the club was created for an owner who already has an account.
  if (!token) return reply(200, { link: null, sent: false });
  const locale = normalizeInvitationLocale(input.lang);
  const link = `https://tmcstudio.app/invite?token=${encodeURIComponent(token)}&lang=${locale}`;
  const mail = buildOrganizationInvitationEmail({ locale, organizationName: club, inviterName: 'TMC Studio', inviteUrl: link });
  return reply(200, { link, sent: await send(email, mail) });
};
