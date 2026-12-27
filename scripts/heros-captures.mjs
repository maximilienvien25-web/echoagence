// Captures de contrôle de l'accueil : node scripts/heros-captures.mjs <url> <dossier> [largeur hauteur]
// Premier écran (le film et le mot « echo ») à l'arrivée puis posé, le défilement à mi-chemin, le second écran
// (les cartes), un site ouvert, refermé, puis le retour en haut.
import puppeteer from 'puppeteer-core';
import { trouverChrome } from './chrome.mjs';

const [url, dossier, l = '1440', h = '810'] = process.argv.slice(2);
const L = +l;
const H = +h;
const nav = await puppeteer.launch({
  executablePath: trouverChrome(),
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required'],
});
const p = await nav.newPage();
p.on('pageerror', (e) => console.log('ERREUR', e.message));
p.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && console.log('console', m.text().slice(0, 600)));
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const tel = L < 600;
await p.setViewport({ width: L, height: H, deviceScaleFactor: 2, isMobile: tel, hasTouch: tel });
await p.goto(`${url}/?capture`, { waitUntil: 'networkidle0' });
await p.waitForFunction(() => window.__echo, { timeout: 20000 });
const etat = () => p.evaluate(() => window.__echo.scene.etat());
const film = () =>
  p.evaluate(() => {
    const f = document.querySelector('.heros__film');
    return { enLecture: !f.paused, temps: +f.currentTime.toFixed(2), duree: +f.duration.toFixed(2), taille: `${f.videoWidth}×${f.videoHeight}` };
  });
// en écrans : 1 = les cartes (la page en compte quatre, puis le pied de page)
const defiler = (part) => p.evaluate((q) => window.scrollTo(0, q * window.innerHeight), part);

await attendre(500);
await p.screenshot({ path: `${dossier}/1-arrivee.png` });
await attendre(3200);
await p.screenshot({ path: `${dossier}/2-accueil.png` });
console.log('film en haut de page :', JSON.stringify(await film()));
console.log('police du titre :', await p.evaluate(() => document.fonts.check('500 100px Sora')));

await defiler(0.5);
await attendre(900);
await p.screenshot({ path: `${dossier}/3-mi-chemin.png` });
await defiler(1);
await attendre(2600);
await p.screenshot({ path: `${dossier}/4-cartes.png` });
console.log('défilement :', (await etat()).defile.toFixed(3), '· film, à hauteur des cartes :', JSON.stringify(await film()));

await p.evaluate(() => window.__echo.scene.ouvrir(4));
await attendre(1900);
await p.screenshot({ path: `${dossier}/5-ouvert.png` });
await p.keyboard.press('Escape');
await attendre(1700);
await p.screenshot({ path: `${dossier}/6-referme.png` });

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
await p.screenshot({ path: `${dossier}/7-retour-en-haut.png` });
await Promise.race([nav.close(), attendre(3000)]);
process.exit(0);
