import { defineConfig } from '@playwright/test';

export default defineConfig({
  projects: ['rondo', 'auty', 'defenso', 'store'].map(name => ({ name })),
  workers: 3,
  timeout: 60_000,
  use: { screenshot: 'only-on-failure', baseURL: 'http://site.test' },
});
