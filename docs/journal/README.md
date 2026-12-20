# Journal du projet

La mémoire partagée du site : chaque travail terminé y laisse une entrée, écrite par le Claude qui l'a fait.
Avant de toucher à une partie du site, lire les entrées qui la citent.

- Un fichier par travail : `docs/journal/AAAA-MM-JJ-<prénom>-<sujet>.md` (ex. `2026-12-19-emile-cooperation.md`).
  Deux personnes n'écrivent jamais dans le même fichier, donc jamais de conflit.
- L'entrée part dans la même pull request que le travail. Sans elle, `git push` est refusé par le hook de Claude
  et la vérification `journal` de GitHub est rouge.
- Rien d'inventé, aucune clé, aucune donnée de client : le dépôt est public.

## Modèle

```markdown
---
date: AAAA-MM-JJ
auteur: <prénom>
branche: <prénom>/<sujet>
---
# <Ce qui change pour le visiteur, en une phrase>

## Fait
- …

## Difficultés rencontrées
- … (ou « Aucune. »)

## Comment elles ont été résolues
- …

## Reste à faire
- … (ou « Rien. »)
```
