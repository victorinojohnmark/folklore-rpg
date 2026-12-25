import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // relative paths, so a build can be hosted in any folder
  build: { chunkSizeWarningLimit: 2000 }, // Phaser is large
});
