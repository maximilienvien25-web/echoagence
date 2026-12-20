---
date: 2026-12-19
auteur: Emile
branche: emile/cooperation
---
# Rien ne change pour le visiteur : nouvelle façon de travailler à deux

## Fait
- Les scripts de captures fonctionnent sous Windows (`scripts/chrome.mjs`).
- Le journal `docs/journal/` : une entrée par travail terminé, vérifiée par `scripts/journal.mjs`.
- La présence et les messages entre les deux Claude : `npm run coord`, sur la branche `coordination`.
- Les hooks Claude Code partagés (`.claude/settings.json`) : annonces automatiques, refus de `git push` sans entrée de journal.
- Les vérifications GitHub de chaque PR (`.github/workflows/verif.yml`) : tests, build, secrets, journal.
- Le mode d'emploi dans `CLAUDE.md` et le modèle de pull request.
- Corrections de robustesse après relecture : le refus de `git push` couvre aussi `git -C … push`, `git -c … push` et la branche `coordination` ; le journal accepte les noms accentués et exige une entrée ajoutée avec ses trois titres ; la coordination ne demande plus d'identifiants en hook, ne retire pas la présence sur `/clear`, tolère les fichiers JSON abîmés, renvoie un commit resté local et refuse les messages qui ressemblent à un secret.

## Difficultés rencontrées
- Les 15 scripts de captures avaient le chemin de Chrome sur Mac écrit en dur : captures impossibles sous Windows.
- Sous Git Bash (Windows), une recherche commençant par « / » (`git grep "/Applications/…"`) est transformée en chemin Windows et ne trouve rien.
- Premier essai de la coordination : la copie de test n'avait pas d'identité git (`user.name`, `user.email`), le commit de présence a été refusé et le dossier caché `.coord` est resté dans un état qui bloquait toutes les commandes suivantes.
- Sans `user.name` configuré, le hook de Claude pouvait planter à chaque message.
- La relecture a montré que, si `.coord` était abîmé (sans `.git`), le nettoyage automatique aurait pu s'appliquer aux fichiers du site et effacer du travail non commité.
- Les hooks Claude Code n'ont pu être vérifiés que par simulation (commandes lancées à la main, faux appels JSON).
- Vercel construisait la branche `coordination` à chaque présence ou message, et chaque build échouait : le réglage mis dans le `vercel.json` de `main` ne s'appliquait pas, Vercel lit celui du commit construit.
- À l'ouverture de la PR, la vérification `secrets` (gitleaks) a échoué sur la fausse clé AWS écrite dans un test du détecteur de secrets.

## Comment elles ont été résolues
- `trouverChrome()` dans `scripts/chrome.mjs` : Chrome, sinon Edge sous Windows, ou la variable `CHROME_PATH`.
- Rechercher sans la barre de début (« Google Chrome.app »).
- `coord.mjs` remet `.coord` propre tout seul avant chaque opération, annule un envoi raté et affiche un message qui dit de régler `git config user.email`.
- Le nom est lu à l'intérieur de la gestion d'erreur : en mode hook, la coordination affiche « injoignable » et ne bloque jamais Claude.
- Garde-fou : rien n'est nettoyé si `.coord` n'est pas un vrai worktree git ; message « le dossier .coord est abîmé : supprimez-le ».
- Vérification en vraie session prévue à la tâche 10, avec Maximilien.
- Un `vercel.json` qui coupe les builds est posé sur la branche `coordination` elle-même.
- Le test assemble la fausse clé en deux morceaux, et `.gitleaksignore` ignore l'ancien commit qui la contenait.

## Reste à faire
- Tâche 8 de `docs/plans/2026-12-19-cooperation-github.md` : protection de `main` (Maximilien).
- Tâche 9 : accès à Vercel (Maximilien).
- Tâche 10 : vérification des hooks en vraie session, à deux.
- Les scripts vidéo (`captures.mjs`, `video-page.mjs`, `plans.mjs`) ont encore un chemin ffmpeg sur le Mac de Maximilien (`FFMPEG_DIR`).
