// Tests du journal : npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diagnostic, estEntree, journalAJour, titresManquants } from './journal.mjs';
import { depotTemporaire, ecrire, ENTREE_COMPLETE, git, valider } from './depot-test.mjs';

test('une entrée est un .md de docs/journal/, sauf le README', () => {
  assert.equal(estEntree('docs/journal/2026-12-19-emile-cooperation.md'), true);
  assert.equal(estEntree('docs/journal/README.md'), false);
  assert.equal(estEntree('docs/plans/2026-12-19-cooperation-github.md'), false);
});

test('du code sans entrée : refusé', () => {
  assert.equal(journalAJour(['src/scene.js', 'src/style.css']), false);
});

test('du code avec son entrée : accepté', () => {
  assert.equal(journalAJour(['src/scene.js', 'docs/journal/2026-12-19-emile-contact.md']), true);
});

test('seulement le journal : accepté', () => {
  assert.equal(journalAJour(['docs/journal/README.md']), true);
});

test('rien à envoyer : accepté', () => {
  assert.equal(journalAJour([]), true);
});

test('une entrée modifiée seulement ne compte pas, ajoutée ou renommée oui', () => {
  const code = { statut: 'M', fichier: 'src/scene.js' };
  assert.equal(journalAJour([code, { statut: 'M', fichier: 'docs/journal/2026-12-19-emile-a.md' }]), false);
  assert.equal(journalAJour([code, { statut: 'A', fichier: 'docs/journal/2026-12-19-emile-a.md' }]), true);
  assert.equal(journalAJour([code, { statut: 'R087', fichier: 'docs/journal/2026-12-19-emile-a.md' }]), true);
});

test('titresManquants dit quels titres manquent, même avec des \\r', () => {
  assert.deepEqual(titresManquants(ENTREE_COMPLETE.replace(/\n/g, '\r\n')), []);
  assert.deepEqual(titresManquants('# T\n\n## Fait\n- x\n'), ['## Difficultés rencontrées', '## Comment elles ont été résolues']);
});

test('dépôt temporaire : nom accentué compté, entrée incomplète refusée avec le titre manquant', () => {
  const depot = depotTemporaire();
  ecrire(depot, 'src/scene.js', 'a\n');
  ecrire(depot, 'docs/journal/2026-12-20-emile-références.md', ENTREE_COMPLETE);
  valider(depot);
  assert.deepEqual(diagnostic('origin/main', depot), { ok: true });

  const incomplet = depotTemporaire();
  ecrire(incomplet, 'src/scene.js', 'a\n');
  ecrire(incomplet, 'docs/journal/2026-12-20-emile-court.md', '# T\n\n## Fait\n- x\n\n## Difficultés rencontrées\n- y\n');
  valider(incomplet);
  const r = diagnostic('origin/main', incomplet);
  assert.equal(r.ok, false);
  assert.match(r.message, /Comment elles ont été résolues/);
  assert.doesNotMatch(r.message, /« ## Fait »/);
});

test('dépôt temporaire : une entrée existante seulement modifiée ne suffit pas', () => {
  const depot = depotTemporaire();
  ecrire(depot, 'docs/journal/2026-12-01-emile-ancien.md', ENTREE_COMPLETE);
  valider(depot);
  git(depot, 'checkout', '-q', 'main');
  git(depot, 'merge', '-q', '--ff-only', 'travail');
  git(depot, 'push', '-q', 'origin', 'main');
  git(depot, 'checkout', '-q', '-b', 'suite');
  ecrire(depot, 'docs/journal/2026-12-01-emile-ancien.md', `${ENTREE_COMPLETE}\n- ajout\n`);
  ecrire(depot, 'src/scene.js', 'a\n');
  valider(depot);
  assert.equal(diagnostic('origin/main', depot).ok, false);
});
