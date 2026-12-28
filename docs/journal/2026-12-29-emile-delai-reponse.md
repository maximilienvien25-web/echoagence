---
date: 2026-12-29
auteur: Emile
branche: emile/delai-reponse
---
# Page restaurant : la réponse est annoncée sous 48 h

## Fait
- `restaurant/index.html` : sous le premier bouton, « Réponse sous 48 h. » remplace le `[À COMPLÉTER]` qui était
  visible en ligne. Délai donné par Emile.
- `scripts/restaurant.test.mjs` : un test vérifie que le délai est affiché sur le premier écran.
- `TODO.md` et `CLAUDE.md` mis à jour.

## Difficultés rencontrées
- Le test « aucun chiffre » de la page refusait « 48 ».

## Comment elles ont été résolues
- Seule la phrase exacte « Réponse sous 48 h. » est permise ; tout autre chiffre hors démonstration reste refusé.

## Reste à faire
- Rien.
