import { existsSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  define: {
    __HAS_PORTRAIT__: JSON.stringify(existsSync(new URL('./public/img/krystian.jpg', import.meta.url))),
  },
  ssr: {
    // Bundle the shared kit into the SSR build so prerender has no runtime workspace imports.
    noExternal: ['@tmc/site-kit', '@tmc/ui'],
  },
  build: {
    outDir: 'dist',
  },
});
