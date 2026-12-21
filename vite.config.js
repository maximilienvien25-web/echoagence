import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 700, // three.js (chargé après le premier affichage)
    rollupOptions: {
      // trois pages : l'accueil, l'expérience (/experience/) et la page restaurant (/restaurant/)
      input: {
        accueil: resolve(import.meta.dirname, 'index.html'),
        experience: resolve(import.meta.dirname, 'experience/index.html'),
        restaurant: resolve(import.meta.dirname, 'restaurant/index.html'),
      },
    },
  },
});
