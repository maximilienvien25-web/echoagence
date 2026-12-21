// Page /fast-food/ : ce que la page doit tenir (un seul appel à l'action, rien d'inventé, page légère).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { doitJouer } from '../src/fast-food/etat.js';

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
  assert.match(texteReel(page), /Démonstration\s:\srestaurant, plats et prix inventés/); // \s : espace insécable avant « : »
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

test('le contenu reste visible sans JavaScript', () => {
  const css = lire('src/fast-food/style.css');
  assert.match(css, /\.js \.apparait\s*\{[^}]*opacity:\s*0/);
  assert.doesNotMatch(css, /(^|\})\s*\.apparait\s*\{[^}]*opacity:\s*0/m);
});

test('maquettes : quand elles s’animent', () => {
  const base = { reduit: false, tactile: false, survol: false, visible: true };
  assert.equal(doitJouer({ ...base, reduit: true, survol: true }), false);
  assert.equal(doitJouer({ ...base, survol: true }), true);
  assert.equal(doitJouer(base), false); // ordinateur : au survol seulement, comme Klaviyo
  assert.equal(doitJouer({ ...base, tactile: true }), true); // téléphone : à l'écran
  assert.equal(doitJouer({ ...base, tactile: true, visible: false }), false);
});

test('le menu de l’accueil mène à la page', () => {
  assert.match(lire('index.html'), /<a class="menu__lien" href="\/fast-food\/"><span>Pour votre fast food<\/span><\/a>/);
});

test('sans JavaScript, la légende « Démonstration » reste visible', () => {
  const css = lire('src/fast-food/style.css');
  assert.doesNotMatch(css, /(^|\})\s*\.legende\s*\{[^}]*opacity:\s*0[;\s]/m);
  assert.match(css, /\.js \.legende:not\(\.visible\)\s*\{[^}]*opacity:\s*0/);
});

test('l’adresse est écrite en clair dès le premier écran, pas seulement en bas', () => {
  const texte = texteReel(page);
  assert.ok(texte.indexOf('contact@echoagence.com') < texte.indexOf('Ce qui vous coûte des clients'));
});

test('sur ordinateur, le téléphone de la démonstration ne retient pas la molette', () => {
  const regle = lire('src/fast-food/maquettes.css').match(/\n\.telephone \{[^}]*\}/)[0];
  assert.doesNotMatch(regle, /overflow-y:\s*auto|overscroll-behavior/);
});
