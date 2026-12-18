// Local, isolated renders. No writes to the app dist folders or Supabase.
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdir, copyFile, stat } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { identity } from './brands/identity.mjs';
import { skin as gestSkin } from './brands/gest-skin.mjs';
import { skin } from './brands/skin.mjs';
import { records, rows, thumbnail } from './data.mjs';

const origin = port => 'http://127.0.0.1:' + port;
const backend = origin(4650);
Object.assign(process.env, {
  VITE_SUPABASE_URL: backend, VITE_SUPABASE_ANON_KEY: 'design-demo', VITE_SENTRY_DSN: '',
});
const types = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.json':'application/json',
  '.svg':'image/svg+xml', '.png':'image/png', '.woff2':'font/woff2', '.webp':'image/webp' };

function serve(port, handle) {
  createServer(async (req,res) => {
    res.setHeader('X-Robots-Tag','noindex');
    try {
      await handle(new URL(req.url, origin(port)), res, req);
    } catch (error) {
      if (error.code !== 'ENOENT') console.error(error);
      res.writeHead(404).end();
    }
  }).listen(port,'127.0.0.1',() => console.log(origin(port)));
}

serve(4650, async (url,res,req) => {
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Headers','*');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  if (req.method !== 'GET') return res.writeHead(405).end();
  if (url.pathname === '/') {
    const hub = await readFile(new URL('./index.html', import.meta.url));
    return res.writeHead(200,{'Content-Type':types['.html']}).end(hub);
  }
  if (url.pathname === '/projekt.html') {
    return res.writeHead(200,{'Content-Type':types['.html']}).end(await readFile('test-results/design/identity/projekt.html'));
  }
  if (['/identyfikacja.html','/gest.html'].includes(url.pathname)) {
    const gallery = await readFile(url.pathname === '/gest.html' ? 'test-results/design/gest/identyfikacja.html' : 'test-results/design/brands/identyfikacja.html');
    return res.writeHead(200,{'Content-Type':types['.html']}).end(gallery);
  }
  const row = rows.find(item => url.pathname.endsWith('/' + item.thumb_path));
  if (row) return res.writeHead(200,{'Content-Type':types['.svg']}).end(thumbnail(row));
  if (!url.pathname.startsWith('/rest/v1/')) return res.writeHead(404).end();
  const data = records(url);
  res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(
    req.headers.accept?.includes('vnd.pgrst.object') ? data[0] ?? null : data));
});

for (const [index,app] of ['web','rondo','auty'].entries()) {
  const cwd = join(process.cwd(),'apps',app);
  const output = join(cwd,'test-results','design');
  const dist = join(output,'dist');
  if (!process.argv.includes('--serve')) {
    const build = (dir,...args) => execFileSync('pnpm',['exec','vite','build','--outDir',join(output,dir),'--emptyOutDir',...args],{cwd,stdio:'inherit'});
    build('dist');
    if (app !== 'web') {
      build('dist-ssr','--ssr','src/entry-server.tsx');
      await mkdir(join(output,'scripts'),{recursive:true});
      await copyFile(join(cwd,'scripts/prerender.mjs'),join(output,'scripts/prerender.mjs'));
      const original = globalThis.fetch;
      try {
        globalThis.fetch = async request => Response.json(records(new URL(request)));
        await import(pathToFileURL(join(output,'scripts/prerender.mjs')).href);
      } finally { globalThis.fetch = original; }
    }
  }
  serve(4651+index,async (url,res) => {
    if (['/design-latin.woff2','/design-latin-ext.woff2'].includes(url.pathname)) {
      const subset = url.pathname.includes('-ext') ? 'latin-ext' : 'latin';
      const file = 'packages/site-kit/node_modules/@fontsource-variable/inter/files/inter-'+subset+'-wght-normal.woff2';
      return res.writeHead(200,{'Content-Type':types['.woff2']}).end(await readFile(file));
    }
    if (url.pathname === '/design-brand.css') {
      const family = url.searchParams.get('family');
      const css = family === '6' ? identity(index) : /^[345]$/.test(family) ? gestSkin(Number(family)-3,index)
        : /^[012]$/.test(family) ? skin(Number(family),index) : '';
      return res.writeHead(200,{'Content-Type':types['.css']}).end(css);
    }
    const base = join(dist,url.pathname);
    let file = base;
    if (!extname(base)) {
      file = await stat(base+'.html').catch(()=>null) ? base+'.html' : join(base,'index.html');
      if (app === 'web') file = join(dist,'index.html');
    }
    const type = types[extname(file)];
    if (!type) return res.writeHead(404).end();
    let data = await readFile(file);
    if (type === 'text/html') {
      // Same isolated, local-only Free account as the import E2E scenario.
      if (app === 'web' && url.pathname === '/demo-account') {
        data = data.toString().replace('<head>', `<head><script>
          const user = 'design-demo';
          localStorage.setItem('tmc-studio-dev-cloud-user', user);
          localStorage.setItem('tmc-auth',JSON.stringify({ state: {
            isInitialized:true, isMockUser:true, isAuthenticated:true, isPro:false, isTeam:false,
            user:{id:user,email:'designer@tmcstudio.test',full_name:'Demo',subscription_tier:'free'}
          },version:0 }));
          location.replace('/pl/');
        </script>`);
      }
      data = data.toString().replace('</body>', `<script>
        const theme = document.createElement('link');
        theme.rel = 'stylesheet';
        document.head.append(theme);
        function chooseBrand(family) {
          if (!['0','1','2','3','4','5','6','base'].includes(family)) return;
          theme.href = '/design-brand.css?family=' + family;
        }
        chooseBrand(new URLSearchParams(location.search).get('brand'));
        window.addEventListener('message', event => {
          if (event.origin === 'http://127.0.0.1:4650' && event.source === parent) chooseBrand(event.data?.brand);
        });
        document.addEventListener('click', event => {
          const link = event.target.closest('a');
          if (!link) return;
          const url = new URL(link.href);
          const port = {'tmcstudio.app':4651,'rondopedia.com':4652,'throwinpedia.com':4653}[url.hostname];
          if (port) link.href = 'http://127.0.0.1:' + port + url.pathname + url.search + url.hash;
        },true);
      </script></body>`);
    }
    res.writeHead(200,{'Content-Type':type}).end(data);
  });
}
