# Page « fast food » — plan d'implémentation

> **Pour les agents :** sous-skill requis : superpowers:subagent-driven-development ou superpowers:executing-plans,
> tâche par tâche. Les étapes se cochent (`- [ ]`).

**But :** une page `/fast-food/`, lien direct à mettre dans les mails de démarchage, qui explique en quelques secondes à
un gérant de snack, kebab, burger, tacos ou friterie ce qu'echo lui propose, pourquoi ça l'aide, et comment nous
écrire.

**Architecture :** troisième page Vite (comme `/experience/`) : `fast-food/index.html` porte tout le texte en HTML
statique (lisible sans JavaScript), `src/fast-food/style.css` une feuille autonome (Sora seule, pas de Mona Sans),
`src/fast-food/main.js` quelques lignes qui ne font qu'animer (apparitions, maquettes). Aucun three.js, gsap, lenis,
vidéo ni photo : les « démonstrations » sont des maquettes de téléphone en HTML/CSS. Le menu des 3 traits de l'accueil
gagne une ligne vers la page.

**Technique :** Vite 8 (plusieurs entrées), JavaScript natif, CSS, `node --test`, puppeteer-core (captures).

**Demande :** messages d'Emile du 21 décembre 2026 (services vendus : création de site, référencement Google,
cartes NFC pour les avis Google, menu 3D ; contact par mail ; maquette gratuite offerte) (page de vente pour les petits fast foods indépendants, base de
design : section « AI agents » de klaviyo.com sur 21st.dev). Les textes de la page sont fixés dans la section
« Textes de la page » ci-dessous, à valider par Emile avant la tâche 1.

## Contraintes globales

- Rien d'inventé dans les textes visibles : tout chiffre, tarif, délai, statistique, témoignage, nom de client ou
  service non confirmé s'écrit `[À COMPLÉTER : …]` et s'ajoute dans `TODO.md` (le test le vérifie).
- Restaurant, plats et prix de démonstration : inventés, et annoncés par la légende
  `Démonstration : restaurant, plats et prix inventés` (même place et même style que `.cadre__legende` de
  `/experience/` : en bas à gauche, 13 px, opacité 0,7).
- Un seul appel à l'action : le même lien `mailto:contact@echoagence.com?subject=Ma%20maquette%20gratuite`, libellé
  « Demander ma maquette gratuite », dans l'en-tête (fixe), dans l'accroche et en fin de page. Aucun autre lien sauf le logo vers `/`.
- Téléphone d'entrée de gamme : premier chargement ≤ 100 Ko compressés polices comprises, JavaScript ≤ 6 Ko
  compressés, aucune image matricielle, rien qui bloque l'affichage.
- « Animations réduites » : aucune animation, les maquettes montrent leur état final.
- Ambiance echo : fond noir `#000`, texte `#f5f5f7`, secondaire `rgb(245 245 247 / .62)`, filets
  `rgb(245 245 247 / .16)`, police Sora (`/fonts/Sora-latin.woff2`, préchargée), bouton pilule noir qui se remplit de
  blanc et brille au survol (copie du `.contact` de `src/style.css`), marges `clamp(20px, 3.4vw, 48px)`.
- Circuit du dépôt (`CLAUDE.md`) : `npm run coord`, branche `emile/page-fast-food`, petits commits en français,
  captures ordinateur (1440 × 810) et téléphone (390 × 844, et 360 × 740 pour l'entrée de gamme), `npm test` et
  `npm run build` verts, entrée de journal, PR « Squash and merge ».
- Dépôt public : aucune clé ni donnée de client nulle part (code, commits, journal, messages `coord`).

## Ce qu'on garde de la section Klaviyo, et ce qu'on change

Source : `find` 21st `www.klaviyo.com/02-section` (React, `App.jsx` + `style.css`).

| Klaviyo | Ici |
|---|---|
| Titre centré + paragraphe d'intro (120 px au-dessus) | Gardé : titre Sora centré, une phrase dessous |
| Grille de 2 cartes, 2 colonnes, 1 colonne sous 600 px, écart 32 → 24 px | Gardé, avec 6 cartes (3 rangées de 2) ; 1 colonne sous 700 px |
| Carte : titre court, média carré, texte, lien « Explore … » | Titre, maquette carrée, **message** en une phrase, **preuve** en une ligne. Le lien par carte est retiré (un seul appel à l'action) |
| Média : image fixe, vidéo qui joue au survol, s'arrête en sortant | Maquette HTML/CSS : état final lisible au repos ; au survol elle « joue » (animation CSS) ; au doigt elle joue quand elle est à l'écran ; « animations réduites » : état final seul |
| Fond blanc, Degular / Instrument, vidéos de 1050 px | Fond noir echo, Sora seule, aucune vidéo ni image |
| Composant React | HTML statique + `src/fast-food/main.js` |

## Textes de la page (à valider par Emile)

**Accroche (premier écran)**
- Titre : « Vos clients vous cherchent sur leur téléphone. Qu'est-ce qu'ils trouvent ? »
- Phrase : « echo fait le site de votre restaurant : votre carte, même en 3D, vos horaires, votre place sur Google,
  et des avis en un geste. Vous, vous n'avez rien de technique à faire. »
- Bouton : « Demander ma maquette gratuite » ; dessous : « La maquette de votre site est gratuite. Réponse sous
  [À COMPLÉTER : délai de réponse]. »

**Ce qui vous coûte des clients** (titre ; quatre lignes courtes)
- « Sur Google, on ne vous trouve pas, ou on tombe sur de vieux horaires. »
- « Votre carte, c'est une photo floue sur Facebook, ou rien du tout. »
- « Vos clients contents repartent sans laisser d'avis. Les mécontents, eux, en laissent. »
- « Sur une liste de plats en texte, rien ne donne faim. »

**Ce que votre site change** (titre ; intro : « Un site à votre nom, pensé pour le téléphone, qui travaille pendant
que vous êtes en cuisine. ») — les six cartes :

| # | Titre | Message (une phrase) | Preuve / démonstration visible |
|---|---|---|---|
| 1 | On vous trouve | « Quand quelqu'un cherche "kebab" ou "burger" près de chez lui, il tombe sur vous, avec un vrai site derrière. » | Maquette : recherche Maps « burger près de moi », la fiche du restaurant de démo s'ouvre, le bouton « Site web » s'allume. Ligne : « Votre fiche Google renvoie vers votre site. » |
| 2 | Carte et horaires à jour | « Votre carte, vos prix et vos horaires, lisibles d'un coup d'œil sur un téléphone, et toujours justes. » | Maquette : la carte défile, l'étiquette « Ouvert · ferme à 23 h » s'affiche, un prix change. Ligne : « Un prix change ? [À COMPLÉTER : comment le gérant fait modifier sa carte et en combien de temps]. » |
| 3 | Des avis Google en un geste | « Un client content approche son téléphone de la carte posée sur le comptoir, et la page pour vous laisser un avis s'ouvre. » | Maquette : un téléphone s'approche d'une carte NFC « echo », l'écran « Donnez votre avis » s'ouvre, les étoiles se remplissent. Ligne : « La carte NFC : [À COMPLÉTER : incluse ou en option, et son prix]. » |
| 4 | Votre menu en 3D | « Vos clients voient le plat sous tous les angles avant de commander : ça donne faim. » | Maquette : un burger en couches qui tourne en 3D CSS (pas de three.js), son nom et son prix de démo dessous. Ligne : « Pour le menu 3D : [À COMPLÉTER : ce qu'il faut fournir (photos des plats ? passage sur place ?)]. » |
| 5 | Une image aussi propre que les chaînes | « Vos plats, vos photos, votre nom : un site soigné, qui donne envie avant même de goûter. » | Maquette avant / après : la photo de carte de travers, puis la même carte en site net. Ligne : « Même soin que pour nos autres réalisations. » |
| 6 | Vous ne touchez à rien | « Vous faites à manger, on s'occupe du reste : le site, sa mise en ligne, sa place sur Google. » | Maquette : trois étapes qui se cochent (« Votre maquette gratuite », « On prépare votre site », « Il est en ligne »). Ligne : « En ligne en [À COMPLÉTER : délai], pour [À COMPLÉTER : tarif]. » |

**Démonstration** (titre : « À quoi ressemblerait le vôtre ») : un téléphone qui montre le site complet d'un snack
inventé, « Snack Démo » (en-tête, « Ouvert », carte avec prix et un plat en 3D, bouton « Laisser un avis », adresse
et plan dessinés). Sous le téléphone, en clair : « Démonstration : restaurant, plats et prix inventés. »

**Fin** : titre « Et si le prochain, c'était le vôtre ? » (phrase déjà dans `TODO.md` comme « à valider ») ; le même
bouton ; dessous, l'adresse en clair : « ou écrivez directement à contact@echoagence.com ».

## Points à surveiller (que les tests des tâches couvrent)

1. **Lu dans le navigateur intégré d'une appli de mail** (Gmail, Outlook) où `mailto:` marche mal : l'adresse doit
   rester lisible et copiable en clair à la fin → test de contenu (tâche 1).
2. **JavaScript lent ou bloqué** : tout le texte et le bouton visibles sans JS ; seules les apparitions sont cachées,
   et seulement sous `html.js` → test CSS (tâche 2) + capture JS coupé (tâche 6).
3. **« Animations réduites »** : rien ne bouge, maquettes en état final → test `doitJouer` (tâche 3) + capture
   émulée (tâche 6).
4. **Écran de 360 px et texte agrandi** : jamais de défilement horizontal → assertion
   `scrollWidth <= innerWidth` dans le script de captures (tâche 6).
5. **Écran tactile sans survol** : les maquettes jouent quand elles sont à l'écran, sans rien demander → test
   `doitJouer` (tâche 3).

---

### Tâche 0 : se déclarer, créer la branche

- [ ] **Étape 1 :** `npm run coord -- debut "page fast food" fast-food/index.html src/fast-food/ index.html src/main.js vite.config.js TODO.md CLAUDE.md`
  Attendu : déclaration acceptée. Si Maximilien travaille sur `index.html`, `src/main.js` ou sur la « Section
  restaurants » de `TODO.md` : le dire à Emile et attendre son choix.
- [ ] **Étape 2 :** `git switch main && git pull --rebase origin main && git switch -c emile/page-fast-food`
- [ ] **Étape 3 :** `git add docs/superpowers/plans/2026-12-21-page-fast-food.md && git commit -m "Plan de la page fast food"`

### Tâche 1 : la page, ses textes et sa route

**Fichiers :**
- Créer : `fast-food/index.html`, `scripts/fast-food.test.mjs`
- Modifier : `vite.config.js` (entrée `fastFood: resolve(import.meta.dirname, 'fast-food/index.html')`), `TODO.md`

**Interfaces :**
- Produit : la structure HTML que les tâches 2 à 4 habillent :
  `header.entete` (`a.logo` → `/`, `a.bouton[data-cta]`) ; `main` avec `section.accroche`, `section.problemes`,
  `section.benefices` (`.cartes > article.carte` × 6, chacune `h3`, `div.maquette.maquette--<nom>[aria-hidden]`,
  `p.carte__message`, `p.carte__preuve`), `section.demo`, `section.fin` ; `p.legende` (fixe). Noms des maquettes :
  `maps`, `carte`, `avis`, `menu3d`, `image`, `simple`.
- Produit : tout contenu inventé (maquettes, démonstration) entre `<!-- demo -->` et `<!-- /demo -->`.

- [ ] **Étape 1 : écrire les tests de contenu** dans `scripts/fast-food.test.mjs`

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const page = lire('fast-food/index.html');
const CTA = 'mailto:contact@echoagence.com?subject=Ma%20maquette%20gratuite';

// texte lisible hors démonstration et hors [À COMPLÉTER]
const texteReel = (html) =>
  html
    .replace(/<!-- demo -->[\s\S]*?<!-- \/demo -->/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[À COMPLÉTER : [^\]]+\]/g, ' ')
    .replace(/\b3D\b/g, ' '); // « menu 3D » est le nom du service, pas un chiffre

test('un seul appel à l’action, en haut, au milieu et en bas', () => {
  const ctas = [...page.matchAll(/<a\b[^>]*\bdata-cta\b[^>]*>/g)].map(([a]) => a.match(/href="([^"]+)"/)[1]);
  assert.ok(ctas.length >= 3);
  assert.deepEqual([...new Set(ctas)], [CTA]);
  const autres = [...page.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map((m) => m[1]).filter((h) => h !== CTA && h !== '/');
  assert.deepEqual(autres, []);
});

test('l’adresse reste lisible en clair (appli de mail sans mailto)', () => {
  assert.match(texteReel(page), /contact@echoagence\.com/);
});

test('aucun chiffre, prix ou pourcentage hors démonstration et [À COMPLÉTER]', () => {
  assert.doesNotMatch(texteReel(page), /[0-9€%]/);
});

test('chaque [À COMPLÉTER] de la page est noté dans TODO.md', () => {
  const todo = lire('TODO.md');
  for (const [m] of page.matchAll(/\[À COMPLÉTER : [^\]]+\]/g)) assert.ok(todo.includes(m), m);
});

test('la démonstration est annoncée comme inventée', () => {
  assert.ok(page.includes('<!-- demo -->'));
  assert.match(texteReel(page), /Démonstration : restaurant, plats et prix inventés/);
});

test('la page a sa route', () => {
  assert.match(lire('vite.config.js'), /'fast-food\/index\.html'/);
  assert.match(page, /<html lang="fr"/);
  assert.match(page, /<meta name="description" content="[^"]+"/);
  assert.match(page, /<meta property="og:title" content="[^"]+"/);
});

test('page légère : ni vidéo, ni Mona Sans, ni bibliothèque 3D', () => {
  assert.doesNotMatch(page, /<video|\.mp4|MonaSans|three|gsap|lenis/);
});
```

- [ ] **Étape 2 :** `npm test` → attendu : ÉCHEC (`fast-food/index.html` introuvable).
- [ ] **Étape 3 : écrire `fast-food/index.html`** avec la structure de « Interfaces » et les textes de « Textes de la
  page », mot pour mot. `<head>` : `lang="fr"`, viewport `width=device-width, initial-scale=1, viewport-fit=cover`,
  titre « Un site pour votre fast food — echo », description « echo fait le site de votre snack, kebab, burger ou
  friterie : carte, menu 3D, horaires, Google, avis. Maquette gratuite. », `og:title`, `og:description`, `theme-color #000`,
  préchargement de Sora, `<script type="module" src="/src/fast-food/main.js">` (fichier vide pour l'instant, avec
  `import './style.css';`). Les étapes de la carte 6 en `<ol>` (pas de chiffres écrits). Ajouter l'entrée dans
  `vite.config.js` et, dans `TODO.md`, une section « Page fast food » qui liste chaque `[À COMPLÉTER : …]` mot pour
  mot, plus les textes à valider.
- [ ] **Étape 4 :** `npm test` → attendu : tout passe. `npm run build` → attendu : `dist/fast-food/index.html` existe.
- [ ] **Étape 5 :** commit `Page fast food : la structure et les textes (à valider)`.

### Tâche 2 : la mise en page (ordinateur et téléphone)

**Fichiers :**
- Créer : `src/fast-food/style.css`
- Modifier : `scripts/fast-food.test.mjs`

**Interfaces :**
- Consomme : la structure HTML de la tâche 1.
- Produit : classe `.apparait` (cachée seulement sous `html.js`, visible avec `.vu`) ; classe `.joue` sur
  `article.carte` qui lance les animations de sa maquette (`animation-play-state`) ; `.legende.visible`.

- [ ] **Étape 1 : ajouter le test** « lisible sans JavaScript »

```js
test('le contenu reste visible sans JavaScript', () => {
  const css = lire('src/fast-food/style.css');
  assert.match(css, /\.js \.apparait\s*\{[^}]*opacity:\s*0/);
  assert.doesNotMatch(css, /(^|\})\s*\.apparait\s*\{[^}]*opacity:\s*0/m);
});
```

- [ ] **Étape 2 :** `npm test` → attendu : ÉCHEC (feuille vide).
- [ ] **Étape 3 : écrire la feuille.** `@font-face` Sora seule (100–800, `swap`) ; variables de « Contraintes
  globales » ; bouton pilule copié de `.contact` (`src/style.css`) sous le nom `.bouton` ; en-tête fixe (logo Sora
  600 à gauche, bouton à droite, fond qui s'assombrit derrière). Accroche : `min-height: 100svh`, fond en dégradé CSS
  « lever du jour » (bleu nuit `#0c1220` vers noir, halo chaud en bas, sans image), titre Sora
  `clamp(40px, 7vw, 96px)`, `letter-spacing: -0.05em`. Problèmes : liste à filets. Bénéfices : reprise de la grille
  Klaviyo (titre centré, `grid-template-columns: repeat(2, minmax(0, 1fr))`, écart 32 px, 1 colonne sous 700 px,
  maquette `aspect-ratio: 1`, coins 20 px, fond `#0b0b0d`). Texte courant ≥ 17 px sur téléphone, cibles ≥ 44 px,
  contraste AA. `.legende` : fixe en bas à gauche, style de `.cadre__legende`. `@media (prefers-reduced-motion:
  reduce)` : comme `src/style.css` (durées à 0,01 ms, `animation: none`), `.apparait` visible.
- [ ] **Étape 4 :** `npm test` → PASS. Serveur `echo-dev` (`.claude/launch.json`, port 5180), puis captures 1440 × 810 et 390 × 844 de la page entière
  (navigateur intégré ou script de la tâche 6) : rien ne déborde, le bouton est visible au premier écran.
- [ ] **Étape 5 :** commit `Page fast food : mise en page ordinateur et téléphone`.

### Tâche 3 : les maquettes qui s'animent (le comportement Klaviyo)

**Fichiers :**
- Créer : `src/fast-food/etat.js`
- Modifier : `src/fast-food/main.js`, `src/fast-food/style.css`, `fast-food/index.html` (contenu des maquettes),
  `scripts/fast-food.test.mjs`

**Interfaces :**
- Produit : `export function doitJouer({ reduit, tactile, survol, visible }) -> boolean` (`src/fast-food/etat.js`,
  sans DOM, pour être testée par `node --test`).

- [ ] **Étape 1 : écrire le test**

```js
import { doitJouer } from '../src/fast-food/etat.js';

test('maquettes : quand elles s’animent', () => {
  const base = { reduit: false, tactile: false, survol: false, visible: true };
  assert.equal(doitJouer({ ...base, reduit: true, survol: true }), false);
  assert.equal(doitJouer({ ...base, survol: true }), true);
  assert.equal(doitJouer(base), false); // ordinateur : au survol seulement, comme Klaviyo
  assert.equal(doitJouer({ ...base, tactile: true }), true); // téléphone : à l'écran
  assert.equal(doitJouer({ ...base, tactile: true, visible: false }), false);
});
```

- [ ] **Étape 2 :** `npm test` → ÉCHEC (`etat.js` introuvable).
- [ ] **Étape 3 : écrire `doitJouer`** (animations réduites → jamais ; tactile → visible ; sinon survol).
- [ ] **Étape 4 : écrire `main.js`.** Ajoute `js` sur `<html>` ; `reduit` et `tactile` lus par `matchMedia`
  (`(prefers-reduced-motion: reduce)`, `(hover: none)`) ; un seul `IntersectionObserver` (seuil 0,35) qui pose `.vu`
  sur les `.apparait` et tient `visible` à jour pour chaque carte ; `pointerenter` / `pointerleave` pour `survol` ;
  à chaque changement, `carte.classList.toggle('joue', doitJouer(…))`. Une maquette qui s'arrête revient à son état
  final. La légende reçoit `.visible` tant qu'un bloc `[data-demo]` (maquettes, démonstration) est à l'écran.
- [ ] **Étape 5 : remplir les six maquettes** (HTML entre `<!-- demo -->`, animations CSS en `transform` et
  `opacity` seulement, une boucle de 4 à 6 s, état final = image de repos) selon la colonne « Preuve » du tableau.
- [ ] **Étape 6 :** `npm test` → PASS ; en local, survol d'une carte = elle joue, sortie = état final ; en
  émulation téléphone (390 × 844) elles jouent en défilant ; avec « animations réduites » émulées, rien ne bouge.
- [ ] **Étape 7 :** commit `Page fast food : maquettes animées au survol, à l'écran sur téléphone`.

### Tâche 4 : la démonstration et l'entrée dans le menu

**Fichiers :**
- Modifier : `fast-food/index.html` (section `.demo`), `src/fast-food/style.css`, `index.html`, `src/main.js`,
  `scripts/fast-food.test.mjs`

**Interfaces :**
- Consomme : `.legende`, `[data-demo]` (tâche 3).

- [ ] **Étape 1 : ajouter le test**

```js
test('le menu de l’accueil mène à la page', () => {
  assert.match(lire('index.html'), /<a class="menu__lien" href="\/fast-food\/"><span>Pour votre fast food<\/span><\/a>/);
});
```

- [ ] **Étape 2 :** `npm test` → ÉCHEC.
- [ ] **Étape 3 : la démonstration.** Un téléphone dessiné en CSS (cadre 9:19, `max-width: 340px`) qui montre le
  site de « Snack Démo » ; sur ordinateur le contenu défile dans le cadre (hauteur fixe, `overflow-y: auto`) ; sous
  700 px, pas de défilement dans le défilement : le cadre prend la hauteur de son contenu. `data-demo` sur la
  section, légende en clair sous le téléphone (hors `<!-- demo -->`).
- [ ] **Étape 4 : le menu.** Dans `index.html`, troisième `li` (`style="--i: 2"`) :
  `<a class="menu__lien" href="/fast-food/"><span>Pour votre fast food</span></a>` (pas de `data-ecran`). Dans
  `src/main.js`, le gestionnaire de clic qui fait défiler (`preventDefault` + `scrollTo`) n'est posé que sur les liens
  qui ont `data-ecran` ; le nouveau lien navigue normalement (et ferme le menu). `liens` garde les trois lignes :
  elles restent dans le cercle de Tab, et `marquerEcran` ignore déjà une ligne sans `data-ecran` (`NaN`).
- [ ] **Étape 5 :** `npm test` → PASS. Sur l'accueil (serveur `echo-dev`) : ouvrir le menu, « Nos réalisations » et
  « Vivez l'expérience » font toujours défiler ; « Pour votre fast food » ouvre `/fast-food/` ; Tab et Échap
  fonctionnent toujours.
- [ ] **Étape 6 :** commit `Page fast food : démonstration du snack inventé, et entrée dans le menu`.

### Tâche 5 : le poids de la page

**Fichiers :**
- Créer : `scripts/poids-page.mjs`, `scripts/poids-page.test.mjs`

**Interfaces :**
- Produit : `export function poidsPage(dist, page) -> { html, css, js, polices, autres, total }` (octets ; html,
  css, js comptés compressés gzip, woff2 tels quels) : `dist/<page>/index.html` + chaque fichier qu'il cite
  (`src`, `href`, `modulepreload`) + chaque `url(...)` des CSS cités. En ligne de commande :
  `node scripts/poids-page.mjs dist fast-food` affiche le détail et sort en erreur si `total > 100_000` ou
  `js > 6_000`.

- [ ] **Étape 1 : écrire le test** (dossier temporaire : un `index.html` qui cite `/assets/a.js`, `/assets/a.css`
  et `/fonts/f.woff2`, une CSS qui cite `url('/fonts/g.woff2')`, et un `/assets/inutile.js` non cité) : attendu
  `polices` = taille de `f.woff2` + `g.woff2`, `js` = gzip de `a.js` seul, `total` = somme des champs.
- [ ] **Étape 2 :** `npm test` → ÉCHEC.
- [ ] **Étape 3 : écrire `poidsPage`** (`node:zlib` `gzipSync`, chemins `/…` résolus depuis `dist`).
- [ ] **Étape 4 :** `npm test` → PASS ; `npm run build && node scripts/poids-page.mjs dist fast-food` → sous le
  budget. Au-dessus : alléger (maquettes, CSS) avant d'aller plus loin.
- [ ] **Étape 5 :** commit `Page fast food : contrôle du poids de la page`.

### Tâche 6 : captures et contrôle visuel

**Fichiers :**
- Créer : `scripts/fast-food-captures.mjs`

**Interfaces :**
- Produit : `node scripts/fast-food-captures.mjs <url> <dossier> [largeur hauteur] [--reduit] [--sans-js]`, navigateur
  par `trouverChrome()` (`scripts/chrome.mjs` ; Edge sur ce PC). Une capture par section (`accroche`, `problemes`,
  `benefices`, `demo`, `fin`) + une page entière ; sort en erreur si `document.documentElement.scrollWidth >
  innerWidth` ou si une erreur de page apparaît.

- [ ] **Étape 1 : écrire le script** (`--reduit` : `emulateMediaFeatures` `prefers-reduced-motion: reduce` ;
  `--sans-js` : `setJavaScriptEnabled(false)` ; en téléphone `isMobile` et `hasTouch`).
- [ ] **Étape 2 :** `npm run build`, serveur `echo-preview` (`.claude/launch.json`, port 4180), puis captures dans le bloc-notes de session :
  1440 × 810, 390 × 844, 360 × 740, 390 × 844 `--reduit`, 390 × 844 `--sans-js`. Attendu : aucune erreur, aucun
  débordement, le bouton visible au premier écran sur les trois tailles, la légende visible sur les maquettes, le
  texte complet sans JavaScript.
- [ ] **Étape 3 :** les montrer à Emile (`SendUserFile`), corriger ce qu'il demande, recapturer.
- [ ] **Étape 4 :** commit `Page fast food : script de captures`.

### Tâche 7 : mémoire, envoi, fusion

**Fichiers :**
- Créer : `docs/journal/AAAA-MM-JJ-emile-page-fast-food.md` (modèle `docs/journal/README.md`)
- Modifier : `CLAUDE.md` (troisième page dans « Le site », script de captures dans « Commandes »), `TODO.md`

- [ ] **Étape 1 :** `TODO.md` : cocher « Section restaurants » si Emile confirme que c'est cette page ; la section
  « Page fast food » liste les `[À COMPLÉTER]` restants et « pas vérifié sur un vrai téléphone ».
- [ ] **Étape 2 :** entrée de journal (fait, difficultés, solutions, reste à faire) ; commit
  `Journal : page fast food`.
- [ ] **Étape 3 :** `npm test && npm run build` → tout vert.
- [ ] **Étape 4 :** `git push -u origin emile/page-fast-food`, PR vers `main` avec le modèle pré-rempli (cases
  cochées seulement si faites). Sur l'adresse d'aperçu Vercel : `/fast-food/` **et** `/fast-food` (sans barre)
  s'ouvrent ; sinon, ajouter dans `vercel.json` la redirection `{ "source": "/fast-food", "destination":
  "/fast-food/" }`. Captures ordinateur et téléphone sur l'aperçu.
- [ ] **Étape 5 :** fusion « Squash and merge » quand `verif`, `secrets` et `journal` sont verts ; puis
  `npm run coord -- fin`.
