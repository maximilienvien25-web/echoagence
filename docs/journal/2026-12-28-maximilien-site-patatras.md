---
date: 2026-12-28
auteur: Maximilien
branche: maximilien/site-patatras
---
# « Pâtatras ! » : un onzième site de démonstration, une pizzeria tout en couleurs

## Fait
Demande de Maximilien, à partir d'une vidéo d'écran : un site de pizzeria imaginaire vu sur TikTok, « créer un site
pareil », « dans le style des dix ».

- **Le site.** `/demos/patatras/` : « Pâtatras ! », pizzeria inventée dans le quartier des Carmes, à Toulouse. Les
  mécaniques de la vidéo sont reprises, pas son nom, ses textes ni son dessin :
  - une entrée où le four monte à 430 °C, puis la pizza tombe sur le titre et les ingrédients sautent ;
  - un défilé de six pizzas, chacune sur son aplat de couleur qui s'ouvre en rond, son nom en très grand derrière
    elle, les voisines qui dépassent des bords, des flèches pour passer de l'une à l'autre ;
  - « Tirez une part. Ça file. » : la pizza se coupe en quatre, six ou huit ; une part se détache au survol, au
    doigt ou au clavier, et des fils de fromage la retiennent ;
  - trois grands compteurs sur photo (72 h de pâte, 430 °C, 75 s de cuisson) qui montent avec le défilement ;
  - la carte de huit pizzas, à filtrer (base tomate, base crème, sans viande), en 29 ou 33 cm ;
  - un moitié-moitié à composer, au prix de la plus chère des deux ;
  - une boîte en carton : la pizza glisse dedans, le couvercle se rabat ;
  - les horaires, avec « ouvert » ou « fermé » selon l'heure qu'il est à Toulouse, et un plan dessiné ;
  - un panier qui additionne et n'envoie rien (« Démonstration : rien n'a été envoyé. »).
- **Les images.** Photos Unsplash libres ; les huit pizzas et les ingrédients sont détourés sur le Mac (détection du
  sujet d'Apple Vision), puis nettoyés de leur assiette. Pas d'objet 3D ni de film : aucun crédit Meshy ou Kling
  dépensé, la permission donnée le 27 décembre valait pour les dix premiers sites.
- **L'accueil.** Une carte de plus, la première des démonstrations (`src/projets.js`, quatre images dans
  `public/sites/demos/`). Les trois réalisations gardent le même écart dans la rangée.
- **Les listes.** `demos/LISEZMOI.md` (onze sites, d'où vient celui-ci), `CLAUDE.md`, `TODO.md`,
  `demos/patatras/SOURCES.md` (auteur et page de chaque photo).

Vérifié : captures fixes sur ordinateur (1440 × 900) et téléphone (390 × 844), aucun débordement en largeur, aucune
erreur dans la console, les interactions jouées une à une (défilé, filtres, tailles, moitié-moitié, panier), la page
sans mouvement (`prefers-reduced-motion`) et sans JavaScript, puis dans le vrai Chrome. Pas vu sur un vrai
téléphone ni dans Safari.

## Difficultés rencontrées
- Le mot dicté était « filements » : défilements, ou filaments de fromage ?
- Les photos de pizza ont une assiette ou une planche dessous ; le détourage automatique la garde avec la pizza.
- Les fils de fromage, tracés d'abord le long du déplacement de la part, restaient collés au bord au lieu de
  traverser la fente.
- Les très grands noms débordaient ou restaient petits : leur largeur était mesurée sur la boîte, pas sur le mot.
- Une photo choisie pour « les mains dans la pâte » servait déjà à Forno Nero.
- Le premier nom envisagé ressemblait à celui d'un vrai restaurant de Toulouse.

## Comment elles ont été résolues
- Les deux lectures sont faites : un défilé de pizzas lié au défilement, et une partie entière où le fromage file.
  La question reste posée à Maximilien dans `TODO.md`.
- Après le détourage, un second passage ne garde au-delà d'un certain rayon que les points chauds (rouge nettement
  au-dessus du bleu) ou très sombres (le brûlé de la croûte) ; pour deux photos, une simple ellipse a mieux marché.
- Chaque fil part du bord de la part voisine et va vers la part tirée, à peu près d'équerre avec la fente, avec un
  léger biais et un ventre qui pend ; il s'amincit à mesure que la part s'éloigne.
- La largeur du mot est lue sur son texte (un `Range`), puis la taille est réglée pour qu'il tienne la largeur de
  l'écran, avec un plafond en hauteur.
- Photo remplacée par une autre, jamais utilisée sur le site.
- Nom changé pour « Pâtatras ! » ; recherche web faite le jour même, aucune pizzeria de ce nom trouvée (ce n'est pas
  une recherche de marque).
