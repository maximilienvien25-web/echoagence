# osteria-lucia : provenance de ce qui vient d’ailleurs

Tout le reste (textes, carte, prix, dessins des pâtes, fourchette, fil) est écrit ou dessiné pour cette démonstration. Le lieu n’existe pas.

## Photos

Photos Unsplash (licence Unsplash : usage libre, y compris commercial), prises dans les planches présélectionnées avec `captures/outils/photos.mjs`. Aucune ne montre un visage, aucune n’est présentée comme la cheffe.

| Fichiers | Auteur | Page | Retouche |
| --- | --- | --- | --- |
| `img/heros.webp`, `img/heros-900.webp` | @giusiborrasi | https://unsplash.com/fr/photos/une-personne-tenant-une-ficelle-dans-sa-main-c-eipLL9dac | réduite à 1100 px de large |
| `img/assiette.webp`, `img/assiette-600.webp` | non renseigné dans la planche (à relever sur la page) | https://unsplash.com/fr/photos/un-bol-de-pates-iZQPLaerwos | recadrée au carré sur l’assiette, 1000 px et 600 px ; détourée en rond par CSS |
| `img/burrata.webp` | @jetts014 | https://unsplash.com/fr/photos/burrata-aux-tomates-et-basilic-kkAW965TiPk | recadrée, 900 px de large |
| `img/petrir.webp`, `img/petrir-900.webp` | @aldwardcv31 | https://unsplash.com/fr/photos/une-personne-petrissant-de-la-pate-sur-une-table-bPqMD7uSrJg | réduite à 1100 px de large |
| `img/salle.webp`, `img/salle-900.webp` | non renseigné dans la planche (à relever sur la page) | https://unsplash.com/fr/photos/chaise-en-bois-marron-a-cote-de-la-table-FvgjdZ3hjkk | aucune |
| `img/nids-900.webp` | @animavisual | https://unsplash.com/fr/photos/personne-tenant-un-baton-en-bois-brun-RAw5_TwkaBI | seule la variante 900 px est gardée |

Les retouches (recadrage, taille, conversion webp) sont faites avec ffmpeg. Pas d’image générée.

## Polices

Servies depuis `public/demos/osteria-lucia/fonts/`, sans appel à un tiers.

| Fichier | Police | Origine | Licence |
| --- | --- | --- | --- |
| `fonts/Fraunces-latin.woff2` | Fraunces, variable (opsz, wght, SOFT, WONK), romain, sous-ensemble latin | Google Fonts, v40 | SIL Open Font License 1.1 |
| `fonts/Fraunces-italique-latin.woff2` | Fraunces, variable, italique, sous-ensemble latin | Google Fonts, v40 | SIL Open Font License 1.1 |
| `fonts/InstrumentSans-latin.woff2` | Instrument Sans, variable, sous-ensemble latin | Google Fonts, v4 | SIL Open Font License 1.1 |

## Code

Aucune bibliothèque : le fil (`fil.js`, `traces.js`) est écrit pour cette page.
