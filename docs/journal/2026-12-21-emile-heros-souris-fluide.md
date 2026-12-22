---
date: 2026-12-21
auteur: Emile
branche: emile/heros-souris-fluide
---
# Sur ordinateur, le film de l'accueil suit la souris de 25 % plus loin, et plus en douceur

## Fait
- `src/style.css` : décalage maximal du film porté de 1,5 % à 1,875 % (+25 %, demandé par Emile). Le film est grossi
  de 5 % au lieu de 3,5 % pour que ses bords restent cachés. `will-change: translate` garde le film sur sa propre
  couche : il glisse sans être redessiné à chaque image.
- `src/main.js` : ressorts deux fois plus souples (raideur 14 au lieu de 28, toujours sans rebond) : le film met plus
  de temps à rejoindre la souris et glisse plus longuement.

## Difficultés rencontrées
- Aucune.

## Comment elles ont été résolues
- Vérifié dans le navigateur avec la souris tout au coin de l'écran : le film dépasse encore du bord, aucun vide.

## Reste à faire
- Rien.
