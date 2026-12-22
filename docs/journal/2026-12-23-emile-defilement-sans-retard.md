---
date: 2026-12-23
auteur: Emile
branche: emile/defilement-sans-retard
---
# Accueil : les cartes suivent le défilement sans flotter ni se recaler

## Fait
- `src/scene.js` : `defile` (la place de l'image selon le défilement) n'est plus un ressort, c'est la position de la
  page lue à chaque image. Le film et le bouton défilent avec la page ; les cartes bougent maintenant avec eux.
- Inchangés : la chute des cartes à la première arrivée, leur balancement sur place, le survol, l'ouverture d'une
  fiche, le lancer à la main, le glissement de la page depuis le menu. `/experience/` n'est pas touchée : son
  défilement adouci (`P` dans `src/experience/main.js`) vaut pour toute la page.

## Difficultés rencontrées
- Le retard ne se voit pas sur une capture fixe prise après une attente.
- `scripts/accueil-captures.mjs` ne marche toujours pas sur Windows (chemin de Chrome écrit en dur pour le Mac).

## Comment elles ont été résolues
- Écart entre la page et les cartes mesuré pendant un défilement d'un écran en 0,7 s. Avant : 130 à 340 px sur
  ordinateur (1440 × 810), 136 à 204 px sur téléphone (390 × 844), puis environ 0,45 s pour se recaler. Après : 0 px.
- Captures ordinateur et téléphone faites avec un script à part, sans attente après le défilement.

## Reste à faire
- `scripts/accueil-captures.mjs` : utiliser `trouverChrome()` comme les autres scripts.
