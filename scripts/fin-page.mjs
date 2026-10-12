// node scripts/fin-page.mjs url dossier LxH t1 t2 ... : t de 0 (fin de la galerie − 1,4 écran) à 1 (bas de page)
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
  const g = await p.evaluate((s) => {
    const f = document.querySelector('.fin');
    const a = f.offsetTop - innerHeight * 1.4;
    const b = document.documentElement.scrollHeight - innerHeight;
    return a + parseFloat(s) * (b - a);
  }, s);
  // défilement progressif depuis un peu avant
  for (let k = 8; k >= 0; k--) {
    await p.evaluate((y) => window.scrollTo(0, y), g - k * 40);
    await new Promise((r) => setTimeout(r, 60));
  }
  await new Promise((r) => setTimeout(r, 1200));
  await p.screenshot({ path: `${dossier}/t-${s}.png` });
}
await nav.close();
