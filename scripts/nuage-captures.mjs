// Captures de contrôle du nuage de points : node scripts/nuage-captures.mjs <url> <dossier> [largeur hauteur]
// Arrivée, page posée, souris sur le trait (les points s'écartent), clic (onde de choc à deux instants), site ouvert.
import puppeteer from 'puppeteer-core';

const [url, dossier, l = '1440', h = '810'] = process.argv.slice(2);
const L = +l;
const H = +h;
const nav = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const p = await nav.newPage();
p.on('pageerror', (e) => console.log('ERREUR', e.message));
p.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && console.log('console', m.text().slice(0, 600)));
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const tel = L < 600;
await p.setViewport({ width: L, height: H, deviceScaleFactor: 2, isMobile: tel, hasTouch: tel });
await p.goto(`${url}/?capture`, { waitUntil: 'networkidle0' });
await p.waitForFunction(() => window.__echo, { timeout: 20000 });
const etat = () => p.evaluate(() => window.__echo.scene.etat());
const haut = { x: 0, y: 0, width: L, height: Math.round(H * 0.5) };

await attendre(500);
await p.screenshot({ path: `${dossier}/1-arrivee.png` });
await attendre(4200);
await p.screenshot({ path: `${dossier}/2-page.png` });
console.log('nuage :', JSON.stringify((await etat()).nuage));

const x = L * 0.38;
const y = H * 0.27;
if (tel) {
  await p.touchscreen.tap(x, y);
} else {
  await p.mouse.move(x - 200, y - 60);
  await p.mouse.move(x, y, { steps: 14 });
  await attendre(700);
  await p.screenshot({ path: `${dossier}/3-aimant.png`, clip: haut });
  await p.mouse.down();
  await p.mouse.up();
}
await attendre(330);
await p.screenshot({ path: `${dossier}/4-onde.png`, clip: haut });
await attendre(450);
await p.screenshot({ path: `${dossier}/5-onde-plus-tard.png`, clip: haut });
console.log('ondes en cours :', (await etat()).nuage.ondes, '· site ouvert :', (await etat()).ouverte);
await attendre(3200);

await p.evaluate(() => window.__echo.scene.ouvrir(4));
await attendre(1900);
await p.screenshot({ path: `${dossier}/6-ouvert.png` });
await p.keyboard.press('Escape');
await attendre(1700);
await p.screenshot({ path: `${dossier}/7-referme.png` });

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
