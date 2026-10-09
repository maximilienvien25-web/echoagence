// Images fixes du parcours à des instants donnés de la timeline (contrôle visuel).
// node scripts/parcours-plans.mjs <url> <dossier> <largeur>x<hauteur> t1 t2 ...   (t : temps de la timeline, ou « fin »)
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const [url, dossier, taille, ...temps] = process.argv.slice(2);
const [L, H] = taille.split('x').map(Number);
const mobile = L < 768;
const nav = await puppeteer.launch({ executablePath: CHROME, headless: true });
const p = await nav.newPage();
p.on('pageerror', (e) => console.log('ERREUR', e.message));
p.on('console', (m) => m.type() === 'error' && console.log('console', m.text()));
await p.setViewport({ width: L, height: H, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
await p.goto(url, { waitUntil: 'networkidle0' });
await p.waitForFunction(() => window.__echo?.pret, { timeout: 20000 });
await new Promise((r) => setTimeout(r, 600));
for (const t of temps) {
  const y = await p.evaluate((t) => {
    const { parcours } = window.__echo;
    const st = parcours.st;
    if (t === 'fin') return document.querySelector('.fin').offsetTop - innerHeight * 0.15;
    if (t.startsWith('entree')) {
      const f = parseFloat(t.slice(6));
      return st.start - innerHeight * (1 - f);
    }
    return st.start + (parseFloat(t) / parcours.temps.fin) * (st.end - st.start);
  }, t);
  await p.evaluate((y) => window.scrollTo(0, y), y);
  await new Promise((r) => setTimeout(r, 1300));
  await p.evaluate(() => {
    for (let i = 0; i < 120; i++) window.__echo.toile?.avancer(1 / 60);
  });
  await p.screenshot({ path: `${dossier}/t-${String(t).padStart(4, '0')}.png` });
  console.log('ok', t, Math.round(y));
}
await nav.close();
