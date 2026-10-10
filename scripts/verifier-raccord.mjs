// Vérifie que le remplacement écran → carrés (début de la désagrégation) est invisible : on compare les pixels
// juste avant (écran) et juste après (grille de carrés, rien de détaché).
import puppeteer from 'puppeteer-core';
const base = process.argv[2] ?? 'http://localhost:5180';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
for (const [nom, vue] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  const p = await b.newPage();
  await p.setViewport(vue);
  await p.goto(`${base}/?capture`, { waitUntil: 'networkidle0' });
  await p.waitForFunction(() => window.__echo?.pret);
  const r = await p.evaluate(async () => {
    const t = window.__echo.toile;
    const gl = t.renderer.getContext();
    const el = document.getElementById('realisations');
    const cases = el.offsetHeight / innerHeight - 1;
    // La première image laisse les projecteurs rejoindre leur cible ; la seconde ne fait passer
    // aucun temps (dt = 0) : seule change la position dans la galerie (poussière, pages qui défilent
    // et lumières restent identiques).
    let premiere = true;
    const lire = async (tg) => {
      scrollTo(0, el.offsetTop + (tg / cases) * (el.offsetHeight - innerHeight));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      window.__echo.etat.galerie.S = tg / cases; // valeur exacte, sans arrondi au pixel de défilement
      if (premiere) for (let i = 0; i < 120; i++) t.avancer(1 / 60);
      else t.avancer(0);
      premiere = false;
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      const px = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return { px, w, h };
    };
    // Les captures des sites se chargent en arrière-plan : on attend qu'elles soient là.
    scrollTo(0, el.offsetTop + (1.6 / cases) * (el.offsetHeight - innerHeight));
    for (let i = 0; i < 60; i++) {
      t.avancer(1 / 60);
      await new Promise((r) => setTimeout(r, 50));
    }
    // site 2 (p = t − 1) : début de sa désagrégation, quand son bord proche touche la zone
    const tg = 1 + t.galerie.debutDesagregation(2);
    const a = await lire(tg - 1e-5);
    const c = await lire(tg);
    let somme = 0, max = 0, n = 0, differents = 0;
    for (let i = 0; i < a.px.length; i += 4) {
      const d = Math.max(Math.abs(a.px[i] - c.px[i]), Math.abs(a.px[i + 1] - c.px[i + 1]), Math.abs(a.px[i + 2] - c.px[i + 2]));
      somme += d; n++; if (d > max) max = d; if (d > 2) differents++;
    }
    return { moyenne: (somme / n).toFixed(3), max, pixelsDifferents: differents, total: n };
  });
  console.log(nom, JSON.stringify(r));
  await p.close();
}
await b.close();
