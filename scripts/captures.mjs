// Captures et vidéos de contrôle, étape par étape (brief §10), dans un Chrome sans interface.
//   node scripts/captures.mjs <étape> [url] [--sans-video]
// Sortie : captures/etape-<n>/ (hors git).
// La page est ouverte avec ?capture : la toile n'avance que quand on le lui demande (image par image),
// ce qui donne des vidéos fluides à 30 i/s quelle que soit la vitesse de capture.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { PLANS, VIDEOS, PLANCHES } from './plans.mjs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FFMPEG_DIR = '/Users/maximilien/Desktop/motion-rs-montre/node_modules/@remotion/compositor-darwin-arm64';
export const REFERENCES = '/Users/maximilien/Desktop/motion-rs-montre/prompts/echo-v3/references';

export const ECRANS = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1 },
  mobile: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

const args = process.argv.slice(2);
const etape = args[0] ?? '1';
const base = args.find((a) => a.startsWith('http')) ?? 'http://localhost:5180';
const avecVideo = !args.includes('--sans-video');
const sortie = path.resolve('captures', `etape-${etape}`);

export const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** Outils passés aux plans. */
function outils(page) {
  const o = {
    page,
    vh: () => page.evaluate(() => window.innerHeight),
    async defiler(y) {
      await page.evaluate(async (y) => {
        const cible = y === null ? document.documentElement.scrollHeight : y;
        window.scrollTo(0, cible);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      }, y);
    },
    /** Fait avancer la toile de n images de dt secondes. */
    async avancer(n = 1, dt = 1 / 60) {
      await page.evaluate(
        (n, dt) => {
          const t = window.__echo?.toile;
          if (t) for (let i = 0; i < n; i++) t.avancer(dt);
        },
        n,
        dt,
      );
    },
    async souris(x, y) {
      await page.mouse.move(x, y);
    },
    async attendreTransitions() {
      await pause(420);
    },
  };
  return o;
}

async function ouvrir(navigateur, ecran, requete = '') {
  const page = await navigateur.newPage();
  await page.setViewport(ECRANS[ecran]);
  const erreurs = [];
  page.on('console', (m) => ['error', 'warn'].includes(m.type()) && erreurs.push(`${m.type()}: ${m.text()}`));
  page.on('pageerror', (e) => erreurs.push(String(e)));
  await page.goto(`${base}/?capture${requete}`, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => window.__echo?.pret, { timeout: 15000 });
  return { page, erreurs };
}

async function planche(nom, images, titre) {
  const enData = async (f) => `data:image/png;base64,${(await fs.readFile(f)).toString('base64')}`;
  const cellules = await Promise.all(
    images.map(async ([fichier, legende]) => `<figure><figcaption>${legende}</figcaption><img src="${await enData(fichier)}"></figure>`),
  );
  const largeurImg = images.length > 2 ? 620 : 960;
  const html = `<!doctype html><meta charset="utf-8"><style>
    body{margin:0;background:#1b1b22;font:600 17px/1.3 -apple-system,system-ui,sans-serif;color:#eee;padding:24px}
    h1{font-size:20px;margin:0 0 16px} .r{display:flex;gap:24px;flex-wrap:wrap;align-items:flex-start}
    figure{margin:0;width:${largeurImg}px} img{width:100%;display:block;border-radius:6px} figcaption{margin:0 0 10px}
  </style><h1>${titre ?? ''}</h1><div class="r">${cellules.join('')}</div>`;
  const navigateur = await puppeteer.launch({ executablePath: CHROME, headless: true });
  const page = await navigateur.newPage();
  await page.setViewport({ width: Math.min(images.length, 3) * (largeurImg + 24) + 24, height: 600 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.screenshot({ path: path.join(sortie, nom), fullPage: true });
  await navigateur.close();
}

async function video(navigateur, def) {
  const { nom, ecran = 'desktop', duree, requete = '', preparer, image, zoom } = def;
  const { page, erreurs } = await ouvrir(navigateur, ecran, requete);
  if (zoom) {
    // Détail agrandi ×2 : même mise en page, deux fois plus de pixels, cadré sur une zone.
    await page.setViewport({ ...ECRANS[ecran], deviceScaleFactor: 2 });
    await pause(400);
  }
  const o = outils(page);
  const dossier = path.join(sortie, `_images-${nom}`);
  await fs.rm(dossier, { recursive: true, force: true });
  await fs.mkdir(dossier, { recursive: true });
  if (def.curseur) {
    // Les captures sans interface ne montrent pas le curseur : on en dessine un (+ le rayon d'attraction).
    await page.evaluate((rayon) => {
      const c = document.createElement('div');
      c.style.cssText = 'position:fixed;left:0;top:0;z-index:9999;pointer-events:none;transform:translate(-200px,-200px)';
      const cercle = rayon > 1 ? `<div style="position:absolute;left:${-rayon}px;top:${-rayon}px;width:${2 * rayon}px;height:${2 * rayon}px;border-radius:50%;border:1.5px dashed rgba(91,61,245,.45)"></div>` : '';
      c.innerHTML = `${cercle}<svg style="position:absolute;left:-3px;top:-2px" width="24" height="28" viewBox="0 0 24 28"><path d="M3 2l17 12-7.5 1.6L9 24z" fill="#0B0B12" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
      document.body.append(c);
      const fleche = c.querySelector('svg');
      const bouger = (x, y, doigt) => {
        c.style.transform = `translate(${x}px,${y}px)`;
        fleche.innerHTML = doigt
          ? '<circle cx="3" cy="2" r="11" fill="rgba(11,11,18,.25)" stroke="#fff" stroke-width="2"/>'
          : '<path d="M3 2l17 12-7.5 1.6L9 24z" fill="#0B0B12" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>';
        fleche.style.overflow = 'visible';
      };
      window.addEventListener('pointermove', (e) => e.pointerType !== 'touch' && bouger(e.clientX, e.clientY, false));
      window.addEventListener('touchmove', (e) => bouger(e.touches[0].clientX, e.touches[0].clientY, true), { passive: true });
      window.addEventListener('touchstart', (e) => bouger(e.touches[0].clientX, e.touches[0].clientY, true), { passive: true });
      window.addEventListener('touchend', () => (c.style.transform = 'translate(-200px,-200px)'));
      document.documentElement.addEventListener('pointerleave', () => (c.style.transform = 'translate(-200px,-200px)'));
    }, def.curseur);
  }
  if (preparer) await preparer(o);
  const ips = 30;
  const total = Math.round(duree * ips);
  for (let f = 0; f < total; f++) {
    await image(o, f / ips, f);
    await o.avancer(2, 1 / (2 * ips));
    await page.screenshot({
      path: path.join(dossier, `${String(f).padStart(5, '0')}.jpg`),
      type: 'jpeg',
      quality: 92,
      ...(zoom ? { clip: zoom } : {}),
    });
  }
  await page.close();
  const mp4 = path.join(sortie, `${nom}.mp4`);
  execFileSync(
    path.join(FFMPEG_DIR, 'ffmpeg'),
    ['-y', '-loglevel', 'error', '-framerate', String(ips), '-i', path.join(dossier, '%05d.jpg'),
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-movflags', '+faststart', mp4],
    { env: { ...process.env, DYLD_LIBRARY_PATH: FFMPEG_DIR } },
  );
  await fs.rm(dossier, { recursive: true, force: true });
  return { fichier: mp4, erreurs };
}

await fs.mkdir(sortie, { recursive: true });
const navigateur = await puppeteer.launch({ executablePath: CHROME, headless: true });
const bilan = [];

for (const plan of PLANS[etape] ?? []) {
  const ecrans = plan.ecrans ?? Object.keys(ECRANS);
  for (const ecran of ecrans) {
    const { page, erreurs } = await ouvrir(navigateur, ecran, plan.requete ?? '');
    const o = outils(page);
    for (const [nom, preparer] of plan.vues) {
      await preparer(o, ecran);
      const fichier = path.join(sortie, `${nom}-${ecran}.png`);
      await page.screenshot({ path: fichier });
      bilan.push(path.relative(process.cwd(), fichier));
    }
    if (erreurs.length) bilan.push(`ERREURS console (${ecran}${plan.requete ?? ''}) : ${[...new Set(erreurs)].join(' | ')}`);
    await page.close();
  }
}

if (avecVideo) {
  for (const def of VIDEOS[etape] ?? []) {
    const { fichier, erreurs } = await video(navigateur, def);
    bilan.push(path.relative(process.cwd(), fichier));
    if (erreurs.length) bilan.push(`ERREURS console (vidéo ${def.nom}) : ${[...new Set(erreurs)].join(' | ')}`);
  }
}
await navigateur.close();

for (const [nom, images, titre] of PLANCHES[etape] ?? []) {
  await planche(nom, images.map(([f, l]) => [f.startsWith('/') ? f : path.join(sortie, f), l]), titre);
  bilan.push(path.relative(process.cwd(), path.join(sortie, nom)));
}

console.log(bilan.join('\n'));
