// Exporte la texture du logo « echo » du fond (public/textures/logo-echo.png) et les bornes de ses lettres,
// dessinées par Chrome : Safari ignore la largeur « expanded » de Mona Sans dans une toile, le logo y paraissait étiré.
//   node scripts/logo-texture.mjs <url du serveur de dev>
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const nav = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const p = await nav.newPage();
await p.goto(`${process.argv[2]}/?capture`, { waitUntil: 'networkidle0' });
const { url, lettres } = await p.evaluate(async () => {
  await document.fonts.load("800 560px 'Mona Sans'");
  await document.fonts.ready;
  const { dessinerLogo } = await import('/src/scene/galerie/provisoire.js');
  const { toile, lettres } = dessinerLogo();
  return { url: toile.toDataURL('image/png'), lettres };
});
fs.mkdirSync('public/textures', { recursive: true });
fs.writeFileSync('public/textures/logo-echo.png', Buffer.from(url.split(',')[1], 'base64'));
console.log(JSON.stringify(lettres.map((v) => +v.toFixed(5))));
await nav.close();
