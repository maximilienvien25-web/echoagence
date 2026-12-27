// Givre : le mot qui fond au défilement, l'en-tête qui prend la couleur de la section, les coulures qui s'allongent,
// l'état « ouvert / fermé » du jour, et le chargement différé des deux cornets en 3D.
import { monterComposer } from './composer.js';

const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const borner = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const racine = document.documentElement;

/* ── Le mot fond : l'axe YEAR de Climate Crisis va de 1979 (gelé) à 2050 (fondu) ── */
const GEL = 1979;
const FONTE = 2050;
const tete = document.querySelector('.tete');
const fontes = [...document.querySelectorAll('[data-fonte]')].map((el) => ({ el, role: el.dataset.fonte, an: 0 }));
const coulures = [...document.querySelectorAll('.coulure')];
const sections = [...document.querySelectorAll('main > section, .pied')];
const pouce = document.querySelector('[data-pouce]');
const composer = document.querySelector('#composer');
const pied = document.querySelector('.pied');

function fixer(f, an) {
  an = Math.round(an);
  if (an === f.an) return;
  f.an = an;
  f.el.style.setProperty('--annee', an);
}

let demande = 0;
function lire() {
  demande = 0;
  const y = window.scrollY;
  const h = window.innerHeight;
  const course = racine.scrollHeight - h;
  const p = course > 0 ? borner(y / course) : 0;

  if (!calme) {
    for (const f of fontes) {
      if (f.role === 'page') fixer(f, GEL + (FONTE - GEL) * p);
      else if (f.role === 'heros') fixer(f, GEL + 50 * borner(y / (h * 0.85)));
      else if (f.role === 'titre') fixer(f, 1988 + 30 * p);
      else if (f.role === 'pied') {
        // dans le pied, le mot finit de fondre sous les yeux
        const haut = f.el.getBoundingClientRect().top;
        fixer(f, 2022 + (FONTE - 2022) * borner((h - haut) / (h * 0.55)));
      }
    }
    for (const c of coulures) {
      const haut = c.getBoundingClientRect().top;
      if (haut > h * 1.2 || haut < -h) continue;
      const q = borner((h - haut) / (h * 0.7));
      c.style.setProperty('--coule', (0.4 + 0.6 * q * (2 - q)).toFixed(3));
    }
  }

  // l'en-tête prend la couleur de la section qu'il survole
  const ligne = tete.offsetHeight / 2;
  for (const s of sections) {
    const r = s.getBoundingClientRect();
    if (r.top <= ligne && r.bottom > ligne) {
      if (tete.dataset.fond !== s.dataset.fond) tete.dataset.fond = s.dataset.fond;
      break;
    }
  }
  tete.classList.toggle('tete--defile', y > h * 0.42);

  // la barre du pouce se range là où la section a déjà son bouton (le cornet à composer, le pied)
  if (pouce) {
    for (const s of sections) {
      const r = s.getBoundingClientRect();
      if (r.top <= h - 36 && r.bottom > h - 36) {
        if (pouce.dataset.fond !== s.dataset.fond) pouce.dataset.fond = s.dataset.fond;
        break;
      }
    }
    const rc = composer.getBoundingClientRect();
    const rp = pied.getBoundingClientRect();
    pouce.classList.toggle('pouce--range', (rc.top < h * 0.6 && rc.bottom > h * 0.5) || rp.top < h * 0.75);
  }
}
const demander = () => (demande ||= requestAnimationFrame(lire));
window.addEventListener('scroll', demander, { passive: true });
window.addEventListener('resize', demander);
lire();

/* ── Ouvert ou fermé, là, maintenant (heure de Paris). ?jour=2027-07-14T16:30 pour essayer un autre moment ── */
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
/** Les horaires d'un jour (minutes depuis minuit), ou rien si la boutique est fermée ce jour-là. */
function horaires(mois, jourSemaine) {
  if (mois === 7 || mois === 8) return [11 * 60, 23 * 60 + 30];
  if (mois >= 3 && mois <= 10) return jourSemaine >= 3 || jourSemaine === 0 ? [12 * 60, 19 * 60 + 30] : null;
  return null;
}
const heure = (m) => `${Math.floor(m / 60)}\u00a0h${m % 60 ? `\u00a0${String(m % 60).padStart(2, '0')}` : ''}`;

function maintenantAParis() {
  const force = new URLSearchParams(location.search).get('jour')?.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);
  if (force) return { a: +force[1], m: +force[2], j: +force[3], minutes: +(force[4] ?? 15) * 60 + +(force[5] ?? 0) };
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { a: +p.year, m: +p.month, j: +p.day, minutes: +p.hour * 60 + +p.minute };
}

function direEtat() {
  const boite = document.querySelector('[data-etat]');
  const texte = document.querySelector('[data-etat-texte]');
  if (!boite || !texte) return;
  const t = maintenantAParis();
  // le calendrier se compte en jours pleins, à midi, pour ne pas dépendre du fuseau de l'appareil
  const jour = (k) => {
    const d = new Date(Date.UTC(t.a, t.m - 1, t.j + k, 12));
    return { mois: d.getUTCMonth() + 1, date: d.getUTCDate(), semaine: d.getUTCDay() };
  };
  const auj = jour(0);
  const h = horaires(auj.mois, auj.semaine);
  if (h && t.minutes >= h[0] && t.minutes < h[1]) {
    boite.dataset.etat = 'ouvert';
    texte.textContent = `Ouvert aujourd’hui jusqu’à ${heure(h[1])}`;
    return;
  }
  boite.dataset.etat = 'ferme';
  if (h && t.minutes < h[0]) {
    texte.textContent = `Aujourd’hui, on ouvre à ${heure(h[0])}`;
    return;
  }
  for (let k = 1; k < 200; k++) {
    const d = jour(k);
    const hd = horaires(d.mois, d.semaine);
    if (!hd) continue;
    if (k === 1) texte.textContent = `Fermé pour ce soir, on rouvre demain à ${heure(hd[0])}`;
    else if (k < 7) texte.textContent = `Fermé aujourd’hui, on rouvre ${JOURS[d.semaine]} à ${heure(hd[0])}`;
    else texte.textContent = `On hiberne. Réouverture le ${JOURS[d.semaine]} ${d.date === 1 ? '1er' : d.date} ${MOIS[d.mois - 1]}.`;
    return;
  }
}
direEtat();

/* ── Le cornet à composer : l'état et les boutons marchent tout de suite, la 3D vient après ── */
const atelier = monterComposer(composer, { calme });
new IntersectionObserver(
  (entrees, veille) => {
    if (!entrees.some((e) => e.isIntersecting)) return;
    atelier.entrer();
    veille.disconnect();
  },
  { threshold: 0.3 },
).observe(composer.querySelector('.composer__scene'));

/* ── La 3D, après le premier affichage. Sans WebGL, les cornets dessinés restent en place. ── */
function webglPossible() {
  try {
    const essai = document.createElement('canvas');
    return Boolean(essai.getContext('webgl2') || essai.getContext('webgl'));
  } catch {
    return false;
  }
}

async function allumer(scene, options, ensuite) {
  const toile = scene.querySelector('.scene__toile');
  try {
    const { creerCornet } = await import('./cornet.js');
    const cornet = await creerCornet(toile, { calme, ...options });
    scene.classList.add('scene--3d');
    ensuite(cornet);
  } catch (erreur) {
    console.warn('Givre : cornet en 3D indisponible, le dessin reste en place.', erreur);
  }
}

function lancer3d() {
  if (!webglPossible() || new URLSearchParams(location.search).has('sans3d')) return;
  const sceneHeros = document.querySelector('[data-scene="heros"]');
  allumer(sceneHeros, { cadreMini: 1 }, (cornet) => cornet.poser([{ cle: 'heros', couleur: '#ff7096' }]));

  const sceneComposer = document.querySelector('[data-scene="composer"]');
  new IntersectionObserver(
    (entrees, veille) => {
      if (!entrees.some((e) => e.isIntersecting)) return;
      veille.disconnect();
      allumer(sceneComposer, { cadreMini: 2, surTouche: (cle) => atelier.monter(cle) }, (cornet) => atelier.brancher(cornet));
    },
    { rootMargin: '120% 0px' },
  ).observe(sceneComposer);
}
if (document.readyState === 'complete') setTimeout(lancer3d, 60);
else window.addEventListener('load', () => setTimeout(lancer3d, 60), { once: true });
