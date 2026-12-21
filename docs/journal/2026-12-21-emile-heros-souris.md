---
date: 2026-12-21
auteur: Emile
branche: emile/heros-souris
---
# Sur ordinateur, le film de l'accueil glisse légèrement quand on bouge la souris

## Fait
- `src/main.js` : le film suit la souris à l'opposé du pointeur, comme un fond vu de loin. Deux ressorts sans rebond
  (`Ressort`, raideur 28) posent `--dx` et `--dy` (entre −1 et 1) sur le film ; la boucle d'animation s'arrête dès
  que le film est posé, et ne démarre pas quand le film est hors de l'écran. La souris quitte la fenêtre : le film
  revient au centre.
- `src/style.css` : `translate` de 1,5 % au plus, et le film grossi de 3,5 % (`scale`) pour que ses bords ne se
  voient jamais. Les propriétés `translate` et `scale` s'ajoutent au `transform` de l'animation d'entrée `recul`
  sans la gêner.
- Seulement avec une vraie souris (`hover: hover` et `pointer: fine`) et sans « animations réduites » : rien ne
  change sur téléphone ni sur tablette.

## Difficultés rencontrées
- `scripts/accueil-captures.mjs` ne marche pas sur Windows : le chemin de Chrome y est écrit en dur pour le Mac.

## Comment elles ont été résolues
- Captures faites avec `scripts/heros-captures.mjs` (ordinateur) et une petite capture téléphone à part (390 × 844) ;
  la souris a été vérifiée dans le navigateur aux deux coins de l'écran : décalage de ±1,3 %, aucun bord visible.

## Reste à faire
- `scripts/accueil-captures.mjs` : utiliser `trouverChrome()` comme les autres scripts.
