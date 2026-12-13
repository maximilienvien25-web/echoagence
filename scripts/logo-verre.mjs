// Exporte la carte de relief du logo « echo » en verre liquide (public/textures/logo-verre.png).
// Dessinée par Chrome : Safari ignore la largeur « expanded » de Mona Sans dans une toile et ne sait pas y flouter.
//   rouge et vert : la normale du volume bombé des lettres (x, y) ; bleu : flou court, dont la coupe à mi-hauteur
//   donne le contour arrondi des lettres.
//   node scripts/logo-verre.mjs <url du serveur de dev>
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const nav = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const p = await nav.newPage();
await p.goto(`${process.argv[2]}/?capture`, { waitUntil: 'networkidle0' });
const { url, mot } = await p.evaluate(async () => {
  const L = 1280;
  const H = 512;
  const PART = 0.74; // largeur du mot / largeur de la carte
  await document.fonts.load("800 400px 'Mona Sans'");
  await document.fonts.ready;
  const toile = () => {
    const c = document.createElement('canvas');
    c.width = L;
    c.height = H;
    return [c, c.getContext('2d')];
  };
  const [net, x] = toile();
  x.fillStyle = '#000';
  x.fillRect(0, 0, L, H);
  x.fillStyle = '#fff';
  x.textBaseline = 'alphabetic';
  x.fontStretch = 'expanded';
  x.letterSpacing = '-14px';
  x.font = "800 400px 'Mona Sans'";
  // le mot tient dans PART de la largeur, centré d'après son encre réelle
  let m = x.measureText('echo');
  const taille = (400 * PART * L) / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight);
  x.font = `800 ${taille}px 'Mona Sans'`;
  x.letterSpacing = `${(-14 * taille) / 400}px`;
  m = x.measureText('echo');
  const largeur = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const hauteur = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  x.fillText('echo', (L - largeur) / 2 + m.actualBoundingBoxLeft, (H - hauteur) / 2 + m.actualBoundingBoxAscent);

  // Flou gaussien en nombres à virgule (trois passes de moyenne glissante, en x puis en y) : une toile ne garde
  // que 256 niveaux, ce qui ferait des marches dans les reflets.
  const source = x.getImageData(0, 0, L, H).data;
  const masque = new Float32Array(L * H);
  for (let i = 0; i < L * H; i++) masque[i] = source[i * 4] / 255;
  const passe = (src, r, horizontal) => {
    const dst = new Float32Array(L * H);
    const n = horizontal ? L : H;
    const m = horizontal ? H : L;
    const pas = horizontal ? 1 : L;
    for (let j = 0; j < m; j++) {
      const base = horizontal ? j * L : j;
      let somme = 0;
      for (let k = -r; k <= r; k++) somme += src[base + Math.min(n - 1, Math.max(0, k)) * pas];
      for (let i = 0; i < n; i++) {
        dst[base + i * pas] = somme / (2 * r + 1);
        somme += src[base + Math.min(n - 1, i + r + 1) * pas] - src[base + Math.max(0, i - r) * pas];
      }
    }
    return dst;
  };
  const flou = (src, sigma) => {
    const r = Math.max(1, Math.round(Math.sqrt((12 * sigma * sigma) / 3 + 1) / 2 - 0.5));
    let d = src;
    for (let k = 0; k < 3; k++) d = passe(passe(d, r, true), r, false);
    return d;
  };
  const contour = flou(masque, 9); // coupé à mi-hauteur : le bord arrondi des lettres
  const large = flou(masque, 26);
  // Bombé : 0 au bord, 1 au milieu du trait, en arc de cercle ; adouci pour ne pas avoir d'arête au bord
  let bombe = new Float32Array(L * H);
  for (let i = 0; i < L * H; i++) {
    const t = Math.min(1, Math.max(0, (large[i] - 0.4) / 0.52));
    bombe[i] = Math.sqrt(1 - (1 - t) * (1 - t));
  }
  bombe = flou(bombe, 2.2);
  const PENTE = 30; // relief : plus grand = lettres plus bombées
  const [sortie, z] = toile();
  const image = z.createImageData(L, H);
  for (let yy = 0; yy < H; yy++) {
    for (let xx = 0; xx < L; xx++) {
      const i = yy * L + xx;
      const dx = (bombe[yy * L + Math.min(L - 1, xx + 1)] - bombe[yy * L + Math.max(0, xx - 1)]) / 2;
      const dy = (bombe[Math.max(0, yy - 1) * L + xx] - bombe[Math.min(H - 1, yy + 1) * L + xx]) / 2; // vers le haut
      const nx = -dx * PENTE;
      const ny = -dy * PENTE;
      const n = Math.hypot(nx, ny, 1);
      image.data[i * 4] = Math.round((nx / n) * 127.5 + 127.5);
      image.data[i * 4 + 1] = Math.round((ny / n) * 127.5 + 127.5);
      image.data[i * 4 + 2] = Math.round(contour[i] * 255);
      image.data[i * 4 + 3] = 255;
    }
  }
  z.putImageData(image, 0, 0);
  return { url: sortie.toDataURL('image/png'), mot: { largeur: largeur / L, hauteur: hauteur / H } };
});
fs.mkdirSync('public/textures', { recursive: true });
fs.writeFileSync('public/textures/logo-verre.png', Buffer.from(url.split(',')[1], 'base64'));
console.log(JSON.stringify(mot));
await nav.close();
