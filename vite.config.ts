import path from 'node:path';
import { defineConfig } from 'vite';
import { computeSpriteAssetVersion } from './scripts/lib/sprite_asset_version.mjs';

export default defineConfig({
  base: './',
  define: {
    __SPRITE_ASSET_VERSION__: JSON.stringify(computeSpriteAssetVersion(path.resolve(__dirname, 'public/assets'))),
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsInlineLimit: 4096,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        editor: path.resolve(__dirname, 'editor.html'),
      },
    },
  },
  optimizeDeps: {
    exclude: ['@dimforge/rapier2d-compat'],
  },
});
