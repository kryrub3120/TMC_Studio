/**
 * /a/:id (an animation) and /s/:id (a training session) — the app's page with the meta tags X and messengers read for the large
 * preview, and /a/:id/preview.jpg with the picture itself. A link that was
 * switched off answers 410 and gives no picture.
 */

import type { Handler } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';

export type ShareKind = 'a' | 's';

export interface SharePageDeps {
  title(id: string, kind: ShareKind): Promise<string | null>;
  preview(id: string, kind: ShareKind): Promise<string | null>;
  /** The HTML of the app and the headers it is served with. */
  shell(origin: string): Promise<{ html: string; headers: Record<string, string> }>;
}

/** Headers of netlify.toml do not reach a function, so the page keeps those of the app. */
const KEPT_HEADERS = ['content-security-policy', 'x-frame-options', 'referrer-policy', 'permissions-policy', 'cross-origin-opener-policy', 'x-content-type-options'];

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);

/** Only our own addresses: the page of the app is fetched from the origin. */
export function originOf(host: string | undefined, fallback: string): string {
  return host && /^([a-z0-9-]+\.)*(tmcstudio\.app|netlify\.app)$/i.test(host) ? `https://${host}` : fallback;
}

export function withMeta(html: string, meta: { title: string; url: string; image: string | null }): string {
  const tags = [
    ['property', 'og:title', meta.title],
    ['property', 'og:url', meta.url],
    ['property', 'og:type', 'website'],
    ['name', 'robots', 'noindex'],
    ['name', 'twitter:card', meta.image ? 'summary_large_image' : 'summary'],
    ...(meta.image ? [['property', 'og:image', meta.image], ['property', 'og:image:width', '1200'], ['property', 'og:image:height', '630']] : []),
  ].map(([kind, key, value]) => `<meta ${kind}="${key}" content="${escapeHtml(value)}">`).join('');
  // The app's own tags of the same names would win, being first.
  return html
    .replace(/<meta\s+(?:property|name)="(?:og:[^"]*|twitter:[^"]*|robots)"[^>]*>/gi, '')
    .replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeHtml(meta.title)}</title>`)
    .replace('</head>', () => `${tags}</head>`);
}

export function createSharePage(deps: SharePageDeps, fallbackOrigin: string): Handler {
  return async (event) => {
    const match = /\/([0-9a-f]{32})(\/preview\.jpg)?\/?$/.exec(event.path);
    const id = match?.[1];
    const kind: ShareKind = /\/s\/[0-9a-f]{32}/.test(event.path) ? 's' : 'a';
    // Nothing is cached, so a link switched off is gone at once.
    const noStore = { 'Cache-Control': 'no-store' };
    try {
      if (match?.[2]) {
        const picture = id ? await deps.preview(id, kind) : null;
        if (!picture) return { statusCode: 410, headers: noStore, body: '' };
        return { statusCode: 200, headers: { ...noStore, 'Content-Type': 'image/jpeg', 'X-Content-Type-Options': 'nosniff' }, body: picture, isBase64Encoded: true };
      }
      const origin = originOf(event.headers.host, fallbackOrigin);
      const [shell, title] = await Promise.all([deps.shell(origin), id ? deps.title(id, kind) : null]);
      const headers = { ...shell.headers, ...noStore, 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' };
      // The app says itself that a link is off.
      if (title === null) return { statusCode: 410, headers, body: shell.html };
      const url = `${origin}/${kind}/${id}`;
      return { statusCode: 200, headers, body: withMeta(shell.html, { title, url, image: `${url}/preview.jpg` }) };
    } catch (error) {
      console.error('share-page failed', error);
      return { statusCode: 502, headers: noStore, body: 'Try again in a moment.' };
    }
  };
}

function client() {
  const { SUPABASE_URL: url, SUPABASE_ANON_KEY: key } = process.env;
  if (!url || !key) throw new Error('Missing SUPABASE_URL or SUPABASE_ANON_KEY');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function rpc<T>(name: string, id: string): Promise<T | null> {
  const { data, error } = await client().rpc(name, { p_id: id });
  if (error) throw error;
  return (data as T | null) ?? null;
}

export const handler = createSharePage({
  title: async (id, kind) => (await rpc<{ title: string }>(kind === 's' ? 'get_shared_session' : 'get_shared_animation', id))?.title ?? null,
  preview: (id, kind) => rpc<string>(kind === 's' ? 'get_shared_session_preview' : 'get_shared_preview', id),
  shell: async (origin) => {
    const response = await fetch(`${origin}/spa.html`);
    if (!response.ok) throw new Error(`spa.html: ${response.status}`);
    const headers: Record<string, string> = {};
    for (const name of KEPT_HEADERS) {
      const value = response.headers.get(name);
      if (value) headers[name] = value;
    }
    return { html: await response.text(), headers };
  },
}, process.env.URL || 'https://tmcstudio.app');
