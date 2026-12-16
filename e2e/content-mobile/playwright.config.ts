import { defineConfig } from '@playwright/test';

export default defineConfig({
  projects: ['rondo', 'auty', 'store'].map(name => ({ name })),
  use: { viewport: { width: 360, height: 800 }, screenshot: 'only-on-failure' },
  workers: 3,
  timeout: 180_000,
});
