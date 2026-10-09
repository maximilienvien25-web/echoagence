// Mesures de l'étape 8 : poids, LCP / CLS (réseau et processeur ralentis), fps réels pendant la séquence,
// appels de dessin. Contre le build de production : npm run build && npm run preview -- --port 4180
//   node scripts/mesures.mjs [url]
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import puppeteer from 'puppeteer-core';

const base = process.argv[2] ?? 'http://localhost:4180';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const resultats = {};

// --- Poids (gzip) ------------------------------------------------------------------------
const assets = await fs.readdir('dist/assets');
const html = await fs.readFile('dist/index.html', 'utf8');
const gz = async (f) => zlib.gzipSync(await fs.readFile(f)).length;
const initial = assets.filter((a) => a.startsWith('index-') && a.endsWith('.js'));
resultats.poids = {
  jsInitialGzip: (await Promise.all(initial.map((a) => gz(path.join('dist/assets', a))))).reduce((a, b) => a + b, 0),
  cssGzip: (await Promise.all(assets.filter((a) => a.endsWith('.css')).map((a) => gz(path.join('dist/assets', a))))).reduce((a, b) => a + b, 0),
  toileGzip: await gz(path.join('dist/assets', assets.find((a) => a.startsWith('toile-')))),
  police: (await fs.stat('dist/fonts/MonaSans-latin.woff2')).size,
  htmlGzip: zlib.gzipSync(html).length,
};

const navigateur = await puppeteer.launch({ executablePath: CHROME, headless: true });

// --- LCP / CLS -------------------------------------------------------------------------------
async function chargement(nom, vue, reseau, cpu) {
  const page = await navigateur.newPage();
  await page.setViewport(vue);
  const cdp = await page.createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, ...reseau });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await page.evaluateOnNewDocument(() => {
    window.__lcp = null;
    window.__cls = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__lcp = { t: Math.round(e.startTime), el: e.element?.tagName + '.' + (e.element?.className || '') };
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  const t0 = Date.now();
  await page.goto(base + '/', { waitUntil: 'load', timeout: 60000 });
  const charge = Date.now() - t0;
  await new Promise((r) => setTimeout(r, 4000));
  const r = await page.evaluate(() => ({ lcp: window.__lcp, cls: +window.__cls.toFixed(4), toile: !!document.querySelector('.toile--prete') }));
  await page.close();
  resultats[`chargement-${nom}`] = { ...r, loadMs: charge, reseau: reseau.nom, cpu: `${cpu}×` };
}

const RESEAU_4G = { nom: '4G (9 Mb/s, 85 ms)', latency: 85, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (1.5 * 1024 * 1024) / 8 };
const RESEAU_LENT = { nom: '4G lente (1,6 Mb/s, 150 ms)', latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 };
await chargement('desktop', { width: 1440, height: 900 }, RESEAU_4G, 1);
await chargement('mobile', { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, RESEAU_LENT, 4);

// --- fps réels pendant toute la séquence -----------------------------------------------------
async function fluidite(nom, vue, cpu) {
  const page = await navigateur.newPage();
  await page.setViewport(vue);
  const cdp = await page.createCDPSession();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const erreurs = [];
  page.on('console', (m) => ['error', 'warn'].includes(m.type()) && erreurs.push(m.text()));
  page.on('pageerror', (e) => erreurs.push(String(e)));
  await page.goto(base + '/?mesure', { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => window.__echo?.toile, { timeout: 20000 });
  await page.mouse.move(200, 600);
  const r = await page.evaluate(async () => {
    const el = document.getElementById('realisations');
    const fin = document.documentElement.scrollHeight - innerHeight;
    const phases = [
      ['pile + souris', 3000, () => 0],
      ['chute + assombrissement', 2500, (u) => u * el.offsetTop],
      ['galerie', 9000, (u) => el.offsetTop + u * (el.offsetHeight - innerHeight)],
      ['fin de page', 1500, (u) => el.offsetTop + el.offsetHeight - innerHeight + u * (fin - (el.offsetTop + el.offsetHeight - innerHeight))],
    ];
    const sortie = {};
    let appels = 0;
    for (const [nomPhase, duree, y] of phases) {
      const intervalles = [];
      let avant = performance.now();
      const debut = avant;
      await new Promise((resolve) => {
        const tic = (t) => {
          intervalles.push(t - avant);
          avant = t;
          const u = Math.min(1, (t - debut) / duree);
          window.scrollTo(0, y(u));
          if (nomPhase === 'pile + souris') {
            const a = (t - debut) / 600;
            document.dispatchEvent(new PointerEvent('pointermove', { clientX: 200 + 120 * Math.cos(a), clientY: 640 + 120 * Math.sin(a), bubbles: true }));
          }
          if (nomPhase === 'galerie') appels = Math.max(appels, window.__echo.toile.renderer.info.render.calls);
          if (u < 1) requestAnimationFrame(tic);
          else resolve();
        };
        requestAnimationFrame(tic);
      });
      intervalles.shift();
      const moy = intervalles.reduce((a, b) => a + b, 0) / intervalles.length;
      const tri = [...intervalles].sort((a, b) => a - b);
      sortie[nomPhase] = {
        fps: +(1000 / moy).toFixed(1),
        p95ms: +tri[Math.floor(tri.length * 0.95)].toFixed(1),
        imagesLongues: intervalles.filter((d) => d > 25).length,
        images: intervalles.length,
      };
    }
    sortie.appelsDeDessinGalerieMax = appels;
    return sortie;
  });
  await page.close();
  resultats[`fluidite-${nom}`] = { ...r, cpu: `${cpu}×`, erreurs: [...new Set(erreurs)] };
}

await fluidite('desktop', { width: 1440, height: 900 }, 1);
await fluidite('mobile-cpu4x', { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, 4);
await navigateur.close();

await fs.mkdir('captures/etape-8', { recursive: true });
await fs.writeFile('captures/etape-8/mesures.json', JSON.stringify(resultats, null, 2));
console.log(JSON.stringify(resultats, null, 2));
