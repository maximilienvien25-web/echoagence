# À compléter, à confirmer, à valider

Rien n'est inventé dans les textes visibles : ce qui manque est marqué ici et, quand c'est affiché, directement sur la page.

## Affiché sur la page

- [ ] **[À COMPLÉTER : lien mentions légales]** : pied de page (`index.html`, `.pied`).

## Décisions en attente (brief §12)

- [ ] **Bouton « Réserver »** : cible [À CONFIRMER] (un appel, un rendez-vous, la maquette gratuite ?). Par défaut : `<dialog>` « Réserver un appel » avec le lien d'appel et le formulaire Netlify (prénom, téléphone, commerce).
- [ ] **Phrase d'appel de fin** : « Et si le prochain, c'était le vôtre ? » [À VALIDER] (`index.html`, `.fin`).
- [ ] **Après la galerie** : pour l'instant, la fin de page provisoire du §7.8.
- [ ] **Nom ou métier sur l'écran éclairé** : par défaut, rien.
- [ ] **Vraies captures des sites** : lesquelles, et avec quel accord des clients ? (`src/data/sites.js`, webp 1600 × 1000 dans `public/sites/`, champ `image`).
- [ ] **Fond de la galerie** : sombre (par défaut) ou clair comme `04b-galerie-50-variante-claire.png`.

## Écarts au brief, à valider

- [ ] **Profondeur des écrans** (§7.4) : les cibles de taille du §7.3 (côté proche ≈ 60 % à p = 0,5, bord touché à p ≈ 0,8, petit au fond à p = 0) sont incompatibles avec une profondeur strictement linéaire (l'écran ferait encore ~30 % de haut à p = 0). C'est donc la taille apparente qui grandit presque régulièrement ; les trois cibles sont tenues. Réglages : `galerie.profondeurFond`, `galerie.profondeurMilieu`.
- [ ] **Galerie sur mobile** (§8) : deux écrans muraux en portrait se chevauchent (captures `etape-8/mobile-murs-ou-centre.png`). Retenu : un écran à la fois, centré, qui avance du fond, avec les mêmes virage, lumières et désagrégation. Réglage : `galerie.disposition` (`murs` / `centre`) par palier.
- [ ] **Faisceaux** : dessinés derrière les écrans (devant, les 4 faisceaux s'additionnaient en tache blanche au centre de l'écran éclairé).
- [ ] **Titre pendant l'assombrissement** : il s'inverse en même temps que l'en-tête (au-delà de 55 %, le titre noir sur gris passerait sous 3:1).

## Petits textes à valider

- [ ] Méta description : « echo, agence de création de sites web. »
- [ ] Dialog : séparateur « ou laissez vos coordonnées » ; messages « Merci, votre demande est bien envoyée. » et « L'envoi n'a pas abouti. Appelez-nous au 07 71 27 58 59. »
- [ ] Favicon provisoire (carré encre, point violet).

## À vérifier sur de vrais appareils

- [ ] fps sur MacBook M1, PC milieu de gamme, iPhone 12, Pixel 6 (mesuré ici : Chrome sans interface sur Apple M5, processeur ralenti ×4 pour le mobile ; le GPU d'un téléphone n'est pas émulé).

## Mise en ligne

- [ ] Netlify : activer la notification par e-mail du formulaire « reserver ».
- [ ] Après une modification de la pile (nombre, profil, graine, palette) : régénérer les images de repli avec `node scripts/pile-repli.mjs`.
