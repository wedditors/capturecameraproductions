import { defineConfig } from 'vite';

// Relative base so the built site works from any folder or domain.
export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
});
