# echo — page d'accueil

« Vous méritez d'être vu. » : la pile de formes, la chute, puis le parcours des réalisations en HTML/CSS 3D
(rue pop-up → livre → atelier → télé), et « Votre site ici » qui se désagrège en bouton Réserver.
Vite + JavaScript natif, GSAP (ScrollTrigger) + Lenis, three.js (chargé après le premier affichage), Netlify.

⚠ Les 3 sites du parcours sont des **exemples temporaires** (sites existants qui ne sont pas d'echo) : voir `TODO.md`.
L'ancienne galerie (couloir sombre) : `git checkout galerie-couloir`.

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # dist/
```

- `?debug` : panneau de réglage (lil-gui), état de la séquence, repères. « Copier les réglages » → coller le JSON dans `AJUSTEMENTS`, en bas de `src/config/reglages.js`.
- `?reduit` : mouvement réduit (réalisations en liste) ; `?sansgl` : sans WebGL (parcours, pile en image fixe, bouton en fondu).

## Scripts de contrôle (Chrome sans interface)

| Commande | Rôle |
| --- | --- |
| `node scripts/parcours-plans.mjs <url> <dossier> 1440x900 0 380 fin` | Images du parcours à des temps de sa timeline (`entree0.5`, `0`…`1100`, `fin`) |
| `node scripts/video-parcours.mjs <url> <sortie.mp4> 1440x900 50` | Vidéo du parcours, image par image (30 i/s) |
| `node scripts/planche.mjs <dossier> 3 480` | Planche contact des images `t-*.png` d'un dossier |
| `node scripts/fluidite-parcours.mjs <url> 390x844 4` | Fluidité en défilant à la molette (Lenis), par scène |
| `node scripts/sonde-saccades.mjs <url> 1440x900 12` | Où tombent les images longues sur la timeline |
| `node scripts/captures-exemples.mjs <dossier> nom=url …` | Captures pleine page (ordinateur + téléphone) d'un site, pour le parcours |
| `npm run captures -- <étape> <url>` | Captures des étapes 1 à 4 (accueil, chute) ; les étapes 5 à 11 concernent l'ancien couloir |
| `node scripts/mesures.mjs <url>` | Poids, LCP / CLS (réseau et processeur ralentis), fps pendant toute la séquence, appels de dessin |
| `node scripts/pile-repli.mjs <url>` | Images fixes de la pile pour le repli (`public/repli/`) |

Pour les vidéos et les mesures, utiliser le build de production (`npm run build && npm run preview -- --port 4180`) : le serveur de dev recharge la page à chaque modification.

## Plan des fichiers

| Fichier | Rôle |
| --- | --- |
| `src/config/reglages.js` | Tous les nombres du site |
| `src/data/sites.js` | Les réalisations du parcours (exemples temporaires pour l'instant) |
| `src/scroll/defilement.js` | Lenis + ScrollTrigger, une seule boucle (gsap.ticker) |
| `src/scroll/sequence.js` | Chute et retour des formes |
| `src/parcours/monde.js` | Le monde en HTML : bureau, livre (la rue en pop-up sur une page), atelier, salon et télé |
| `src/parcours/parcours.js` | La caméra et la timeline scrubbée, la légende, l'horloge F du bouton |
| `src/parcours/parcours.css` | Le décor (papier découpé, bureau, télé) |
| `src/parcours/votre-site.js` | L'écran « Votre site ici » (canvas, partagé avec les carrés) |
| `src/scene/toile.js` | La toile WebGL fixe : un renderer, une boucle, rendu stoppé quand rien n'est visible |
| `src/scene/pile.js`, `formes.js` | La pile (répartition à graine fixe) et ses formes SDF instanciées : flottement, attraction, chute, retour |
| `src/scene/desintegration.js` | Les carrés de « Votre site ici » : nuage, puis bouton Réserver (fonction pure de F) |
| `src/ui/reserver.js` | Bouton « Réserver » et son `<dialog>` |
| `src/ui/repli.js` | Mouvement réduit / sans WebGL : image fixe de la pile, réalisations en liste |
| `src/debug/panneau.js` | Panneau `?debug` |
| `public/fonts/` | Mona Sans, Caveat, VT323 (woff2 de Google Fonts, non modifiés) + licences OFL |

Ce qui reste à fournir, à décider ou à valider : `TODO.md`.
