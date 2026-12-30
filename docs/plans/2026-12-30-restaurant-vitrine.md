# Page restaurant « La vitrine » : plan d'implémentation

> **Pour les agents :** SOUS-SKILL REQUIS : `superpowers:subagent-driven-development` (conseillé) ou
> `superpowers:executing-plans`, tâche par tâche. Les étapes se cochent (`- [ ]`).

**But :** la page `/restaurant/` prouve le niveau d'echo au lieu de le promettre : elle reste noire, et trois sites de
démonstration y apportent la couleur, juste après le film.

**Architecture :** toujours une page Vite sans bibliothèque : le HTML porte tout le texte, `main.js` ne fait qu'animer.
Les images viennent des démonstrations existantes, par trois petits scripts qu'on peut relancer. Chaque tâche laisse la
page publiable et les tests verts.

**Technique :** Vite 8, JavaScript natif, CSS, `node --test`, puppeteer-core, ffmpeg. three.js sert seulement à filmer
le burger sur l'ordinateur de développement : la page ne le charge pas.

**Demande :** critique esthétique du 30 décembre 2026 (note 5/10, 26 points), puis choix d'Emile : direction « La
vitrine ». Les 26 points et la tâche qui y répond sont dans le tableau « Couverture », à la fin.

**État du plan :** validé par Emile le 30 décembre, avec deux changements : Beit Mezzé à la place de Maison Braise, et un
avant / après de Gros Bun à faire glisser. Tout le code ci-dessous a été essayé hors du dépôt, sur une copie de `main` :
tests verts, construction réussie, aucun débordement en 1440, 820, 390 et 360 px, contrôlé aussi sans JavaScript et avec
« animations réduites ». Le curseur a été essayé à la souris, au doigt (simulé) et au clavier. Jamais vu sur un vrai
téléphone.

**Depuis, à la demande d'Emile (30 décembre) :** le bouton pour descendre est devenu « Voir des exemples », bien plus
gros ; les sites de la vitrine s'ouvrent au clic, avec « Revenir en arrière » ; les animations des cartes rejouent. Ces
trois points remplacent ce que dit le plan plus bas (captures non cliquables, histoires jouées une fois).

## En bref, pour Emile

| Partie | Aujourd'hui | Après |
| --- | --- | --- |
| Premier écran | titre sur le visage, film assombri, bouton noir | film dégagé, texte en bas, bouton blanc, film recadré pour le téléphone |
| Juste après | liste des problèmes | **la vitrine** : Gros Bun, Osteria Lucia, Beit Mezzé, puis le bouton |
| Ce qui vous coûte des clients | petite liste | mêmes phrases, en grand |
| Ce que votre site change | six cartes noires identiques | cinq blocs en couleur, dont un burger qui tourne et un **avant / après à faire glisser** |
| Démonstration | téléphone « Snack Démo » | supprimé, remplacé par la vitrine |
| Fin | fond noir, page qui s'arrête net | photo de salle, trois étapes, bouton, pied de page |

Poids au premier chargement : 45 Ko, comme aujourd'hui. S'y ajoutent 570 Ko d'images prises au défilement. Film sur
téléphone : 2 Mo au lieu de 3,4.

**Validé par Emile le 30 décembre :**

1. **Les trois sites montrés :** Gros Bun (jaune), Osteria Lucia (rouge) et Beit Mezzé (vert cèdre), la maquette d'echo
   pour un restaurant libanais fictif.
2. **L'avant / après :** le même Gros Bun, mal fait puis bien fait, avec une poignée à faire glisser.
3. **Les captures de la vitrine ne sont pas cliquables**, pour garder une seule action sur la page.
4. **Les textes nouveaux :** « Trois restaurants inventés, trois sites imaginés par echo. », « Réponse sous 48 h. Ou
   écrivez à contact@echoagence.com », « Agence de création de sites web », « Découvrir echo », et le « ? » ajouté à
   « À quoi ressemblerait le vôtre ? ». Ajouté depuis, à relire : « Faites glisser pour comparer. »
5. **Ce qui disparaît :** « Le bouton n'ouvre rien ? », la carte « Vous ne touchez à rien » (ses trois étapes passent en
   fin de page) et l'animation au survol.

**Bloquant avant la mise en ligne, pas avant de coder :** la recherche de marque sur les trois noms (tâche 8, étape 1).

Ne changent pas : le titre, la phrase de fin et le texte juste avant, l'ordre des plans du film, la police Sora.

## Contraintes globales

- Rien d'inventé dans les textes visibles. Le contenu fictif est entre `<!-- demo -->` et `<!-- /demo -->`, avec la
  mention « Démonstration : restaurants, plats et prix inventés. » juste dessous.
- Aucun chiffre hors démonstration, sauf « Réponse sous 48 h. ».
- Une seule action, le même lien partout : `mailto:contact@echoagence.com?subject=Ma%20maquette%20gratuite`. Seuls
  autres liens permis : `/` et les ancres de la page.
- Tout le texte se lit sans JavaScript ; avec « animations réduites », rien ne bouge et aucun film n'est téléchargé.
- Premier chargement : 100 Ko au plus hors films, JavaScript 6 Ko au plus. Images au défilement : 700 Ko au plus.
- Textes français avec apostrophe courbe (’) et espace insécable (U+00A0) avant `?`, `!`, `:`, `€` et dans « 48 h » :
  les blocs ci-dessous les contiennent déjà, les copier tels quels.
- Dépôt public : aucune clé, aucune donnée de client. Commits en français, terminés par la ligne d'attribution de la
  session.
- Une autre session peut travailler dans le dossier principal : tout se fait dans un worktree.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `restaurant/index.html` | tout le texte et la structure |
| `src/restaurant/style.css` | mise en page, premier écran, vitrine, fin |
| `src/restaurant/maquettes.css` | les cinq maquettes et leurs animations (réécrit) |
| `src/restaurant/main.js`, `etat.js` | films, en-tête, apparitions, maquettes, avant / après (réécrits) |
| `public/restaurant/plan.svg` | nouveau : le plan de ville de « On vous trouve » |
| `public/restaurant/vitrine/*.webp`, `avant.webp`, `avant-mobile.webp`, `apres.webp`, `partage.jpg` | nouveaux, faits par `scripts/restaurant-images.mjs` |
| `scripts/restaurant-avant.html` | nouveau : le « Gros Bun mal fait », photographié et jamais publié |
| `public/restaurant/burger-tour.mp4`, `.webp` | nouveaux, faits par `scripts/restaurant-burger.mjs` |
| `public/restaurant/service-portrait.mp4` | nouveau, fait par `scripts/restaurant-film-portrait.sh` |
| `scripts/poids-page.mjs`, `scripts/restaurant-captures.mjs` | adaptés à la nouvelle page |
| `scripts/restaurant.test.mjs`, `scripts/poids-page.test.mjs` | tests |

**Appliquer un bloc `diff` :** l'enregistrer dans un fichier temporaire hors du dépôt, puis `git apply --3way <fichier>`.

## Préparation

- [ ] Créer le worktree, installer, se déclarer (depuis le dossier principal) :

```bash
git fetch origin
git worktree add .claude/worktrees/restaurant-vitrine -b emile/restaurant-vitrine origin/main
cd .claude/worktrees/restaurant-vitrine
npm ci
npm run coord -- debut "Page restaurant : la vitrine" restaurant/index.html src/restaurant/ public/restaurant/ scripts/poids-page.mjs
```

- [ ] Lancer le serveur en tâche de fond, et le garder pour toute la suite : `npx vite --port 5193 --strictPort`.

---

### Tâche 1 : peser à part les images chargées au défilement

Sans cela, le contrôle de poids compterait toutes les images dans les 100 Ko du premier chargement.

**Fichiers :**
- Modifier : `scripts/poids-page.mjs`
- Test : `scripts/poids-page.test.mjs`

**Interfaces :**
- Produit : `poidsPage(dist, page)` rend un champ de plus, `plusTard` (octets des `<img loading="lazy">`), hors de
  `total` ; `BUDGET.plusTard = 700_000`.

- [ ] **Étape 1 : écrire le test**

```diff
diff --git a/scripts/poids-page.test.mjs b/scripts/poids-page.test.mjs
--- a/scripts/poids-page.test.mjs
+++ b/scripts/poids-page.test.mjs
@@ -43,3 +43,17 @@ test('poidsPage compte le film et son image fixe à part, hors du total soumis a
   assert.equal(p.autres, 0);
   assert.equal(p.total, p.html + p.js + p.css + p.polices + p.autres);
 });
+
+test('poidsPage compte à part les images chargées au défilement (loading="lazy")', () => {
+  const dist = mkdtempSync(join(tmpdir(), 'echo-poids-'));
+  const html =
+    '<img src="/i/haut.webp" alt="" /><img src="/i/haut.webp" alt="" loading="lazy" /><img src="/i/bas.webp" alt="" loading="lazy" />';
+  ecrire(dist, 'page/index.html', html);
+  ecrire(dist, 'i/haut.webp', 'h'.repeat(40));
+  ecrire(dist, 'i/bas.webp', 'b'.repeat(500));
+
+  const p = poidsPage(dist, 'page');
+  assert.equal(p.autres, 40); // affichée dès le début : dans le total, même si elle resert plus bas
+  assert.equal(p.plusTard, 500);
+  assert.equal(p.total, p.html + p.js + p.css + p.polices + p.autres);
+});
```

- [ ] **Étape 2 : le voir échouer.** `node --test scripts/poids-page.test.mjs` : 1 échec (« compte à part les images »).

- [ ] **Étape 3 : adapter le script**

```diff
diff --git a/scripts/poids-page.mjs b/scripts/poids-page.mjs
--- a/scripts/poids-page.mjs
+++ b/scripts/poids-page.mjs
@@ -4,17 +4,22 @@
 // html, css et js : compressés gzip (comme les sert Vercel) ; polices et images : telles quelles.
 // Sort en erreur au-dessus du budget de la page restaurant (100 Ko en tout, 6 Ko de JavaScript).
 // Le film (vidéos et image fixe d'un <video>) est compté à part, sans plafond : il n'entre pas dans le total.
+// Les images en loading="lazy" aussi (« plusTard »), avec leur propre plafond : le navigateur les prend après le texte.
 import { readFileSync } from 'node:fs';
 import { join } from 'node:path';
 import { fileURLToPath } from 'node:url';
 import { gzipSync } from 'node:zlib';
 
-export const BUDGET = { total: 100_000, js: 6_000 };
+export const BUDGET = { total: 100_000, js: 6_000, plusTard: 700_000 };
 
 export function poidsPage(dist, page) {
   const lire = (chemin) => readFileSync(join(dist, chemin));
   const html = lire(join(page, 'index.html'));
-  const cites = new Set([...html.toString().matchAll(/(?:src|href|poster)="(\/[^"#?]+)/g)].map((m) => m[1]));
+  const auDefilement = /<img\b[^>]*\bloading="lazy"[^>]*>/g;
+  const debut = html.toString().replace(auDefilement, '');
+  const cites = new Set([...debut.matchAll(/(?:src|href|poster)="(\/[^"#?]+)/g)].map((m) => m[1]));
+  const images = new Set((html.toString().match(auDefilement) ?? []).map((img) => img.match(/\bsrc="(\/[^"#?]+)/)[1]));
+  const plusTard = [...images].filter((i) => !cites.has(i)).reduce((somme, i) => somme + lire(i).length, 0);
   for (const css of [...cites].filter((c) => c.endsWith('.css'))) {
     for (const m of lire(css).toString().matchAll(/url\(\s*['"]?(\/[^'")?#]+)/g)) cites.add(m[1]);
   }
@@ -29,14 +34,14 @@ export function poidsPage(dist, page) {
     else if (/\.woff2?$/.test(c)) poids.polices += contenu.length;
     else poids.autres += contenu.length;
   }
-  return { ...poids, total: poids.html + poids.css + poids.js + poids.polices + poids.autres, film };
+  return { ...poids, total: poids.html + poids.css + poids.js + poids.polices + poids.autres, plusTard, film };
 }
 
 if (process.argv[1] === fileURLToPath(import.meta.url)) {
   const [dist = 'dist', page = 'restaurant'] = process.argv.slice(2);
   const p = poidsPage(dist, page);
   for (const [cle, octets] of Object.entries(p)) console.log(`${cle.padEnd(8)} ${(octets / 1000).toFixed(1).padStart(6)} Ko`);
-  const trop = [p.total > BUDGET.total && 'total', p.js > BUDGET.js && 'js'].filter(Boolean);
+  const trop = [p.total > BUDGET.total && 'total', p.js > BUDGET.js && 'js', p.plusTard > BUDGET.plusTard && 'plusTard'].filter(Boolean);
   if (trop.length) {
     console.error(`au-dessus du budget : ${trop.join(', ')}`);
     process.exit(1);
```

- [ ] **Étape 4 : le voir passer.** `node --test scripts/poids-page.test.mjs` : 0 échec.

- [ ] **Étape 5 : enregistrer**

```bash
git add scripts/poids-page.mjs scripts/poids-page.test.mjs
git commit -m "Poids des pages : les images chargées au défilement sont comptées à part"
```

---

### Tâche 2 : fabriquer les images et les films

**Fichiers :**
- Créer : `scripts/restaurant-avant.html`, `scripts/restaurant-images.mjs`, `scripts/restaurant-burger.mjs`,
  `scripts/restaurant-burger-page.js`, `scripts/restaurant-film-portrait.sh`, et les images et films de `public/restaurant/`
- Modifier : `restaurant/SOURCES.md`
- Test : `scripts/restaurant.test.mjs`

**Interfaces :**
- Produit : `/restaurant/vitrine/{gros-bun,osteria-lucia,beit-mezze}.webp` (560 × 1212), `/restaurant/avant.webp` et
  `/restaurant/apres.webp` (1400 × 700), `/restaurant/avant-mobile.webp` (560 × 747), `/restaurant/partage.jpg`
  (1200 × 630), `/restaurant/burger-tour.{mp4,webp}` (1280 × 720, fond `#f2b705`), `/restaurant/service-portrait.mp4`
  (810 × 1080, 13 s, sans son).

- [ ] **Étape 1 : écrire le test**

```diff
diff --git a/scripts/restaurant.test.mjs b/scripts/restaurant.test.mjs
--- a/scripts/restaurant.test.mjs
+++ b/scripts/restaurant.test.mjs
@@ -2,7 +2,7 @@
 import { test } from 'node:test';
 import assert from 'node:assert/strict';
 import { readFileSync } from 'node:fs';
-import { existsSync } from 'node:fs';
+import { existsSync, statSync } from 'node:fs';
 import { doitJouer, filmDoitJouer } from '../src/restaurant/etat.js';
 
 const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
@@ -158,3 +158,24 @@ test('la phrase « echo fait le site… » est en fin de page, juste avant « Et
 test('le titre du premier écran est celui choisi par Emile', () => {
   assert.match(page, /<h1 class="accroche__titre leve">Le bon restaurant, c’est celui qu’on trouve\.<\/h1>/);
 });
+
+test('les images et les films tirés des démonstrations sont là, à leur poids', () => {
+  const plafonds = {
+    'vitrine/gros-bun.webp': 80_000,
+    'vitrine/osteria-lucia.webp': 80_000,
+    'vitrine/beit-mezze.webp': 80_000,
+    'avant.webp': 120_000,
+    'avant-mobile.webp': 80_000,
+    'apres.webp': 120_000,
+    'burger-tour.webp': 60_000,
+    'burger-tour.mp4': 900_000,
+    'service-portrait.mp4': 3_000_000,
+    'partage.jpg': 200_000,
+  };
+  const sources = lire('restaurant/SOURCES.md');
+  for (const [f, plafond] of Object.entries(plafonds)) {
+    const { size } = statSync(new URL(`../public/restaurant/${f}`, import.meta.url));
+    assert.ok(size > 0 && size <= plafond, `${f} : ${size} octets pour ${plafond}`);
+    assert.ok(sources.includes(f), `${f} absent de restaurant/SOURCES.md`);
+  }
+});
```

- [ ] **Étape 2 : le voir échouer.** `node --test scripts/restaurant.test.mjs` : 1 échec (`ENOENT`).

- [ ] **Étape 3 : créer `scripts/restaurant-avant.html`** (les polices de l'image viennent de Windows : la refaire
  ailleurs peut changer son allure)

```html
<!doctype html>
<!-- Le « Gros Bun mal fait » de l'avant / après de la page restaurant : même nom, mêmes plats, mêmes prix que
     demos/gros-bun/, avec les défauts qu'on voit vraiment. Jamais publié : scripts/restaurant-images.mjs le photographie.
     Pas de balise viewport, exprès : sur un téléphone, tout devient minuscule. -->
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <title>Bienvenue chez Gros Bun</title>
    <style>
      html { background: #fff3b8; }
      body { margin: 0; background: #fff3b8; color: #222; font: 16px/1.3 'Times New Roman', Times, serif; }
      .page { width: 960px; min-height: 700px; margin: 0 auto; border: solid #b5651d; border-width: 0 3px; background: #fffdf0; overflow: hidden; }
      .tete { display: flex; align-items: center; gap: 24px; height: 118px; padding: 0 18px; background: linear-gradient(90deg, #c00, #f90 60%, #ff0); }
      .tete img { width: 150px; height: 92px; border: 3px outset #eee; filter: blur(1.2px); }
      h1 { margin: 0; color: #ff0; font: italic bold 58px 'Comic Sans MS', 'Comic Sans', cursive; text-shadow: 3px 3px 0 #000, 5px 5px 3px #0008; }
      .menu { display: flex; background: #ccc; border-bottom: 2px solid #666; }
      .menu a { padding: 5px 17px; border: 2px outset #eee; font: bold 14px Arial, sans-serif; }
      a { color: #00c; text-decoration: underline; }
      .defile { margin: 8px 0; color: #c00; font: bold 18px 'Comic Sans MS', cursive; text-align: center; white-space: nowrap; }
      .colonnes { display: grid; grid-template-columns: 270px 1fr 200px; gap: 16px; padding: 0 14px; }
      h2 { margin: 0 0 6px; color: #080; font: bold 21px 'Comic Sans MS', cursive; text-decoration: underline; }
      .carte { font-size: 17px; }
      .carte p { margin: 0 0 9px; }
      .photo { display: block; width: 100%; height: 286px; border: 1px solid #000; filter: blur(2.4px) saturate(0.6) brightness(0.85); }
      .cadre { overflow: hidden; border: 4px ridge #b5651d; }
      .legende { margin: 3px 0 10px; font: italic 12px Arial, sans-serif; text-align: center; }
      .casse { display: inline-flex; align-items: flex-start; gap: 4px; width: 196px; height: 112px; padding: 4px; border: 1px solid #999; background: #fff; font: 12px Arial, sans-serif; }
      .casse::before { content: ''; flex: none; width: 14px; height: 16px; border: 1px solid #888; background: linear-gradient(135deg, #9cf 45%, #fff 45% 55%, #6b6 55%); }
      .travaux { margin-bottom: 12px; padding: 7px; border: 9px solid; border-image: repeating-linear-gradient(45deg, #000 0 10px, #fc0 10px 20px) 9; background: #fff; font: bold 14px Arial, sans-serif; text-align: center; }
      .suite { padding: 0 14px 30px; text-align: center; }
      .suite img { width: 296px; height: 150px; margin: 4px; border: 4px ridge #b5651d; filter: blur(1.6px) saturate(0.7); }
      .suite p { margin: 14px 0; font-size: 18px; }
      .pied { margin: 12px 0; padding-top: 6px; border-top: 1px solid #b5651d; font: 11px Arial, sans-serif; text-align: center; }
      .pied b { padding: 1px 4px; background: #000; color: #0f0; font-family: 'Courier New', monospace; letter-spacing: 3px; }
    </style>
  </head>
  <body>
    <div class="page">
      <div class="tete"><img src="/demos/gros-bun/img/frites-900.webp" alt="" /><h1>GROS BUN</h1></div>
      <div class="menu"><a href="#">Accueil</a><a href="#">La carte (PDF)</a><a href="#">Photos</a><a href="#">Livre d'or</a><a href="#">Plan d'accès</a><a href="#">Contact</a></div>
      <p class="defile">*** Bienvenue sur le site du restaurant Gros Bun à Lille !!! ***</p>
      <div class="colonnes">
        <div class="carte">
          <h2>Nos burgers :</h2>
          <p>- Le Simple d'esprit..............9.50€</p>
          <p>- Le Double qui tache .......12€</p>
          <p>- LE CH'TI MAROILLES : 13 euros</p>
          <p>- Le Bacon de compétition....13,5€</p>
          <p>- Le Piquant pas méchant 12.50</p>
          <p>- Frites maison (petite)........3€50</p>
          <p><a href="#">Cliquez ici</a> pour télécharger la carte complète (carte_V3_finale.pdf, 14 Mo)</p>
          <p><font color="red"><b>ATTENTION les prix ont changé, nous demander !</b></font></p>
        </div>
        <div>
          <div class="cadre"><img class="photo" src="/demos/gros-bun/img/mains-900.webp" alt="" /></div>
          <p class="legende">Un de nos burgers (photo non contractuelle)</p>
          <span class="casse">photo_salle_2.JPG</span> <span class="casse">IMG_0412.jpg</span>
        </div>
        <div>
          <div class="travaux">PAGE EN<br />CONSTRUCTION</div>
          <h2>Horaires :</h2>
          <p style="margin: 0 0 12px">Ouvert midi et soir sauf exceptions, voir notre page <a href="#">Facebook</a></p>
          <h2>Réserver :</h2>
          <p style="margin: 0">Laissez-nous un message dans le <a href="#">livre d'or</a>.</p>
        </div>
      </div>
      <p class="pied">Site optimisé pour Internet Explorer en 1024 x 768 - Vous êtes le visiteur n° <b>000412</b></p>
      <!-- sous le premier écran d'un ordinateur : ne se voit que sur la version téléphone -->
      <div class="suite">
        <h2>Nos photos :</h2>
        <img src="/demos/gros-bun/img/frites-900.webp" alt="" /><img src="/demos/gros-bun/img/milkshake-900.webp" alt="" /><img src="/demos/gros-bun/img/plaque-900.webp" alt="" />
        <p><b>Pour venir :</b> c'est facile, demandez le chemin aux voisins ou <a href="#">imprimez le plan (PDF)</a>.</p>
        <div class="travaux" style="margin: 0 auto 16px; width: 420px">PAGE EN CONSTRUCTION - REVENEZ BIENTÔT</div>
        <p style="color: #c00; font: bold 20px 'Comic Sans MS', cursive">Commande par téléphone aux heures d'ouverture !!!</p>
        <p><a href="#">Retour en haut</a> | <a href="#">Livre d'or</a> | <a href="#">Ajouter aux favoris</a></p>
      </div>
    </div>
  </body>
</html>
```

- [ ] **Étape 4 : créer `scripts/restaurant-images.mjs`**

```js
// Images de la page restaurant tirées des sites de démonstration (réseau nécessaire : Beit Mezzé est en ligne) :
//   npm run dev   (dans un autre terminal), puis
//   node scripts/restaurant-images.mjs <url>
// Écrit dans public/restaurant/ : vitrine/<site>.webp (le premier écran de chaque site sur un téléphone),
// avant.webp, avant-mobile.webp et apres.webp (l'avant / après de Gros Bun, l'avant venant de restaurant-avant.html) et
// partage.jpg (l'image montrée quand on partage le lien de la page).
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import { optionsGpu, trouverChrome } from './chrome.mjs';

const [url = 'http://localhost:5173'] = process.argv.slice(2);
const racine = 'public/restaurant';
const dossier = `${racine}/vitrine`;
const TELEPHONE = { width: 390, height: 844, deviceScaleFactor: 560 / 390, isMobile: true, hasTouch: true };
const ORDINATEUR = { width: 1600, height: 800, deviceScaleFactor: 1400 / 1600 };
const PRISES = [
  { adresse: `${url}/demos/gros-bun/`, ecran: TELEPHONE, fichier: `${dossier}/gros-bun.webp` },
  { adresse: `${url}/demos/osteria-lucia/`, ecran: TELEPHONE, fichier: `${dossier}/osteria-lucia.webp` },
  // Beit Mezzé : on défile jusqu'à son en-tête, sous son bandeau « maquette » (la page restaurant a sa propre mention)
  { adresse: 'https://beit-mezze-maquette.netlify.app/', ecran: TELEPHONE, fichier: `${dossier}/beit-mezze.webp`, depuis: 'header' },
  { adresse: `${url}/demos/gros-bun/`, ecran: ORDINATEUR, fichier: `${racine}/apres.webp` },
  { adresse: `${url}/scripts/restaurant-avant.html`, ecran: { width: 1400, height: 700 }, fichier: `${racine}/avant.webp` },
  { adresse: `${url}/scripts/restaurant-avant.html`, ecran: { ...TELEPHONE, height: 520 }, fichier: `${racine}/avant-mobile.webp` },
];
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(dossier, { recursive: true });

const nav = await puppeteer.launch({ executablePath: trouverChrome(), headless: true, args: optionsGpu() });
try {
  // l'une après l'autre : un onglet caché ne dessine pas sa 3D
  for (const { adresse, ecran, fichier, depuis } of PRISES) {
    const p = await nav.newPage();
    await p.setViewport(ecran);
    await p.goto(adresse, { waitUntil: 'load' });
    if (depuis) await p.evaluate((s) => window.scrollTo(0, document.querySelector(s).getBoundingClientRect().top), depuis);
    await attendre(adresse.endsWith('.html') ? 500 : 6000); // films, objets 3D et entrées en scène
    await p.screenshot({ path: fichier, type: 'webp', quality: 80 });
    await p.close();
    console.log(fichier, Math.round(statSync(fichier).size / 1000), 'Ko');
  }

  const image = (site) => `data:image/webp;base64,${readFileSync(`${dossier}/${site}.webp`).toString('base64')}`;
  const police = readFileSync('public/fonts/Sora-latin.woff2').toString('base64');
  const p = await nav.newPage();
  await p.setViewport({ width: 1200, height: 630 });
  await p.setContent(`<style>
    @font-face { font-family: Sora; font-weight: 100 800; src: url(data:font/woff2;base64,${police}) }
    body { margin: 0; width: 1200px; height: 630px; overflow: hidden; position: relative; background: #000; color: #f5f5f7; font-family: Sora }
    b { position: absolute; left: 64px; top: 52px; font-size: 44px; font-weight: 600; letter-spacing: -.06em }
    h1 { position: absolute; left: 64px; bottom: 56px; width: 500px; margin: 0; font-size: 60px; font-weight: 600; letter-spacing: -.05em; line-height: 1.04 }
    img { position: absolute; width: 232px; border: 7px solid #1c1c20; border-radius: 36px }
  </style><b>echo</b><h1>Un site pour votre restaurant</h1>
  <img src="${image('gros-bun')}" style="left: 600px; top: 150px"><img src="${image('osteria-lucia')}" style="left: 794px; top: 50px"><img src="${image('beit-mezze')}" style="left: 988px; top: 190px">`);
  await p.evaluate(() => document.fonts.ready);
  await attendre(300);
  await p.screenshot({ path: 'public/restaurant/partage.jpg', type: 'jpeg', quality: 82 });
  console.log('partage.jpg', Math.round(statSync('public/restaurant/partage.jpg').size / 1000), 'Ko');
} finally {
  await nav.close();
}
```

- [ ] **Étape 5 : créer `scripts/restaurant-burger-page.js`**

```js
// Chargé par scripts/restaurant-burger.mjs dans une page servie par Vite (npm run dev) : dessine le burger de Gros Bun
// sur un fond uni, à un angle donné. Même lumière et même cadrage que demos/gros-bun/burger3d.js.
import {
  Box3, Color, DirectionalLight, Group, NeutralToneMapping, PerspectiveCamera, PMREMGenerator, Scene, SRGBColorSpace,
  Vector3, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export async function preparer({ largeur, hauteur, fond }) {
  const toile = document.createElement('canvas');
  const rendu = new WebGLRenderer({ canvas: toile, antialias: true, preserveDrawingBuffer: true });
  rendu.setSize(largeur, hauteur, false);
  rendu.outputColorSpace = SRGBColorSpace;
  rendu.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(rendu);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const soleil = new DirectionalLight(0xfff3e0, 1.7);
  soleil.position.set(-3, 6, 5);
  scene.add(soleil);
  // fond transparent, puis aplat posé dessous en 2D : le ton exact, que le rendu 3D ne modifie pas
  rendu.setClearColor(new Color(0x000000), 0);

  const { scene: objet } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/demos/gros-bun/modeles/burger.glb');
  const boite = new Box3().setFromObject(objet);
  const taille = boite.getSize(new Vector3());
  objet.position.sub(boite.getCenter(new Vector3()));
  const tourne = new Group();
  tourne.add(objet);
  tourne.scale.setScalar(2 / Math.max(taille.x, taille.y, taille.z));
  scene.add(tourne);

  const camera = new PerspectiveCamera(26, largeur / hauteur, 0.1, 50);
  const distance = 1.32 / Math.tan((camera.fov * Math.PI) / 360);
  camera.position.set(0, Math.sin(0.2) * distance, Math.cos(0.2) * distance);
  camera.lookAt(0, -0.11, 0); // le burger au milieu de l'image

  const image = document.createElement('canvas');
  image.width = largeur;
  image.height = hauteur;
  const pinceau = image.getContext('2d');
  return (part) => {
    tourne.rotation.y = -0.5 + part * Math.PI * 2;
    rendu.render(scene, camera);
    pinceau.fillStyle = fond;
    pinceau.fillRect(0, 0, largeur, hauteur);
    pinceau.drawImage(toile, 0, 0);
    return image.toDataURL('image/png').split(',')[1];
  };
}
```

- [ ] **Étape 6 : créer `scripts/restaurant-burger.mjs`**

```js
// Le burger qui tourne de la page restaurant, filmé à partir de l'objet 3D de Gros Bun :
//   npm run dev   (dans un autre terminal), puis
//   node scripts/restaurant-burger.mjs <url>
// Écrit public/restaurant/burger-tour.mp4 (un tour, en boucle) et public/restaurant/burger-tour.webp (image fixe).
// Il faut ffmpeg.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import puppeteer from 'puppeteer-core';
import { optionsGpu, trouverChrome } from './chrome.mjs';

const [url = 'http://localhost:5173'] = process.argv.slice(2);
const L = 1280;
const H = 720;
const IMAGES = 150; // 6 s à 25 images par seconde
const sortie = 'public/restaurant/burger-tour';
const dossier = mkdtempSync(join(tmpdir(), 'echo-burger-'));

const nav = await puppeteer.launch({ executablePath: trouverChrome(), headless: true, args: optionsGpu() });
try {
  const p = await nav.newPage();
  await p.goto(`${url}/restaurant/`, { waitUntil: 'load' });
  const charger = () =>
    p.evaluate(async (o) => {
      const { preparer } = await import('/scripts/restaurant-burger-page.js');
      window.__dessiner = await preparer(o);
    }, { largeur: L, hauteur: H, fond: '#f2b705' });
  // la première fois, Vite découvre three.js et recharge la page : on recommence une fois
  await charger().catch(() => new Promise((r) => setTimeout(r, 3000)).then(charger));
  for (let k = 0; k < IMAGES; k++) {
    const png = await p.evaluate((part) => window.__dessiner(part), k / IMAGES);
    writeFileSync(join(dossier, `${String(k).padStart(3, '0')}.png`), Buffer.from(png, 'base64'));
  }
} finally {
  await nav.close();
}
const ffmpeg = (...args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
// bt709 écrit en toutes lettres : sans lui, certains navigateurs décalent le jaune
ffmpeg('-framerate', '25', '-i', join(dossier, '%03d.png'), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-movflags', '+faststart', `${sortie}.mp4`);
ffmpeg('-i', join(dossier, '000.png'), '-c:v', 'libwebp', '-quality', '82', `${sortie}.webp`);
rmSync(dossier, { recursive: true });
console.log(`${sortie}.mp4 et .webp : ok`);
```

- [ ] **Étape 7 : créer `scripts/restaurant-film-portrait.sh`** (les fondus du montage d'origine sont coupés, puis refaits
  entre plans recadrés ; le dernier nombre de chaque ligne `plan` est le bord gauche du cadre)

```bash
#!/usr/bin/env bash
# Film du premier écran pour les téléphones : mêmes plans, même ordre, chacun recadré en 3:4 autour de son sujet.
set -e
src="$1"; out="$2"
f="[0:v]split=7[a][b][c][d][e][f][g];"
plan() { f+="[$1]trim=$2:$3,setpts=PTS-STARTPTS,crop=810:1080:$4:0,fps=25,settb=1/25[$1$1];"; }
plan a 0.00 3.10 575    # la femme à la tablette
plan b 3.85 5.55 507    # le flambé
plan c 6.40 8.35 825    # la pizza servie
plan d 9.00 11.30 800   # le plateau
plan e 11.85 13.80 555  # le wok
plan g 17.80 20.10 745  # la pizza sur la table
plan f 14.65 16.80 700  # la borne de commande
f+="[aa][bb]xfade=duration=0.4:offset=2.70[x1];[x1][cc]xfade=duration=0.4:offset=4.00[x2];"
f+="[x2][dd]xfade=duration=0.4:offset=5.55[x3];[x3][ee]xfade=duration=0.4:offset=7.45[x4];"
f+="[x4][ff]xfade=duration=0.4:offset=9.00[x5];[x5][gg]xfade=duration=0.4:offset=10.75,format=yuv420p[v]"
ffmpeg -v error -y -i "$src" -filter_complex "$f" -map "[v]" -an -c:v libx264 -preset slow -crf 25 -movflags +faststart "$out"
```

- [ ] **Étape 8 : tout fabriquer** (serveur lancé, réseau nécessaire pour Beit Mezzé ; environ une minute)

```bash
bash scripts/restaurant-film-portrait.sh public/restaurant/service.mp4 public/restaurant/service-portrait.mp4
node scripts/restaurant-images.mjs http://localhost:5193
node scripts/restaurant-burger.mjs http://localhost:5193
```

Attendu : film vers 2 Mo, images de 45 à 65 Ko, partage vers 87 Ko, burger vers 570 Ko et 30 Ko. Regarder chaque image :
les sites sont entiers, sans objet 3D manquant ni bandeau. Dans le film (`ffmpeg -i
public/restaurant/service-portrait.mp4 -vf "fps=2,scale=150:-1,tile=9x3" -frames:v 1 <hors du dépôt>.png`), le sujet de
chaque plan est au milieu.

- [ ] **Étape 9 : noter la provenance**

```diff
diff --git a/restaurant/SOURCES.md b/restaurant/SOURCES.md
--- a/restaurant/SOURCES.md
+++ b/restaurant/SOURCES.md
@@ -17,3 +17,20 @@ femme à la tablette, le flambé, la pizza servie, le plateau, le wok, la borne
 Retenus au départ mais absents du montage : le burger (Pixabay, https://pixabay.com/videos/hamburger-burger-beef-beef-patty-36007/)
 et les brochettes de kebab (Pixabay, https://pixabay.com/videos/kebab-turkish-cuisine-meat-grill-95386/), retirées
 le 21 décembre à la demande d'Emile.
+
+## Images et films tirés des sites de démonstration
+
+Rien n'est retouché à la main : tout se refait avec les scripts, `npm run dev` lancé à côté.
+
+| Fichier (`public/restaurant/`) | D'où il vient | Pour le refaire |
+| --- | --- | --- |
+| `service-portrait.mp4` | le film ci-dessus, chaque plan recadré en 3:4 autour de son sujet, pour les téléphones | `bash scripts/restaurant-film-portrait.sh public/restaurant/service.mp4 public/restaurant/service-portrait.mp4` |
+| `vitrine/gros-bun.webp`, `vitrine/osteria-lucia.webp` | premier écran de ces deux sites sur un téléphone (images : `demos/<site>/SOURCES.md`) | `node scripts/restaurant-images.mjs <url>` |
+| `vitrine/beit-mezze.webp` | premier écran de la maquette d'echo https://beit-mezze-maquette.netlify.app, restaurant fictif | même commande |
+| `apres.webp` | premier écran de Gros Bun sur un ordinateur | même commande |
+| `avant.webp`, `avant-mobile.webp` | un « Gros Bun mal fait », dessiné exprès (`scripts/restaurant-avant.html`) avec deux photos de Gros Bun | même commande |
+| `partage.jpg` | les trois captures ci-dessus et le titre, pour les liens partagés | même commande |
+| `burger-tour.mp4`, `burger-tour.webp` | le burger 3D de Gros Bun, généré pour echo avec Meshy, filmé sur un tour | `node scripts/restaurant-burger.mjs <url>` |
+
+La page montre aussi `public/demos/gros-bun/img/plaque-900.webp` et `public/accueil/restaurant-900.webp` : provenance
+dans `demos/gros-bun/SOURCES.md` et dans `TODO.md` (« Section « restaurants » de l'accueil »).
```

- [ ] **Étape 10 : voir le test passer, puis enregistrer**

```bash
node --test scripts/restaurant.test.mjs
git add scripts/restaurant* restaurant/SOURCES.md public/restaurant
git commit -m "Page restaurant : captures des démonstrations, burger filmé et film pour téléphone"
```

---

### Tâche 3 : un même bord, un rythme, un bouton blanc

**Fichiers :**
- Modifier : `src/restaurant/style.css`, `restaurant/index.html`
- Test : `scripts/restaurant.test.mjs`

**Interfaces :**
- Produit : les variables `--bord` (marge latérale commune, 1400 px de contenu au plus) et `--pas` (espace entre deux
  parties) ; les classes `.tete` (titre et phrase d'une partie), `.bouton` (blanc) et `.bouton--petit` (contour).

- [ ] **Étape 1 : écrire les tests**

```diff
diff --git a/scripts/restaurant.test.mjs b/scripts/restaurant.test.mjs
--- a/scripts/restaurant.test.mjs
+++ b/scripts/restaurant.test.mjs
@@ -179,3 +179,17 @@ test('les images et les films tirés des démonstrations sont là, à leur poids
     assert.ok(sources.includes(f), `${f} absent de restaurant/SOURCES.md`);
   }
 });
+
+test('le bouton principal est blanc, celui de l’en-tête reste en contour', () => {
+  const css = lire('src/restaurant/style.css');
+  assert.match(css.match(/\n\.bouton \{[^}]*\}/)[0], /background:\s*var\(--blanc\);\s*color:\s*var\(--noir\)/);
+  assert.match(css.match(/\n\.bouton--petit \{[^}]*\}/)[0], /color:\s*var\(--blanc\)/);
+});
+
+test('toutes les parties partagent le même bord gauche', () => {
+  const css = lire('src/restaurant/style.css');
+  assert.match(css, /--bord:\s*max\(var\(--marge\), calc\(\(100% - 1400px\) \/ 2\)\)/);
+  for (const partie of ['entete', 'accroche', 'problemes', 'benefices', 'fin']) {
+    assert.match(css.match(new RegExp(`\\n\\.${partie} \\{[^}]*\\}`))[0], /var\(--bord\)/, partie);
+  }
+});
```

- [ ] **Étape 2 : les voir échouer.** `node --test scripts/restaurant.test.mjs` : 2 échecs.

- [ ] **Étape 3 : le style**

```diff
diff --git a/src/restaurant/style.css b/src/restaurant/style.css
--- a/src/restaurant/style.css
+++ b/src/restaurant/style.css
@@ -21,8 +21,10 @@
   --doux: rgb(245 245 247 / 0.62);
   --filet: rgb(245 245 247 / 0.16);
   --fond-carte: #0b0b0d;
-  --chaud: #ffb27a; /* le lever du jour de l'accueil */
+  --chaud: #f39a7b; /* l'aube de la charte (docs/da/README.md) */
   --marge: clamp(20px, 3.4vw, 48px);
+  --bord: max(var(--marge), calc((100% - 1400px) / 2)); /* le même bord pour toutes les parties : 1400 px au plus */
+  --pas: clamp(72px, 9vw, 136px); /* entre deux parties */
   --police: 'Sora', system-ui, sans-serif;
   --ressort: cubic-bezier(0.2, 0.8, 0.2, 1);
 }
@@ -57,6 +59,12 @@ ol {
   margin: 0;
 }
 
+/* pas de mot seul en fin de paragraphe */
+p,
+li {
+  text-wrap: pretty;
+}
+
 :focus-visible {
   outline: 2px solid var(--blanc);
   outline-offset: 4px;
@@ -71,7 +79,7 @@ ol {
   align-items: center;
   justify-content: space-between;
   gap: 16px;
-  padding: max(14px, env(safe-area-inset-top)) var(--marge) 14px;
+  padding: max(14px, env(safe-area-inset-top)) var(--bord) 14px;
   background: linear-gradient(180deg, rgb(0 0 0 / 0.94) 0%, rgb(0 0 0 / 0.82) 70%, transparent);
 }
 
@@ -84,7 +92,7 @@ ol {
   text-decoration: none;
 }
 
-/* --- Le bouton (le même que « Contact » sur l'accueil) : pilule noire qui se remplit de blanc et brille ---- */
+/* --- Le bouton principal : blanc, comme la charte le veut la nuit (docs/da/README.md) ---------------------- */
 .bouton {
   position: relative;
   isolation: isolate;
@@ -92,15 +100,15 @@ ol {
   align-items: center;
   justify-content: center;
   gap: 10px;
-  min-height: 52px;
+  min-height: 56px;
   overflow: hidden;
-  padding: 14px 26px 14px 28px;
-  border: 1px solid rgb(245 245 247 / 0.5);
+  padding: 16px 28px 16px 30px;
+  border: 1px solid var(--blanc);
   border-radius: 999px;
-  background: var(--noir);
-  color: var(--blanc);
+  background: var(--blanc);
+  color: var(--noir);
   font: inherit;
-  font-size: 16px;
+  font-size: 17px;
   font-weight: 600;
   line-height: 1.2;
   text-align: center;
@@ -112,28 +120,32 @@ ol {
     box-shadow 0.45s ease;
 }
 
-.bouton::before {
-  content: '';
-  position: absolute;
-  inset: -1px;
-  z-index: -1;
-  border-radius: inherit;
-  background: var(--blanc);
-  transform: translateY(102%);
-  transition: transform 0.45s var(--ressort);
-}
-
 .bouton svg {
   flex: none;
   transition: transform 0.35s var(--ressort);
 }
 
+/* dans l'en-tête : en contour, il se remplit de blanc au survol */
 .bouton--petit {
   min-height: 44px;
   padding: 10px 18px 10px 20px;
+  border-color: rgb(245 245 247 / 0.5);
+  background: var(--noir);
+  color: var(--blanc);
   font-size: 14px;
 }
 
+.bouton--petit::before {
+  content: '';
+  position: absolute;
+  inset: -1px;
+  z-index: -1;
+  border-radius: inherit;
+  background: var(--blanc);
+  transform: translateY(102%);
+  transition: transform 0.45s var(--ressort);
+}
+
 @media (hover: hover) {
   .bouton:hover {
     color: var(--noir);
@@ -154,11 +166,11 @@ ol {
   }
 }
 
-.bouton:active {
+.bouton--petit:active {
   color: var(--noir);
 }
 
-.bouton:active::before {
+.bouton--petit:active::before {
   transform: none;
 }
 
@@ -181,7 +193,7 @@ ol {
   position: relative;
   isolation: isolate; /* le film et son voile passent derrière le texte, pas derrière la page */
   overflow: hidden;
-  padding: 112px var(--marge) 112px; /* en bas, la place du bouton pour descendre */
+  padding: 112px var(--bord) 112px; /* en bas, la place du bouton pour descendre */
   background:
     radial-gradient(110% 55% at 50% 112%, rgb(255 178 122 / 0.34), transparent 62%),
     radial-gradient(80% 50% at 85% 100%, rgb(255 120 90 / 0.16), transparent 70%),
@@ -250,11 +262,6 @@ ol {
   }
 }
 
-/* la section visée par la flèche ne passe pas sous l'en-tête fixe */
-.problemes {
-  scroll-margin-top: 72px;
-}
-
 /* lu par les lecteurs d'écran, invisible à l'œil */
 .invisible {
   position: absolute;
@@ -318,9 +325,8 @@ ol {
 
 /* --- Ce qui vous coûte des clients --------------------------------------------------------------------- */
 .problemes {
-  max-width: 1180px;
-  margin: 0 auto;
-  padding: clamp(80px, 12vw, 140px) var(--marge) 0;
+  scroll-margin-top: 72px; /* visée par la flèche : ne passe pas sous l'en-tête fixe */
+  padding: var(--pas) var(--bord) 0;
 }
 
 .problemes__liste {
@@ -344,19 +350,17 @@ ol {
 
 /* --- Ce que votre site change : la grille de cartes (reprise de la section Klaviyo) ---------------------- */
 .benefices {
-  padding: clamp(80px, 12vw, 120px) 0 0;
+  padding: var(--pas) var(--bord) 0;
 }
 
-.benefices__tete {
+/* un titre de partie et sa phrase */
+.tete {
   display: grid;
   gap: 16px;
-  padding: 0 var(--marge);
-  text-align: center;
 }
 
-.benefices__tete p {
-  max-width: 800px;
-  margin: 0 auto;
+.tete p {
+  max-width: 34em;
   color: var(--doux);
   font-size: clamp(17px, 1.6vw, 20px);
 }
@@ -365,9 +369,7 @@ ol {
   display: grid;
   grid-template-columns: repeat(2, minmax(0, 1fr));
   gap: 32px;
-  max-width: 1400px;
-  margin: 0 auto;
-  padding: clamp(32px, 5vw, 56px) var(--marge);
+  padding: clamp(32px, 5vw, 56px) 0 0;
 }
 
 .carte {
@@ -418,7 +420,7 @@ ol {
   display: grid;
   justify-items: center;
   gap: 32px;
-  padding: clamp(110px, 16vw, 200px) var(--marge) max(110px, calc(80px + env(safe-area-inset-bottom)));
+  padding: calc(var(--pas) * 1.4) var(--bord);
   text-align: center;
   background: radial-gradient(90% 60% at 50% 100%, rgb(255 178 122 / 0.18), transparent 70%);
 }
```

- [ ] **Étape 4 : la page**

```diff
diff --git a/restaurant/index.html b/restaurant/index.html
--- a/restaurant/index.html
+++ b/restaurant/index.html
@@ -61,7 +61,7 @@
 
       <!-- Ce que le site change : la grille de cartes (structure de la section « AI agents » de klaviyo.com) -->
       <section class="benefices" aria-labelledby="benefices-titre">
-        <header class="benefices__tete">
+        <header class="tete">
           <h2 class="titre apparait" id="benefices-titre">Ce que votre site change</h2>
           <p class="apparait">Un site à votre nom, pensé pour le téléphone, qui travaille pendant que vous êtes en cuisine.</p>
         </header>
```

- [ ] **Étape 5 : voir les tests passer, puis enregistrer**

```bash
node --test scripts/restaurant.test.mjs
git add restaurant src/restaurant scripts/restaurant.test.mjs
git commit -m "Page restaurant : bord commun, rythme régulier et bouton blanc"
```

---

### Tâche 4 : le premier écran laisse voir le film

**Fichiers :**
- Modifier : `restaurant/index.html`, `src/restaurant/style.css`, `src/restaurant/main.js`
- Test : `scripts/restaurant.test.mjs`

**Interfaces :**
- Consomme : `/restaurant/service-portrait.mp4` (tâche 2), `--bord` (tâche 3).
- Produit : la classe `.plein` sur `.entete`, posée par `main.js` quand le film est passé.

- [ ] **Étape 1 : écrire les tests**

```diff
diff --git a/scripts/restaurant.test.mjs b/scripts/restaurant.test.mjs
--- a/scripts/restaurant.test.mjs
+++ b/scripts/restaurant.test.mjs
@@ -75,9 +75,11 @@ test('le premier écran a son film : muet, en boucle, image fixe, version télé
   for (const attr of ['autoplay', 'muted', 'loop', 'playsinline', 'aria-hidden="true"', 'poster="/restaurant/service.jpg"']) {
     assert.ok(video[1].includes(attr), attr);
   }
+  // dans cet ordre : le navigateur prend la première source qui lui va
+  assert.match(video[2], /^\s*<source src="\/restaurant\/service-portrait\.mp4" type="video\/mp4" media="\(max-width: 760px\) and \(orientation: portrait\)" \/>/);
   assert.match(video[2], /<source src="\/restaurant\/service-720\.mp4" type="video\/mp4" media="\(max-width: 760px\)" \/>/);
   assert.match(video[2], /<source src="\/restaurant\/service\.mp4" type="video\/mp4" \/>/);
-  for (const f of ['service.mp4', 'service-720.mp4', 'service.jpg']) {
+  for (const f of ['service.mp4', 'service-720.mp4', 'service-portrait.mp4', 'service.jpg']) {
     assert.ok(existsSync(new URL(`../public/restaurant/${f}`, import.meta.url)), f);
   }
   const sources = lire('restaurant/SOURCES.md');
@@ -193,3 +195,18 @@ test('toutes les parties partagent le même bord gauche', () => {
     assert.match(css.match(new RegExp(`\\n\\.${partie} \\{[^}]*\\}`))[0], /var\(--bord\)/, partie);
   }
 });
+
+test('sur le premier écran, le texte est en bas et l’action n’annonce plus de panne', () => {
+  const css = lire('src/restaurant/style.css');
+  assert.match(css.match(/\n\.accroche \{[^}]*\}/)[0], /align-content:\s*end/);
+  const accroche = page.match(/<section class="accroche"[\s\S]*?<\/section>/)[0];
+  assert.doesNotMatch(accroche, /n’ouvre rien/);
+  assert.match(accroche, /contact@echoagence\.com/);
+});
+
+test('l’en-tête n’a pas de fond sur le film, et en a un ensuite, même sans JavaScript', () => {
+  const css = lire('src/restaurant/style.css');
+  assert.match(css, /\n\.entete::before \{[^}]*linear-gradient/);
+  assert.match(css, /\.js \.entete:not\(\.plein\)::before \{\s*opacity:\s*0/);
+  assert.match(lire('src/restaurant/main.js'), /classList\.toggle\('plein'/);
+});
```

- [ ] **Étape 2 : les voir échouer.** `node --test scripts/restaurant.test.mjs` : 3 échecs.

- [ ] **Étape 3 : la page**

```diff
diff --git a/restaurant/index.html b/restaurant/index.html
--- a/restaurant/index.html
+++ b/restaurant/index.html
@@ -28,6 +28,7 @@
       <section class="accroche">
         <!-- Film du premier écran : vraies images de cuisine et de service (sources : restaurant/SOURCES.md) -->
         <video class="accroche__film" autoplay muted loop playsinline preload="auto" poster="/restaurant/service.jpg" aria-hidden="true" tabindex="-1">
+          <source src="/restaurant/service-portrait.mp4" type="video/mp4" media="(max-width: 760px) and (orientation: portrait)" />
           <source src="/restaurant/service-720.mp4" type="video/mp4" media="(max-width: 760px)" />
           <source src="/restaurant/service.mp4" type="video/mp4" />
         </video>
@@ -37,10 +38,7 @@
             <span>Demander ma maquette gratuite</span>
             <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 12L12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
           </a>
-          <p class="accroche__note">
-            La maquette de votre site est gratuite. Réponse sous 48 h.<br />
-            Le bouton n’ouvre rien ? Écrivez à <span class="adresse">contact@echoagence.com</span>
-          </p>
+          <p class="accroche__note">Réponse sous 48 h. Ou écrivez à <span class="adresse">contact@echoagence.com</span></p>
         </div>
         <a class="descendre" href="#problemes">
           <span class="invisible">Voir la suite</span>
```

- [ ] **Étape 4 : le style**

```diff
diff --git a/src/restaurant/style.css b/src/restaurant/style.css
--- a/src/restaurant/style.css
+++ b/src/restaurant/style.css
@@ -80,7 +80,35 @@ li {
   justify-content: space-between;
   gap: 16px;
   padding: max(14px, env(safe-area-inset-top)) var(--bord) 14px;
-  background: linear-gradient(180deg, rgb(0 0 0 / 0.94) 0%, rgb(0 0 0 / 0.82) 70%, transparent);
+}
+
+/* le fond de l'en-tête : un long fondu, sans bord visible. Rien sur le film (main.js pose .plein une fois passé) */
+.entete::before {
+  content: '';
+  position: absolute;
+  inset: 0 0 -36px;
+  z-index: -1;
+  background: linear-gradient(180deg, #000 0%, rgb(0 0 0 / 0.86) 45%, rgb(0 0 0 / 0.4) 75%, transparent 100%);
+  pointer-events: none;
+  transition: opacity 0.4s ease;
+}
+
+.js .entete:not(.plein)::before {
+  opacity: 0;
+}
+
+/* au téléphone, un seul bouton à la fois : celui de l'en-tête arrive quand le grand est passé */
+@media (max-width: 700px) {
+  .entete .bouton {
+    transition:
+      opacity 0.3s ease,
+      visibility 0.3s ease;
+  }
+
+  .js .entete:not(.plein) .bouton {
+    opacity: 0;
+    visibility: hidden;
+  }
 }
 
 .logo {
@@ -183,24 +211,21 @@ li {
   }
 }
 
-/* --- Accroche : le premier écran, sur le dégradé du lever du jour ---------------------------------------- */
+/* --- Accroche : le premier écran, le texte en bas pour laisser voir le film ---------------------------------------- */
 .accroche {
   display: grid;
-  align-content: center;
+  align-content: end;
   gap: 28px;
   min-height: 100vh;
   min-height: 100svh;
   position: relative;
   isolation: isolate; /* le film et son voile passent derrière le texte, pas derrière la page */
   overflow: hidden;
-  padding: 112px var(--bord) 112px; /* en bas, la place du bouton pour descendre */
-  background:
-    radial-gradient(110% 55% at 50% 112%, rgb(255 178 122 / 0.34), transparent 62%),
-    radial-gradient(80% 50% at 85% 100%, rgb(255 120 90 / 0.16), transparent 70%),
-    linear-gradient(180deg, #0c1220 0%, #070a12 55%, #000 100%);
+  padding: 112px var(--bord) clamp(48px, 8vh, 80px);
+  background: var(--noir);
 }
 
-/* le film en boucle, plein écran ; le dégradé au-dessus reste tant qu'il charge */
+/* le film en boucle, plein écran ; son image fixe tient la place tant qu'il charge */
 .accroche__film {
   position: absolute;
   inset: 0;
@@ -210,18 +235,38 @@ li {
   object-fit: cover;
 }
 
-/* un voile sombre, plus dense à gauche et en bas, où se trouve le texte : il reste lisible sur toutes les images */
+/* un voile qui monte du bas, où se trouve le texte ; le haut du film reste clair, sauf un peu sous le logo */
 .accroche::before {
   content: '';
   position: absolute;
   inset: 0;
   z-index: -1;
   background:
-    linear-gradient(90deg, rgb(0 0 0 / 0.72) 0%, rgb(0 0 0 / 0.45) 55%, rgb(0 0 0 / 0.2) 100%),
-    linear-gradient(180deg, rgb(0 0 0 / 0.35) 0%, transparent 30%, transparent 62%, #000 100%);
+    linear-gradient(180deg, rgb(0 0 0 / 0.6) 0%, transparent 20%),
+    linear-gradient(180deg, transparent 26%, rgb(0 0 0 / 0.62) 56%, rgb(0 0 0 / 0.86) 84%, #000 100%);
   pointer-events: none;
 }
 
+/* sous 900 px, la flèche passe sous le texte : on lui garde sa place */
+@media (max-width: 900px) {
+  .accroche {
+    padding-bottom: 104px;
+  }
+}
+
+/* téléphone tenu droit : le film (service-portrait.mp4, en 3:4) tient le haut de l'écran et se fond dans le noir */
+@media (max-width: 760px) and (orientation: portrait) {
+  .accroche__film {
+    height: 66%;
+    -webkit-mask-image: linear-gradient(#000 58%, transparent);
+    mask-image: linear-gradient(#000 58%, transparent);
+  }
+
+  .accroche::before {
+    background: linear-gradient(180deg, rgb(0 0 0 / 0.6) 0%, transparent 18%);
+  }
+}
+
 /* en bas au milieu : une flèche vers la suite */
 .descendre {
   position: absolute;
@@ -274,13 +319,24 @@ li {
 
 .accroche__titre {
   max-width: 17ch;
-  font-size: clamp(34px, 7vw, 92px);
+  font-size: clamp(34px, 6.4vw, 120px);
   font-weight: 600;
   letter-spacing: -0.05em;
   line-height: 1.02;
   text-wrap: balance;
 }
 
+@media (max-width: 700px) {
+  .accroche__titre {
+    font-size: clamp(34px, 10.6vw, 60px);
+  }
+
+  .accroche__action .bouton {
+    padding: 16px 18px;
+    font-size: 16px;
+  }
+}
+
 .fin__texte {
   max-width: 38em;
   color: var(--doux);
@@ -294,8 +350,8 @@ li {
 }
 
 .accroche__note {
-  color: var(--doux);
-  font-size: 14px;
+  color: rgb(245 245 247 / 0.8);
+  font-size: 15px;
 }
 
 /* entrée au chargement (pas besoin de JavaScript) */
```

- [ ] **Étape 5 : l'en-tête**

```diff
diff --git a/src/restaurant/main.js b/src/restaurant/main.js
--- a/src/restaurant/main.js
+++ b/src/restaurant/main.js
@@ -34,6 +34,12 @@ new IntersectionObserver(([e]) => {
   majFilm();
 }, { rootMargin: '-2px 0px' }).observe(film);
 
+// --- En-tête : sans fond sur le film, avec un fondu noir une fois qu'on l'a passé ------------------------------
+const entete = document.querySelector('.entete');
+new IntersectionObserver(([e]) => entete.classList.toggle('plein', !e.isIntersecting), {
+  rootMargin: '-72px 0px 0px',
+}).observe(document.querySelector('.accroche'));
+
 // --- Apparitions en défilant ---------------------------------------------------------------------------------
 const apparitions = new IntersectionObserver(
   (entrees) => {
```

- [ ] **Étape 6 : voir les tests passer, puis regarder** la page en 1440 × 810 et en 390 × 844, sur plusieurs plans du
  film. Le visage, les flammes et les plats sont dégagés. Contraste mesuré pendant l'essai : au moins 4,5 pour le titre
  (il faut 3) et 10,8 pour la note (il faut 4,5).

- [ ] **Étape 7 : enregistrer**

```bash
git add restaurant src/restaurant scripts/restaurant.test.mjs
git commit -m "Page restaurant : le texte passe en bas du film, recadré pour le téléphone"
```

---

### Tâche 5 : la vitrine

**Fichiers :**
- Modifier : `restaurant/index.html`, `src/restaurant/style.css`, `src/restaurant/maquettes.css`,
  `scripts/restaurant-captures.mjs`
- Test : `scripts/restaurant.test.mjs`

**Interfaces :**
- Consomme : les captures et `partage.jpg` (tâche 2), `.tete`, `--bord`, `--pas` (tâche 3).
- Produit : la section `#vitrine`, cible de la flèche ; la classe `.mention`, reprise à la tâche 6.

- [ ] **Étape 1 : écrire les tests**

```diff
diff --git a/scripts/restaurant.test.mjs b/scripts/restaurant.test.mjs
--- a/scripts/restaurant.test.mjs
+++ b/scripts/restaurant.test.mjs
@@ -55,7 +55,7 @@ test('chaque [À COMPLÉTER] de la page est noté dans TODO.md', () => {
 
 test('la démonstration est annoncée comme inventée', () => {
   assert.ok(page.includes('<!-- demo -->'));
-  assert.match(texteReel(page), /Démonstration\s:\srestaurant, plats et prix inventés/); // \s : espace insécable avant « : »
+  assert.match(texteReel(page), /Démonstration\s:\srestaurants, plats et prix inventés/); // \s : espace insécable avant « : »
 });
 
 test('la page a sa route', () => {
@@ -94,10 +94,10 @@ test('le film tourne seulement à l’écran, jamais avec « animations réduite
 
 test('en bas du premier écran, un bouton mène à la suite', () => {
   const accroche = page.match(/<section class="accroche"[\s\S]*?<\/section>/)[0];
-  const lien = accroche.match(/<a class="descendre" href="#problemes"[^>]*>([\s\S]*?)<\/a>/);
-  assert.ok(lien, '<a class="descendre" href="#problemes">');
+  const lien = accroche.match(/<a class="descendre" href="#vitrine"[^>]*>([\s\S]*?)<\/a>/);
+  assert.ok(lien, '<a class="descendre" href="#vitrine">');
   assert.match(lien[1].replace(/<[^>]+>/g, ' '), /\S/, 'un nom lisible pour les lecteurs d’écran');
-  assert.match(page, /<section class="problemes" id="problemes"/);
+  assert.match(page, /<section class="vitrine" id="vitrine"/);
   const css = lire('src/restaurant/style.css');
   const regle = css.match(/\n\.descendre \{[^}]*\}/)[0];
   assert.match(regle, /left:\s*50%/);
@@ -140,11 +140,6 @@ test('l’adresse est écrite en clair dès le premier écran, pas seulement en
   assert.ok(texte.indexOf('contact@echoagence.com') < texte.indexOf('Ce qui vous coûte des clients'));
 });
 
-test('sur ordinateur, le téléphone de la démonstration ne retient pas la molette', () => {
-  const regle = lire('src/restaurant/maquettes.css').match(/\n\.telephone \{[^}]*\}/)[0];
-  assert.doesNotMatch(regle, /overflow-y:\s*auto|overscroll-behavior/);
-});
-
 test('les cartes n’ont plus de petite ligne grisée sous leur message', () => {
   assert.doesNotMatch(page, /carte__preuve/);
 });
@@ -210,3 +205,27 @@ test('l’en-tête n’a pas de fond sur le film, et en a un ensuite, même sans
   assert.match(css, /\.js \.entete:not\(\.plein\)::before \{\s*opacity:\s*0/);
   assert.match(lire('src/restaurant/main.js'), /classList\.toggle\('plein'/);
 });
+
+test('la vitrine montre trois sites de démonstration, juste après le film, puis le bouton', () => {
+  const vitrine = page.match(/<section class="vitrine"[\s\S]*?<\/section>/)[0];
+  assert.ok(page.indexOf('class="vitrine"') < page.indexOf('class="problemes"'));
+  const images = [...vitrine.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
+  assert.equal(images.length, 3);
+  for (const site of ['gros-bun', 'osteria-lucia', 'beit-mezze']) {
+    const image = images.find((i) => i.includes(`src="/restaurant/vitrine/${site}.webp"`));
+    assert.ok(image, site);
+    assert.match(image, /width="560" height="1212" loading="lazy"/); // place réservée : rien ne saute au chargement
+    assert.match(image, /alt="[^"]{20,}"/);
+  }
+  assert.match(vitrine, /Démonstration\s:\srestaurants, plats et prix inventés\.[\s\S]*data-cta|data-cta[\s\S]*Démonstration\s:\srestaurants, plats et prix inventés\./);
+});
+
+test('le téléphone de « Snack Démo » a disparu de la page et des styles', () => {
+  assert.doesNotMatch(page, /class="telephone|class="site"/);
+  assert.doesNotMatch(lire('src/restaurant/maquettes.css'), /\n\.(telephone|site)\b/);
+});
+
+test('un lien partagé montre une image', () => {
+  assert.match(page, /<meta property="og:image" content="https:\/\/byecho\.fr\/restaurant\/partage\.jpg" \/>/);
+  assert.match(page, /<meta name="twitter:card" content="summary_large_image" \/>/);
+});
```

- [ ] **Étape 2 : les voir échouer.** `node --test scripts/restaurant.test.mjs` : 5 échecs.

- [ ] **Étape 3 : la page** (la vitrine arrive après le film, le téléphone « Snack Démo » s'en va)

```diff
diff --git a/restaurant/index.html b/restaurant/index.html
--- a/restaurant/index.html
+++ b/restaurant/index.html
@@ -9,6 +9,10 @@
     <meta property="og:locale" content="fr_FR" />
     <meta property="og:title" content="Un site pour votre restaurant — echo" />
     <meta property="og:description" content="Votre carte, même en 3D, vos horaires, votre place sur Google et des avis en un geste. La maquette est gratuite." />
+    <meta property="og:image" content="https://byecho.fr/restaurant/partage.jpg" />
+    <meta property="og:image:width" content="1200" />
+    <meta property="og:image:height" content="630" />
+    <meta name="twitter:card" content="summary_large_image" />
     <meta name="theme-color" content="#000000" />
     <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
     <link rel="preload" href="/fonts/Sora-latin.woff2" as="font" type="font/woff2" crossorigin />
@@ -40,12 +44,49 @@
           </a>
           <p class="accroche__note">Réponse sous 48 h. Ou écrivez à <span class="adresse">contact@echoagence.com</span></p>
         </div>
-        <a class="descendre" href="#problemes">
+        <a class="descendre" href="#vitrine">
           <span class="invisible">Voir la suite</span>
           <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
         </a>
       </section>
 
+      <!-- La vitrine : trois sites de démonstration (demos/), chacun dans un téléphone, sur sa couleur -->
+      <section class="vitrine" id="vitrine" aria-labelledby="vitrine-titre">
+        <header class="tete">
+          <h2 class="titre apparait" id="vitrine-titre">À quoi ressemblerait le vôtre ?</h2>
+          <p class="apparait">Trois restaurants inventés, trois sites imaginés par echo.</p>
+        </header>
+        <!-- demo -->
+        <div class="vitrine__rangee" role="region" aria-label="Sites de démonstration" tabindex="0">
+          <figure class="site-demo apparait" style="--aplat: #f2b705">
+            <div class="site-demo__fond">
+              <img src="/restaurant/vitrine/gros-bun.webp" width="560" height="1212" loading="lazy" decoding="async" alt="Le site de Gros Bun sur un téléphone : grand titre rouge sur fond jaune, et un burger qui prend toute la place." />
+            </div>
+            <figcaption><b>Gros Bun</b> Smash burgers</figcaption>
+          </figure>
+          <figure class="site-demo apparait" style="--aplat: #d2331f">
+            <div class="site-demo__fond">
+              <img src="/restaurant/vitrine/osteria-lucia.webp" width="560" height="1212" loading="lazy" decoding="async" alt="Le site d’Osteria Lucia sur un téléphone : fond rouge, un long spaghetti dessiné et une main qui soulève des pâtes fraîches." />
+            </div>
+            <figcaption><b>Osteria Lucia</b> Pâtes fraîches</figcaption>
+          </figure>
+          <figure class="site-demo apparait" style="--aplat: #24523b">
+            <div class="site-demo__fond">
+              <img src="/restaurant/vitrine/beit-mezze.webp" width="560" height="1212" loading="lazy" decoding="async" alt="Le site de Beit Mezzé sur un téléphone : une cuisine libanaise au charbon en pleine page et un bouton pour réserver." />
+            </div>
+            <figcaption><b>Beit Mezzé</b> Cuisine libanaise</figcaption>
+          </figure>
+        </div>
+        <!-- /demo -->
+        <div class="vitrine__suite">
+          <a class="bouton apparait" data-cta href="mailto:contact@echoagence.com?subject=Ma%20maquette%20gratuite">
+            <span>Demander ma maquette gratuite</span>
+            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 12L12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
+          </a>
+          <p class="mention">Démonstration : restaurants, plats et prix inventés.</p>
+        </div>
+      </section>
+
       <!-- Ce qui coûte des clients -->
       <section class="problemes" id="problemes" aria-labelledby="problemes-titre">
         <h2 class="titre apparait" id="problemes-titre">Ce qui vous coûte des clients</h2>
@@ -180,49 +221,6 @@
         </div>
       </section>
 
-      <!-- Démonstration : le site d'un snack inventé -->
-      <section class="demo" aria-labelledby="demo-titre" data-demo>
-        <h2 class="titre apparait" id="demo-titre">À quoi ressemblerait le vôtre</h2>
-        <!-- demo -->
-        <div class="telephone apparait" aria-hidden="true">
-          <div class="site">
-            <div class="site__barre"><b>Snack Démo</b><span class="badge"><i></i>Ouvert</span></div>
-            <div class="site__heros">
-              <i class="mini-burger mini-burger--grand"><b></b><b></b><b></b><b></b></i>
-              <p class="site__accroche">Burgers, tacos et frites maison, au coin de la rue.</p>
-              <span class="site__bouton">Voir la carte</span>
-            </div>
-            <div class="site__bloc">
-              <p class="site__titre">La carte</p>
-              <p class="site__rubrique">Burgers</p>
-              <p class="site__plat"><span>Burger maison <em>voir en 3D</em></span><b>9,50 €</b></p>
-              <p class="site__plat"><span>Double cheese</span><b>11,50 €</b></p>
-              <p class="site__rubrique">Tacos</p>
-              <p class="site__plat"><span>Tacos poulet</span><b>8,50 €</b></p>
-              <p class="site__plat"><span>Tacos mixte</span><b>9,50 €</b></p>
-              <p class="site__rubrique">À côté</p>
-              <p class="site__plat"><span>Frites maison</span><b>3,50 €</b></p>
-              <p class="site__plat"><span>Boisson fraîche</span><b>2,00 €</b></p>
-            </div>
-            <div class="site__bloc">
-              <p class="site__titre">Horaires</p>
-              <p class="site__plat"><span>Du lundi au dimanche</span><b>11 h 30 – 23 h</b></p>
-            </div>
-            <div class="site__bloc">
-              <p class="site__titre">Vos avis</p>
-              <p class="site__avis"><span class="etoiles">★★★★★</span><span class="site__bouton site__bouton--clair">Laisser un avis</span></p>
-            </div>
-            <div class="site__bloc">
-              <p class="site__titre">Nous trouver</p>
-              <div class="site__plan"><span class="epingle"></span></div>
-              <p class="site__adresse">rue de l’Exemple</p>
-            </div>
-          </div>
-        </div>
-        <!-- /demo -->
-        <p class="demo__legende">Démonstration : restaurant, plats et prix inventés.</p>
-      </section>
-
       <!-- Fin -->
       <section class="fin" aria-labelledby="fin-titre">
         <p class="fin__texte apparait">
```

- [ ] **Étape 4 : le style**

```diff
diff --git a/src/restaurant/style.css b/src/restaurant/style.css
--- a/src/restaurant/style.css
+++ b/src/restaurant/style.css
@@ -1,8 +1,7 @@
 /* ---------------------------------------------------------------------------
    echo — page restaurant (/restaurant/) : la page de vente pour les petits restaurants indépendants.
-   Feuille autonome (comme celle de /experience/) : Sora seule, fond noir d'echo ; une seule image : le film du premier écran.
-   Accroche → ce qui coûte des clients → six cartes (grille de la section « AI agents » de klaviyo.com)
-   → démonstration (un snack inventé) → fin. Un seul bouton, le même partout.
+   Feuille autonome (comme celle de /experience/) : Sora seule, fond noir d'echo ; le film du premier écran, puis les sites de démonstration, qui apportent la
+   couleur. Accroche → vitrine → ce qui coûte des clients → six cartes → fin. Un seul bouton, le même partout.
 --------------------------------------------------------------------------- */
 
 /* Sora, woff2 « latin » (OFL) : /fonts/OFL-Sora.txt */
@@ -331,7 +330,7 @@ li {
     font-size: clamp(34px, 10.6vw, 60px);
   }
 
-  .accroche__action .bouton {
+  .bouton:not(.bouton--petit) {
     padding: 16px 18px;
     font-size: 16px;
   }
@@ -379,9 +378,109 @@ li {
   text-wrap: balance;
 }
 
+/* --- La vitrine : trois sites de démonstration, chacun sur sa couleur ------------------------------------ */
+.vitrine {
+  scroll-margin-top: 24px; /* visée par la flèche : ne passe pas sous l'en-tête fixe */
+  padding: var(--pas) 0 0; /* la rangée va d'un bord à l'autre de l'écran ; le reste s'aligne sur --bord */
+}
+
+.vitrine .tete,
+.vitrine__suite {
+  padding: 0 var(--bord);
+}
+
+.vitrine__rangee {
+  display: grid;
+  grid-template-columns: repeat(3, minmax(0, 1fr));
+  gap: clamp(16px, 2.2vw, 32px);
+  padding: clamp(28px, 4vw, 48px) var(--bord) 0;
+}
+
+.site-demo {
+  display: grid;
+  align-content: start;
+  gap: 16px;
+  margin: 0;
+}
+
+.site-demo__fond {
+  display: grid;
+  justify-items: center;
+  padding: clamp(28px, 3.6vw, 52px) 0;
+  border-radius: 28px;
+  background: var(--aplat);
+}
+
+/* la capture porte elle-même le cadre du téléphone */
+.site-demo img {
+  display: block;
+  width: min(66%, 280px);
+  height: auto;
+  border: 8px solid #17171a;
+  border-radius: 40px;
+  background: #17171a;
+  box-shadow: 0 24px 60px rgb(0 0 0 / 0.35);
+}
+
+.site-demo figcaption {
+  color: var(--doux);
+  font-size: 16px;
+}
+
+.site-demo b {
+  margin-right: 0.5em;
+  color: var(--blanc);
+  font-weight: 600;
+}
+
+.vitrine__suite {
+  display: flex;
+  flex-wrap: wrap;
+  align-items: center;
+  gap: 16px 28px;
+  margin-top: clamp(28px, 4vw, 48px);
+}
+
+/* « Démonstration : … » : fixe, sous ce qu'elle annonce */
+.mention {
+  color: var(--doux);
+  font-size: 14px;
+}
+
+/* téléphone et petite tablette : une rangée à faire glisser, la suivante dépasse */
+@media (max-width: 860px) {
+  .vitrine__rangee {
+    grid-auto-columns: min(78%, 340px);
+    grid-auto-flow: column;
+    grid-template-columns: none;
+    overflow-x: auto;
+    overscroll-behavior-x: contain;
+    scroll-padding-inline: var(--bord);
+    scroll-snap-type: x mandatory;
+    scrollbar-width: none;
+  }
+
+  .vitrine__rangee::-webkit-scrollbar {
+    display: none;
+  }
+
+  .site-demo {
+    scroll-snap-align: start;
+  }
+
+  .site-demo img {
+    width: 74%;
+  }
+}
+
+@media (max-width: 700px) {
+  .vitrine__suite .bouton {
+    width: 100%;
+  }
+}
+
 /* --- Ce qui vous coûte des clients --------------------------------------------------------------------- */
 .problemes {
-  scroll-margin-top: 72px; /* visée par la flèche : ne passe pas sous l'en-tête fixe */
   padding: var(--pas) var(--bord) 0;
 }
 
@@ -457,20 +556,6 @@ li {
   font-size: 17px;
 }
 
-/* --- Démonstration : le site d'un snack inventé ----------------------------------------------------------- */
-.demo {
-  display: grid;
-  justify-items: center;
-  gap: clamp(28px, 4vw, 48px);
-  padding: clamp(80px, 12vw, 140px) var(--marge) 0;
-  text-align: center;
-}
-
-.demo__legende {
-  color: var(--doux);
-  font-size: 14px;
-}
-
 /* --- Fin ------------------------------------------------------------------------------------------------ */
 .fin {
   display: grid;
@@ -588,7 +673,6 @@ li {
 
 /* --- Très petit écran, ou texte agrandi par le téléphone (le zoom réduit la largeur utile) ----------------- */
 .accroche,
-.demo,
 .fin {
   grid-template-columns: minmax(0, 1fr);
 }
```

- [ ] **Étape 5 : retirer de `maquettes.css` les styles du téléphone** : tout ce qui suit le commentaire « Démonstration :
  le site complet de « Snack Démo » », jusqu'à la fin du fichier.

```bash
node -e "const fs=require('fs'),f='src/restaurant/maquettes.css',s=fs.readFileSync(f,'utf8'),i=s.indexOf('/* --- Démonstration');if(i<0)throw Error('commentaire introuvable');fs.writeFileSync(f,s.slice(0,i).trimEnd()+'\n')"
```

- [ ] **Étape 6 : le script de captures**

```diff
diff --git a/scripts/restaurant-captures.mjs b/scripts/restaurant-captures.mjs
--- a/scripts/restaurant-captures.mjs
+++ b/scripts/restaurant-captures.mjs
@@ -1,6 +1,6 @@
 // Captures de contrôle de la page restaurant :
 //   node scripts/restaurant-captures.mjs <url> <dossier> [largeur hauteur] [--reduit] [--sans-js]
-// Une image par section (accroche, problemes, benefices, demo, fin) et une de la page entière.
+// Une image par section (accroche, vitrine, problemes, benefices, fin) et une de la page entière.
 // Sort en erreur si la page déborde sur le côté ou si une erreur de page apparaît.
 import puppeteer from 'puppeteer-core';
 import { trouverChrome } from './chrome.mjs';
@@ -25,7 +25,7 @@ if (options.has('--sans-js')) await p.setJavaScriptEnabled(false);
 await p.goto(`${url}/restaurant/`, { waitUntil: 'networkidle0' });
 await attendre(1800);
 
-for (const section of ['accroche', 'problemes', 'benefices', 'demo', 'fin']) {
+for (const section of ['accroche', 'vitrine', 'problemes', 'benefices', 'fin']) {
   await p.evaluate((s) => document.querySelector(`.${s}`).scrollIntoView({ block: 'start' }), section);
   await attendre(1600);
   await p.screenshot({ path: `${dossier}/${section}-${suffixe}.png` });
@@ -45,11 +45,11 @@ await attendre(600);
 await p.screenshot({ path: `${dossier}/page-${suffixe}.png`, fullPage: true });
 
 // html { overflow-x: hidden } cache un débordement sans l'empêcher : on cherche les éléments qui dépassent l'écran
-// (hors maquettes, dessins qui coupent volontairement ce qui sort de leur cadre)
+// (hors maquettes, dessins qui coupent volontairement ce qui sort de leur cadre, et rangée à faire glisser)
 const coupes = await p.evaluate(() => {
   const bord = document.documentElement.clientWidth;
   return [...document.querySelectorAll('body *')]
-    .filter((e) => !e.closest('.maquette, svg') && e.getClientRects().length && e.getBoundingClientRect().right > bord + 0.5)
+    .filter((e) => !e.closest('.maquette, svg, .vitrine__rangee') && e.getClientRects().length && e.getBoundingClientRect().right > bord + 0.5)
     .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} (${Math.round(e.getBoundingClientRect().right)} px pour ${bord})`);
 });
 await nav.close();
```

- [ ] **Étape 7 : voir les tests passer, puis regarder** la vitrine en 1440, 820 et 390 px : trois téléphones côte à côte
  sur ordinateur ; ailleurs, une rangée à faire glisser où le suivant dépasse.

- [ ] **Étape 8 : enregistrer**

```bash
git add restaurant src/restaurant scripts/restaurant.test.mjs scripts/restaurant-captures.mjs
git commit -m "Page restaurant : trois sites de démonstration juste après le film"
```

---

### Tâche 6 : cinq bénéfices en couleur, dont l'avant / après

**Fichiers :**
- Créer : `public/restaurant/plan.svg`
- Réécrire : `src/restaurant/maquettes.css`, `src/restaurant/main.js`, `src/restaurant/etat.js`
- Modifier : `restaurant/index.html`, `src/restaurant/style.css`, `scripts/restaurant-captures.mjs`
- Test : `scripts/restaurant.test.mjs`

**Interfaces :**
- Consomme : `/restaurant/burger-tour.{mp4,webp}`, `avant.webp`, `avant-mobile.webp`, `apres.webp` (tâche 2), `.mention` (tâche 5),
  `/demos/gros-bun/img/plaque-900.webp` (existe déjà).
- Produit : `doitJouer({ reduit, visible, jouee })`, `filmDoitJouer({ reduit, visible })` et
  `partSousLaMain({ x, gauche, largeur })` (de 3 à 97) ; la classe `.joue` se pose sur `.maquette` (plus sur `.carte`),
  une seule fois ; la variable CSS `--part` place la limite de l'avant / après.

- [ ] **Étape 1 : écrire les tests**

```diff
diff --git a/scripts/restaurant.test.mjs b/scripts/restaurant.test.mjs
--- a/scripts/restaurant.test.mjs
+++ b/scripts/restaurant.test.mjs
@@ -3,7 +3,7 @@ import { test } from 'node:test';
 import assert from 'node:assert/strict';
 import { readFileSync } from 'node:fs';
 import { existsSync, statSync } from 'node:fs';
-import { doitJouer, filmDoitJouer } from '../src/restaurant/etat.js';
+import { doitJouer, filmDoitJouer, partSousLaMain } from '../src/restaurant/etat.js';
 
 const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
 const page = lire('restaurant/index.html');
@@ -112,13 +112,15 @@ test('le contenu reste visible sans JavaScript', () => {
   assert.doesNotMatch(css, /(^|\})\s*\.apparait\s*\{[^}]*opacity:\s*0/m);
 });
 
-test('maquettes : quand elles s’animent', () => {
-  const base = { reduit: false, tactile: false, survol: false, visible: true };
-  assert.equal(doitJouer({ ...base, reduit: true, survol: true }), false);
-  assert.equal(doitJouer({ ...base, survol: true }), true);
-  assert.equal(doitJouer(base), false); // ordinateur : au survol seulement, comme Klaviyo
-  assert.equal(doitJouer({ ...base, tactile: true }), true); // téléphone : à l'écran
-  assert.equal(doitJouer({ ...base, tactile: true, visible: false }), false);
+test('maquettes : leur histoire joue une seule fois, quand elles arrivent à l’écran', () => {
+  const base = { reduit: false, visible: true, jouee: false };
+  assert.equal(doitJouer(base), true); // ordinateur et téléphone : pareil, sans survol à deviner
+  assert.equal(doitJouer({ ...base, visible: false }), false);
+  assert.equal(doitJouer({ ...base, jouee: true }), false);
+  assert.equal(doitJouer({ ...base, reduit: true }), false);
+  const css = lire('src/restaurant/maquettes.css');
+  assert.doesNotMatch(css, /infinite/); // jouée une fois, puis l'état final reste
+  assert.doesNotMatch(css, /\n\.joue /); // rien ne se cache sans JavaScript : toutes ces règles commencent par .js
 });
 
 test('le menu de l’accueil mène à la page', () => {
@@ -129,10 +131,10 @@ test('le menu de l’accueil mène à la page', () => {
   assert.match(accueil, /<a class="resto__cadre" href="\/restaurant\/">/);
 });
 
-test('sans JavaScript, la légende « Démonstration » reste visible', () => {
-  const css = lire('src/restaurant/style.css');
-  assert.doesNotMatch(css, /(^|\})\s*\.legende\s*\{[^}]*opacity:\s*0[;\s]/m);
-  assert.match(css, /\.js \.legende:not\(\.visible\)\s*\{[^}]*opacity:\s*0/);
+test('chaque démonstration porte sa mention, fixe, sans étiquette qui flotte sur les textes', () => {
+  assert.doesNotMatch(page, /class="legende"|data-demo/);
+  assert.doesNotMatch(lire('src/restaurant/style.css'), /\.legende/);
+  assert.equal(page.match(/<p class="mention">Démonstration\s:\srestaurants?, plats et prix inventés\.<\/p>/g).length, 2);
 });
 
 test('l’adresse est écrite en clair dès le premier écran, pas seulement en bas', () => {
@@ -229,3 +231,33 @@ test('un lien partagé montre une image', () => {
   assert.match(page, /<meta property="og:image" content="https:\/\/byecho\.fr\/restaurant\/partage\.jpg" \/>/);
   assert.match(page, /<meta name="twitter:card" content="summary_large_image" \/>/);
 });
+
+test('avant / après : le même Gros Bun, mal fait puis bien fait, et une poignée à faire glisser', () => {
+  const cadre = page.match(/<div class="maquette maquette--compare">[\s\S]*?<!-- \/demo -->/)[0];
+  for (const image of ['avant.webp', 'avant-mobile.webp', 'apres.webp', 'vitrine/gros-bun.webp']) {
+    assert.ok(cadre.includes(`"/restaurant/${image}"`), image);
+  }
+  // un vrai curseur, pour le clavier et les lecteurs d'écran
+  assert.match(cadre, /<input class="compare__curseur" type="range" min="0" max="100" step="5" value="50" aria-label="[^"]+" \/>/);
+  const css = lire('src/restaurant/maquettes.css');
+  assert.match(css.match(/\n\.maquette--compare \{[^}]*\}/)[0], /touch-action:\s*pan-y/); // la page défile encore au doigt
+  assert.match(css, /\n\.compare__curseur \{[^}]*display:\s*none/); // sans JavaScript, pas de curseur qui ne fait rien
+});
+
+test('avant / après : la limite suit la main sans sortir du cadre', () => {
+  const cadre = { gauche: 100, largeur: 400 };
+  assert.equal(partSousLaMain({ x: 300, ...cadre }), 50);
+  assert.equal(partSousLaMain({ x: 0, ...cadre }), 3); // la poignée reste toujours attrapable
+  assert.equal(partSousLaMain({ x: 900, ...cadre }), 97);
+});
+
+test('cinq bénéfices, et une vraie image de burger', () => {
+  const benefices = page.match(/<section class="benefices"[\s\S]*?<\/section>/)[0];
+  const titres = [...benefices.matchAll(/<h3>([^<]+)<\/h3>/g)].map((m) => m[1]);
+  assert.deepEqual(titres, ['Votre menu en 3D', 'On vous trouve', 'Des avis Google en un geste', 'Carte et horaires à jour', 'Une image aussi propre que les chaînes']);
+  assert.match(benefices, /<img [^>]*src="\/restaurant\/burger-tour\.webp"[^>]*loading="lazy"/);
+  assert.match(benefices, /<video [^>]*preload="none"[^>]*>\s*<source src="\/restaurant\/burger-tour\.mp4"/);
+  assert.doesNotMatch(benefices.match(/<video [^>]*>/)[0], /autoplay|poster/); // ni lecture ni image prises d'avance
+  assert.match(lire('src/restaurant/maquettes.css'), /\nvideo\.tour \{\s*display:\s*none/); // sans JavaScript, l'image seule
+  assert.doesNotMatch(page, /burger3d|mini-burger|Snack Démo/);
+});
```

- [ ] **Étape 2 : les voir échouer.** `node --test scripts/restaurant.test.mjs` : 1 échec (le fichier de tests entier ne se charge
  pas : `partSousLaMain` n'existe pas encore).

- [ ] **Étape 3 : remplacer `src/restaurant/etat.js`**

```js
// Quand une maquette de la page restaurant s'anime (sans DOM, pour être testée par node --test).
// Son histoire joue une seule fois, quand elle arrive à l'écran, puis l'état final reste ; jamais avec « animations
// réduites » (la maquette montre alors directement son état final).
export function doitJouer({ reduit, visible, jouee }) {
  return !reduit && visible && !jouee;
}

// Un film (premier écran, burger qui tourne) : il ne tourne que quand on le voit, et jamais avec « animations
// réduites » (il montre alors son image fixe), comme le film de l'accueil.
export function filmDoitJouer({ reduit, visible }) {
  return !reduit && visible;
}

// Avant / après : où tombe la limite, en pourcentage de la largeur du cadre, quand la main est en x. Jamais tout au
// bord : la poignée doit rester attrapable.
export function partSousLaMain({ x, gauche, largeur }) {
  return Math.min(97, Math.max(3, ((x - gauche) / largeur) * 100));
}
```

- [ ] **Étape 4 : remplacer `src/restaurant/main.js`**

```js
// Page restaurant : ne fait qu'animer (films, en-tête, apparitions en défilant, maquettes, avant / après).
// Tout le texte est dans restaurant/index.html : sans JavaScript, la page reste complète.
import './style.css';
import './maquettes.css';
import { doitJouer, filmDoitJouer, partSousLaMain } from './etat.js';

document.documentElement.classList.add('js');

const reduit = window.matchMedia('(prefers-reduced-motion: reduce)');

// --- Films (premier écran, burger qui tourne) : ils ne tournent qu'à l'écran -----------------------------------
// Avec « animations réduites », un film n'est même pas téléchargé : on retire ses sources, l'image fixe reste.
function suivre(film) {
  let visible = film.autoplay;
  const sources = [...film.querySelectorAll('source')];
  function charger(oui) {
    if (oui === film.contains(sources[0])) return;
    if (oui) film.append(...sources);
    else sources.forEach((s) => s.remove());
    film.load();
  }
  function maj() {
    charger(!reduit.matches);
    if (filmDoitJouer({ reduit: reduit.matches, visible })) film.play().catch(() => {});
    else film.pause();
  }
  if (reduit.matches) film.removeAttribute('autoplay');
  maj();
  reduit.addEventListener('change', maj);
  // marge de 2 px : un film qui touche juste le bord de l'écran ne compte plus comme visible (comme l'accueil)
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    maj();
  }, { rootMargin: '-2px 0px' }).observe(film);
}
document.querySelectorAll('video').forEach(suivre);

// --- En-tête : sans fond sur le film, avec un fondu noir une fois qu'on l'a passé ------------------------------
const entete = document.querySelector('.entete');
new IntersectionObserver(([e]) => entete.classList.toggle('plein', !e.isIntersecting), {
  rootMargin: '-72px 0px 0px',
}).observe(document.querySelector('.accroche'));

// --- Apparitions en défilant ---------------------------------------------------------------------------------
const apparitions = new IntersectionObserver(
  (entrees) => {
    for (const e of entrees) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('vu');
      apparitions.unobserve(e.target);
    }
  },
  { rootMargin: '0px 0px -8% 0px' },
);
document.querySelectorAll('.apparait').forEach((e) => apparitions.observe(e));

// --- Maquettes : leur histoire joue une fois, à leur arrivée à l'écran (etat.js) -------------------------------
const maquettes = new IntersectionObserver(
  (entrees) => {
    for (const e of entrees) {
      const jouee = e.target.classList.contains('joue');
      if (!doitJouer({ reduit: reduit.matches, visible: e.isIntersecting, jouee })) continue;
      e.target.classList.add('joue');
      maquettes.unobserve(e.target);
    }
  },
  { threshold: 0.45 },
);
document.querySelectorAll('.maquette').forEach((m) => maquettes.observe(m));

// --- Avant / après : on fait glisser la limite à la souris ou au doigt, ou avec les flèches du clavier ----------
function comparer(cadre) {
  const curseur = cadre.querySelector('.compare__curseur');
  let depart = null; // au doigt, on attend un vrai mouvement de côté : un défilement ne doit pas bouger la limite
  function poser(part) {
    cadre.style.animation = 'none'; // la main l'emporte sur la petite histoire d'arrivée
    cadre.style.setProperty('--part', `${part}%`);
    curseur.value = part;
  }
  function suivreLaMain(e) {
    const { left, width } = cadre.getBoundingClientRect();
    poser(partSousLaMain({ x: e.clientX, gauche: left, largeur: width }));
  }
  curseur.addEventListener('input', () => poser(+curseur.value));
  cadre.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    cadre.setPointerCapture(e.pointerId);
    depart = e.pointerType === 'mouse' ? null : e.clientX;
    if (depart === null) suivreLaMain(e);
  });
  cadre.addEventListener('pointermove', (e) => {
    if (!cadre.hasPointerCapture(e.pointerId)) return;
    if (depart !== null && Math.abs(e.clientX - depart) < 8) return;
    depart = null;
    suivreLaMain(e);
  });
}
document.querySelectorAll('.maquette--compare').forEach(comparer);
```

- [ ] **Étape 5 : créer `public/restaurant/plan.svg`**

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 640" preserveAspectRatio="xMidYMid slice">
  <rect width="800" height="640" fill="#e9e6df"/>
  <path d="M0 470C130 440 210 520 340 500S560 560 800 520V640H0Z" fill="#a9d3e8"/>
  <path d="M560 60h190v150H600Z" fill="#c4e2bb"/>
  <path d="M40 300l120-20 20 90-130 20Z" fill="#c4e2bb"/>
  <g fill="#dedad0">
    <path d="M60 60h110v80H60ZM200 50h90v60h-90ZM60 175h80v70H60ZM330 60h70v110h-70ZM210 150h90v80h-90Z"/>
    <path d="M450 300h90v70h-90ZM570 270h110v60H570ZM330 330h80v80h-80ZM600 370h120v60H600ZM210 330h80v90h-80Z"/>
  </g>
  <g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-20 270L300 250 560 240 820 250" stroke-width="26"/>
    <path d="M420 -20L430 240 440 480 470 660" stroke-width="22"/>
    <path d="M-20 160L190 150 420 190 580 30 600 -20M180 -20L190 150 180 480M300 -20L310 250 300 500M-20 430L180 440 440 430 740 450 820 440M560 240L570 440M740 250L740 450M420 90L320 40" stroke-width="12"/>
  </g>
  <path d="M-20 600L250 560 520 610 820 570" fill="none" stroke="#ffd772" stroke-width="18"/>
</svg>
```

- [ ] **Étape 6 : remplacer `src/restaurant/maquettes.css`**

```css
/* ---------------------------------------------------------------------------
   Page restaurant : les cinq maquettes des bénéfices (le restaurant « Gros Bun » est inventé : demos/gros-bun/).
   Au repos, une maquette montre son état final. Quand elle arrive à l'écran, main.js pose .joue : sa petite histoire
   joue une fois. Tant qu'elle attend, l'animation est arrêtée sur sa première image (paused) : rien ne saute.
   Seulement transform et opacity, sauf la limite de l'avant / après. Tailles en cqmin : la maquette est un conteneur, tout suit sa taille.
--------------------------------------------------------------------------- */

.maquette {
  position: relative;
  width: 100%;
  aspect-ratio: 5 / 4;
  overflow: hidden;
  border-radius: 28px;
  background: var(--fond-carte);
  container-type: size;
  --encre: #16120e;
  --creme: #fff4dc;
  --moutarde: #f2b705;
  --ketchup: #d7261e;
  --vert: #1c7c3c;
}

.maquette > * {
  font-size: clamp(14px, 3.4cqmin, 20px); /* 14 px au moins : les plus petits textes (0.86em) font 12 px */
}

.maquette b {
  font-weight: 600;
}

/* un écran de téléphone, aux proportions d'un vrai */
.ecran {
  position: absolute;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 0.6em;
  aspect-ratio: 390 / 800;
  padding: 1.7em 1.1em;
  overflow: hidden;
  border: 0.5em solid #17171a;
  border-radius: 2.4em;
  background: var(--creme);
  color: var(--encre);
  box-shadow: 0 1.5em 3.5em rgb(0 0 0 / 0.35);
}

.ecran__nom {
  color: var(--ketchup);
  font-size: 1.5em;
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 1.1;
}

.etoiles {
  color: #e8a400;
  letter-spacing: 0.05em;
}

/* --- 1. Votre menu en 3D : le burger de Gros Bun, filmé sur un tour ------------------------------------------ */
.maquette--menu3d {
  aspect-ratio: 2 / 1;
  background: var(--moutarde);
}

.tour {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* sans JavaScript, un navigateur montrerait un lecteur vide à la place du burger : seule l'image reste */
video.tour {
  display: none;
}

.js video.tour {
  display: block;
}

.menu3d__prix {
  position: absolute;
  left: 1.6em;
  bottom: 1.5em;
  color: var(--encre);
  font-weight: 600;
}

.menu3d__prix b {
  display: inline-block;
  margin-left: 0.5em;
  padding: 0.25em 0.7em;
  border-radius: 999px;
  background: var(--ketchup);
  color: #fff;
}

/* --- 2. On vous trouve : la recherche sur un plan ------------------------------------------------------------ */
.maquette--maps {
  background: #e9e6df url('/restaurant/plan.svg') center / cover;
}

.recherche {
  position: absolute;
  top: 6cqmin;
  left: 6cqmin;
  right: 6cqmin;
  display: flex;
  align-items: center;
  gap: 0.7em;
  height: 3em;
  padding: 0 1.2em;
  border-radius: 999px;
  background: #fff;
  color: var(--encre);
  box-shadow: 0 0.3em 1.2em rgb(0 0 0 / 0.18);
}

.recherche svg {
  flex: none;
  width: 1.2em;
  height: 1.2em;
}

.recherche__texte {
  position: relative;
  overflow: hidden;
  white-space: nowrap;
}

/* le cache qui glisse : le texte a l'air de s'écrire */
.recherche__texte::after {
  content: '';
  position: absolute;
  inset: 0;
  background: #fff;
  transform: translateX(101%);
}

.epingle {
  position: absolute;
  left: 54%;
  top: 36%;
  width: 2.8em;
  height: 3.6em;
  margin-left: -1.4em;
  filter: drop-shadow(0 0.35em 0.4em rgb(0 0 0 / 0.3));
}

.fiche {
  position: absolute;
  left: 6cqmin;
  right: 6cqmin;
  bottom: 6cqmin;
  display: grid;
  grid-template-columns: 5.6em minmax(0, 1fr);
  align-items: center;
  gap: 0 1em;
  padding: 0.8em;
  border-radius: 1.3em;
  background: #fff;
  color: var(--encre);
  box-shadow: 0 0.5em 2em rgb(0 0 0 / 0.22);
}

.fiche img {
  width: 100%;
  height: 100%;
  max-height: 6.4em;
  border-radius: 0.8em;
  object-fit: cover;
}

.fiche__nom {
  font-size: 1.25em;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.2;
}

.fiche__ligne {
  font-size: 0.86em;
}

.ouvert {
  color: var(--vert);
}

.fiche__boutons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4em;
  margin-top: 0.5em;
}

.fiche__boutons span {
  padding: 0.3em 0.8em;
  border: 1px solid rgb(22 18 14 / 0.2);
  border-radius: 999px;
  font-size: 0.86em;
}

.fiche__boutons .fiche__site {
  border-color: var(--encre);
  background: var(--encre);
  color: #fff;
  font-weight: 600;
}

/* --- 3. Des avis Google en un geste : la carte à poser sur le comptoir ---------------------------------------- */
.maquette--avis {
  background: var(--ketchup);
}

.nfc {
  position: absolute;
  left: 7%;
  top: 50%;
  display: grid;
  align-content: space-between;
  width: 47%;
  aspect-ratio: 85 / 54; /* les proportions d'une carte de paiement */
  padding: 1.1em 1.2em;
  border-radius: 1em;
  background: linear-gradient(135deg, #2a2a30, #0a0a0c 70%);
  color: var(--blanc);
  box-shadow: 0 1.2em 2.4em rgb(0 0 0 / 0.35);
  transform: translateY(-50%) rotate(-6deg);
}

.nfc__logo {
  font-size: 1.6em;
  font-weight: 600;
  letter-spacing: -0.06em;
  line-height: 1;
}

.nfc__ondes {
  position: absolute;
  right: 1em;
  top: 0.9em;
  width: 2em;
  height: 2em;
}

.nfc__texte {
  font-size: 0.86em;
  line-height: 1.25;
}

.ecran--avis {
  right: 9%;
  top: 50%;
  align-content: center;
  justify-items: center;
  height: 86%;
  text-align: center;
  transform: translateY(-50%) rotate(5deg);
}

.avis__question {
  font-size: 0.86em;
  line-height: 1.3;
}

.avis__etoiles {
  display: flex;
  gap: 0.05em;
  color: #e8a400;
  font-size: 1.55em;
  line-height: 1;
}

.avis__etoiles i {
  font-style: normal;
}

.avis__merci {
  font-weight: 700;
}

/* --- 4. Carte et horaires à jour : une photo, et la carte à côté ---------------------------------------------- */
.maquette--carte {
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  aspect-ratio: 16 / 9;
  background: var(--moutarde);
}

.maquette--carte > img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* le bas du téléphone sort du cadre : la carte continue */
.ecran--carte {
  right: 21.3%; /* le milieu de la partie jaune */
  top: 9%;
  width: max(27%, 250px);
  transform: translateX(50%);
}

.badge {
  display: inline-flex;
  align-items: center;
  justify-self: start;
  gap: 0.5em;
  padding: 0.3em 0.75em;
  border-radius: 999px;
  background: rgb(28 124 60 / 0.14);
  color: var(--vert);
  font-size: 0.86em;
  font-weight: 600;
  white-space: nowrap;
}

.badge i {
  width: 0.55em;
  height: 0.55em;
  border-radius: 50%;
  background: currentColor;
}

.plats {
  padding: 0;
  list-style: none;
}

.plats li {
  display: flex;
  justify-content: space-between;
  gap: 0.6em;
  padding: 0.6em 0;
  border-bottom: 1px solid rgb(22 18 14 / 0.16);
  font-size: 0.9em;
  line-height: 1.25;
}

.plats b {
  flex: none;
}

.prix {
  display: inline-grid;
}

.prix s,
.prix ins {
  grid-area: 1 / 1;
  text-align: right;
  text-decoration: none;
}

.prix s {
  opacity: 0;
}

.prix ins {
  color: var(--ketchup);
}

/* --- 5. Avant / après : le même Gros Bun, mal fait puis bien fait ---------------------------------------------- */
@property --part {
  syntax: '<percentage>';
  inherits: true;
  initial-value: 50%;
}

.maquette--compare {
  --part: 50%; /* où passe la limite : main.js la règle quand on fait glisser */
  aspect-ratio: 2 / 1;
  touch-action: pan-y; /* au doigt : de côté on compare, de haut en bas la page défile */
  user-select: none;
  -webkit-user-select: none;
}

.js .maquette--compare {
  cursor: ew-resize;
}

.maquette--compare img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top;
  pointer-events: none;
}

/* l'après passe par-dessus l'avant et son étiquette ; la sienne est découpée avec lui */
.compare__apres {
  position: absolute;
  inset: 0;
  clip-path: inset(0 0 0 var(--part));
}

.etiquette {
  position: absolute;
  left: 1.2em;
  bottom: 1.2em;
  padding: 0.35em 0.9em;
  border-radius: 999px;
  background: rgb(0 0 0 / 0.78);
  color: var(--blanc);
  font-weight: 600;
  line-height: 1.3;
}

.etiquette--apres {
  right: 1.2em;
  left: auto;
}

/* le vrai curseur : invisible, mais c'est lui que trouvent le clavier et les lecteurs d'écran */
.compare__curseur {
  position: absolute;
  inset: 0;
  display: none;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  pointer-events: none;
}

.js .compare__curseur {
  display: block;
}

.poignee {
  position: absolute;
  top: 0;
  bottom: 0;
  left: var(--part);
  width: 4px;
  margin-left: -2px;
  background: var(--blanc);
  box-shadow: 0 0 1.4em rgb(0 0 0 / 0.45);
  pointer-events: none;
}

.poignee svg {
  position: absolute;
  top: 50%;
  left: 50%;
  display: none;
  width: 56px;
  height: 56px;
  padding: 14px;
  border-radius: 50%;
  background: var(--blanc);
  color: var(--noir);
  box-shadow: 0 0.3em 1.2em rgb(0 0 0 / 0.4);
  transform: translate(-50%, -50%);
}

.js .poignee svg {
  display: block;
}

.compare__curseur:focus-visible + .poignee svg {
  outline: 3px solid var(--noir);
  outline-offset: -7px;
  box-shadow: 0 0 0 4px var(--chaud);
}

/* --- Téléphone : maquettes plus hautes, et la photo passe derrière l'écran ------------------------------------ */
@media (max-width: 700px) {
  .maquette,
  .maquette--menu3d {
    aspect-ratio: 1;
  }

  .maquette--carte {
    grid-template-columns: 1fr;
    aspect-ratio: 4 / 5;
  }

  .ecran--carte {
    right: 50%;
    width: min(68%, 300px);
  }

  .menu3d__prix {
    top: 0.8em;
    bottom: auto;
  }

  .maquette--compare {
    aspect-ratio: 3 / 4;
  }

  .nfc {
    left: 5%;
    width: 46%;
  }

  .ecran--avis {
    right: 5%;
    height: 82%;
  }
}

/* --- Les histoires : une fois, à l'arrivée à l'écran ----------------------------------------------------------- */
.js .recherche__texte::after {
  animation: r-ecrit 1.6s steps(18) 0.3s 1 both paused;
}

.js .epingle {
  animation: r-epingle 0.7s var(--ressort) 1.9s 1 both paused;
}

.js .fiche {
  animation: r-monte 0.8s var(--ressort) 2.3s 1 both paused;
}

.js .ecran--avis {
  animation: r-approche 1.1s var(--ressort) 0.3s 1 both paused;
}

.js .avis__etoiles i {
  animation: r-etoile 0.35s ease calc(1.5s + var(--k) * 0.14s) 1 both paused;
}

.js .avis__merci {
  animation: r-parait 0.5s ease 2.4s 1 both paused;
}

.js .prix s {
  animation: r-ancien 0.6s var(--ressort) 1.4s 1 both paused;
}

.js .prix ins {
  animation: r-nouveau 0.6s var(--ressort) 1.4s 1 both paused;
}

/* la limite passe une fois devant l'avant : on comprend qu'elle bouge */
.js .maquette--compare {
  animation: r-limite 1.6s var(--ressort) 0.4s 1 both paused;
}

.js .maquette--compare.joue {
  animation-play-state: running;
}

/* deux classes de plus que les règles ci-dessus : c'est elle qui l'emporte */
.js .maquette.joue *,
.js .maquette.joue *::after {
  animation-play-state: running;
}

@keyframes r-limite {
  from {
    --part: 88%;
  }
  to {
    --part: 50%;
  }
}

@keyframes r-ecrit {
  from {
    transform: translateX(0);
  }
}

@keyframes r-epingle {
  from {
    opacity: 0;
    transform: translateY(-3em);
  }
}

@keyframes r-monte {
  from {
    opacity: 0;
    transform: translateY(60%);
  }
}

@keyframes r-approche {
  from {
    opacity: 0;
    transform: translate(18%, -62%) rotate(14deg);
  }
}

@keyframes r-etoile {
  from {
    opacity: 0.18;
    transform: scale(0.7);
  }
}

@keyframes r-parait {
  from {
    opacity: 0;
  }
}

@keyframes r-ancien {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
    transform: translateY(-0.8em);
  }
}

@keyframes r-nouveau {
  from {
    opacity: 0;
    transform: translateY(0.8em);
  }
}
```

- [ ] **Étape 7 : la page**

```diff
diff --git a/restaurant/index.html b/restaurant/index.html
--- a/restaurant/index.html
+++ b/restaurant/index.html
@@ -98,127 +98,116 @@
         </ul>
       </section>
 
-      <!-- Ce que le site change : la grille de cartes (structure de la section « AI agents » de klaviyo.com) -->
+      <!-- Ce que le site change : un grand bloc, deux moitiés, deux grands blocs -->
       <section class="benefices" aria-labelledby="benefices-titre">
         <header class="tete">
           <h2 class="titre apparait" id="benefices-titre">Ce que votre site change</h2>
           <p class="apparait">Un site à votre nom, pensé pour le téléphone, qui travaille pendant que vous êtes en cuisine.</p>
         </header>
         <div class="cartes">
-          <article class="carte apparait">
-            <h3>On vous trouve</h3>
+          <article class="carte carte--large apparait">
             <!-- demo -->
-            <div class="maquette maquette--maps" data-demo aria-hidden="true">
-              <div class="plan-ville"><i class="rue rue--a"></i><i class="rue rue--b"></i><i class="rue rue--c"></i><i class="rue rue--d"></i></div>
-              <div class="recherche"><span class="recherche__loupe"></span><span class="recherche__texte">burger près de moi</span></div>
-              <span class="epingle"></span>
-              <div class="fiche">
-                <p class="fiche__nom">Snack Démo</p>
-                <p class="fiche__ligne"><span class="etoiles">★★★★★</span> · Burger · <b class="ouvert">Ouvert</b></p>
-                <div class="fiche__boutons"><span>Itinéraire</span><span>Appeler</span><span class="fiche__site">Site web</span></div>
-              </div>
+            <div class="maquette maquette--menu3d" aria-hidden="true">
+              <img class="tour" src="/restaurant/burger-tour.webp" width="1280" height="720" loading="lazy" decoding="async" alt="" />
+              <video class="tour" muted loop playsinline preload="none" tabindex="-1">
+                <source src="/restaurant/burger-tour.mp4" type="video/mp4" />
+              </video>
+              <p class="menu3d__prix">Le Double qui tache <b>12 €</b></p>
             </div>
             <!-- /demo -->
-            <p class="carte__message">Quand quelqu’un cherche « kebab » ou « burger » près de chez lui, c’est vous qu’il doit trouver, avec un vrai site derrière.</p>
+            <h3>Votre menu en 3D</h3>
+            <p class="carte__message">Vos clients voient le plat sous tous les angles avant de commander : ça donne faim.</p>
           </article>
 
           <article class="carte apparait">
-            <h3>Carte et horaires à jour</h3>
             <!-- demo -->
-            <div class="maquette maquette--carte" data-demo aria-hidden="true">
-              <div class="ecran">
-                <p class="ecran__nom">Snack Démo</p>
-                <p class="badge"><i></i>Ouvert · ferme à 23 h</p>
-                <ul class="plats">
-                  <li><span>Burger maison</span><b>9,50 €</b></li>
-                  <li class="plats__change"><span>Tacos poulet</span><b class="prix"><s>8,00 €</s><ins>8,50 €</ins></b></li>
-                  <li><span>Assiette kebab</span><b>11,00 €</b></li>
-                  <li><span>Frites maison</span><b>3,50 €</b></li>
-                  <li><span>Boisson fraîche</span><b>2,00 €</b></li>
-                </ul>
+            <div class="maquette maquette--maps" aria-hidden="true">
+              <div class="recherche">
+                <svg viewBox="0 0 20 20"><path d="M13.5 13.5L18 18M15 8.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z" fill="none" stroke="#6b655c" stroke-width="2.2" stroke-linecap="round" /></svg>
+                <span class="recherche__texte">burger près de moi</span>
+              </div>
+              <svg class="epingle" viewBox="0 0 28 36"><path d="M14 35C14 35 27 21.5 27 13.5A13 13 0 0 0 1 13.5C1 21.5 14 35 14 35Z" fill="#d7261e" /><circle cx="14" cy="13.5" r="5" fill="#fff" /></svg>
+              <div class="fiche">
+                <img src="/restaurant/burger-tour.webp" width="1280" height="720" loading="lazy" decoding="async" alt="" />
+                <div>
+                  <p class="fiche__nom">Gros Bun</p>
+                  <p class="fiche__ligne"><span class="etoiles">★★★★★</span> · Burger · <b class="ouvert">Ouvert</b></p>
+                  <div class="fiche__boutons"><span class="fiche__site">Site web</span><span>Itinéraire</span></div>
+                </div>
               </div>
             </div>
             <!-- /demo -->
-            <p class="carte__message">Votre carte, vos prix et vos horaires, lisibles d’un coup d’œil sur un téléphone, et toujours justes.</p>
+            <h3>On vous trouve</h3>
+            <p class="carte__message">Quand quelqu’un cherche « kebab » ou « burger » près de chez lui, c’est vous qu’il doit trouver, avec un vrai site derrière.</p>
           </article>
 
           <article class="carte apparait">
-            <h3>Des avis Google en un geste</h3>
             <!-- demo -->
-            <div class="maquette maquette--avis" data-demo aria-hidden="true">
-              <div class="comptoir"></div>
-              <div class="nfc"><span class="nfc__logo">echo</span><span class="nfc__ondes"><i></i><i></i><i></i></span><span class="nfc__texte">Approchez votre téléphone</span></div>
+            <div class="maquette maquette--avis" aria-hidden="true">
+              <div class="nfc">
+                <span class="nfc__logo">echo</span>
+                <svg class="nfc__ondes" viewBox="0 0 24 24"><path d="M6 8.5a7 7 0 0 1 0 7M10.5 5.5a12 12 0 0 1 0 13M15 2.5a17 17 0 0 1 0 19" fill="none" stroke="#f39a7b" stroke-width="2.2" stroke-linecap="round" /></svg>
+                <span class="nfc__texte">Approchez votre téléphone</span>
+              </div>
               <div class="ecran ecran--avis">
-                <p class="ecran__nom">Snack Démo</p>
+                <p class="ecran__nom">Gros Bun</p>
                 <p class="avis__question">Votre avis sur Google</p>
-                <p class="avis__etoiles"><i>★</i><i>★</i><i>★</i><i>★</i><i>★</i></p>
+                <p class="avis__etoiles"><i style="--k: 0">★</i><i style="--k: 1">★</i><i style="--k: 2">★</i><i style="--k: 3">★</i><i style="--k: 4">★</i></p>
                 <p class="avis__merci">Merci !</p>
               </div>
             </div>
             <!-- /demo -->
+            <h3>Des avis Google en un geste</h3>
             <p class="carte__message">Un client content approche son téléphone de la carte posée sur le comptoir, et la page pour vous laisser un avis s’ouvre.</p>
           </article>
 
-          <article class="carte apparait">
-            <h3>Votre menu en 3D</h3>
+          <article class="carte carte--large apparait">
             <!-- demo -->
-            <div class="maquette maquette--menu3d" data-demo aria-hidden="true">
-              <div class="scene3d">
-                <div class="burger3d">
-                  <i class="pain pain--bas" style="--y: 0"></i><i class="pain pain--bas" style="--y: 1"></i><i class="pain pain--bas" style="--y: 2"></i>
-                  <i class="steak" style="--y: 3"></i><i class="steak" style="--y: 4"></i><i class="steak" style="--y: 5"></i><i class="steak" style="--y: 6"></i>
-                  <i class="fromage" style="--y: 7"></i>
-                  <i class="tomate" style="--y: 8"></i>
-                  <i class="salade" style="--y: 9"></i>
-                  <i class="pain pain--haut" style="--y: 10; --r: 1"></i><i class="pain pain--haut" style="--y: 11; --r: 0.97"></i><i class="pain pain--haut" style="--y: 12; --r: 0.92"></i><i class="pain pain--haut" style="--y: 13; --r: 0.84"></i><i class="pain pain--haut" style="--y: 14; --r: 0.72"></i><i class="pain pain--haut pain--sesame" style="--y: 15; --r: 0.55"></i>
-                </div>
-                <i class="ombre3d"></i>
+            <div class="maquette maquette--carte" aria-hidden="true">
+              <img src="/demos/gros-bun/img/plaque-900.webp" width="900" height="600" loading="lazy" decoding="async" alt="" />
+              <div class="ecran ecran--carte">
+                <p class="ecran__nom">Gros Bun</p>
+                <p class="badge"><i></i>Ouvert, ferme à 22 h 30</p>
+                <ul class="plats">
+                  <li><span>Le Simple d’esprit</span><b class="prix"><s>9,00 €</s><ins>9,50 €</ins></b></li>
+                  <li><span>Le Double qui tache</span><b>12 €</b></li>
+                  <li><span>Le Ch’ti Maroilles</span><b>13 €</b></li>
+                  <li><span>Le Bacon de compétition</span><b>13,50 €</b></li>
+                  <li><span>Le Piquant pas méchant</span><b>12,50 €</b></li>
+                  <li><span>Frites maison</span><b>3,50 €</b></li>
+                  <li><span>Limonade du Nord</span><b>3,50 €</b></li>
+                </ul>
               </div>
-              <p class="menu3d__nom">Burger maison <b>9,50 €</b></p>
             </div>
             <!-- /demo -->
-            <p class="carte__message">Vos clients voient le plat sous tous les angles avant de commander : ça donne faim.</p>
+            <h3>Carte et horaires à jour</h3>
+            <p class="carte__message">Votre carte, vos prix et vos horaires, lisibles d’un coup d’œil sur un téléphone, et toujours justes.</p>
           </article>
 
-          <article class="carte apparait">
-            <h3>Une image aussi propre que les chaînes</h3>
+          <article class="carte carte--large apparait">
             <!-- demo -->
-            <div class="maquette maquette--image" data-demo aria-hidden="true">
-              <div class="avant">
-                <div class="papier"><i></i><i></i><i></i><i></i><i></i><i></i></div>
-                <p class="etiquette">Avant</p>
+            <div class="maquette maquette--compare">
+              <picture>
+                <source media="(max-width: 700px)" srcset="/restaurant/avant-mobile.webp" />
+                <img src="/restaurant/avant.webp" width="1400" height="700" loading="lazy" decoding="async" alt="Avant : le site de Gros Bun mal fait, avec une photo floue et déformée, des prix en désordre et une page en construction." />
+              </picture>
+              <span class="etiquette" aria-hidden="true">Avant</span>
+              <div class="compare__apres">
+                <picture>
+                  <source media="(max-width: 700px)" srcset="/restaurant/vitrine/gros-bun.webp" />
+                  <img src="/restaurant/apres.webp" width="1400" height="700" loading="lazy" decoding="async" alt="Après : le site de Gros Bun par echo, grand titre rouge sur fond jaune, burger en gros plan et horaires du jour." />
+                </picture>
+                <span class="etiquette etiquette--apres" aria-hidden="true">Après</span>
               </div>
-              <div class="apres">
-                <div class="apres__dedans">
-                <div class="ecran ecran--apres">
-                  <div class="ecran__photo"><i class="mini-burger"><b></b><b></b><b></b><b></b></i></div>
-                  <p class="ecran__nom">Snack Démo</p>
-                  <p class="ecran__petit">Burgers, tacos, frites maison</p>
-                  <span class="ecran__bouton">Voir la carte</span>
-                </div>
-                <p class="etiquette etiquette--droite">Après</p>
-                </div>
-              </div>
-              <i class="rideau"></i>
+              <input class="compare__curseur" type="range" min="0" max="100" step="5" value="50" aria-label="Limite entre l’avant et l’après" />
+              <span class="poignee" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg></span>
             </div>
             <!-- /demo -->
-            <p class="carte__message">Vos plats, vos photos, votre nom : un site soigné, qui donne envie avant même de goûter.</p>
-          </article>
-
-          <article class="carte apparait">
-            <h3>Vous ne touchez à rien</h3>
-            <!-- demo -->
-            <div class="maquette maquette--simple" data-demo aria-hidden="true">
-              <ol class="etapes">
-                <li style="--k: 0"><i></i>Votre maquette gratuite</li>
-                <li style="--k: 1"><i></i>On prépare votre site</li>
-                <li style="--k: 2"><i></i>Il est en ligne <span class="en-ligne"></span></li>
-              </ol>
-            </div>
-            <!-- /demo -->
-            <p class="carte__message">Vous faites à manger, on s’occupe du reste : le site, sa mise en ligne, sa place sur Google.</p>
+            <h3>Une image aussi propre que les chaînes</h3>
+            <p class="carte__message">Vos plats, vos photos, votre nom : un site soigné, qui donne envie avant même de goûter. Faites glisser pour comparer.</p>
           </article>
         </div>
+        <p class="mention">Démonstration : restaurant, plats et prix inventés.</p>
       </section>
 
       <!-- Fin -->
@@ -235,7 +224,5 @@
       </section>
     </main>
 
-    <!-- même légende que sur /experience/ : visible tant qu'une démonstration est à l'écran -->
-    <p class="legende" aria-hidden="true">Démonstration : restaurant, plats et prix inventés</p>
   </body>
 </html>
```

- [ ] **Étape 8 : le style**

```diff
diff --git a/src/restaurant/style.css b/src/restaurant/style.css
--- a/src/restaurant/style.css
+++ b/src/restaurant/style.css
@@ -1,7 +1,7 @@
 /* ---------------------------------------------------------------------------
    echo — page restaurant (/restaurant/) : la page de vente pour les petits restaurants indépendants.
    Feuille autonome (comme celle de /experience/) : Sora seule, fond noir d'echo ; le film du premier écran, puis les sites de démonstration, qui apportent la
-   couleur. Accroche → vitrine → ce qui coûte des clients → six cartes → fin. Un seul bouton, le même partout.
+   couleur. Accroche → vitrine → ce qui coûte des clients → cinq bénéfices → fin. Un seul bouton, le même partout.
 --------------------------------------------------------------------------- */
 
 /* Sora, woff2 « latin » (OFL) : /fonts/OFL-Sora.txt */
@@ -503,7 +503,7 @@ li {
   border-bottom: 1px solid var(--filet);
 }
 
-/* --- Ce que votre site change : la grille de cartes (reprise de la section Klaviyo) ---------------------- */
+/* --- Ce que votre site change : un grand bloc, deux moitiés, deux grands blocs ------------------------------- */
 .benefices {
   padding: var(--pas) var(--bord) 0;
 }
@@ -523,39 +523,46 @@ li {
 .cartes {
   display: grid;
   grid-template-columns: repeat(2, minmax(0, 1fr));
-  gap: 32px;
-  padding: clamp(32px, 5vw, 56px) 0 0;
+  gap: clamp(36px, 4.4vw, 64px) clamp(16px, 2.2vw, 32px);
+  padding: clamp(28px, 4vw, 48px) 0 0;
+}
+
+/* une seule colonne tant que deux rendraient les maquettes illisibles */
+@media (max-width: 900px) {
+  .cartes {
+    grid-template-columns: minmax(0, 1fr);
+  }
 }
 
 .carte {
-  display: flex;
-  flex-direction: column;
-  gap: 24px;
+  display: grid;
+  align-content: start;
+  gap: 10px;
   min-width: 0;
-  padding: 32px 0 16px;
 }
 
-.carte h3 {
-  font-size: 20px;
-  font-weight: 600;
-  letter-spacing: -0.02em;
-  line-height: 1.1;
+.carte--large {
+  grid-column: 1 / -1;
 }
 
-.maquette {
-  position: relative;
-  width: 100%;
-  aspect-ratio: 4 / 3;
-  overflow: hidden;
-  border: 1px solid var(--filet);
-  border-radius: 20px;
-  background: var(--fond-carte);
+.carte h3 {
+  margin-top: 14px;
+  font-size: clamp(22px, 2vw, 28px);
+  font-weight: 600;
+  letter-spacing: -0.03em;
+  line-height: 1.15;
 }
 
 .carte__message {
+  max-width: 36em;
+  color: var(--doux);
   font-size: 17px;
 }
 
+.benefices .mention {
+  margin-top: clamp(24px, 3vw, 40px);
+}
+
 /* --- Fin ------------------------------------------------------------------------------------------------ */
 .fin {
   display: grid;
@@ -581,28 +588,6 @@ li {
   overflow-wrap: anywhere;
 }
 
-/* --- Légende des démonstrations (comme .cadre__legende de /experience/) ---------------------------------- */
-.legende {
-  position: fixed;
-  left: var(--marge);
-  bottom: max(18px, env(safe-area-inset-bottom));
-  z-index: 4;
-  padding: 6px 10px;
-  border-radius: 999px;
-  background: rgb(0 0 0 / 0.6);
-  font-size: 13px;
-  font-weight: 500;
-  line-height: 1;
-  opacity: 0.7; /* sans JavaScript, toujours là : les maquettes restent annoncées comme inventées */
-  pointer-events: none;
-  transition: opacity 0.4s ease;
-}
-
-/* avec JavaScript, seulement quand une démonstration est à l'écran */
-.js .legende:not(.visible) {
-  opacity: 0;
-}
-
 /* l'adresse en clair : un appui la sélectionne en entier, pour la copier */
 .adresse {
   color: var(--blanc);
@@ -626,19 +611,6 @@ li {
 
 /* --- Écran étroit ------------------------------------------------------------------------------------------- */
 @media (max-width: 700px) {
-  .cartes {
-    grid-template-columns: 1fr;
-    gap: 24px;
-  }
-
-  .carte {
-    padding: 24px 0 16px;
-  }
-
-  .maquette {
-    aspect-ratio: 1;
-  }
-
   .accroche__action,
   .accroche__action .bouton {
     width: 100%;
```

- [ ] **Étape 9 : le script de captures**

```diff
diff --git a/scripts/restaurant-captures.mjs b/scripts/restaurant-captures.mjs
--- a/scripts/restaurant-captures.mjs
+++ b/scripts/restaurant-captures.mjs
@@ -30,12 +30,11 @@ for (const section of ['accroche', 'vitrine', 'problemes', 'benefices', 'fin'])
   await attendre(1600);
   await p.screenshot({ path: `${dossier}/${section}-${suffixe}.png` });
 }
-// chaque carte, une fois à l'écran (au doigt, sa maquette joue ; on la prend en fin d'histoire)
+// chaque carte, une fois à l'écran (sa maquette joue une fois ; on la prend en fin d'histoire)
 const cartes = await p.$$('.carte');
 for (const [k, carte] of cartes.entries()) {
   await carte.evaluate((c) => c.scrollIntoView({ block: 'center' }));
-  if (!tel) await carte.hover();
-  await attendre(4800);
+  await attendre(3600);
   await carte.screenshot({ path: `${dossier}/carte-${k + 1}-${suffixe}.png` });
 }
 // la page entière : tout ce qui apparaît en défilant est déjà apparu
```

- [ ] **Étape 10 : voir les tests passer, puis regarder** les cinq cartes en 1440, 820 et 390 px. Le burger tourne ; la
  recherche s'écrit, puis l'épingle et la fiche arrivent ; les étoiles s'allument ; le prix passe de 9,00 à 9,50 €. Chaque
  histoire joue une fois et garde son état final. Avant / après : la limite suit la souris et le doigt, les flèches du
  clavier la déplacent, et un défilement vertical qui part de l'image fait défiler la page sans la bouger.

- [ ] **Étape 11 : enregistrer**

```bash
git add restaurant src/restaurant public/restaurant/plan.svg scripts/restaurant.test.mjs scripts/restaurant-captures.mjs
git commit -m "Page restaurant : cinq bénéfices en couleur, un burger qui tourne et un avant / après à faire glisser"
```

---

### Tâche 7 : les problèmes en grand, la fin et le pied de page

**Fichiers :**
- Modifier : `restaurant/index.html`, `src/restaurant/style.css`
- Test : `scripts/restaurant.test.mjs`

**Interfaces :**
- Consomme : `--bord`, `--pas` (tâche 3), `/accueil/restaurant-900.webp` (existe déjà).

- [ ] **Étape 1 : écrire le test**

```diff
diff --git a/scripts/restaurant.test.mjs b/scripts/restaurant.test.mjs
--- a/scripts/restaurant.test.mjs
+++ b/scripts/restaurant.test.mjs
@@ -261,3 +261,14 @@ test('cinq bénéfices, et une vraie image de burger', () => {
   assert.match(lire('src/restaurant/maquettes.css'), /\nvideo\.tour \{\s*display:\s*none/); // sans JavaScript, l'image seule
   assert.doesNotMatch(page, /burger3d|mini-burger|Snack Démo/);
 });
+
+test('la fin de page : la phrase, les trois étapes, le bouton, puis un pied de page', () => {
+  const fin = page.match(/<section class="fin"[\s\S]*?<\/section>/)[0];
+  assert.match(fin, /<img class="fin__photo" src="\/accueil\/restaurant-900\.webp"[^>]*loading="lazy"[^>]*alt=""/);
+  const etapes = [...fin.match(/<ol class="etapes[\s\S]*?<\/ol>/)[0].matchAll(/<li>([^<]+)<\/li>/g)].map((m) => m[1]);
+  assert.deepEqual(etapes, ['Votre maquette gratuite', 'On prépare votre site', 'Il est en ligne']);
+  assert.ok(fin.indexOf('class="etapes') < fin.indexOf('data-cta'));
+  const pied = page.match(/<footer class="pied">[\s\S]*?<\/footer>/)[0];
+  assert.match(pied, /Agence de création de sites web/);
+  assert.match(pied, /<a href="\/">/);
+});
```

- [ ] **Étape 2 : le voir échouer.** `node --test scripts/restaurant.test.mjs` : 1 échec.

- [ ] **Étape 3 : la page**

```diff
diff --git a/restaurant/index.html b/restaurant/index.html
--- a/restaurant/index.html
+++ b/restaurant/index.html
@@ -212,10 +212,16 @@
 
       <!-- Fin -->
       <section class="fin" aria-labelledby="fin-titre">
+        <img class="fin__photo" src="/accueil/restaurant-900.webp" width="900" height="600" loading="lazy" decoding="async" alt="" />
         <p class="fin__texte apparait">
           echo fait le site de votre restaurant : votre carte, même en 3D, vos horaires, votre place sur Google, et des avis en un geste. Vous, vous n’avez rien de technique à faire.
         </p>
         <h2 class="fin__titre apparait" id="fin-titre">Et si le prochain, c’était le vôtre ?</h2>
+        <ol class="etapes apparait">
+          <li>Votre maquette gratuite</li>
+          <li>On prépare votre site</li>
+          <li>Il est en ligne</li>
+        </ol>
         <a class="bouton apparait" data-cta href="mailto:contact@echoagence.com?subject=Ma%20maquette%20gratuite">
           <span>Demander ma maquette gratuite</span>
           <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 12L12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
@@ -224,5 +230,10 @@
       </section>
     </main>
 
+    <footer class="pied">
+      <p><b>echo</b> Agence de création de sites web</p>
+      <a href="/">Découvrir echo</a>
+    </footer>
+
   </body>
 </html>
```

- [ ] **Étape 4 : le style**

```diff
diff --git a/src/restaurant/style.css b/src/restaurant/style.css
--- a/src/restaurant/style.css
+++ b/src/restaurant/style.css
@@ -338,7 +338,7 @@ li {
 
 .fin__texte {
   max-width: 38em;
-  color: var(--doux);
+  color: rgb(245 245 247 / 0.8); /* sur la photo : un peu plus clair que --doux */
   font-size: clamp(17px, 1.5vw, 20px);
 }
 
@@ -479,28 +479,47 @@ li {
   }
 }
 
-/* --- Ce qui vous coûte des clients --------------------------------------------------------------------- */
+/* --- Ce qui vous coûte des clients : le titre à gauche, les phrases en grand à droite ------------------------ */
 .problemes {
-  padding: var(--pas) var(--bord) 0;
+  display: grid;
+  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
+  gap: clamp(24px, 4vw, 64px);
+  padding: calc(var(--pas) * 1.2) var(--bord) calc(var(--pas) * 0.2);
+}
+
+.problemes .titre {
+  position: sticky;
+  top: 112px;
+  align-self: start;
 }
 
 .problemes__liste {
-  margin-top: clamp(28px, 4vw, 48px);
   padding: 0;
   list-style: none;
 }
 
 .problemes__liste li {
-  padding: clamp(18px, 2.4vw, 28px) 0;
+  padding: clamp(20px, 2.6vw, 36px) 0;
   border-top: 1px solid var(--filet);
-  font-size: clamp(19px, 2.2vw, 28px);
+  font-size: clamp(22px, 2.6vw, 38px);
   font-weight: 500;
-  letter-spacing: -0.02em;
-  line-height: 1.3;
+  letter-spacing: -0.03em;
+  line-height: 1.22;
 }
 
-.problemes__liste li:last-child {
-  border-bottom: 1px solid var(--filet);
+.problemes__liste li:first-child {
+  padding-top: 0.3em;
+  border-top: 0;
+}
+
+@media (max-width: 860px) {
+  .problemes {
+    grid-template-columns: minmax(0, 1fr);
+  }
+
+  .problemes .titre {
+    position: static;
+  }
 }
 
 /* --- Ce que votre site change : un grand bloc, deux moitiés, deux grands blocs ------------------------------- */
@@ -563,14 +582,91 @@ li {
   margin-top: clamp(24px, 3vw, 40px);
 }
 
-/* --- Fin ------------------------------------------------------------------------------------------------ */
+/* --- Fin : une salle de restaurant, le soir, sous un voile noir --------------------------------------------- */
 .fin {
+  position: relative;
+  isolation: isolate;
   display: grid;
   justify-items: center;
   gap: 32px;
-  padding: calc(var(--pas) * 1.4) var(--bord);
+  margin-top: var(--pas);
+  padding: calc(var(--pas) * 1.5) var(--bord) calc(var(--pas) * 1.1);
+  overflow: hidden;
   text-align: center;
-  background: radial-gradient(90% 60% at 50% 100%, rgb(255 178 122 / 0.18), transparent 70%);
+}
+
+.fin__photo {
+  position: absolute;
+  inset: 0;
+  z-index: -2;
+  width: 100%;
+  height: 100%;
+  object-fit: cover;
+}
+
+.fin::before {
+  content: '';
+  position: absolute;
+  inset: 0;
+  z-index: -1;
+  background:
+    linear-gradient(180deg, #000 0%, transparent 30%, transparent 70%, #000 100%),
+    rgb(0 0 0 / 0.66);
+}
+
+.etapes {
+  display: flex;
+  flex-wrap: wrap;
+  justify-content: center;
+  gap: 10px 14px;
+  padding: 0;
+  list-style: none;
+  font-size: clamp(17px, 1.5vw, 20px);
+  font-weight: 500;
+}
+
+.etapes li:not(:last-child)::after {
+  content: '→' / '';
+  margin-left: 14px;
+  color: var(--chaud);
+}
+
+@media (max-width: 700px) {
+  .etapes {
+    display: grid;
+    gap: 4px;
+  }
+
+  .etapes li:not(:last-child)::after {
+    content: '↓' / '';
+    display: block;
+    margin: 4px 0 0;
+    line-height: 1;
+  }
+}
+
+/* --- Pied de page --------------------------------------------------------------------------------------- */
+.pied {
+  display: flex;
+  flex-wrap: wrap;
+  justify-content: space-between;
+  gap: 10px 32px;
+  padding: 24px var(--bord) max(28px, env(safe-area-inset-bottom));
+  color: var(--doux);
+  font-size: 15px;
+}
+
+.pied b {
+  margin-right: 0.5em;
+  color: var(--blanc);
+  font-size: 1.25em;
+  font-weight: 600;
+  letter-spacing: -0.06em;
+}
+
+.pied a {
+  color: var(--blanc);
+  text-underline-offset: 4px;
 }
 
 .fin__titre {
@@ -583,7 +679,7 @@ li {
 }
 
 .fin__adresse {
-  color: var(--doux);
+  color: rgb(245 245 247 / 0.8);
   font-size: 15px;
   overflow-wrap: anywhere;
 }
```

- [ ] **Étape 5 : voir les tests passer, puis enregistrer**

```bash
node --test scripts/restaurant.test.mjs
git add restaurant src/restaurant scripts/restaurant.test.mjs
git commit -m "Page restaurant : problèmes en grand, fin en photo et pied de page"
```

---

### Tâche 8 : contrôler, noter, envoyer

**Fichiers :**
- Modifier : `CLAUDE.md`, `TODO.md`
- Créer : `docs/journal/<date du jour>-emile-restaurant-vitrine.md`

- [ ] **Étape 1 : recherche de marque (Emile, bloquant avant la fusion).** Sur https://data.inpi.fr (marques) puis
  https://www.tmdn.org/tmview/, chercher « Gros Bun », « Osteria Lucia » et « Beit Mezzé », classe 43 (restauration)
  d'abord, puis 30 et 35, marques en vigueur en France ou dans l'Union européenne. Un nom identique en classe 43 : on ne le
  montre pas. Cette recherche ne remplace pas l'avis d'un professionnel.
  - Osteria Lucia ou Beit Mezzé pris : mettre `patatras` ou `la-table-d-anselme` à la place dans `PRISES`
    (`scripts/restaurant-images.mjs`), dans la figure de la vitrine, dans les tests et dans `restaurant/SOURCES.md`, puis
    relancer `restaurant-images.mjs`. Faire la même recherche sur le remplaçant.
  - Gros Bun pris : s'arrêter et demander à Emile, car le nom est aussi dans les maquettes, dans l'avant / après et sur le site de
    démonstration lui-même.

- [ ] **Étape 2 : tests, construction et poids**

```bash
npm test
npm run build
node scripts/poids-page.mjs dist restaurant
```

Attendu : tous les tests verts ; `total` vers 45 Ko, `js` vers 1,5 Ko, `plusTard` vers 570 Ko, aucun dépassement.

- [ ] **Étape 3 : captures sur la version construite.** Lancer `npx vite preview --port 4193 --strictPort` en tâche de
  fond, puis (`$D` : un dossier hors du dépôt) :

```bash
U=http://localhost:4193
node scripts/restaurant-captures.mjs $U $D 1440 810 & node scripts/restaurant-captures.mjs $U $D 820 1180 &
node scripts/restaurant-captures.mjs $U $D 390 844 & node scripts/restaurant-captures.mjs $U $D 360 740 & wait
node scripts/restaurant-captures.mjs $U $D 390 844 --reduit & node scripts/restaurant-captures.mjs $U $D 390 844 --sans-js & wait
```

Attendu : « ok » six fois. Regarder chaque image `page-…png`, puis les montrer à Emile.

- [ ] **Étape 4 : mettre à jour `CLAUDE.md` et `TODO.md`**

```diff
diff --git a/CLAUDE.md b/CLAUDE.md
--- a/CLAUDE.md
+++ b/CLAUDE.md
@@ -48,15 +48,22 @@ Dépôt public, partagé entre deux personnes qui travaillent chacune avec Claud
   restaurants indépendants, dont le lien part dans les mails de démarchage. Ligne « Pour votre restaurant » du menu.
   - Tout le texte est en HTML (lisible sans JavaScript) ; `main.js` ne fait qu'animer. Sora seule, aucune bibliothèque :
     45 Ko au premier chargement hors film (`node scripts/poids-page.mjs dist restaurant`, budget 100 Ko).
+  - La page reste noire, la couleur vient des sites de démonstration : film, vitrine, ce qui coûte des clients, cinq
+    bénéfices, fin. Toutes les parties partagent le même bord (`--bord` dans `style.css`).
   - Premier écran : un film en boucle, montage de vraies vidéos de service et de cuisine (`public/restaurant/service.mp4`,
-    `service-720.mp4` pour les écrans étroits, `service.jpg` en image fixe ; provenance : `restaurant/SOURCES.md`). Il
-    se met en pause hors de l'écran ; avec « animations réduites », il n'est pas téléchargé et seule l'image fixe reste.
-    Le film n'a pas de plafond de poids : `poids-page` l'affiche à part. En bas au milieu, une flèche mène à la suite.
-  - Grille de cartes reprise de la section « AI agents » de klaviyo.com (21st.dev) : chaque maquette (HTML/CSS,
-    `maquettes.css`) joue au survol sur ordinateur, à l'écran au doigt, jamais avec « animations réduites » (`etat.js`).
+    `service-portrait.mp4` pour un téléphone tenu droit, `service-720.mp4` pour un petit écran couché, `service.jpg` en
+    image fixe ; provenance : `restaurant/SOURCES.md`). Le texte est en bas pour laisser voir le film. Il se met en
+    pause hors de l'écran ; avec « animations réduites », il n'est pas téléchargé et seule l'image fixe reste.
+    `poids-page` compte à part les films (sans plafond) et les images `loading="lazy"` (700 Ko au plus).
+  - Vitrine : captures de Gros Bun et d'Osteria Lucia (`demos/`) et de Beit Mezzé (maquette en ligne sur Netlify), dans
+    `public/restaurant/vitrine/`, refaites par `scripts/restaurant-images.mjs` quand un de ces sites change ; le burger qui tourne vient de `scripts/restaurant-burger.mjs`. Les captures ne sont
+    pas des liens : la page n'a qu'une action.
+  - Maquettes des bénéfices (HTML/CSS, `maquettes.css`) : leur histoire joue une fois, à leur arrivée à l'écran, jamais
+    avec « animations réduites » (`etat.js`). La dernière est un avant / après à faire glisser (souris, doigt, flèches
+    du clavier) : Gros Bun mal fait (`scripts/restaurant-avant.html`, photographié, jamais publié), puis bien fait.
   - Un seul appel à l'action, le même lien `mailto:` partout (« Demander ma maquette gratuite »). Le contenu inventé
-    (« Snack Démo », plats, prix) est entre `<!-- demo -->` et `<!-- /demo -->` et annoncé par la légende ; ailleurs,
-    aucun chiffre sauf le délai de réponse de 48 h (`scripts/restaurant.test.mjs` le vérifie).
+    (restaurants, plats, prix) est entre `<!-- demo -->` et `<!-- /demo -->` et annoncé par une mention fixe juste
+    dessous ; ailleurs, aucun chiffre sauf le délai de réponse de 48 h (`scripts/restaurant.test.mjs` le vérifie).
 - `TODO.md` : ce qui reste à compléter, à confirmer ou à valider.
 
 ## Commandes
diff --git a/TODO.md b/TODO.md
--- a/TODO.md
+++ b/TODO.md
@@ -146,11 +146,15 @@ aux restaurants : comment le gérant fait modifier sa carte et en combien de tem
 et son prix ; ce qu'il faut fournir pour le menu 3D (photos des plats ? passage sur place ?) ; le délai de mise en
 ligne ; le tarif.
 
-À valider : les quatre lignes de « Ce qui vous coûte des clients », les six cartes, le nom « Snack Démo ». Validés par
+À valider : les quatre lignes de « Ce qui vous coûte des clients », les cinq bénéfices, « Trois restaurants inventés,
+trois sites imaginés par echo. », « Agence de création de sites web » et « Découvrir echo » (pied de page). Validés par
 Emile le 21 décembre : le titre de l'accroche (« Le bon restaurant, c’est celui qu’on trouve. »), la phrase de fin, la ligne du menu « Pour votre restaurant », le film
 du premier écran (montage 2), et la phrase « echo fait le site de votre restaurant… », placée juste avant « Et si le
 prochain, c'était le vôtre ? ».
-- [ ] Pas vérifié sur un vrai téléphone (Safari iPhone surtout : unités `cq`, burger en CSS 3D), ni dans le navigateur
+- [ ] Noms « Gros Bun », « Osteria Lucia » et « Beit Mezzé » : recherche de marque à faire avant la mise en ligne
+  (`demos/LISEZMOI.md`).
+- [ ] Mentions légales : à ajouter au pied de page en même temps que sur l'accueil.
+- [ ] Pas vérifié sur un vrai téléphone (Safari iPhone surtout : unités `cq`, films, rangée à glisser), ni dans le navigateur
   intégré de Gmail et d'Outlook (le lien `mailto:` ; l'adresse reste écrite en clair en bas de page).
 - [ ] Avec Maximilien : garder aussi un grand bouton vers la page sur l'accueil, ou la ligne du menu suffit ?
 
```

- [ ] **Étape 5 : écrire l'entrée de journal** sur le modèle de `docs/journal/README.md`. « Fait » reprend la colonne
  « Après » du tableau « En bref ». Les difficultés sont celles rencontrées pour de vrai pendant le travail. Au « Reste à
  faire » : vrai iPhone, navigateurs intégrés de Gmail et d'Outlook, mentions légales.

- [ ] **Étape 6 : enregistrer et envoyer**

```bash
git add CLAUDE.md TODO.md docs/journal
git commit -m "Page restaurant : notes et journal de la vitrine"
git push -u origin emile/restaurant-vitrine
```

Ouvrir la pull request vers `main`, avec les captures ordinateur et téléphone.

- [ ] **Étape 7 : essai sur un vrai téléphone (Emile).** Ouvrir l'aperçu Vercel de la pull request : le film se lance, la
  rangée glisse, le burger tourne, l'avant / après suit le doigt, le bouton ouvre un mail. L'envoyer aussi par messagerie. L'image de partage ne
  s'affichera qu'une fois la page en ligne, car son adresse est celle de byecho.fr.

- [ ] **Étape 8 : après l'accord d'Emile,** « Squash and merge », puis `npm run coord -- fin`.

---

## Couverture de la critique

| N° | Défaut | Tâche |
| --- | --- | --- |
| 1 | le vrai travail est absent | 5 |
| 2 | téléphone de démonstration trop long | 5 |
| 3 | titre sur le visage, film éteint | 4 |
| 4 | bouton principal peu visible, pas de bouton au milieu | 3, 5 |
| 5 | burger dessiné en CSS | 2, 6 |
| 6 | six cartes identiques et vides | 6 |
| 7 | animations cachées derrière le survol | 6 |
| 8 | film flou et mal cadré sur téléphone | 2, 4 |
| 9 | étiquette « Démonstration » sur les textes | 5, 6 |
| 10 | textes des maquettes trop petits | 6 (12 px au moins) |
| 11 | note du premier écran | 4 |
| 12 | bords gauches jamais alignés | 3 |
| 13 | rythme plat | 3, 5, 6 |
| 14 | « Ce qui vous coûte des clients » en simple liste | 7 (phrases en grand ; pas de photo de carte floue, le dépôt n'en a pas) |
| 15 | page qui s'arrête net | 7 |
| 16 | pas d'image de partage | 2, 5 |
| 17 | écrans de téléphone trapus, ondes cachées | 6 |
| 18 | bord du bandeau d'en-tête | 4 |
| 19 | titre trop petit sur téléphone et grand écran | 4 |
| 20 | mots seuls en fin de paragraphe | 3 |
| 21 | plan Google peu crédible | 6 |
| 22 | titres des cartes trop petits | 6 |
| 23 | deux boutons identiques sur téléphone | 4 |
| 24 | couleur pêche différente de la charte | 3 |
| 25 | point d'interrogation manquant | 5 |
| 26 | paragraphe gris avant la phrase de fin | laissé en place : Emile l'a validé le 21 décembre |

**Hors de ce plan :** rendre les captures cliquables, ajouter les mentions légales (à faire en même temps que l'accueil),
montrer une carte de restaurant floue en vraie photo.
