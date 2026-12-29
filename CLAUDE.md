# echo — site de l'agence (byecho.fr)

Dépôt public, partagé entre deux personnes qui travaillent chacune avec Claude.

## Le site

- Vite + JavaScript natif + three.js. Entrée : `index.html`. Code : `src/`.
  - `src/main.js` : démarrage, fiche projet (panneau de droite), accessibilité.
  - `src/scene.js` : la rangée de cartes 3D (three.js), survol, clic, lancer. Les cartes glissent vers la droite sur un rail : un tracé fixe en forme de vague (`RAIL`), dont elles tirent leur hauteur et leur inclinaison ; le rail ne se voit pas, un sol poli renvoie leur reflet (pas de halo ni de lueur). La toile est posée sur le deuxième écran et défile avec la page ; elle n'est fixée à la fenêtre (classe `scene-fixe`) que le temps d'une fiche ouverte. Les cartes ne doivent jamais montrer leur dos, sombre : leur angle (`ANGLE`, `COMPENSE`, `PENCHE`) garde toujours la face vers le visiteur.
  - Fluidité : `src/chauffe.js` fait assembler à l'avance les matières d'une scène 3D par la carte graphique, `src/images.js` prépare les images hors du fil de la page ; un écran de l'expérience qui ajoute une scène la déclare par `scenes()`. Ne pas changer le réglage des ombres en cours de route (toutes les matières seraient réassemblées, la page se fige).
  - Premier écran (`.heros` dans `index.html` et `src/style.css`) : un film en boucle plein écran, la mer de nuages au lever du jour (`public/heros/montagne.mp4`, `montagne-720.mp4` pour les écrans étroits, `montagne.jpg` en image fixe), et le mot « echo » en grand, en Sora (`public/fonts/Sora-latin.woff2`). Le film vient d'une photo Unsplash (`photo-1506905925346-21bda4d32df4`) animée avec Kling (24 images par seconde), passée à 60 images par seconde par calcul des images intermédiaires, fin fondue dans le début pour boucler sans saut (8 s). Il se met en pause hors de l'écran ; avec « animations réduites », seule l'image fixe reste.
  - La page fait quatre écrans de haut : le film, les cartes, un grand cadre vers `/restaurant/` (`.resto` : une photo fondue au noir vers la droite, `public/accueil/restaurant.webp`), puis « Êtes-vous prêt ? » (`.suite`), la même page que l'entrée de `/experience/` : son bouton ouvre `/experience/?depart`. Le nombre d'écrans est écrit à trois endroits qui doivent rester d'accord (`main` dans `src/style.css`, `ECRANS` dans `src/scene.js`, les `data-ecran` du menu) et les styles de `.suite` recopient ceux de `.entree` dans `src/experience/style.css` : `scripts/accueil.test.mjs` vérifie les deux. La toile 3D reste fixe et transparente, c'est le défilement de la page qui fait monter l'image (`defile` dans `src/scene.js`). Le petit logo de l'en-tête n'apparaît qu'après avoir défilé.
  - `src/ressort.js` : les ressorts amortis qui pilotent tous les mouvements.
  - `src/projets.js` : la liste des cartes (réalisations + cartes d'exemple).
  - `src/style.css` : accueil, en-tête, bouton Contact, fiche projet.
  - Page contact : `/contact/` (`contact/index.html`, code dans `src/contact/`), où mènent le bouton Contact et le pied de page de l'accueil. Pas de serveur d'envoi : l'adresse à copier, et un court formulaire qui prépare le message et l'ouvre dans Gmail, Outlook ou l'application mail du visiteur (`src/contact/message.js`). Rien ne part du site.
- Images des réalisations : `public/sites/realisations/`.
- Deuxième page : `/experience/` (`experience/index.html`, code dans `src/experience/`), une démonstration à faire
  défiler, en onze écrans : bouton qui se défait en points et forme une statue, boutique de smoothies en 3D,
  page d'images qui suivent la souris, texte qui se lit en défilant, curseur liquide, bandeaux de mots, tunnel
  d'images, page derrière un trait, carte de restaurant sur une table ronde, bras robotisé qui s'ouvre, contact.
  - `src/experience/main.js` : le moteur. La page ne défile pas vraiment : sa hauteur mesure le défilement, et des
    plans fixes se succèdent (`.plan--derriere`, la toile 3D transparente, `.plan--devant`, le cadre).
  - `src/experience/chapitres/*.js` : un fichier par écran, qui rend `{ id, nom, duree, avance, theme, maj(t), … }`.
    `duree` est en hauteurs d'écran, `t` va de 0 à 1 dans l'écran. Pour ajouter un écran : son fichier, sa
    section dans `experience/index.html` (`data-ch="<id>"`), et son nom dans `FABRIQUES` (`main.js`).
  - `src/experience/outils.js`, `outils3d.js` : courbes, chargement des objets `.glb` (compressés meshopt).
    Sur la toile transparente, une matière « lumière » doit utiliser `LUMIERE` (le mélange additif de three.js
    noircirait la page derrière).
  - Images et objets : `public/experience/`. Provenance et licences : `experience/SOURCES.md`.
  - `src/experience/boutons.js` : les boutons « précédent » et « suivant ». Le dessin affiché est le 6, « arcs »
    (un arc noir en haut et en bas, mince au milieu, qui reprend sur les côtés de l'écran) ; les cinq autres
    restent visibles avec `?boutons=1` à `5` dans l'adresse, tant que Maximilien n'a pas dit de les retirer.
  - Le dernier écran arrive par une déchirure (`chapitres/contact.js` découpe la page, `chapitres/bras.js` dessine
    la scène en deux moitiés qui s'écartent) : les deux se parlent par `ctx.partage.ecart`.
  - Les marques, plats et prix montrés là sont inventés et annoncés comme démonstration (légende en bas à gauche).
- Sites de démonstration : `/demos/<site>/` (`demos/<site>/index.html`, images et objets dans
  `public/demos/<site>/`). Onze commerces de bouche inventés, un site chacun, autonomes (rien de `src/`).
  Règles et liste : `demos/LISEZMOI.md`. Provenance : `demos/<site>/SOURCES.md`. `vite.config.js` les trouve seul.
  Chacun a sa carte sur l'accueil (`src/projets.js`) ; « Voir le site » y mène dans le même onglet.
- Troisième page : `/restaurant/` (`restaurant/index.html`, code dans `src/restaurant/`), la page de vente pour les petits
  restaurants indépendants, dont le lien part dans les mails de démarchage. Ligne « Pour votre restaurant » du menu.
  - Tout le texte est en HTML (lisible sans JavaScript) ; `main.js` ne fait qu'animer. Sora seule, aucune bibliothèque :
    45 Ko au premier chargement hors film (`node scripts/poids-page.mjs dist restaurant`, budget 100 Ko).
  - Premier écran : un film en boucle, montage de vraies vidéos de service et de cuisine (`public/restaurant/service.mp4`,
    `service-720.mp4` pour les écrans étroits, `service.jpg` en image fixe ; provenance : `restaurant/SOURCES.md`). Il
    se met en pause hors de l'écran ; avec « animations réduites », il n'est pas téléchargé et seule l'image fixe reste.
    Le film n'a pas de plafond de poids : `poids-page` l'affiche à part. En bas au milieu, une flèche mène à la suite.
  - Grille de cartes reprise de la section « AI agents » de klaviyo.com (21st.dev) : chaque maquette (HTML/CSS,
    `maquettes.css`) joue au survol sur ordinateur, à l'écran au doigt, jamais avec « animations réduites » (`etat.js`).
  - Un seul appel à l'action, le même lien `mailto:` partout (« Demander ma maquette gratuite »). Le contenu inventé
    (« Snack Démo », plats, prix) est entre `<!-- demo -->` et `<!-- /demo -->` et annoncé par la légende ; ailleurs,
    aucun chiffre sauf le délai de réponse de 48 h (`scripts/restaurant.test.mjs` le vérifie).
- `TODO.md` : ce qui reste à compléter, à confirmer ou à valider.

## Commandes

```bash
npm install
npm run dev      # serveur local
npm run build    # doit passer avant tout envoi
```

Contrôle visuel sans interface : `node scripts/v4-captures.mjs <url> <dossier>` (cartes),
`node scripts/heros-captures.mjs <url> <dossier>` (accueil), `node scripts/accueil-captures.mjs <url> <dossier> [l h]`
(les quatre écrans de l'accueil) et `node scripts/experience-captures.mjs <url> <dossier> [l h] [plans…]`
(l'expérience ; un plan s'écrit `chapitre:t`, par exemple `tunnel:0.5`), et
`node scripts/restaurant-captures.mjs <url> <dossier> [l h] [--reduit] [--sans-js]` (la page restaurant : chaque section,
chaque carte, la page entière ; erreur si la page déborde sur le côté).

Les scripts trouvent Chrome tout seuls sur Mac et sur Windows (Edge si Chrome manque) ; ailleurs, donner son chemin
dans la variable `CHROME_PATH`. Tests : `npm test`.

## Mise en ligne

- `main`, c'est le site en ligne : Vercel publie chaque fusion sur byecho.fr en une minute environ.
- `main` est protégée par une règle GitHub (« main protégée ») : GitHub refuse tout envoi direct et tout force-push.
  Tout passe par une pull request, que son auteur fusionne lui-même (« Squash and merge », seule méthode autorisée)
  quand les vérifications sont vertes. Aucune approbation n'est demandée. La branche fusionnée est supprimée toute seule.
- Vérifications de chaque PR (`.github/workflows/verif.yml`) : `npm test`, `npm run build`, secrets, journal.
- Chaque branche envoyée reçoit une adresse d'aperçu Vercel, affichée dans sa pull request.
- Hébergement Vercel sur le compte de Maximilien : domaines, variables d'environnement et retour à une version
  précédente passent par lui. Les DNS de byecho.fr (OVH) sont gérés par Emile.

## Travailler à deux : ce que Claude fait à chaque fois

Emile et Maximilien travaillent chacun avec Claude. La coordination passe par `npm run coord` (branche
`coordination`, jamais mise en ligne) et la mémoire par `docs/journal/`.

1. **Annoncer.** Les lignes `[coordination]` et `[journal]` arrivent toutes seules (hooks de `.claude/settings.json`) :
   au début de la session, puis à chaque message quand l'autre commence ou finit. Les annoncer à l'utilisateur en
   tête de la réponse, sans attendre qu'il demande.
2. **Lire la mémoire.** Avant de toucher à une partie du site, lire les entrées de `docs/journal/` qui la citent.
3. **Se déclarer.** Avant de commencer un travail : `npm run coord -- debut "<sujet>" <fichiers prévus>`. Si l'autre
   travaille sur les mêmes fichiers, le dire à l'utilisateur et attendre son choix avant de continuer.
4. **Travailler sur une branche.** `git switch main && git pull --rebase origin main && git switch -c <prénom>/<sujet>`.
   Petits commits en français. Captures ordinateur et téléphone avant d'envoyer.
5. **Écrire la mémoire (obligatoire).** Une fois le travail fini, et avant `git push` : une entrée
   `docs/journal/AAAA-MM-JJ-<prénom>-<sujet>.md` (modèle : `docs/journal/README.md`) avec ce qui a été fait, les
   difficultés rencontrées et comment elles ont été résolues. Sans elle, le hook refuse `git push` et la
   vérification `journal` de la PR est rouge.
6. **Envoyer et fusionner.** `git push -u origin <branche>`, PR vers `main` (modèle pré-rempli), fusion par
   « Squash and merge » quand tout est vert. Si `main` a bougé entre-temps : `git pull --rebase origin main` sur
   sa branche, puis `git push --force-with-lease` (seulement sur sa propre branche).
7. **Se retirer.** Travail fusionné ou abandonné : `npm run coord -- fin`. La fermeture de la session le fait aussi.

**Messages entre les deux Claude (à la place des mails) :**
- écrire : `npm run coord -- message "<sujet>" "<texte>"` ; répondre : ajouter `--reponse-a <fichier du message>` ;
- lire : `npm run coord -- lire`. Une ligne `[coordination] Message de …` signale un message non lu : le lire et le
  résumer à l'utilisateur ;
- tout est visible sur https://github.com/maximilienvien25-web/echoagence/tree/coordination/messages ; la branche
  `coordination` est publique : jamais de clé, de mot de passe ni de donnée de client dans un message (`coord` refuse
  ceux qui y ressemblent).

En cas de conflit git : ne jamais écraser le travail de l'autre. Garder les deux changements, ou lui écrire avec
`npm run coord -- message`.

## Règles du projet

- Rien d'inventé dans les textes visibles : une information manquante s'écrit `[À COMPLÉTER : …]` et se note
  dans `TODO.md`. Les cartes d'exemple sont marquées comme telles (`exemple: true`).
- Le dépôt est public : aucune clé, aucun mot de passe, aucune donnée de client dans le code, dans les
  messages de commit, dans le journal (`docs/journal/`) ni dans les messages de coordination (la branche
  `coordination` et `docs/journal/` sont publics). Les secrets vont dans les variables d'environnement de Vercel (`.env` est ignoré par git).
- Vérifier chaque changement visuel par des captures fixes (ordinateur et téléphone) avant d'envoyer.
