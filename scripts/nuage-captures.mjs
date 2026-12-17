// Captures de contrôle du nuage de points : node scripts/nuage-captures.mjs <url> <dossier> [largeur hauteur]
// Premier écran (le nuage seul), la boule sous la souris à trois endroits du trait, un clic (onde de choc à deux
// instants), le défilement à mi-chemin, le second écran (les cartes), un site ouvert.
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
const defiler = (part) => p.evaluate((q) => window.scrollTo(0, q * (document.documentElement.scrollHeight - window.innerHeight)), part);

await attendre(500);
await p.screenshot({ path: `${dossier}/1-arrivee.png` });
await attendre(4200);
await p.screenshot({ path: `${dossier}/2-page.png` });
console.log('nuage :', JSON.stringify((await etat()).nuage));

const x = L * 0.4;
const y = H * 0.515;
if (tel) {
  await p.touchscreen.tap(x, y);
} else {
  // la boule : au milieu du trait, sur son bord du haut, sur son bord du bas
  await p.mouse.move(x - 200, y - 60);
  await p.mouse.move(x, y, { steps: 14 });
  await attendre(700);
  await p.screenshot({ path: `${dossier}/3-boule.png` });
  await p.mouse.move(L * 0.66, H * 0.39, { steps: 10 });
  await attendre(700);
  await p.screenshot({ path: `${dossier}/3-boule-haut.png` });
  await p.mouse.move(L * 0.2, H * 0.63, { steps: 10 });
  await attendre(700);
  await p.screenshot({ path: `${dossier}/3-boule-bas.png` });
  await p.mouse.move(x, y, { steps: 10 });
  await attendre(500);
  await p.mouse.down();
  await p.mouse.up();
}
await attendre(330);
await p.screenshot({ path: `${dossier}/4-onde.png` });
await attendre(450);
await p.screenshot({ path: `${dossier}/5-onde-plus-tard.png` });
console.log('ondes en cours :', (await etat()).nuage.ondes, '· site ouvert :', (await etat()).ouverte);
await attendre(3200);

if (!tel) await p.mouse.move(L * 0.5, H * 0.95);
await defiler(0.5);
await attendre(900);
await p.screenshot({ path: `${dossier}/6-mi-chemin.png` });
await defiler(1);
await attendre(2600);
await p.screenshot({ path: `${dossier}/7-cartes.png` });
console.log('défilement :', (await etat()).defile.toFixed(3));

await p.evaluate(() => window.__echo.scene.ouvrir(4));
await attendre(1900);
await p.screenshot({ path: `${dossier}/8-ouvert.png` });
await p.keyboard.press('Escape');
await attendre(1700);
await p.screenshot({ path: `${dossier}/9-referme.png` });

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
await defiler(0);
await attendre(1200);
await p.screenshot({ path: `${dossier}/10-retour-en-haut.png` });
await nav.close();
