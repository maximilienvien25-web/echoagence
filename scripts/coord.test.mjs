// Tests de coord.mjs dans des dépôts temporaires, avec un origin nu local (aucun réseau, jamais le vrai dépôt).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ecrire, git } from './depot-test.mjs';

const SCRIPTS = fileURLToPath(new URL('.', import.meta.url));

// Un origin nu qui a déjà une branche `coordination`.
function origine() {
  const base = mkdtempSync(join(tmpdir(), 'echo-coord-'));
  const nu = join(base, 'origin.git');
  git(base, 'init', '-q', '--bare', '-b', 'main', nu);
  const depart = join(base, 'depart');
  git(base, 'clone', '-q', nu, depart);
  git(depart, 'config', 'user.name', 'Test');
  git(depart, 'config', 'user.email', 'test@example.invalid');
  git(depart, 'checkout', '-q', '--orphan', 'coordination');
  ecrire(depart, 'LISEZMOI.md', 'coordination\n');
  git(depart, 'add', '-A');
  git(depart, 'commit', '-q', '-m', 'départ');
  git(depart, 'push', '-q', 'origin', 'coordination');
  return { base, nu };
}

// Un clone avec une copie des scripts de coordination (RACINE est le dossier au-dessus de scripts/).
function clone({ base, nu }, nom) {
  const dossier = join(base, nom);
  git(base, 'clone', '-q', nu, dossier);
  git(dossier, 'config', 'user.name', nom);
  git(dossier, 'config', 'user.email', 'test@example.invalid');
  mkdirSync(join(dossier, 'scripts'));
  for (const f of ['coord.mjs', 'coord-lib.mjs']) copyFileSync(join(SCRIPTS, f), join(dossier, 'scripts', f));
  return dossier;
}

const coord = (dossier, args, { input = '', nom } = {}) =>
  spawnSync('node', [join(dossier, 'scripts', 'coord.mjs'), ...args], {
    cwd: dossier,
    input,
    encoding: 'utf8',
    env: { ...process.env, COORD_NOM: nom ?? 'Alice' },
  });

const presencesSurOrigin = (nu) => git(nu, 'ls-tree', '--name-only', 'coordination', 'presence/').split('\n').filter(Boolean);

test('un deuxième worktree est créé en HEAD détaché et envoie quand même', () => {
  const o = origine();
  const a = clone(o, 'alice');
  const b = clone(o, 'bob');
  assert.equal(coord(a, ['debut', 'page contact', 'src/scene.js'], { nom: 'Alice' }).status, 0);
  const r = coord(b, ['debut', 'autre chose'], { nom: 'Bob' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Alice travaille sur le projet/);
  assert.equal(git(join(b, '.coord'), 'rev-parse', '--abbrev-ref', 'HEAD').trim(), 'HEAD');
  assert.deepEqual(presencesSurOrigin(o.nu), ['presence/alice.json', 'presence/bob.json']);
  assert.equal(coord(b, ['fin'], { nom: 'Bob' }).status, 0);
  assert.deepEqual(presencesSurOrigin(o.nu), ['presence/alice.json']);
});

test('un .coord existant sur la branche locale coordination marche toujours', () => {
  const o = origine();
  const a = clone(o, 'alice');
  git(a, 'branch', 'coordination', 'origin/coordination');
  git(a, 'worktree', 'add', '-q', join(a, '.coord'), 'coordination');
  const r = coord(a, ['debut', 'ancien montage']);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(presencesSurOrigin(o.nu), ['presence/alice.json']);
});

test('fin --silencieux : /clear ne retire pas la présence, les autres cas oui', () => {
  const o = origine();
  const a = clone(o, 'alice');
  coord(a, ['debut', 'x']);
  assert.equal(coord(a, ['fin', '--silencieux'], { input: JSON.stringify({ reason: 'clear' }) }).status, 0);
  assert.deepEqual(presencesSurOrigin(o.nu), ['presence/alice.json']);
  coord(a, ['fin', '--silencieux'], { input: 'pas du json' });
  assert.deepEqual(presencesSurOrigin(o.nu), []);
  coord(a, ['debut', 'y']);
  coord(a, ['fin', '--silencieux'], { input: JSON.stringify({ reason: 'logout' }) });
  assert.deepEqual(presencesSurOrigin(o.nu), []);
});

test('fichiers JSON abîmés : présence illisible ignorée, .coord-vu.json par défaut', () => {
  const o = origine();
  const a = clone(o, 'alice');
  const b = clone(o, 'bob');
  coord(b, ['debut', 'travail de bob'], { nom: 'Bob' });
  // une présence abîmée poussée par quelqu'un d'autre
  const c = clone(o, 'carl');
  coord(c, ['etat'], { nom: 'Carl' });
  ecrire(join(c, '.coord'), 'presence/abime.json', '{ pas du json');
  git(join(c, '.coord'), 'add', '-A');
  git(join(c, '.coord'), 'commit', '-q', '-m', 'abîmé');
  git(join(c, '.coord'), 'push', '-q', 'origin', 'HEAD:coordination');
  writeFileSync(join(a, '.coord-vu.json'), '{ abîmé');
  const r = coord(a, ['etat', '--hook'], { nom: 'Alice' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Bob vient de commencer/);
  assert.doesNotMatch(r.stdout, /injoignable/);
  assert.ok(JSON.parse(readFileSync(join(a, '.coord-vu.json'), 'utf8')).presences.length === 1);
  assert.ok(!existsSync(join(a, '.coord-vu.json.tmp')));
});

test('un commit resté local est envoyé à la prochaine commande', () => {
  const o = origine();
  const a = clone(o, 'alice');
  coord(a, ['etat']);
  const w = join(a, '.coord');
  ecrire(w, 'messages/reste.md', '---\nde: Alice\ndate: 2026-12-20T10:00:00.000Z\nsujet: oublié\n---\n\ntexte\n');
  git(w, 'add', '-A');
  git(w, 'commit', '-q', '-m', 'resté local');
  assert.ok(git(o.nu, 'ls-tree', '--name-only', 'coordination', 'messages/').trim() === '');
  assert.equal(coord(a, ['etat']).status, 0);
  assert.equal(git(o.nu, 'ls-tree', '--name-only', 'coordination', 'messages/').trim(), 'messages/reste.md');
});

test('message : un secret est refusé sans rien envoyer', () => {
  const o = origine();
  const a = clone(o, 'alice');
  const r = coord(a, ['message', 'clé', 'voici sk-abcdef1234567890']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /secret/);
  assert.doesNotMatch(r.stderr, /sk-abcdef/);
  assert.equal(readdirSync(a).includes('.coord'), false);
  const ok = coord(a, ['message', 'salut', 'la page contact est prête']);
  assert.equal(ok.status, 0, ok.stderr);
});

test('fin --silencieux ne reste pas bloqué sur une entrée jamais fermée', async () => {
  const o = origine();
  const a = clone(o, 'alice');
  const debut = Date.now();
  const enfant = spawn('node', [join(a, 'scripts', 'coord.mjs'), 'fin', '--silencieux'], {
    cwd: a,
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, COORD_NOM: 'Alice' },
  });
  const code = await new Promise((fini) => enfant.on('exit', fini));
  assert.equal(code, 0);
  assert.ok(Date.now() - debut < 20000);
});
