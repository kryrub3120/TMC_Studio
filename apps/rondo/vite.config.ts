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
  },
});
