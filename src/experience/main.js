// L'expérience : une suite d'écrans (« chapitres ») qui se jouent sur place. Rien ne défile : on passe d'un écran à
// l'autre avec les deux boutons (ou les flèches du clavier), jamais avec la molette ni en glissant le doigt
// (Maximilien, 29 décembre). Un chef d'orchestre joue les passages d'un écran à l'autre à leur allure, s'arrête sur
// chaque écran, et avance tout seul là où le visiteur n'a rien à faire.
//
// Plans, du fond vers le visiteur : couleur de fond → éléments derrière la 3D → toile 3D (une seule pour toute
// la page) → éléments devant la 3D → cadre (logo, sortie, avancée, petit signe « à vous »).
import './style.css';
import { NeutralToneMapping, PMREMGenerator, SRGBColorSpace, WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { borner, suivre } from './outils.js';
import { geste } from './geste.js';
import { boutons } from './boutons.js';
import { chauffer } from '../chauffe.js';
import { particules } from './chapitres/particules.js';
import { smoothies } from './chapitres/smoothies.js';
import { images } from './chapitres/images.js';
import { liquide } from './chapitres/liquide.js';
import { bandeau } from './chapitres/bandeau.js';
import { tunnel } from './chapitres/tunnel.js';
import { restaurant } from './chapitres/restaurant.js';
import { bras } from './chapitres/bras.js';
import { contact } from './chapitres/contact.js';

const FABRIQUES = [particules, smoothies, images, liquide, bandeau, tunnel, restaurant, bras, contact];

// Allures, en écrans par seconde. Un chapitre peut donner les siennes (main : quand le visiteur pousse ;
// auto : quand la page avance seule).
const ALLURE = 1.1;
const ALLURE_AUTO = 0.45;
const RECUL = 2.6; // en remontant, rien n'est retenu
const ATTENTE = 2; // secondes d'arrêt forcé, la première fois qu'un écran est affiché en entier
const PRES = 0.004; // en écrans : « on y est »
// L'écran est là, même s'il finit de se poser : un appui sur « suivant » part de lui. (Avant, tant que la page n'était
// pas posée à PRES près, soit une bonne seconde, l'appui était avalé : il fallait appuyer deux fois. Maximilien, 2 janvier.)
const QUASI = 0.12;
const HATE = 1.9; // un appui pendant qu'un passage se joue : il se finit à cette allure (× l'allure permise ici)

const racine = document.documentElement;
const toile = document.querySelector('.toile');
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
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // en ligne, pas de contrôle des matières à leur premier dessin (il bloque la page)
  // Les ombres (la table du restaurant, le bras) : réglées ici, une fois pour toutes. Changé en cours de route, ce
  // réglage oblige le navigateur à réassembler toutes les matières déjà préparées, et la page se fige.
  renderer.shadowMap.enabled = true;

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
    /** Ce qu'un chapitre laisse au suivant (par exemple : où est le point final du texte, à l'écran). */
    partage: {},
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
  const arrets = []; // là où la page se pose : { p, attente, pause, vu, ch }
  let total = 0;
  chapitres.forEach((c, i) => {
    c.avance = c.avance ?? 0;
    c.debut = i === 0 ? 0 : total - c.avance;
    c.fin = c.debut + c.duree;
    total = c.fin;
    c.actif = false;
    c.pret = !c.charger;
    c.elements = ctx.tous(`[data-ch="${c.id}"]`);
    for (const a of c.arrets ?? []) arrets.push({ attente: ATTENTE, pause: Infinity, ...a, p: c.debut + c.duree * a.t, ch: c, vu: false, arrivee: null });
  });
  arrets.sort((a, b) => a.p - b.p);
  // la page finit sur le dernier arrêt
  const longueur = arrets.length ? arrets[arrets.length - 1].p : total;

  function cadrer() {
    const l = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, tactile ? 1.75 : 2);
    Object.assign(ctx.taille, { l, h, aspect: l / h, dpr });
    renderer.setPixelRatio(dpr);
    renderer.setSize(l, h, false);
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
      // puis ses images et ses matières partent vers la carte graphique, à petits pas : quand on arrivera à cet
      // écran, tout sera prêt, et la page ne se figera pas (voir ../chauffe.js)
      .then(async () => {
        for (const [scene, camera, cible = null] of c.scenes?.() ?? []) await chauffer(renderer, scene, camera, { cibles: [cible] });
        c.chaud = true;
      })
      .catch((e) => console.error(`chapitre ${c.id}`, e));
  }

  // Sur téléphone, on ne prépare que l'écran où l'on est et les deux suivants : tout charger d'un coup dès le départ
  // demandait plus de mémoire que Safari n'en laisse à une page (elle était fermée puis rechargée, en boucle).
  const AVANCE = tactile ? 2 : Infinity;
  function prevoir(i) {
    for (let k = Math.max(0, i); k < chapitres.length && k <= i + AVANCE; k++) charger(chapitres[k]);
  }

  // --- Le petit signe « à vous » (souris, doigt) ------------------------------------------------------------
  const signe = geste(ctx.el('.geste'), tactile);
  const pas = boutons(ctx.el('.cadre'), { precedent: () => sauter(-1, true), suivant: () => sauter(1, true) });

  // --- Souris ---------------------------------------------------------------------------------------------------
  const s = ctx.souris;
  let dernierePose = -10; // dernière fois que la souris a bougé
  let sx = 0;
  let sy = 0;
  function poser(x, y) {
    if (s.la) signe.bouge(Math.hypot(x - s.x, y - s.y), s.bas);
    s.x = x;
    s.y = y;
    s.la = true;
    s.auto = false;
    dernierePose = ctx.temps;
  }
  window.addEventListener('pointermove', (e) => poser(e.clientX, e.clientY), { passive: true });
  window.addEventListener('pointerdown', (e) => ((s.bas = true), poser(e.clientX, e.clientY)), { passive: true });
  window.addEventListener('pointerup', () => (s.bas = false), { passive: true });
  window.addEventListener('pointercancel', () => (s.bas = false), { passive: true });
  document.addEventListener('pointerleave', () => (s.la = false));

  // --- Le chef d'orchestre ------------------------------------------------------------------------------------
  let parti = false;
  let conduite = !capture; // dans les captures sans interface, la page va où on lui dit, sans arrêt ni pilote
  let P = 0; // avancée affichée, en écrans
  let but = 0; // là où elle va
  let vit = 0;
  let sens = 1;
  let pilote = false; // la page avance seule
  let dernierePoussee = -10;
  let tenu = 0; // jusqu'à quand on ne peut pas descendre
  let hate = false; // « suivant » pressé en plein passage : il se finit plus vite
  let enAttente = false; // « suivant » demandé alors que l'écran d'après n'a pas fini de charger : on part dès qu'il est prêt
  let ici = null; // l'arrêt où l'on est posé
  let depuisIci = 0;

  /** D'un arrêt au suivant (d = 1) ou au précédent (d = -1). expres : par un bouton, et non par le clavier. */
  function sauter(d, expres = false) {
    if (!parti) return;
    // (un bouton « suivant » est un geste voulu : il passe même pendant la retenue de la première visite)
    if (d > 0 && conduite && !reduit && ctx.temps < tenu && !expres) return;
    if (d > 0 && expres && conduite && !reduit) {
      if (but > P + QUASI) {
        // un passage est en train de se jouer : l'appui le presse, au lieu de ne rien faire (et sans sauter un écran)
        hate = true;
        pilote = false;
        dernierePoussee = ctx.temps;
        return;
      }
      // l'écran où l'on arrive, ou où l'on est posé, est vu : on part de lui
      for (const x of arrets) if (x.p <= Math.max(P, but) + PRES) x.vu = true;
    }
    if (expres) for (const x of arrets) if (Math.abs(x.p - P) < PRES) x.vu = true;
    hate = false;
    // « précédent » alors que la page vient de repartir toute seule : l'écran qu'on quittait à peine compte encore
    // comme celui où l'on est, sinon l'appui ne fait qu'y ramener et semble n'avoir rien fait
    let depuis = Math.min(P, but);
    if (d < 0 && pilote && but > P) {
      const quitte = [...arrets].reverse().find((x) => x.p <= P + PRES);
      if (quitte && P - quitte.p < (but - quitte.p) / 3) depuis = quitte.p;
    }
    const a = d > 0 ? arrets.find((x) => x.p > Math.max(P, but) + PRES) : [...arrets].reverse().find((x) => x.p < depuis - PRES);
    // l'écran d'après charge encore (téléphone, réseau lent) : on attend qu'il soit prêt plutôt que d'y arriver vide
    enAttente = d > 0 && !!a && !a.ch.pret;
    if (enAttente) return;
    but = a ? a.p : d > 0 ? longueur : 0;
    sens = d;
    pilote = false;
    dernierePoussee = ctx.temps;
  }

  // La molette et le doigt ne font plus avancer la page. On les écoute quand même : la molette pour que rien ne
  // bouge sous l'expérience, le doigt parce que deux écrans le suivent (les photos, la goutte). Un visiteur qui
  // essaie de défiler voit le bouton « suivant » s'allumer : c'est par là.
  let tRappel = -10;
  const rappeler = () => {
    if (!parti || ctx.temps - tRappel < 1.2) return;
    tRappel = ctx.temps;
    pas.rappel();
  };
  window.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) return; // zoom du navigateur
      e.preventDefault();
      if (Math.abs(e.deltaY) > 4) rappeler();
    },
    { passive: false },
  );
  let doigt = null;
  window.addEventListener('touchstart', (e) => (doigt = { y: e.touches[0].clientY }), { passive: true });
  window.addEventListener(
    'touchmove',
    (e) => {
      const t = e.touches[0];
      poser(t.clientX, t.clientY);
      // un grand geste vers le haut, là où l'écran n'attend pas le doigt : il cherche à défiler
      if (doigt && doigt.y - t.clientY > 90 && !courant?.souris) {
        doigt = null;
        rappeler();
      }
    },
    { passive: true },
  );
  const lever = () => (doigt = null);
  window.addEventListener('touchend', lever, { passive: true });
  window.addEventListener('touchcancel', lever, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (e.target.closest?.('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!parti) return;
    const espace = e.key === ' ' || e.key === 'Spacebar';
    if (espace && e.target.closest?.('button, a')) return; // la barre d'espace active un bouton
    if (['ArrowDown', 'PageDown'].includes(e.key) || (espace && !e.shiftKey)) (sauter(1), pas.touche(1));
    else if (['ArrowUp', 'PageUp'].includes(e.key) || (espace && e.shiftKey)) (sauter(-1), pas.touche(-1));
    else if (e.key === 'Home') {
      but = 0;
      pilote = false;
      sens = -1;
      dernierePoussee = ctx.temps;
    } else if (e.key === 'End') sauter(1);
    else return;
    e.preventDefault();
  });

  /** Les allures permises ici : la plus lente de celles que demandent les chapitres à l'écran. */
  function allures() {
    let main = ALLURE;
    let auto = ALLURE_AUTO;
    for (const c of chapitres) {
      if (!c.actif || !c.allure) continue;
      const a = c.allure(borner((P - c.debut) / c.duree));
      if (!a) continue;
      main = Math.min(main, a.main ?? ALLURE);
      auto = Math.min(auto, a.auto ?? ALLURE_AUTO);
    }
    return [main, Math.min(auto, main)];
  }

  function conduire(dt) {
    const t = ctx.temps;
    if (enAttente && arrets.find((x) => x.p > Math.max(P, but) + PRES)?.ch.pret !== false) sauter(1, true);
    if (!conduite || reduit) {
      // pas de chef d'orchestre : l'avancée va droit là où on l'envoie
      but = borner(but, 0, longueur);
      P = Math.abs(but - P) < 1e-4 ? but : suivre(P, but, reduit ? 40 : 8, dt);
      for (const a of arrets) if (a.p <= P + PRES) a.vu = true;
      ici = arrets.find((a) => Math.abs(P - a.p) < PRES) ?? null;
      return;
    }

    // la porte : le prochain arrêt où l'on ne s'est encore jamais posé. On ne la passe pas sans s'y arrêter.
    const porte = arrets.find((a) => !a.vu && a.p >= P - PRES);
    but = borner(but, 0, longueur);
    if (porte) but = Math.min(but, porte.p);
    if (!pilote) but = borner(but, P - 3, P + 1.1); // la poussée ne prend jamais trop d'avance sur l'image
    if (porte) {
      if (porte.arrivee == null && Math.abs(P - porte.p) < PRES) {
        porte.arrivee = t;
        tenu = t + porte.attente;
      } else if (porte.arrivee != null && P < porte.p - 0.05) porte.arrivee = null; // reparti en arrière avant la fin
      if (porte.arrivee != null && t >= porte.arrivee + porte.attente) porte.vu = true;
    }

    // le pilote : il termine un passage commencé, et quitte tout seul les arrêts qui le demandent
    const la = arrets.find((a) => Math.abs(P - a.p) < PRES) ?? null;
    if (la !== ici) {
      ici = la;
      depuisIci = t;
    }
    const suivant = arrets.find((a) => a.p > P + PRES);
    const precedent = [...arrets].reverse().find((a) => a.p < P - PRES);
    if (ici) {
      if (ici.vu && Number.isFinite(ici.pause) && suivant?.ch.pret && Math.abs(but - ici.p) < PRES) {
        const calme = t - Math.max(dernierePoussee, depuisIci, (ici.arrivee ?? 0) + ici.attente, ici.souris ? dernierePose : 0);
        if (calme > ici.pause) {
          but = suivant.p;
          pilote = true;
          sens = 1;
        }
      }
    } else if (t - dernierePoussee > 0.45 && Math.abs(but - P) < 0.03) {
      const dest = sens < 0 && precedent ? precedent : suivant;
      if (dest) {
        but = dest.p;
        pilote = true;
      }
    }

    const [main, auto] = allures();
    const plafond = hate ? main * HATE : pilote ? auto : main;
    const vise = borner((but - P) * (hate ? 7 : 5), -RECUL, plafond);
    vit = suivre(vit, vise, hate ? 14 : 9, dt);
    let np = P + vit * dt;
    if ((but - P) * (but - np) <= 0 || Math.abs(but - np) < 1.5e-3) {
      np = but;
      vit = 0;
      hate = false;
    }
    P = np;
  }

  // --- Départ -----------------------------------------------------------------------------------------------
  function partir() {
    if (parti) return;
    parti = true;
    racine.classList.remove('verrou');
    racine.classList.add('parti');
    prevoir(0);
    dernierePoussee = -10; // le pilote emmène tout de suite vers le premier écran
  }
  document.querySelector('.entree__bouton').addEventListener('click', () => partir());
  // Venu de l'accueil, où l'on a déjà cliqué sur « Commencer l'expérience » : pas de second bouton. L'accueil s'est
  // fondu au noir, cette page s'ouvre noire (classe « direct », posée dans index.html avant le premier dessin), et dès
  // que les points sont prêts ils jaillissent du milieu de l'écran. (Avant : écran noir, le bouton revenait, puis il
  // éclatait. Maximilien, 2 janvier.)
  const direct = racine.classList.contains('direct');
  ctx.direct = direct;
  if (direct) history.replaceState(null, '', location.pathname);
  function partirDirect() {
    if (parti || !chapitres[0].pret) return;
    P = but = chapitres[0].debut + chapitres[0].duree * (chapitres[0].direct ?? 0);
    partir();
  }

  // --- Boucle -------------------------------------------------------------------------------------------------
  let t0 = 0;
  let courant = null;
  let sale = false;
  let montres = false; // les boutons « précédent » et « suivant » sont là
  function image(ms) {
    const t = ms / 1000;
    ctx.dt = Math.min(0.05, Math.max(0.001, t - t0));
    t0 = t;
    ctx.temps = t;

    const avant = P;
    if (direct && !parti) partirDirect();
    if (parti) conduire(ctx.dt);
    ctx.avancee = P;
    ctx.vitesse = suivre(ctx.vitesse, (P - avant) / ctx.dt, 12, ctx.dt);

    // souris : vitesse, et promenade automatique quand personne ne la bouge
    const veutSouris = courant?.souris;
    if (veutSouris && (tactile || !s.la || t - dernierePose > 4)) {
      if (t - dernierePose > (tactile ? 1.6 : 4)) {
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
          if (parti) prevoir(chapitres.indexOf(c));
          else charger(c);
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
    }
    let tc = 0;
    if (courant) {
      tc = borner((P - courant.debut) / courant.duree);
      // le cadre s'écrit en clair sur les écrans sombres, en noir sur les écrans clairs (un écran peut changer en route)
      const theme = typeof courant.theme === 'function' ? courant.theme(tc) : (courant.theme ?? 'sombre');
      if (racine.dataset.theme !== theme) racine.dataset.theme = theme;
    }
    jauge.style.transform = `scaleX(${borner(P / longueur).toFixed(4)})`;

    // le signe : ce que le chapitre demande au visiteur (bouger la souris, attraper le robot)
    let demande = parti && courant?.pret ? (courant.geste?.(tc) ?? null) : null;
    if (demande) demande = { ...demande, cle: `${courant.id}:${demande.type}` };
    signe.maj(demande);

    // les boutons « précédent » et « suivant ». « invite » : la page est posée et attend le visiteur, le bouton
    // « suivant » le lui dit (bien plus fort tant qu'il ne s'en est jamais servi).
    if (parti) {
      const i = arrets.filter((a) => a.p <= P + PRES).length;
      const fin = P >= longueur - PRES;
      const pose = !!ici && ici.vu && !fin && Math.abs(but - ici.p) < PRES && !Number.isFinite(ici.pause);
      const calme = pose ? t - Math.max(dernierePoussee, depuisIci, (ici.arrivee ?? 0) + ici.attente) : 0;
      // ils ne paraissent qu'une fois le premier écran posé et sa phrase écrite : plus tôt, ils surgissaient au milieu
      // des points en vol (Maximilien, 2 janvier)
      if (!montres && arrets.length && (P > arrets[0].p + PRES || (ici === arrets[0] && (arrets[0].ch.lu?.() ?? true)) || capture || reduit)) montres = true;
      pas.maj({ i, debut: !arrets.length || P <= arrets[0].p + PRES, fin, invite: pose && calme > 0.6, attend: enAttente, montre: montres });
    }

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
    partir();
    window.__xp = {
      chapitres: () => chapitres.map((c) => ({ id: c.id, debut: c.debut, duree: c.duree, pret: c.pret, chaud: !!c.chaud })),
      arrets: () => arrets.map((a) => ({ ch: a.ch.id, p: a.p, t: a.t, attente: a.attente, pause: a.pause, vu: a.vu })),
      /** Va d'un coup à un endroit d'un chapitre (t de 0 à 1). */
      aller(id, t = 0.5) {
        const c = chapitres.find((x) => x.id === id);
        P = but = c.debut + c.duree * t;
        vit = 0;
        pilote = false;
        dernierePoussee = ctx.temps;
        for (const a of arrets) a.vu = a.p < P - PRES;
      },
      /** Rend la main au chef d'orchestre (arrêts, pilote), pour l'essayer. */
      conduire(oui = true) {
        conduite = oui;
        dernierePoussee = ctx.temps;
      },
      souris(nx, ny) {
        poser((nx * 0.5 + 0.5) * ctx.taille.l, (0.5 - ny * 0.5) * ctx.taille.h);
      },
      etat: () => ({ P, but, longueur, pilote, tenu: Math.max(0, tenu - ctx.temps), ici: ici ? ici.p : null, courant: courant?.id, prets: chapitres.filter((c) => c.pret).map((c) => c.id) }),
      ctx,
    };
  }
}
