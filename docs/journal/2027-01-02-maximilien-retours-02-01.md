---
date: 2027-01-02
auteur: Maximilien
branche: maximilien/retours-02-01
---
# Retours du 2 janvier : départ de l'expérience d'un seul geste, boutons, pince animée, quatre plats neufs, carrousel de gauche à droite

## Fait
Retours de Maximilien du 2 janvier, onze points. Les deux captures vidéo qu'il cite ne me sont pas parvenues : tout
ce qui touche à la fluidité sur son iPhone est donc corrigé sur hypothèse, à confirmer par lui.

**Accueil**

- **« Le zoom au départ ».** Le titre montait et grossissait à l'arrivée (animation `leve`) : retirée, il est net dès
  la première image.
- **Fluidité au défilement, « petits rollbacks ».** Sur téléphone, la définition du carrousel changeait par paliers
  pendant le défilement : elle est maintenant fixée dès le départ (1,5 point d'image par point d'écran). `cadrer()` ne
  refait plus rien quand ni la taille ni la densité n'ont changé (la barre de Safari qui se replie le relançait), et
  `--fiche-haut` n'est réécrit que s'il change.
- **Glisser le carrousel sans gêner le défilement.** Le glissement ne se déclenche que si le doigt part nettement à
  l'horizontale (plus de 12 px et 1,6 fois plus large que haut). Un `pointercancel` rend au carrousel son allure
  d'avant, au lieu de le laisser arrêté.
- **Sens du carrousel.** Il défile de gauche à droite (`VITESSE = 0.14`), à la demande de Maximilien. **Attention :
  le 30 décembre, Emile l'avait mis de droite à gauche, à sa demande à lui. Les deux demandes se contredisent : à
  trancher entre eux.** La ligne sous les cartes suit : son repère avance vers la droite, le compteur monte.
- **Sections plus espacées.** Plus d'air sous le carrousel, autour de la carte restaurant (98svh, 90svh sur
  téléphone) et autour de « Êtes-vous prêt ? ».
- **« Commencer l'expérience ».** Le bouton ne menait qu'à l'écran d'entrée de l'expérience, avec un second bouton :
  d'où la page noire, le bouton qui revient et la seconde explosion. Il fond maintenant l'accueil au noir (0,32 s)
  puis ouvre `/experience/?depart`, qui part seule. Les scripts, la feuille de style et la statue de l'expérience
  sont préchargés dès que le bouton approche de l'écran.

**Expérience**

- **Départ direct** (`?depart`, classe `direct` posée dans le `<head>` avant tout dessin) : ni écran d'entrée ni
  bouton, un grain de lumière au centre le temps que le premier écran soit prêt, puis l'explosion de points part de
  ce grain. L'adresse est nettoyée (`replaceState`) : recharger la page redonne l'entrée ordinaire.
- **« Suivant » à la fin du texte.** Sur le premier écran, les boutons n'apparaissent qu'une fois la phrase
  entièrement écrite (environ 9 s après le départ), plus pendant que les points volent.
- **Bouton plus gros, tout le temps.** La pastille garde sa grande taille du début (58 à 68 px, mot « Suivant » en
  16 px) sur tous les écrans. Les textes et les consignes du bas sont remontés d'autant (`--bas-bouton`), l'icône
  de consigne est masquée sur petit écran.
- **Un appui, un écran.** Un appui pendant qu'un passage se joue était avalé, ou sautait un écran : il presse
  maintenant le passage en cours (1,9 fois l'allure permise) sans rien sauter. « Précédent » pressé juste quand la
  page repart seule ramène bien à l'écran d'avant, au lieu de seulement revenir sur l'écran en cours.
- **Statue plus aérée.** Statue plus petite et mieux placée, texte plus étroit et moins gros, des marges.
- **« De près, jusqu'au geste. »** La pince se ferme et se rouvre en continu (`GESTE`), vue de trois quarts et d'un
  peu haut, là où l'on voit ses deux doigts.
- **Tunnel → plats.** Plus de fondu au noir : la salle du restaurant se voit au bout du couloir d'images, on en
  débouche, la lumière monte et la table se lève dans le champ.
- **Quatre plats neufs**, téléchargés sur Sketchfab dans leur définition d'origine (CC BY 4.0, crédités dans
  `experience/SOURCES.md` et `/experience/credits.html`) : pizza, bistecca alla fiorentina, bol de penne, tarte au
  citron meringuée. Textures en 4096 px sur ordinateur, fichiers `-leger` en 2048 px ramenés à 1536 px sur
  téléphone. `burger.glb` est retiré.

## Difficultés rencontrées
- Les deux vidéos annoncées ne sont jamais arrivées : le « zoom au départ », les « rollbacks » et les boutons « à
  appuyer deux fois » sur l'accueil n'ont pas pu être reproduits, ni au simulateur iPhone ni dans Chrome.
- Le geste de la pince ne se voyait pas : de profil, un doigt cachait l'autre, et l'axe de serrage était pris dans le
  mauvais repère (la pince semblait s'allonger).
- La table apparaissait d'un coup à la sortie du tunnel.
- Le gros bouton poussait la consigne « Faites tourner le verre » sur le texte des smoothies (Safari, simulateur).
- En développement, le bouton d'entrée clignotait une image au départ direct.
- Le bol de ramen prévu était un modèle fait main aux textures pauvres ; le scan de la bistecca avait un matériau
  sans éclairage et le bol de pâtes un carré de table en bois sous lui.
- L'accélération d'un passage par un second appui était trop forte au premier essai : le tunnel défilait en moins
  d'une seconde.
- `node scripts/carrousel-controle.mjs` relève maintenant **3 croisements de cartes d'une à deux images** dans les
  scénarios de tirage au hasard (« tout à la fois »), contre aucun avant. Une carte relâchée rattrape une place qui
  avance désormais vers la droite : les réglages d'Emile avaient été faits pour l'autre sens.
- Dans le vrai Chrome, le pilote (la page qui repart seule après quelques secondes) rendait les vérifications à la
  main trompeuses : entre deux appuis, elle avait déjà changé d'écran.

## Comment elles ont été résolues
- Fluidité : les causes plausibles ont été retirées une à une (voir « Fait »). À confirmer sur l'iPhone de
  Maximilien ; s'il reste un défaut, il faudra ses vidéos.
- Pince : l'axe de serrage est gardé dans le repère de la pince elle-même, et la caméra vient de trois quarts.
- Table : elle part de plus bas (9 unités), la lumière d'ambiance part de presque rien.
- Bas d'écran : une seule variable (`--bas-bouton`) empile texte, consigne et pastille.
- Clignotement : `.direct .entree { visibility: hidden }` en ligne dans le `<head>`.
- Plats : le ramen est remplacé par le bol de penne ; normales lissées et matériau éclairé pour la bistecca, carré
  de table retiré sous les pâtes.
- Second appui : accélération ramenée de 3 à 1,9 fois l'allure, sans plancher. Mesuré : un passage pressé dure au
  moins 1,2 s, le tunnel 4,3 s au lieu de 11,3 s.
- Croisements du carrousel : **laissés tels quels**, pour ne pas dérégler le code d'Emile sans lui. Les scénarios
  dédiés (glisse, manette, lancers, survols, fiches) restent à zéro défaut. À reprendre avec lui une fois le sens
  tranché.
- Vérifications : mesures sans interface sur l'état du moteur (`P`, `but`, arrêts vus) plutôt qu'à l'œil, puis
  passage dans le vrai Chrome et dans Safari au simulateur iPhone. 107 tests passent, la construction aussi.
- Risque connu : les quatre plats pèsent plus lourd (environ 11 Mo sur ordinateur, 4 Mo sur téléphone) et occupent
  plus de mémoire graphique sur téléphone qu'avant.
