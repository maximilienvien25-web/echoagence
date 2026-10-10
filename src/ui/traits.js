// Fin de la galerie : les plaques dorées des tableaux éclatent en petites formes (comme les confettis de
// l'accueil), qui dérivent, prennent la couleur de leur trait puis s'enroulent dans son départ ; chaque
// trait se dessine ensuite au fil du défilement, à mesure qu'il entre dans l'écran.
//
// Les tracés reprennent le dessin validé (violet avec une boucle à gauche, jaune vers la droite, bleu et
// rose qui passent derrière la phrase, rose qui traverse le bouton), redessinés en courbes régulières :
// splines tendues et boucles parfaitement circulaires.
//
// Derrière la phrase, le trait s'efface en fondu ; les lettres qu'il traverse prennent un léger glacis de
// sa couleur (calque précalculé, découpé à la forme des lettres). Le bouton traversé : bord vif et lueur.
// Tout ce qui est coûteux est calculé une fois ; à chaque image, on ne fait que poser des calques.
import { reglages } from '../config/reglages.js';
import { etat } from '../etat.js';
import { hasard } from '../lib/hasard.js';

const borner = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lisse = (a, b, v) => {
  const t = borner((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const douce = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const OR = [230, 200, 116];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// Repère du dessin : capture 1440 × 900, bouton Réserver centré en (720, 651).
// Un tracé = des points de passage, et des boucles { boucle: [cx, cy, r, angle de départ, angle d'arrivée] }
// (degrés, sens des aiguilles d'une montre à l'écran : 0 = droite, 90 = bas).
const DESSIN = [
  {
    couleur: '#8B5CF6',
    trace: [[300, -60], [310, 110], [330, 250], [318, 345], [262, 432], { boucle: [124, 462, 78, 45, 380] }, [192, 600], [168, 700], [134, 820], [108, 960]],
  },
  {
    couleur: '#FFC531',
    trace: [[500, -60], [505, 60], [532, 140], [604, 186], [760, 228], [960, 268], [1062, 312], [1136, 402], [1162, 520], [1194, 604], [1262, 662], [1362, 702], [1500, 792]],
  },
  {
    couleur: '#3B5BFF',
    trace: [[615, -60], [612, 40], [586, 112], [541, 192], [509, 272], [507, 332], [546, 388], [640, 466], [760, 550], [880, 616], [962, 702], [1030, 812], [1080, 952]],
  },
  {
    couleur: '#FF4FA0',
    trace: [[1117, -60], [1117, 60], [1104, 128], { boucle: [986, 148, 54, 60, 375] }, [1030, 252], [990, 302], [920, 350], [860, 402], [810, 466], [766, 530], [736, 592], [722, 651], [718, 722], [700, 792], [662, 862], [626, 952]],
  },
];
const BOUTON_DESSIN = [720, 651];

/** Spline de Catmull-Rom centripète (tension régulière), échantillonnée à pas constant (px). */
function spline(points, pas) {
  const p = [points[0], ...points, points[points.length - 1]];
  const d = (a, b) => Math.max(1e-3, Math.hypot(b[0] - a[0], b[1] - a[1]) ** 0.5);
  const dense = [];
  for (let i = 1; i < p.length - 2; i++) {
    const [p0, p1, p2, p3] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    const t1 = d(p0, p1);
    const t2 = t1 + d(p1, p2);
    const t3 = t2 + d(p2, p3);
    const n = Math.max(8, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 2));
    for (let k = 0; k < n; k++) {
      const t = t1 + ((t2 - t1) * k) / n;
      const m = (a, b, ta, tb) => [((tb - t) * a[0] + (t - ta) * b[0]) / (tb - ta), ((tb - t) * a[1] + (t - ta) * b[1]) / (tb - ta)];
      const B1 = m(m(p0, p1, 0, t1), m(p1, p2, t1, t2), 0, t2);
      const B2 = m(m(p1, p2, t1, t2), m(p2, p3, t2, t3), t1, t3);
      dense.push(m(B1, B2, t1, t2));
    }
  }
  dense.push(points[points.length - 1]);
  // rééchantillonnage à pas constant (longueur d'arc)
  const sortie = [dense[0]];
  let [ax, ay] = dense[0];
  let reste = pas;
  for (let i = 1; i < dense.length; i++) {
    const [bx, by] = dense[i];
    let l = Math.hypot(bx - ax, by - ay);
    while (l >= reste) {
      const u = reste / l;
      ax += (bx - ax) * u;
      ay += (by - ay) * u;
      sortie.push([ax, ay]);
      l -= reste;
      reste = pas;
    }
    reste -= l;
    [ax, ay] = [bx, by];
  }
  return sortie;
}

export function creerTraits({ galerie }) {
  const creer = (classe) => {
    const c = document.createElement('canvas');
    c.className = classe;
    c.setAttribute('aria-hidden', 'true');
    document.body.append(c);
    return c;
  };
  const toile = creer('traits'); // sous les textes
  const vitre = creer('traits traits--vitre'); // au-dessus de la phrase : le glacis des lettres
  const ctx = toile.getContext('2d');
  const cv = vitre.getContext('2d');
  const vue = document.querySelector('.galerie__vue');
  const finSection = document.querySelector('.fin');
  const titre = document.querySelector('.fin__titre');
  const bouton = document.querySelector('.fin .bouton--grand');

  let W = 0;
  let H = 0;
  let dpr = 1;
  let scene = null; // tout ce qui est précalculé (tracés, calques, particules)
  let efface = true;

  function dimensionner() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [toile, vitre]) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
  }
  dimensionner();
  window.addEventListener('resize', () => {
    dimensionner();
    scene = null;
  });

  /** Rectangle d'un élément de la fin de page dans la mise en page finale (coordonnées de la vue). */
  function rectFinal(el) {
    const f = finSection.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    // Une fois la galerie partie, le haut de la fin de page est au bas de la vue : y = H.
    return { l: r.left, r: r.right, t: H + (r.top - f.top), b: H + (r.bottom - f.top) };
  }

  /** Masque des lettres de la phrase (même police, même place que le texte HTML), en px de la toile. */
  function masqueLettres() {
    const r0 = titre.getBoundingClientRect();
    const m = document.createElement('canvas');
    m.width = Math.ceil(r0.width * dpr) + 2;
    m.height = Math.ceil(r0.height * dpr) + 2;
    const c = m.getContext('2d');
    const st = getComputedStyle(titre);
    c.scale(dpr, dpr);
    c.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
    if ('fontStretch' in c) c.fontStretch = 'semi-expanded';
    if ('letterSpacing' in c) c.letterSpacing = st.letterSpacing;
    c.fillStyle = '#fff';
    const range = document.createRange();
    const marcheur = document.createTreeWalker(titre, NodeFilter.SHOW_TEXT);
    for (let noeud = marcheur.nextNode(); noeud; noeud = marcheur.nextNode()) {
      const re = /\S+/g;
      for (let mot = re.exec(noeud.textContent); mot; mot = re.exec(noeud.textContent)) {
        range.setStart(noeud, mot.index);
        range.setEnd(noeud, mot.index + mot[0].length);
        const r = range.getBoundingClientRect();
        c.fillText(mot[0], r.left - r0.left, r.top - r0.top + c.measureText(mot[0]).fontBoundingBoxAscent);
      }
    }
    return m;
  }

  function preparer() {
    const t = reglages.traits;
    const plaques = (galerie.plaques?.() ?? []).sort((a, b) => a.x - b.x);
    const B = rectFinal(bouton);
    const T = rectFinal(titre);
    const bx = (B.l + B.r) / 2;
    const by = (B.t + B.b) / 2;
    const sx = Math.min(1, W / 1440);
    const sy = Math.min(1, H / 900);
    const sr = Math.max(sx, 0.45); // rayon des boucles : elles restent rondes sur un écran étroit
    const vers = ([x, y]) => [bx + (x - BOUTON_DESSIN[0]) * sx, by + (y - BOUTON_DESSIN[1]) * sy];
    const mobile = W < 768;
    const epaisseur = mobile ? t.epaisseurMobile : t.epaisseur;
    const largeurVitre = mobile ? t.vitreMobile : t.vitre;
    const pas = 2;

    // Fondu derrière la phrase : un rectangle aux bords très doux, gommé des traits (calculé une fois).
    const marge = 40;
    const gomme = document.createElement('canvas');
    gomme.width = Math.ceil((T.r - T.l + marge * 2) * dpr);
    gomme.height = Math.ceil((T.b - T.t + marge * 2) * dpr);
    {
      const g = gomme.getContext('2d');
      g.scale(dpr, dpr);
      g.filter = `blur(${marge * 0.42}px)`;
      g.fillStyle = '#000';
      g.fillRect(marge * 0.85, marge * 0.85, T.r - T.l + marge * 0.3, T.b - T.t + marge * 0.3);
    }
    const lettres = masqueLettres();

    const lignes = DESSIN.map((dessin, k) => {
      // Tracé dans la vue : points convertis, boucles construites après conversion (rondes)
      const pts = [];
      for (const e of dessin.trace) {
        if (Array.isArray(e)) pts.push(vers(e));
        else {
          const [cx, cy, r, a0, a1] = e.boucle;
          const [x0, y0] = vers([cx, cy]);
          const rr = r * sr;
          for (let a = a0; a <= a1 + 0.01; a += 15) {
            const ar = (a * Math.PI) / 180;
            pts.push([x0 + Math.cos(ar) * rr, y0 + Math.sin(ar) * rr]);
          }
        }
      }
      // Départ : sa plaque (ou un peu au-dessus du dessin s'il n'y en a pas), relié en douceur au tracé.
      const p = plaques.length ? plaques[Math.round((k * (plaques.length - 1)) / 3)] : null;
      const haut = pts[0];
      const depart = p ? [borner(p.x, 16, W - 16), p.y] : [haut[0], haut[1] - H * 0.3];
      const chemin = spline([depart, [depart[0], depart[1] + 40 * sy], ...pts.slice(1)], pas);
      const n = chemin.length;

      const trace = new Path2D();
      chemin.forEach(([x, y], i) => (i ? trace.lineTo(x, y) : trace.moveTo(x, y)));
      // Plus bas atteint jusqu'ici (croissant) : sert à dessiner le trait à mesure qu'il entre dans l'écran.
      const plusBas = new Float32Array(n);
      let entreeTitre = -1;
      let sortieTitre = -1;
      let entree = -1;
      let sortie = -1;
      chemin.forEach(([x, y], i) => {
        plusBas[i] = Math.max(i ? plusBas[i - 1] : -Infinity, y);
        if (x > T.l && x < T.r && y > T.t && y < T.b) {
          if (entreeTitre < 0) entreeTitre = i;
          sortieTitre = i;
        }
        const dans = x > B.l && x < B.r && y > B.t && y < B.b;
        if (dans && entree < 0) entree = i;
        if (!dans && entree >= 0 && sortie < 0) sortie = i;
      });

      // Glacis des lettres : le passage du trait, flouté, découpé aux lettres (calculé une fois).
      let glacis = null;
      if (entreeTitre >= 0) {
        glacis = document.createElement('canvas');
        glacis.width = lettres.width;
        glacis.height = lettres.height;
        const g = glacis.getContext('2d');
        g.setTransform(dpr, 0, 0, dpr, -T.l * dpr, -T.t * dpr);
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.strokeStyle = dessin.couleur;
        g.lineWidth = largeurVitre;
        g.filter = `blur(${(largeurVitre * 0.35).toFixed(1)}px)`;
        g.stroke(trace);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.filter = 'none';
        g.globalCompositeOperation = 'destination-in';
        g.drawImage(lettres, 0, 0);
      }

      const r = hasard(97 + k * 31);
      const particules = Array.from({ length: t.particules }, (_, i) => {
        const a = r() * Math.PI * 2;
        const v = 0.35 + 0.65 * r();
        return {
          x: depart[0] + (r() - 0.5) * 60 * Math.max(sx, 0.5),
          y: depart[1] + (r() - 0.5) * 14,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v * 0.7 - 0.35,
          envol: (70 + 130 * r()) * Math.max(sx, 0.6),
          type: Math.floor(r() * 3),
          taille: (3.2 + 3.6 * r()) * (mobile ? 0.75 : 1),
          rot: r() * 6.28,
          tourne: (r() - 0.5) * 6,
          ph: r() * 6.28,
          place: (i + r() * 0.5) / t.particules, // sa place le long du départ du trait
          retard: r(),
        };
      });
      return { couleur: rgb(dessin.couleur), hex: dessin.couleur, chemin, trace, plusBas, entreeTitre, sortieTitre, entree, sortie, glacis, particules, tete: 0, longueur: n * pas };
    });
    return { lignes, T, gomme, marge, epaisseur, pas };
  }

  function forme(c, type, taille) {
    if (type === 0) {
      c.beginPath();
      c.arc(0, 0, taille / 2, 0, Math.PI * 2);
      c.fill();
    } else if (type === 1) {
      c.fillRect(-taille / 2, -taille / 2, taille, taille);
    } else {
      c.beginPath();
      c.moveTo(0, -taille * 0.6);
      c.lineTo(taille * 0.55, taille * 0.4);
      c.lineTo(-taille * 0.55, taille * 0.4);
      c.closePath();
      c.fill();
    }
  }

  /** Aura du bouton : bord vif et lueur de la couleur des traits qui le traversent. */
  let auraPrecedente = '';
  function aura(liste) {
    if (!bouton) return;
    const valeur = liste
      .filter((a) => a.force > 0.01)
      .map(({ couleur: [r, g, b], force: f }) =>
        [
          `0 0 0 ${(2.5 * f).toFixed(2)}px rgb(${r} ${g} ${b} / ${f.toFixed(3)})`,
          `0 0 ${(18 * f).toFixed(1)}px ${(5 * f).toFixed(1)}px rgb(${r} ${g} ${b} / ${(0.8 * f).toFixed(3)})`,
          `0 0 ${(70 * f).toFixed(1)}px ${(22 * f).toFixed(1)}px rgb(${r} ${g} ${b} / ${(0.4 * f).toFixed(3)})`,
        ].join(', '),
      )
      .join(', ');
    if (valeur !== auraPrecedente) bouton.style.boxShadow = auraPrecedente = valeur;
  }

  function effacer() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, toile.width, toile.height);
    cv.setTransform(1, 0, 0, 1, 0, 0);
    cv.clearRect(0, 0, vitre.width, vitre.height);
  }

  /** Index du dernier point dont tout le tracé jusque-là reste au-dessus de y (dichotomie sur plusBas). */
  function jusquA(plusBas, y) {
    if (plusBas[0] > y) return 0;
    let a = 0;
    let b = plusBas.length - 1;
    while (a < b) {
      const m = (a + b + 1) >> 1;
      if (plusBas[m] <= y) a = m;
      else b = m - 1;
    }
    return a;
  }

  let temps = 0;

  return {
    mettreAJour(dt = 1 / 60) {
      const F = etat.galerie.F;
      const t = reglages.traits;
      if (F <= 0) {
        if (scene) aura([]);
        scene = null;
        if (!efface) effacer();
        efface = true;
        return;
      }
      scene ??= preparer();
      efface = false;
      temps += dt;
      const { lignes, T, gomme, marge, epaisseur, pas } = scene;
      const haut = Math.min(0, vue?.getBoundingClientRect().top ?? 0);
      const d = t.desagregation;
      const rec = t.reconstruction;
      const suivi = 1 - Math.exp(-dt * t.suivi);
      // Le trait est dessiné jusqu'à une ligne un peu au-dessus du bas de l'écran (coordonnées de la vue).
      const horizon = H * t.horizon - haut;
      const amorce = Math.round((t.amorce * H) / pas);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      cv.setTransform(1, 0, 0, 1, 0, 0);
      cv.clearRect(0, 0, vitre.width, vitre.height);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const auras = [];

      for (const ligne of lignes) {
        const { chemin, couleur, hex } = ligne;
        const n = chemin.length - 1;
        // Tête voulue : le départ est construit par les particules (F), le reste suit le défilement.
        const parParticules = F < rec ? amorce * lisse(d * 0.8, rec, F) : n;
        const voulue = Math.min(parParticules, Math.max(F >= rec ? amorce : 0, jusquA(ligne.plusBas, horizon)));
        ligne.tete += (voulue - ligne.tete) * suivi;
        if (Math.abs(voulue - ligne.tete) < 0.05) ligne.tete = voulue;
        const tete = ligne.tete;
        const longueur = tete * pas;

        // 1. Le trait : tout le tracé, montré jusqu'à la tête (pointillé d'un seul tiret, sans recalcul).
        if (longueur > 0.5) {
          ctx.save();
          ctx.translate(0, haut);
          ctx.setLineDash([longueur, ligne.longueur + 10]);
          ctx.strokeStyle = hex;
          ctx.lineWidth = epaisseur;
          ctx.stroke(ligne.trace);
          ctx.restore();
        }

        // 2. Glacis des lettres : il apparaît à mesure que la tête traverse la phrase.
        if (ligne.glacis) {
          const v = lisse(ligne.entreeTitre - 10, ligne.sortieTitre + 10, tete);
          if (v > 0) {
            cv.globalAlpha = v * t.opaciteVitre;
            cv.drawImage(ligne.glacis, Math.round(T.l * dpr), Math.round((T.t + haut) * dpr));
            cv.globalAlpha = 1;
          }
        }

        // 3. Le bouton : lueurs là où le trait entre et ressort, et aura.
        if (ligne.entree >= 0) {
          auras.push({ couleur, force: lisse(ligne.entree - 8, ligne.entree + 60, tete) });
          const [cr, cg, cb] = couleur;
          for (const k of [ligne.entree, ligne.sortie]) {
            if (k < 0) continue;
            const v = lisse(k - 8, k + 50, tete);
            if (v <= 0) continue;
            const [x, y] = chemin[k];
            const r = 44 * v;
            const g = ctx.createRadialGradient(x, y + haut, 0, x, y + haut, r);
            g.addColorStop(0, `rgba(${cr},${cg},${cb},0.7)`);
            g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x, y + haut, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 4. Les particules : la plaque éclate, elles dérivent en prenant la couleur du trait, puis
        //    s'enroulent dans son départ, une à une (celles du début d'abord).
        if (F < rec + 0.02) {
          const [cr, cg, cb] = couleur;
          const teinte = lisse(d * 0.2, d * 1.1, F);
          ctx.fillStyle = `rgb(${(OR[0] + (cr - OR[0]) * teinte) | 0},${(OR[1] + (cg - OR[1]) * teinte) | 0},${(OR[2] + (cb - OR[2]) * teinte) | 0})`;
          for (const p of ligne.particules) {
            const place = p.place * amorce;
            if (place < tete - 1) continue; // déjà fondue dans le trait
            const e1 = 1 - (1 - lisse(p.retard * d * 0.3, d, F)) ** 3; // éclatement (ralentit en finissant)
            const debut = d * 0.8 + p.place * (rec - d * 0.8) * 0.75;
            const e2 = douce(borner((F - debut) / (rec - debut)));
            const flotte = (1 - e2) * e1;
            const ex = p.x + p.vx * p.envol * e1 + Math.sin(temps * 1.3 + p.ph) * 4 * flotte;
            const ey = p.y + p.vy * p.envol * e1 + Math.cos(temps * 1.1 + p.ph) * 3 * flotte;
            const q = chemin[Math.min(n, Math.round(place))];
            const x = ex + (q[0] - ex) * e2;
            const y = ey + (q[1] - ey) * e2 + haut;
            ctx.save();
            ctx.globalAlpha = 1 - lisse(0.85, 1, e2) * 0.6;
            ctx.translate(x, y);
            ctx.rotate(p.rot + p.tourne * e1 * (1 - e2) + temps * 0.6 * flotte);
            forme(ctx, p.type, p.taille * (1 - 0.35 * e2));
            ctx.restore();
          }
        }
      }

      // Fondu des traits derrière la phrase (calque précalculé).
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.drawImage(gomme, Math.round((T.l - marge) * dpr), Math.round((T.t - marge + haut) * dpr));
      ctx.restore();
      aura(auras);
    },
  };
}
