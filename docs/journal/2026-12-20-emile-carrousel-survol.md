---
date: 2026-12-20
auteur: Emile
branche: emile/carrousel-survol
---
# Le carrousel des réalisations tourne plus lentement vers la gauche, et la carte survolée vient au centre, face à la caméra

## Fait
- `src/scene.js` : la rangée glisse maintenant vers la gauche (avant : vers la droite) à moitié de l'ancienne vitesse
  (`VITESSE` passe de 0,14 à −0,07).
- Quand la souris reste sur une carte (0,12 s), la rangée décélère jusqu'à l'arrêt, la carte vient au centre par une
  vitesse qui monte en douceur, se tourne face à la caméra, grandit (×1,18), avance, écarte ses voisines et gagne un
  halo plus net. Les autres cartes s'atténuent (opacité 0,62).
- Quand la souris part, la rangée attend 0,4 s puis repart en accélérant doucement.
- Tous les réglages sont des constantes nommées en haut du fichier (`SURVOL_*`, `REPRISE_DELAI`, `CENTRAGE`).
- Sur écran tactile (pas de survol) rien ne change, à part le sens et la vitesse. Avec « animations réduites » la rangée
  reste immobile ; le centrage au survol reste possible.
- Le clic (fiche projet), le lancer à la main et le défilement de la page sont inchangés.

## Difficultés rencontrées
- La carte survolée vient au centre, donc elle s'écarte de la souris : la carte voisine qui passe alors sous le
  pointeur aurait pris sa place, et la rangée aurait oscillé.

## Comment elles ont été résolues
- La carte reste « choisie » tant que la souris bouge de moins de 70 px depuis le dernier point où elle touchait la
  carte ; au-delà, la carte sous la souris la remplace, ou la rangée repart s'il n'y en a pas.

## Reste à faire
- Les valeurs (vitesse, taille, délais) sont des choix à valider à l'œil par Emile et Maximilien.
- Une carte vue de face a un voile grisâtre (vernis et reflet de l'environnement), déjà présent sur la fiche ouverte :
  à traiter à part si on veut une mise en valeur plus éclatante.
