// Captures de contrôle de l'accueil, de haut en bas :
//   node scripts/accueil-captures.mjs <url> <dossier> [largeur hauteur] [points par pixel] [tactile]
// Une image par pas de défilement (0,6 fenêtre), du film au pied de page, plus l'état de la scène.
// « tactile » : un téléphone (écran tactile, pas de souris) ; la page y reçoit la photo, pas le film.
import puppeteer from 'puppeteer-core';

const [url, dossier, l = '1440', h = '810', dpr = '1', tactile = ''] = process.argv.slice(2);
const nav = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--enable-gpu', '--use-angle=metal'] });
const p = await nav.newPage();
p.on('pageerror', (e) => console.log('ERREUR', e.message));
await p.setViewport({ width: +l, height: +h, deviceScaleFactor: +dpr, isMobile: !!tactile, hasTouch: !!tactile });
await p.goto(`${url}/?capture`, { waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 3000));
const hauteur = await p.evaluate(() => document.documentElement.scrollHeight);
const pas = Math.round(+h * 0.6);
let n = 0;
for (let y = 0; y < hauteur - +h + pas; y += pas) {
  await p.evaluate((v) => window.scrollTo(0, v), y);
  await new Promise((r) => setTimeout(r, 1500));
  await p.screenshot({ path: `${dossier}/${String(++n).padStart(2, '0')}.png` });
}
console.log(JSON.stringify({ hauteur, fenetres: +(hauteur / +h).toFixed(2), scene: await p.evaluate(() => window.__echo?.scene.etat()) }));
await nav.close();
