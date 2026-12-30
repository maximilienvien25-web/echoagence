// Tests de trouverChrome : npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { optionsGpu, trouverChrome } from './chrome.mjs';

const MAC = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const WIN_CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const WIN_EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

test('CHROME_PATH passe avant tout', () => {
  const chemin = trouverChrome({ env: { CHROME_PATH: '/ailleurs/chrome' }, platform: 'darwin', existe: () => true });
  assert.equal(chemin, '/ailleurs/chrome');
});

test('Mac : le Chrome des Applications', () => {
  assert.equal(trouverChrome({ env: {}, platform: 'darwin', existe: (c) => c === MAC }), MAC);
});

test('Windows : Chrome si installé', () => {
  const existe = (c) => c === WIN_CHROME || c === WIN_EDGE;
  assert.equal(trouverChrome({ env: {}, platform: 'win32', existe }), WIN_CHROME);
});

test('Windows sans Chrome : Edge', () => {
  assert.equal(trouverChrome({ env: {}, platform: 'win32', existe: (c) => c === WIN_EDGE }), WIN_EDGE);
});

test('rien trouvé : erreur qui dit quoi faire', () => {
  assert.throws(() => trouverChrome({ env: {}, platform: 'linux', existe: () => false }), /CHROME_PATH/);
});

test('carte graphique : Metal sur Mac seulement', () => {
  assert.deepEqual(optionsGpu({ platform: 'darwin' }), ['--enable-gpu', '--use-angle=metal']);
  assert.deepEqual(optionsGpu({ platform: 'win32' }), []);
  assert.deepEqual(optionsGpu({ platform: 'linux' }), []);
});

test('aucun script n’écrit lui-même le chemin de Chrome ni une option propre au Mac', () => {
  const dossier = new URL('.', import.meta.url);
  const fautifs = readdirSync(dossier)
    .filter((nom) => nom.endsWith('.mjs') && !nom.startsWith('chrome.'))
    .filter((nom) => /\/Applications\/|--use-angle/.test(readFileSync(new URL(nom, dossier), 'utf8')));
  assert.deepEqual(fautifs, []);
});
