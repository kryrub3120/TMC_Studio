/**
 * tmcstudio.app/r/<code> — the short link of a social post. Counts the visit (a daily total,
 * nothing about the visitor) and sends the person to the page the post names.
 */
import type { Handler } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';
import { CONTENT_SITE_ORIGINS } from './_contentSites';
import { checkRateLimit } from './_rateLimit';

/** Link previews and crawlers open a link without anybody clicking it. */
const ROBOT = /bot|crawl|spider|preview|facebookexternalhit|whatsapp|telegram|slack|discord|curl|wget/i;

/** The database checks the address too; this is the second lock on the same door. */
export function destination(target: string | null, code: string): string {
  if (!target) return '/';
  if (target.startsWith('/')) {
    // "z" lets the Studio remember the link for a new account, when that is switched on.
    return /^\/(?![/\\])[A-Za-z0-9._~/-]*$/.test(target) ? `${target}?z=${code}` : '/';
  }
  return CONTENT_SITE_ORIGINS.some((origin) => target === origin || target.startsWith(`${origin}/`)) ? target : '/';
}

export function createSocialRedirect(hit: (code: string, count: boolean) => Promise<string | null>): Handler {
  return async (event) => {
    const code = /\/([a-z0-9][a-z0-9-]{1,39})\/?$/.exec(event.path.toLowerCase())?.[1];
    const go = (location: string) => ({ statusCode: 302, headers: { Location: location, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }, body: '' });
    if (!code) return go('/');
    const ip = event.headers['x-nf-client-connection-ip'] ?? 'unknown';
    // One address refreshing over and over is not more visits.
    const count = event.httpMethod === 'GET'
      && !ROBOT.test(event.headers['user-agent'] ?? 'bot')
      && checkRateLimit(`social:${ip}:${code}`, { maxRequests: 3, windowMs: 60_000 }).allowed;
    try {
      return go(destination(await hit(code, count), code));
    } catch (error) {
      console.error('social-redirect failed', error instanceof Error ? error.message : 'database');
      return go('/');
    }
  };
}

export const handler = createSocialRedirect(async (code, count) => {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
  if (!url || !key) throw new Error('Missing Supabase configuration');
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.rpc('social_hit', { p_code: code, p_count: count });
  if (error) throw new Error(`social_hit: ${error.code}`);
  return (data as string | null) ?? null;
});
