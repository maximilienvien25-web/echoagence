// Captures de contrôle de l'expérience :
//   node scripts/experience-captures.mjs <url> <dossier> [largeur hauteur] [plans…]
// Un plan s'écrit chapitre:t (t de 0 à 1 dans le chapitre), suivi au besoin de :x,y (souris, de -1 à 1) et de
// :attente en millisecondes. Exemple : particules:0.7:-0.5,0.1:1500. Sans plan : un tour de tous les chapitres.
import puppeteer from 'puppeteer-core';

const [url, dossier, l = '1440', h = '810', ...plans] = process.argv.slice(2);
const L = +l;
const H = +h;
const nav = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--enable-gpu', '--use-angle=metal'] });
const p = await nav.newPage();
p.on('pageerror', (e) => console.log('ERREUR', e.message));
p.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && console.log('console', m.text().slice(0, 700)));
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const tel = L < 600;
await p.setViewport({ width: L, height: H, deviceScaleFactor: 1, isMobile: tel, hasTouch: tel });
await p.goto(`${url}/experience/?capture`, { waitUntil: 'networkidle0' });
await p.waitForFunction(() => window.__xp, { timeout: 20000 });
await attendre(1200);
const chapitres = await p.evaluate(() => window.__xp.chapitres());
const liste = plans.length ? plans : chapitres.flatMap((c) => [0.1, 0.5, 0.9].map((t) => `${c.id}:${t}`));
let n = 0;
for (const plan of liste) {
  const [id, t = '0.5', souris, attente = '1400'] = plan.split(':');
  await p.evaluate((i, x) => window.__xp.aller(i, x), id, +t);
  if (souris) {
    const [x, y] = souris.split(',').map(Number);
    // un petit geste, pour que la page voie la souris bouger
    for (let k = 0; k < 6; k++) {
      await p.mouse.move(((x + (k - 5) * 0.03) * 0.5 + 0.5) * L, (0.5 - (y + (k - 5) * 0.02) * 0.5) * H);
      await attendre(40);
    }
  }
  await attendre(+attente);
  n++;
  await p.screenshot({ path: `${dossier}/${String(n).padStart(2, '0')}-${id}-${t}.png` });
}
console.log(JSON.stringify(await p.evaluate(() => window.__xp.etat())));
console.log('images par seconde :', await p.evaluate(() => new Promise((ok) => { let k = 0; const t0 = performance.now(); const f = () => (++k < 60 ? requestAnimationFrame(f) : ok(Math.round(60000 / (performance.now() - t0)))); requestAnimationFrame(f); })));
await Promise.race([nav.close(), attendre(3000)]);
process.exit(0);
