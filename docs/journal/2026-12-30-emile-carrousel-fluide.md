---
date: 2026-12-30
auteur: Emile
branche: emile/carrousel-fluide
---
# Le carrousel ne se fige plus (arrivée, mouvement, ouverture d'une fiche) et tourne dans l'autre sens

## Fait
- **Sens.** La rangée glisse vers la gauche (`VITESSE` passe de 0,14 à −0,14), à la demande d'Emile. Elle allait vers la
  droite depuis les retours du 27 décembre. La ligne sous les cartes marche comme une barre de défilement : la rangée
  part vers la gauche, le curseur avance vers la droite et le rang augmente.
- **Fluidité** (`src/scene.js`, `src/chauffe.js`, `src/decor.js`, `src/main.js`, `src/style.css`). Mesuré sur le PC
  d'Emile (puce Qualcomm, Windows), site construit, vraie carte graphique :

| Plus longue image | avant | après |
| --- | --- | --- |
| Chargement | 650 ms | 267 ms |
| Arrivée des cartes | 83 ms | 33 ms |
| Chargement, processeur ralenti 4 fois | 983 et 1100 ms | 233 et 250 ms |
| Première fiche ouverte, processeur ralenti 4 fois | 50 ms | 33 ms |

- La netteté ne baisse plus à cause des images lentes du chargement (`ajuster` attend l'arrivée des cartes).
- `scripts/carrousel-mesures.mjs` : la mesure, geste par geste. `scripts/decor-cartes.mjs` : le calcul du décor.
- `scripts/accueil.test.mjs` : un test échouait sous Windows à cause des fins de ligne, c'est réglé.

## Difficultés rencontrées
- Une fois la rangée installée, tout était déjà à 60 images par seconde : les blocages n'arrivaient qu'une fois par
  visite, à des moments précis, et surtout sur cette carte graphique, lente à assembler les matières.
- Assembler une matière à l'avance ne suffisait pas : son premier dessin coûtait encore 20 à 60 ms, dans la carte
  graphique, sans que rien ne se voie dans le script.

## Comment elles ont été résolues
- Trace de Chrome, image longue par image longue, pour savoir quel fil bloquait. Causes trouvées :
  - le décor reflété sur les tranches était calculé au chargement (630 ms) : c'est maintenant un fichier de 37 Ko ;
  - la matière du reflet au sol n'était pas préparée : elle l'est ;
  - une carte opaque et une carte transparente étaient deux matières : une seule suffit (`MELANGE`) ;
  - le premier dessin est fait à l'avance, sur un point aussitôt effacé (`premierDessin`), et les cartes n'arrivent
    qu'une fois tout prêt (`prete`) ;
  - les lueurs d'une fiche étaient peintes pour la première fois pendant que la carte grandit : elles le sont à
    l'avance, invisibles (`prechauffer`) ;
  - la toile d'essai qui vérifiait la 3D figeait la page près de 200 ms en disparaissant : elle est retirée.
- Vérifié aussi : même rendu que le site en ligne, page sans 3D, décor absent, « animations réduites », fiche ouverte
  dès le chargement.

## Reste à faire
- Non vérifié : un vrai téléphone, Safari.
- Reste une image d'environ 250 ms pendant le chargement (la carte graphique assemble les matières des cartes).
- Le blocage signalé par Emile à l'ouverture d'une fiche n'a été reproduit que faiblement (une ou deux images perdues,
  à la première ouverture) : à lui faire confirmer sur le site.
