// Captures de contrôle de la page restaurant :
//   node scripts/restaurant-captures.mjs <url> <dossier> [largeur hauteur] [--reduit] [--sans-js]
// Une image par section (accroche, vitrine, problemes, benefices, fin) et une de la page entière.
// Sort en erreur si la page déborde sur le côté ou si une erreur de page apparaît.
import puppeteer from 'puppeteer-core';
import { trouverChrome } from './chrome.mjs';

const args = process.argv.slice(2);
const options = new Set(args.filter((a) => a.startsWith('--')));
const [url, dossier, l = '1440', h = '810'] = args.filter((a) => !a.startsWith('--'));
const L = +l;
const H = +h;
const tel = L < 700;
const suffixe = `${L}x${H}${options.has('--reduit') ? '-reduit' : ''}${options.has('--sans-js') ? '-sans-js' : ''}`;
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

const nav = await puppeteer.launch({ executablePath: trouverChrome(), headless: true });
const p = await nav.newPage();
const erreurs = [];
p.on('pageerror', (e) => erreurs.push(e.message));
p.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
await p.setViewport({ width: L, height: H, deviceScaleFactor: tel ? 2 : 1, isMobile: tel, hasTouch: tel });
if (options.has('--reduit')) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
if (options.has('--sans-js')) await p.setJavaScriptEnabled(false);
await p.goto(`${url}/restaurant/`, { waitUntil: 'networkidle0' });
await attendre(1800);

for (const section of ['accroche', 'vitrine', 'problemes', 'benefices', 'fin']) {
  await p.evaluate((s) => document.querySelector(`.${s}`).scrollIntoView({ block: 'start' }), section);
  await attendre(1600);
  await p.screenshot({ path: `${dossier}/${section}-${suffixe}.png` });
}
// chaque carte, une fois à l'écran (au doigt, sa maquette joue ; on la prend en fin d'histoire)
const cartes = await p.$$('.carte');
for (const [k, carte] of cartes.entries()) {
  await carte.evaluate((c) => c.scrollIntoView({ block: 'center' }));
  if (!tel) await carte.hover();
  await attendre(4800);
  await carte.screenshot({ path: `${dossier}/carte-${k + 1}-${suffixe}.png` });
}
// la page entière : tout ce qui apparaît en défilant est déjà apparu
await p.evaluate(() => document.querySelectorAll('.apparait').forEach((e) => e.classList.add('vu')));
await p.evaluate(() => window.scrollTo(0, 0));
await attendre(600);
await p.screenshot({ path: `${dossier}/page-${suffixe}.png`, fullPage: true });

// html { overflow-x: hidden } cache un débordement sans l'empêcher : on cherche les éléments qui dépassent l'écran
// (hors maquettes, dessins qui coupent volontairement ce qui sort de leur cadre, et rangée à faire glisser)
const coupes = await p.evaluate(() => {
  const bord = document.documentElement.clientWidth;
  return [...document.querySelectorAll('body *')]
    .filter((e) => !e.closest('.maquette, svg, .vitrine__rangee') && e.getClientRects().length && e.getBoundingClientRect().right > bord + 0.5)
    .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} (${Math.round(e.getBoundingClientRect().right)} px pour ${bord})`);
});
await nav.close();
if (coupes.length) erreurs.push(`dépasse l'écran :\n  ${coupes.slice(0, 12).join('\n  ')}`);
if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log(`captures ${suffixe} : ok`);
