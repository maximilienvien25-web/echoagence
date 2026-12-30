---
date: 2026-12-30
auteur: Emile
branche: emile/restaurant-vitrine
---
# Page restaurant : trois sites de démonstration en couleur juste après le film, et un avant / après à faire glisser

## Fait
- Direction choisie par Emile après une critique de la page : « La vitrine ». La page reste noire, les restaurants y
  apportent la couleur. Plan complet, avec les raisons : `docs/plans/2026-12-30-restaurant-vitrine.md`.
- Premier écran : texte en bas, film dégagé, bouton blanc. Sur téléphone, le film est recadré plan par plan
  (`service-portrait.mp4`, 2 Mo au lieu de 3,4) et le bouton de l'en-tête n'arrive qu'après le premier écran.
- La vitrine : Gros Bun, Osteria Lucia et Beit Mezzé (choix d'Emile), chacun dans un téléphone, sur sa couleur. Le
  téléphone « Snack Démo » a disparu.
- Cinq bénéfices au lieu de six cartes, avec la matière de Gros Bun : son burger 3D filmé sur un tour, un plan de ville,
  la carte sans contact, sa carte, et l'avant / après demandé par Emile (Gros Bun mal fait, puis bien fait), qu'on fait
  glisser à la souris, au doigt ou avec les flèches du clavier.
- « Ce qui vous coûte des clients » en grand, fin de page sur une photo de salle, pied de page, image de partage.
- Trois scripts refont les images : `restaurant-images.mjs`, `restaurant-burger.mjs`, `restaurant-film-portrait.sh`.
- `poids-page` compte à part les images chargées au défilement (572 Ko, plafond 700). Premier chargement : 45 Ko, comme
  avant.

## Difficultés rencontrées
- Les fondus sont incrustés dans le film : recadrer chaque plan faisait sauter le cadre au milieu d'un fondu.
- Les étoiles et le prix restaient figés sur leur première image.
- Sans JavaScript, le navigateur montrait un lecteur vidéo gris à la place du burger.
- Au premier lancement, Vite découvre three.js et recharge la page : le script du burger s'arrêtait.
- Sur l'avant / après, un défilement vertical commencé sur l'image ne devait pas déplacer la limite.

## Comment elles ont été résolues
- Le film pour téléphone est remonté à partir des parties sans fondu, et les fondus refaits entre plans recadrés.
- La règle qui lance les animations l'emporte maintenant sur celles qui les arrêtent (`.js .maquette.joue *`).
- La vidéo du burger ne s'affiche qu'avec JavaScript ; sans lui, son image fixe reste.
- Le script recommence une fois après le rechargement.
- `touch-action: pan-y`, et au doigt la limite ne suit qu'après 8 px de mouvement de côté.

## Reste à faire
- Avant la mise en ligne : recherche de marque sur « Gros Bun », « Osteria Lucia » et « Beit Mezzé ».
- Voir la page sur un vrai téléphone (Safari surtout) et dans les navigateurs intégrés de Gmail et d'Outlook.
- Mentions légales, en même temps que sur l'accueil.
