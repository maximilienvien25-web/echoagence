---
date: 2026-12-30
auteur: emile
branche: emile/captures-windows
---
# Rien ne change pour le visiteur : les captures de l'accueil et de l'expérience marchent aussi sur Windows

## Fait
- `scripts/accueil-captures.mjs` et `scripts/experience-captures.mjs` trouvent Chrome avec `trouverChrome()`, comme les
  autres scripts, au lieu du chemin du Mac écrit en dur.
- `optionsGpu()` dans `scripts/chrome.mjs` : les options de carte graphique (`--enable-gpu --use-angle=metal`) ne sont
  plus données que sur Mac, où rien ne change.
- Deux tests dans `scripts/chrome.test.mjs`, dont un qui refuse tout script où le chemin de Chrome ou une option propre
  au Mac serait écrit en dur.

## Difficultés rencontrées
- Corriger le chemin ne suffisait pas : sur Windows, `--use-angle=metal` fait passer Chrome en rendu logiciel
  (« Microsoft Basic Render Driver ») au lieu de la vraie carte graphique.
- `npm test` a un échec sur Windows, déjà présent sur `main` : le test « l'image d'accueil » de
  `scripts/accueil.test.mjs` cherche un saut de ligne `\n` dans `src/style.css`, que git écrit `\r\n` sur Windows.
  Il passe sur GitHub.

## Comment elles ont été résolues
- Carte graphique lue dans la page (`WEBGL_debug_renderer_info`) avec chaque jeu d'options : sans option, Chrome prend
  la vraie carte sur Windows.
- L'échec du test d'accueil n'est pas corrigé ici.

## Reste à faire
- Lire `src/style.css` sans tenir compte des fins de ligne dans `scripts/accueil.test.mjs`.
- Les deux scripts n'ont pas été relancés sur un Mac (options inchangées, vérifiées par un test).
