// Le burger qui tourne de la page restaurant, filmé à partir de l'objet 3D de Gros Bun :
//   npm run dev   (dans un autre terminal), puis
//   node scripts/restaurant-burger.mjs <url>
// Écrit public/restaurant/burger-tour.mp4 (un tour, en boucle) et public/restaurant/burger-tour.webp (image fixe).
// Il faut ffmpeg.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import puppeteer from 'puppeteer-core';
import { optionsGpu, trouverChrome } from './chrome.mjs';

const [url = 'http://localhost:5173'] = process.argv.slice(2);
const L = 1280;
const H = 720;
const IMAGES = 150; // 6 s à 25 images par seconde
const sortie = 'public/restaurant/burger-tour';
const dossier = mkdtempSync(join(tmpdir(), 'echo-burger-'));

const nav = await puppeteer.launch({ executablePath: trouverChrome(), headless: true, args: optionsGpu() });
try {
  const p = await nav.newPage();
  await p.goto(`${url}/restaurant/`, { waitUntil: 'load' });
  const charger = () =>
    p.evaluate(async (o) => {
      const { preparer } = await import('/scripts/restaurant-burger-page.js');
      window.__dessiner = await preparer(o);
    }, { largeur: L, hauteur: H, fond: '#f2b705' });
  // la première fois, Vite découvre three.js et recharge la page : on recommence une fois
  await charger().catch(() => new Promise((r) => setTimeout(r, 3000)).then(charger));
  for (let k = 0; k < IMAGES; k++) {
    const png = await p.evaluate((part) => window.__dessiner(part), k / IMAGES);
    writeFileSync(join(dossier, `${String(k).padStart(3, '0')}.png`), Buffer.from(png, 'base64'));
  }
} finally {
  await nav.close();
}
const ffmpeg = (...args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
// bt709 écrit en toutes lettres : sans lui, certains navigateurs décalent le jaune
ffmpeg('-framerate', '25', '-i', join(dossier, '%03d.png'), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-movflags', '+faststart', `${sortie}.mp4`);
ffmpeg('-i', join(dossier, '000.png'), '-c:v', 'libwebp', '-quality', '82', `${sortie}.webp`);
rmSync(dossier, { recursive: true });
console.log(`${sortie}.mp4 et .webp : ok`);
