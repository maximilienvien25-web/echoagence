// « Il filo » : un seul spaghetto traverse la page et se dessine au fil du défilement.
//
// Le tracé n’est pas un dessin figé : c’est une liste de points d’appui accrochés aux éléments de la page
// (le mot « Lucia », les photos, l’assiette, la fourchette…), reliés par une courbe souple. Il est donc recalculé
// à chaque largeur d’écran, et le téléphone a son propre tracé (traces.js).
//
// Deux calques SVG : « dessous » passe sous les photos et les titres marqués `.sur`, « dessus » repasse devant tout.
// Le fil est découpé en petits tronçons posés dans l’ordre : quand il se recroise, le brin le plus récent passe
// par-dessus l’ancien, avec son liseré d’encre, comme une vraie pâte.

const NS = 'http://www.w3.org/2000/svg';
const PAS = 4; // pixels entre deux points du fil
const TRONCON = 26; // points par tronçon

const creer = (nom, attributs = {}, parent) => {
  const e = document.createElementNS(NS, nom);
  for (const [k, v] of Object.entries(attributs)) e.setAttribute(k, v);
  parent?.appendChild(e);
  return e;
};

/** Courbe de Catmull-Rom centripète entre p1 et p2 (p0 et p3 donnent l’élan). */
function courbe(p0, p1, p2, p3, n, sortie, etiquette) {
  const ecart = (a, b) => Math.max(1e-3, Math.sqrt(Math.hypot(b.x - a.x, b.y - a.y)));
  const t0 = 0;
  const t1 = t0 + ecart(p0, p1);
  const t2 = t1 + ecart(p1, p2);
  const t3 = t2 + ecart(p2, p3);
  const mel = (a, b, ta, tb, t) => {
    const k = (t - ta) / (tb - ta);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  };
  for (let i = 0; i < n; i++) {
    const t = t1 + ((t2 - t1) * i) / n;
    const a1 = mel(p0, p1, t0, t1, t);
    const a2 = mel(p1, p2, t1, t2, t);
    const a3 = mel(p2, p3, t2, t3, t);
    const b1 = mel(a1, a2, t0, t2, t);
    const b2 = mel(a2, a3, t1, t3, t);
    const c = mel(b1, b2, t1, t2, t);
    sortie.push({ x: c.x, y: c.y, ...etiquette });
  }
}

/** La pelote : le fil s’enroule autour des dents de la fourchette, de la pointe vers le manche. */
function pelote(boite, largeur, options = {}) {
  const e = boite.width / 300; // le dessin de la fourchette fait 300 unités de large
  const angle = (12 * Math.PI) / 180;
  const versPage = (lx, ly) => {
    const dx = lx - 150;
    const dy = ly - 320;
    return {
      x: boite.left + (150 + dx * Math.cos(angle) - dy * Math.sin(angle)) * e,
      y: boite.top + (320 + dx * Math.sin(angle) + dy * Math.cos(angle)) * e,
    };
  };
  const haut = 70;
  const bas = 206;
  const tours = options.tours ?? Math.max(4, Math.round(((bas - haut) * e) / (largeur * 1.18)));
  const points = [];
  const demis = tours * 2 + 1; // on finit devant, à droite
  const total = demis * 4; // un point tous les 45°
  for (let k = 0; k <= total; k++) {
    const t = k / total;
    const theta = Math.PI - (k * Math.PI) / 4;
    const rx = 50 + (largeur * (0.7 + 2.5 * Math.sin(Math.PI * t) ** 0.75)) / e;
    const ry = rx * 0.27;
    const p = versPage(150 + rx * Math.cos(theta), haut + (bas - haut) * t + ry * Math.sin(theta));
    // devant la fourchette quand le brin passe en bas de l’ellipse (vers nous)
    const milieu = theta - Math.PI / 8;
    points.push({ ...p, h: Math.sin(milieu) > 0 ? 1 : 0, lent: 1 });
  }
  // le bout qui pend, à droite du manche
  const r1 = 50 + (largeur * 0.7) / e;
  const fin = [
    [150 + r1 + 8, bas + 40],
    [150 + r1 * 0.96, bas + 92],
    [150 + r1 * 0.5, bas + 128],
    [150 + r1 * 0.66, bas + 166],
  ];
  for (const [lx, ly] of fin) points.push({ ...versPage(lx, ly), h: 1, lent: 1 });
  return { points, versPage };
}

export function creerFil({ page, dessous, dessus, reglages, reduit = false, montrerPoints = false }) {
  const calques = [dessous, dessus];
  let { points: trace, unite, largeur, bord, ligne, elan } = reglages();
  let pts = []; // points du fil : {x, y, h}
  let avance = []; // position de défilement à laquelle chaque point est atteint
  let troncons = [];
  let bouts = [];
  let reperes = {};
  let longueur = 0; // nombre de points dessinés (réel)
  let cible = 0;
  let dernier = -1;
  let image = 0;
  let arrivee = null;
  let pret = false;

  const boiteDe = (nom, origine) => {
    const el = page.querySelector(`[data-f="${nom}"]`);
    if (!el) return null;
    const cible = nom === 'fourchette' ? el.querySelector('svg') : el;
    const r = cible.getBoundingClientRect();
    return { left: r.left - origine.left, top: r.top - origine.top, width: r.width, height: r.height };
  };

  /** Transforme la liste de points d’appui en points de page. */
  function appuis() {
    const origine = page.getBoundingClientRect();
    const u = unite;
    const liste = [];
    let h = 0;
    for (const t of trace) {
      if (t.h !== undefined) h = t.h;
      const boite = boiteDe(t.a, origine);
      if (!boite) continue;
      if (t.pelote) {
        const { points } = pelote(boite, largeur, t);
        for (const p of points) liste.push(p);
        h = 1;
        continue;
      }
      const x = boite.left + boite.width * t.x + (t.dx ?? 0) * u;
      const y = boite.top + boite.height * t.y + (t.dy ?? 0) * u;
      if (t.boucle) {
        const rx = t.rl ? boite.width * t.rl : t.r * u;
        const ry = rx * (t.aplat ?? 1);
        const sens = t.sens ?? 1;
        const n = Math.round(Math.abs(t.tours ?? 1) * 8);
        const incl = ((t.incl ?? 0) * Math.PI) / 180;
        for (let k = 0; k <= n; k++) {
          const a = ((t.de + sens * 45 * k) * Math.PI) / 180;
          const hh = t.hs ? t.hs[Math.min(k, t.hs.length - 1)] : h;
          const ex = rx * Math.cos(a);
          const ey = ry * Math.sin(a);
          liste.push({ x: x + ex * Math.cos(incl) - ey * Math.sin(incl), y: y + ex * Math.sin(incl) + ey * Math.cos(incl), h: hh, nom: k === 0 ? t.nom : undefined });
        }
        if (t.hs) h = t.hs[t.hs.length - 1];
      } else {
        liste.push({ x, y, h, nom: t.nom, appui: true });
      }
    }
    return liste;
  }

  function mesurer() {
    ({ points: trace, unite, largeur, bord, ligne, elan } = reglages());
    const a = appuis();
    if (a.length < 2) return false;
    // 1. la courbe, en points serrés
    const brut = [];
    const deb = { x: 2 * a[0].x - a[1].x, y: 2 * a[0].y - a[1].y };
    const fin = { x: 2 * a.at(-1).x - a.at(-2).x, y: 2 * a.at(-1).y - a.at(-2).y };
    for (let i = 0; i < a.length - 1; i++) {
      const p0 = a[i - 1] ?? deb;
      const p3 = a[i + 2] ?? fin;
      const n = Math.max(2, Math.ceil(Math.hypot(a[i + 1].x - a[i].x, a[i + 1].y - a[i].y) / 2));
      courbe(p0, a[i], a[i + 1], p3, n, brut, { h: a[i].h, lent: a[i].lent ?? 0, appui: i });
    }
    brut.push({ ...a.at(-1), appui: a.length - 1 });
    // 2. rééchantillonnage régulier : un point tous les PAS pixels
    pts = [{ ...brut[0] }];
    reperes = {};
    let reste = PAS;
    let vuAppui = -1;
    for (let i = 1; i < brut.length; i++) {
      let p = brut[i - 1];
      const q = brut[i];
      let d = Math.hypot(q.x - p.x, q.y - p.y);
      while (d >= reste) {
        const k = reste / d;
        p = { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k };
        pts.push({ x: p.x, y: p.y, h: brut[i - 1].h, lent: brut[i - 1].lent });
        d -= reste;
        reste = PAS;
      }
      reste -= d;
      if (q.appui !== vuAppui) {
        vuAppui = q.appui;
        const nom = a[q.appui]?.nom;
        if (nom) reperes[nom] = pts.length - 1;
      }
    }
    // 3. l’avance : le fil suit une ligne de l’écran ; les boucles se rattrapent d’elles-mêmes,
    //    la pelote prend son temps (elle a droit à un cinquième d’écran de plus)
    const ecran = window.innerHeight;
    const nLent = pts.reduce((n, p) => n + (p.lent ? 1 : 0), 0);
    const parLent = nLent ? (ecran * 0.2) / nLent : 0;
    avance = new Float32Array(pts.length);
    let sommet = pts[0].y;
    let supplement = 0;
    for (let i = 0; i < pts.length; i++) {
      if (pts[i].lent) supplement += parLent;
      sommet = Math.max(sommet, pts[i].y);
      avance[i] = sommet + supplement;
    }
    // 4. la pelote prend de l’avance : le fil presse le pas sur le dernier écran pour que
    //    la fourchette se garnisse dès qu’elle arrive, pas une fois qu’elle est déjà passée
    const debut = pts.findIndex((p) => p.lent);
    const gain = ecran * (elan || 0);
    if (debut > 0 && gain > 0) {
      const but = avance[debut - 1];
      const fenetre = ecran * 0.9;
      for (let i = 0; i < pts.length; i++) {
        if (i >= debut) avance[i] -= gain;
        else if (avance[i] > but - fenetre) avance[i] = but - fenetre + ((avance[i] - (but - fenetre)) * (fenetre - gain)) / fenetre;
      }
    }
    return true;
  }

  const chemin = (i0, i1, fin) => {
    let d = '';
    for (let i = i0; i <= i1; i++) d += `${i === i0 ? 'M' : 'L'}${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}`;
    if (fin) d += `L${fin.x.toFixed(1)} ${fin.y.toFixed(1)}`;
    return d;
  };

  function construire() {
    for (const c of calques) c.replaceChildren();
    troncons = [];
    let i = 0;
    while (i < pts.length - 1) {
      const h = pts[i].h ? 1 : 0;
      let j = i;
      while (j < pts.length - 1 && j - i < TRONCON && (pts[j].h ? 1 : 0) === h) j++;
      if (j === i) j = i + 1;
      const g = creer('g', { visibility: 'hidden' }, calques[h]);
      const b = creer('path', { class: 'bord', 'stroke-width': largeur + bord * 2 }, g);
      const m = creer('path', { class: 'ame', 'stroke-width': largeur }, g);
      troncons.push({ i0: i, i1: j, g, b, m, etat: 0 });
      i = j;
    }
    bouts = calques.map((c) => {
      const g = creer('g', { visibility: 'hidden' }, c);
      creer('circle', { class: 'bout-bord', r: largeur / 2 + bord }, g);
      creer('circle', { class: 'bout-ame', r: largeur / 2 }, g);
      const raccord = creer('path', { class: 'ame', 'stroke-width': largeur }, g);
      return { g, raccord };
    });
    dernier = -1;
    if (montrerPoints) {
      const a = appuis();
      a.forEach((p, k) => {
        creer('circle', { cx: p.x, cy: p.y, r: 5, fill: p.h ? '#00f' : '#0ff', stroke: '#000' }, dessus);
        const t = creer('text', { x: p.x + 8, y: p.y - 6, 'font-size': 13, 'font-family': 'monospace', fill: '#000', stroke: '#fff', 'stroke-width': 3, 'paint-order': 'stroke' }, dessus);
        t.textContent = k;
      });
    }
  }

  /** Dessine le fil jusqu’au point n (nombre réel : le dernier tronçon est coupé au bon endroit). */
  function dessiner(n) {
    n = Math.max(0, Math.min(pts.length - 1, n));
    let c = troncons.findIndex((t) => n < t.i1);
    if (c < 0) c = troncons.length - 1;
    const de = dernier < 0 ? 0 : Math.min(dernier, c);
    const a = dernier < 0 ? troncons.length - 1 : Math.max(dernier, c);
    const entier = Math.floor(n);
    const k = n - entier;
    const tete =
      entier >= pts.length - 1
        ? pts.at(-1)
        : { x: pts[entier].x + (pts[entier + 1].x - pts[entier].x) * k, y: pts[entier].y + (pts[entier + 1].y - pts[entier].y) * k };
    for (let i = de; i <= a; i++) {
      const t = troncons[i];
      if (i < c) {
        if (t.etat !== 2) {
          t.b.setAttribute('d', chemin(t.i0, t.i1));
          t.m.setAttribute('d', chemin(Math.max(0, t.i0 - 1), t.i1));
          t.g.setAttribute('visibility', 'visible');
          t.etat = 2;
        }
      } else if (i > c) {
        if (t.etat !== 0) {
          t.g.setAttribute('visibility', 'hidden');
          t.etat = 0;
        }
      } else if (n <= 0.01) {
        t.g.setAttribute('visibility', 'hidden');
        t.etat = 0;
      } else {
        const j = Math.min(entier, t.i1);
        t.b.setAttribute('d', chemin(t.i0, j, tete));
        t.m.setAttribute('d', chemin(Math.max(0, t.i0 - 1), j, tete));
        t.g.setAttribute('visibility', 'visible');
        t.etat = 1;
      }
    }
    dernier = c;
    // le bout rond
    const h = pts[Math.min(entier, pts.length - 1)].h ? 1 : 0;
    const avant = pts[Math.max(0, entier - 1)];
    const dx = tete.x - avant.x;
    const dy = tete.y - avant.y;
    const dl = Math.hypot(dx, dy) || 1;
    bouts.forEach((b, i) => {
      const visible = i === h && n > 0.5;
      b.g.setAttribute('visibility', visible ? 'visible' : 'hidden');
      if (!visible) return;
      b.g.firstChild.setAttribute('cx', tete.x.toFixed(1));
      b.g.firstChild.setAttribute('cy', tete.y.toFixed(1));
      b.g.children[1].setAttribute('cx', tete.x.toFixed(1));
      b.g.children[1].setAttribute('cy', tete.y.toFixed(1));
      const recul = bord + 3;
      b.raccord.setAttribute('d', `M${(tete.x - (dx / dl) * recul).toFixed(1)} ${(tete.y - (dy / dl) * recul).toFixed(1)}L${tete.x.toFixed(1)} ${tete.y.toFixed(1)}`);
    });
  }

  /** Jusqu’où le fil doit être dessiné pour la position de défilement actuelle. */
  function viser() {
    if (reduit || montrerPoints) return pts.length - 1;
    const maxi = document.documentElement.scrollHeight - window.innerHeight;
    if (window.scrollY >= maxi - 2) return pts.length - 1;
    const y = window.scrollY - (page.getBoundingClientRect().top + window.scrollY) + window.innerHeight * ligne;
    // dernier point dont l’avance ne dépasse pas la ligne
    let a = 0;
    let b = pts.length - 1;
    while (a < b) {
      const m = (a + b + 1) >> 1;
      if (avance[m] <= y) a = m;
      else b = m - 1;
    }
    return Math.max(a, reperes.depart ?? 0);
  }

  let avant = 0;
  function pas(t) {
    image = 0;
    const dt = Math.min(0.05, (t - avant) / 1000 || 0.016);
    avant = t;
    if (arrivee) {
      const k = Math.min(1, (t - arrivee.debut) / arrivee.duree);
      const doux = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
      longueur = arrivee.vers * doux;
      if (k >= 1) arrivee = null;
    } else {
      const ecart = cible - longueur;
      longueur = Math.abs(ecart) < 0.3 ? cible : longueur + ecart * (1 - Math.exp(-dt * 7));
    }
    dessiner(longueur);
    if (arrivee || longueur !== cible) image = requestAnimationFrame(pas);
  }
  const relancer = () => {
    if (!pret) return;
    cible = viser();
    if (!image) {
      avant = performance.now();
      image = requestAnimationFrame(pas);
    }
  };

  function refaire() {
    if (!mesurer()) return;
    construire();
    pret = true;
    cible = viser();
    if (reduit || montrerPoints) {
      longueur = cible;
      dessiner(longueur);
      return;
    }
    longueur = Math.min(longueur, pts.length - 1);
    if (arrivee) arrivee.vers = cible;
    dessiner(longueur);
    relancer();
  }

  // premier tracé : le fil signe sous le nom, puis suit le défilement
  function demarrer({ delai = 0 } = {}) {
    if (!mesurer()) return;
    construire();
    pret = true;
    document.documentElement.classList.add('fil-pret');
    cible = viser();
    if (reduit || montrerPoints) {
      longueur = cible;
      dessiner(longueur);
    } else if (window.scrollY < 40) {
      longueur = 0;
      dessiner(0);
      arrivee = { debut: performance.now() + delai, duree: 1500, vers: cible };
      const attendre = (t) => {
        if (t < arrivee.debut) return requestAnimationFrame(attendre);
        avant = t;
        image = requestAnimationFrame(pas);
      };
      image = requestAnimationFrame(attendre);
    } else {
      longueur = cible;
      dessiner(longueur);
    }
    window.addEventListener('scroll', relancer, { passive: true });
    let attente = 0;
    let largeurVue = window.innerWidth;
    const observer = new ResizeObserver(() => {
      clearTimeout(attente);
      attente = setTimeout(() => {
        largeurVue = window.innerWidth;
        refaire();
      }, 120);
    });
    observer.observe(page);
    window.addEventListener('resize', () => {
      if (window.innerWidth !== largeurVue) return; // la page s’en charge
      relancer();
    });
  }

  return { demarrer, refaire, get points() { return pts.length; } };
}
