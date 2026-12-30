---
date: 2026-12-30
auteur: Emile
branche: emile/restaurant-telephone
---
# Page restaurant : la version téléphone est reprise, et le bouton pour descendre dit « Continuer », en blanc

## Fait
- Le bouton « Voir des exemples » devient « Continuer », blanc, à la demande d'Emile.
- En-tête au téléphone : fond noir franc, et il se range quand on descend (il revient dès qu'on remonte).
- Premier écran au téléphone : le film s'éteint avant le titre, la note tient sur une ligne.
- Vitrine au téléphone : la carte, le nom et « Voir le site » tiennent dans l'écran ; la capture sort du cadre par le bas.
- Titres plus grands, fin de page alignée à gauche comme le reste, étapes reliées par un trait.
- Le film est choisi par `main.js` (`sourcePour`), plus par le navigateur.

## Difficultés rencontrées
- La page avait été contrôlée en 390 × 844 : dans Safari, il ne reste que 714 px de haut, et tout y était serré.
- L'en-tête fixe, en fondu, laissait les textes se mélanger au logo et au bouton sur chaque écran.
- Sur un iPhone simulé (essai `emile/iphone-simule`), la deuxième visite chargeait le film large d'un ordinateur.

## Comment elles ont été résolues
- Contrôles refaits en 402 × 714 et 360 × 620, écran par écran, comme on défile.
- Fond opaque sous l'en-tête, qui dépasse vers le haut : Safari montre la page jusque sous l'heure.
- La bonne source est choisie d'après l'écran, les autres sont retirées.

## Reste à faire
- Voir la page sur un vrai iPhone.
