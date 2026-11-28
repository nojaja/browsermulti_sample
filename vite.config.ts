import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsInlineLimit: 4096,
  },
  optimizeDeps: {
    exclude: ['@dimforge/rapier2d-compat'],
  },
});
