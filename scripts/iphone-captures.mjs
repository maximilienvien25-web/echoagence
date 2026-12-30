// Le site dans le Safari d'un iPhone simulé (Mac avec Xcode, ou machine Mac de GitHub : .github/workflows/iphone.yml) :
//   node scripts/iphone-captures.mjs <url> <dossier> <partie> [modèle]
// Parties : accueil, visite, experience, restaurant, demos. Modèle : « iPhone 17 » par défaut.
// Les captures montrent l'écran entier, barres de Safari comprises ; releve.json garde ce qui se mesure (largeur qui
// dépasse, films en lecture, page rechargée toute seule). Un simulateur n'a ni la mémoire ni la carte graphique d'un
// téléphone : il montre la mise en page et le comportement de Safari, pas la fluidité.
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [url, dossier, partie = 'accueil', modele = 'iPhone 17'] = process.argv.slice(2);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const simctl = (...args) => execFileSync('xcrun', ['simctl', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 240000 });
mkdirSync(dossier, { recursive: true });

// l'iPhone demandé, sur la version d'iOS la plus récente installée
const parVersion = Object.entries(JSON.parse(simctl('list', 'devices', 'available', '-j')).devices)
  .filter(([systeme]) => systeme.includes('iOS'))
  .sort(([a], [b]) => b.localeCompare(a, 'en', { numeric: true }));
const appareils = parVersion.flatMap(([systeme, liste]) => liste.map((a) => ({ ...a, systeme })));
const trouve = appareils.find((a) => a.name === modele) ?? appareils.find((a) => /^iPhone \d+$/.test(a.name));
if (!trouve) throw new Error(`Pas de simulateur « ${modele} » : ${parVersion.flatMap(([, a]) => a.map((x) => x.name)).join(', ')}`);
const id = trouve.udid;
const iOS = trouve.systeme.replace(/.*iOS-/, '').replaceAll('-', '.');
console.log(`${trouve.name}, iOS ${iOS}`);
simctl('bootstatus', id, '-b');
const essayer = async (nom, geste, fois = 6, pause = 10000) => {
  for (let k = 1; ; k++) {
    try {
      return await geste();
    } catch (e) {
      console.log(`${nom}, essai ${k} : ${(e.cause?.code ?? e.stderr ?? e.message).toString().trim().slice(0, 300)}`);
      if (k === fois) throw e;
      await attendre(pause);
    }
  }
};
// Deux premières ouvertures de Safari, sur une page légère : neuf, il démarre trop lentement pour le pilote, puis montre
// une bulle d'aide qui couvre la page et avale le premier toucher. Une fois une page chargée, elle ne revient plus.
for (const pause of [40000, 15000]) {
  await essayer('ouverture de Safari', () => simctl('openurl', id, `${url}/favicon.svg`));
  await attendre(pause);
  simctl('io', id, 'screenshot', join(dossier, `00-ouverture-${pause / 1000}s.png`));
  simctl('terminate', id, 'com.apple.mobilesafari');
}

// Safari se pilote par WebDriver (safaridriver, fourni avec macOS)
const PORT = 4723;
const pilote = spawn('safaridriver', ['-p', String(PORT)], { stdio: 'inherit' });
const appel = async (methode, chemin, corps, delai = 60000) => {
  const r = await fetch(`http://127.0.0.1:${PORT}${chemin}`, { signal: AbortSignal.timeout(delai), method: methode, body: corps && JSON.stringify(corps), headers: { 'content-type': 'application/json' } });
  const { value } = await r.json();
  if (value?.error) throw new Error(`${chemin} : ${value.error} ${value.message}`);
  return value;
};
const ouvrirSession = async () => {
  await essayer('safaridriver', () => appel('GET', '/status'), 40, 3000);
  const { sessionId } = await essayer('session', () =>
    appel('POST', '/session', {
      capabilities: { alwaysMatch: { platformName: 'iOS', browserName: 'Safari', 'safari:useSimulator': true, 'safari:deviceUDID': id } },
    }, 120000),
  );
  return `/session/${sessionId}`;
};

const releve = { url, partie, modele: trouve.name, iOS, pages: [] };
let session;
let code = 0;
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
      hauteur: h.scrollHeight, etroit: matchMedia('(max-width: 760px)').matches, rechargee: window.__marque !== 1, erreurs: window.__erreurs ?? null,
      webgl: g ? (carte ? g.getParameter(carte.UNMASKED_RENDERER_WEBGL) : 'oui') : 'absent',
      videosChargees: performance.getEntriesByType('resource').filter((r) => /\\.mp4/.test(r.name)).map((r) => r.name.split('/').pop()),
      films: [...document.querySelectorAll('video')].map((v) => ({ src: (v.currentSrc || v.dataset.src || '').split('/').pop(), lecture: !v.paused, temps: +v.currentTime.toFixed(1), visible: v.getBoundingClientRect().bottom > 0 && v.getBoundingClientRect().top < innerHeight })),
    };`);
  e.imagesParSeconde = await appel('POST', `${session}/execute/async`, {
    script: 'const fin = arguments[0]; let k = 0; const t0 = performance.now(); const f = () => (k++, performance.now() - t0 < 1500 ? requestAnimationFrame(f) : fin(Math.round((k * 1000) / (performance.now() - t0)))); requestAnimationFrame(f);',
    args: [],
  });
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

// Une page = une étape. Une page en 3D peut figer Safari sur ces machines : on garde alors une image, on redémarre
// Safari et on passe à la suite. Après 14 minutes, on s'arrête là, avec ce qu'on a.
const DEBUT = Date.now();
const etape = async (nom, geste) => {
  if (Date.now() - DEBUT > 14 * 60000) return releve.pages.push({ nom, saute: 'plus le temps' });
  try {
    await geste();
  } catch (e) {
    code = 1;
    console.log(`${nom} : ERREUR ${e.message.slice(0, 300)}`);
    releve.pages.push({ nom, erreur: e.message.slice(0, 300) });
    try { photo(`${nom}-bloque`); } catch { /* le simulateur ne répond plus */ }
    try { simctl('terminate', id, 'com.apple.mobilesafari'); } catch { /* déjà fermé */ }
    await appel('DELETE', session, undefined, 15000).catch(() => {});
    session = await ouvrirSession();
  } finally {
    writeFileSync(join(dossier, 'releve.json'), JSON.stringify(releve, null, 2));
  }
};

const PARTIES = {
  async accueil() {
    for (const [nom, chemin] of [['contact', '/contact/'], ['tous-les-sites', '/tous-les-sites/']]) {
      await etape(nom, async () => {
        await aller(chemin);
        photo(nom);
        await etat(nom);
      });
    }
    await etape('accueil', async () => {
      await aller('/');
      photo('accueil');
      await etat('accueil');
      await derouler('accueil');
    });
  },
  // ESSAI : un toucher devient-il un clic ? Un bouton témoin, puis les vrais boutons du site.
  async bouton() {
    const ecouter = () => js("window.__t = []; for (const t of ['touchstart', 'touchend', 'touchcancel', 'pointercancel', 'mouseover', 'mousedown', 'contextmenu', 'click']) addEventListener(t, (e) => __t.push(t + '@' + Math.round(performance.now()) + (e.defaultPrevented ? '!' : '')), true);");
    const essai = async (nom, chemin, selecteur, avant = '') => {
      await etape(nom, async () => {
        await aller(chemin);
        if (avant) await js(avant);
        await ecouter();
        for (let k = 1; k <= 3; k++) {
          await toucher(selecteur).catch((e) => console.log(nom, k, e.message.slice(0, 160)));
          await attendre(2500);
          const vu = await js("return window.__t ? __t.splice(0) : ['page changée : ' + location.pathname + location.search]");
          console.log(`${nom}, toucher ${k} →`, JSON.stringify(vu));
          releve.pages.push({ nom: `${nom}, toucher ${k}`, vu });
          if (vu[0]?.startsWith('page') || vu.some((x) => x.startsWith('click'))) break;
        }
      });
    };
    const temoin = "const b = document.createElement('button'); b.id = 'temoin'; b.textContent = 'témoin'; b.style.cssText = 'position:fixed;z-index:9999;left:80px;top:300px;width:240px;height:60px;font-size:20px;background:#fff;color:#000'; document.body.append(b);";
    await essai('témoin sur une image seule', '/tous-les-sites/', '#temoin', temoin);
    await essai('témoin dans l’expérience', '/experience/', '#temoin', temoin);
    await essai('Commencer l’expérience', '/experience/', '.entree__bouton');
    await essai('Suivant', '/experience/?depart', '.pas__bouton[data-pas="1"]');
    await essai('Commencer, sur l’accueil', '/', '.suite__bouton');
  },
  // l'expérience comme un visiteur : on touche « Commencer l'expérience », puis « Suivant » jusqu'au bout
  async visite() {
    const parti = () => js("return document.documentElement.classList.contains('parti') || !!document.querySelector('.parti')");
    await etape('visite', async () => {
      await aller('/experience/');
      await js("window.__touches = []; for (const t of ['touchstart', 'pointerdown', 'click']) addEventListener(t, (e) => { const p = e.touches?.[0] ?? e; __touches.push([t, Math.round(p.clientX), Math.round(p.clientY), e.target.className || e.target.tagName]); }, true);");
      const ou = await js("const r = document.querySelector('.entree__bouton').getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), decalage: [visualViewport.offsetTop, visualViewport.pageTop], barre: screen.height - innerHeight, dessus: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.className }");
      console.log('bouton', JSON.stringify(ou));
      const essais = {
        'toucher WebDriver': () => toucher('.entree__bouton'),
        'toucher par le doigt simulé': () => appel('POST', `${session}/actions`, { actions: [{ type: 'pointer', id: 'doigt', parameters: { pointerType: 'touch' }, actions: [{ type: 'pointerMove', duration: 0, x: ou.x, y: ou.y }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 80 }, { type: 'pointerUp', button: 0 }] }] }),
        'clic de la page': () => js("document.querySelector('.entree__bouton').click()"),
      };
      for (const [nom, geste] of Object.entries(essais)) {
        await geste().catch((e) => console.log(nom, ':', e.message.slice(0, 200)));
        await attendre(3000);
        const ok = await parti();
        console.log(nom, '→', ok ? 'parti' : 'rien', JSON.stringify(await js('return __touches.splice(0)')));
        releve.pages.push({ nom, parti: ok });
        if (ok) break;
      }
      for (let k = 1; k <= 9; k++) {
        await attendre(9000);
        photo(`visite-${k}`);
        await etat(`visite-${k}`);
        await js("document.querySelector('.pas__bouton[data-pas=\"1\"]').click()");
      }
    });
    // en venant de l'accueil, l'expérience part toute seule
    await etape('depart', async () => {
      await aller('/experience/?depart', 8000);
      console.log('depart →', await parti());
      photo('depart');
    });
  },
  async experience() {
    // chaque écran, directement au milieu
    for (const ecran of ['particules', 'smoothies', 'images', 'liquide', 'bandeau', 'tunnel', 'restaurant', 'bras', 'contact']) {
      await etape(ecran, async () => {
        await aller('/experience/?capture', 3000);
        await js('__xp.aller(arguments[0], 0.5)', ecran);
        await essayer(ecran, async () => {
          if (!(await js('return __xp.chapitres().find((c) => c.id === arguments[0]).pret', ecran))) throw new Error('charge encore');
        }, 10, 2000);
        await attendre(4000);
        photo(ecran);
        await etat(ecran);
      });
    }
  },
  async restaurant() {
    await etape('restaurant', async () => {
      await aller('/restaurant/');
      await etat('restaurant');
      await derouler('restaurant', 16);
    });
    // le film choisi est-il toujours celui des téléphones ?
    for (const visite of [2, 3, 4, 5]) {
      await etape(`restaurant-${visite}`, async () => {
        if (visite === 4) await aller('/contact/', 2000);
        await aller('/restaurant/', 3000);
        await etat(`restaurant-${visite}`);
      });
    }
  },
  async demos() {
    for (const site of ['forno-nero', 'givre', 'grain-noir', 'gros-bun', 'la-mie-du-lavoir', 'la-table-d-anselme', 'maison-braise', 'osteria-lucia', 'patatras', 'pulpe', 'shiosai']) {
      await etape(site, async () => {
        await aller(`/demos/${site}/`, 4000);
        photo(site);
        await etat(site);
      });
    }
  },
};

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
  if (session) await appel('DELETE', session, undefined, 15000).catch(() => {});
  pilote.kill();
}
process.exit(code);
