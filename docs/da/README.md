# Direction artistique d'echo : thème Aube

La base commune de la DA d'echo. Toute nouvelle page, maquette ou composant part de ces couleurs, polices et formes.

- `theme-aube.css` : le thème au format shadcn / Tailwind 4, comme les thèmes de 21st.dev (`:root` = jour,
  `.dark` = nuit, puis `@theme inline`).
- `apercu.html` : les mêmes composants rendus de jour et de nuit, et le CSS à copier. L'ouvrir directement dans un
  navigateur depuis le dépôt (il charge les polices et la photo depuis `public/`).

## L'idée

La mer de nuages au lever du jour, celle du premier écran du site : le noir de la nuit, le blanc des nuages, le bleu
de la mer de nuages et la pêche de l'aube.

| Rôle | Jour | Nuit |
| --- | --- | --- |
| Fond | `#f5f5f7` | `#000000` |
| Texte | `#0c1220` | `#f5f5f7` |
| Carte | `#ffffff` | `#0c1220` |
| Bouton principal | `#0c1220`, texte `#f5f5f7` | `#f5f5f7`, texte `#000000` |
| Secondaire | `#e6e9f2` | `#1b2236` (mer de nuages) |
| Accent | `#ffe1d4`, texte `#6b2c16` | `#3a2420`, texte `#ffc9b3` |
| Anneau de focus | `#f39a7b` (aube) | `#f39a7b` |
| Graphiques | `#1b2236` `#3d4f7c` `#7f93c4` `#f39a7b` `#ffd0b8` | `#f5f5f7` `#b5c2e6` `#6f83b8` `#f39a7b` `#ffd0b8` |

## Règles

- **Polices** : Sora pour les titres et le mot « echo » (`--font-display`), Mona Sans pour le texte
  (`--font-sans`), Instrument Serif en appoint (`--font-serif`). Les trois sont déjà dans `public/fonts/`.
- **Formes** : rayon de 1,25 rem (`--radius`), boutons et badges en pastille (rayon plein).
- **Nuit d'abord** : le site est noir ; de nuit, le bouton principal est blanc à texte noir, comme le bouton Contact
  et le grand bouton vers `/experience/`.
- **L'aube reste rare** : la pêche sert à l'accent, au focus et aux deux dernières couleurs de graphique, pas aux
  grands aplats.
