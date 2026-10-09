# À compléter, à confirmer, à valider

Rien n'est inventé dans les textes visibles : ce qui manque est marqué ici et, quand c'est affiché, directement sur la page.

## Affiché sur la page

- [ ] **[À COMPLÉTER : lien mentions légales]** : pied de page (`index.html`, `.pied`).

## Décisions en attente (brief §12)

- [ ] **Bouton « Réserver »** : cible [À CONFIRMER] (un appel, un rendez-vous, la maquette gratuite ?). Par défaut : `<dialog>` « Réserver un appel » avec le lien d'appel et le formulaire Netlify (prénom, téléphone, commerce).
- [ ] **Phrase d'appel de fin** : « Et si le prochain, c'était le vôtre ? » [À VALIDER] (`index.html`, `.fin`).
- [ ] **Après le parcours** : pour l'instant, la fin de page provisoire du §7.8.
- [ ] **Vraies captures des sites** : lesquelles, et avec quel accord des clients ? (`src/data/sites.js`).

## ⚠ Avant toute mise en ligne : les 3 sites d'exemple

Les sites montrés dans le parcours (**Poilâne**, **Floret**, **Pierre Hermé**) ne sont PAS des réalisations d'echo :
ce sont de beaux sites existants, capturés le 9 octobre pour montrer le rendu (`public/sites/exemples/`,
`src/data/sites.js`, `exemple: true` → étiquette « Exemple » à côté du nom). Les présenter en ligne comme
des réalisations serait trompeur (et leurs captures ne nous appartiennent pas).

- [ ] Remplacer par les vraies réalisations : pour chacune, nom, métier, ville, capture pleine page ordinateur
  (1440 px de large) et téléphone (390 px × 2). Les captures se font avec `node scripts/captures-exemples.mjs`.
- [ ] Puis passer `exemple` à `false` (l'étiquette disparaît).

## Le parcours des réalisations (demandé le 9 octobre, remplace le couloir)

Rue (pop-up) → livre → atelier → télé, puis « Votre site ici » se désagrège en bouton Réserver.
L'ancien couloir sombre est gardé dans git : `git checkout galerie-couloir`.

Choix faits en construisant, à valider :
- [ ] Ordre : rue (site 01) → livre (site 02) → atelier (site 03) → télé (« Votre site ici »), la télé à la fin pour
  enchaîner sur le bouton.
- [ ] La rue est la page d'un livre pop-up : en reculant, on découvre le livre posé sur le bureau ; l'atelier est
  sur le même bureau ; on passe à la télé en plongeant dans l'écran du site 03 (neige entre deux chaînes).
- [ ] La palette de l'atelier est tirée automatiquement des couleurs de la capture (rien d'inventé).
- [ ] Annotations à la main (police Caveat) : « la vitrine → », « 1. le croquis », « 2. les couleurs », « 3. en ligne ».
- [ ] Le fond de page passe de gris clair à crème quand la rue monte ; la fin de page est crème, le bouton noir.
- [ ] Mouvement réduit : pas de parcours, les réalisations en liste (capture, nom, métier) puis « Votre site ici. » et
  le bouton.
- [ ] Polices ajoutées (OFL, servies localement) : Caveat (annotations), VT323 (affichage « CH 04 » de la télé).

## Écarts au brief, à valider

- [ ] **Galerie sur mobile** (§8) : le parcours est le même ; la caméra cadre un élément à la fois (une boutique,
  une page, le croquis, le navigateur, la télé).
- [ ] **Titre pendant l'arrivée de la rue** : il ne s'inverse plus (plus de fond sombre).

## Accueil : changements demandés le 9 octobre

- Formes plus vivantes : flottement de 3 à 7 px, période de 3,5 à 7 s, rotation ± 14° (`flottement`).
- Curseur : la pile reste collée aux bords, et en continu plein de formes font des allers-retours vers le curseur (`excursions`) ; elles s'allongent dans le sens du mouvement (`attraction.etirement`).
- Chute au contact : chaque forme tombe quand la ligne des toits de la rue qui monte la touche ; en remontant, elle revient se poser. La chute globale au seuil du brief reste disponible (`chute.toutAuSeuil`).

## Petits textes à valider

- [ ] Méta description : « echo, agence de création de sites web. »
- [ ] Dialog : séparateur « ou laissez vos coordonnées » ; messages « Merci, votre demande est bien envoyée. » et « L'envoi n'a pas abouti. Appelez-nous au 07 71 27 58 59. »
- [ ] Favicon provisoire (carré encre, point violet).

## À vérifier sur de vrais appareils

- [ ] fps sur MacBook M1, PC milieu de gamme, iPhone 12, Pixel 6 (mesuré ici : Chrome sans interface sur Apple M5, processeur ralenti ×4 pour le mobile ; le GPU d'un téléphone n'est pas émulé).

## Mise en ligne

- [ ] Netlify : activer la notification par e-mail du formulaire « reserver ».
- [ ] Après une modification de la pile (nombre, profil, graine, palette) : régénérer les images de repli avec `node scripts/pile-repli.mjs`.
