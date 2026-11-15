import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so Forge can serve the build from any path. Everything is bundled locally (no CDN).
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { outDir: 'build' },
});
