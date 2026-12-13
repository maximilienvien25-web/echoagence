// Captures de contrôle du logo en verre : node scripts/logo-captures.mjs <url> <dossier> [largeur hauteur]
// Arrivée (les gouttes gonflent), logo posé à deux instants (il ondule), souris dessus, puis un site ouvert.
import puppeteer from 'puppeteer-core';

const [url, dossier, l = '1440', h = '810'] = process.argv.slice(2);
const nav = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const p = await nav.newPage();
p.on('pageerror', (e) => console.log('ERREUR', e.message));
p.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && console.log('console', m.text().slice(0, 600)));
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const tel = +l < 600;
await p.setViewport({ width: +l, height: +h, deviceScaleFactor: 2, isMobile: tel, hasTouch: tel });
await p.goto(`${url}/?capture`, { waitUntil: 'networkidle0' });
await p.waitForFunction(() => window.__echo, { timeout: 20000 });
const zone = async (nom) => {
  const r = await p.evaluate(() => {
    const b = document.querySelector('.logo').getBoundingClientRect();
    return { x: b.x, y: b.y, width: b.width, height: b.height };
  });
  const m = Math.max(16, r.height * 0.3);
  await p.screenshot({ path: `${dossier}/${nom}.png`, clip: { x: Math.max(0, r.x - m), y: Math.max(0, r.y - m), width: r.width + 2 * m, height: r.height + 2 * m } });
  return r;
};
await attendre(450);
await zone('1-arrivee');
await attendre(4000);
await p.screenshot({ path: `${dossier}/2-page.png` });
const r = await zone('3-logo');
await attendre(1300);
await zone('4-logo-plus-tard');
if (!tel) {
  await p.mouse.move(r.x + r.width * 0.3, r.y + r.height * 0.6, { steps: 10 });
  await attendre(900);
  await zone('5-souris');
  await p.mouse.move(+l / 2, +h * 0.9);
}
await p.evaluate(() => window.__echo.scene.ouvrir(4));
await attendre(1800);
await p.screenshot({ path: `${dossier}/6-ouvert.png` });
console.log('lien :', JSON.stringify(await zone('7-logo-ouvert')));
await p.keyboard.press('Escape');
await attendre(1600);
await p.screenshot({ path: `${dossier}/8-referme.png` });
const ips = await p.evaluate(
  () =>
    new Promise((res) => {
      let n = 0;
      const t0 = performance.now();
      const f = (t) => (++n, t - t0 < 2000 ? requestAnimationFrame(f) : res(Math.round((n * 1000) / (t - t0))));
      requestAnimationFrame(f);
    }),
);
console.log('images par seconde :', ips);
await nav.close();
