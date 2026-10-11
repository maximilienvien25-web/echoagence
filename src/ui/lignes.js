// Fin de la galerie : deux traits bleus (à la manière de lusion.co), épais, aux bouts ronds.
// Le nuage de carrés de « Votre site ici » et du logo « echo » descend, se rassemble sur le départ des
// traits (scene/galerie : carrés et particules visent les points donnés ici), puis chaque trait se
// dessine au fil du défilement, en grandes courbes souples sur l'écran de fin, sous les textes, et sort par le
// bas de l'écran (sous la barre du bas de page, qui les recouvre).
//
// Coordonnées « de la vue » : celles de la galerie épinglée, qui remontent avec elle quand elle s'en va.
import { reglages } from '../config/reglages.js';
import { etat } from '../etat.js';

const borner = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Repère du dessin : écran de fin 1440 × 900, bouton Réserver centré en (720, 651). D'après le croquis validé :
// le premier trait entre par le haut, fait un crochet et longe le bord gauche avant de ressortir en bas ;
// le second longe le bord droit, fait une boucle à la hauteur du bouton et ressort en bas.
// Les deux partent d'au-dessus de l'écran de fin (là où flotte le nuage du logo), et le dernier point est
// prolongé jusque sous la barre du bas de page. Points de passage, et boucles
// { boucle: [cx, cy, r, angle de départ, angle d'arrivée] } (degrés, 0 = droite, 90 = bas, sens horaire).
const DESSIN = [
  {
    couleurs: ['#3442F2', '#3B4BF6'],
    trace: [[300, -270], [335, -140], [372, -20], [392, 55], [375, 112], [315, 165], [230, 235], [160, 305], [122, 385], [118, 470], [150, 540], [225, 615], [310, 695], [375, 785], [412, 880], [425, 960]],
  },
  {
    couleurs: ['#3FD8EE', '#3A9DF0'],
    trace: [[1060, -270], [1090, -130], [1110, 0], [1120, 95], [1150, 175], [1205, 255], [1272, 332], [1325, 400], [1346, 458], { boucle: [1248, 520, 62, 55, 370] }, [1306, 600], [1290, 668], [1248, 725], [1214, 782], [1194, 852], [1182, 925]],
  },
];
const BOUTON_DESSIN = [720, 651];
const POINTS_AMORCE = 32; // points du départ de chaque trait, visés par les carrés (scene/galerie)

/** Points de passage posés sur l'écran ; les boucles restent rondes (rayon × er) même sur un écran étroit. */
function developper(trace, vers, er) {
  const pts = [];
  for (const e of trace) {
    if (Array.isArray(e)) pts.push(vers(e));
    else {
      const [cx, cy, r, a0, a1] = e.boucle;
      const [x0, y0] = vers([cx, cy]);
      for (let a = a0; a <= a1 + 0.01; a += 15) pts.push([x0 + Math.cos((a * Math.PI) / 180) * r * er, y0 + Math.sin((a * Math.PI) / 180) * r * er]);
    }
  }
  return pts;
}

/** Spline de Catmull-Rom centripète (points denses). */
function spline(points) {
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
  return dense;
}

/** Polyligne rééchantillonnée à pas constant. */
function reechantillonner(dense, pas) {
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

/** Lissage gaussien le long du trait (sigma en échantillons) : aucun angle, des virages réguliers. Bouts fixes. */
function lisser(pts, sigma) {
  const R = Math.ceil(sigma * 2.5);
  const poids = Array.from({ length: 2 * R + 1 }, (_, k) => Math.exp(-((k - R) ** 2) / (2 * sigma * sigma)));
  const n = pts.length;
  return pts.map((p, i) => {
    const r = Math.min(R, i, n - 1 - i); // fenêtre symétrique qui se resserre vers les bouts
    let x = 0;
    let y = 0;
    let w = 0;
    for (let k = -r; k <= r; k++) {
      const q = pts[i + k];
      x += q[0] * poids[k + R];
      y += q[1] * poids[k + R];
      w += poids[k + R];
    }
    return [x / w, y / w];
  });
}

/** Écarts libres entre les contacts de la barre du bas : le trait y passe sans toucher un texte. */
function decalageLibre([xa, xb], obstacles, min, max) {
  const libre = (d) => xa + d >= min && xb + d <= max && obstacles.every(([g, h]) => xb + d <= g || xa + d >= h);
  const essais = [0, ...obstacles.flatMap(([g, h]) => [g - xb, h - xa])].sort((u, v) => Math.abs(u) - Math.abs(v));
  return essais.find(libre) ?? 0;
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
  const pied = document.querySelector('.pied');

  let W = 0;
  let H = 0;
  let dpr = 1;
  let scene = null;
  let efface = true;
  // Pour les particules WebGL (scene/galerie) : départ des traits en px de la fenêtre ([x, y] × 32 × 2),
  // part tracée de ce départ pour chaque trait, et horloge F où le trait atteint le début et la fin de son départ.
  const amorce = new Float32Array(2 * POINTS_AMORCE * 2);
  const tete = new Float32Array(2);
  const arrivee = new Float32Array(4);
  etat.galerie.lignes = { amorce, tete, arrivee, epaisseur: 18, pret: false };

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
    // (le bouton peut être tenu plus haut pendant sa formation : on retire ce décalage)
    const bx = b.left + b.width / 2;
    const by = H + (b.top - (etat.galerie.boutonDecalage ?? 0) + b.height / 2 - f.top);
    const sx = Math.min(1, W / 1440);
    const sy = Math.min(1, H / 900);
    const er = Math.max(sx, 0.45);
    const vers = ([x, y]) => [bx + (x - BOUTON_DESSIN[0]) * sx, by + (y - BOUTON_DESSIN[1]) * sy];
    const epaisseur = W < 768 ? t.epaisseurMobile : t.epaisseur;
    const pas = 2;
    // Barre du bas de page : les traits la traversent jusqu'en bas de l'écran, entre les contacts.
    const piedHaut = H + f.height;
    const sortie = piedHaut + (pied?.offsetHeight ?? 0) + epaisseur * 2;
    const marge = epaisseur / 2 + 16;
    const obstacles = pied
      ? [...pied.querySelectorAll('.logo, li')].map((el) => el.getBoundingClientRect()).map((r) => [r.left - marge, r.right + marge])
      : [];
    const lignes = DESSIN.map((dessin) => {
      // tracé lissé (gaussien, ~18 px sur grand écran)
      const pts = lisser(reechantillonner(spline(developper(dessin.trace, vers, er)), pas), 9 * er);
      // prolongé dans sa direction jusqu'en bas de la barre du bas de page
      const [ax, ay] = pts[pts.length - 2];
      const [px, py] = pts[pts.length - 1];
      const pente = py > ay ? (px - ax) / (py - ay) : 0;
      if (py < sortie) pts.push([px + pente * (sortie - py), sortie]);
      // passage dans la barre du bas : décalé en douceur s'il toucherait un contact
      const xA = px + pente * (piedHaut - py);
      const xB = px + pente * (sortie - py);
      const d = decalageLibre([Math.min(xA, xB), Math.max(xA, xB)], obstacles, marge, W - marge);
      if (d) {
        const y0 = piedHaut - H * 0.6;
        for (const q of pts) {
          const u = borner((q[1] - y0) / (piedHaut - y0));
          q[0] += d * u * u * (3 - 2 * u);
        }
      }
      const chemin = reechantillonner(pts, pas);
      const n = chemin.length;
      const trace = new Path2D();
      chemin.forEach(([x, y], i) => (i ? trace.lineTo(x, y) : trace.moveTo(x, y)));
      // Avancée le long du trait : la descente compte, et les passages qui remontent ou vont de côté (la boucle)
      // comptent aussi, à 60 % de leur longueur : ils se dessinent au fil du défilement au lieu d'apparaître d'un coup.
      const avancee = new Float32Array(n);
      for (let i = 1; i < n; i++) {
        const dy = chemin[i][1] - chemin[i - 1][1];
        avancee[i] = avancee[i - 1] + Math.max(dy, 0.6 * Math.hypot(chemin[i][0] - chemin[i - 1][0], dy));
      }
      const [x0, y0] = chemin[0];
      const [x1, y1] = chemin[n - 1];
      const degrade = ctx.createLinearGradient(x0, y0, x1, y1);
      degrade.addColorStop(0, dessin.couleurs[0]);
      degrade.addColorStop(1, dessin.couleurs[1]);
      return { chemin, trace, avancee, longueur: n * pas, degrade };
    });
    const nAmorce = Math.round((t.amorce * H) / pas);
    return { lignes, epaisseur, pas, nAmorce };
  }

  function jusquA(avancee, u) {
    if (avancee[0] > u) return 0;
    let a = 0;
    let b = avancee.length - 1;
    while (a < b) {
      const m = (a + b + 1) >> 1;
      if (avancee[m] <= u) a = m;
      else b = m - 1;
    }
    return a;
  }

  return {
    mettreAJour() {
      const F = etat.galerie.F;
      const t = reglages.lignes;
      if (F <= 0 || !etat.galerie.plageF) {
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
      // La tête de chaque trait descend avec le défilement, sans à-coup : elle part du nuage (F = lignes.depart),
      // reste à l'écran en descendant doucement, et sort par le bas tout en bas de la page.
      const [s0, s1] = etat.galerie.plageF;
      const sDebut = s0 + t.depart * (s1 - s0);
      const sFin = Math.max(sDebut + 1, document.documentElement.scrollHeight - H);
      const parcouru = Math.min(Math.max(0, window.scrollY - sDebut), sFin - sDebut);
      etat.galerie.lignes.epaisseur = epaisseur;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = epaisseur;

      lignes.forEach((ligne, k) => {
        const n = ligne.chemin.length - 1;
        const g = ligne.avancee[n - 1] / (sFin - sDebut); // avancée du trait par px de défilement
        const iTete = parcouru >= sFin - sDebut ? n : window.scrollY <= sDebut ? 0 : jusquA(ligne.avancee, parcouru * g);
        const longueur = iTete * pas;
        // Horloge F où la tête part, et durée pour parcourir le départ : les particules s'y posent juste à temps.
        arrivee[k * 2] = t.depart;
        arrivee[k * 2 + 1] = ligne.avancee[nAmorce] / g / Math.max(1, s1 - s0);
        tete[k] = borner(iTete / nAmorce);
        if (longueur > 0.5) {
          ctx.save();
          ctx.translate(0, haut);
          ctx.setLineDash([longueur, ligne.longueur + 10]);
          ctx.strokeStyle = ligne.degrade;
          ctx.stroke(ligne.trace);
          ctx.restore();
        }
        // Départ du trait, en px de la fenêtre, pour les particules qui viennent s'y poser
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
