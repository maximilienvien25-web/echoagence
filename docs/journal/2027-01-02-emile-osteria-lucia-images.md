---
date: 2027-01-02
auteur: Emile
branche: emile/osteria-lucia-images
---
# Osteria Lucia : les photos relient les parties au lieu d'être posées dedans, et la page est plus claire

## Fait
Emile demande de mieux intégrer les images et les passages entre les parties, en gardant une esthétique sobre et claire.

- **Premier écran** : la photo rectangulaire laisse la place à la main seule, détourée. Elle entre par le coin de
  l'écran et ses tagliatelle descendent sur la partie suivante, juste au-dessus de l'assiette. Sur téléphone, la main
  vient d'abord et le nom « Lucia » est dessous.
- **Une photo à chaque changement de couleur** (`--couture` dans `style.css`) : la burrata entre les pâtes et la carte,
  le pétrissage entre la carte et la maison, la salle entre « Venir » et « Réserver ».
- **Moins de couleurs qui se coupent** : « La maison » passe du rouge au crème et se lit d'un trait avec « Venir » ; le
  pied de page passe du vert au rouge de « Réserver ». Quatre changements de couleur au lieu de six.
- Mêmes coins arrondis pour toutes les photos en cadre (`.cadre`), même lumière (photos éclaircies, bleus adoucis).
- Au défilement, l'assiette tourne un peu et les photos glissent dans leur cadre : en CSS seul (`animation-timeline`),
  rien avec « animations réduites » ni dans un navigateur qui ne connaît pas ces animations.
- Le tracé du spaghetto est refait pour la nouvelle mise en page, ordinateur et téléphone (`traces.js`).
- Le bouton « Réserver » fixe ne recouvre plus les liens du pied de page sur ordinateur. Le lien « Réserver » mène au
  titre du formulaire (`#reserver` est sur `.reserver-texte`), pas à la photo de la salle.
- Images de la carte d'accueil et de la planche refaites (`public/sites/demos/`, `public/sites/vignettes/`).

## Difficultés rencontrées
- Pas d'outil de détourage sur le PC.
- Le fil s'accroche aux boîtes des éléments : déplacer une photo le faisait passer sur des textes.
- `view()` ne marche pas dans un cadre en `overflow: hidden`.
- Entre 760 et 1180 px de large, la phrase du premier écran touchait la signature du fil, et la burrata couvrait la
  note des pâtes.

## Comment elles ont été résolues
- Contour de la main tracé à la main, puis transparence des bords calculée à partir des couleurs voisines. Le script
  n'est pas dans le dépôt : pour reprendre la main, partir de `main.webp`.
- Tracé réglé sur des captures « animations réduites », où le fil est dessiné en entier. Seules les images bougent au
  défilement, jamais les éléments `data-f`.
- `overflow: clip` pour les cadres.
- Mise en page à part sous 1100 px pour le premier écran, note des pâtes limitée en largeur.

## Reste à faire
- Regarder la page sur un vrai téléphone : vérifiée seulement par captures, dans Chrome.
