import { defineConfig } from 'vite';
import { ecransGalerie, nomAccessible } from './src/data/sites.js';

// La liste accessible de la galerie est écrite dans le HTML à partir de src/data/sites.js,
// pour exister sans JavaScript (et servir au repli sans WebGL).
const listeGalerie = {
  name: 'echo-liste-galerie',
  transformIndexHtml(html) {
    const items = ecransGalerie.map((site, i) => `<li>${nomAccessible(site, i)}</li>`).join('\n            ');
    return html.replace('<!-- galerie:liste -->', items);
  },
};

export default defineConfig({
  plugins: [listeGalerie],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 600, // three.js (chargé après le premier affichage)
  },
});
