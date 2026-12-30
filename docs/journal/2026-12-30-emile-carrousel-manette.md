---
date: 2026-12-30
auteur: Emile
branche: emile/carrousel-manette
---
# La manette du carrousel suit le doigt sans blocage, les cartes ne disparaissent plus et ne se traversent plus

## Fait
Trois défauts signalés par Emile après la première passe du même jour (`2026-12-30-emile-carrousel-fluide.md`) :

- **Des cartes disparaissaient quand on allait vite.** La rangée emporte maintenant ses cartes d'un bloc, et rejoint
  l'endroit demandé par la manette sans dépasser (`glisser`, `MANETTE_*` dans `src/scene.js`).
- **La manette se bloquait.** Sa lueur et sa place étaient recalculées à chaque image. Elle se déplace maintenant sans
  mise en page ni peinture (`.ligne__curseur`). Lâchée, la rangée repart après 0,35 s (1,6 s avant) ; tenue sans
  bouger, elle attend (elle repartait toute seule).
- **Une carte choisie rentrait dans sa voisine.** L'écart entre les cartes est calculé à chaque image avec leur vraie
  forme, pente et vague du rail comprises (`ecarter`). Une carte sort de la rangée en coulissant dans son plan, puis se
  tourne ; elle rentre par le même chemin (`TIROIR`).
- Les cartes se penchent moins quand on lance la rangée vers la gauche (`PENCHE` : −0,2 au lieu de −0,45), et le survol
  est suspendu tant que la rangée file (`SURVOL_ALLURE`).
- `scripts/carrousel-controle.mjs` : joue ces gestes image par image et compte les vides, les sauts et les cartes qui se
  traversent.

| Contrôle (1440 × 810) | avant | après |
| --- | --- | --- |
| Images où l'écran se vide | 127 | 0 |
| Cartes qui sautent (comptées à chaque image) | 402 | 0 |
| Cartes qui se traversent (comptées à chaque image) | 1093 | 0 |

Aucun défaut non plus en 390 × 844, 768 × 1024,
844 × 390, 1920 × 1000 et 2560 × 1200.

## Difficultés rencontrées
- Le plus grand vide mesuré faisait sept places de large, alors qu'aucune image n'était en retard : la mesure de
  fluidité de la première passe ne pouvait pas le voir.
- Une carte de trois quarts qui vient droit vers le visiteur traverse forcément le plan de sa voisine de droite.
- Les cas mêlés (ouvrir une carte pendant qu'une autre rentre, ou pendant que la rangée file) faisaient encore se croiser
  des cartes une fois les gestes simples corrigés.

## Comment elles ont été résolues
- Cause des vides : chaque carte rattrapait sa place avec son propre ressort, donc avec un retard qui grandissait avec
  la vitesse. Le ressort ne sert plus qu'à quitter la rangée et à y revenir.
- Blocage de la manette : une trace de Chrome a montré la carte graphique occupée 59 puis 35 ms à peindre l'ombre floue
  à la première prise.
- Un contrôle automatique avant de corriger, avec des suites de gestes mêlés toujours identiques.

## Reste à faire
- Non vérifié : un vrai téléphone, Safari.
- Dans les mesures, une image longue isolée (50 à 83 ms) apparaît de temps en temps, sur l'ancienne version comme sur la
  nouvelle, sans que le script y soit pour quelque chose ; elle ne s'est pas reproduite pendant les traces.
