---
date: 2027-01-02
auteur: Emile
branche: emile/carte-mate
---
# La carte choisie du carrousel est mate : on voit le site, plus les reflets

## Fait
- Demande d'Emile : la carte choisie brillait et renvoyait de la lumière, on voyait mal le site.
- `src/scene.js` : une carte survolée ou ouverte devient mate en douceur, et reprend son éclat en regagnant la rangée.
  Le vernis, le reflet du décor et la lumière des projecteurs s'éteignent sur sa face (`FACE`) ; il reste l'image du
  site, avec ses couleurs exactes. Sa tranche passe du poli au brossé, plus sombre (`TRANCHE`).
- Les autres cartes de la rangée gardent leur éclat.
- `scripts/accueil.test.mjs` : un test garde ce réglage.

## Difficultés rencontrées
- Un vernis à zéro compte pour three.js comme une autre matière : la carte graphique l'assemblerait au premier survol, et
  la page se figerait (le défaut corrigé le 30 décembre).
- La tranche, seulement brossée, paraissait plus claire qu'avant dans la fiche.

## Comment elles ont été résolues
- Le vernis s'arrête à 0,001, invisible. Vérifié : cinq matières avant comme après survols et fiches.
- La tranche est aussi assombrie.
- Photos avant et après, survol et fiche, en 1440 × 810 et 390 × 844 ; `carrousel-controle` sans défaut en 1440 × 810,
  1920 × 1000 et 390 × 844 ; `carrousel-mesures` : 60 images par seconde au survol, à l'ouverture et à la fermeture.

## Reste à faire
- Non vérifié : un vrai téléphone, Safari.
