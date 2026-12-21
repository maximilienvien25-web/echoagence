---
date: 2026-12-21
auteur: Emile
branche: emile/carrousel-chevauchement
---
# Le carrousel tourne 25 % plus vite, les cartes ne se traversent plus au survol, les trois traits du menu sont égaux

## Fait
- `src/scene.js` : `VITESSE` passe de −0,07 à −0,0875.
- Au survol, les autres cartes sont assombries (et non plus transparentes), gardent toutes le même angle et s'écartent
  du même pas. La carte qui sort de la rangée, ou y retourne, est dessinée par-dessus les autres.
- `src/style.css` : les trois traits du menu sont espacés de 8 px au lieu de 6.
- Survol adouci, à la demande d'Emile (« moins agressif ») : ressorts plus lents et sans rebond (`DOUX`), centrage en
  1,5 à 2 s, carte moins grande (×1,12), voisines moins écartées et moins assombries, 0,22 s avant de réagir.

## Difficultés rencontrées
- Trois causes au chevauchement : les voisines, serrées par la poussée et tournées d'angles différents, se croisaient ;
  la carte qui pivotait passait à travers elles ; la transparence laissait voir une carte à travers une autre.
- Les trois traits avaient la même taille en CSS, mais à 125 % de zoom d'écran celui du milieu tombait à cheval sur
  les pixels et paraissait plus gros.

## Comment elles ont été résolues
- Même angle et même poussée pour toutes les voisines, assombrissement au lieu de la transparence, et rendu en trois
  plans (rangée, carte qui revient, carte survolée) avec remise à zéro de la profondeur entre chacun.
- Un écart de 8 px tombe sur un nombre entier de pixels à 125, 150 et 175 %.

## Reste à faire
- Rien.
