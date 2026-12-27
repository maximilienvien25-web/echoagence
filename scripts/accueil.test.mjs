// Accueil et page contact : ce que les quatre écrans de l'accueil doivent tenir entre eux (le menu, la feuille de
// style et la scène 3D comptent les mêmes écrans), et le message que la page contact prépare.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ADRESSE, composer, lienMessagerie } from '../src/contact/message.js';

const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const accueil = lire('index.html');
const style = lire('src/style.css');
const scene = lire('src/scene.js');
const contact = lire('contact/index.html');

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

test('l’accueil compte quatre écrans, partout pareil', () => {
  assert.match(style, /\nmain \{\s*height: 400vh;\s*height: 400svh;/);
  assert.match(scene, /const ECRANS = 4;/);
  assert.equal(regle(style, '.resto').top, '200svh');
  assert.equal(regle(style, '.suite').top, '300svh');
});

test('le menu suit l’ordre des écrans : réalisations, restaurant, expérience', () => {
  const lignes = [...accueil.matchAll(/<a class="menu__lien" href="([^"]+)" data-ecran="(\d)">/g)].map((m) => [m[1], +m[2]]);
  assert.deepEqual(lignes, [
    ['#realisations', 1],
    ['/restaurant/', 2],
    ['#experience', 3],
  ]);
});

test('le cadre mène à la page restaurant, le bouton à l’expérience qui démarre, Contact à sa page', () => {
  assert.match(accueil, /<a class="resto__cadre" href="\/restaurant\/">/);
  assert.match(accueil, /<a class="suite__bouton" href="\/experience\/\?depart">/);
  assert.match(accueil, /<a class="contact" href="\/contact\/">/);
  assert.match(accueil, /<a class="pied__mail" href="\/contact\/">/);
  assert.doesNotMatch(accueil, /href="mailto:/); // le bouton qui « n'ouvrait rien »
});

test('« Êtes-vous prêt ? » est la même page que l’entrée de l’expérience', () => {
  const experience = lire('src/experience/style.css');
  const pareil = (ici, la, proprietes) => {
    const a = regle(style, ici);
    const b = regle(experience, la);
    for (const p of proprietes) assert.equal(a[p], b[p], `${ici} / ${la} : ${p}`);
  };
  pareil('.suite', '.entree', ['gap', 'padding', 'text-align', 'place-content', 'justify-items']);
  pareil('.suite__question', '.entree__question', ['font-weight', 'font-size', 'letter-spacing', 'line-height']);
  pareil('.suite__bouton', '.entree__bouton', ['padding', 'border-radius', 'background', 'color', 'font-size', 'font-weight', 'line-height']);
  pareil('.suite__note', '.entree__note', ['max-width', 'font-size', 'line-height', 'color']);
  // mêmes mots (l'espace avant « ? » est insécable sur l'accueil : même largeur, pas de « ? » seul à la ligne)
  const mots = (html) => html.replace(/&nbsp;|\u00a0/g, ' ');
  for (const texte of ['Êtes-vous prêt ?', 'Commencer l’expérience', 'Une page à faire défiler, plus belle avec une souris.']) {
    assert.ok(mots(accueil).includes(texte), texte);
    assert.ok(mots(lire('experience/index.html')).includes(texte), `expérience : ${texte}`);
  }
});

test('page contact : l’adresse en clair, et rien qui parte vers un serveur', () => {
  assert.ok(contact.includes(ADRESSE));
  assert.doesNotMatch(contact, /<form[^>]*\baction=/);
  assert.doesNotMatch(lire('src/contact/main.js'), /\bfetch\(|XMLHttpRequest|sendBeacon/);
  assert.match(lire('vite.config.js'), /contact: resolve\(import\.meta\.dirname, 'contact\/index\.html'\)/);
});

test('le message : objet selon l’activité, signature sans champ vide', () => {
  assert.deepEqual(composer({ nom: ' Léa ', activite: 'Pizzeria', message: 'Bonjour' }), {
    objet: 'Projet de site : Pizzeria',
    corps: 'Bonjour\n\nLéa, Pizzeria',
  });
  assert.deepEqual(composer({ nom: '', activite: '', message: 'Bonjour' }), { objet: 'Projet de site', corps: 'Bonjour' });
});

test('le message s’ouvre dans Gmail, Outlook ou l’application mail, déjà rempli', () => {
  const m = { objet: 'Projet de site : café & thé', corps: 'Bonjour,\nun site ?' };
  const gmail = new URL(lienMessagerie('gmail', m));
  assert.equal(gmail.origin, 'https://mail.google.com');
  assert.equal(gmail.searchParams.get('to'), ADRESSE);
  assert.equal(gmail.searchParams.get('su'), m.objet);
  assert.equal(gmail.searchParams.get('body'), m.corps);
  const outlook = new URL(lienMessagerie('outlook', m));
  assert.equal(outlook.origin, 'https://outlook.live.com');
  assert.equal(outlook.searchParams.get('subject'), m.objet);
  assert.equal(outlook.searchParams.get('body'), m.corps);
  const appli = lienMessagerie('appli', m);
  assert.ok(appli.startsWith(`mailto:${ADRESSE}?subject=`));
  assert.equal(decodeURIComponent(appli.split('&body=')[1]), m.corps);
});
