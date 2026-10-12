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

// Repère du dessin : écran de fin 1440 × 900, bouton Réserver centré en (720, 651). Tracé de la capture validée
// (11 octobre) : le bleu entre par le bord gauche, ondule et ressort en bas ; le cyan entre par le haut, fait une
// boucle, part en grande courbe sur la droite et ressort en bas.
// Chaque trait est une B-spline cubique (points de contrôle ajustés sur le tracé, courbure continue) : des courbes
// parfaitement fluides, sans les petites ondulations d'un tracé à la main.
// En largeur, le dessin suit la largeur de l'écran ; en hauteur, il est en px autour du bouton (réduit sous 900 px).
// Le début de chaque trait est une amorce hors champ, au-dessus de l'écran de fin, là où flotte le nuage du logo ;
// le dernier point est prolongé jusque sous la barre du bas de page.
// { boucle: [...] } : des points de contrôle qui gardent leurs proportions sur un écran étroit.
const DESSIN = [
  {
    couleurs: ['#3442F2', '#3B4BF6'],
    // téléphone (repère 390 × 844, bouton en 195, 328) : un dessin à part, en hauteur — il longe le bord gauche,
    // passe sous le bouton et ressort à droite
    mobile: [[150, -360], [135, -250], [110, -120], [60, 20], [16, 130], [12, 260], [22, 380], [110, 450], [250, 470], [360, 530], [382, 640], [382, 760], [382, 860]],
    controle: [[320, -300], [280, -271], [198, -215], [78, -138], [-51, -60], [-136, 79], [-54, 205], [106, 233], [229, 334], [179, 477], [99, 622], [212, 725], [375, 739], [489, 823], [519, 926], [521, 975]],
  },
  {
    couleurs: ['#3FD8EE', '#3A9DF0'],
    // téléphone : une boucle en haut à droite, le bord droit, sous le bouton, et ressort à gauche
    mobile: [[230, -360], [238, -250], [244, -130], [250, -30], [282, 62], [306, 120], [266, 160], [212, 122], [226, 58], [288, 42], [356, 130], [382, 250], [378, 360], [290, 440], [140, 480], [30, 540], [8, 650], [8, 760], [8, 860]],
    controle: [
      [640, -300], [627, -267], [618, -198], [657, -106], [742, -47], [836, -11], [931, 23], [1025, 59],
      { boucle: [[1097, 128], [1149, 230], [1096, 323], [988, 271], [990, 159], [1079, 95]] },
      [1184, 88], [1270, 145], [1322, 233], [1350, 330], [1353, 432], [1316, 526], [1251, 604], [1187, 682], [1149, 777], [1137, 875], [1131, 942], [1132, 975],
    ],
  },
];
const BOUTON_DESSIN = [720, 651];
const BOUTON_MOBILE = [195, 328]; // repère du dessin téléphone : écran 390 × 844
const POINTS_AMORCE = 32; // points du départ de chaque trait, visés par les carrés (scene/galerie)

/** Points de contrôle posés sur l'écran ; une boucle garde ses proportions (échelle eb autour de son centre). */
function developper(controle, vers, eb) {
  const pts = [];
  for (const e of controle) {
    if (Array.isArray(e)) pts.push(vers(e));
    else {
      const n = e.boucle.length;
      const cx = e.boucle.reduce((s, q) => s + q[0], 0) / n;
      const cy = e.boucle.reduce((s, q) => s + q[1], 0) / n;
      const [x0, y0] = vers([cx, cy]);
      for (const [x, y] of e.boucle) pts.push([x0 + (x - cx) * eb[0], y0 + (y - cy) * eb[1]]);
    }
  }
  return pts;
}

/** B-spline cubique serrée (nœuds uniformes) : passe par le premier et le dernier point, approche les autres. */
function bspline(P, echantillons) {
  const K = P.length;
  const n = K - 3;
  const noeuds = [0, 0, 0, ...Array.from({ length: n + 1 }, (_, i) => i / n), 1, 1, 1];
  const sortie = [];
  for (let s = 0; s <= echantillons; s++) {
    const t = s / echantillons;
    const k = Math.min(n - 1, Math.floor(t * n)) + 3; // intervalle [noeuds[k], noeuds[k + 1]]
    // de Boor
    const d = [0, 1, 2, 3].map((j) => [...P[j + k - 3]]);
    for (let r = 1; r <= 3; r++) {
      for (let j = 3; j >= r; j--) {
        const i = j + k - 3;
        const a = (t - noeuds[i]) / (noeuds[i + 4 - r] - noeuds[i] || 1);
        d[j] = [(1 - a) * d[j - 1][0] + a * d[j][0], (1 - a) * d[j - 1][1] + a * d[j][1]];
      }
    }
    sortie.push(d[3]);
  }
  return sortie;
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
    const sx = W / 1440;
    const sy = Math.min(1, H / 900);
    const etroit = W < 768;
    const eb = etroit ? [Math.max(sx, 0.45), Math.max(sx, 0.45)] : [sx, sy];
    const vers = etroit
      ? ([x, y]) => [bx + (x - BOUTON_MOBILE[0]) * (W / 390), by + (y - BOUTON_MOBILE[1])]
      : ([x, y]) => [bx + (x - BOUTON_DESSIN[0]) * sx, by + (y - BOUTON_DESSIN[1]) * sy];
    const epaisseur = etroit ? t.epaisseurMobile : t.epaisseur;
    const pas = 2;
    // Barre du bas de page : les traits la traversent jusqu'en bas de l'écran, entre les contacts.
    const piedHaut = H + f.height;
    const sortie = piedHaut + (pied?.offsetHeight ?? 0) + epaisseur * 2;
    const marge = epaisseur / 2 + 16;
    const traces = DESSIN.map((dessin) => {
      const pts = reechantillonner(bspline(developper(etroit ? dessin.mobile : dessin.controle, vers, eb), 2000), pas);
      // prolongé dans sa direction jusqu'en bas de la barre du bas de page
      const [ax, ay] = pts[pts.length - 2];
      const [px, py] = pts[pts.length - 1];
      const pente = py > ay ? (px - ax) / (py - ay) : 0;
      if (py < sortie) pts.push([px + pente * (sortie - py), sortie]);
      const xA = px + pente * (piedHaut - py);
      const xB = px + pente * (sortie - py);
      return { pts, passage: [Math.min(xA, xB), Math.max(xA, xB)] };
    });
    // Les contacts se placent entre les traits (dans le plus grand espace libre où ils tiennent)…
    const liens = pied?.querySelector('.pied__liens');
    const logo = pied?.querySelector('.logo');
    if (liens) {
      liens.style.translate = '';
      const rl = liens.getBoundingClientRect();
      const bords = [marge, ...traces.flatMap((t) => [t.passage[0] - marge, t.passage[1] + marge]), W - marge].sort((u, v) => u - v);
      const rlogo = logo?.getBoundingClientRect();
      const finLogo = rlogo && rlogo.bottom > rl.top && rlogo.top < rl.bottom ? rlogo.right + 24 : 0; // logo sur la même ligne
      let meilleur = null;
      for (let i = 0; i + 1 < bords.length; i += 2) {
        const g = Math.max(bords[i], finLogo);
        const d = bords[i + 1];
        if (d - g >= rl.width && (!meilleur || d - g > meilleur[1] - meilleur[0])) meilleur = [g, d];
      }
      if (meilleur) liens.style.translate = `${((meilleur[0] + meilleur[1]) / 2 - (rl.left + rl.width / 2)).toFixed(1)}px 0`;
    }
    // … et si un trait toucherait encore un contact (écran étroit), son passage se décale en douceur.
    const obstacles = pied
      ? [...pied.querySelectorAll('.logo, li')].map((el) => el.getBoundingClientRect()).map((r) => [r.left - marge, r.right + marge])
      : [];
    const lignes = DESSIN.map((dessin, k) => {
      const { pts, passage } = traces[k];
      const d = decalageLibre(passage, obstacles, marge, W - marge);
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
      // Téléphone : pas de traits (lignes.surTelephone).
      if (W < 768 && !t.surTelephone) {
        if (!efface) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, toile.width, toile.height);
          efface = true;
        }
        etat.galerie.lignes.pret = false;
        etat.galerie.lignes.sansTraits = true;
        return;
      }
      etat.galerie.lignes.sansTraits = false;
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
