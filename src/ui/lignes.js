// Fin de la galerie : deux traits bleus (à la manière de lusion.co), épais, aux bouts ronds.
// Le nuage de carrés de « Votre site ici » et du logo « echo » descend, se rassemble sur le départ des
// traits (scene/galerie : carrés et particules visent les points donnés ici), puis chaque trait se
// dessine au fil du défilement, en grandes courbes souples sur l'écran de fin, sous les textes.
//
// Coordonnées « de la vue » : celles de la galerie épinglée, qui remontent avec elle quand elle s'en va.
import { reglages } from '../config/reglages.js';
import { etat } from '../etat.js';

const borner = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Repère du dessin : écran de fin 1440 × 900, bouton Réserver centré en (720, 651).
// Les deux traits partent d'au-dessus (là où flotte le nuage), puis dessinent l'écran de fin.
// Points de passage, et boucles { boucle: [cx, cy, r, angle de départ, angle d'arrivée] } (degrés, 0 = droite, 90 = bas).
const DESSIN = [
  {
    couleurs: ['#3442F2', '#3B4BF6'],
    trace: [[690, -270], [640, -140], [520, -10], [330, 110], [175, 260], [120, 420], [170, 590], [320, 720], [540, 800], [800, 830], [1090, 900], [1320, 1010]],
  },
  {
    couleurs: ['#3FD8EE', '#3A9DF0'],
    trace: [[750, -270], [820, -150], [960, -30], [1150, 70], [1290, 170], { boucle: [1215, 300, 105, -40, 250] }, [1120, 360], [1150, 470], [1260, 560], [1300, 690], [1180, 800], [960, 860], [740, 960], [600, 1060]],
  },
];
const BOUTON_DESSIN = [720, 651];
const POINTS_AMORCE = 32; // points du départ de chaque trait, visés par les carrés (scene/galerie)

/** Spline de Catmull-Rom centripète, échantillonnée à pas constant (px). */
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

export function creerLignes() {
  const toile = document.createElement('canvas');
  toile.className = 'lignes';
  toile.setAttribute('aria-hidden', 'true');
  document.body.append(toile);
  const ctx = toile.getContext('2d');
  const vue = document.querySelector('.galerie__vue');
  const finSection = document.querySelector('.fin');
  const bouton = document.querySelector('.fin .bouton--grand');

  let W = 0;
  let H = 0;
  let dpr = 1;
  let scene = null;
  let efface = true;
  // Départ des traits, en px de la fenêtre, pour les carrés WebGL : [x, y] × 32 × 2, et la part déjà tracée.
  const amorce = new Float32Array(2 * POINTS_AMORCE * 2);
  etat.galerie.lignes = { amorce, tete: 0, epaisseur: 18, pret: false };

  function dimensionner() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    toile.width = Math.round(W * dpr);
    toile.height = Math.round(H * dpr);
  }
  dimensionner();
  window.addEventListener('resize', () => {
    dimensionner();
    scene = null;
  });

  function preparer() {
    const t = reglages.lignes;
    const f = finSection.getBoundingClientRect();
    const b = bouton.getBoundingClientRect();
    // Une fois la galerie partie, le haut de la fin de page est au bas de la vue : y = H.
    const bx = b.left + b.width / 2;
    const by = H + (b.top + b.height / 2 - f.top);
    const sx = Math.min(1, W / 1440);
    const sy = Math.min(1, H / 900);
    const sr = Math.max(sx, 0.45);
    const vers = ([x, y]) => [bx + (x - BOUTON_DESSIN[0]) * sx, by + (y - BOUTON_DESSIN[1]) * sy];
    const mobile = W < 768;
    const epaisseur = mobile ? t.epaisseurMobile : t.epaisseur;
    const pas = 2;
    const lignes = DESSIN.map((dessin) => {
      const pts = [];
      for (const e of dessin.trace) {
        if (Array.isArray(e)) pts.push(vers(e));
        else {
          const [cx, cy, r, a0, a1] = e.boucle;
          const [x0, y0] = vers([cx, cy]);
          for (let a = a0; a <= a1 + 0.01; a += 15) {
            const ar = (a * Math.PI) / 180;
            pts.push([x0 + Math.cos(ar) * r * sr, y0 + Math.sin(ar) * r * sr]);
          }
        }
      }
      const chemin = spline(pts, pas);
      const n = chemin.length;
      const trace = new Path2D();
      chemin.forEach(([x, y], i) => (i ? trace.lineTo(x, y) : trace.moveTo(x, y)));
      const plusBas = new Float32Array(n);
      chemin.forEach(([, y], i) => (plusBas[i] = Math.max(i ? plusBas[i - 1] : -Infinity, y)));
      const [x0, y0] = chemin[0];
      const [x1, y1] = chemin[n - 1];
      const degrade = ctx.createLinearGradient(x0, y0, x1, y1);
      degrade.addColorStop(0, dessin.couleurs[0]);
      degrade.addColorStop(1, dessin.couleurs[1]);
      return { chemin, trace, plusBas, longueur: n * pas, degrade, tete: 0, translation: 0 };
    });
    const nAmorce = Math.round((t.amorce * H) / pas);
    return { lignes, epaisseur, pas, nAmorce };
  }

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

  return {
    mettreAJour(dt = 1 / 60) {
      const F = etat.galerie.F;
      const t = reglages.lignes;
      if (F <= 0) {
        scene = null;
        etat.galerie.lignes.pret = false;
        if (!efface) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, toile.width, toile.height);
        }
        efface = true;
        return;
      }
      scene ??= preparer();
      efface = false;
      const { lignes, epaisseur, pas, nAmorce } = scene;
      const haut = Math.min(0, vue?.getBoundingClientRect().top ?? 0);
      const suivi = 1 - Math.exp(-dt * t.suivi);
      const horizon = H * t.horizon - haut;
      // Le départ se trace à mesure que les carrés s'y posent (horloge F), le reste suit le défilement.
      const teteAmorce = borner((F - t.departAmorce) / (t.finAmorce - t.departAmorce));
      etat.galerie.lignes.tete = teteAmorce;
      etat.galerie.lignes.epaisseur = epaisseur;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = epaisseur;

      lignes.forEach((ligne, k) => {
        const n = ligne.chemin.length - 1;
        const voulue = teteAmorce < 1 ? nAmorce * teteAmorce : Math.max(nAmorce, Math.min(n, jusquA(ligne.plusBas, horizon)));
        ligne.tete += (voulue - ligne.tete) * (teteAmorce < 1 ? 1 : suivi);
        const longueur = ligne.tete * pas;
        if (longueur > 0.5) {
          ctx.save();
          ctx.translate(0, haut);
          ctx.setLineDash([longueur, ligne.longueur + 10]);
          ctx.strokeStyle = ligne.degrade;
          ctx.stroke(ligne.trace);
          ctx.restore();
        }
        // Départ du trait, en px de la fenêtre, pour les carrés qui viennent s'y poser
        for (let i = 0; i < POINTS_AMORCE; i++) {
          const [x, y] = ligne.chemin[Math.min(n, Math.round((i / (POINTS_AMORCE - 1)) * nAmorce))];
          amorce[(k * POINTS_AMORCE + i) * 2] = x;
          amorce[(k * POINTS_AMORCE + i) * 2 + 1] = y + haut;
        }
      });
      etat.galerie.lignes.pret = true;
    },
  };
}
