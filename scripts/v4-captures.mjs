// Captures de contrôle de l'accueil v4 (cartes 3D) : node scripts/v4-captures.mjs <url> <dossier>
import puppeteer from 'puppeteer-core';
import { trouverChrome } from './chrome.mjs';

const [url, dossier] = process.argv.slice(2);
const nav = await puppeteer.launch({ executablePath: trouverChrome(), headless: true });
const p = await nav.newPage();
p.on('pageerror', (e) => console.log('ERREUR', e.message));
p.on('console', (m) => m.type() === 'error' && console.log('console', m.text()));
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

await p.setViewport({ width: 1440, height: 810, deviceScaleFactor: 2 });
await p.goto(`${url}/?capture`, { waitUntil: 'networkidle0' });
await p.waitForFunction(() => window.__echo, { timeout: 20000 });
// les cartes sont au second écran (la page en compte quatre, puis le pied de page)
await p.evaluate(() => window.scrollTo(0, window.innerHeight));
await attendre(900);
await p.screenshot({ path: `${dossier}/1-arrivee.png` });
await attendre(3500);
await p.screenshot({ path: `${dossier}/2-rangee.png` });

// fluidité : images par seconde sur 2 s
const ips = await p.evaluate(
  () =>
    new Promise((res) => {
      let n = 0;
      const t0 = performance.now();
      const f = (t) => {
        n++;
        if (t - t0 < 2000) requestAnimationFrame(f);
        else res(Math.round((n * 1000) / (t - t0)));
      };
      requestAnimationFrame(f);
    }),
);
console.log('images par seconde :', ips);

// survol d'une carte, puis clic
await p.mouse.move(560, 400, { steps: 12 });
await attendre(900);
console.log('survol :', await p.evaluate(() => window.__echo.scene.etat().survol));
await p.screenshot({ path: `${dossier}/3-survol.png` });
await p.mouse.down();
await p.mouse.up();
await attendre(350);
await p.screenshot({ path: `${dossier}/4-ouverture.png` });
await attendre(1800);
console.log('ouverte :', await p.evaluate(() => window.__echo.scene.etat().ouverte));
await p.screenshot({ path: `${dossier}/5-fiche-exemple.png` });
await p.keyboard.press('Escape');
await attendre(1600);
console.log('après Échap :', await p.evaluate(() => window.__echo.scene.etat().ouverte + ' ' + document.documentElement.className));

// une vraie réalisation
await p.evaluate(() => window.__echo.scene.ouvrir(window.__echo.projets.findIndex((x) => x.id === 'excellence-model-cars')));
await attendre(2200);
await p.screenshot({ path: `${dossier}/6-fiche-emc.png` });
await p.click('.retour');
await attendre(1500);

// bouton Contact au survol
await p.hover('.contact');
await attendre(700);
await p.screenshot({ path: `${dossier}/7-contact.png`, clip: { x: 1140, y: 0, width: 300, height: 110 } });

// lancer la rangée à la main (glisser)
await p.mouse.move(300, 400);
await p.mouse.down();
await p.mouse.move(900, 400, { steps: 6 });
await p.mouse.up();
await attendre(250);
console.log('vitesse après un lancer :', await p.evaluate(() => window.__echo.scene.etat().vitesse.toFixed(2)));
await p.screenshot({ path: `${dossier}/8-lancer.png` });
await nav.close();
