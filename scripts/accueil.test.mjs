// Accueil : ce que ses parties doivent tenir entre elles (le film ou la photo, les cartes et leur ligne, le cadre
// « restaurant », « Êtes-vous prêt ? »), et la planche de tous les sites. La page contact a ses propres tests :
// `scripts/contact.test.mjs`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { projets } from '../src/projets.js';

const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n'); // (fins de ligne de Windows)
const accueil = lire('index.html');
const style = lire('src/style.css');
const scene = lire('src/scene.js');
const script = lire('src/main.js');

/** Les déclarations d'une règle CSS (la première du nom), sans espaces superflus. */
const regle = (css, selecteur) => {
  const m = css.match(new RegExp(`(?:^|\\n)${selecteur.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`));
  assert.ok(m, `règle ${selecteur} introuvable`);
  return Object.fromEntries(
    m[1]
      .split(';')
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim().replace(/\s+/g, ' ')]),
  );
};

test('les parties de l’accueil se suivent dans la page, et la scène lit où est sa toile', () => {
  // la toile des cartes est posée là où le dit --y-cartes, et tout le reste commence après elle
  assert.match(style, /--y-cartes: \d+svh;/);
  assert.match(style, /--h-cartes: \d+lvh;/);
  assert.equal(regle(style, 'main')['padding-top'], 'calc(var(--y-cartes) + var(--h-cartes))');
  assert.equal(regle(style, '.scene').top, 'var(--y-cartes)');
  // plus d'écrans comptés : ni hauteur fixe de la page, ni places en dur, ni nombre d'écrans dans la scène
  assert.doesNotMatch(style, /400svh|200svh|300svh/);
  assert.doesNotMatch(scene, /ECRANS/);
  assert.match(scene, /canvas\.getBoundingClientRect\(\)\.top \+ window\.scrollY/);
  for (const partie of ['.rangee', '.resto', '.suite']) assert.equal(regle(style, partie).position, 'relative', partie);
  // dans l'ordre : la ligne des cartes, le cadre « restaurant », « Êtes-vous prêt ? »
  const places = ['class="rangee"', 'class="resto"', 'class="suite"'].map((c) => accueil.indexOf(c));
  assert.ok(places.every((x) => x > 0) && places[0] < places[1] && places[1] < places[2]);
});

test('le menu suit l’ordre de la page : réalisations, restaurant, expérience', () => {
  const lignes = [...accueil.matchAll(/<a class="menu__lien" href="([^"]+)" data-vers="(\w+)">/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(lignes, [
    ['#realisations', 'cartes'],
    ['/restaurant/', 'resto'],
    ['#experience', 'suite'],
  ]);
  // chaque « data-vers » de la page a sa place dans main.js
  for (const [, nom] of accueil.matchAll(/data-vers="(\w+)"/g)) assert.match(script, new RegExp(`\\n  ${nom}: \\(\\) =>`), nom);
  assert.doesNotMatch(accueil, /data-ecran/);
});

test('l’image d’accueil : une photo sur téléphone, le film sur grand écran seulement, sans zoom', () => {
  // la photo est dans la page ; le film n'a ni source ni lecture d'office : main.js le charge sur grand écran
  assert.match(accueil, /<source media="\(max-width: 760px\), \(orientation: portrait\)" type="image\/webp" srcset="\/heros\/montagne-portrait-1080\.webp 1080w, \/heros\/montagne-portrait\.webp 1800w"/);
  const film = accueil.match(/<video class="heros__film"[^>]*>/)[0];
  assert.doesNotMatch(film, /autoplay|\ssrc=|poster=/);
  assert.match(film, /preload="none"/);
  assert.match(film, /data-src="\/heros\/montagne\.mp4"/);
  assert.match(script, /matchMedia\('\(min-width: 761px\) and \(min-height: 500px\) and \(orientation: landscape\)'\)/);
  for (const f of ['montagne.jpg', 'montagne.mp4', 'montagne-portrait.webp', 'montagne-portrait-1080.webp', 'montagne-paysage.webp']) {
    assert.ok(existsSync(new URL(`../public/heros/${f}`, import.meta.url)), f);
  }
  // le recul à l'arrivée (un zoom saccadé quand on défilait tout de suite) ne revient pas
  assert.doesNotMatch(style, /@keyframes recul/);
  assert.doesNotMatch(regle(style, '.heros__image,\n.heros__film').animation ?? '', /./);
});

test('sous les cartes : la ligne, son curseur, et le lien vers tous les sites', () => {
  assert.match(accueil, /<button class="ligne__curseur" type="button" role="slider"/);
  assert.match(accueil, /<a class="rangee__tous" href="\/tous-les-sites\/">\s*<span>Voir tous les sites<\/span>/);
  assert.match(scene, /surProgression/);
  for (const nom of ['glisser', 'cran', 'nombre']) assert.match(scene, new RegExp(`\\n    ${nom}[,:]`), nom);
  // le fondu noir derrière le logo et Contact
  assert.match(accueil, /<div class="voile-haut" aria-hidden="true"><\/div>/);
  assert.match(regle(style, '.voile-haut').background, /^linear-gradient\(to bottom, #000 /);
});

test('les cartes : tout est préparé avant qu’on les voie, rien ne fige la page en route', () => {
  // le décor reflété est un fichier, pas un calcul chez le visiteur (plus d'une demi-seconde de blocage)
  assert.doesNotMatch(scene, /PMREMGenerator|RoomEnvironment/);
  assert.ok(existsSync(new URL('../public/accueil/decor-cartes.bin', import.meta.url)));
  // une carte qui devient opaque ne change pas de matière
  assert.doesNotMatch(scene, /needsUpdate = true;.*variantes/);
  assert.equal(scene.match(/new Mesh(?:Physical|Standard|Basic)Material\(\{\s*\.\.\.MELANGE/g)?.length, scene.match(/new Mesh(?:Physical|Standard|Basic)Material\(/g).length);
  assert.match(scene, /if \(!arrivees && prete && /);
});

test('la manette : tirée, elle ne demande ni mise en page ni peinture, et la rangée emporte ses cartes d’un bloc', () => {
  const curseur = regle(style, '.ligne__curseur');
  assert.equal(curseur.left, '0');
  assert.match(curseur.translate, /var\(--u, 0\) \* 100cqw/);
  assert.equal(regle(style, '.ligne__piste')['container-type'], 'inline-size');
  assert.doesNotMatch(style, /\.ligne\.tenue \.ligne__curseur \{[^}]*box-shadow/);
  assert.match(script, /rangee\.tenir\(true\)/);
  assert.match(scene, /\n    tenir,/);
});

test('la carte choisie est mate, sans changer de matière', () => {
  const scene = lire('src/scene.js');
  assert.match(scene, /c\.mate\.cible = c === ouverte \|\| c === survol \? 1 : 0;/);
  for (const reglage of ['specularIntensity', 'envMapIntensity', 'clearcoat']) {
    assert.ok(scene.includes(`FACE.${reglage} * (1 - mate)`), `${reglage} s'éteint`);
  }
  // un vernis à 0 ferait assembler une autre matière à la carte graphique : la page se figerait au premier survol
  assert.match(scene, /face\.clearcoat = Math\.max\(0\.\d*[1-9]\d*, /);
});

test('la planche de tous les sites : une vignette par carte, et sa page est construite', () => {
  const page = lire('tous-les-sites/index.html');
  assert.match(page, /<script type="module" src="\/src\/tous\/main\.js"><\/script>/);
  assert.match(page, /<a class="pilule" href="\/#realisations">/);
  assert.match(lire('vite.config.js'), /tous: resolve\(import\.meta\.dirname, 'tous-les-sites\/index\.html'\)/);
  assert.match(lire('src/tous/main.js'), /`\/sites\/vignettes\/\$\{p\.id\}\.webp`/);
  for (const p of projets) {
    if (p.capture) assert.ok(existsSync(new URL(`../public/sites/vignettes/${p.id}.webp`, import.meta.url)), `vignette de ${p.id} (voir CLAUDE.md)`);
    assert.ok(p.url && p.titre && p.ligne, p.id);
  }
});

test('les crédits restent à portée : le pied de page de l’accueil y mène', () => {
  // (le lien a quitté le dernier écran de l'expérience ; des images et des objets y sont sous licence CC BY)
  assert.match(accueil, /<a class="pied__credits" href="\/experience\/credits\.html">Crédits<\/a>/);
});

test('le cadre mène à la page restaurant, le bouton à l’expérience qui démarre, Contact à sa page', () => {
  assert.match(accueil, /<a class="resto__cadre" href="\/restaurant\/">/);
  assert.match(accueil, /<a class="suite__bouton" href="\/experience\/\?depart">/);
  assert.match(accueil, /<a class="contact" href="\/contact\/">/);
  assert.match(accueil, /<a class="pied__mail" href="\/contact\/">/);
  assert.doesNotMatch(accueil, /href="mailto:/); // le bouton qui « n'ouvrait rien »
});

test('« Êtes-vous prêt ? » : les mêmes mots et les mêmes tailles que l’entrée de l’expérience', () => {
  const experience = lire('src/experience/style.css');
  const pareil = (ici, la, proprietes) => {
    const a = regle(style, ici);
    const b = regle(experience, la);
    for (const p of proprietes) assert.equal(a[p], b[p], `${ici} / ${la} : ${p}`);
  };
  // (sur l'accueil le bloc ne prend plus tout un écran : ses marges sont les siennes)
  pareil('.suite', '.entree', ['gap', 'text-align', 'place-content', 'justify-items']);
  pareil('.suite__question', '.entree__question', ['font-weight', 'font-size', 'letter-spacing', 'line-height']);
  pareil('.suite__bouton', '.entree__bouton', ['padding', 'border-radius', 'background', 'color', 'font-size', 'font-weight', 'line-height']);
  pareil('.suite__note', '.entree__note', ['max-width', 'font-size', 'line-height', 'color']);
  // mêmes mots (l'espace avant « ? » est insécable sur l'accueil : même largeur, pas de « ? » seul à la ligne)
  const mots = (html) => html.replace(/&nbsp;|\u00a0/g, ' ');
  for (const texte of ['Êtes-vous prêt ?', 'Commencer l’expérience', 'Une page à parcourir, plus belle avec une souris.']) {
    assert.ok(mots(accueil).includes(texte), texte);
    assert.ok(mots(lire('experience/index.html')).includes(texte), `expérience : ${texte}`);
  }
});
