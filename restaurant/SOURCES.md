# Provenance des images de /restaurant/

Le film du premier écran (`public/restaurant/service.mp4`, `service-720.mp4` pour les écrans étroits, `service.jpg`
en image fixe) est un montage de vraies vidéos filmées, libres d'usage commercial sans mention de l'auteur. Montage
du 21 décembre 2026 (fondus enchaînés, léger ralenti, couleurs réchauffées), sans son. Ordre des plans : la
femme à la tablette, le flambé, la pizza servie, le plateau, le wok, la borne de commande, la pizza sur la table.

| Plan | Source | Licence |
| --- | --- | --- |
| Pizza servie en terrasse | Mixkit, « Waiter serving a pizza at a table », https://mixkit.co/free-stock-video/waiter-serving-a-pizza-at-a-table-44008/ | Mixkit Stock Video Free License |
| Plateau de mini-burgers et pizza servi | Pexels, Denys Gromov, https://www.pexels.com/video/close-up-waiter-hands-carrying-food-5820011/ | Licence Pexels |
| Cuisinier au wok, flammes | Pixabay, https://pixabay.com/videos/chef-cook-cooking-food-restaurant-211183/ | Pixabay Content License |
| Flambé en cuisine | Pixabay, https://pixabay.com/videos/cooking-kitchen-flame-fire-flamb%C3%A9-33437/ | Pixabay Content License |
| Borne de commande sur un comptoir | Pexels, Musab Alzain, https://www.pexels.com/video/interactive-tablet-ordering-at-modern-bar-37133173/ | Licence Pexels |
| Femme avec une tablette dans un café | Pixabay, https://pixabay.com/videos/woman-tablet-technology-cafe-work-202277/ | Pixabay Content License |

Retenus au départ mais absents du montage : le burger (Pixabay, https://pixabay.com/videos/hamburger-burger-beef-beef-patty-36007/)
et les brochettes de kebab (Pixabay, https://pixabay.com/videos/kebab-turkish-cuisine-meat-grill-95386/), retirées
le 21 décembre à la demande d'Emile.

## Images et films tirés des sites de démonstration

Rien n'est retouché à la main : tout se refait avec les scripts, `npm run dev` lancé à côté.

| Fichier (`public/restaurant/`) | D'où il vient | Pour le refaire |
| --- | --- | --- |
| `service-portrait.mp4` | le film ci-dessus, chaque plan recadré en 3:4 autour de son sujet, pour les téléphones | `bash scripts/restaurant-film-portrait.sh public/restaurant/service.mp4 public/restaurant/service-portrait.mp4` |
| `vitrine/gros-bun.webp`, `vitrine/osteria-lucia.webp` | premier écran de ces deux sites sur un téléphone (images : `demos/<site>/SOURCES.md`) | `node scripts/restaurant-images.mjs <url>` |
| `vitrine/beit-mezze.webp` | premier écran de la maquette d'echo https://beit-mezze-maquette.netlify.app, restaurant fictif | même commande |
| `apres.webp` | premier écran de Gros Bun sur un ordinateur | même commande |
| `avant.webp`, `avant-mobile.webp` | un « Gros Bun mal fait », dessiné exprès (`scripts/restaurant-avant.html`) avec deux photos de Gros Bun | même commande |
| `partage.jpg` | les trois captures ci-dessus et le titre, pour les liens partagés | même commande |
| `burger-tour.mp4`, `burger-tour.webp` | le burger 3D de Gros Bun, généré pour echo avec Meshy, filmé sur un tour | `node scripts/restaurant-burger.mjs <url>` |

La page montre aussi `public/demos/gros-bun/img/plaque-900.webp` et `public/accueil/restaurant-900.webp` : provenance
dans `demos/gros-bun/SOURCES.md` et dans `TODO.md` (« Section « restaurants » de l'accueil »).
