# echo — page d'accueil

« Vous méritez d'être vu. » : la pile de formes, la chute, puis la galerie de sites en 3D.
Vite + JavaScript natif, GSAP (ScrollTrigger) + Lenis, three.js (chargé après le premier affichage), Netlify.

⚠ Les 3 sites des écrans sont des **exemples temporaires** (sites existants qui ne sont pas d'echo) : voir `TODO.md`.
L'essai « rue → livre → atelier → télé » : `git checkout parcours-rue-livre`.

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # dist/
```

- `?debug` : panneau de réglage (lil-gui), état de la séquence, repères. « Copier les réglages » → coller le JSON dans `AJUSTEMENTS`, en bas de `src/config/reglages.js`.
- `?reduit` : rendu de mouvement réduit ; `?sansgl` : rendu sans WebGL (les deux donnent le même repli).

## Scripts de contrôle (Chrome sans interface)

| Commande | Rôle |
| --- | --- |
| `npm run captures -- <étape> <url>` | Captures 1440 × 900 et 390 × 844, vidéos mp4 pilotées image par image, planches comparées aux références → `captures/etape-<n>/` |
| `node scripts/verifier-raccord.mjs <url>` | Compare les pixels juste avant et juste après le remplacement écran → carrés (p = 0,8) |
| `node scripts/mesures.mjs <url>` | Poids, LCP / CLS (réseau et processeur ralentis), fps pendant toute la séquence, appels de dessin |
| `node scripts/galerie-plans.mjs <url> <dossier> 1440x900 0.3 0.6 fin` | Images du couloir à des positions S de la galerie |
| `node scripts/captures-exemples.mjs <dossier> nom=url …` | Captures pleine page (ordinateur + téléphone) d'un site |
| `node scripts/planche.mjs <dossier> 3 480` | Planche contact des images `t-*.png` d'un dossier |
| `node scripts/pile-repli.mjs <url>` | Images fixes de la pile pour le repli (`public/repli/`) |

Pour les vidéos et les mesures, utiliser le build de production (`npm run build && npm run preview -- --port 4180`) : le serveur de dev recharge la page à chaque modification.

## Plan des fichiers

| Fichier | Rôle |
| --- | --- |
| `src/config/reglages.js` | Tous les nombres du site |
| `src/data/sites.js` | Les réalisations de la galerie |
| `src/scroll/defilement.js` | Lenis + ScrollTrigger, une seule boucle (gsap.ticker) |
| `src/scroll/sequence.js` | Chute, retour, assombrissement, horloge de la galerie |
| `src/scene/toile.js` | La toile WebGL fixe : un renderer, une boucle, rendu stoppé quand rien n'est visible |
| `src/scene/pile.js`, `formes.js` | La pile (répartition à graine fixe) et ses formes SDF instanciées : flottement, attraction, chute, retour |
| `src/scene/galerie/` | Géométrie (fonctions pures de p), écrans, projecteurs, faisceaux, bloom, désagrégation |
| `src/ui/reserver.js` | Bouton « Réserver » et son `<dialog>` |
| `src/ui/repli.js` | Mouvement réduit / sans WebGL : image fixe de la pile, galerie en liste |
| `src/debug/panneau.js` | Panneau `?debug` |
| `public/fonts/` | Mona Sans (woff2 de Google Fonts, non modifié) + `OFL.txt` |

Ce qui reste à fournir, à décider ou à valider : `TODO.md`.
