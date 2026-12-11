import { defineConfig, devices } from '@playwright/test';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
if (!supabaseUrl || !anonKey || !['127.0.0.1', 'localhost'].includes(new URL(supabaseUrl).hostname)) {
  throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY from local supabase status before running site auth tests.');
}

const sites = [{ app: 'rondo', port: 4173 }, { app: 'auty', port: 4174 }, { app: 'store', port: 4175 }];

export default defineConfig({
  testMatch: '**/site-auth/magic-link.spec.ts',
  timeout: 60_000,
  use: { ...devices['Desktop Chrome'], trace: 'retain-on-failure' },
  projects: sites.map(({ app, port }) => ({ name: app, use: { baseURL: `http://127.0.0.1:${port}` } })),
  webServer: sites.map(({ app, port }) => ({
    command: `pnpm --filter @tmc/${app} dev --host 127.0.0.1 --port ${port} --strictPort`,
    port,
    cwd: process.cwd(),
    timeout: 60_000,
  })),
});
