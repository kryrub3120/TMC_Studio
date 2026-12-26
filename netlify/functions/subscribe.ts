import { randomBytes } from 'node:crypto';
import type { Handler } from '@netlify/functions';
import { getCorsHeaders, handlePreflight } from './_cors';
import { checkRateLimit } from './_rateLimit';
import { isEmailLanguage, sendTransactionalEmail } from './_postmark';
import { confirmationUrl, hash, list as defaultList, ebookTitles, isEbookList, subscribers, unsubscribeUrl } from './_subscriptions';

export const handler: Handler = async event => {
  const cors = getCorsHeaders(event.headers.origin);
  if (!cors) return { statusCode: 403, body: '' };
  const preflight = handlePreflight(event);
  if (preflight) return preflight;
  const headers = { ...cors.headers, 'Cache-Control': 'no-store' };
  const reply = (statusCode: number) => ({ statusCode, headers, body: JSON.stringify({ ok: statusCode === 202 }) });
  if (event.httpMethod !== 'POST') return reply(405);
  const ip = event.headers['x-nf-client-connection-ip'] ?? 'unknown';
  if (!checkRateLimit('subscribe:' + ip, { maxRequests: 5 }).allowed) return reply(429);
  if (!event.body || event.body.length > 2048) return reply(400);
  let input;
  try { input = JSON.parse(event.body); } catch { return reply(400); }
  if (input?.website) return reply(202);
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
  const locale = input?.locale;
  const list: unknown = input?.list === undefined ? defaultList : input.list;
  if (!isEbookList(list)) return reply(400);
  if (!isEmailLanguage(locale) || input?.consent !== true || email.length > 254 ||
    !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) return reply(400);
  if (!checkRateLimit('ebook:' + hash(email), { maxRequests: 3, windowMs: 3600000 }).allowed) return reply(202);

  try {
    const token = randomBytes(32).toString('base64url');
    const consent_at = new Date().toISOString();
    const row = { email, locale, list, consent_at, source_site: 'tacticsmadeclear.store',
      consent_version: list === defaultList ? 'ebook-50-2026-12-v2' : list + '-2026-12-v2', confirm_token_hash: hash(token), confirmed_at: null, unsubscribed_at: null };
    // A repeat request must never reset a confirmed subscription.
    const { error } = await subscribers().insert(row);
    if (error) {
      if (error.code !== '23505') throw error;
      const updated = await subscribers().update(row).eq('email', email).eq('list', list)
        .or('confirmed_at.is.null,unsubscribed_at.not.is.null').select('id');
      if (updated.error) throw updated.error;
      if (!updated.data?.length) return reply(202);
    }
    const sent = await sendTransactionalEmail({
      to: email, language: locale, site: 'store', template: 'confirm-subscription',
      vars: {
        book_title: ebookTitles[list][locale],
        confirm_url: confirmationUrl(locale, token, list),
        unsubscribe_url: unsubscribeUrl(email, locale, list, consent_at),
      },
    });
    return reply(sent ? 202 : 503);
  } catch {
    return reply(503);
  }
};
