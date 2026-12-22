---
date: 2026-12-22
auteur: Maximilien
branche: maximilien/film-accueil-60
---
# Accueil : le film passe de 24 à 60 images par seconde

## Fait
- Demande d'Emile (message du 22 décembre) : le film de l'accueil saccadait à 24 images par seconde.
- `public/heros/montagne.mp4` (1920 × 1080) et `public/heros/montagne-720.mp4` (1280 × 720) sont refaits à
  60 images par seconde. Même film, mêmes images, même image fixe (`montagne.jpg` n'a pas changé).
- Pas de nouveau film Kling : on repart du film Kling d'origine (10 s, 24 images par seconde) et on calcule les
  images intermédiaires (ffmpeg, filtre `minterpolate`, compensation de mouvement). Puis la boucle est refaite
  comme avant : les 2 dernières secondes fondues dans les 2 premières. La boucle dure 7,97 s (478 images) au
  lieu de 8,04 s.
- Encodage H.264 plus sage pour les décodeurs matériels : niveau 4.2 et 4 images de référence en 1080
  (l'ancien fichier en demandait 16), niveau 4.0 en 720.
- Poids : 1,91 Mo au lieu de 1,68 Mo (1080), 393 Ko au lieu de 331 Ko (720).
- `CLAUDE.md` et `TODO.md` mis à jour.

## Difficultés rencontrées
- Le calcul des images intermédiaires rend 598 images et non 600 : la boucle de 8 s pile ne tenait plus.
- Premier fondu de boucle avec le filtre `blend` : les images fondues sortaient un cran plus sombres que les
  autres (le filtre coupe les décimales au lieu d'arrondir), et son compteur d'images `N` commence à 1, pas à 0.
- Dans Chrome, compter les images affichées avec les rappels de `requestVideoFrameCallback` donne 55 par
  seconde : faux, des rappels sautent quand la page est occupée (la scène 3D tourne en même temps).

## Comment elles ont été résolues
- Boucle de 478 images : images 120 à 597 de la source, fondu sur les 118 dernières. La première image reste la
  même qu'avant (celle de l'image fixe).
- Fondu dosé sur le temps (`T`) et arrondi (`+0.5`). Mesuré sans perte : l'écart entre la dernière image de la
  boucle et la première (60,4 dB) est le même qu'entre deux images voisines du film (60,4 dB).
- Justesse du calcul d'images vérifiée à part : une image sur deux retirée du film d'origine, recalculée, puis
  comparée à la vraie (55,5 dB). Netteté mesurée image par image : pas de variation entre les images d'origine
  et les images calculées, donc pas de scintillement.
- Dans le vrai Chrome (Mac, écran 60 Hz), comptage avec `presentedFrames` : 1 016 images affichées sur 1 018 en
  17 s, soit 59,8 par seconde, deux tours de boucle sans à-coup, 1 image perdue au décodage.
- Captures de contrôle ordinateur et téléphone (`scripts/heros-captures.mjs`) : le film tourne, 1920 × 1080 sur
  ordinateur, 1280 × 720 sur téléphone, en pause hors de l'écran. `npm test` et `npm run build` passent.

## Reste à faire
- Emile : regarder l'accueil sur son ordinateur une fois en ligne. Si ça saccade encore, la cause n'est pas le
  nombre d'images par seconde (piste : le décodage vidéo de sa machine).
- Pas vérifié sur un vrai téléphone (Safari iPhone surtout).
