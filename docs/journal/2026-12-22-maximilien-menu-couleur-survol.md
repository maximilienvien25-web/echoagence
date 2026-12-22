---
date: 2026-12-22
auteur: Maximilien
branche: maximilien/menu-couleur-survol
---
# Menu de l'accueil : la ligne survolée se met en couleur

## Fait
- Demande de Maximilien : quand la souris passe sur une des 3 lignes du menu (« Nos réalisations », « Vivez
  l'expérience », « Pour votre restaurant »), la ligne se met en couleur.
- `src/style.css` : le texte de chaque ligne est peint par un fond découpé à la forme des lettres
  (`background-clip: text`). Au repos il est gris comme avant ; au survol, les couleurs de l'aube du film entrent
  par la gauche (pêche `#ffd0b8`, `#f39a7b`, rose `#e88fa8`, bleu `#93a5e0`), en 0,7 s, en même temps que le
  filet se trace. Le filet de la ligne survolée devient pêche.
- La ligne de l'écran où l'on est reste blanche, avec son filet blanc. Au clavier, la ligne qui a le focus prend
  les mêmes couleurs que la ligne survolée.
- Sur téléphone (pas de souris), rien ne change.
- Si le navigateur ne sait pas découper un fond à la forme du texte, ou si le système impose ses couleurs, le
  menu reste comme avant.

## Difficultés rencontrées
- Les lettres sont serrées (approche négative) : la dernière lettre dépasse un peu de sa boîte et risquait de ne
  pas être peinte jusqu'au bord.
- Élargir la boîte du texte pouvait faire passer une ligne à la ligne sur téléphone.

## Comment elles ont été résolues
- Le fond va 0,08 em plus loin à droite (`padding-right`), compensé par une marge négative égale : la mise en page
  ne bouge pas. Capture téléphone comparée avant et après : identique.
- Vérifié dans le vrai Chrome sur Mac : les 3 lignes au survol, le repos, le menu sur téléphone (390 × 844) en
  haut de page et à l'écran 2. `npm test` et `npm run build` passent.

## Reste à faire
- Couleurs choisies sans validation : à confirmer par Maximilien.
- Pas vérifié sur Safari.
