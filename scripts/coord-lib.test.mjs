// Tests de la coordination (présence, messages) : npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  changements, chevauchements, contientSecret, lignePresence, lireEntete, nomMessage, nonLus, slug, texteMessage,
} from './coord-lib.mjs';

const max = { qui: 'Maximilien', sujet: 'bouton Contact', fichiers: ['src/style.css'], depuis: '2026-12-19T14:00:00.000Z' };
const emile = { qui: 'Emile', sujet: 'journal', fichiers: [], depuis: '2026-12-19T15:00:00.000Z' };

test('slug : minuscules, sans accents ni espaces', () => {
  assert.equal(slug('Émile Aunay'), 'emile-aunay');
});

test('lignePresence : qui, sujet, fichiers', () => {
  const l = lignePresence(max, '2026-12-19T14:30:00.000Z');
  assert.match(l, /Maximilien travaille sur le projet depuis/);
  assert.match(l, /« bouton Contact »/);
  assert.match(l, /src\/style\.css/);
  assert.doesNotMatch(l, /oublié/);
});

test('lignePresence : signale une présence de plus de 4 h', () => {
  assert.match(lignePresence(max, '2026-12-19T18:30:00.000Z'), /peut-être oublié/);
});

test('changements : qui arrive, qui part', () => {
  assert.deepEqual(changements([], [max]), { arrives: [max], partis: [] });
  assert.deepEqual(changements([max], []), { arrives: [], partis: [max] });
  assert.deepEqual(changements([max], [max]), { arrives: [], partis: [] });
});

test('changements : un nouveau début de la même personne compte comme une arrivée', () => {
  const plusTard = { ...max, depuis: '2026-12-19T16:00:00.000Z' };
  assert.deepEqual(changements([max], [plusTard]).arrives, [plusTard]);
});

test('chevauchements : fichiers communs', () => {
  assert.deepEqual(chevauchements(['src/style.css', 'index.html'], [max]), [{ qui: 'Maximilien', fichier: 'src/style.css' }]);
  assert.deepEqual(chevauchements(['src/scene.js'], [max]), []);
});

test('nomMessage : date sans « : » ni « . », puis le nom', () => {
  assert.equal(nomMessage('2026-12-19T14:05:33.120Z', 'Émile'), '2026-12-19T14-05-33-120Z-emile.md');
});

test('texteMessage puis lireEntete : aller-retour, même en fins de ligne Windows', () => {
  const texte = texteMessage({
    de: 'Emile', quand: '2026-12-19T14:05:33.120Z', sujet: 'DNS : byecho.fr', texte: 'Valeurs reçues ?', reponseA: 'x.md',
  });
  const lu = lireEntete(texte.replace(/\n/g, '\r\n'));
  assert.equal(lu.de, 'Emile');
  assert.equal(lu.date, '2026-12-19T14:05:33.120Z');
  assert.equal(lu.sujet, 'DNS : byecho.fr');
  assert.equal(lu.reponse_a, 'x.md');
  assert.equal(lu.corps, 'Valeurs reçues ?');
});

test("nonLus : seulement ceux de l'autre, plus récents, du plus ancien au plus récent", () => {
  const m = [
    { de: 'Maximilien', date: '2026-12-19T12:00:00.000Z' },
    { de: 'Emile', date: '2026-12-19T13:00:00.000Z' },
    { de: 'Maximilien', date: '2026-12-19T11:00:00.000Z' },
    { de: 'Maximilien', date: '2026-12-19T09:00:00.000Z' },
  ];
  const lus = nonLus(m, 'Emile', '2026-12-19T10:00:00.000Z');
  assert.deepEqual(lus.map((x) => x.date), ['2026-12-19T11:00:00.000Z', '2026-12-19T12:00:00.000Z']);
  assert.equal(nonLus(m, 'Emile', '').length, 3);
});

test('contientSecret repère clés, jetons et mots de passe, pas le texte ordinaire', () => {
  assert.equal(contientSecret('la clé sk-abcdef123456 est ici'), true);
  assert.equal(contientSecret('ghp_abcdefghij1234'), true);
  assert.equal(contientSecret('github_pat_abcdefghij1234'), true);
  assert.equal(contientSecret('AKIA' + 'ABCDEFGHIJKLMNOP'), true);
  assert.equal(contientSecret('-----BEGIN PRIVATE KEY-----'), true);
  assert.equal(contientSecret('PASSWORD=abc'), true);
  assert.equal(contientSecret('mot de passe : abc'), true);
  assert.equal(contientSecret('Je reprends la task-force du hero, voir src/scene.js'), false);
  assert.equal(contientSecret("Le bouton contact est prêt, j'ai fini la page"), false);
});
