// L'expérience : une seule longue page. Rien ne défile vraiment : la hauteur de la page ne sert qu'à mesurer
// où en est le visiteur, et chaque écran (« chapitre ») se joue sur place, piloté par cette avancée.
//
// Plans, du fond vers le visiteur : couleur de fond → éléments derrière la 3D → toile 3D (une seule pour toute
// la page) → éléments devant la 3D → cadre (logo, légende, avancée).
import './style.css';
import { NeutralToneMapping, PMREMGenerator, SRGBColorSpace, WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { borner, suivre } from './outils.js';
import { particules } from './chapitres/particules.js';
import { smoothies } from './chapitres/smoothies.js';
import { images } from './chapitres/images.js';
import { lecture } from './chapitres/lecture.js';
import { liquide } from './chapitres/liquide.js';
import { bandeau } from './chapitres/bandeau.js';
import { tunnel } from './chapitres/tunnel.js';
import { trait } from './chapitres/trait.js';
import { restaurant } from './chapitres/restaurant.js';
import { bras } from './chapitres/bras.js';
import { contact } from './chapitres/contact.js';

const FABRIQUES = [particules, smoothies, images, lecture, liquide, bandeau, tunnel, trait, restaurant, bras, contact];
const RYTHME = 1; // multiplie la longueur de tous les chapitres

const racine = document.documentElement;
const toile = document.querySelector('.toile');
const piste = document.querySelector('.piste');
const legende = document.querySelector('.cadre__legende');
const jauge = document.querySelector('.cadre__jauge i');
const capture = new URLSearchParams(location.search).has('capture');
const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const tactile = window.matchMedia('(hover: none), (pointer: coarse)').matches;

function webgl() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

if (!webgl()) {
  racine.classList.add('sans-3d');
} else {
  demarrerPage();
}

function demarrerPage() {
  const renderer = new WebGLRenderer({ canvas: toile, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping; // les couleurs des objets restent franches
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;

  let environnement = null;
  const ctx = {
    renderer,
    racine,
    taille: { l: 1, h: 1, aspect: 1, dpr: 1 },
    // souris : en pixels (x, y), puis de -1 à 1 (nx vers la droite, ny vers le haut) ; « auto » : c'est la page qui
    // la promène (écran tactile, ou visiteur immobile)
    souris: { x: 0, y: 0, nx: 0, ny: 0, vx: 0, vy: 0, la: false, bas: false, auto: false },
    temps: 0,
    dt: 0.016,
    avancee: 0, // en écrans
    vitesse: 0, // en écrans par seconde
    tactile,
    reduit,
    capture,
    /** Un éclairage de studio, pour les reflets des objets (calculé une seule fois). */
    environnement() {
      if (!environnement) {
        const p = new PMREMGenerator(renderer);
        environnement = p.fromScene(new RoomEnvironment(), 0.04).texture;
        p.dispose();
      }
      return environnement;
    },
    el: (sel) => document.querySelector(sel),
    tous: (sel) => [...document.querySelectorAll(sel)],
  };

  // --- Chapitres ---------------------------------------------------------------------------------------------
  const chapitres = FABRIQUES.map((f) => f(ctx));
  let total = 0;
  chapitres.forEach((c, i) => {
    c.duree *= RYTHME;
    c.avance = (c.avance ?? 0) * RYTHME;
    c.debut = i === 0 ? 0 : total - c.avance;
    c.fin = c.debut + c.duree;
    total = c.fin;
    c.actif = false;
    c.pret = !c.charger;
    c.elements = ctx.tous(`[data-ch="${c.id}"]`);
  });
  // le dernier chapitre s'arrête une fois entré : la page finit là
  const longueur = total;

  let H = window.innerHeight;
  function cadrer() {
    const l = window.innerWidth;
    const h = window.innerHeight;
    if (Math.abs(l - ctx.taille.l) > 1 || !ctx.taille.h) H = h; // la barre du navigateur qui se replie ne change pas la mesure
    const dpr = Math.min(window.devicePixelRatio || 1, tactile ? 1.75 : 2);
    Object.assign(ctx.taille, { l, h, aspect: l / h, dpr });
    renderer.setPixelRatio(dpr);
    renderer.setSize(l, h, false);
    piste.style.height = `${Math.round(longueur * H + h)}px`;
    for (const c of chapitres) c.redim?.();
  }

  // --- Chargement : chaque chapitre prépare ses images et ses objets en avance, l'un après l'autre -----------
  let file = Promise.resolve();
  function charger(c) {
    if (c.pret || c.enCharge) return;
    c.enCharge = true;
    file = file
      .then(() => c.charger())
      .then(() => {
        c.pret = true;
        c.redim?.();
      })
      .catch((e) => console.error(`chapitre ${c.id}`, e));
  }

  // --- Souris ---------------------------------------------------------------------------------------------------
  const s = ctx.souris;
  let dernierGeste = -10;
  let sx = 0;
  let sy = 0;
  function poser(x, y) {
    s.x = x;
    s.y = y;
    s.la = true;
    s.auto = false;
    dernierGeste = ctx.temps;
  }
  window.addEventListener('pointermove', (e) => poser(e.clientX, e.clientY), { passive: true });
  window.addEventListener('pointerdown', (e) => ((s.bas = true), poser(e.clientX, e.clientY)), { passive: true });
  window.addEventListener('pointerup', () => (s.bas = false), { passive: true });
  window.addEventListener('pointercancel', () => (s.bas = false), { passive: true });
  // au doigt, le défilement coupe les « pointermove » : on suit le doigt autrement
  window.addEventListener('touchmove', (e) => poser(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  document.addEventListener('pointerleave', () => (s.la = false));

  // --- Départ -----------------------------------------------------------------------------------------------
  let parti = false;
  function partir(doux = true) {
    if (parti) return;
    parti = true;
    racine.classList.remove('verrou');
    racine.classList.add('parti');
    chapitres.forEach(charger);
    if (doux) window.scrollTo({ top: H * 0.3, behavior: reduit ? 'auto' : 'smooth' });
  }
  document.querySelector('.entree__bouton').addEventListener('click', () => partir());
  window.scrollTo(0, 0);
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  // --- Boucle -------------------------------------------------------------------------------------------------
  let t0 = 0;
  let P = 0; // avancée adoucie, en écrans
  let courant = null;
  let sale = false;
  function image(ms) {
    const t = ms / 1000;
    ctx.dt = Math.min(0.05, Math.max(0.001, t - t0));
    t0 = t;
    ctx.temps = t;

    const cible = parti ? borner(window.scrollY / H, 0, longueur) : 0;
    const avant = P;
    P = Math.abs(cible - P) < 1e-4 ? cible : suivre(P, cible, reduit ? 40 : 8, ctx.dt);
    ctx.avancee = P;
    ctx.vitesse = suivre(ctx.vitesse, (P - avant) / ctx.dt, 12, ctx.dt);

    // souris : vitesse, et promenade automatique quand personne ne la bouge
    const veutSouris = courant?.souris;
    if (veutSouris && (tactile || !s.la || t - dernierGeste > 4)) {
      if (t - dernierGeste > (tactile ? 1.6 : 4)) {
        const [ax, ay] = courant.fantome ? courant.fantome(t) : [0.55 * Math.sin(t * 0.7), 0.4 * Math.sin(t * 0.93 + 1)];
        s.auto = true;
        s.x = (ax * 0.5 + 0.5) * ctx.taille.l;
        s.y = (0.5 - ay * 0.5) * ctx.taille.h;
      }
    } else if (s.auto && !veutSouris) s.auto = false;
    s.vx = (s.x - sx) / ctx.dt;
    s.vy = (s.y - sy) / ctx.dt;
    sx = s.x;
    sy = s.y;
    s.nx = (s.x / ctx.taille.l) * 2 - 1;
    s.ny = 1 - (s.y / ctx.taille.h) * 2;

    // chapitres à l'écran
    let devant = null;
    for (const c of chapitres) {
      const dernier = c === chapitres[chapitres.length - 1];
      const actif = P >= c.debut - 1e-3 && (dernier || P <= c.fin + 1e-3);
      if (actif !== c.actif) {
        c.actif = actif;
        for (const e of c.elements) e.toggleAttribute('data-actif', actif);
        if (actif) {
          charger(c);
          c.entrer?.();
        } else c.sortir?.();
      }
      if (actif) {
        const tc = borner((P - c.debut) / c.duree);
        if (c.pret) c.maj(tc);
        // devient le chapitre « courant » une fois sa transition d'arrivée à moitié faite
        if (P >= c.debut + c.avance * 0.55) devant = c;
      }
    }
    if (devant && devant !== courant) {
      courant = devant;
      racine.dataset.chapitre = courant.id;
      legende.textContent = courant.nom ?? '';
    }
    if (courant) {
      // le cadre s'écrit en clair sur les écrans sombres, en noir sur les écrans clairs (un écran peut changer en route)
      const theme = typeof courant.theme === 'function' ? courant.theme(borner((P - courant.debut) / courant.duree)) : (courant.theme ?? 'sombre');
      if (racine.dataset.theme !== theme) racine.dataset.theme = theme;
    }
    jauge.style.transform = `scaleX(${borner(P / longueur).toFixed(4)})`;

    // dessin : chaque chapitre à l'écran dessine sa scène par-dessus la précédente
    const scenes = chapitres.filter((c) => c.actif && c.pret && c.rendre);
    if (scenes.length || sale) {
      renderer.setRenderTarget(null);
      renderer.clear();
      for (const c of scenes) {
        renderer.clearDepth();
        c.rendre(renderer);
      }
      sale = scenes.length > 0;
    }
    requestAnimationFrame(image);
  }

  cadrer();
  window.addEventListener('resize', cadrer);
  charger(chapitres[0]);
  requestAnimationFrame(image);
  racine.classList.add('pret');

  if (capture) {
    // contrôle sans interface (scripts/experience-captures.mjs)
    partir(false);
    window.__xp = {
      chapitres: () => chapitres.map((c) => ({ id: c.id, debut: c.debut, duree: c.duree, pret: c.pret })),
      /** Va d'un coup à un endroit d'un chapitre (t de 0 à 1). */
      aller(id, t = 0.5) {
        const c = chapitres.find((x) => x.id === id);
        const p = c.debut + c.duree * t;
        window.scrollTo(0, p * H);
        P = p;
      },
      souris(nx, ny) {
        poser((nx * 0.5 + 0.5) * ctx.taille.l, (0.5 - ny * 0.5) * ctx.taille.h);
      },
      etat: () => ({ P, longueur, courant: courant?.id, prets: chapitres.filter((c) => c.pret).map((c) => c.id) }),
      ctx,
    };
  }
}
