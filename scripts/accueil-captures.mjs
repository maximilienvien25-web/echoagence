// Captures de contrôle de l'accueil, écran par écran :
//   node scripts/accueil-captures.mjs <url> <dossier> [largeur hauteur]
// Quatre images : les cartes, leur sortie par le haut, le cadre « restaurant », l'écran « Êtes-vous prêt ? ».
import puppeteer from 'puppeteer-core';

const [url, dossier, l = '1440', h = '810'] = process.argv.slice(2);
const nav = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--enable-gpu', '--use-angle=metal'] });
const p = await nav.newPage();
p.on('pageerror', (e) => console.log('ERREUR', e.message));
await p.setViewport({ width: +l, height: +h, deviceScaleFactor: 1 });
await p.goto(`${url}/?capture`, { waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 2500));
for (const [nom, part] of [['1-cartes', 1], ['2-passage', 1.5], ['3-restaurant', 2], ['4-experience', 3]]) {
  await p.evaluate((k) => window.scrollTo(0, k * innerHeight), part);
  await new Promise((r) => setTimeout(r, 2200));
  await p.screenshot({ path: `${dossier}/${nom}.png` });
}
console.log(JSON.stringify(await p.evaluate(() => window.__echo?.scene.etat())));
await nav.close();
