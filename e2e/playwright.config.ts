import { defineConfig, devices } from '@playwright/test';

// Without a UTF-8 locale Chromium on Linux names a download with Polish letters "download".
if (!process.env.LANG && !process.env.LC_ALL) process.env.LANG = 'C.UTF-8';

// The CI job builds the packages in its own step, then only the preview server
// starts here. Locally `pnpm e2e` still builds first.
const previewOnly = !!process.env.E2E_SKIP_BUILD;

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  testIgnore: ['**/site-auth/**', '**/content-mobile/**', '**/site-a11y/**', '**/production-sites/**', '**/google-login/**'],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // Two workers per shard (the runner has 4 cores); tests inside one spec
  // file still run one after another (fullyParallel: false).
  workers: process.env.CI ? 2 : 1,
  reporter: [['html', { outputFolder: 'playwright-report' }], ['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    trace: process.env.CI ? 'retain-on-failure' : 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: process.env.E2E_BASE_URL ? undefined : {
    command: previewOnly
      ? 'pnpm --filter @tmc/web preview --host 127.0.0.1 --port 3000'
      : 'pnpm build && pnpm --filter @tmc/web preview --host 127.0.0.1 --port 3000',
    url: 'http://localhost:3000',
    reuseExistingServer: false,
    timeout: 120_000,
    cwd: process.cwd(),
  },
});
