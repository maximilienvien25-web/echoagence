// Où tombent les images longues ? Parcours entier en <secondes>, défilement imposé à chaque image.
//   node scripts/sonde-saccades.mjs <url> <largeur>x<hauteur> <secondes> [ralentissementCPU]
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const [url, taille, secondes = '12', cpu = '1'] = process.argv.slice(2);
const [L, H] = taille.split('x').map(Number);
const mobile = L < 768;
const b = await puppeteer.launch({ executablePath: CHROME, headless: true });
const g = await b.newPage();
await g.setViewport({ width: L, height: H, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
if (+cpu > 1) await (await g.createCDPSession()).send('Emulation.setCPUThrottlingRate', { rate: +cpu });
await g.goto(url, { waitUntil: 'networkidle0' });
await g.waitForFunction(() => window.__echo?.pret, { timeout: 30000 });
await new Promise((r) => setTimeout(r, 4000));
const r = await g.evaluate(async (D) => {
  const e = window.__echo;
  e.defilement.lenis?.destroy();
  const st = e.parcours.st;
  const out = [];
  let prev = performance.now();
  const t0 = prev;
  await new Promise((res) => {
    function f(t) {
      const u = Math.min(1, (t - t0) / D);
      window.scrollTo(0, st.start + u * (st.end - st.start));
      out.push([Math.round(t - prev), Math.round(e.etat.parcours.progression * 1100)]);
      prev = t;
      if (u < 1) requestAnimationFrame(f);
      else res();
    }
    requestAnimationFrame(f);
  });
  return out;
}, +secondes * 1000);
await b.close();
const longues = r.filter((x) => x[0] > 34);
console.log(`${r.length} images, ${longues.length} > 34 ms, ${r.filter((x) => x[0] > 50).length} > 50 ms`);
console.log(JSON.stringify(longues));
