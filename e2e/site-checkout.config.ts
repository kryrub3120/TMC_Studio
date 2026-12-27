import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testMatch: '**/site-auth/checkout.spec.ts',
  outputDir: 'test-results/site-checkout',
  use: { ...devices['Desktop Chrome'], trace: 'retain-on-failure' },
  webServer: ['rondo', 'auty'].map((app, index) => {
    const port = 4273 + index;
    return {
      command: `pnpm --filter @tmc/${app} dev --host 127.0.0.1 --port ${port} --strictPort`,
      port,
      cwd: process.cwd(),
      env: { VITE_SUPABASE_URL: 'https://mock.supabase.co', VITE_SUPABASE_ANON_KEY: 'mock', VITE_GA_ID: 'G-TEST123' },
    };
  }),
});
