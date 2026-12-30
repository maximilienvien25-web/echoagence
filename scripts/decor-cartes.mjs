// Calcule le décor qui se reflète sur la tranche des cartes de l'accueil : node scripts/decor-cartes.mjs
//
// C'est la pièce de three.js (RoomEnvironment), floutée par PMREMGenerator. Le faire chez le visiteur figeait la page
// plus d'une demi-seconde au chargement (mesuré le 30 décembre 2026) alors que le résultat est toujours le même : il est
// donc calculé ici, une fois, et rangé dans public/accueil/decor-cartes.bin. À refaire si three.js change sa façon de
// ranger ce décor (les tranches des cartes deviendraient noires ou bariolées).
//
// Le fichier : largeur et hauteur (2 entiers de 16 bits), puis le rouge, le vert et le bleu de chaque point, en nombres
// flottants de 16 bits, le tout compressé (gzip). src/decor.js le relit.
import fs from 'node:fs/promises';
import zlib from 'node:zlib';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
import { trouverChrome } from './chrome.mjs';

const COTE = 32; // les matières des cartes voient ce décor flou (rugosité 0,25 et plus) : plus grand ne se verrait pas
const SORTIE = new URL('../public/accueil/decor-cartes.bin', import.meta.url);

const serveur = await createServer({ server: { port: 5197 }, logLevel: 'error' });
await serveur.listen();
const nav = await puppeteer.launch({ executablePath: trouverChrome(), headless: true });
try {
  const p = await nav.newPage();
  await p.goto('http://localhost:5197/experience/credits.html');
  const { l, h, octets } = await p.evaluate(async (cote) => {
    const T = await import('/node_modules/three/build/three.module.js');
    const { RoomEnvironment } = await import('/node_modules/three/examples/jsm/environments/RoomEnvironment.js');
    const rendu = new T.WebGLRenderer();
    rendu.setClearColor(0x000000, 0);
    const cible = new T.PMREMGenerator(rendu).fromScene(new RoomEnvironment(), 0.04, 0.1, 100, { size: cote });
    const { width: l, height: h } = cible;
    const points = new Uint16Array(l * h * 4);
    rendu.readRenderTargetPixels(cible, 0, 0, l, h, points);
    const rvb = new Uint16Array(l * h * 3);
    for (let i = 0; i < l * h; i++) for (let k = 0; k < 3; k++) rvb[i * 3 + k] = points[i * 4 + k];
    return { l, h, octets: [...new Uint8Array(rvb.buffer)] };
  }, COTE);
  if (!octets.some(Boolean)) throw new Error('décor vide');
  const tout = Buffer.concat([Buffer.from(new Uint16Array([l, h]).buffer), Buffer.from(octets)]);
  const fichier = zlib.gzipSync(tout, { level: 9 });
  await fs.writeFile(SORTIE, fichier);
  console.log(`${l} × ${h}, ${(fichier.length / 1024).toFixed(0)} Ko`);
} finally {
  await nav.close();
  await serveur.close();
}
