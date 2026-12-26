/**
 * TMC Admin: sends the newsletter. Owner or the Newsletter role (checked by the database with the
 * caller's token). "test" goes only to the caller's own address. Real sending stays off until
 * POSTMARK_BROADCAST_STREAM names a Postmark broadcast stream; Postmark then adds the unsubscribe
 * header and replaces the {{{ pm:unsubscribe }}} link.
 *
 * One call sends one batch and answers how many are left; the panel calls again until none are.
 */
import type { Handler, HandlerEvent } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';
import { getCorsHeaders, handlePreflight } from './_cors';
import { checkRateLimit } from './_rateLimit';
import { EMAIL_FROM_ADDRESS } from './_postmark';

const BATCH = 200;
/** Postmark: the recipient is inactive (unsubscribed or bounced). */
const INACTIVE = 406;

const FOOTER = {
  pl: ['Tactics Made Clear, SPORTPREDICTOR sp. z o.o., ul. Marii Curie-Skłodowskiej 12, 50-381 Wrocław. Dostajesz tę wiadomość, bo zapisany jest na nią Twój adres.', 'Wypisz się'],
  en: ['Tactics Made Clear, SPORTPREDICTOR sp. z o.o., ul. Marii Curie-Skłodowskiej 12, 50-381 Wrocław, Poland. You receive this because your address is subscribed.', 'Unsubscribe'],
  es: ['Tactics Made Clear, SPORTPREDICTOR sp. z o.o., ul. Marii Curie-Skłodowskiej 12, 50-381 Wrocław, Polonia. Recibes este correo porque tu dirección está suscrita.', 'Darse de baja'],
};
type Locale = keyof typeof FOOTER;

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function message(to: string, subject: string, body: string, locale: Locale, stream: string, unsubscribe: boolean) {
  const [why, link] = FOOTER[locale];
  return {
    From: `Tactics Made Clear <${EMAIL_FROM_ADDRESS}>`,
    To: to,
    ReplyTo: EMAIL_FROM_ADDRESS,
    Subject: subject,
    TextBody: `${body}\n\n${why}${unsubscribe ? `\n${link}: {{{ pm:unsubscribe }}}` : ''}`,
    HtmlBody: `<div style="font-family:sans-serif;white-space:pre-wrap">${escape(body)}</div>`
      + `<p style="font-family:sans-serif;font-size:13px;color:#516079">${escape(why)}`
      + `${unsubscribe ? ` <a href="{{{ pm:unsubscribe }}}">${escape(link)}</a>` : ''}</p>`,
    MessageStream: stream,
    TrackOpens: false,
    TrackLinks: 'None',
    Tag: 'newsletter',
  };
}

async function postmark(path: string, payload: unknown): Promise<unknown> {
  const response = await fetch(`https://api.postmarkapp.com/${path}`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Postmark-Server-Token': process.env.POSTMARK_SERVER_TOKEN! },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error(`Postmark ${response.status}`);
  return response.json();
}

export const handler: Handler = async (event: HandlerEvent) => {
  const cors = getCorsHeaders(event.headers.origin);
  if (!cors) return { statusCode: 403, body: JSON.stringify({ code: 'origin' }) };
  const preflight = handlePreflight(event);
  if (preflight) return preflight;
  const reply = (statusCode: number, body: object) => ({ statusCode, ...cors, body: JSON.stringify(body) });
  if (event.httpMethod !== 'POST') return reply(405, { code: 'method' });
  const ip = event.headers['x-nf-client-connection-ip'] ?? 'unknown';
  if (!checkRateLimit(`admin-newsletter:${ip}`, { maxRequests: 60, windowMs: 60_000 }).allowed) {
    return reply(429, { code: 'rate-limited' });
  }
  const { SUPABASE_URL: url, SUPABASE_ANON_KEY: anonKey, SUPABASE_SERVICE_ROLE_KEY: serviceKey } = process.env;
  if (!url || !anonKey || !serviceKey || !process.env.POSTMARK_SERVER_TOKEN) return reply(503, { code: 'not-configured' });
  const authorization = event.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) return reply(401, { code: 'session-expired' });

  let input: Record<string, unknown>;
  try {
    input = JSON.parse(event.body ?? '') ?? {};
  } catch {
    return reply(400, { code: 'invalid-input' });
  }
  const auth = { persistSession: false, autoRefreshToken: false };
  const user = createClient(url, anonKey, { auth, global: { headers: { Authorization: authorization } } });
  const allowed = await user.rpc('admin_newsletter_allowed');
  if (allowed.error) return reply(allowed.error.code === '42501' ? 403 : 500, { code: allowed.error.code === '42501' ? 'no-access' : 'unavailable' });

  const stream = process.env.POSTMARK_BROADCAST_STREAM;
  const action = input.action;
  if (action === 'status') return reply(200, { sendingOn: Boolean(stream) });

  const subject = typeof input.subject === 'string' ? input.subject.trim() : '';
  const body = typeof input.body === 'string' ? input.body : '';
  const locale = input.locale === 'en' || input.locale === 'es' ? input.locale : 'pl';
  try {
    if (action === 'test') {
      if (!subject || !body.trim() || subject.length > 150 || body.length > 20_000) return reply(400, { code: 'invalid-input' });
      const me = await user.auth.getUser(authorization.slice(7));
      const to = me.data.user?.email;
      if (!to) return reply(401, { code: 'session-expired' });
      await postmark('email', message(to, subject, body, locale, 'outbound', false));
      return reply(200, { to });
    }
    if (action !== 'send') return reply(400, { code: 'invalid-input' });
    if (!stream) return reply(503, { code: 'sending-off' });

    let id = typeof input.id === 'string' ? input.id : '';
    if (!id) {
      const created = await user.rpc('admin_newsletter_create', { p_subject: subject, p_body: body, p_list: input.list, p_locale: locale });
      if (created.error) {
        const code = { '22023': 'invalid-input', '23505': 'already-sent', P0002: 'nobody' }[created.error.code] ?? 'unavailable';
        return reply(code === 'unavailable' ? 500 : 409, { code });
      }
      id = created.data as string;
    }
    const service = createClient(url, serviceKey, { auth });
    // The stored message, not what this request says, is what goes out.
    const stored = await service.from('newsletters').select('subject,body,locale').eq('id', id).single();
    if (stored.error) return reply(404, { code: 'invalid-input' });
    const claimed = await service.rpc('newsletter_claim', { p_id: id, p_limit: BATCH });
    if (claimed.error) throw new Error(`newsletter_claim: ${claimed.error.code}`);
    const emails = claimed.data as string[];
    const sent: string[] = [];
    const failed: string[] = [];
    const unsubscribed: string[] = [];
    if (emails.length) {
      try {
        const results = (await postmark('email/batch', emails.map((to) =>
          message(to, stored.data.subject, stored.data.body, stored.data.locale as Locale, stream, true)))) as { ErrorCode: number }[];
        emails.forEach((to, i) => (results[i]?.ErrorCode === 0 ? sent : results[i]?.ErrorCode === INACTIVE ? unsubscribed : failed).push(to));
      } catch {
        // Unknown whether Postmark took them: marked failed and never retried, so nobody gets two.
        failed.push(...emails);
      }
    }
    const left = await service.rpc('newsletter_result', { p_id: id, p_sent: sent, p_failed: failed, p_unsubscribed: unsubscribed });
    if (left.error) throw new Error(`newsletter_result: ${left.error.code}`);
    return reply(200, { id, sent: sent.length, failed: failed.length, left: left.data as number });
  } catch (error) {
    console.error('admin-newsletter failed:', error instanceof Error ? error.message : 'unknown');
    return reply(500, { code: 'unavailable' });
  }
};
