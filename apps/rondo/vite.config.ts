import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  ssr: {
    // Bundle the shared kit into the SSR build so prerender has no runtime workspace imports.
    noExternal: ['@tmc/site-kit', '@tmc/ui', '@tmc/board-svg', '@tmc/core'],
  },
  build: {
    outDir: 'dist',
    // Vite 8 would drop iPhones and iPads below iOS 16.4; keep the browsers we support.
    target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
  },
});
