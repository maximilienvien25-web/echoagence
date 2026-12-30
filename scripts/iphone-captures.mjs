// Le site dans le Safari d'un iPhone simulé (Mac avec Xcode, ou machine Mac de GitHub : .github/workflows/iphone.yml) :
//   node scripts/iphone-captures.mjs <url> <dossier> <partie> [modèle]
// Parties : accueil, experience, restaurant, demos. Modèle : « iPhone 17 » par défaut.
// Les captures montrent l'écran entier, barres de Safari comprises ; releve.json garde ce qui se mesure (largeur qui
// dépasse, films en lecture, page rechargée toute seule). Un simulateur n'a ni la mémoire ni la carte graphique d'un
// téléphone : il montre la mise en page et le comportement de Safari, pas la fluidité.
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [url, dossier, partie = 'accueil', modele = 'iPhone 17'] = process.argv.slice(2);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const simctl = (...args) => execFileSync('xcrun', ['simctl', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
mkdirSync(dossier, { recursive: true });

// l'iPhone demandé, sur la version d'iOS la plus récente installée
const parVersion = Object.entries(JSON.parse(simctl('list', 'devices', 'available', '-j')).devices)
  .filter(([systeme]) => systeme.includes('iOS'))
  .sort(([a], [b]) => b.localeCompare(a, 'en', { numeric: true }));
const trouve = parVersion.flatMap(([systeme, appareils]) => appareils.map((a) => ({ ...a, systeme }))).find((a) => a.name === modele);
if (!trouve) throw new Error(`Pas de simulateur « ${modele} » : ${parVersion.flatMap(([, a]) => a.map((x) => x.name)).join(', ')}`);
const id = trouve.udid;
const iOS = trouve.systeme.replace(/.*iOS-/, '').replaceAll('-', '.');
console.log(`${modele}, iOS ${iOS}`);
simctl('bootstatus', id, '-b');

// Safari se pilote par WebDriver (safaridriver, fourni avec macOS)
const PORT = 4723;
const pilote = spawn('safaridriver', ['-p', String(PORT)], { stdio: 'inherit' });
const appel = async (methode, chemin, corps) => {
  const r = await fetch(`http://127.0.0.1:${PORT}${chemin}`, { method: methode, body: corps && JSON.stringify(corps), headers: { 'content-type': 'application/json' } });
  const { value } = await r.json();
  if (value?.error) throw new Error(`${chemin} : ${value.error} ${value.message}`);
  return value;
};
const ouvrirSession = async () => {
  for (let essai = 1; ; essai++) {
    try {
      const s = await appel('POST', '/session', {
        capabilities: { alwaysMatch: { platformName: 'iOS', browserName: 'Safari', 'safari:useSimulator': true, 'safari:deviceUDID': id } },
      });
      return `/session/${s.sessionId}`;
    } catch (e) {
      console.log(`session, essai ${essai} : ${e.cause?.code ?? e.message}`);
      if (essai === 6) throw e;
      await attendre(5000);
    }
  }
};

const releve = { url, partie, modele, iOS, pages: [] };
let session;
let n = 0;
const js = (script, ...args) => appel('POST', `${session}/execute/sync`, { script, args });
const photo = (nom) => {
  const fichier = `${String(++n).padStart(2, '0')}-${nom}.png`;
  simctl('io', id, 'screenshot', join(dossier, fichier));
  console.log('capture', fichier);
};
const aller = async (chemin, pause = 5000) => {
  await appel('POST', `${session}/url`, { url: url + chemin });
  // la marque disparaît si Safari recharge la page tout seul
  await js("window.__marque = 1; window.__erreurs = []; addEventListener('error', (e) => __erreurs.push(e.message));");
  await attendre(pause);
};
const etat = async (nom) => {
  const e = await js(`
    const h = document.documentElement;
    const g = document.createElement('canvas').getContext('webgl2');
    const carte = g?.getExtension('WEBGL_debug_renderer_info');
    return {
      fenetre: [innerWidth, innerHeight], echelle: visualViewport.scale, largeur: h.scrollWidth, depasse: Math.max(0, h.scrollWidth - innerWidth),
      hauteur: h.scrollHeight, rechargee: window.__marque !== 1, erreurs: window.__erreurs ?? null,
      webgl: g ? (carte ? g.getParameter(carte.UNMASKED_RENDERER_WEBGL) : 'oui') : 'absent',
      films: [...document.querySelectorAll('video')].map((v) => ({ src: (v.currentSrc || v.dataset.src || '').split('/').pop(), lecture: !v.paused, temps: +v.currentTime.toFixed(1), visible: v.getBoundingClientRect().bottom > 0 && v.getBoundingClientRect().top < innerHeight })),
    };`);
  releve.pages.push({ nom, ...e });
  console.log(nom, JSON.stringify(e));
};
// de haut en bas de la page, une capture tous les 0,8 écran
const derouler = async (nom, max = 12) => {
  const [hauteur, ecran] = await js('return [document.documentElement.scrollHeight, innerHeight]');
  const pas = Math.round(ecran * 0.8);
  for (let y = 0, k = 0; k < max && y < hauteur - ecran + pas; y += pas, k++) {
    await js('scrollTo(0, arguments[0])', y);
    await attendre(1300);
    photo(nom);
  }
};
const toucher = async (selecteur) => {
  const el = await appel('POST', `${session}/element`, { using: 'css selector', value: selecteur });
  await appel('POST', `${session}/element/${Object.values(el)[0]}/click`, {});
};

const PARTIES = {
  async accueil() {
    await aller('/');
    await etat('accueil');
    await derouler('accueil');
    await aller('/contact/', 3000);
    photo('contact');
    await etat('contact');
    await aller('/tous-les-sites/', 3000);
    photo('tous-les-sites');
    await etat('tous-les-sites');
  },
  async experience() {
    const film = spawn('xcrun', ['simctl', 'io', id, 'recordVideo', '--codec', 'h264', '--force', join(dossier, 'experience.mp4')], { stdio: 'inherit' });
    await aller('/experience/', 6000);
    photo('entree');
    await etat('entree');
    await toucher('.entree__bouton');
    for (let k = 1; k <= 9; k++) {
      await attendre(6000);
      photo(`ecran-${k}`);
      await etat(`ecran-${k}`);
      if (k < 9) await toucher('.pas__bouton[data-pas="1"]').catch((e) => console.log('suivant :', e.message));
    }
    film.kill('SIGINT');
    await new Promise((r) => film.once('exit', r));
  },
  async restaurant() {
    await aller('/restaurant/');
    await etat('restaurant');
    await derouler('restaurant', 16);
  },
  async demos() {
    for (const site of ['forno-nero', 'givre', 'grain-noir', 'gros-bun', 'la-mie-du-lavoir', 'la-table-d-anselme', 'maison-braise', 'osteria-lucia', 'patatras', 'pulpe', 'shiosai']) {
      await aller(`/demos/${site}/`, 4000);
      photo(site);
      await etat(site);
    }
  },
};

let code = 0;
try {
  if (!PARTIES[partie]) throw new Error(`Partie inconnue : ${partie} (${Object.keys(PARTIES).join(', ')})`);
  session = await ouvrirSession();
  await PARTIES[partie]();
} catch (e) {
  code = 1;
  console.error('ERREUR', e.message);
  try { photo('erreur'); } catch { /* le simulateur ne répond plus */ }
} finally {
  writeFileSync(join(dossier, 'releve.json'), JSON.stringify(releve, null, 2));
  if (session) await appel('DELETE', session).catch(() => {});
  pilote.kill();
}
process.exit(code);
