import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testMatch: "**/site-auth/journeys.spec.ts",
  outputDir: "test-results/sites",
  fullyParallel: true,
  timeout: 60000,
  workers: 2,
  use: {
    actionTimeout: 8000,
    ...devices["Desktop Chrome"],
    trace: "retain-on-failure",
  },
  webServer: ["rondo", "auty", "store"].map((app, index) => {
    const port = 4373 + index;
    return {
      command: `pnpm --filter @tmc/${app} ${app === "store" ? "build && pnpm --filter @tmc/store preview" : "dev"} --host 127.0.0.1 --port ${port} --strictPort`,
      port,
      cwd: process.cwd(),
      env: {
        VITE_SUPABASE_URL: "https://mock.supabase.co",
        VITE_SUPABASE_ANON_KEY: "mock",
      },
    };
  }),
});
