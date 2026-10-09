// Images fixes de la pile pour le rendu de repli (mouvement réduit, WebGL absent) :
// la pile est rendue par la toile WebGL elle-même (même graine, sans flottement), puis enregistrée en webp.
//   node scripts/pile-repli.mjs [url]
import fs from 'node:fs/promises';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const base = process.argv[2] ?? 'http://localhost:5180';
const FORMATS = [
  ['desktop', 1440, 900, 2],
  ['tablette', 1024, 768, 2],
  ['mobile', 390, 844, 3],
];
const sortie = path.resolve('public/repli');
await fs.mkdir(sortie, { recursive: true });
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
for (const [nom, width, height, deviceScaleFactor] of FORMATS) {
  const p = await b.newPage();
  await p.setViewport({ width, height, deviceScaleFactor, isMobile: nom === 'mobile', hasTouch: nom === 'mobile' });
  await p.goto(`${base}/?capture&immobile`, { waitUntil: 'networkidle0' });
  await p.waitForFunction(() => window.__echo?.toile);
  const url = await p.evaluate(() => {
    const t = window.__echo.toile;
    for (let i = 0; i < 60; i++) t.avancer(1 / 60);
    return t.renderer.domElement.toDataURL('image/webp', 0.9);
  });
  const fichier = path.join(sortie, `pile-${nom}.webp`);
  await fs.writeFile(fichier, Buffer.from(url.split(',')[1], 'base64'));
  console.log(path.relative(process.cwd(), fichier), (await fs.stat(fichier)).size, 'octets');
  await p.close();
}
await b.close();
