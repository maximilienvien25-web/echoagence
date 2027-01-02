# echo — site de l'agence (byecho.fr)

Dépôt public, partagé entre deux personnes qui travaillent chacune avec Claude.

## Le site

- Vite + JavaScript natif + three.js. Entrée : `index.html`. Code : `src/`.
  - `src/main.js` : démarrage, fiche projet (panneau de droite), accessibilité.
  - `src/scene.js` : la rangée de cartes 3D (three.js), survol, clic, lancer. Les cartes glissent vers la gauche sur un rail : un tracé fixe en forme de vague (`RAIL`), dont elles tirent leur hauteur et leur inclinaison ; le rail ne se voit pas, un sol poli renvoie leur reflet (pas de halo ni de lueur). La toile est posée sur le deuxième écran et défile avec la page ; elle n'est fixée à la fenêtre (classe `scene-fixe`) que le temps d'une fiche ouverte. Les cartes ne doivent jamais montrer leur dos, sombre : leur angle (`ANGLE`, `COMPENSE`, `PENCHE`) garde toujours la face vers le visiteur.
  - Fluidité : `src/chauffe.js` fait assembler à l'avance les matières d'une scène 3D par la carte graphique, `src/images.js` prépare les images hors du fil de la page ; un écran de l'expérience qui ajoute une scène la déclare par `scenes()`. Ne pas changer le réglage des ombres en cours de route (toutes les matières seraient réassemblées, la page se fige). Les cartes de l'accueil n'arrivent qu'une fois tout préparé (`preparer` dans `src/scene.js`) : une matière ajoutée là doit y passer, premier dessin compris (`premierDessin`), et prendre `MELANGE` (une seule matière, opaque ou transparente). Le décor qui se reflète sur leurs tranches est un fichier calculé d'avance (`public/accueil/decor-cartes.bin`, `node scripts/decor-cartes.mjs`, à refaire si three.js change de version et que les tranches s'abîment) : le calculer chez le visiteur figeait la page. Mesurer : `node scripts/carrousel-mesures.mjs <url>` contre le site construit.
  - Carte choisie (survolée ou ouverte) : elle devient mate (`mate` dans `src/scene.js`). Le vernis, le reflet et la lumière de la face (`FACE`) s'éteignent, et l'image du site paraît telle quelle ; la tranche se brosse (`TRANCHE`). Le vernis ne descend jamais à 0 : three.js assemblerait une autre matière et la page se figerait.
  - Mouvement des cartes : la rangée les emporte d'un bloc (jamais un ressort par carte pour suivre la rangée : à grande vitesse l'écran se vidait) ; leurs voisines s'écartent selon leur vraie forme (`ecarter`) ; une carte sort de la rangée et y rentre en coulissant dans son plan (`TIROIR`). Après tout changement là-dessus : `node scripts/carrousel-controle.mjs <url> [l h]` (quelques secondes ; erreur si l'écran se vide, si une carte saute ou si deux cartes se traversent), sur ordinateur et sur téléphone.
  - Premier écran (`.heros` dans `index.html` et `src/style.css`) : la mer de nuages au lever du jour et le mot « echo » en grand, en Sora (`public/fonts/Sora-latin.woff2`). Sur un grand écran, un film en boucle (`public/heros/montagne.mp4`), que `src/main.js` charge après coup et montre par-dessus son image de départ (`montagne.jpg`). Sur téléphone, pas de film (il coûtait en fluidité) : une photo en haute définition, cadrée en hauteur (`montagne-portrait.webp`, 1800 × 2400, et `-1080`), ou en large pour un téléphone couché (`montagne-paysage.webp`). Tout vient de la même photo Unsplash (`photo-1506905925346-21bda4d32df4`) ; le film l'anime avec Kling (24 images par seconde), passé à 60 images par seconde par calcul des images intermédiaires, fin fondue dans le début pour boucler sans saut (8 s). Il se met en pause hors de l'écran ; avec « animations réduites », seule l'image reste. L'image ne bouge pas à l'arrivée (un recul, à l'origine, donnait un zoom saccadé quand on défilait tout de suite).
  - Sous le film, les parties se suivent dans la page, sans hauteur fixe : les cartes (leur toile commence avant la fin du premier écran, là où le dit `--y-cartes` dans `src/style.css`, pour ne pas laisser de vide noir), la ligne des cartes et « Voir tous les sites » (`.rangee`), un grand cadre vers `/restaurant/` (`.resto` : une photo fondue au noir vers la droite, `public/accueil/restaurant.webp`), puis « Êtes-vous prêt ? » (`.suite`), les mêmes mots et les mêmes tailles que l'entrée de `/experience/` : son bouton ouvre `/experience/?depart`. `src/scene.js` lit dans la page où est sa toile ; le menu et le pied de page mènent aux parties par `data-vers` (`PARTIES` dans `src/main.js`) ; les styles de `.suite` recopient ceux de `.entree` dans `src/experience/style.css` : `scripts/accueil.test.mjs` vérifie le tout. Le petit logo de l'en-tête n'apparaît qu'après avoir défilé, avec un fondu noir derrière lui et Contact (`.voile-haut`) pour que rien ne s'y mêle.
  - La ligne sous les cartes (`.ligne`, `src/main.js`) : un cran par site, un curseur qui avance avec la rangée, le nom du site au milieu et son rang. Tirer le curseur, cliquer la ligne ou les flèches du clavier font défiler la rangée (`glisser`, `cran` dans `src/scene.js`). Comme une barre de défilement : la rangée part vers la gauche, le curseur avance vers la droite. Le curseur se déplace par `translate` et sa lueur ne fait que paraître : ni mise en page ni peinture pendant qu'on le tire.
  - Tous les sites côte à côte : `/tous-les-sites/` (`tous-les-sites/index.html`, code dans `src/tous/`), une planche de vignettes faite à partir de `src/projets.js`. Chaque carte y a sa vignette, `public/sites/vignettes/<id>.webp` : le haut de sa capture, en 960 × 600 (avec ffmpeg : `-vf "crop=iw:iw*10/16:0:0,scale=960:600"`). Une carte de plus = une vignette de plus, sinon `npm test` échoue.
  - `src/ressort.js` : les ressorts amortis qui pilotent tous les mouvements.
  - `src/projets.js` : la liste des cartes (réalisations + cartes d'exemple).
  - `src/style.css` : accueil, en-tête, bouton Contact, fiche projet.
  - Page contact : `/contact/` (`contact/index.html`, code dans `src/contact/`), où mènent le bouton Contact et le pied de page de l'accueil. Le visiteur écrit son message et la page l'envoie : `POST /api/contact` (`api/contact.js`, une fonction Vercel qui le transmet par mail avec Resend). Rien de secret dans le dépôt : la fonction lit trois variables d'environnement de Vercel (`RESEND_API_KEY`, `CONTACT_VERS`, `CONTACT_DE`) ; tant qu'une manque, ou si l'envoi échoue, la page propose d'ouvrir le message déjà rempli dans Gmail, Outlook ou l'application mail du visiteur, ou de le copier (`src/contact/message.js`). Le fond est un motif d'ondes qui partent du point final du titre (`src/contact/ondes.js`). Tests : `scripts/contact.test.mjs`.
- Images des réalisations : `public/sites/realisations/`.
- Deuxième page : `/experience/` (`experience/index.html`, code dans `src/experience/`), une démonstration en neuf
  écrans : bouton qui se défait en points et forme une statue, boutique de smoothies en 3D, page d'images qui
  suivent la souris, curseur liquide (une maison, et dessous son plan d'architecte), bandeaux de mots, tunnel
  d'images, carte de restaurant sur une table ronde, bras robotisé qui s'ouvre, contact.
  - `src/experience/main.js` : le moteur. La page ne défile pas : des plans fixes se succèdent (`.plan--derriere`,
    la toile 3D transparente, `.plan--devant`, le cadre), et on passe d'un écran à l'autre avec les boutons
    « précédent » et « suivant » ou les flèches du clavier, jamais avec la molette ni le doigt (Maximilien,
    29 décembre). Sur téléphone et tablette (`LEGER` dans `outils3d.js`), les écrans se chargent au fur et à mesure
    (celui où l'on est et les deux suivants) et les images des objets 3D sont réduites : tout charger d'un coup
    demandait plus de 400 Mo à la carte graphique, et le téléphone rechargeait la page en boucle.
  - `src/experience/chapitres/*.js` : un fichier par écran, qui rend `{ id, nom, duree, avance, theme, maj(t), … }`.
    `duree` est en hauteurs d'écran, `t` va de 0 à 1 dans l'écran. Pour ajouter un écran : son fichier, sa
    section dans `experience/index.html` (`data-ch="<id>"`), et son nom dans `FABRIQUES` (`main.js`).
  - `src/experience/outils.js`, `outils3d.js` : courbes, chargement des objets `.glb` (compressés meshopt).
    Sur la toile transparente, une matière « lumière » doit utiliser `LUMIERE` (le mélange additif de three.js
    noircirait la page derrière).
  - Images et objets : `public/experience/`. Provenance et licences : `experience/SOURCES.md`.
  - `src/experience/boutons.js` : les boutons « précédent » et « suivant », des arcs (un arc noir en haut et en
    bas, mince au milieu, qui reprend sur les côtés de l'écran). Tant que le visiteur ne s'est pas servi du bouton
    du bas, il est bien plus visible (pastille blanche et mot « Suivant ») ; ensuite il redevient discret.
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
  - La page reste noire, la couleur vient des sites de démonstration : film, vitrine, ce qui coûte des clients, cinq
    bénéfices, fin. Toutes les parties partagent le même bord (`--bord` dans `style.css`).
  - Premier écran : un film en boucle, montage de vraies vidéos de service et de cuisine (`public/restaurant/service.mp4`,
    `service-portrait.mp4` pour un téléphone tenu droit, `service-720.mp4` pour un petit écran couché, `service.jpg` en
    image fixe ; provenance : `restaurant/SOURCES.md`). Le texte est en bas pour laisser voir le film ; un gros
    bouton blanc « Continuer » dit de descendre. `main.js` choisit la source du film (`sourcePour`) : Safari se trompe.
    Au téléphone, l'en-tête se range quand on descend (`.range`). Le film se
    met en pause hors de l'écran ; avec « animations réduites », il n'est pas téléchargé et seule l'image fixe reste.
    `poids-page` compte à part les films (sans plafond) et les images `loading="lazy"` (700 Ko au plus).
  - Vitrine : captures de Gros Bun et d'Osteria Lucia (`demos/`) et de Beit Mezzé (maquette en ligne sur Netlify), dans
    `public/restaurant/vitrine/`, refaites par `scripts/restaurant-images.mjs` quand un de ces sites change ; le burger qui tourne vient de `scripts/restaurant-burger.mjs`. Un clic ouvre
    le site dans la page, sous une barre « Revenir en arrière » (`visionneuse.js` : une `<dialog>` et un cadre rempli au
    clic ; le « retour » du navigateur ferme aussi). Sans JavaScript, le lien mène simplement au site.
  - Maquettes des bénéfices (HTML/CSS, `maquettes.css`) : leur histoire joue et rejoue tant qu'elles sont à l'écran, avec
    cinq secondes sur l'image finale (`histoires.js`), jamais avec « animations réduites » (`etat.js`). La dernière est un avant / après à faire glisser (souris, doigt, flèches
    du clavier) : Gros Bun mal fait (`scripts/restaurant-avant.html`, photographié, jamais publié), puis bien fait.
  - Un seul appel à l'action, le même lien `mailto:` partout (« Demander ma maquette gratuite »). Le contenu inventé
    (restaurants, plats, prix) est entre `<!-- demo -->` et `<!-- /demo -->` et annoncé par une mention fixe juste
    dessous ; ailleurs, aucun chiffre sauf le délai de réponse de 48 h (`scripts/restaurant.test.mjs` le vérifie).
- `TODO.md` : ce qui reste à compléter, à confirmer ou à valider.

## Commandes

```bash
npm install
npm run dev      # serveur local
npm run build    # doit passer avant tout envoi
```

Contrôle visuel sans interface : `node scripts/v4-captures.mjs <url> <dossier>` (cartes),
`node scripts/heros-captures.mjs <url> <dossier>` (accueil), `node scripts/accueil-captures.mjs <url> <dossier> [l h] [points par pixel] [tactile]`
(l'accueil de haut en bas ; « tactile » : comme un téléphone) et `node scripts/experience-captures.mjs <url> <dossier> [l h] [plans…]`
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
