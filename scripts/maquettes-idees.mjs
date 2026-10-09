// Captures des maquettes d'idées de galerie (maquettes/idees.html) → captures/idees/*.png
import puppeteer from 'puppeteer-core';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const racine = fileURLToPath(new URL('..', import.meta.url));
const page = pathToFileURL(racine + 'maquettes/idees.html').href;
const scenes = process.argv.slice(2).length ? process.argv.slice(2) : ['rue', 'livre', 'tele', 'atelier'];
const noms = { rue: '1-rue-des-commerces', livre: '3-livre', tele: '5-tele', atelier: '7-tableau-atelier' };

const nav = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--allow-file-access-from-files'] });
const p = await nav.newPage();
await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
for (const s of scenes) {
  await p.goto(`${page}?s=${s}`, { waitUntil: 'networkidle0' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: `${racine}captures/idees/${noms[s]}.png` });
  console.log('ok', s);
}
await nav.close();
