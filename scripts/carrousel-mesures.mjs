// Fluidité du carrousel de l'accueil : node scripts/carrousel-mesures.mjs <url> [l h] [points par pixel]
//   --cpu <n> : processeur ralenti n fois ; --libre 1 : sans limite d'images par seconde ; --profil <fichier> : profil du script
// Contre le site construit (npm run build, puis npx vite preview). Pour chaque geste (rangée qui glisse, survol, lancer,
// ouverture et fermeture d'une fiche) : durée des images, blocages, et temps passé dans le script. Avec la vraie carte
// graphique, dans une vraie fenêtre : sans elle, les chiffres ne disent rien de ce que voit un visiteur.
import fs from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
import { trouverChrome } from './chrome.mjs';

const args = process.argv.slice(2);
const iProfil = args.indexOf('--profil');
const profil = iProfil < 0 ? null : args.splice(iProfil, 2)[1];
const option = (nom, defaut) => {
  const i = args.indexOf(nom);
  return i < 0 ? defaut : args.splice(i, 2)[1];
};
const cpu = +option('--cpu', 1);
const libre = option('--libre', 0) === '1';
const [url, l = 1536, h = 826, dpr = 1.25] = args;
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

const nav = await puppeteer.launch({
  executablePath: trouverChrome(),
  headless: false,
  args: [`--window-size=${+l + 16},${+h + 90}`, '--window-position=0,0', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-features=CalculateNativeWinOcclusion', ...(libre ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : [])],
});
try {
  const p = (await nav.pages())[0] ?? (await nav.newPage());
  p.on('pageerror', (e) => console.log('ERREUR', e.message));
  await p.setViewport({ width: +l, height: +h, deviceScaleFactor: +dpr });
  const cdp = await p.createCDPSession();
  // on vient d'une autre page du site, comme un visiteur : partir d'une page vide fausse la mesure du chargement
  await p.goto(`${url}/contact/`, { waitUntil: 'load' });
  await attendre(1200);
  await p.evaluateOnNewDocument(() => {
    const m = (window.__m = { images: [], longues: [], script: [] });
    new PerformanceObserver((liste) => liste.getEntries().forEach((e) => m.longues.push(e.duration))).observe({ type: 'longtask' });
    const vraie = window.requestAnimationFrame.bind(window);
    let avant = 0;
    let cumul = 0;
    window.requestAnimationFrame = (f) =>
      vraie((t) => {
        const t0 = performance.now();
        f(t);
        cumul += performance.now() - t0;
      });
    const f = (t) => {
      if (avant) {
        m.images.push(t - avant);
        m.script.push(cumul);
      }
      cumul = 0;
      avant = t;
      vraie(f);
    };
    vraie(f);
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await p.goto(`${url}/?capture`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.__echo, { timeout: 20000 });
  await attendre(2500);
  const resultats = {};
  const etape = async (nom, geste) => {
    if (geste) {
      await p.evaluate(() => Object.assign(window.__m, { images: [], longues: [], script: [] }));
      await geste();
    }
    const r = await p.evaluate(() => {
      const { images, longues, script } = window.__m;
      const tri = [...images].sort((a, b) => a - b);
      const s = [...script].sort((a, b) => a - b);
      return {
        ips: Math.round((1000 * images.length) / images.reduce((a, b) => a + b, 0)),
        'p95 (ms)': Math.round(tri[Math.floor(tri.length * 0.95)]),
        'pire (ms)': Math.round(tri.at(-1)),
        '> 25 ms': images.filter((d) => d > 25).length,
        'script moyen': +(script.reduce((a, b) => a + b, 0) / script.length).toFixed(1),
        'script pire': +s.at(-1).toFixed(1),
        'tâches longues': longues.map(Math.round).join(' '),
        ratio: +window.__echo.scene.etat().ratio.toFixed(2),
      };
    });
    resultats[nom] = r;
  };
  await etape('chargement');
  console.log(
    await p.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      const e = gl.getExtension('WEBGL_debug_renderer_info');
      return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'carte graphique inconnue';
    }),
  );
  await attendre(500);
  if (profil) {
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
    await cdp.send('Profiler.start');
  }
  const y = Math.round(h * 0.55);
  await etape('arrivée', async () => {
    await p.evaluate(() => {
      const r = document.querySelector('.scene').getBoundingClientRect();
      window.scrollTo(0, window.scrollY + r.top + r.height * 0.56 - innerHeight / 2);
    });
    await attendre(2500);
  });
  await etape('glisse seule', () => attendre(3000));
  await etape('survol', async () => {
    await p.mouse.move(l * 0.4, y, { steps: 10 });
    await attendre(2500);
  });
  await etape('souris qui passe', async () => {
    for (let k = 0; k < 40; k++) {
      await p.mouse.move(l * (0.15 + 0.7 * Math.abs(Math.sin(k / 6))), y + 20 * Math.sin(k));
      await attendre(40);
    }
  });
  await p.mouse.move(l / 2, 5);
  await attendre(800);
  await etape('lancer', async () => {
    await p.mouse.move(l * 0.3, y);
    await p.mouse.down();
    await p.mouse.move(l * 0.6, y, { steps: 8 });
    await p.mouse.up();
    await p.mouse.move(l / 2, 5);
    await attendre(1500);
  });
  await etape('manette', async () => {
    const [x, y0, large] = await p.evaluate(() => {
      const r = document.querySelector('.ligne__piste').getBoundingClientRect();
      return [r.left, r.top + r.height / 2, r.width];
    });
    const [xc] = await p.evaluate(() => [document.querySelector('.ligne__curseur').getBoundingClientRect()].map((r) => r.left + r.width / 2));
    await p.mouse.move(xc, y0);
    await p.mouse.down();
    for (let k = 0; k < 120; k++) {
      await p.mouse.move(x + large * (0.5 + 0.45 * Math.sin(k / 9)), y0);
      await attendre(8);
    }
    await p.mouse.up();
    await p.mouse.move(l / 2, 5);
    await attendre(300);
  });
  for (const k of [3, 0, 6]) {
    await etape(`ouvrir ${k}`, async () => {
      await p.evaluate((i) => window.__echo.scene.ouvrir(i), k);
      await attendre(1600);
    });
    await etape(`fermer ${k}`, async () => {
      await p.evaluate(() => window.__echo.scene.fermer());
      await attendre(1600);
    });
  }
  if (profil) await fs.writeFile(profil, JSON.stringify((await cdp.send('Profiler.stop')).profile));
  console.table(resultats);
} finally {
  await nav.close();
}
