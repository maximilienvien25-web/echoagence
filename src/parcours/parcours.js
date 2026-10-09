// Le parcours des réalisations, piloté par le défilement (une seule timeline GSAP, scrub).
//
//   1. la rue monte par le bas, les formes de l'accueil tombent dessus ;
//      on longe la rue jusqu'à la vitrine du site 01, qui défile ;
//   2. on recule : la rue était la page d'un livre pop-up posé sur un bureau, les façades se dressent ;
//      la page tourne (les façades se replient) : double page du site 02 (ordinateur, puis téléphone) ;
//   3. on glisse sur le bureau jusqu'à l'atelier : croquis, couleurs, puis le site 03 en ligne ;
//   4. on plonge dans l'écran, neige, on ressort par une télé : « Votre site ici » ;
//      ses carrés forment le bouton Réserver de la fin de page (scene/desintegration.js).
//
// La caméra : un point du monde (x, y) au centre de l'écran, un zoom z = ln(échelle), une inclinaison rx.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reglages } from '../config/reglages.js';
import { etat } from '../etat.js';
import { ligneDe, siteDe } from '../data/sites.js';
import { construireMonde, PAGE } from './monde.js';
import { dessinerVotreSite } from './votre-site.js';
import './parcours.css';

const borner = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lisse = (a, b, v) => {
  const t = borner((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const deux = (n) => String(n).padStart(2, '0');

// Repères de la timeline (unités arbitraires, réparties sur parcours.longueurVh de défilement)
const T = {
  rueA: 0, // vers la boutique de gauche
  rueP: 45, // on longe la rue jusqu'à la boutique 01
  vitrine: 95, // on s'approche de la vitrine
  defilVitrine: 140,
  recul: 230, // on recule : toute la page
  livre: 280, // le livre, incliné ; les façades se dressent
  tourne: 380, // la page tourne
  verso: 470, // site 02, ordinateur
  defilVerso: 520,
  telLivre: 580, // site 02, téléphone
  atelier: 660, // on glisse sur le bureau
  objets: 690,
  navigateur: 820, // site 03 en ligne
  defilNavigateur: 865,
  plongee: 925, // on plonge dans l'écran
  neige: 945,
  salon: 965, // on ressort par la télé
  desagregation: 1050, // « Votre site ici » se désagrège (horloge F)
  fin: 1100,
};

// Légende en bas à gauche : quel site, et quand
const PLAGES = [
  { de: T.rueA, a: T.recul + 30, scene: 'rue', numero: 1 },
  { de: T.verso, a: T.atelier, scene: 'livre', numero: 2 },
  { de: T.navigateur, a: T.plongee + 10, scene: 'atelier', numero: 3 },
];

const ROTATIONS = { croquis: -4, palette: -2.5, navigateur: 1.2, telephone: 5, etiquette: 3 };

/** Les 4 couleurs dominantes d'une capture (pour la palette de l'atelier : rien d'inventé). */
function couleursDominantes(img, n = 4) {
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 96;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const { data } = ctx.getImageData(0, 0, c.width, c.height);
  const comptes = new Map();
  for (let i = 0; i < data.length; i += 4) {
    const cle = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
    comptes.set(cle, (comptes.get(cle) ?? 0) + 1);
  }
  const choisies = [];
  for (const [cle] of [...comptes].sort((a, b) => b[1] - a[1])) {
    const rgb = [(cle >> 8) & 15, (cle >> 4) & 15, cle & 15].map((v) => v * 17);
    if (choisies.every((o) => Math.hypot(o[0] - rgb[0], o[1] - rgb[1], o[2] - rgb[2]) > 70)) choisies.push(rgb);
    if (choisies.length === n) break;
  }
  return choisies;
}

function remplirPalette(cases, img) {
  const appliquer = () => {
    const couleurs = couleursDominantes(img, cases.length);
    cases.forEach((c, i) => {
      const rgb = couleurs[i];
      if (!rgb) return;
      const hex = `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
      const clair = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2] > 150;
      c.style.background = hex;
      c.style.color = clair ? '#0B0B12' : '#FFFFFF';
      c.textContent = hex;
    });
  };
  if (img.complete && img.naturalWidth) appliquer();
  else img.addEventListener('load', appliquer, { once: true });
}

/** Grain de papier/lin : bruit léger, en PNG (data URL). */
function grainPapier() {
  const c = document.createElement('canvas');
  c.width = c.height = 220;
  const ctx = c.getContext('2d');
  const im = ctx.createImageData(220, 220);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = Math.random();
    im.data[i] = 102;
    im.data[i + 1] = 82;
    im.data[i + 2] = 56;
    im.data[i + 3] = v * v * 46;
  }
  ctx.putImageData(im, 0, 0);
  return c.toDataURL('image/png');
}

/** Neige d'une télé entre deux chaînes : quelques images pré-calculées, jouées en boucle. */
function preparerNeige(canvas) {
  const ctx = canvas.getContext('2d');
  const { width: L, height: H } = canvas;
  const images = Array.from({ length: 6 }, () => {
    const im = ctx.createImageData(L, H);
    const bande = Math.random() * H;
    for (let y = 0; y < H; y++) {
      const roule = Math.exp(-(((y - bande) / 10) ** 2)) * 70;
      for (let x = 0; x < L; x++) {
        const i = (y * L + x) * 4;
        const v = Math.min(255, Math.random() * 230 + roule);
        im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
        im.data[i + 3] = 255;
      }
    }
    return im;
  });
  let n = 0;
  return () => ctx.putImageData(images[n++ % images.length], 0, 0);
}

export function initParcours({ defilement }) {
  const racine = document.documentElement;
  const section = document.getElementById('realisations');
  const vue = section.querySelector('.parcours__vue');
  const fin = document.querySelector('.fin');
  const boutonFin = fin.querySelector('.bouton--grand');
  const m = construireMonde(vue);
  racine.classList.add('parcours-actif');

  remplirPalette(m.palette, m.navigateur.querySelector('img'));
  // Grain du bureau : une petite image de bruit calculée une fois (un filtre SVG serait recalculé à
  // chaque changement de zoom).
  m.monde.style.setProperty('--grain', `url(${grainPapier()})`);

  // Les captures sont décodées une à une quand le navigateur est libre (pas d'à-coup à l'apparition).
  const images = [...m.monde.querySelectorAll('img')];
  const libre = window.requestIdleCallback ?? ((f) => setTimeout(f, 200));
  const decoder = () => {
    const img = images.shift();
    if (img) img.decode?.().catch(() => {}).finally(() => libre(decoder));
  };
  libre(decoder);
  const canvasPret = dessinerVotreSite().then((c) => {
    m.imageTele.append(c);
    return c;
  });
  const neige = preparerNeige(m.neige);

  for (const el of m.objets) {
    const cle = Object.keys(ROTATIONS).find((c) => el.classList.contains(c));
    const r = cle ? ROTATIONS[cle] : parseFloat(el.style.getPropertyValue('--r')) || 0;
    gsap.set(el, { rotation: r });
  }

  // --- Géométrie ---------------------------------------------------------------------------
  /** Rectangle d'un élément dans le monde (avant toute transformation). */
  function rectMonde(el) {
    let x = 0;
    let y = 0;
    for (let e = el; e && e !== m.monde; e = e.offsetParent) {
      x += e.offsetLeft;
      y += e.offsetTop;
    }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  }

  let W = 1;
  let H = 1;
  let k = 1; // échelle de base : une page couvre la fenêtre
  const portrait = () => W < H * 0.9;

  function cadre(el, f, rx = 0, zEnPlus = 0) {
    const r = rectMonde(el);
    const s = Math.min((W * f) / (r.w * k), (H * f) / (r.h * k));
    return { x: r.x + r.w / 2, y: r.y + r.h / 2, z: Math.log(Math.min(s, 4)) + zEnPlus, rx };
  }

  const K = {};
  function calculer() {
    W = vue.clientWidth || window.innerWidth;
    H = vue.clientHeight || window.innerHeight;
    k = Math.max(W / PAGE.l, H / PAGE.h);
    const P = portrait();
    const page = rectMonde(m.pageD);
    K.rue = { x: page.x + page.w / 2, y: page.y + page.h / 2, z: 0, rx: 0 };
    K.boutiqueA = cadre(m.boutiqueA, P ? 0.95 : 0.86);
    K.boutiqueP = cadre(m.boutiqueP, P ? 0.95 : 0.86);
    K.vitrine = cadre(m.vitrine, P ? 0.96 : 0.8);
    K.livre = P ? cadre(m.pageD, 0.98, 24) : cadre(m.livre, 0.84, 28);
    K.verso = cadre(m.repereVerso, P ? 0.98 : 0.84, 10);
    K.telLivre = cadre(m.telLivre, P ? 0.9 : 0.8, 10);
    K.atelier = P ? cadre(m.croquis, 0.88) : cadre(m.atelier, 0.94);
    K.navigateur = cadre(m.navigateur, P ? 0.96 : 0.9);
    K.plongee = cadre(m.ecranNavigateur, 1, 0, Math.log(5));
    K.salonEcran = cadre(m.ecranTele, 1, 0, Math.log(1.25));
    K.salon = P ? cadre(m.salonDecor.querySelector('.poste'), 0.96) : { ...cadre(m.salonDecor, 1), z: 0 };
  }

  // --- Caméra --------------------------------------------------------------------------------
  const cam = { x: 0, y: 0, z: 0, rx: 0 };
  const pop = { v: 0 }; // les façades se dressent (0 : à plat sur la page, 1 : face à la caméra)
  const ordres = m.pops.map((p) => +p.dataset.pop);

  // Pendant le mouvement, le monde est une couche « animée » : le navigateur ne fait que l'agrandir
  // (pas de redessin du décor à chaque image) ; à l'arrêt, il redevient net.
  let transformation = '';
  let repos = 0;
  m.monde.style.willChange = 'transform';
  function bouger() {
    clearTimeout(repos);
    repos = setTimeout(() => {
      // à l'arrêt : la couche est recréée à l'échelle courante (décor net), hors du mouvement
      m.monde.style.willChange = 'auto';
      requestAnimationFrame(() => requestAnimationFrame(() => (m.monde.style.willChange = 'transform')));
    }, 260);
  }

  function appliquer() {
    const S = Math.exp(cam.z) * k;
    const t = `translate3d(${W / 2}px, ${H / 2}px, 0) rotateX(${cam.rx.toFixed(3)}deg) scale(${S.toFixed(5)}) translate3d(${(-cam.x).toFixed(2)}px, ${(-cam.y).toFixed(2)}px, 0)`;
    if (t !== transformation) {
      transformation = t;
      m.monde.style.transform = t;
      bouger();
    }
    for (let i = 0; i < m.pops.length; i++) {
      const t = borner((pop.v - ordres[i] * 0.1) / 0.7);
      const angle = -cam.rx * t * t * (3 - 2 * t);
      m.pops[i].style.setProperty('--pop', `${angle.toFixed(2)}deg`);
    }
  }

  // --- Timeline ------------------------------------------------------------------------------
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  const camera = (de, a, duree, t, ease = 'power2.inOut') =>
    tl.fromTo(
      cam,
      { x: () => K[de].x, y: () => K[de].y, z: () => K[de].z, rx: () => K[de].rx },
      { x: () => K[a].x, y: () => K[a].y, z: () => K[a].z, rx: () => K[a].rx, duration: duree, ease, immediateRender: false },
      t,
    );
  const defil = (el, t, duree) =>
    tl.fromTo(el, { '--defil': 0 }, { '--defil': 1, duration: duree, ease: 'power1.inOut', immediateRender: false }, t);

  // 1. La rue
  camera('rue', 'boutiqueA', T.rueP - T.rueA, T.rueA);
  camera('boutiqueA', 'boutiqueP', T.vitrine - T.rueP, T.rueP, 'power1.inOut');
  camera('boutiqueP', 'vitrine', T.defilVitrine - T.vitrine, T.vitrine);
  tl.fromTo(m.vitrine, { '--reflet': 1 }, { '--reflet': 0.25, duration: 40, immediateRender: false }, T.vitrine);
  defil(m.ecranVitrine, T.defilVitrine, 85);
  camera('vitrine', 'rue', T.livre - T.recul, T.recul);

  // 2. Le livre : recul, façades qui se dressent, page qui tourne
  camera('rue', 'livre', 80, T.livre);
  tl.fromTo(pop, { v: 0 }, { v: 1, duration: 60, ease: 'power2.out', immediateRender: false }, T.livre + 20);
  tl.fromTo(pop, { v: 1 }, { v: 0, duration: 26, ease: 'power2.in', immediateRender: false }, T.tourne);
  tl.fromTo(m.pageTournante, { rotationY: 0, z: 6 }, { rotationY: -180, z: 7, duration: 80, ease: 'power2.inOut' }, T.tourne + 12);
  tl.set(m.recto, { visibility: 'hidden' }, T.tourne + 52);
  tl.fromTo(m.ombreTour, { opacity: 0 }, { opacity: 1, duration: 40, ease: 'power1.in' }, T.tourne + 12);
  tl.fromTo(m.ombreTour, { opacity: 1 }, { opacity: 0, duration: 40, ease: 'power1.out', immediateRender: false }, T.tourne + 52);
  camera('livre', 'verso', 50, T.verso);
  defil(m.ecranLivre, T.defilVerso, 60);
  camera('verso', 'telLivre', 45, T.telLivre);
  defil(m.ecranTelLivre, T.telLivre + 15, 60);

  // 3. L'atelier
  camera('telLivre', 'atelier', 80, T.atelier);
  const groupes = [...new Set(m.objets.map((o) => +o.dataset.objet))].sort();
  for (const g of groupes) {
    tl.fromTo(
      m.objets.filter((o) => +o.dataset.objet === g),
      { opacity: 0, scale: 1.14, y: -40 },
      { opacity: 1, scale: 1, y: 0, duration: 20, ease: 'power3.out' },
      T.objets + g * 15,
    );
  }
  m.traces.forEach((p, i) =>
    tl.fromTo(p, { '--trace': 1 }, { '--trace': 0, duration: 12, ease: 'power1.inOut' }, T.objets + 70 + i * 6),
  );
  m.notes.forEach((n, i) => tl.fromTo(n, { opacity: 0 }, { opacity: 1, duration: 10 }, T.objets + 80 + i * 12));
  camera('atelier', 'navigateur', 45, T.navigateur);
  defil(m.ecranNavigateur, T.defilNavigateur, 60);

  // 4. Plongée, neige, la télé
  camera('navigateur', 'plongee', T.salon - T.plongee, T.plongee, 'power3.in');
  tl.fromTo(m.neige, { opacity: 0 }, { opacity: 1, duration: T.salon - T.neige, ease: 'power2.in' }, T.neige);
  tl.fromTo(m.molette, { rotation: -60 }, { rotation: 60, duration: 18, ease: 'power2.inOut' }, T.neige);
  camera('salonEcran', 'salon', 60, T.salon, 'power3.out');
  tl.fromTo(m.neige, { opacity: 1 }, { opacity: 0, duration: 22, ease: 'power2.out', immediateRender: false }, T.salon);
  tl.fromTo(m.osd, { opacity: 0 }, { opacity: 1, duration: 4 }, T.salon + 18);
  tl.fromTo(m.osd, { opacity: 1 }, { opacity: 0, duration: 6, immediateRender: false }, T.desagregation - 15);
  tl.to({}, { duration: T.fin - T.desagregation }, T.desagregation);

  // Ce que la caméra ne peut pas voir n'est pas dessiné : moins de travail pour le navigateur.
  gsap.set([m.atelier, m.salon], { visibility: 'hidden' });
  const cacher = (el, de, a) => {
    tl.set(el, { visibility: 'hidden' }, 0);
    tl.set(el, { visibility: 'visible' }, de);
    if (a != null) tl.set(el, { visibility: 'hidden' }, a);
  };
  tl.set(m.atelier, { visibility: 'hidden' }, 0).set(m.atelier, { visibility: 'visible' }, T.telLivre);
  cacher(m.salon, T.neige);
  tl.set(m.bureau, { visibility: 'hidden' }, T.salon);

  // --- Légende -----------------------------------------------------------------------------------
  let plageActuelle = null;
  function legende(t) {
    const p = PLAGES.find((x) => t >= x.de && t < x.a) ?? null;
    if (p === plageActuelle) return;
    plageActuelle = p;
    if (p) {
      const site = siteDe(p.scene);
      m.legende.innerHTML = `<small>${deux(p.numero)} / ${deux(PLAGES.length)}${site.exemple ? ' <span class="pastille-exemple">Exemple</span>' : ''}</small><strong></strong><span class="legende__ligne"></span>`;
      m.legende.querySelector('strong').textContent = site.titre;
      m.legende.querySelector('.legende__ligne').textContent = ligneDe(site);
    }
    m.legende.classList.toggle('est-visible', !!p);
  }

  // --- Défilement --------------------------------------------------------------------------------
  function longueur() {
    section.style.setProperty('--parcours-longueur', `${reglages.parcours.longueurVh}vh`);
  }
  longueur();

  ScrollTrigger.addEventListener('refreshInit', calculer);
  calculer();
  Object.assign(cam, K.rue);
  appliquer();

  // Lenis lisse déjà le défilement ; au doigt, un léger lissage. ?capture : image par image, sans lissage.
  const capture = new URLSearchParams(window.location.search).has('capture');
  const lisseScrub = defilement.lenis || capture ? true : 0.4;
  const st = ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: 'bottom bottom',
    animation: tl,
    scrub: lisseScrub,
    invalidateOnRefresh: true,
  });
  tl.eventCallback('onUpdate', () => {
    appliquer();
    legende(tl.time());
    etat.parcours.progression = tl.progress();
  });

  // Entrée : la rue monte par le bas (parallaxe), le fond de page se réchauffe.
  const entree = gsap.timeline({ defaults: { ease: 'none' } });
  entree.fromTo(racine, { '--fond': reglages.couleurs.fondClair }, { '--fond': reglages.couleurs.fondChaud, duration: 1 }, 0);
  const montee = [
    ['.rue__toits', 120],
    ['.rue__toits2', 190],
    ['.boutique', 300],
    ['.rue__lampadaire, .rue__plante, .rue__ardoise', 440],
  ];
  for (const [s, y] of montee) entree.fromTo(vue.querySelectorAll(s), { '--monte': `${y}px` }, { '--monte': '0px', duration: 1 }, 0);
  ScrollTrigger.create({ trigger: section, start: 'top bottom', end: 'top top', animation: entree, scrub: lisseScrub });

  // --- Horloge F : « Votre site ici » forme le bouton Réserver -----------------------------------------
  let avecCarres = false;
  const debutF = () => st.start + (T.desagregation / T.fin) * (st.end - st.start);
  const finF = () => Math.max(debutF() + 1, fin.offsetTop - window.innerHeight * 0.15);
  function horlogeF(F) {
    etat.parcours.F = F;
    if (avecCarres) m.salon.classList.toggle('est-desagrege', F > 0.0005);
    else m.imageTele.style.opacity = String(1 - lisse(0, 0.35, F));
    boutonFin.style.setProperty('--apparition', lisse(avecCarres ? 0.9 : 0.55, 1, F).toFixed(3));
  }
  ScrollTrigger.create({
    start: debutF,
    end: finF,
    onUpdate: (s) => horlogeF(s.progress),
    onRefresh: (s) => horlogeF(s.progress),
  });

  // La neige ne s'anime que lorsqu'on la voit.
  gsap.ticker.add(() => {
    if (+m.neige.style.opacity > 0.01) neige();
  });

  ScrollTrigger.refresh();

  return {
    /** Haut de la zone qui fait tomber les formes : la ligne des toits, puis le haut de la section. */
    zone() {
      const haut = section.getBoundingClientRect().top;
      if (haut <= 0) return haut;
      const toits = m.toits.getBoundingClientRect();
      return Math.max(haut, toits.top + toits.height * 0.12);
    },
    ecran: m.ecranTele,
    bouton: boutonFin,
    canvasPret,
    activerCarres() {
      avecCarres = true;
      m.imageTele.style.opacity = '';
      horlogeF(etat.parcours.F);
    },
    timeline: tl,
    temps: T,
    st,
  };
}
