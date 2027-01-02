import { build } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
await build({
  configFile: false,
  plugins: [react()],
  base: "./",
  envFile: false,
  envPrefix: "ADMIN_BOARD_LOCAL_",
  publicDir: false,
  build: {
    outDir: "../admin/.board",
    emptyOutDir: true,
    // Vite 8 would drop iPhones and iPads below iOS 16.4; keep the browsers we support.
    target: ["es2020", "edge88", "firefox78", "chrome87", "safari14"],
    rolldownOptions: { input: "admin-board.html" },
  },
});
