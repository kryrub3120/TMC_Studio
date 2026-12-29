import { defineConfig, devices } from '@playwright/test';

// The regular E2E build has no Supabase, so Google sign-in is off there. This one is
// built against an address that the test answers itself.
export default defineConfig({
  testDir: './google-login',
  timeout: 60_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:3010',
    // Playwright switches off the memory of left pages that every coach's browser has. A sign-in
    // that stepped back in history passed here and failed in real Chrome (28 December 2026).
    // The full browser (`channel`) is needed: the light headless one has no such memory.
    channel: 'chromium',
    launchOptions: { ignoreDefaultArgs: ['--disable-back-forward-cache'] },
  },
  projects: [
    { name: 'computer', use: { ...devices['Desktop Chrome'] } },
    { name: 'ipad', use: { ...devices['Desktop Chrome'], viewport: { width: 1180, height: 820 }, hasTouch: true } },
  ],
  webServer: {
    command: 'pnpm --filter @tmc/web exec vite build --outDir node_modules/.google-login && pnpm --filter @tmc/web exec vite preview --outDir node_modules/.google-login --host 127.0.0.1 --port 3010 --strictPort',
    url: 'http://localhost:3010',
    reuseExistingServer: false,
    timeout: 120_000,
    env: { VITE_SUPABASE_URL: 'https://mock.supabase.co', VITE_SUPABASE_ANON_KEY: 'mock', VITE_AUTH_GOOGLE_SURFACE: 'redirect' },
  },
});
