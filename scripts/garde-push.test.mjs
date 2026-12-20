// Tests du garde-fou d'envoi : npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { pushAControler } from './garde-push.mjs';
import { depotTemporaire, ecrire, ENTREE_COMPLETE, valider } from './depot-test.mjs';

const SCRIPT = fileURLToPath(new URL('./garde-push.mjs', import.meta.url));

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

test("la branche coordination n'est plus exemptée", () => {
  assert.equal(pushAControler('git push origin HEAD:coordination'), true);
  assert.equal(pushAControler('git push -u origin emile/coordination-v2'), true);
  assert.equal(pushAControler('git commit -m "fix coordination" && git push'), true);
});

test('les contournements par options sont vus', () => {
  assert.equal(pushAControler('git -C x push'), true);
  assert.equal(pushAControler('git -c a=b push'), true);
  assert.equal(pushAControler('git.exe push origin main'), true);
  assert.equal(pushAControler('git --no-pager push'), true);
});

test('pas de faux positifs', () => {
  assert.equal(pushAControler('git pushx'), false);
  assert.equal(pushAControler('echo git'), false);
  assert.equal(pushAControler('git status'), false);
});

const lancer = (depot, commande) =>
  spawnSync('node', [SCRIPT], {
    input: JSON.stringify({ tool_input: { command: commande } }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: depot },
    encoding: 'utf8',
  });

test('le script refuse (code 2) un push de code sans journal, laisse passer le reste', () => {
  const depot = depotTemporaire();
  ecrire(depot, 'src/scene.js', 'a\n');
  valider(depot);
  const refus = lancer(depot, 'git push -u origin travail');
  assert.equal(refus.status, 2);
  assert.match(refus.stderr, /entrée de journal/);
  assert.equal(lancer(depot, 'git status').status, 0);
  ecrire(depot, 'docs/journal/2026-12-20-emile-essai.md', ENTREE_COMPLETE);
  valider(depot);
  assert.equal(lancer(depot, 'git push -u origin travail').status, 0);
});
