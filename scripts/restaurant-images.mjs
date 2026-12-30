// Images de la page restaurant tirées des sites de démonstration (réseau nécessaire : Beit Mezzé est en ligne) :
//   npm run dev   (dans un autre terminal), puis
//   node scripts/restaurant-images.mjs <url>
// Écrit dans public/restaurant/ : vitrine/<site>.webp (le premier écran de chaque site sur un téléphone),
// avant.webp, avant-mobile.webp et apres.webp (l'avant / après de Gros Bun, l'avant venant de restaurant-avant.html) et
// partage.jpg (l'image montrée quand on partage le lien de la page).
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import { optionsGpu, trouverChrome } from './chrome.mjs';

const [url = 'http://localhost:5173'] = process.argv.slice(2);
const racine = 'public/restaurant';
const dossier = `${racine}/vitrine`;
const TELEPHONE = { width: 390, height: 844, deviceScaleFactor: 560 / 390, isMobile: true, hasTouch: true };
const ORDINATEUR = { width: 1600, height: 800, deviceScaleFactor: 1400 / 1600 };
const PRISES = [
  { adresse: `${url}/demos/gros-bun/`, ecran: TELEPHONE, fichier: `${dossier}/gros-bun.webp` },
  { adresse: `${url}/demos/osteria-lucia/`, ecran: TELEPHONE, fichier: `${dossier}/osteria-lucia.webp` },
  // Beit Mezzé : on défile jusqu'à son en-tête, sous son bandeau « maquette » (la page restaurant a sa propre mention)
  { adresse: 'https://beit-mezze-maquette.netlify.app/', ecran: TELEPHONE, fichier: `${dossier}/beit-mezze.webp`, depuis: 'header' },
  { adresse: `${url}/demos/gros-bun/`, ecran: ORDINATEUR, fichier: `${racine}/apres.webp` },
  { adresse: `${url}/scripts/restaurant-avant.html`, ecran: { width: 1400, height: 700 }, fichier: `${racine}/avant.webp` },
  { adresse: `${url}/scripts/restaurant-avant.html`, ecran: { ...TELEPHONE, height: 520 }, fichier: `${racine}/avant-mobile.webp` },
];
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(dossier, { recursive: true });

const nav = await puppeteer.launch({ executablePath: trouverChrome(), headless: true, args: optionsGpu() });
try {
  // l'une après l'autre : un onglet caché ne dessine pas sa 3D
  for (const { adresse, ecran, fichier, depuis } of PRISES) {
    const p = await nav.newPage();
    await p.setViewport(ecran);
    await p.goto(adresse, { waitUntil: 'load' });
    if (depuis) await p.evaluate((s) => window.scrollTo(0, document.querySelector(s).getBoundingClientRect().top), depuis);
    await attendre(adresse.endsWith('.html') ? 500 : 6000); // films, objets 3D et entrées en scène
    await p.screenshot({ path: fichier, type: 'webp', quality: 80 });
    await p.close();
    console.log(fichier, Math.round(statSync(fichier).size / 1000), 'Ko');
  }

  const image = (site) => `data:image/webp;base64,${readFileSync(`${dossier}/${site}.webp`).toString('base64')}`;
  const police = readFileSync('public/fonts/Sora-latin.woff2').toString('base64');
  const p = await nav.newPage();
  await p.setViewport({ width: 1200, height: 630 });
  await p.setContent(`<style>
    @font-face { font-family: Sora; font-weight: 100 800; src: url(data:font/woff2;base64,${police}) }
    body { margin: 0; width: 1200px; height: 630px; overflow: hidden; position: relative; background: #000; color: #f5f5f7; font-family: Sora }
    b { position: absolute; left: 64px; top: 52px; font-size: 44px; font-weight: 600; letter-spacing: -.06em }
    h1 { position: absolute; left: 64px; bottom: 56px; width: 500px; margin: 0; font-size: 60px; font-weight: 600; letter-spacing: -.05em; line-height: 1.04 }
    img { position: absolute; width: 232px; border: 7px solid #1c1c20; border-radius: 36px }
  </style><b>echo</b><h1>Un site pour votre restaurant</h1>
  <img src="${image('gros-bun')}" style="left: 600px; top: 150px"><img src="${image('osteria-lucia')}" style="left: 794px; top: 50px"><img src="${image('beit-mezze')}" style="left: 988px; top: 190px">`);
  await p.evaluate(() => document.fonts.ready);
  await attendre(300);
  await p.screenshot({ path: 'public/restaurant/partage.jpg', type: 'jpeg', quality: 82 });
  console.log('partage.jpg', Math.round(statSync('public/restaurant/partage.jpg').size / 1000), 'Ko');
} finally {
  await nav.close();
}
