---
date: 2026-12-21
auteur: Emile
branche: emile/page-fast-food
---
# Une nouvelle page, /restaurant/, pour vendre un site aux petits restaurants indépendants

## Fait
- Page `/restaurant/` (`restaurant/index.html`, code dans `src/restaurant/`), lien à mettre dans les mails de
  démarchage, ligne « Pour votre restaurant » dans le menu de l'accueil. Commencée sous le nom `/fast-food/`, puis
  renommée pour tous les restaurants avant toute mise en ligne (aucune redirection n'est donc nécessaire).
- Premier écran : un film en boucle, montage de vraies vidéos de service et de cuisine (Pixabay, Pexels, Mixkit, libres
  d'usage commercial sans mention ; provenance dans `restaurant/SOURCES.md`), sur le modèle de la page
  restaurant-solutions d'OpenTable. Titre choisi par Emile : « Le bon restaurant, c'est celui qu'on trouve. ». En bas
  au milieu, une flèche mène à la suite.
- Grille de six cartes reprise de la section « AI agents » de klaviyo.com (21st.dev) : chaque maquette, en HTML et CSS,
  s'anime au survol sur ordinateur, à l'écran au doigt, jamais avec « animations réduites ».
- Une démonstration : le site d'un snack inventé (« Snack Démo »), annoncé par la même légende que sur `/experience/`.
- Un seul appel à l'action, le même lien `mailto:` en haut, au milieu et en bas ; l'adresse est aussi écrite en clair.
- Tout le texte est en HTML, lisible sans JavaScript. 45 Ko au premier chargement hors film
  (`node scripts/poids-page.mjs dist restaurant`, budget 100 Ko) ; le film est compté à part, sans plafond.
- Tests (`scripts/restaurant.test.mjs`) : appel à l'action unique, aucun chiffre hors démonstration, chaque
  `[À COMPLÉTER]` noté dans `TODO.md`, film muet en boucle avec image fixe, flèche vers la suite. Captures :
  `node scripts/restaurant-captures.mjs <url> <dossier> [l h] [--reduit] [--sans-js]`.

## Difficultés rencontrées
- Avec « animations réduites », le film restait en pause mais continuait à se télécharger, et la page n'arrivait
  jamais au repos (les captures échouaient).
- Sur un très petit écran ou avec le texte agrandi par le téléphone, l'en-tête, les titres et le téléphone de la
  démonstration débordaient. `overflow-x: hidden` sur la page cachait le débordement aux contrôles.
- Le commit du renommage avait oublié cinq fichiers (menu de l'accueil, configuration Vite, TODO, script de captures).
- ChatCut ne répondait pas pour monter le film.

## Comment elles ont été résolues
- Avec « animations réduites », `main.js` retire les sources du film : seule l'image fixe se charge.
- Règles sous 340 et 300 px (en-tête qui ne suit plus, titres plus petits, coupures de mots) ; le script de captures
  cherche les éléments qui dépassent à droite plutôt que la largeur de la page. Lisible jusqu'à 180 px.
- Commit de rattrapage, et recherche de « fast food » dans tout le dépôt : il n'en reste plus.
- Montage fait avec ffmpeg (cinq versions proposées, Emile a choisi la deuxième : fondus enchaînés, léger ralenti).

## Reste à faire
- Les `[À COMPLÉTER]` du premier écran (délai de réponse) et les réponses à connaître pour la vente : voir `TODO.md`.
- Pas vérifiée sur un vrai iPhone (Safari) ni dans le navigateur intégré de Gmail et d'Outlook.
- Avec Maximilien : garder aussi un grand bouton vers la page sur l'accueil, ou la ligne du menu suffit ?
