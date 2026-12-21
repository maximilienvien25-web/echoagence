---
date: 2026-12-21
auteur: Emile
branche: emile/pied-de-page
---
# L'accueil a un pied de page, sous le bouton « Vivre l'expérience »

## Fait
- `index.html` : `<footer class="pied">` après `<main>` : « Un projet ? Parlons-en. » et l'adresse mail en grand
  (la même que le bouton Contact), les liens du site (Nos réalisations, Vivez l'expérience, Pour votre restaurant),
  puis une ligne : © année, « [À COMPLÉTER : lien mentions
  légales] » (déjà noté dans `TODO.md`) et « Haut de page ».
- Essayés puis retirés à la demande d'Emile : deux filets blancs (au-dessus du pied de page et de sa dernière ligne)
  et un grand mot « echo » en Sora entre les deux.
- `src/style.css` : bloc « Pied de page ». Fond noir plein et `z-index: 2` : il passe devant la toile 3D fixe.
  Sur téléphone, une seule colonne.
- `src/main.js` : « Nos réalisations » et « Haut de page » font glisser la page jusqu'à leur écran (comme le menu) ;
  l'année s'écrit toute seule.

## Difficultés rencontrées
- `lireDefilement` (`src/scene.js`) mesurait la hauteur de toute la page pour situer les cartes : avec le pied de
  page en plus, les cartes seraient arrivées trop tard et l'écran du bouton n'aurait plus été le bon.
- Sans WebGL, `<main>` n'avait plus de hauteur : le pied de page se serait retrouvé sous la grille fixe des projets.

## Comment elles ont été résolues
- La course du défilement se mesure maintenant sur `<main>` (les trois écrans), pas sur la page ; au-delà, la scène
  reste à son dernier état (cartes sorties par le haut). Vérifié : cartes et bouton toujours à leur écran.
- Sans WebGL, `<main>` garde un écran de haut : le pied de page vient après.

## Reste à faire
- Mentions légales, adresse mail définitive, textes à valider (`TODO.md`).
- Le même pied de page sur `/experience/` et `/restaurant/`, si on le veut.
