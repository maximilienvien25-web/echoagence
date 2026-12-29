---
date: 2026-12-29
auteur: Maximilien
branche: maximilien/retours-29-12
---
# Fluidité du site, arcs de l'expérience inversés, fiche sur téléphone, cartes plus de face

## Fait
Retours de Maximilien du 29 décembre : les arches de l'expérience « dans l'autre sens », un site « plus fluide »
(« des espèces de secousses »), la fiche d'une carte mal faite sur téléphone (« les boutons s'interposent »), des
cartes « plus tournées vers l'utilisateur, à peine plus écartées », et une carte qui « devient noire » quand on la
lâche.

- **Arcs de l'expérience.** Le dessin 6 était une calotte bombée au milieu. Il est inversé : mince au milieu, où est
  le chevron, il reprend le long des deux bords de l'écran, comme le coin arrondi d'un téléphone
  (`src/experience/boutons.js`, bloc `.pas--6` de `src/experience/style.css`). Il s'affiche maintenant sans rien
  ajouter à l'adresse ; les cinq autres dessins restent derrière `?boutons=1` à `5`. On ne clique qu'au milieu : les
  coins restent au logo et à « Quitter ». Sur un écran clair, le chevron prend la couleur du texte.
- **Fluidité de l'expérience.** À la première image de chaque écran, la page se figeait : les images étaient
  envoyées à la carte graphique et les matières assemblées à ce moment-là. Désormais :
  - les images sont préparées hors du fil de la page (`src/images.js`, `src/images.travail.js`) ;
  - chaque écran déclare ses scènes (`scenes()`), et `src/chauffe.js` fait tout assembler à l'avance, par petites
    tranches, dès que l'écran est chargé ;
  - les ombres sont réglées une fois pour toutes à la création du rendu (`src/experience/main.js`).
- **Fluidité de l'accueil** (`src/scene.js`, `src/style.css`).
  - La toile des cartes était fixe et son image suivait le défilement par calcul, avec une image de retard : elle est
    maintenant posée sur le deuxième écran et défile avec la page. Elle n'est fixée à la fenêtre que le temps d'une
    fiche ouverte (classe `scene-fixe`).
  - Hors de l'écran, rien n'est calculé ni dessiné.
  - Le reflet dans le sol ne redessine plus toute la rangée : des doubles simples, dans une image deux fois plus
    petite.
  - Les matières des cartes (opaques, transparentes, pour l'écran, pour le reflet) sont assemblées pendant que le
    visiteur regarde le film.
  - Sur un appareil qui peine, la scène est dessinée avec moins de pixels, par paliers.
- **Cartes.** Angle ramené de 72° à 62°, et corrigé selon la place dans la rangée (à droite de l'écran, la
  perspective couchait les cartes) ; écart porté de 0,62 à 0,68. L'arrivée se fait dans la zone des cartes, sans
  pirouette.
- **Carte « noire ».** Voir plus bas : la cause retenue est le dos des cartes, presque noir.
- **Fiche sur téléphone.** Trois étages qui ne se chevauchent plus : « Retour » en haut à gauche (à la place des
  trois traits et du logo) et « Contact » à droite ; la carte, placée à des distances comptées en pixels ; le texte,
  seul à défiler ; « Voir le site » toujours en bas, sous le pouce (`index.html` : le texte de la fiche est dans
  `.detail__corps`).

Mesures (Chrome, site construit, `requestAnimationFrame` et « tâches longues » ; téléphone simulé : 390 × 844,
processeur ralenti quatre fois) :

| | avant | après |
| --- | --- | --- |
| Expérience, ordinateur, blocages par écran | 74 à 173 ms sur sept écrans | aucun (une image de 33 ms sur « trait ») |
| Expérience, téléphone simulé | 51 à 385 ms sur huit écrans | aucun |
| Accueil, arrivée des cartes, ordinateur | 51 ms | aucun |
| Accueil, arrivée des cartes, téléphone simulé | 59 et 66 ms | aucun |

Restent, au chargement seulement : 51 ms (accueil, ordinateur), 134 ms (accueil, téléphone simulé), 60 à 83 ms
(expérience, téléphone simulé). Les onze sites de démonstration défilent sans blocage sur le téléphone simulé, hormis
un de 77 ms sur « Givre » ; ils en ont aussi au chargement (50 à 150 ms).

## Difficultés rencontrées
- La préparation à l'avance ne servait à rien pour trois écrans de l'expérience : les matières étaient réassemblées
  au premier affichage malgré tout.
- La carte « qui devient noire » ne s'est reproduite ni dans les captures image par image, ni dans le vrai Chrome.
- Sur téléphone, la carte ouverte et le bouton « Retour » se chevauchaient dès que la barre du navigateur était
  dépliée.
- Une fois la toile rendue à la page, elle restait fixée après la fermeture d'une fiche si la souris était sur la
  carte.

## Comment elles ont été résolues
- L'écran « restaurant » demandait un réglage d'ombres que three.js n'a plus : au premier dessin d'une ombre, la
  bibliothèque changeait de réglage, et ce réglage fait partie de la « clé » de chaque matière. Toutes étaient donc
  refaites. Les ombres sont maintenant activées dès le départ, sans changement en cours de route. Trouvé en comparant
  les clés des matières préparées et de celles réellement utilisées.
- Carte noire : à 72°, les cartes de la droite de l'écran montraient déjà leur tranche et leur dos, et une rangée
  lancée fort les faisait pencher jusqu'à 100°, dos au visiteur. Le dos est presque noir. C'est une hypothèse, pas
  une reproduction du défaut vu par Maximilien : l'angle, sa correction selon la place et la limite de l'inclinaison
  (`ANGLE`, `COMPENSE`, `PENCHE`) garantissent maintenant que la face reste visible. À lui faire confirmer.
- Fiche : la carte et le début du texte sont placés en pixels depuis le haut de la fenêtre (`--fiche-haut`, donné
  par `scene.js`), plus en parts d'écran ; la même condition « écran étroit » sert au style et au script.
- Toile fixée : elle ne l'est plus que tant que la carte n'a pas regagné le rail, survolée ou non.

Non vérifié : un vrai iPhone, Safari. Les mesures viennent de Chrome sur un Mac.
