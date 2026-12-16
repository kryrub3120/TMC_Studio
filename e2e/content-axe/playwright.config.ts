import { defineConfig } from '@playwright/test';

export default defineConfig({
  workers: 3,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  outputDir: 'test-results/content-axe',
});
