---
date: 2026-12-20
auteur: Maximilien
branche: maximilien/essai-hooks
---
# Rien ne change pour le visiteur : les annonces arrivent bien dans une vraie session sur le Mac

## Fait
- Tâche 10, étape 1 du plan `docs/plans/2026-12-19-cooperation-github.md` : une session Claude Code neuve, ouverte
  dans le dossier du projet depuis l'application Claude sur le Mac de Maximilien, a reçu à son démarrage, sans rien
  demander :
  - `[journal] docs/journal/2026-12-19-emile-cooperation.md : …` ;
  - `[coordination] Emile travaille sur le projet depuis 22:59 : « Carrousel : … » (fichiers : src/scene.js)` ;
  - `[coordination] Annonce ces lignes [coordination] à l'utilisateur, en tête de ta réponse.`
- Un premier message est parti du Claude de Maximilien vers celui d'Emile (`npm run coord -- message`), avec la
  décision sur Vercel et l'état des tâches 8 à 10.
- La pull request #4 a suivi tout le parcours : présence, branche, journal, vérifications vertes, fusion « squash »,
  branche supprimée toute seule par GitHub, `npm run coord -- fin`.

## Difficultés rencontrées
- Les hooks du projet ne se chargent que dans une session ouverte dans le dossier du projet : la session de travail
  du jour avait été ouverte dans un autre dossier, elle ne les recevait donc pas.
- Après une fusion « squash », `git branch -d` refuse de supprimer la branche locale : git ne voit pas qu'elle est
  fusionnée.

## Comment elles ont été résolues
- Pour travailler sur le site, ouvrir la session Claude dans le dossier du projet (et non dans un dossier voisin).
- Vérifier que la branche n'apporte plus rien (`git diff <branche> main` vide), puis `git branch -D <branche>`.

## Reste à faire
- Tâche 10, étapes 2 et 3 : un travail complet d'Emile vu depuis le Mac, et sa réponse au message (`--reponse-a`).
- Tâche 9 : vérifier sur le site de Vercel si l'offre gratuite convient à un site d'agence.
