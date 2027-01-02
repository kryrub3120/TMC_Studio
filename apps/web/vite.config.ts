import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

const envDir = path.resolve(import.meta.dirname, '../../');

const spaPreviewRoutes = ['/app', '/board', '/invite', '/auth/callback', '/auth/reset-password'];

const previewRouting = (): Plugin => ({
  name: 'tmc-preview-routing',
  configurePreviewServer(server) {
    server.middlewares.use((request, _response, next) => {
      const url = new URL(request.url ?? '/', 'http://localhost');
      const isSpaRoute = spaPreviewRoutes.includes(url.pathname) || url.pathname.startsWith('/board/') || url.pathname.startsWith('/a/') || url.pathname.startsWith('/s/') || url.pathname.startsWith('/import/shared/');

      if (isSpaRoute) {
        request.url = `/spa.html${url.search}`;
      }

      next();
    });
  },
});

/** Says which commit is live, so the production smoke test can wait for it (Netlify sets COMMIT_REF). */
const versionFile = (): Plugin => ({
  name: 'tmc-version-file',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ commit: process.env.COMMIT_REF ?? null }) });
  },
});

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), previewRouting(), ...(isSsrBuild ? [] : [versionFile()])],
  envDir,
  ssr: {
    // Keep one shared i18n context instance while rendering workspace packages.
    noExternal: ['@tmc/ui', '@tmc/core'],
  },
  // Load env files (.env, .env.local, ...) from the monorepo root so that a
  // single source of truth controls the environment. The root `.env.local`
  // points at the DEV Supabase project; production builds (Netlify) inject
  // VITE_* vars from the dashboard, which take precedence over any file.
  server: {
    port: 3000,
    open: true,
  },
  build: {
    outDir: 'dist',
    // Vite 8 would drop iPhones and iPads below iOS 16.4; keep the browsers we support.
    target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
    sourcemap: true,
    rolldownOptions: isSsrBuild ? undefined : {
      output: {
        codeSplitting: {
          // React and the canvas change rarely, so they are cached apart from the app.
          // PDF and GIF stay lazy through their dynamic editor imports.
          groups: [
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'vendor-konva', test: /node_modules[\\/](konva|react-konva|react-reconciler|its-fine)[\\/]/ },
            { name: 'vendor-zustand', test: /node_modules[\\/]zustand[\\/]/ },
          ],
        },
      },
    },
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'konva', 'react-konva', 'zustand'],
  },
  test: {
    environment: 'node',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
  },
}));
