// Images de la fin à des valeurs de F (formation du bouton et des traits, 0 → 1).
//   node scripts/fin-formation.mjs <url ?mesure> <dossier> <largeur>x<hauteur> F1 F2 …
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const [url, dossier, taille, ...valeurs] = process.argv.slice(2);
const [L, H] = taille.split('x').map(Number);
const mobile = L < 768;
const nav = await puppeteer.launch({ executablePath: CHROME, headless: true });
const p = await nav.newPage();
p.on('pageerror', (e) => console.log('ERREUR', e.message));
p.on('console', (m) => m.type() === 'error' && console.log('console', m.text()));
await p.setViewport({ width: L, height: H, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
await p.goto(url, { waitUntil: 'networkidle0' });
await p.waitForFunction(() => window.__echo?.pret, { timeout: 20000 });
const lireF = async (y) => {
  await p.evaluate((y) => window.scrollTo(0, y), y);
  await new Promise((r) => setTimeout(r, 300));
  return p.evaluate(() => window.__echo.etat.galerie.F);
};
// F est linéaire entre deux positions : on les retrouve à partir de deux mesures dans la plage.
const fin = await p.evaluate(() => document.querySelector('.fin').offsetTop);
const a = fin - H * 1.2;
const b = fin - H * 0.3;
const [fa, fb] = [await lireF(a), await lireF(b)];
const pente = (b - a) / (fb - fa);
for (const v of valeurs) {
  const y = a + (parseFloat(v) - fa) * pente;
  for (let k = 6; k >= 0; k--) {
    await p.evaluate((y) => window.scrollTo(0, y), y - k * 30);
    await new Promise((r) => setTimeout(r, 50));
  }
  await new Promise((r) => setTimeout(r, 900));
  const F = await p.evaluate(() => window.__echo.etat.galerie.F);
  console.log(v, '→ F =', F.toFixed(3));
  await p.screenshot({ path: `${dossier}/F-${v}.png` });
}
await nav.close();
