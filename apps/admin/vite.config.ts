import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ command, mode }) => ({
  publicDir: command === "serve" || mode === "ipad-preview" ? ".board" : false,
  plugins: [react()],
  server: {
    port: 3100,
  },
  build: {
    outDir: "dist",
  },
}));
