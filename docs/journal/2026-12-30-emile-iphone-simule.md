---
date: 2026-12-30
auteur: emile
branche: emile/iphone-simule
---
# Rien ne change pour le visiteur : le site peut être regardé dans le Safari d'un iPhone simulé

## Fait
- `.github/workflows/iphone.yml` et `scripts/iphone-captures.mjs` : byecho.fr (ou un aperçu Vercel) s'ouvre dans le
  Safari d'un iPhone 17 simulé, sur une machine Mac de GitHub. Captures de l'écran entier, barres de Safari comprises,
  et `releve.json` (largeur qui dépasse, film choisi, page rechargée toute seule). À lancer à la main (onglet Actions).
- Vu le 30 décembre : accueil, contact, tous les sites, page restaurant, onze démos, neuf écrans de l'expérience.
  Rien ne dépasse, aucune erreur, aucune page rechargée toute seule.

## Difficultés rencontrées
- Défauts du site trouvés, pas corrigés ici :
  - page restaurant : Safari prend souvent `service.mp4` (7,4 Mo, large) au lieu de `service-portrait.mp4` (2 Mo) :
    cinq visites sur sept. La fenêtre répond pourtant bien à `(max-width: 760px)` au moment du relevé ;
  - expérience : le halo de la pastille « Suivant » devient un carré gris quand elle s'anime ;
  - expérience, smoothies : la phrase du bas passe sur le pied du verre et sur les fruits (714 points de haut
    seulement entre les barres de Safari).
- Safari neuf montre une bulle d'aide qui couvre la page.
- Le toucher de `safaridriver` ne produit pas de clic sur iOS 26 : on croyait le bouton « Commencer l'expérience » cassé.
- En sautant d'un écran à l'autre avec `?capture`, les barres de Safari prennent des couleurs qu'elles n'ont pas dans la
  vraie visite.
- GitHub manque souvent de Mac libres : le lancement est abandonné au bout de 15 minutes.

## Comment elles ont été résolues
- La bulle ne revient plus si Safari a chargé une page une première fois, puis a été fermé.
- Un bouton témoin, ajouté dans une page, ne reçoit pas de clic non plus : c'est l'outil. La partie « visite » donne donc
  le clic par la page.
- `macos-15` a été plus souvent libre que `macos-26`. Une partie abandonnée se relance avec « Re-run failed jobs ».

## Reste à faire
- Corriger les trois défauts ci-dessus.
- Relancer les cinq parties avec la version finale du script (elle n'a pas été relancée depuis son nettoyage).
- Un vrai iPhone reste nécessaire pour la mémoire (page qui se rechargeait en boucle), la fluidité et le toucher.
