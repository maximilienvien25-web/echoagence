// Fluidité du parcours : défilement réel à la molette (Lenis actif), durées d'image mesurées par rAF.
//   node scripts/fluidite-parcours.mjs <url> <largeur>x<hauteur> [ralentissementCPU]
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const [url, taille, cpu = '1'] = process.argv.slice(2);
const [L, H] = taille.split('x').map(Number);
const mobile = L < 768;
const nav = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--enable-gpu-rasterization'] });
const p = await nav.newPage();
await p.setViewport({ width: L, height: H, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
const cdp = await p.createCDPSession();
if (+cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpu });
await p.goto(url, { waitUntil: 'networkidle0' });
await p.waitForFunction(() => window.__echo?.pret, { timeout: 30000 });
await new Promise((r) => setTimeout(r, 1500));
await p.evaluate(() => {
  window.__mesures = [];
  let avant = performance.now();
  const boucle = (t) => {
    window.__mesures.push([t - avant, window.__echo.etat.parcours.progression, scrollY]);
    avant = t;
    requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);
});
const total = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
await p.mouse.move(L / 2, H / 2);
const pas = 60;
for (let y = 0; y < total; y += pas) {
  if (mobile) await p.evaluate((d) => window.scrollBy(0, d), pas);
  else await p.mouse.wheel({ deltaY: pas });
  await new Promise((r) => setTimeout(r, 16));
}
await new Promise((r) => setTimeout(r, 1500));
const m = await p.evaluate(() => window.__mesures);
await nav.close();
const tranches = [['accueil', -1, 0.0001], ['rue', 0.0001, 0.21], ['livre', 0.21, 0.6], ['atelier', 0.6, 0.86], ['télé', 0.86, 1.01]];
for (const [nom, a, b] of tranches) {
  const d = m.filter(([, pr, y]) => (nom === 'accueil' ? pr === 0 && y < 2000 : pr > a && pr <= b)).map(([dt]) => dt).slice(1);
  if (!d.length) continue;
  d.sort((x, y) => x - y);
  const moy = d.reduce((s, x) => s + x, 0) / d.length;
  const p95 = d[Math.floor(d.length * 0.95)];
  const longues = d.filter((x) => x > 50).length;
  console.log(`${nom.padEnd(8)} ${String(d.length).padStart(5)} images  ${(1000 / moy).toFixed(0)} i/s moy  p95 ${p95.toFixed(1)} ms  >50 ms : ${longues}`);
}
