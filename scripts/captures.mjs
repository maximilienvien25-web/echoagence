// Captures de contrôle, étape par étape (brief §10), dans un Chrome sans interface.
//   node scripts/captures.mjs <étape> [url]      ex. : node scripts/captures.mjs 1 http://localhost:5180
// Sortie : captures/etape-<n>/ (hors git). Planches comparées aux images de référence.
import fs from 'node:fs/promises';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const REFERENCES = '/Users/maximilien/Desktop/motion-rs-montre/prompts/echo-v3/references';

const ECRANS = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1 },
  mobile: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

const etape = process.argv[2] ?? '1';
const base = process.argv[3] ?? 'http://localhost:5180';
const sortie = path.resolve('captures', `etape-${etape}`);

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function defiler(page, y) {
  await page.evaluate(async (y) => {
    const cible = typeof y === 'number' ? y : document.documentElement.scrollHeight;
    const lenis = window.__echo?.defilement?.lenis;
    if (lenis) lenis.scrollTo(cible, { immediate: true, force: true });
    else window.scrollTo(0, cible);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, y);
  await pause(450); // transitions CSS de l'en-tête (0,3 s)
}

async function ouvrir(navigateur, ecran, requete = '') {
  const page = await navigateur.newPage();
  await page.setViewport(ECRANS[ecran]);
  const erreurs = [];
  page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  page.on('pageerror', (e) => erreurs.push(String(e)));
  await page.goto(`${base}/?capture${requete}`, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
  return { page, erreurs };
}

const vh = (page) => page.evaluate(() => window.innerHeight);

// Plans de chaque étape : [nom, (page) => préparation]
const PLANS = {
  1: [
    ['01-accueil', async (page) => defiler(page, 0)],
    ['02-assombrissement-40', async (page) => defiler(page, (await vh(page)) * (0.2 + 0.6 * 0.4))],
    ['03-assombrissement-60', async (page) => defiler(page, (await vh(page)) * (0.2 + 0.6 * 0.6))],
    ['04-galerie', async (page) => defiler(page, (await vh(page)) * 2)],
    ['05-fin', async (page) => defiler(page, null)],
    [
      '06-reserver',
      async (page) => {
        await defiler(page, 0);
        await page.click('.entete [data-reserver]');
        await pause(400);
      },
    ],
  ],
};

async function planche(nom, gauche, droite, titreGauche, titreDroite) {
  const enData = async (f) => `data:image/png;base64,${(await fs.readFile(f)).toString('base64')}`;
  const html = `<!doctype html><meta charset="utf-8"><style>
    body{margin:0;background:#1b1b22;font:600 18px/1.3 -apple-system,system-ui,sans-serif;color:#eee;display:flex;gap:24px;padding:24px}
    figure{margin:0;width:960px} img{width:960px;display:block;border-radius:6px} figcaption{margin:0 0 10px}
  </style>
  <figure><figcaption>${titreGauche}</figcaption><img src="${await enData(gauche)}"></figure>
  <figure><figcaption>${titreDroite}</figcaption><img src="${await enData(droite)}"></figure>`;
  const navigateur = await puppeteer.launch({ executablePath: CHROME, headless: true });
  const page = await navigateur.newPage();
  await page.setViewport({ width: 2 * 960 + 72, height: 700 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.screenshot({ path: path.join(sortie, nom), fullPage: true });
  await navigateur.close();
}

await fs.mkdir(sortie, { recursive: true });
const navigateur = await puppeteer.launch({ executablePath: CHROME, headless: true });
const bilan = [];

for (const ecran of Object.keys(ECRANS)) {
  const { page, erreurs } = await ouvrir(navigateur, ecran);
  for (const [nom, preparer] of PLANS[etape] ?? []) {
    await preparer(page);
    const fichier = path.join(sortie, `${nom}-${ecran}.png`);
    await page.screenshot({ path: fichier });
    bilan.push(path.relative(process.cwd(), fichier));
    await page.keyboard.press('Escape');
  }
  if (erreurs.length) bilan.push(`ERREURS console (${ecran}) : ${erreurs.join(' | ')}`);
  await page.close();
}

// Panneau ?debug (desktop) avec les repères.
if (etape === '1') {
  const { page } = await ouvrir(navigateur, 'desktop', '&debug');
  await page.waitForSelector('.panneau-debug');
  await page.evaluate(() => {
    const titres = [...document.querySelectorAll('.panneau-debug .lil-title')];
    for (const t of titres) if (/Chute et retour/.test(t.textContent)) t.click();
    const reperes = [...document.querySelectorAll('.panneau-debug .lil-controller')].find((c) =>
      c.textContent.includes('repères'),
    );
    reperes?.querySelector('input')?.click();
  });
  await defiler(page, (await vh(page)) * 0.3);
  const fichier = path.join(sortie, '07-debug-desktop.png');
  await page.screenshot({ path: fichier });
  bilan.push(path.relative(process.cwd(), fichier));
  await page.close();
}

await navigateur.close();

if (etape === '1') {
  await planche(
    'comparaison-accueil.png',
    path.join(REFERENCES, '01-accueil.png'),
    path.join(sortie, '01-accueil-desktop.png'),
    'Référence 01-accueil.png',
    'Étape 1 — 1440 × 900 (formes à l’étape 2)',
  );
  bilan.push(path.relative(process.cwd(), path.join(sortie, 'comparaison-accueil.png')));
}

console.log(bilan.join('\n'));
