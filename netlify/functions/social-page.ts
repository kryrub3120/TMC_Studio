/**
 * tmcstudio.app/ig — the page a link in an Instagram bio leads to: the latest published
 * animations, each with its own short link. Plain HTML, no scripts.
 */
import type { Handler } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';

export interface IgPost {
  title: string;
  code: string;
  animationId: string;
}

const COPY = {
  pl: { title: 'Animacje z TMC Studio', lead: 'Kliknij animację, którą chcesz zobaczyć.', empty: 'Pierwsze animacje już wkrótce.', open: 'Zrób własną, za darmo' },
  en: { title: 'Animations from TMC Studio', lead: 'Tap the animation you want to watch.', empty: 'The first animations are coming soon.', open: 'Make your own, free' },
  es: { title: 'Animaciones de TMC Studio', lead: 'Toca la animación que quieras ver.', empty: 'Las primeras animaciones llegan pronto.', open: 'Crea la tuya, gratis' },
};
type Language = keyof typeof COPY;

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);

export function languageOf(header: string | undefined): Language {
  const first = /^\s*([a-z]{2})/i.exec(header ?? '')?.[1]?.toLowerCase();
  return first === 'pl' || first === 'es' ? first : 'en';
}

export function renderIg(posts: IgPost[], language: Language): string {
  const copy = COPY[language];
  const cards = posts.map((post) =>
    `<li><a href="/r/${escapeHtml(post.code)}"><img src="/a/${escapeHtml(post.animationId)}/preview.jpg" alt="" width="1200" height="630" loading="lazy"><span>${escapeHtml(post.title)}</span></a></li>`).join('');
  return `<!doctype html><html lang="${language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${copy.title}</title><link rel="icon" href="/favicon.svg"><style>
body{margin:0;background:#0b1220;color:#f4f7fb;font:16px/1.5 system-ui,sans-serif}
main{max-width:520px;margin:0 auto;padding:28px 16px 48px}
h1{font-size:24px;margin:0 0 4px}
p{color:#a9b6cc;margin:0 0 20px}
ul{list-style:none;margin:0 0 24px;padding:0;display:grid;gap:14px}
li a{display:block;background:#151f33;border-radius:14px;overflow:hidden;color:inherit;text-decoration:none}
img{display:block;width:100%;height:auto}
span{display:block;padding:12px 14px;font-weight:600}
.go{display:block;text-align:center;padding:14px;border-radius:12px;background:#2ee6a6;color:#06251a;font-weight:700;text-decoration:none}
a:focus-visible{outline:3px solid #2ee6a6;outline-offset:2px}
</style></head><body><main><h1>${copy.title}</h1><p>${posts.length ? copy.lead : copy.empty}</p>${posts.length ? `<ul>${cards}</ul>` : ''}<a class="go" href="/board">${copy.open}</a></main></body></html>`;
}

export function createSocialPage(list: () => Promise<IgPost[]>): Handler {
  return async (event) => {
    let posts: IgPost[] = [];
    try {
      posts = await list();
    } catch (error) {
      // The page still leads to the Studio.
      console.error('social-page failed', error instanceof Error ? error.message : 'database');
    }
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        Vary: 'Accept-Language',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      },
      body: renderIg(posts, languageOf(event.headers['accept-language'])),
    };
  };
}

export const handler = createSocialPage(async () => {
  const { SUPABASE_URL: url, SUPABASE_ANON_KEY: key } = process.env;
  if (!url || !key) throw new Error('Missing Supabase configuration');
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.rpc('social_ig_list');
  if (error) throw new Error(`social_ig_list: ${error.code}`);
  return (data as IgPost[] | null) ?? [];
});
