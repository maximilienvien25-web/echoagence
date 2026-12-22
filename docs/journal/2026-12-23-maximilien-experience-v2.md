---
date: 2026-12-23
auteur: Maximilien
branche: maximilien/experience-v2
---
# Expérience : un récit qui se suit, une page qui avance seule, de nouveaux objets 3D

## Fait
Demande de Maximilien, en 17 points, sur `/experience/`.

- **Le récit.** Les textes qui décrivaient chaque écran sont remplacés par une phrase par écran, qui se suit d'un
  bout à l'autre (« Pour commencer, votre site se doit d'être celui que vos clients retiendront… »). Elle s'écrit
  lettre à lettre à vitesse fixe, quelle que soit la vitesse du défilement (`src/experience/recit.js`). Tous ces
  textes sont des propositions, à valider par Maximilien.
- **La page avance seule.** Il n'y a plus de défilement du navigateur : `src/experience/main.js` conduit la page.
  Sans geste du visiteur, elle avance à allure lente ; molette, doigt et clavier la poussent. Chaque écran (et
  chaque parfum, chaque plat, chaque étape du robot) est un arrêt : un grand coup de molette s'y arrête. La
  première fois qu'un écran est affiché en entier, on ne peut pas descendre pendant 2 s ; une fois vu, il ne
  retient plus. Si on remonte, la page repart d'où l'on est.
- **Le petit signe.** Quand il faut la souris (ou le doigt), une petite souris dessinée au trait apparaît avec un
  mot (« Passez sur la statue », « Faites tourner le verre »…) et s'efface dès qu'on s'en sert
  (`src/experience/geste.js`).
- **Points → smoothies** : la statue se défait plus lentement, la couleur arrive en halo.
- **Smoothies** : plus de flèches, plus de panier ni de fiche ; il reste le verre, les fruits et le nom du parfum
  derrière. Fruits scannés (fraise, myrtille, kiwi, banane), verre redessiné.
- **Photos → texte** : un curseur efface la phrase des photos, tape la suivante, puis elle s'allume mot à mot.
- **Texte → maison** : le point final de la dernière phrase grossit et devient la photo de la maison.
- **Bandeaux → tunnel** : le bandeau du milieu freine, un « o » vient au centre, on entre dedans : le tunnel est
  derrière.
- **Trait → table** : le trait s'ouvre en fente sur la table en 3D. La photo de paysage est supprimée.
- **Table → robot** : la lumière tombe, la caméra monte à la verticale, le bord de la table devient un cercle de
  lumière, et le robot est au milieu.
- **Objets 3D** : quatre plats scannés (pizza, bistecca, burger, tarte aux fruits) et un bras robotisé de 64
  pièces avec son mouvement. Anciens modèles retirés (croissant, gâteaux, poires, bras Panda).
- **Crédits** : les nouveaux objets sont sous licence CC BY 4.0, qui demande de citer les auteurs. Page
  `/experience/credits.html` (lien « Crédits » du dernier écran), liste complète dans `experience/SOURCES.md`.

## Difficultés rencontrées
- Un grand coup de molette de pavé tactile continue d'envoyer des impulsions pendant une seconde : elles faisaient
  sauter l'arrêt suivant dès la fin des 2 s.
- Les plats scannés restaient éclairés quand la lumière tombait : leurs matières ne réagissaient pas aux lampes.
- Vu d'en haut, le robot coupait le cercle, et la caméra le traversait en redescendant.
- Un trait blanc vertical traînait sur plusieurs écrans : le curseur de texte d'un écran caché.
- Sur téléphone, les fruits passaient derrière le verre, et la goutte recouvrait la phrase de la maison.
- La première fraise scannée avait des trous.

## Comment elles ont été résolues
- Après un arrêt tenu, les impulsions qui restent du même geste sont ignorées ; il faut un nouveau geste.
- Les matières des plats sont converties en matières éclairées au chargement.
- Le cercle prend le rayon réel du robot, mesuré au chargement ; la caméra descend en arc, de loin.
- Le curseur se cache par l'opacité et non par `visibility` (qui le laissait visible dans un écran caché).
- Sur écran étroit : fruits rangés au-dessus et au-dessous du verre, phrase de la maison en haut, goutte dessous.
- Fraise remplacée par un autre scan, complet.
- Vérifié : `npm test` (58) et `npm run build` ; captures fixes sur ordinateur (1440 × 810) et téléphone
  (390 × 844) de chaque écran et de chaque transition ; parcours complet dans le vrai Chrome sur Mac (départ,
  arrêts, molette, clavier, souris sur la statue, les photos, la maison, le verre et le robot) ; mouvement réduit.

## Reste à faire
- Maximilien doit valider les phrases du récit, les mots des bandeaux et les noms des plats.
- Pas vérifié sur Safari ni sur un vrai téléphone (seulement en émulation).
- Les textures des objets font 1024 px ; les originaux en 4k demandent un compte Sketchfab.
