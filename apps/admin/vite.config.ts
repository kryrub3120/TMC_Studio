import { execFileSync } from "node:child_process";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ command, mode }) => {
  const cloud =
    loadEnv(mode, process.cwd(), "VITE_ADMIN_CLOUD").VITE_ADMIN_CLOUD ===
    "true";
  const board = command === "serve" || mode === "ipad-preview" || cloud;
  if (board && command === "build") {
    execFileSync(process.execPath, ["../web/build-admin-board.mjs"], {
      stdio: "inherit",
    });
  }
  return {
    publicDir: board ? ".board" : false,
    plugins: [react()],
    server: { port: 3100 },
    // Vite 8 would drop iPhones and iPads below iOS 16.4; keep the browsers we support.
    build: { outDir: "dist", target: ["es2020", "edge88", "firefox78", "chrome87", "safari14"] },
  };
});
