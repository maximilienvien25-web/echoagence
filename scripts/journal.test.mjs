// Tests du journal : npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estEntree, journalAJour } from './journal.mjs';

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
