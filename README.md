# echo — page d'accueil

« Vous méritez d'être vu. » : la pile de formes, la chute, puis la galerie de sites en 3D.
Vite + JavaScript natif, GSAP (ScrollTrigger) + Lenis, three.js (chargé après le premier affichage), Netlify.

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # dist/
```

- `?debug` : panneau de réglage (lil-gui). « Copier les réglages » → coller le JSON dans `AJUSTEMENTS`, en bas de `src/config/reglages.js`.
- `npm run captures -- <étape> <url>` : captures 1440 × 900 et 390 × 844 dans `captures/` (Chrome sans interface).

## Plan des fichiers

| Fichier | Rôle |
| --- | --- |
| `src/config/reglages.js` | Tous les nombres du site |
| `src/data/sites.js` | Les réalisations de la galerie |
| `src/scroll/defilement.js` | Lenis + ScrollTrigger, une seule boucle (gsap.ticker) |
| `src/scroll/sequence.js` | Chute, retour, assombrissement, horloge de la galerie |
| `src/ui/reserver.js` | Bouton « Réserver » et son `<dialog>` |
| `src/debug/panneau.js` | Panneau `?debug` |
| `public/fonts/` | Mona Sans (woff2 de Google Fonts, non modifié) + `OFL.txt` |

Ce qui reste à fournir ou à décider : `TODO.md`.
