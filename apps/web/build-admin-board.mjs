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
    rollupOptions: { input: "admin-board.html" },
  },
});
