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
