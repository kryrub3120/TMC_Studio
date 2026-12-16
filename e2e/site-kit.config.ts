import { defineConfig, devices } from '@playwright/test';

const sites = ['rondo', 'auty'].map((name, index) => ({ name, port: 4473 + index }));

export default defineConfig({
  testMatch: '**/site-auth/kit.spec.ts',
  outputDir: 'test-results/site-kit',
  use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, trace: 'retain-on-failure' },
  projects: sites.map(({ name, port }) => ({ name, use: { baseURL: 'http://127.0.0.1:' + port } })),
  webServer: sites.map(({ name, port }) => ({
    command: `pnpm --filter @tmc/${name} dev --host 127.0.0.1 --port ${port} --strictPort`,
    port,
    cwd: process.cwd(),
  })),
});
