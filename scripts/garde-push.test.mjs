// Tests du garde-fou d'envoi : npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pushAControler } from './garde-push.mjs';

test('un git push de travail est contrôlé', () => {
  assert.equal(pushAControler('git push -u origin emile/bouton-contact'), true);
  assert.equal(pushAControler('npm test && git push'), true);
  assert.equal(pushAControler('git push --force-with-lease'), true);
});

test('les autres commandes passent', () => {
  assert.equal(pushAControler('git pull --rebase origin main'), false);
  assert.equal(pushAControler('git status'), false);
  assert.equal(pushAControler('npm run coord -- debut "x"'), false);
});

test("l'envoi sur la branche coordination passe", () => {
  assert.equal(pushAControler('git push origin HEAD:coordination'), false);
});
