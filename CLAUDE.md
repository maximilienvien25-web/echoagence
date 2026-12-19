# echo — site de l'agence (echoagence.com)

Dépôt public, partagé entre deux personnes qui travaillent chacune avec Claude.

## Le site

- Vite + JavaScript natif + three.js. Entrée : `index.html`. Code : `src/`.
  - `src/main.js` : démarrage, fiche projet (panneau de droite), accessibilité.
  - `src/scene.js` : la rangée de cartes 3D (three.js), survol, clic, lancer.
  - Premier écran (`.heros` dans `index.html` et `src/style.css`) : un film en boucle plein écran, la mer de nuages au lever du jour (`public/heros/montagne.mp4`, `montagne-720.mp4` pour les écrans étroits, `montagne.jpg` en image fixe), et le mot « echo » en grand, en Sora (`public/fonts/Sora-latin.woff2`). Le film vient d'une photo Unsplash (`photo-1506905925346-21bda4d32df4`) animée avec Kling, fin fondue dans le début pour boucler sans saut. Il se met en pause hors de l'écran ; avec « animations réduites », seule l'image fixe reste.
  - La page fait deux écrans de haut : l'accueil, puis les cartes. La toile 3D reste fixe et transparente, c'est le défilement de la page qui fait monter l'image (`defile` dans `src/scene.js`). Le petit logo de l'en-tête n'apparaît qu'après avoir défilé.
  - `src/ressort.js` : les ressorts amortis qui pilotent tous les mouvements.
  - `src/projets.js` : la liste des cartes (réalisations + cartes d'exemple).
  - `src/style.css` : accueil, en-tête, bouton Contact, fiche projet.
- Images des réalisations : `public/sites/realisations/`.
- `TODO.md` : ce qui reste à compléter, à confirmer ou à valider.

## Commandes

```bash
npm install
npm run dev      # serveur local
npm run build    # doit passer avant tout envoi
```

Contrôle visuel sans interface : `node scripts/v4-captures.mjs <url> <dossier>` (cartes) et
`node scripts/heros-captures.mjs <url> <dossier>` (accueil).

## Mise en ligne

- Chaque envoi sur `main` est mis en ligne par Vercel sur echoagence.com, en une minute environ.
- Toute autre branche reçoit une adresse d'aperçu Vercel, sans toucher au site en ligne.

## Travailler à deux

- Avant de commencer, et juste avant d'envoyer : `git pull --rebase origin main`.
- Petits commits, message en français qui dit ce qui change pour le visiteur.
- Jamais de `git push --force` sur `main`, jamais de réécriture de l'historique.
- Gros changement ou essai : une branche à part, puis fusion dans `main` une fois validé.
- En cas de conflit, ne pas écraser le travail de l'autre : garder les deux changements, ou demander.

## Règles du projet

- Rien d'inventé dans les textes visibles : une information manquante s'écrit `[À COMPLÉTER : …]` et se note
  dans `TODO.md`. Les cartes d'exemple sont marquées comme telles (`exemple: true`).
- Le dépôt est public : aucune clé, aucun mot de passe, aucune donnée de client dans le code ni dans les
  messages de commit. Les secrets vont dans les variables d'environnement de Vercel (`.env` est ignoré par git).
- Vérifier chaque changement visuel par des captures fixes (ordinateur et téléphone) avant d'envoyer.
