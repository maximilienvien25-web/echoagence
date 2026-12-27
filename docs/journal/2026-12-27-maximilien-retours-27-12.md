---
date: 2026-12-27
auteur: Maximilien
branche: maximilien/retours-27-12
---
# Retours du 27 décembre : fruits refaits, table dressée, déchirure finale, accueil et page contact

## Fait
Demande de Maximilien, sur l'expérience et sur l'accueil.

Expérience (`/experience/`) :

- **Fruits et verres.** Les fruits scannés « n'avaient pas l'air bons ». Fraise, banane, myrtille, kiwi coupé et les
  quatre verres de smoothie sont refaits : une image de référence par objet (ChatGPT, fond uni, lumière de studio),
  passée dans Meshy (image vers 3D), puis allégée pour le web. Le verre dessiné dans le code ne sert plus que de
  secours si un modèle ne se charge pas. Une phrase sous le verre : « Mettez l'eau à la bouche de vos clients, rien
  qu'en leur montrant vos produits. » (à valider).
- **Maison.** Sous la goutte, on ne voit plus un plan bleu calculé mais le gros œuvre de la maison (dalles, poteaux,
  poutres, fondations) : une image faite avec ChatGPT à partir de la photo, au même cadrage
  (`public/experience/maison-structure.webp`).
- **Bandeaux de mots.** Vitesse constante et lente, plus de poussée ni d'inclinaison selon le défilement ; le
  bandeau du milieu freine en douceur jusqu'à un « o » (il y en a maintenant trois par copie, donc toujours un
  proche).
- **Plats.** La table n'est plus seule dans le noir : une salle de restaurant, le soir, floue, derrière elle
  (image ChatGPT), et la table est dressée (bougies sur un plateau de laiton, verres de vin, serviettes, couverts,
  dessinés dans le code). La caméra est un peu plus basse pour laisser voir la salle.
- **Robot.** Au repos il se balance un peu sur lui-même. À la fin il fait un tour complet en bougeant le bras, la
  caméra vient au-dessus de la pince, la pince s'ouvre, et l'écran se déchire à cet endroit : dessous, « Faites
  vivre votre site. ». La déchirure est une ligne brisée (pas un trait droit), avec une frange claire de papier.
- **Boutons précédent / suivant.** Cinq dessins, faits et essayables, mais aucun sur le site tant que Maximilien
  n'a pas choisi : `/experience/?boutons=1` (ronds), `2` (bords de l'écran), `3` (grands mots), `4` (rail à
  droite), `5` (touches de clavier). Une petite barre en haut permet de passer de l'un à l'autre.

Accueil et contact :

- Le grand bouton blanc « Vivre l'expérience » est retiré : le dernier écran de l'accueil est directement
  « Êtes-vous prêt ? », et son bouton démarre l'expérience (`/experience/?depart`).
- Un écran « restaurant » entre les cartes et l'expérience : un grand cadre, une photo de salle fondue au noir vers
  la droite, « Voir ce que nous pouvons faire pour votre restaurant », qui mène à `/restaurant/`.
- Cartes : plus grandes, elles vont vers la droite et suivent un vrai rail en forme de vague (une tige de métal),
  tranche biseautée, reflet dans le sol.
- Page `/contact/` : l'adresse à copier et un court formulaire qui prépare le message et l'ouvre dans Gmail,
  Outlook ou l'application mail du visiteur. Rien n'est envoyé par le site.

Crédits et sources mis à jour (`experience/credits.html`, `experience/SOURCES.md`) : les scans de fruits ne sont
plus utilisés, les images et objets générés sont notés.

## Difficultés rencontrées
- Le kiwi de Meshy est très dense (3 millions de triangles, le duvet est modelé). Réduit par simplification, sa
  peau devenait froissée et brillante, et des éclats de peau apparaissaient dans la chair.
- La pince du robot ne pointait pas vers la caméra à la fin du tour : l'angle était calculé depuis la position de
  la pince, alors que le bras, tendu, part de côté. Et « ouvrir la pince » en écartant ses pièces de leur centre
  ne se voyait pas : une même pièce porte les deux doigts.
- Le verre de Meshy, plus grand que l'ancien, passait sur la phrase du bas ; sur téléphone, des fruits passaient
  devant elle.
- Les halos des bougies, en matière transparente ordinaire, devenaient des disques sombres quand la salle
  s'éteint, et les verres à vin restaient visibles dans le noir.
- Sur l'accueil, avec three.js 0.186, l'intensité de l'environnement se règle sur la scène et non plus sur la
  matière : les tranches de métal des cartes restaient ternes.
- Sur téléphone, la photo du cadre « restaurant » était cadrée sur le noir.

## Comment elles ont été résolues
- Kiwi : refait dans Blender, en arrière-plan. Nouvelle surface lisse (voxels, lissage, 14 000 triangles),
  nouvelles UV, et la couleur du modèle d'origine recuite dessus. Le fichier passe de 1,4 Mo à 245 Ko et la chair
  est nette.
- Pince : sa direction est mesurée (du poignet vers les doigts) et c'est elle qu'on tourne vers la caméra. Pour
  l'ouvrir, on étire ses pièces en travers de son axe, dans le repère de la scène : les deux doigts s'écartent.
- Verre : la caméra vise plus bas sur grand écran et le verre est un peu plus petit, la phrase passe dessous. Sur
  téléphone, les fruits qui tomberaient dans la bande de la phrase sont renvoyés en haut.
- Bougies et verres : halos en matière « lumière » (`LUMIERE`), et l'opacité des verres suit l'extinction de la
  salle.
- Accueil : `scene.environmentIntensity`, et un recadrage de la photo propre aux écrans étroits.

## Reste à faire
- Maximilien choisit un des cinq boutons ; on ne garde que celui-là, sans paramètre.
- Textes à valider : la phrase des smoothies, celle de la maison, celle du cadre « restaurant », ceux de la page
  contact.
- Pas vérifié : Safari, de vrais téléphones, l'ouverture réelle de Gmail et d'Outlook depuis la page contact.
