// Images du couloir à des positions S (0 → 1) de la galerie épinglée (contrôle visuel).
//   node scripts/galerie-plans.mjs <url> <dossier> <largeur>x<hauteur> S1 S2 … (ou « fin », « entree0.5 »)
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const [url, dossier, taille, ...positions] = process.argv.slice(2);
const [L, H] = taille.split('x').map(Number);
const mobile = L < 768;
const nav = await puppeteer.launch({ executablePath: CHROME, headless: true });
const p = await nav.newPage();
p.on('pageerror', (e) => console.log('ERREUR', e.message));
p.on('console', (m) => m.type() === 'error' && console.log('console', m.text()));
await p.setViewport({ width: L, height: H, deviceScaleFactor: mobile ? 3 : 1, isMobile: mobile, hasTouch: mobile });
await p.goto(url, { waitUntil: 'networkidle0' });
await p.waitForFunction(() => window.__echo?.pret, { timeout: 20000 });
for (const s of positions) {
  const y = await p.evaluate((s) => {
    const g = document.getElementById('realisations');
    if (s === 'fin') return document.querySelector('.fin').offsetTop - innerHeight * 0.15;
    if (s.startsWith('entree')) return g.offsetTop - innerHeight * (1 - parseFloat(s.slice(6)));
    return g.offsetTop + parseFloat(s) * (g.offsetHeight - innerHeight);
  }, s);
  await p.evaluate((y) => window.scrollTo(0, y), y);
  await new Promise((r) => setTimeout(r, 500));
  await p.evaluate(() => {
    for (let i = 0; i < 150; i++) window.__echo.toile?.avancer(1 / 60);
  });
  await p.screenshot({ path: `${dossier}/t-${s}.png` });
}
await nav.close();
