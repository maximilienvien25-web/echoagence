# echo — site de l'agence (echoagence.com)

Dépôt public, partagé entre deux personnes qui travaillent chacune avec Claude.

## Le site

- Vite + JavaScript natif + three.js. Entrée : `index.html`. Code : `src/`.
  - `src/main.js` : démarrage, fiche projet (panneau de droite), accessibilité.
  - `src/scene.js` : la rangée de cartes 3D (three.js), survol, clic, lancer.
  - `src/nuage.js` : le grand tube courbe de points blancs du premier écran, dont les points tournent autour de l'axe (la souris est une boule qui écarte les points, onde de choc au clic).
  - La page fait deux écrans de haut : le nuage, puis les cartes. La toile 3D reste fixe, c'est le défilement de la page qui fait monter l'image (`defile` dans `src/scene.js`).
  - `src/ressort.js` : les ressorts amortis qui pilotent tous les mouvements.
  - `src/projets.js` : la liste des cartes (réalisations + cartes d'exemple).
  - `src/style.css` : en-tête, bouton Contact, fiche projet.
- Images des réalisations : `public/sites/realisations/`.
- `TODO.md` : ce qui reste à compléter, à confirmer ou à valider.

## Commandes

```bash
npm install
npm run dev      # serveur local
npm run build    # doit passer avant tout envoi
```

Contrôle visuel sans interface : `node scripts/v4-captures.mjs <url> <dossier>` (cartes) et
`node scripts/nuage-captures.mjs <url> <dossier>` (nuage de points).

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
