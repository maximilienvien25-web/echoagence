---
date: 2026-12-20
auteur: Maximilien
branche: maximilien/hebergement-vercel
---
# Rien ne change pour le visiteur : qui gère l'hébergement, et premier essai de la coopération sur le Mac

## Fait
- Tâche 9 du plan `docs/plans/2026-12-19-cooperation-github.md`, choix B : l'hébergement Vercel reste sur le compte
  de Maximilien, les DNS de byecho.fr (OVH) restent gérés par Emile. Une ligne l'écrit dans `CLAUDE.md`,
  section « Mise en ligne ».
- La pull request de coopération (#1) a été relue puis fusionnée dans `main` par « Squash and merge ».
- Tâche 10, côté Mac : les commandes des hooks lancées à la main fonctionnent (`coord.mjs etat --hook --tout`
  annonce la présence d'Emile, `journal.mjs derniers 5` liste l'entrée du 19, `garde-push.mjs` laisse passer un
  envoi sans changement). `npm test` : 37 tests passent. `npm run coord -- debut` a bien noté la présence.
- Premier travail fait en suivant le nouveau parcours : présence, branche, entrée de journal, pull request.

## Difficultés rencontrées
- La commande `gh` n'est pas installée sur le Mac de Maximilien : impossible d'ouvrir ou de fusionner une pull
  request depuis le terminal.
- Tâche 8 : au moment de créer la règle sur `main`, GitHub demande au propriétaire de confirmer son identité par un
  code envoyé par mail. Claude ne peut pas le faire à sa place.
- Une session Claude Code lancée en ligne de commande (`claude -p`) n'était pas connectée : l'essai des hooks en
  vraie session n'a pas pu se faire par ce moyen.
- La présence est notée sous le nom git complet (« Vien Maximilien ») et non « Maximilien » : `coord.mjs` lit
  `git config user.name`.

## Comment elles ont été résolues
- Les pull requests s'ouvrent et se fusionnent sur le site GitHub, dans le navigateur.
- Le formulaire de la règle est rempli (PR obligatoire, 0 approbation, `verif`, `secrets`, `journal`, pas de
  force-push, pas de suppression) ; il reste à Maximilien de confirmer par mail puis de cliquer sur « Create ».
- L'essai en vraie session est lancé depuis l'application Claude, dans une session ouverte dans le dossier du projet ;
  son résultat n'est pas encore connu au moment d'écrire cette entrée.
- Le nom est laissé tel quel : la variable `COORD_NOM` existe, mais les hooks ne la reçoivent pas, et un nom
  différent entre la commande et les hooks ferait annoncer sa propre présence.

## Reste à faire
- Tâche 8 : confirmation par mail de Maximilien, création de la règle, puis réglage « squash seulement » et
  suppression automatique des branches fusionnées.
- Tâche 9 : vérifier sur le site de Vercel si l'offre gratuite convient à un site d'agence ; sinon, passer au choix A.
- Tâche 10 : noter le résultat de l'essai en vraie session ; étapes 2 et 3 (un travail complet d'Emile, un message dans chaque sens).
