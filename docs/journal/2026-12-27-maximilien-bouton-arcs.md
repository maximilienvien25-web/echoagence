---
date: 2026-12-27
auteur: Maximilien
branche: maximilien/bouton-arcs
---
# Expérience : un sixième dessin de boutons, des arcs en haut et en bas

## Fait
Après avoir vu les cinq dessins de boutons « précédent » et « suivant », Maximilien en demande un sixième : comme
« Bords », mais en haut et en bas, avec un arc en dégradé noir sur toute la largeur de l'écran.

- `/experience/?boutons=6` : une calotte noire part du bord haut (écran précédent) et une autre du bord bas (écran
  suivant), noires au bord, transparentes à leur sommet, ourlées d'un trait fin, un chevron au milieu. Au survol,
  la calotte se gonfle un peu et s'assombrit.
- Toujours à l'essai : rien ne s'affiche sans le paramètre.

## Difficultés rencontrées
- Un bouton sur toute la largeur, en haut, recouvrait le logo et « Quitter ».
- L'arc du bas tombait sur le petit signe (souris, doigt), et celui du haut sur la réglette d'essai.

## Comment elles ont été résolues
- La zone cliquable est découpée à la forme de la calotte (`clip-path`) : les coins restent libres.
- Avec ce dessin, le signe est remonté au-dessus de l'arc et la réglette passe dessous.
