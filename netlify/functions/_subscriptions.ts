import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Handler } from '@netlify/functions';
import { getCorsHeaders, handlePreflight } from './_cors';
import { isEmailLanguage, type EmailLanguage } from './_postmark';

export const list = 'ebook_rondo_50';
export const ebookTitles = {
  ebook_rondo_50: { pl: '50 rond na cały sezon', en: '50 Rondos for the Whole Season', es: '50 rondos para toda la temporada' },
  ebook_throwin: { pl: 'Auty w ataku', en: 'Attacking throw-ins', es: 'Saques de banda en ataque' },
  ebook_defence: { pl: 'Obrona w 10 fazach', en: 'Defending in 10 phases', es: 'Defensa en 10 fases' },
} as const;
type EbookList = keyof typeof ebookTitles;
export function isEbookList(value: unknown): value is EbookList {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(ebookTitles, value);
}
export const functions = 'https://tmcstudio.app/.netlify/functions/';
export function confirmationUrl(language: EmailLanguage, token: string, selected: EbookList = list) {
  return `https://tacticsmadeclear.store/${language}/ebook/confirm?token=${token}${selected === list ? '' : '&list=' + selected}`;
}

export const hash = (token: string) => createHash('sha256').update(token).digest('hex');

function serviceKey() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('Missing subscription configuration');
  return key;
}

export function subscribers(): ReturnType<SupabaseClient['from']> {
  return createClient(process.env.SUPABASE_URL!, serviceKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  }).from('subscribers');
}

// The welcome message has an email but no subscriber ID. Seal the address,
// scope and issue time together so a link cannot cancel a later opt-in.
function unsubscribeKey() {
  return createHmac('sha256', serviceKey()).update('tmc:unsubscribe:v1').digest();
}

export function unsubscribeUrl(email: string, language: EmailLanguage, scope: 'all' | EbookList, issued = new Date().toISOString()) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', unsubscribeKey(), iv);
  const payload = JSON.stringify({ email: email.trim().toLowerCase(), scope, issued });
  const encrypted = Buffer.concat([cipher.update(payload, 'utf8'), cipher.final()]);
  const token = Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url');
  return functions + 'unsubscribe?token=' + token + '&lang=' + language;
}

function readToken(token: string) {
  const bytes = Buffer.from(token, 'base64url');
  const decipher = createDecipheriv('aes-256-gcm', unsubscribeKey(), bytes.subarray(0, 12));
  decipher.setAuthTag(bytes.subarray(12, 28));
  return JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString()) as {
    email: string; scope: 'all' | EbookList; issued: string;
  };
}

const messages = {
  pl: ['Zapis potwierdzony. Napiszemy w dniu premiery.', 'Wypisano z listy.', 'Link jest nieprawidłowy lub wygasł.', 'Spróbuj ponownie później.'],
  en: ['Subscription confirmed. We’ll email you on launch day.', 'You have been unsubscribed.', 'This link is invalid or expired.', 'Please try again later.'],
  es: ['Suscripción confirmada. Te escribiremos el día del lanzamiento.', 'Te has dado de baja.', 'El enlace no es válido o ha caducado.', 'Inténtalo más tarde.'],
};

export function subscriptionLink(action: 'confirm' | 'unsubscribe'): Handler {
  return async event => {
    const confirming = action === 'confirm';
    const posting = confirming && event.httpMethod === 'POST';
    const cors = posting ? getCorsHeaders(event.headers?.origin) : undefined;
    if (cors === null) return { statusCode: 403, body: '' };
    if (confirming && event.httpMethod === 'OPTIONS') return handlePreflight(event)!;

    const { token, lang, list: selected = list } = posting
      ? Object.fromEntries(new URLSearchParams(event.body && event.body.length <= 2048 ? event.body : ''))
      : event.queryStringParameters ?? {};
    const language = isEmailLanguage(lang) ? lang : 'en';
    const copy = messages[language];
    const headers = { ...cors?.headers, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex',
      'Content-Type': 'text/plain; charset=utf-8' };
    const invalid = { statusCode: 400, headers, body: copy[2] };
    if (!posting && event.httpMethod !== 'GET') return { ...invalid, statusCode: 405 };
    if (!isEbookList(selected) || !token || !/^[\w-]{43,1024}$/.test(token)) return invalid;
    // Previously sent emails linked directly to this function.
    if (confirming && !posting) {
      return { statusCode: 302, headers: { ...headers, Location: confirmationUrl(language, token, selected) }, body: '' };
    }
    const now = new Date().toISOString();
    try {
      if (action === 'confirm') {
        const { data, error } = await subscribers().update({ confirmed_at: now, confirm_token_hash: null })
          .eq('list', selected).eq('confirm_token_hash', hash(token)).is('confirmed_at', null).is('unsubscribed_at', null)
          .gte('consent_at', new Date(Date.now() - 48 * 3600000).toISOString()).select('id');
        if (error) throw error;
        if (!data?.length) return invalid;
        return { statusCode: 200, headers, body: copy[0] };
      }
      let payload;
      try { payload = readToken(token); } catch { return invalid; }
      const query = subscribers().update({ unsubscribed_at: now, confirm_token_hash: null })
        .eq('email', payload.email).lte('consent_at', payload.issued).is('unsubscribed_at', null);
      const { error } = await (payload.scope === 'all' ? query : query.eq('list', payload.scope));
      if (error) throw error;
      return { statusCode: 200, headers, body: copy[1] };
    } catch {
      return { statusCode: 503, headers, body: copy[3] };
    }
  };
}
