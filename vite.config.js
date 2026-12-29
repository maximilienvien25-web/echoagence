import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// Les sites de démonstration : chaque dossier `demos/<site>/` qui contient un `index.html` devient une page (/demos/<site>/).
const racineDemos = resolve(import.meta.dirname, 'demos');
const demos = Object.fromEntries(
  (existsSync(racineDemos) ? readdirSync(racineDemos, { withFileTypes: true }) : [])
    .filter((d) => d.isDirectory() && existsSync(resolve(racineDemos, d.name, 'index.html')))
    .map((d) => [`demo-${d.name}`, resolve(racineDemos, d.name, 'index.html')]),
);

export default defineConfig({
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 700, // three.js (chargé après le premier affichage)
    rollupOptions: {
      // l'accueil, l'expérience (/experience/, avec sa page de crédits), la page restaurant (/restaurant/), la page
      // contact (/contact/) et la planche de tous les sites (/tous-les-sites/)
      input: {
        accueil: resolve(import.meta.dirname, 'index.html'),
        experience: resolve(import.meta.dirname, 'experience/index.html'),
        credits: resolve(import.meta.dirname, 'experience/credits.html'),
        restaurant: resolve(import.meta.dirname, 'restaurant/index.html'),
        contact: resolve(import.meta.dirname, 'contact/index.html'),
        tous: resolve(import.meta.dirname, 'tous-les-sites/index.html'),
        ...demos,
      },
    },
  },
});
