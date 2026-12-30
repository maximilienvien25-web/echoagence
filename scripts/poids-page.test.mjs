// Poids d'une page construite : seuls les fichiers qu'elle cite comptent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { ecrire } from './depot-test.mjs';
import { poidsPage } from './poids-page.mjs';

test('poidsPage compte la page, ce qu’elle cite et les polices de ses CSS', () => {
  const dist = mkdtempSync(join(tmpdir(), 'echo-poids-'));
  const html = '<link rel="stylesheet" href="/assets/a.css"><link rel="preload" href="/fonts/f.woff2"><script type="module" src="/assets/a.js"></script>';
  const js = 'console.log("bonjour bonjour bonjour");';
  const css = "@font-face{src:url('/fonts/g.woff2')} @font-face{src:url(/fonts/f.woff2)} body{color:red}";
  ecrire(dist, 'page/index.html', html);
  ecrire(dist, 'assets/a.js', js);
  ecrire(dist, 'assets/a.css', css);
  ecrire(dist, 'assets/inutile.js', 'x'.repeat(5000));
  ecrire(dist, 'fonts/f.woff2', 'f'.repeat(300));
  ecrire(dist, 'fonts/g.woff2', 'g'.repeat(700));

  const p = poidsPage(dist, 'page');
  assert.equal(p.html, gzipSync(html).length);
  assert.equal(p.js, gzipSync(js).length);
  assert.equal(p.css, gzipSync(css).length);
  assert.equal(p.polices, 1000); // une police citée deux fois ne compte qu'une fois
  assert.equal(p.autres, 0);
  assert.equal(p.total, p.html + p.js + p.css + p.polices + p.autres);
});

test('poidsPage compte le film et son image fixe à part, hors du total soumis au budget', () => {
  const dist = mkdtempSync(join(tmpdir(), 'echo-poids-'));
  const html =
    '<video poster="/f/film.jpg"><source src="/f/film-720.mp4" media="(max-width: 760px)" /><source src="/f/film.mp4" /></video>';
  ecrire(dist, 'page/index.html', html);
  ecrire(dist, 'f/film.jpg', 'j'.repeat(50));
  ecrire(dist, 'f/film-720.mp4', 'p'.repeat(200));
  ecrire(dist, 'f/film.mp4', 'v'.repeat(900));

  const p = poidsPage(dist, 'page');
  assert.equal(p.film, 1150); // le film n'a pas de plafond : on l'affiche, sans le compter dans le budget
  assert.equal(p.autres, 0);
  assert.equal(p.total, p.html + p.js + p.css + p.polices + p.autres);
});

test('poidsPage compte à part les images chargées au défilement (loading="lazy")', () => {
  const dist = mkdtempSync(join(tmpdir(), 'echo-poids-'));
  const html =
    '<img src="/i/haut.webp" alt="" /><img src="/i/haut.webp" alt="" loading="lazy" /><img src="/i/bas.webp" alt="" loading="lazy" />';
  ecrire(dist, 'page/index.html', html);
  ecrire(dist, 'i/haut.webp', 'h'.repeat(40));
  ecrire(dist, 'i/bas.webp', 'b'.repeat(500));

  const p = poidsPage(dist, 'page');
  assert.equal(p.autres, 40); // affichée dès le début : dans le total, même si elle resert plus bas
  assert.equal(p.plusTard, 500);
  assert.equal(p.total, p.html + p.js + p.css + p.polices + p.autres);
});

test('poidsPage ne suit pas les liens vers d’autres pages', () => {
  const dist = mkdtempSync(join(tmpdir(), 'echo-poids-'));
  ecrire(dist, 'page/index.html', '<a href="/">accueil</a><a href="/demos/site/">un site</a>');
  ecrire(dist, 'demos/site/index.html', 'x'.repeat(9000));
  assert.equal(poidsPage(dist, 'page').autres, 0);
});
