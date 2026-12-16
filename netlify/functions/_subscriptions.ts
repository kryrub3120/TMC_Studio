import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Handler } from '@netlify/functions';
import { isEmailLanguage, type EmailLanguage } from './_postmark';

export const list = 'ebook_rondo_50';
export const functions = 'https://tmcstudio.app/.netlify/functions/';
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

export function unsubscribeUrl(email: string, language: EmailLanguage, scope: 'all' | typeof list, issued = new Date().toISOString()) {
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
    email: string; scope: 'all' | typeof list; issued: string;
  };
}

const messages = {
  pl: ['Zapis potwierdzony. Napiszemy w dniu premiery.', 'Wypisano z listy.', 'Link jest nieprawidłowy lub wygasł.', 'Spróbuj ponownie później.'],
  en: ['Subscription confirmed. We’ll email you on launch day.', 'You have been unsubscribed.', 'This link is invalid or expired.', 'Please try again later.'],
  es: ['Suscripción confirmada. Te escribiremos el día del lanzamiento.', 'Te has dado de baja.', 'El enlace no es válido o ha caducado.', 'Inténtalo más tarde.'],
};

export function subscriptionLink(action: 'confirm' | 'unsubscribe'): Handler {
  return async event => {
    const { token, lang } = event.queryStringParameters ?? {};
    const copy = messages[isEmailLanguage(lang) ? lang : 'en'];
    const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex',
      'Content-Type': 'text/plain; charset=utf-8' };
    const invalid = { statusCode: 400, headers, body: copy[2] };
    if (event.httpMethod !== 'GET') return { ...invalid, statusCode: 405 };
    if (!token || !/^[\w-]{43,1024}$/.test(token)) return invalid;
    const now = new Date().toISOString();
    try {
      if (action === 'confirm') {
        const { data, error } = await subscribers().update({ confirmed_at: now, confirm_token_hash: null })
          .eq('list', list).eq('confirm_token_hash', hash(token)).is('confirmed_at', null).is('unsubscribed_at', null)
          .gte('consent_at', new Date(Date.now() - 48 * 3600000).toISOString()).select('id');
        if (error) throw error;
        if (!data?.length) return invalid;
        return { statusCode: 200, headers, body: copy[0] };
      }
      let payload;
      try { payload = readToken(token); } catch { return invalid; }
      const query = subscribers().update({ unsubscribed_at: now, confirm_token_hash: null })
        .eq('email', payload.email).lte('consent_at', payload.issued).is('unsubscribed_at', null);
      const { error } = await (payload.scope === 'all' ? query : query.eq('list', list));
      if (error) throw error;
      return { statusCode: 200, headers, body: copy[1] };
    } catch {
      return { statusCode: 503, headers, body: copy[3] };
    }
  };
}
