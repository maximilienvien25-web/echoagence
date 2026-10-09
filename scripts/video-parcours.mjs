// Vidéo du parcours complet (ou d'un morceau), image par image (?capture), 30 i/s.
//   node scripts/video-parcours.mjs <url> <sortie.mp4> <largeur>x<hauteur> <secondes> [de] [à]
//   de, à : « haut » (haut de page), un temps de la timeline (ex. 380) ou « fin » (bouton en place)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FFMPEG_DIR = '/Users/maximilien/Desktop/motion-rs-montre/node_modules/@remotion/compositor-darwin-arm64';
const [url, sortie, taille, secondes, de = 'haut', a = 'fin'] = process.argv.slice(2);
const [L, H] = taille.split('x').map(Number);
const mobile = L < 768;
const ips = 30;
const n = Math.round(+secondes * ips);
const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'parcours-'));

const nav = await puppeteer.launch({ executablePath: CHROME, headless: true });
const p = await nav.newPage();
p.on('pageerror', (e) => console.log('ERREUR', e.message));
await p.setViewport({ width: L, height: H, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
await p.goto(url, { waitUntil: 'networkidle0' });
await p.waitForFunction(() => window.__echo?.pret, { timeout: 20000 });
await new Promise((r) => setTimeout(r, 800));
const position = (t) =>
  p.evaluate((t) => {
    const { parcours } = window.__echo;
    if (t === 'haut') return 0;
    if (t === 'fin') return document.querySelector('.fin').offsetTop - innerHeight * 0.15;
    return parcours.st.start + (parseFloat(t) / parcours.temps.fin) * (parcours.st.end - parcours.st.start);
  }, t);
const y0 = await position(de);
const y1 = await position(a);
const douce = (x) => x * x * (3 - 2 * x);
for (let i = 0; i < n; i++) {
  const y = y0 + (y1 - y0) * douce(i / (n - 1));
  await p.evaluate(async (y) => {
    window.scrollTo(0, y);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const t = window.__echo.toile;
    if (t) for (let k = 0; k < 2; k++) t.avancer(1 / 60);
  }, y);
  await p.screenshot({ path: `${dossier}/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 82 });
}
await nav.close();
execFileSync(`${FFMPEG_DIR}/ffmpeg`, ['-y', '-loglevel', 'error', '-framerate', String(ips), '-i', `${dossier}/%05d.jpg`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', sortie], {
  env: { ...process.env, DYLD_LIBRARY_PATH: FFMPEG_DIR },
});
fs.rmSync(dossier, { recursive: true });
console.log('vidéo', sortie, n, 'images');
