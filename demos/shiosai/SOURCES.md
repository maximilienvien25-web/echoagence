# Shiosai : provenance

Site de démonstration : le lieu, les plats, les prix et le téléphone sont inventés.

## Photos

Photos Unsplash (licence Unsplash : usage libre, y compris commercial), servies depuis `public/demos/shiosai/img/`
(une version 1800 px et une version `-900`).

| Fichier | Auteur | Page |
| --- | --- | --- |
| `img/geste.webp` | @harrisonchang | https://unsplash.com/fr/photos/un-chef-prepare-les-sushis-avec-soin-et-precision-FglvrLPBoEc |
| `img/decoupe.webp` | @blackieshoot | https://unsplash.com/fr/photos/une-personne-qui-decoupe-un-morceau-de-viande-sur-une-planche-a-decouper-qLBlMw35508 |
| `img/comptoir.webp` | @s_apshot | https://unsplash.com/fr/photos/comptoir-a-sushis-avec-petits-bols-et-etageres-en-bois-wCrSi4mSsxM |
| `img/pieces.webp` | auteur non renseigné dans la présélection | https://unsplash.com/fr/photos/une-variete-de-sushis-sur-une-assiette-noire-6ZLJkVvqcB4 |
| `img/planche.webp` | @hiraganakat | https://unsplash.com/fr/photos/bols-en-ceramique-noir-et-brun-sur-table-en-bois-marron-gg-FsJHmEdw |
| `img/bois.webp` | @hktram0311 | https://unsplash.com/fr/photos/sushi-au-thon-avec-gingembre-et-wasabi-sur-une-assiette-en-bois-Jm5uc0Z-5MQ |

Aucun visage reconnaissable n'est présenté comme celui du chef : les cadrages s'arrêtent aux mains.

## Objets 3D

`modeles/nigiri-saumon.glb` et `modeles/nigiri-thon.glb` : objets générés par echo (compressés meshopt, textures
webp), chargés après le premier affichage.

`img/nigiri-saumon.webp` et `img/nigiri-thon.webp` : images fixes de ces deux objets, photographiées depuis la page
elle-même (même cadrage que la scène 3D). Elles s'affichent avant le chargement de la 3D, sans JavaScript et si WebGL
manque.

## Polices

Google Fonts, licence SIL Open Font License, hébergées dans `public/demos/shiosai/fonts/` (aucun appel à Google) :

- Shippori Mincho (FONTDASU), graisses 400 et 500, sous-ensembles latin et latin étendu ; plus un sous-ensemble de
  dix-neuf caractères japonais en graisse 400 (`shippori-400-japonais.woff2` : 潮騒鮨おまかせ米魚手 et les chiffres
  一 à 十), demandé avec le paramètre `text=`.
- Zen Kaku Gothic New (Yoshimichi Ohira), graisses 400 et 500, sous-ensembles latin et latin étendu.

## Plan du comptoir

Dessiné à la main en SVG dans `index.html`.
