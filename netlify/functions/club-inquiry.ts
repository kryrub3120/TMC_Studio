/** The "ask for a Club offer" form: a message to us and a short confirmation to the sender. */
import type { Handler, HandlerEvent } from '@netlify/functions';
import { getCorsHeaders, handlePreflight } from './_cors';
import { EMAIL_FROM_ADDRESS, isEmailLanguage, type EmailLanguage } from './_postmark';
import { checkRateLimit } from './_rateLimit';

export const TEAM_RANGES = ['2-10', '11-20', '21-40', '40+'];

const CONFIRMATION: Record<EmailLanguage, { subject: string; text: string }> = {
  pl: {
    subject: 'Mamy Twoje zapytanie o plan Klub',
    text: 'Dziękujemy za zapytanie o TMC Studio dla klubu lub akademii.\n\nOdpowiemy w ciągu jednego dnia roboczego. Rozmawiamy po polsku, angielsku i hiszpańsku.\n\nTMC Studio',
  },
  en: {
    subject: 'We have your question about the Club plan',
    text: 'Thank you for asking about TMC Studio for your club or academy.\n\nWe will answer within one business day. We speak Polish, English and Spanish.\n\nTMC Studio',
  },
  es: {
    subject: 'Hemos recibido tu consulta sobre el plan Club',
    text: 'Gracias por preguntar por TMC Studio para tu club o academia.\n\nResponderemos en un día laborable. Hablamos polaco, inglés y español.\n\nTMC Studio',
  },
};

const clean = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const oneLine = (value: unknown, max: number) => clean(value, max).replace(/\s+/g, ' ');

async function send(token: string, mail: Record<string, unknown>): Promise<boolean> {
  try {
    const response = await fetch('https://api.postmarkapp.com/email', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Postmark-Server-Token': token },
      body: JSON.stringify({ From: `TMC Studio <${EMAIL_FROM_ADDRESS}>`, MessageStream: 'outbound', TrackOpens: false, TrackLinks: 'None', ...mail }),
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

  const ip = String(event.headers['x-nf-client-connection-ip'] || event.headers['x-forwarded-for'] || 'unknown').split(',')[0];
  if (!checkRateLimit(`club:${ip}`, { maxRequests: 3, windowMs: 15 * 60_000 }).allowed) return reply(429, { code: 'rateLimited' });
  const token = process.env.POSTMARK_SERVER_TOKEN;
  if (!token) return reply(500, { code: 'unavailable' });

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(event.body || '{}') ?? {};
  } catch {
    return reply(400, { code: 'invalidRequest' });
  }
  // A field people do not see: whoever fills it is a script.
  if (clean(data.website, 200)) return reply(200, { ok: true });

  const name = oneLine(data.name, 100);
  const email = oneLine(data.email, 254);
  const club = oneLine(data.club, 120);
  const teams = oneLine(data.teams, 10);
  const phone = oneLine(data.phone, 40);
  const needs = clean(data.needs, 3000);
  if (!name || !club || !TEAM_RANGES.includes(teams) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return reply(400, { code: 'invalidRequest' });
  }
  const language = isEmailLanguage(data.language) ? data.language : 'en';

  const sent = await send(token, {
    To: EMAIL_FROM_ADDRESS,
    ReplyTo: email,
    Subject: `[Klub] ${club} (${teams})`,
    Tag: 'club-inquiry',
    TextBody: [`Klub lub akademia: ${club}`, `Drużyny: ${teams}`, `Osoba: ${name}`, `E-mail: ${email}`,
      phone && `Telefon: ${phone}`, `Język strony: ${language}`, needs && `\n${needs}`].filter(Boolean).join('\n'),
  });
  if (!sent) return reply(502, { code: 'deliveryFailed' });
  // Nothing the sender typed goes into the confirmation, so the form cannot carry anyone's text.
  await send(token, { To: email, ReplyTo: EMAIL_FROM_ADDRESS, Subject: CONFIRMATION[language].subject, TextBody: CONFIRMATION[language].text, Tag: 'club-inquiry-confirmation' });
  return reply(200, { ok: true });
};
