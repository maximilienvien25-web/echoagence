---
date: 2026-12-21
auteur: Emile
branche: emile/da-theme-aube
---
# Rien ne change pour le visiteur : la base de la direction artistique (thème Aube) est rangée dans `docs/da/`

## Fait
- `docs/da/theme-aube.css` : un thème au format shadcn / Tailwind 4, comme les thèmes de 21st.dev, en clair
  (`:root`) et en sombre (`.dark`). Couleurs tirées du site : noir, `#f5f5f7`, bleu de la mer de nuages `#1b2236`,
  pêche de l'aube `#f39a7b` prise dans la photo de l'accueil. Polices Sora (titres) et Mona Sans (texte).
- `docs/da/apercu.html` : boutons, badges, carte, formulaire, onglets et graphique rendus de jour et de nuit,
  avec le CSS à copier. Il charge les polices et la photo depuis `public/`.
- `docs/da/README.md` : la palette, les rôles des couleurs et les règles d'usage.

## Difficultés rencontrées
- Le dossier « partagés » demandé n'existait pas dans le dépôt.
- Une autre session travaillait dans le dossier principal (sur une autre branche).

## Comment elles ont été résolues
- Le thème va dans `docs/da/`, à côté du reste de la documentation commune.
- Travail dans un worktree séparé, tiré de `main`, pour ne pas toucher à la branche en cours de l'autre session.

## Reste à faire
- Rien pour le thème. Le site lui-même n'utilise ni Tailwind ni shadcn : le brancher sur ces variables serait un
  travail à part.
