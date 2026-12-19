// Tests de trouverChrome : npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trouverChrome } from './chrome.mjs';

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
