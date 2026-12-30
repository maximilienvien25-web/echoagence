# v4 — on repart de zéro (branche `v4`, 10 décembre)

Nouvelle page d'accueil : fond noir, « echo » en haut à gauche, bouton **Contact** en haut à droite (flèche ; au
survol il se remplit de blanc et son bord brille), et la rangée de **cartes 3D en lévitation** (`src/scene.js`,
three.js) : toutes les réalisations + des cartes de couleur qui tiennent la place des prochains sites
(`src/projets.js`). La rangée glisse vers la droite en boucle, sur un rail en forme de vague (27 décembre) ; survol : la carte se tourne un peu vers le
visiteur et écarte ses voisines ; clic : elle vient en grand, le noir du fond prend des lueurs de sa couleur, et la
description arrive (prestations, trois « photos », lien, bouton Retour). Mouvements par ressorts amortis
(`src/ressort.js`). L'ancien site (couloir, vitrine mobile, formulaire Réserver) reste dans l'historique de `main`
(dernier commit avant la v4 : `0a8d0df`).

- [x] Page « expérience » (20 décembre, demandée par Maximilien) : `/experience/`, onze écrans à faire défiler
  (points → statue, smoothies en 3D, images à la souris, texte à lire, curseur liquide, bandeaux de mots, tunnel
  d'images, page derrière un trait, carte de restaurant, bras robotisé, contact « Faites vivre votre site. »).
  L'accueil gagne un troisième écran : un seul grand bouton « Vivre l'expérience ».
  Contrôle : `node scripts/experience-captures.mjs`. Pas vérifié sur de vrais téléphones (Safari iPhone surtout).
- [x] Expérience, retours du 27 décembre (Maximilien) : fruits et verres refaits (images ChatGPT, puis Meshy),
  phrase sous les verres, la goutte découvre le gros œuvre de la maison (image ChatGPT) au lieu d'un plan bleu,
  bandeaux de mots à vitesse constante, table dressée dans une salle de restaurant, robot qui fait un tour complet
  puis ouvre sa pince, dernier écran qui arrive par une déchirure.
- [x] Expérience, boutons « précédent » et « suivant » : les arcs sont gardés (Maximilien, 29 décembre au soir :
  « ensuite tu peux laisser comme ça ») ; les cinq autres dessins et la barre d'essai sont retirés (ils restent
  dans l'historique, commit `d90ad8d`).
- [x] Retours du 29 décembre au soir (Maximilien), tous faits :
  - accueil : plus de zoom de l'image à l'arrivée ; photo en haute définition sur téléphone, film sur grand écran
    seulement ; cartes remontées sous le film (plus de vide noir) et un peu plus rapides ; une ligne sous les
    cartes dit où en est la rangée, son curseur la fait défiler ; « Voir tous les sites » mène à la planche
    `/tous-les-sites/` ; moins d'espace autour de « Êtes-vous prêt ? » et avant le pied de page ; fondu noir
    derrière le logo et Contact ;
  - expérience : on ne passe plus d'un écran à l'autre qu'avec les boutons (ni molette ni doigt), le premier
    « Suivant » est bien visible ; l'écran du texte à lire et « Parfois, il suffit d'un trait » sont retirés (on
    passe du tunnel au restaurant) ; plus de carré blanc au fond du tunnel ; sous la maison, un plan d'architecte
    bleu avec ses fondations (image ChatGPT) ; robot plus lent à la fin, la pince se referme et la page se
    déchire au bout de ses doigts ; lien « Crédits » retiré du dernier écran (il est dans le pied de page de
    l'accueil : des objets sont sous licence CC BY, leurs auteurs doivent rester cités quelque part) ;
  - téléphone, écran noir puis page rechargée en boucle après « Commencer l'expérience » : la page demandait
    plus de 400 Mo à la carte graphique d'un coup. Elle charge maintenant les écrans au fur et à mesure avec des
    images réduites (44 Mo au départ, 208 Mo au bout, mesuré sur un téléphone simulé) ;
  - page contact : motif d'ondes animé, et le message part de la page (`/api/contact`).
- [ ] Téléphone : l'écran noir après « Commencer l'expérience » n'a été vérifié que sur un téléphone simulé, pas
  sur un vrai iPhone. À faire confirmer par Maximilien sur le sien.
- [ ] Page contact, envoi direct : à activer par Maximilien (compte Resend, domaine d'envoi vérifié, puis les
  variables `RESEND_API_KEY`, `CONTACT_VERS` et `CONTACT_DE` dans Vercel). D'ici là, la page propose au visiteur
  d'ouvrir son message dans sa messagerie, comme avant.
- [ ] Textes du 29 décembre au soir à valider par Maximilien : « Suivant », « Une page à parcourir, plus belle
  avec une souris. », « Voir tous les sites », « Tous les sites », et ceux de la page contact (« Écrivez-nous »,
  « Un moyen de vous répondre », « Envoyer », « Message envoyé. », « Merci. », les messages d'erreur et de repli).
- [ ] Accueil, carte « qui devient noire » quand on la lâche (retour de Maximilien du 29 décembre) : pas reproduit
  tel quel ; la cause retenue est le dos sombre des cartes, qu'on voyait à droite de l'écran et quand on lançait
  la rangée. Corrigé sur cette hypothèse le 29 décembre : à lui faire confirmer sur son téléphone.
- [ ] Fluidité : mesurée le 29 décembre sur ordinateur et sur un téléphone simulé (processeur ralenti quatre fois),
  pas sur un vrai iPhone ni dans Safari. Reste, au chargement seulement, quelques blocages de 50 à 130 ms
  (accueil, expérience, sites de démonstration).
- [ ] Expérience, textes du 27 décembre à valider : « Mettez l'eau à la bouche de vos clients, rien qu'en leur
  montrant vos produits. », « Une maison, et sous la maison, ce qui la porte. Passez la main : ce qui vous tient
  debout se voit aussi. »
- [ ] Expérience, textes à valider par Maximilien : « Êtes-vous prêt ? », le texte à lire (« Un site, ce n'est
  pas une affiche… »), les titres du bras, la phrase pour les restaurateurs, « Vivre l'expérience ».
- [x] Page « restaurants » (21 décembre, Emile) : c'est la page `/restaurant/`, liée par la ligne « Pour votre fast
  food » du menu ; reste à décider avec Maximilien si l'accueil garde aussi un grand bouton (voir « Page restaurant »).
  Ancienne note :
- [x] Section « restaurants » de l'accueil (27 décembre, demandée par Maximilien) : troisième écran, entre les
  cartes et l'expérience. Un grand cadre, une photo de salle de restaurant fondue au noir vers la droite, la phrase
  « Voir ce que nous pouvons faire pour votre restaurant » ; tout le cadre mène à `/restaurant/`. La ligne « Pour
  votre restaurant » du menu et du pied de page fait glisser jusqu'à ce cadre. Phrase et photo à valider.
  Images de l'accueil : `public/accueil/restaurant.webp` (1920 px) et `restaurant-900.webp`, photo de Vitor Paladini
  sur Unsplash (https://unsplash.com/photos/V2nhzJm-2FM, `photo-1608816042754-d69cb2271bea`), licence Unsplash
  (usage commercial libre, sans mention obligatoire), retournée de gauche à droite pour que les tables soient du
  côté de la photo et le noir du côté du texte.
- [x] Accueil, retours du 27 décembre (Maximilien) : le grand bouton blanc « Vivre l'expérience » est retiré, le
  quatrième écran est directement « Êtes-vous prêt ? » (même page que l'entrée de l'expérience, qui démarre dès le
  clic). Cartes plus grandes, qui vont vers la droite sur un rail en vague (plus de flottement carte par carte),
  tranche biseautée en métal, lumière de côté, reflet dans le sol, plus de halo.
- [x] Page contact (27 décembre, Maximilien : « le bouton Contact ne marche pas », c'était un lien `mailto:`) :
  `/contact/`, l'adresse à copier et un formulaire (nom, activité, message) qui ouvre le message déjà rempli dans
  Gmail, Outlook ou l'application mail. Rien n'est envoyé par le site. Textes à valider : « Ou préparez votre
  message ici », « Ouvrir mon message dans », la note « Rien n'est envoyé depuis cette page… », l'objet du message
  (« Projet de site : <activité> »). Suite possible : envoi direct depuis la page (Resend), la clé est à saisir par
  Maximilien lui-même.
- [ ] Accueil sur de vrais téléphones : le cadre « restaurant » et le rail n'ont été vus qu'en captures (390 x 844).
- [x] Nouvel accueil (19 décembre, demandé par Maximilien) : le tube de points est retiré (`src/nuage.js`, dans
  l'historique : commit `3e673a2`). Le premier écran est un film en boucle plein écran, la mer de nuages au
  lever du jour, avec « echo » en grand au milieu, en Sora. Image de départ : la photo de fond d'une template
  (Unsplash), animée avec Kling (nuages qui roulent, fines gouttes dans l'air), puis la fin fondue dans le
  début pour que la boucle (8 s) ne saute pas. Le petit logo de l'en-tête n'apparaît qu'après avoir défilé.
  Contrôle : `node scripts/heros-captures.mjs <url> <dossier>`. Pas vérifié sur Safari iPhone.
  22 décembre (demandé par Emile) : le film passe de 24 à 60 images par seconde, il saccadait. Pas vérifié sur Safari iPhone
  ni sur l'ordinateur d'Emile.
- [x] Nuage de points (17 décembre, demandé par Maximilien) : le premier écran ne montre que le logo, Contact et
  un grand tube de points blancs (`src/nuage.js`) : une grande courbe, presque à plat à gauche, qui se redresse
  vers la droite ; large à gauche, plus de deux fois plus serré à droite. Le tube reste rond (pas de torsade) :
  ce sont les points qui tournent autour, lentement à gauche, plus vite à droite (réglages `uTrait`, `uCourbe`,
  `uTourne`). Les points flottent ; la souris est une boule transparente qui les écarte tout autour d'elle ;
  un clic dans le vide lance une onde de choc. Les cartes sont un écran plus bas : on les atteint en faisant
  défiler la page (toile fixe, `defile` dans `src/scene.js`), et elles font leur entrée à ce moment-là.
  La molette fait donc défiler la page ; pour lancer la rangée : glisser, ou geste de côté au pavé tactile.
  Le logo en verre liquide du 13 décembre est retiré : « echo » est revenu en haut à gauche.
  Remplacé le 19 décembre par le film (ligne au-dessus).
- [ ] Rien n'indique au premier écran qu'il faut défiler pour voir les cartes : à décider avec Maximilien.
- [ ] Cartes d'exemple : titre « Projet à venir », texte et prestations d'exemple, carrés de couleur à la place
  des photos — à remplacer par de vrais projets au fur et à mesure.
- [ ] Bouton Contact : adresse mail à mettre à jour. La page contact (`contact/index.html`, `src/contact/message.js` ; les boutons de l'accueil y mènent depuis le 27 décembre), le bouton de
  l'expérience (`experience/index.html`), et les trois boutons de la page restaurant (`restaurant/index.html`, où l'adresse est aussi écrite en clair), écrivent à contact@echoagence.com, alors que le site est sur byecho.fr.
  Gardée pour l'instant (Emile, 21 décembre). À confirmer aussi : formulaire, téléphone ?
- [ ] Reste du site (sous la rangée de cartes) : à définir.
- [x] Pied de page de l'accueil (21 décembre, Emile) : sous le dernier écran (`index.html`, `.pied`) :
  l'adresse mail en grand, les liens du site (réalisations, expérience, restaurant),
  l'année, les mentions légales et « Haut de page ». Textes à valider : « Un projet ? Parlons-en. » et
  « echo, agence de création de sites web ». Pas encore sur `/experience/` ni sur `/restaurant/`.
- [x] Publiée le 13 décembre : `v4` fusionnée dans `main` (Vercel déploie `main`). Dépôt rendu public pour travailler à deux.
- [x] 13 décembre : Emile branché sur le dépôt (clone, build et premier envoi de test).

---

- [x] Dix sites de démonstration (27 décembre, demandés par Maximilien) : `/demos/<site>/`, dix commerces de bouche
  inventés (liste dans `demos/LISEZMOI.md`). Objets 3D Meshy, quatre films Kling, photos Unsplash.
  Vus sur ordinateur dans Chrome et en captures de téléphone ; pas vus sur de vrais téléphones ni dans Safari.
- [x] Onzième site de démonstration (28 décembre, demandé par Maximilien d'après une vidéo) : « Pâtatras ! »,
  pizzeria inventée à Toulouse, `/demos/patatras/`. Photos Unsplash détourées, pas de 3D ni de film.

# À compléter, à confirmer, à valider

Rien n'est inventé dans les textes visibles : ce qui manque est marqué ici et, quand c'est affiché, directement sur la page.

## Sites de démonstration (`/demos/`, 27 décembre 2026)

- [ ] Maximilien : regarder les dix et dire lesquels garder, lesquels reprendre.
- [ ] Maximilien : dire si « Pâtatras ! » ressemble assez au site de la vidéo, et s'il voulait dire « défilements »
  ou « filaments » (les deux sont faits : défilé de pizzas, fromage qui file).
- [x] Où les montrer : une carte par site sur l'accueil, à la place des cartes de couleur (demande du 27 décembre).
- [ ] Noms : simple recherche web faite, pas de recherche de marque. À refaire avant de montrer un site à un client.
- [ ] Crédits photo : quelques auteurs Unsplash non relevés (`SOURCES.md` de chaque site), et la correspondance
  photo par photo de La Table d'Anselme.
- [ ] Voir les dix sur un vrai iPhone (Safari) : films en lecture automatique, objets 3D, barres du bas.
- [ ] Osteria Lucia : le fil est tracé à la main ; si un texte change de longueur, revoir `traces.js`.

## Page restaurant (`/restaurant/`, décembre 2026)

Page de vente pour les petits restaurants indépendants, lien à mettre dans les mails de démarchage. Services présentés
(donnés par Emile le 21 décembre) : création de site, référencement Google, cartes NFC pour les avis Google, menu 3D ;
contact par mail ; maquette gratuite. Affiché sur la page, à compléter :
- [x] Délai de réponse (accroche, sous le bouton) : 48 h, donné par Emile le 29 décembre.

Retiré de la page le 21 décembre (Emile : plus de petites lignes grisées sous les cartes), mais à savoir pour répondre
aux restaurants : comment le gérant fait modifier sa carte et en combien de temps ; la carte NFC, incluse ou en option,
et son prix ; ce qu'il faut fournir pour le menu 3D (photos des plats ? passage sur place ?) ; le délai de mise en
ligne ; le tarif.

À valider : les quatre lignes de « Ce qui vous coûte des clients », les cinq bénéfices, « Trois restaurants inventés,
trois sites imaginés par echo. », « Agence de création de sites web » et « Découvrir echo » (pied de page), « Voir des exemples »,
« Voir le site ». Validés par
Emile le 21 décembre : le titre de l'accroche (« Le bon restaurant, c’est celui qu’on trouve. »), la phrase de fin, la ligne du menu « Pour votre restaurant », le film
du premier écran (montage 2), et la phrase « echo fait le site de votre restaurant… », placée juste avant « Et si le
prochain, c'était le vôtre ? ».
- [x] Noms « Gros Bun », « Osteria Lucia » et « Beit Mezzé » : recherche de marque du 30 décembre (TMview pour les trois,
  INPI pour Gros Bun) : aucune marque identique en France ni dans l'Union européenne. « Lucia Osteria » existe en
  Russie. Recherche du nom exact seulement, pas l'avis d'un professionnel.
- [ ] Mentions légales : à ajouter au pied de page en même temps que sur l'accueil.
- [ ] Pas vérifié sur un vrai téléphone (Safari iPhone surtout : unités `cq`, films, rangée à glisser), ni dans le navigateur
  intégré de Gmail et d'Outlook (le lien `mailto:` ; l'adresse reste écrite en clair en bas de page).
- [ ] Avec Maximilien : garder aussi un grand bouton vers la page sur l'accueil, ou la ligne du menu suffit ?

## Affiché sur la page

- [ ] **[À COMPLÉTER : lien mentions légales]** : pied de page (`index.html`, `.pied`).

## Décisions en attente (brief §12)

- [ ] **Bouton « Réserver »** : cible [À CONFIRMER] (un appel, un rendez-vous, la maquette gratuite ?). Par défaut : `<dialog>` « Réserver un appel » avec le lien d'appel et le formulaire Netlify (prénom, téléphone, commerce).
- [ ] **Phrase d'appel de fin** : « Et si le prochain, c'était le vôtre ? » [À VALIDER] (`index.html`, `.fin`).
- [ ] **Après la galerie** : pour l'instant, la fin de page provisoire du §7.8.
- [ ] **Nom ou métier sur l'écran éclairé** : par défaut, rien.
- [ ] **Vraies captures des sites** : lesquelles, et avec quel accord des clients ? (`src/data/sites.js`, webp 1600 × 1000 dans `public/sites/`, champ `image`).
- [ ] **Fond de la galerie** : sombre (par défaut) ou clair comme `04b-galerie-50-variante-claire.png`.

## Hébergement (14 octobre) : GitHub + Vercel + Supabase

- Code sur GitHub, déployé par Vercel (`vercel.json` : Vite, en-têtes de cache). `netlify.toml` retiré.
- Formulaire « Réserver un appel » → table Supabase `demandes` (`supabase/migrations/…_demandes.sql` : le site peut seulement ajouter une ligne). Variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (voir `.env.example`) à mettre dans Vercel. Sans elles, le formulaire affiche « Appelez-nous au 07 71 27 58 59 ».
- [x] Domaine echoagence.com (OVH) branché sur Vercel (DNS faits le 14 octobre, https OK). Le site est aujourd'hui sur byecho.fr.
- [ ] Ancien site Netlify (zippy-kleicha-b79235) à supprimer une fois Vercel en place.

## Réalisations (14 octobre)

La galerie montre les deux réalisations d'echo : **Racing Inside** (racinginside.fr) et **Excellence Model Cars**
(www.excellencemodelcars.com ; le domaine sans « s » n'existe pas), captures pleine page dans `public/sites/realisations/`.
Les anciens exemples (Poilâne, Floret, Pierre Hermé, Tartine) sont retirés. Textes relevés sur les sites eux-mêmes.
- [ ] À compléter dans `src/data/sites.js` : ville et année d’Excellence Model Cars (prestations des deux sites faites le 14 octobre).
- [ ] Écran « Votre site ici » redessiné : page claire (barre de navigateur « votre-site.fr », « ici » en dégradé, bouton « Réserver un appel », cartes vides).

## Téléphone : vitrine verticale (14 octobre, carte blanche)

Sous 768 px, le couloir 3D est remplacé par `ui/galerie-mobile.js` (+ `.css`), sans WebGL (la toile ne dessine plus
que les formes de l'accueil) : intro « Nos projets » (sans liste : le premier projet arrive juste dessous), puis une scène épinglée par
projet (un iPhone arrive en se redressant, le site en version téléphone défile dedans — captures
`public/sites/realisations/*-mobile.webp`, champ `pageMobile` —, le nom se dévoile, les prestations et « Voir le
site ↗ » arrivent), et la fin : l'iPhone « Votre site ici » s'éteint en dégradé, se resserre en bouton « Réserver »
dans une gerbe de confettis. « Réserver un appel » s'ouvre en feuille depuis le bas. Au doigt, plus de blocage du
défilement par `overflow: hidden` (Safari faisait sauter la page).

## Couloir « moins IA » (demandé le 10 octobre)

Retour au couloir après l'essai du parcours rue → livre → atelier → télé (gardé : `git checkout parcours-rue-livre`).
Ce qui a changé pour que ça fasse moins « image générée » :
- [ ] Lumière blanc chaud de musée au lieu du lavande. Faisceaux, halos, bloom et poussière remis le 10 octobre (demande), en plus discret et en blanc chaud.
- [ ] Fond anthracite chaud (#121110) au lieu du bleu-noir ; sol satiné (reflet 0,22).
- [ ] Plus de formes de l'accueil qui flottent dans le couloir.
- [ ] « echo » au fond, violet (demande du 10 octobre) ; le dégradé du « vu » le traverse lettre par lettre, puis une
  pause (`decor.vitesseLettres`).
- [ ] Écrans plus tournés vers le centre (46° au lieu de 62°) : ils prennent plus de place.
- [ ] Projecteurs : quand le site regardé est sur un mur, ceux de ce côté s'éteignent et ceux d'en face l'éclairent
  (`lumieres.extinctionCote`).
- [ ] Le site qui se défait part aussi sur le côté (`galerie.sortieLaterale`), s'assombrit et s'efface plus vite : on regarde le site suivant, pas les confettis.
- [ ] **Téléphone** (12 octobre) : logo du fond plus grand (`decor.logoLargeurMobile`), les sites ne se défont plus en arrivant, la traînée blanche reste dans l'écran (vague et boucles réduites à la largeur), rendu en pleine résolution (`rendu.dprMax.mobile` 3, écrans 1280 px), et pas de traits bleus (`lignes.surTelephone`) : les particules du logo descendent et s'éteignent. Le dessin des traits en hauteur reste prêt dans `ui/lignes.js` (repère 390 × 844) si on les remet.
- [ ] **Défilement guidé** (12 octobre, désactivé le 14 : `guide.actif` à false) : dans la galerie, un geste de molette ou de pavé = une étape (site suivant ou précédent, puis le bouton qui se forme, puis le bas de page), animée à durée réglée (`scroll/guide.js`, réglages `guide`). Au-dessus de la galerie, défilement libre ; au doigt (mobile), défilement natif.
- [ ] **Fin** (11 octobre) : les carrés de « Votre site ici » forment le bouton blanc « Réserver » (avec sa lueur violette) ; en même temps, le logo « echo » du fond se défait en petits carrés qui descendent et se rassemblent en deux traits bleus épais (à la lusion.co). Tracé des deux traits d'après la capture validée du 11 octobre, en B-splines cubiques ajustées (courbure continue, aucune ondulation) (bleu qui entre par la gauche et ondule, cyan qui entre par le haut, boucle, grande courbe à droite) ; en largeur il suit l'écran, en hauteur il est en px autour du bouton. Les contacts du bas de page se placent automatiquement entre les traits. Chaque particule vole se poser sur le trait juste quand sa tête y passe ; la tête descend ensuite avec le défilement, toujours à l'écran, et sort par le bas tout en bas de page, par-dessus la barre du bas, entre les contacts (centrés ; le passage se décale tout seul pour ne jamais toucher un contact) (`ui/lignes.js`, réglages `lignes`). Les carrés de « Votre site ici » quittent l'écran un à un (le centre d'abord) et descendent en une longue traînée qui ondule en grande vague en S (il découvre le logo du fond, qui s'éclaire puis se défait de gauche à droite en particules : `lignes.logoDebut`, `lignes.logoDuree`), tournoient dans une nuée ronde autour de la place définitive du bouton, qui se resserre, et seulement là les carrés se serrent en bouton (le bouton HTML y est tenu jusqu'à la fin de la formation) ; les carrés s'effacent sous le titre quand il passe devant. Les tableaux du mur s'éteignent dès le début de la désagrégation.
- [ ] Tableaux du mur (11 octobre) : accrochés côte à côte sur un même plan (jamais l'un sur l'autre), plus grands et plus proches ; un site qui arrive passe toujours par-dessus les tableaux déjà accrochés (ordre d’arrivée, sans transparence) ; sur mobile, pas de tableaux : le site part sur le côté en s'effaçant.
- [ ] **Mur d'expo** (choisi le 10 octobre) : chaque site arrive vite du bord de l'écran, file au fond, avance, puis recule et s'accroche au mur (plus petit, `galerie.murEchelle`) avec une petite plaque dorée à son nom. « Votre site ici » descend d'en haut, centré, et se défait depuis la gauche et la droite pour former le bouton. Écrans avec test de profondeur (plus d'écran qui passe sous un autre puis dessus). Autres choix possibles : `galerie.apresPassage` = `miniature`, `orbite`, `desagregation`.
- [ ] Carrés de la désagrégation plus petits (grille 80 × 50) et moins étalés ; confettis qui restent : ~1 %, plus petits.
- [ ] Les carrés de la désagrégation gardent leur couleur et s'effacent, sans lueur ni scintillement.
- [ ] **Désagrégation au passage d'une zone** (demande du 10 octobre) : après le milieu, l'écran ne s'arrête plus,
  il continue de glisser vers nous et sort sur le côté (`galerie.profondeurSortie`) ; chaque carré se détache quand il
  traverse une zone fixe du couloir (`desagregation.zone`, un peu inclinée : `pente`). Le front de désagrégation balaie
  donc l'écran pendant qu'il passe. ~3,5 % des carrés restent à flotter dans l'air, discrets, sur environ deux sites
  (`desagregation.reste`, `dureeReste`).
- [ ] Interface en aplat : compteur et pastilles en texte et filets, étiquette du curseur et panneau en carte claire
  (plus de verre liquide ni de reflets violets).
- [ ] « Votre site ici » : une page vierge en pointillés sur papier, au lieu du violet quadrillé.
- [ ] Numéros gravés en gris chaud.
Tout reste réglable dans `?debug` (lumieres, decor, couleurs).

## Écarts au brief, à valider

- [ ] **Profondeur des écrans** (§7.4) : les cibles de taille du §7.3 (côté proche ≈ 60 % à p = 0,5, bord touché à p ≈ 0,8, petit au fond à p = 0) sont incompatibles avec une profondeur strictement linéaire (l'écran ferait encore ~30 % de haut à p = 0). C'est donc la taille apparente qui grandit presque régulièrement ; les trois cibles sont tenues. Réglages : `galerie.profondeurFond`, `galerie.profondeurMilieu`.
- [ ] **Galerie sur mobile** (§8) : deux écrans muraux en portrait se chevauchent (captures `etape-8/mobile-murs-ou-centre.png`). Retenu : un écran à la fois, centré, qui avance du fond, avec les mêmes virage, lumières et désagrégation. Réglage : `galerie.disposition` (`murs` / `centre`) par palier.
- [ ] **Faisceaux** : dessinés derrière les écrans (devant, les 4 faisceaux s'additionnaient en tache blanche au centre de l'écran éclairé).
- [ ] **Titre pendant l'assombrissement** : il s'inverse en même temps que l'en-tête (au-delà de 55 %, le titre noir sur gris passerait sous 3:1).

## Changements demandés le 9 octobre (après la livraison des 8 étapes)

- Formes plus vivantes à l'accueil : flottement de 3 à 7 px, période de 3,5 à 7 s, rotation ± 14° (`flottement`).
- Curseur : la pile reste collée aux bords (légère attraction locale, `attraction`), et en continu plein de formes font des allers-retours vers le curseur, en arc, en tournant, surtout les proches mais aussi quelques lointaines (`excursions`). Les formes s'allongent dans le sens de leur mouvement (`attraction.etirement`).
- Correction : au repos, la zone noire (posée pile au bas de l'écran) mangeait les formes du bas ; elle n'agit plus que lorsqu'elle est vraiment dans l'écran, et tout revient quand elle en sort par le bas.
- Arrivée (demande du 10 octobre) : seules 60 % des formes sont là ; les 40 % de la couche du dessus tombent en petite pluie (~3 s), touchent la pente de la pile, rebondissent selon cette pente (gravité, rebond, frottement) et se posent à leur place (`pluie`).
- Chute au contact : chaque forme tombe dès que la zone noire la touche (ou que le curseur l'y tire) ; la zone qui approche la tire déjà un peu vers elle. En remontant, chaque forme revient se poser dès que la zone noire est redescendue sous sa place. La chute globale au seuil du brief reste disponible (`chute.toutAuSeuil`).
- Projecteurs : les 4 suivent le site actuel (celui du milieu) et balaient le couloir d'un site au suivant. Le comportement du brief (chaque paire suit son mur) reste disponible (`lumieres.cible` = `murs`).
- Le mouvement réduit garde le fondu de la pile au seuil (§8).

## Galerie enrichie (idées retenues le 9 octobre : 2, 3, 6, 7, 11, 12, 13, 15 à 21, 23, 24)

Retirés à la demande après essai : les cartels près des écrans (1, 4), les lignes de perspective (14), les carrés qui s'écrasaient au sol (17 : ils s'envolent maintenant comme des braises).

À fournir pour chaque site, dans `src/data/sites.js` (sinon le panneau de détail affiche [À COMPLÉTER : …]) :
- [ ] **titre** (nom du commerce), **metier**, **ville**, **annee**, **prestations** → panneau de détail (clic sur l'écran) ;
- [ ] **url** → bouton « Voir le site ↗ » du panneau ;
- [ ] **pagePleine** (capture pleine page, webp 1600 px de large) → elle défile dans l'écran ; ou **image** (16:10) sans défilement.

Choix faits en construisant, à valider :
- [ ] Au survol, le curseur dit « Voir le projet » ; le clic ouvre l'écran en grand avec le panneau, qui porte le lien « Voir le site ↗ » (idées 6 et 19 réunies). Le panneau est-il à garder ?
- [ ] Le verre liquide (idée 2) sert aussi aux pastilles, à l'indication « Défiler », à l'étiquette du curseur et au panneau de détail.
- [ ] Sur mobile, les pastilles sont horizontales, au-dessus du compteur.
- [ ] Écrans agrandis : à p = 0,5, l'écran va de ~6 % à ~45 % de la largeur (côté proche ≈ 70 % de la hauteur), tourné à 62° ; sur mobile, l'écran centré prend 94 % de la largeur.

## Petits textes à valider

- [ ] Méta description : « echo, agence de création de sites web. »
- [ ] Dialog : séparateur « ou laissez vos coordonnées » ; messages « Merci, votre demande est bien envoyée. » et « L'envoi n'a pas abouti. Appelez-nous au 07 71 27 58 59. »
- [ ] Favicon provisoire (carré encre, point violet).

## À vérifier sur de vrais appareils

- [ ] fps sur MacBook M1, PC milieu de gamme, iPhone 12, Pixel 6 (mesuré ici : Chrome sans interface sur Apple M5, processeur ralenti ×4 pour le mobile ; le GPU d'un téléphone n'est pas émulé).

## Mise en ligne

- [ ] Netlify : activer la notification par e-mail du formulaire « reserver ».
- [ ] Après une modification de la pile (nombre, profil, graine, palette) : régénérer les images de repli avec `node scripts/pile-repli.mjs`.
