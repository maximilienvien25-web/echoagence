// Pâtatras : tout le texte est dans la page ; ce fichier anime et enrichit.
// Une seule boucle d'animation : chaque partie y inscrit une tâche, qui ne travaille que lorsqu'elle est à l'écran.

const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
const capture = new URLSearchParams(location.search).has('capture'); // pour les captures : pas de rideau d'entrée
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lisse = (t) => t * t * (3 - 2 * t);
const sortie = (t) => 1 - (1 - t) ** 3;
const euros = (n) => `${n.toFixed(2).replace('.', ',')}\u00a0€`;
const un = (s, racine = document) => racine.querySelector(s);
const tous = (s, racine = document) => [...racine.querySelectorAll(s)];

let vw = innerWidth;
let vh = innerHeight;
const taches = [];
const auRedimensionnement = [];
addEventListener('resize', () => {
  vw = innerWidth;
  vh = innerHeight;
  for (const f of auRedimensionnement) f();
});
function boucle(t) {
  for (const f of taches) f(t);
  requestAnimationFrame(boucle);
}

/* Le hasard, mais le même à chaque visite (les coulures ne changent pas de forme d'une page à l'autre). */
function graine(g) {
  return () => {
    g = (g * 1664525 + 1013904223) % 4294967296;
    return g / 4294967296;
  };
}

/* ---------- Les grands mots : ajustés à la largeur de l'écran ---------- */

function ajuster(el, part, hauteurMax = Infinity) {
  if (!el) return;
  el.style.setProperty('--corps', '100px');
  const mesure = document.createRange();
  mesure.selectNodeContents(el);
  const l = mesure.getBoundingClientRect().width; // la largeur du mot, pas celle de sa boîte
  if (!l) return;
  const corps = Math.min(((vw * part) / l) * 100, hauteurMax);
  el.style.setProperty('--corps', `${corps.toFixed(1)}px`);
  return corps;
}
function grandsMots() {
  const cri = un('[data-cri]');
  const pied = un('[data-pied-nom]');
  const noms = tous('[data-plat-nom]');
  const regler = () => {
    const tel = vw <= 760;
    const c = ajuster(cri, tel ? 0.95 : 0.975, vh * (tel ? 0.3 : 0.5));
    if (c) un('[data-heros]')?.style.setProperty('--corps', `${c.toFixed(1)}px`);
    ajuster(pied, 0.94);
    for (const n of noms) ajuster(n, tel ? 0.95 : 0.93, vh * (tel ? 0.24 : 0.5));
  };
  regler();
  document.fonts?.ready.then(regler);
  auRedimensionnement.push(regler);
}

/* ---------- L'entrée : le four monte à 430 °C, le rideau se lève, la pizza tombe ---------- */

function entree() {
  const rideau = un('[data-entree]');
  const chiffre = un('[data-entree-chiffre]');
  if (!rideau) return Promise.resolve();
  if (reduit || capture) {
    rideau.remove();
    return Promise.resolve();
  }
  return new Promise((fini) => {
    const debut = performance.now();
    const duree = 1250;
    const pas = (t) => {
      const p = borne((t - debut) / duree);
      chiffre.textContent = Math.round(430 * sortie(p));
      if (p < 1) return requestAnimationFrame(pas);
      setTimeout(() => {
        rideau.classList.add('entree--levee');
        setTimeout(fini, 260);
        setTimeout(() => rideau.remove(), 900);
      }, 180);
    };
    requestAnimationFrame(pas);
  });
}

/* ---------- Le héros ---------- */

function heros() {
  const sec = un('[data-heros]');
  if (!sec) return { tomber() {} };
  const pizza = un('[data-heros-pizza] img', sec);
  const cri = un('[data-cri]', sec);
  const pastille = un('.heros__pastille', sec);
  const ings = tous('[data-ing]', sec).map((el) => ({ el, prof: +el.dataset.prof || 1, x: 0, y: 0 }));
  let sx = 0;
  let sy = 0;
  let cx = 0;
  let cy = 0;
  if (!reduit) {
    sec.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      cx = e.clientX / vw - 0.5;
      cy = e.clientY / vh - 0.5;
    });
    taches.push((t) => {
      const y = scrollY;
      if (y > vh * 1.2) return;
      sx += (cx - sx) * 0.07;
      sy += (cy - sy) * 0.07;
      for (const [k, g] of ings.entries()) {
        const flotte = Math.sin(t / 900 + k * 1.7) * 5;
        const x = -sx * 46 * g.prof;
        const yy = -sy * 34 * g.prof - y * 0.22 * g.prof + flotte;
        g.el.style.transform = `translate3d(${x.toFixed(1)}px, ${yy.toFixed(1)}px, 0) rotate(${(Math.sin(t / 1300 + k) * 3 + y * 0.03 * g.prof).toFixed(2)}deg)`;
      }
      pizza.style.transform = `rotate(${(y * 0.07 + sx * 5).toFixed(2)}deg)`;
    });
  }
  return {
    tomber() {
      if (reduit || capture) return;
      const centre = pizza.getBoundingClientRect();
      const px = centre.left + centre.width / 2;
      const py = centre.top + centre.height / 2;
      pizza.animate(
        [
          { transform: 'translateY(-135svh) rotate(-70deg)', easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)' },
          { transform: 'translateY(0) rotate(0deg) scale(1.08, 0.88)', offset: 0.5, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
          { transform: 'translateY(-7%) rotate(3deg) scale(0.97, 1.04)', offset: 0.7, easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)' },
          { transform: 'translateY(0) rotate(0deg) scale(1.03, 0.96)', offset: 0.87 },
          { transform: 'none' },
        ],
        { duration: 1150, fill: 'backwards' },
      );
      // Au choc : le mot s'écrase, les ingrédients sautent de sous la pizza.
      cri.animate(
        [{ transform: 'none' }, { transform: 'scale(1.03, 0.86)', offset: 0.25 }, { transform: 'scale(0.99, 1.05)', offset: 0.6 }, { transform: 'none' }],
        { duration: 620, delay: 560, easing: 'ease-out' },
      ).effect.target.style.transformOrigin = '50% 100%';
      for (const [k, g] of ings.entries()) {
        const r = g.el.getBoundingClientRect();
        const dx = px - (r.left + r.width / 2);
        const dy = py - (r.top + r.height / 2);
        g.el.animate(
          [
            { translate: `${dx}px ${dy}px`, scale: 0.15, opacity: 0 },
            { opacity: 1, offset: 0.15 },
            { translate: '0 0', scale: 1, opacity: 1 },
          ],
          { duration: 820, delay: 560 + k * 45, easing: 'cubic-bezier(0.2, 1.1, 0.3, 1.12)', fill: 'backwards' },
        );
      }
      pastille?.animate([{ scale: 0 }, { scale: 1 }], { duration: 520, delay: 1050, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1.4)', fill: 'backwards' });
    },
  };
}

/* ---------- Les coulures ---------- */

function coulures() {
  const NS = 'http://www.w3.org/2000/svg';
  for (const [k, hote] of tous('[data-coulure]').entries()) {
    const svg = document.createElementNS(NS, 'svg');
    const chemin = document.createElementNS(NS, 'path');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.append(chemin);
    hote.append(svg);
    const BASE = 30;
    let doigts = [];
    let largeur = 0;
    let p = reduit ? 1 : 0;
    let dessine = -1;
    const former = () => {
      largeur = hote.clientWidth;
      const hasard = graine(77 + k * 31);
      doigts = [];
      let x = -12;
      while (x < largeur + 12) {
        const w = 18 + hasard() * 30;
        const g = 16 + hasard() * 34;
        doigts.push({ x, w, g, l: 22 + hasard() ** 2.2 * 128 });
        x += w + g;
      }
      svg.setAttribute('viewBox', `0 0 ${largeur} 190`);
      dessine = -1;
    };
    const tracer = () => {
      let d = `M0,0V${BASE}`;
      for (const [i, f] of doigts.entries()) {
        const r = f.w / 2;
        const bas = BASE + Math.max(r, f.l * (0.28 + 0.72 * p)) - r;
        if (i) d += `A${doigts[i - 1].g / 2},${doigts[i - 1].g / 2} 0 0 1 ${f.x.toFixed(1)},${BASE}`;
        else d += `H${f.x.toFixed(1)}`;
        d += `V${bas.toFixed(1)}A${r.toFixed(1)},${r.toFixed(1)} 0 0 0 ${(f.x + f.w).toFixed(1)},${bas.toFixed(1)}V${BASE}`;
      }
      d += `H${largeur}V0Z`;
      chemin.setAttribute('d', d);
      dessine = p;
    };
    former();
    tracer();
    auRedimensionnement.push(() => (former(), tracer()));
    if (reduit) continue;
    taches.push(() => {
      const haut = hote.getBoundingClientRect().top;
      if (haut > vh + 50 || haut < -260) return;
      const cible = borne((vh - haut) / (vh * 0.8));
      p += (cible - p) * 0.12;
      if (Math.abs(p - dessine) > 0.002) tracer();
    });
  }
}

/* ---------- Le défilé des pizzas ---------- */

function defile() {
  const sec = un('[data-defile]');
  if (!sec || reduit) return;
  const plats = tous('[data-plat]', sec).map((el) => ({
    fond: un('.plat__fond', el),
    nom: un('[data-plat-nom]', el),
    pizza: un('[data-plat-pizza]', el),
    fiche: un('[data-plat-fiche]', el),
  }));
  const n = plats.length;
  const outils = un('[data-defile-outils]', sec);
  const compte = un('[data-defile-compte]', sec);
  const avant = un('[data-defile-avant]', sec);
  const apres = un('[data-defile-apres]', sec);
  sec.classList.add('defile--vivant');
  sec.style.setProperty('--n', n);
  outils.hidden = false;
  for (const p of plats) p.pizza.loading = 'eager';

  let haut = 0;
  let course = 1;
  const mesurer = () => {
    haut = sec.getBoundingClientRect().top + scrollY;
    course = sec.offsetHeight - vh;
  };
  mesurer();
  auRedimensionnement.push(mesurer);
  addEventListener('load', mesurer);

  // Chaque pizza se pose un instant : la course entre deux pizzas a un palier à chaque bout.
  const palier = (x) => {
    const i = Math.floor(x);
    return i + lisse(borne((x - i - 0.16) / 0.68));
  };
  let p = 0;
  let affiche = -1;
  let rang = -1;
  const aller = (k) => scrollTo({ top: haut + (course * borne(k, 0, n - 1)) / (n - 1) + 1, behavior: 'smooth' });
  avant.addEventListener('click', () => aller(Math.round(p) - 1));
  apres.addEventListener('click', () => aller(Math.round(p) + 1));

  taches.push(() => {
    const y = scrollY;
    if (y < haut - vh * 1.2 || y > haut + course + vh * 1.2) return;
    const cible = borne((y - haut) / course) * (n - 1);
    p += (cible - p) * 0.14;
    if (Math.abs(cible - p) < 0.0004) p = cible;
    if (p === affiche) return;
    affiche = p;
    const q = palier(p);
    const tel = vw <= 760;
    const pasX = tel ? vw * 0.86 : Math.max(vw * 0.5, vh * 0.66);
    const diag = Math.hypot(vw, vh) * 1.08;
    for (const [i, pl] of plats.entries()) {
      const d = i - q;
      const a = Math.abs(d);
      if (i) {
        const t = borne(q - (i - 1));
        pl.fond.style.visibility = t <= 0 ? 'hidden' : 'visible';
        pl.fond.style.clipPath = t >= 1 ? 'none' : `circle(${(t ** 1.25 * diag).toFixed(1)}px at 86% 58%)`;
      }
      pl.nom.style.transform = `translate3d(${(d * vw * 0.42).toFixed(1)}px, 0, 0)`;
      if (a > 1.7) pl.pizza.style.visibility = 'hidden';
      else {
        pl.pizza.style.visibility = 'visible';
        pl.pizza.style.transform = `translate3d(${(d * pasX).toFixed(1)}px, ${(a * a * vh * 0.05).toFixed(1)}px, 0) rotate(${(d * 160).toFixed(2)}deg) scale(${(1 - 0.5 * Math.min(1, a)).toFixed(4)})`;
      }
      const o = borne(1 - a * 3.4);
      pl.fiche.style.opacity = o.toFixed(3);
      pl.fiche.style.visibility = o > 0.02 ? 'visible' : 'hidden';
      pl.fiche.style.transform = `translate3d(0, ${((1 - o) * 26).toFixed(1)}px, 0)`;
    }
    const r = Math.round(q);
    if (r !== rang) {
      rang = r;
      compte.textContent = r + 1;
      avant.disabled = r === 0;
      apres.disabled = r === n - 1;
    }
  });
}

/* ---------- Tirez une part : le fromage file ---------- */

function parts() {
  const hote = un('[data-tourte]');
  const choix = un('[data-parts]');
  if (!hote) return;
  const NS = 'http://www.w3.org/2000/svg';
  const fils = document.createElementNS(NS, 'svg');
  fils.setAttribute('viewBox', '0 0 100 100');
  fils.classList.add('tourte__fils');
  fils.setAttribute('aria-hidden', 'true');
  const TIRE = 19; // de combien sort une part, en centièmes du côté
  const RAYONS = [19, 25.5, 31.5, 37, 42.5];
  const GROS = [3.4, 2.1, 3.8, 1.7, 2.9];
  let lot = [];
  let ouverture = { x: 0, v: 0, cible: 0 };
  let touche = false;

  const coin = (a, r) => `${(50 + r * Math.cos(a)).toFixed(2)}% ${(50 + r * Math.sin(a)).toFixed(2)}%`;
  function couper(n) {
    for (const p of lot) (p.vue.remove(), p.prise.remove());
    fils.replaceChildren();
    lot = [];
    const pas = (Math.PI * 2) / n;
    for (let k = 0; k < n; k++) {
      const a0 = -Math.PI / 2 + k * pas;
      const a1 = a0 + pas;
      const pts = ['50% 50%'];
      for (let i = 0; i <= 10; i++) pts.push(coin(a0 + (pas * i) / 10, 74));
      const forme = `polygon(${pts.join(', ')})`;
      const vue = document.createElement('span');
      vue.className = 'part';
      vue.style.clipPath = forme;
      vue.style.pointerEvents = 'none';
      vue.setAttribute('aria-hidden', 'true');
      // La prise ne bouge pas : sinon la part fuirait sous le curseur.
      const prise = document.createElement('button');
      prise.type = 'button';
      prise.className = 'part';
      prise.style.cssText = `clip-path:${forme};background:none;z-index:4`;
      prise.setAttribute('aria-label', `Part ${k + 1} sur ${n} : la tirer`);
      prise.setAttribute('aria-pressed', 'false');
      const traits = [];
      // Les fils partent du bord de la voisine et traversent la fente, à peu près d'équerre.
      const milieu = a0 + pas / 2;
      for (const [cote, a] of [[-1, a0], [1, a1]])
        for (const [j, r] of RAYONS.entries()) {
          const t = document.createElementNS(NS, 'path');
          fils.append(t);
          const nx = cote * Math.sin(a); // la normale au bord, tournée vers la part
          const ny = -cote * Math.cos(a);
          const ecart = Math.cos(milieu) * nx + Math.sin(milieu) * ny; // part du déplacement qui ouvre la fente
          const biais = ((j * 7 + k * 3) % 5) - 2; // chaque fil part un peu de travers
          traits.push({ t, ax: 50 + r * Math.cos(a), ay: 50 + r * Math.sin(a), nx, ny, tx: Math.cos(a), ty: Math.sin(a), ecart, biais, gros: GROS[(j + k) % GROS.length] });
        }
      const part = { vue, prise, traits, ux: Math.cos(a0 + pas / 2), uy: Math.sin(a0 + pas / 2), x: 0, v: 0, cible: 0, sens: k % 2 ? 1 : -1 };
      const tirer = (c) => {
        part.cible = c;
        prise.setAttribute('aria-pressed', c ? 'true' : 'false');
      };
      prise.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && ((touche = true), tirer(1)));
      prise.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && tirer(0));
      prise.addEventListener('focus', () => prise.matches(':focus-visible') && ((touche = true), tirer(1)));
      prise.addEventListener('blur', () => tirer(0));
      prise.addEventListener('click', (e) => {
        touche = true;
        if (e.pointerType === 'mouse') return;
        const c = part.cible ? 0 : 1;
        for (const autre of lot) autre.cible = 0;
        tirer(c);
      });
      hote.append(vue, prise);
      lot.push(part);
    }
    hote.append(fils);
    hote.classList.add('tourte--coupee');
  }
  couper(6);
  choix?.addEventListener('change', (e) => {
    couper(+e.target.value);
    if (!reduit) hote.animate([{ rotate: '-24deg', scale: 0.94 }, { rotate: '0deg', scale: 1 }], { duration: 520, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1.2)' });
  });

  if (reduit) {
    // Sans mouvement : les parts sont écartées, et une part tirée l'est d'un coup.
    taches.push(() => {
      for (const p of lot) {
        if (p.x === p.cible && p.pose) continue;
        p.x = p.cible;
        p.pose = true;
        poser(p, 1);
      }
    });
  } else {
    let avant = 0;
    new IntersectionObserver(
      ([e], obs) => {
        if (!e.isIntersecting) return;
        obs.disconnect();
        ouverture.cible = 1;
        setTimeout(() => !touche && lot[1] && (lot[1].cible = 1), 650);
        setTimeout(() => !touche && lot[1] && (lot[1].cible = 0), 1900);
      },
      { threshold: 0.45 },
    ).observe(hote);
    taches.push((t) => {
      const dt = Math.min(0.032, (t - avant) / 1000 || 0.016);
      avant = t;
      const r = hote.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      ressort(ouverture, dt, 120, 16);
      for (const p of lot) {
        const bouge = ressort(p, dt, 150, 11);
        if (bouge || !p.pose || ouverture.bouge) poser(p, ouverture.x);
        p.pose = true;
      }
    });
  }

  function ressort(o, dt, raideur, frein) {
    const f = (o.cible - o.x) * raideur - o.v * frein;
    o.v += f * dt;
    o.x += o.v * dt;
    o.bouge = Math.abs(o.v) > 0.0008 || Math.abs(o.cible - o.x) > 0.0008;
    if (!o.bouge) ((o.x = o.cible), (o.v = 0));
    return o.bouge;
  }
  function poser(p, ouv) {
    const x = Math.max(0, p.x);
    const dep = 1.1 * ouv + TIRE * x; // en centièmes du côté
    p.vue.style.transform = `translate(${(p.ux * dep).toFixed(3)}%, ${(p.uy * dep).toFixed(3)}%) rotate(${(p.sens * x * 2.4).toFixed(2)}deg)`;
    const tire = TIRE * x;
    for (const f of p.traits) {
      if (x < 0.03) {
        f.t.setAttribute('d', '');
        continue;
      }
      const fente = tire * f.ecart;
      const bx = f.ax + f.nx * fente + f.tx * f.biais * x * 0.9;
      const by = f.ay + f.ny * fente + f.ty * f.biais * x * 0.9;
      const mx = (f.ax + bx) / 2;
      const my = (f.ay + by) / 2 + fente * 0.34 + 0.3; // le fil pend
      f.t.setAttribute('d', `M${f.ax.toFixed(2)},${f.ay.toFixed(2)}Q${mx.toFixed(2)},${my.toFixed(2)} ${bx.toFixed(2)},${by.toFixed(2)}`);
      f.t.setAttribute('stroke-width', (f.gros * (1 - 0.66 * Math.min(1, x))).toFixed(2));
    }
  }
}

/* ---------- Le ruban ---------- */

function ruban() {
  const bande = un('[data-ruban-bande]');
  if (!bande || reduit) return;
  let tiers = bande.scrollWidth / 3;
  auRedimensionnement.push(() => (tiers = bande.scrollWidth / 3));
  document.fonts?.ready.then(() => (tiers = bande.scrollWidth / 3));
  taches.push((t) => {
    const r = bande.getBoundingClientRect();
    if (r.bottom < -80 || r.top > vh + 80) return;
    const x = (scrollY * 0.45 + t * 0.035) % tiers;
    bande.style.transform = `translate3d(${(-x).toFixed(1)}px, 0, 0)`;
  });
}

/* ---------- Les trois temps : les chiffres montent avec le défilement ---------- */

function temps() {
  const sec = un('[data-temps]');
  if (!sec || reduit) return;
  const etapes = tous('[data-etape]', sec).map((el) => {
    const c = un('[data-compteur]', el);
    return { el, c, but: +c.dataset.compteur, fond: un('.etape__fond img', el), texte: un('.etape__texte', el), vu: -1 };
  });
  const n = etapes.length;
  sec.classList.add('temps--vivant');
  for (const e of etapes) e.fond.loading = 'eager';
  let haut = 0;
  let course = 1;
  const mesurer = () => {
    haut = sec.getBoundingClientRect().top + scrollY;
    course = sec.offsetHeight - vh;
  };
  mesurer();
  auRedimensionnement.push(mesurer);
  addEventListener('load', mesurer);
  let p = 0;
  taches.push(() => {
    const y = scrollY;
    if (y < haut - vh * 1.1 || y > haut + course + vh * 1.1) return;
    // de -1 (la section entre par le bas) à n (elle a fini)
    const cible = y < haut ? (y - haut) / vh : borne((y - haut) / course) * n;
    p += (cible - p) * 0.16;
    for (const [i, e] of etapes.entries()) {
      const l = p - i;
      const o = i ? borne((l + 0.12) / 0.22) : 1;
      e.el.style.opacity = o.toFixed(3);
      e.el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
      if (o <= 0.01) continue;
      const t = i ? borne((l + 0.05) / 0.62) : borne((l + 0.7) / 1.15);
      const v = Math.round(e.but * sortie(t));
      if (v !== e.vu) e.c.textContent = e.vu = v;
      e.fond.style.transform = `scale(${(1.14 - 0.14 * borne((l + 1) / 2)).toFixed(4)})`;
      e.texte.style.transform = `translate3d(0, ${((1 - o) * 46).toFixed(1)}px, 0)`;
    }
  });
}

/* ---------- Le panier (rien n'est envoyé) ---------- */

function panier() {
  const fenetre = un('[data-panier]');
  const liste = un('[data-panier-liste]');
  const vide = un('[data-panier-vide]');
  const total = un('[data-panier-total]');
  const envoyer = un('[data-panier-envoyer]');
  const mot = un('[data-panier-mot]');
  const compte = un('[data-panier-compte]');
  const annonce = un('[data-annonce]');
  const lignes = new Map();
  let minuterie = 0;

  const dire = (texte) => {
    annonce.textContent = texte;
    annonce.classList.add('annonce--vue');
    clearTimeout(minuterie);
    minuterie = setTimeout(() => annonce.classList.remove('annonce--vue'), 2400);
  };
  const rendre = () => {
    let nombre = 0;
    let somme = 0;
    liste.replaceChildren();
    for (const [cle, l] of lignes) {
      nombre += l.qte;
      somme += l.qte * l.prix;
      const li = document.createElement('li');
      li.innerHTML = `<p class="panier__nom"></p><p class="panier__qte"><button type="button" data-moins aria-label="Une de moins">−</button><span></span><button type="button" data-plus aria-label="Une de plus">+</button></p><p class="panier__prix"></p>`;
      un('.panier__nom', li).append(l.nom, Object.assign(document.createElement('small'), { textContent: `${l.taille} cm` }));
      un('.panier__qte span', li).textContent = l.qte;
      un('.panier__prix', li).textContent = euros(l.qte * l.prix);
      un('[data-moins]', li).addEventListener('click', () => (l.qte > 1 ? l.qte-- : lignes.delete(cle), rendre()));
      un('[data-plus]', li).addEventListener('click', () => (l.qte++, rendre()));
      liste.append(li);
    }
    vide.hidden = nombre > 0;
    total.hidden = nombre === 0;
    total.replaceChildren(Object.assign(document.createElement('span'), { textContent: 'Total' }), Object.assign(document.createElement('span'), { textContent: euros(somme) }));
    envoyer.disabled = nombre === 0;
    mot.textContent = '';
    if (compte.textContent !== String(nombre)) {
      compte.textContent = nombre;
      compte.classList.remove('entete__compte--saute');
      void compte.offsetWidth;
      compte.classList.add('entete__compte--saute');
    }
  };
  const ajouter = ({ cle, nom, prix, taille }) => {
    const l = lignes.get(cle);
    if (l) l.qte++;
    else lignes.set(cle, { nom, prix, taille, qte: 1 });
    rendre();
    dire(`${nom}, ${taille} cm : dans le panier.`);
  };
  for (const b of tous('[data-ouvrir-panier]')) b.addEventListener('click', () => fenetre.showModal());
  fenetre.addEventListener('click', (e) => e.target === fenetre && fenetre.close());
  envoyer.addEventListener('click', () => (mot.textContent = 'Démonstration : rien n’a été envoyé.'));
  rendre();
  return { ajouter, dire };
}

/* ---------- La carte : filtres, tailles, ajout au panier ---------- */

function carte(caisse) {
  const fiches = tous('[data-pizza]').map((el) => ({
    el,
    id: el.dataset.pizza,
    nom: el.dataset.nom,
    prix: +el.dataset.prix,
    base: el.dataset.base,
    viande: el.dataset.viande === 'oui',
    image: un('img', el).getAttribute('src').replace('-440', ''),
    affiche: un('[data-prix-affiche]', el),
  }));
  const parId = new Map(fiches.map((f) => [f.id, f]));
  let taille = 29;
  const prixDe = (f) => f.prix + (taille === 33 ? 3 : 0);

  const filtres = tous('[data-filtre]');
  const vide = un('[data-carte-vide]');
  for (const b of filtres)
    b.addEventListener('click', () => {
      for (const autre of filtres) autre.setAttribute('aria-pressed', autre === b ? 'true' : 'false');
      const f = b.dataset.filtre;
      let reste = 0;
      for (const x of fiches) {
        const garde = f === 'toutes' || (f === 'sans-viande' ? !x.viande : x.base === f);
        x.el.toggleAttribute('data-ecartee', !garde);
        x.el.inert = !garde;
        reste += garde;
      }
      vide.hidden = reste > 0;
    });

  const ecouteurs = [];
  un('[data-taille]')?.addEventListener('change', (e) => {
    taille = +e.target.value;
    for (const f of fiches) f.affiche.textContent = euros(prixDe(f));
    for (const f of ecouteurs) f();
  });

  for (const b of tous('[data-ajouter]'))
    b.addEventListener('click', () => {
      const f = parId.get(b.dataset.ajouter);
      if (f) caisse.ajouter({ cle: `${f.id}|${taille}`, nom: f.nom, prix: prixDe(f), taille });
    });
  return { fiches, prixDe, taille: () => taille, quandTailleChange: (f) => ecouteurs.push(f) };
}

/* ---------- Moitié-moitié ---------- */

function moitie(caisse, laCarte) {
  const sec = un('[data-moitie]');
  if (!sec) return;
  const { fiches } = laCarte;
  const duo = un('[data-duo]', sec);
  const prix = un('[data-moitie-prix]', sec);
  const cotes = {
    gauche: { i: fiches.findIndex((f) => f.id === 'piquante'), img: un('[data-duo-gauche]', sec), nom: un('[data-pas="gauche"] [data-pas-nom]', sec), sens: -1, mot: 'gauche' },
    droite: { i: fiches.findIndex((f) => f.id === 'verte'), img: un('[data-duo-droite]', sec), nom: un('[data-pas="droite"] [data-pas-nom]', sec), sens: 1, mot: 'droite' },
  };
  const court = (f) => f.nom.replace(' aux noix', '');
  const chiffrer = () => (prix.textContent = euros(Math.max(laCarte.prixDe(fiches[cotes.gauche.i]), laCarte.prixDe(fiches[cotes.droite.i]))));
  laCarte.quandTailleChange(chiffrer);

  function changer(cote, i, vite) {
    const c = cotes[cote];
    c.i = (i + fiches.length) % fiches.length;
    const f = fiches[c.i];
    c.nom.textContent = court(f);
    chiffrer();
    const poser = () => {
      c.img.src = f.image;
      c.img.alt = `Moitié ${c.mot} : la ${f.nom}.`;
    };
    if (reduit || vite) return poser();
    c.sortie?.cancel();
    c.sortie = c.img.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${c.sens * 26}%) rotate(${c.sens * 14}deg)`, opacity: 0 }], { duration: 190, easing: 'ease-in', fill: 'forwards' });
    c.sortie.onfinish = () => {
      poser();
      const entrer = () => {
        c.sortie?.cancel();
        c.img.animate([{ transform: `translateX(${c.sens * 26}%) rotate(${c.sens * 14}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1.25)' });
      };
      c.img.decode ? c.img.decode().then(entrer, entrer) : entrer();
    };
  }
  for (const [cote, c] of Object.entries(cotes)) {
    const boite = un(`[data-pas="${cote}"]`, sec);
    un('[data-pas-avant]', boite).addEventListener('click', () => changer(cote, c.i - 1));
    un('[data-pas-apres]', boite).addEventListener('click', () => changer(cote, c.i + 1));
  }
  un('[data-moitie-hasard]', sec).addEventListener('click', () => {
    const a = Math.floor(Math.random() * fiches.length);
    let b = Math.floor(Math.random() * (fiches.length - 1));
    if (b >= a) b++;
    changer('gauche', a);
    changer('droite', b);
    if (!reduit) duo.animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 700, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)' });
  });
  un('[data-moitie-ajouter]', sec).addEventListener('click', () => {
    const g = fiches[cotes.gauche.i];
    const d = fiches[cotes.droite.i];
    const taille = laCarte.taille();
    const cher = Math.max(laCarte.prixDe(g), laCarte.prixDe(d));
    const nom = g === d ? g.nom : `Moitié ${court(g)}, moitié ${court(d)}`;
    caisse.ajouter({ cle: `moitie|${g.id}|${d.id}|${taille}`, nom, prix: cher, taille });
  });
  chiffrer();
}

/* ---------- La boîte : la pizza glisse dedans, le couvercle se rabat ---------- */

function boite() {
  const carton = un('[data-carton]');
  if (!carton || reduit) return;
  const pizza = un('[data-carton-pizza]', carton);
  const couvercle = un('[data-carton-couvercle]', carton);
  let q = 0;
  let pose = -1;
  taches.push(() => {
    const r = carton.getBoundingClientRect();
    if (r.top > vh + 300 || r.bottom < -300) return;
    const cible = borne((vh * 0.92 - r.top) / (vh * 0.78));
    q += (cible - q) * 0.12;
    if (Math.abs(q - pose) < 0.0006) return;
    pose = q;
    const a = 1 - lisse(borne(q / 0.46));
    const b = lisse(borne((q - 0.5) / 0.4));
    pizza.style.transform = `translate(${(a * 78).toFixed(2)}%, ${(a * -96).toFixed(2)}%) rotate(${(a * -80).toFixed(2)}deg) scale(${(1 + a * 0.16).toFixed(4)})`;
    couvercle.style.transform = `rotateX(${(116 * (1 - b)).toFixed(2)}deg)`;
  });
}

/* ---------- Ce qui flotte : les découpes glissent un peu plus ou un peu moins vite que la page ---------- */

function flottants() {
  if (reduit) return;
  const els = tous('[data-flotte]').map((el) => ({ el, f: +el.dataset.flotte }));
  taches.push(() => {
    for (const e of els) {
      const r = e.el.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      const milieu = (r.top + r.height / 2 - vh / 2) / vh;
      e.el.style.transform = `translate3d(0, ${(milieu * e.f * 130).toFixed(1)}px, 0) rotate(${(milieu * e.f * 26).toFixed(2)}deg)`;
    }
  });
}

/* ---------- Venir : ouvert ou fermé, en ce moment, à l'heure de Toulouse ---------- */

function venir() {
  const etat = un('[data-etat]');
  // minutes depuis minuit ; 0 = dimanche
  const MIDI = [720, 840];
  const SOIR = [1140, 1350];
  const SEMAINE = { 0: [[1140, 1320]], 1: [], 2: [MIDI, SOIR], 3: [MIDI, SOIR], 4: [MIDI, SOIR], 5: [MIDI, SOIR], 6: [MIDI, SOIR] };
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const heure = (m) => `${Math.floor(m / 60)}\u00a0h${m % 60 ? `\u00a0${String(m % 60).padStart(2, '0')}` : ''}`;
  try {
    const ici = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    const lire = (t) => ici.find((x) => x.type === t).value;
    const jour = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(lire('weekday'));
    const minute = +lire('hour') * 60 + +lire('minute');
    for (const tr of tous('.horaires tr')) tr.toggleAttribute('data-aujourdhui', tr.dataset.jour.split(' ').includes(String(jour)));
    const enCours = SEMAINE[jour].find(([a, b]) => minute >= a && minute < b);
    let texte = '';
    if (enCours) texte = `Ouvert jusqu’à ${heure(enCours[1])}`;
    else {
      const plusTard = SEMAINE[jour].find(([a]) => a > minute);
      if (plusTard) texte = `Fermé pour l’instant, on rouvre à ${heure(plusTard[0])}`;
      else
        for (let k = 1; k <= 7; k++) {
          const j = (jour + k) % 7;
          if (!SEMAINE[j].length) continue;
          texte = `Fermé, on rouvre ${k === 1 ? 'demain' : JOURS[j]} à ${heure(SEMAINE[j][0][0])}`;
          break;
        }
    }
    etat.textContent = texte;
    etat.classList.toggle('venir__etat--ouvert', Boolean(enCours));
    etat.hidden = false;
  } catch {
    /* pas d'état : les horaires restent lisibles dans le tableau */
  }

  const plan = un('[data-plan]');
  const trajet = un('[data-plan-trajet]');
  const point = un('[data-plan-point]');
  if (!plan || reduit) return;
  let p = 0;
  point.style.transformBox = 'fill-box';
  point.style.transformOrigin = 'center';
  taches.push(() => {
    const r = plan.getBoundingClientRect();
    if (r.top > vh + 100 || r.bottom < -100) return;
    const cible = borne((vh * 0.9 - r.top) / (vh * 0.55));
    p += (cible - p) * 0.1;
    trajet.style.strokeDashoffset = (1 - lisse(borne(p / 0.85))).toFixed(4);
    const s = borne((p - 0.8) / 0.2);
    point.style.scale = (s * (1 + 0.25 * Math.sin(s * Math.PI))).toFixed(3);
  });
}

/* ---------- En route ---------- */

grandsMots();
const lesHeros = heros();
coulures();
defile();
parts();
ruban();
temps();
const caisse = panier();
const laCarte = carte(caisse);
moitie(caisse, laCarte);
boite();
flottants();
venir();
requestAnimationFrame(boucle);
entree().then(() => lesHeros.tomber());
