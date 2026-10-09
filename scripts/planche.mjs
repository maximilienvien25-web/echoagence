// Planche contact des images d'un dossier (t-*.png) : node scripts/planche.mjs <dossier> <colonnes> <largeur>
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const [dossier, cols = 3, lv = 480] = process.argv.slice(2);
const fichiers = fs.readdirSync(dossier).filter((f) => f.startsWith('t-') && f.endsWith('.png')).sort();
const html = `<body style="margin:0;background:#555;display:grid;grid-template-columns:repeat(${cols},${lv}px);gap:4px;font:12px sans-serif;color:#fff">${fichiers.map((f) => `<div><img src="file://${dossier}/${f}" style="width:${lv}px;display:block">${f}</div>`).join('')}</body>`;
fs.writeFileSync(`${dossier}/planche.html`, html);
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--allow-file-access-from-files'] });
const p = await b.newPage();
await p.setViewport({ width: cols * (+lv + 4), height: 400 });
await p.goto(`file://${dossier}/planche.html`);
await new Promise((r) => setTimeout(r, 500));
await p.screenshot({ path: `${dossier}/planche.png`, fullPage: true });
await b.close();
