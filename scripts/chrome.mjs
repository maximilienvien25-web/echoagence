// Chemin du navigateur pour puppeteer-core, sur Mac, Windows et Linux.
// Un autre chemin : variable d'environnement CHROME_PATH.
import { existsSync } from 'node:fs';

const CANDIDATS = {
  darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
  win32: [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ],
  linux: ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'],
};

export function trouverChrome({ env = process.env, platform = process.platform, existe = existsSync } = {}) {
  if (env.CHROME_PATH) return env.CHROME_PATH;
  const trouve = (CANDIDATS[platform] ?? []).find((chemin) => existe(chemin));
  if (!trouve) {
    throw new Error(`Chrome introuvable (${platform}) : indiquez son chemin dans la variable CHROME_PATH.`);
  }
  return trouve;
}

// Options de lancement pour que les pages en 3D passent par la vraie carte graphique. Sur Mac, il faut demander Metal ;
// ailleurs, surtout pas : Chrome, qui ne l'y trouve pas, se rabat sur un rendu logiciel. Sans option, il prend la bonne.
export function optionsGpu({ platform = process.platform } = {}) {
  return platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : [];
}
