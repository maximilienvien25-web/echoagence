// Captures du site au format téléphone, du haut en bas (positions en part de la hauteur de page).
//   node scripts/parcours-mobile.mjs <url ?capture> <dossier> <largeur>x<hauteur> f1 f2 …
import puppeteer from 'puppeteer-core';

const [url, dossier, taille, ...positions] = process.argv.slice(2);
const [L, H] = taille.split('x').map(Number);
const nav = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const p = await nav.newPage();
p.on('pageerror', (e) => console.log('ERREUR', e.message));
await p.setViewport({ width: L, height: H, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
await p.goto(url, { waitUntil: 'networkidle0' });
await p.waitForFunction(() => window.__echo?.pret, { timeout: 20000 });
for (const f of positions) {
  const y = await p.evaluate((f) => f * (document.documentElement.scrollHeight - innerHeight), parseFloat(f));
  for (let k = 8; k >= 0; k--) {
    await p.evaluate((y) => window.scrollTo(0, y), y - k * 25);
    await p.evaluate(() => window.__echo.toile?.avancer(1 / 60));
  }
  await new Promise((r) => setTimeout(r, 300));
  await p.evaluate(() => {
    for (let i = 0; i < 90; i++) window.__echo.toile?.avancer(1 / 60);
  });
  await p.screenshot({ path: `${dossier}/t-${String(f).padEnd(4, '0')}.png` });
}
await nav.close();
