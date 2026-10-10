// Fin de la galerie : chaque plaque dorée se défait en petites formes (comme les confettis de l'accueil),
// qui prennent la couleur de leur trait et le construisent ; le trait file ensuite au fil du défilement,
// selon le dessin validé (4 traits : violet avec une boucle à gauche, jaune vers la droite, bleu et rose
// qui passent derrière la phrase de fin, rose qui traverse le bouton Réserver).
//
// Derrière la phrase, le trait s'efface en fondu ; les lettres, elles, prennent sa couleur, comme une
// vitre teintée : une 2e toile au-dessus du texte, où la trace du trait est découpée à la forme des
// lettres (la phrase redessinée en masque, mot par mot, à la place exacte du texte HTML). Là où un trait traverse le bouton : bord vif et lueur de sa
// couleur. Les chemins sont fixes ; seule l'horloge F (celle du bouton) fait avancer leur tracé.
import { reglages } from '../config/reglages.js';
import { etat } from '../etat.js';
import { hasard } from '../lib/hasard.js';

const borner = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lisse = (a, b, v) => {
  const t = borner((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const OR = [230, 200, 116];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// Le dessin, relevé sur une capture 1440 × 900 où le bouton Réserver est centré en (720, 651).
// De gauche à droite au départ : un trait par plaque (triées de gauche à droite).
const DESSIN = [
  {
    couleur: '#8B5CF6',
    points: [
      [297, -20], [297, 40], [310, 120], [326, 200], [331, 290], [322, 348], [300, 392], [262, 445], [222, 495],
      [175, 528], [120, 525], [70, 497], [48, 456], [62, 418], [115, 396], [163, 405], [188, 440], [198, 490],
      [203, 550], [193, 612], [170, 690], [140, 780], [105, 880], [92, 940],
    ],
  },
  {
    couleur: '#FFC531',
    points: [
      [496, -20], [505, 80], [516, 124], [548, 156], [605, 184], [700, 214], [850, 250], [975, 274], [1040, 295],
      [1100, 352], [1147, 412], [1160, 480], [1170, 545], [1192, 600], [1245, 645], [1300, 676], [1365, 694],
      [1428, 735], [1480, 780],
    ],
  },
  {
    couleur: '#3B5BFF',
    points: [
      [615, -20], [614, 50], [594, 96], [553, 168], [516, 240], [502, 300], [505, 338], [540, 372], [600, 432],
      [656, 480], [716, 528], [790, 570], [860, 604], [929, 672], [979, 732], [1030, 816], [1066, 888], [1090, 945],
    ],
  },
  {
    couleur: '#FF4FA0',
    points: [
      [1117, -20], [1117, 80], [1111, 140], [1088, 168], [1040, 186], [990, 190], [948, 178], [925, 152], [925, 124],
      [940, 104], [968, 95], [1000, 106], [1027, 132], [1043, 160], [1053, 200], [1054, 240], [1040, 266],
      [1000, 308], [951, 336], [903, 362], [866, 396], [836, 432], [805, 468], [771, 516], [742, 562], [727, 600],
      [721, 651], [719, 708], [708, 756], [683, 804], [656, 852], [633, 890], [612, 940],
    ],
  },
];
const BOUTON_DESSIN = [720, 651];

/** Spline de Catmull-Rom centripète, échantillonnée finement, lissée, puis rééchantillonnée tous les `pas` px. */
function courbe(points, pas) {
  const fin = [];
  const p = [points[0], ...points, points[points.length - 1]];
  const d = (a, b) => Math.max(1e-3, Math.hypot(b[0] - a[0], b[1] - a[1]) ** 0.5);
  for (let i = 1; i < p.length - 2; i++) {
    const [p0, p1, p2, p3] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    const t1 = d(p0, p1);
    const t2 = t1 + d(p1, p2);
    const t3 = t2 + d(p2, p3);
    for (let k = 0; k < 24; k++) {
      const t = t1 + ((t2 - t1) * k) / 24;
      const m = (a, b, ta, tb) => [((tb - t) * a[0] + (t - ta) * b[0]) / (tb - ta), ((tb - t) * a[1] + (t - ta) * b[1]) / (tb - ta)];
      const A1 = m(p0, p1, 0, t1);
      const A2 = m(p1, p2, t1, t2);
      const A3 = m(p2, p3, t2, t3);
      const B1 = m(A1, A2, 0, t2);
      const B2 = m(A2, A3, t1, t3);
      fin.push(m(B1, B2, t1, t2));
    }
  }
  fin.push(points[points.length - 1]);
  // lissage léger (moyenne glissante), pour gommer les petites cassures du relevé
  for (let passe = 0; passe < 3; passe++) {
    for (let i = 1; i < fin.length - 1; i++) {
      fin[i] = [(fin[i - 1][0] + 2 * fin[i][0] + fin[i + 1][0]) / 4, (fin[i - 1][1] + 2 * fin[i][1] + fin[i + 1][1]) / 4];
    }
  }
  // rééchantillonnage à pas constant (longueur d'arc)
  const sortie = [fin[0]];
  let [ax, ay] = fin[0];
  let reste = pas;
  for (let i = 1; i < fin.length; i++) {
    const [bx, by] = fin[i];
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
  const vitre = creer('traits traits--vitre'); // au-dessus de la phrase, en « produit »
  const ctx = toile.getContext('2d');
  const cv = vitre.getContext('2d');
  const vue = document.querySelector('.galerie__vue');
  const finSection = document.querySelector('.fin');
  const titre = document.querySelector('.fin__titre');
  const bouton = document.querySelector('.fin .bouton--grand');

  let W = 0;
  let H = 0;
  let dpr = 1;
  let lignes = null;
  let efface = true;
  let masque = null;
  const tampon = document.createElement('canvas'); // trace sur la phrase, avant découpe aux lettres
  const ct = tampon.getContext('2d');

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
    lignes = null;
  });

  /** Rectangle d'un élément de la fin de page, dans la mise en page finale (coordonnées de la vue). */
  function rectFinal(el) {
    const f = finSection.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    // Une fois la galerie partie, le haut de la fin de page est au bas de la vue : y = H.
    return { l: r.left, r: r.right, t: H + (r.top - f.top), b: H + (r.bottom - f.top) };
  }

  /** Masque des lettres de la phrase (même police, même place que le texte HTML), en px de la toile. */
  function masqueTitre() {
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
    c.textBaseline = 'alphabetic';
    const range = document.createRange();
    const marcheur = document.createTreeWalker(titre, NodeFilter.SHOW_TEXT);
    for (let noeud = marcheur.nextNode(); noeud; noeud = marcheur.nextNode()) {
      const texte = noeud.textContent;
      const re = /\S+/g;
      for (let mot = re.exec(texte); mot; mot = re.exec(texte)) {
        range.setStart(noeud, mot.index);
        range.setEnd(noeud, mot.index + mot[0].length);
        const r = range.getBoundingClientRect();
        const metrique = c.measureText(mot[0]);
        c.fillText(mot[0], r.left - r0.left, r.top - r0.top + metrique.fontBoundingBoxAscent);
      }
    }
    return m;
  }

  function preparer() {
    const t = reglages.traits;
    masque = masqueTitre();
    tampon.width = masque.width;
    tampon.height = masque.height;
    const plaques = (galerie.plaques?.() ?? []).sort((a, b) => a.x - b.x);
    const B = rectFinal(bouton);
    const T = rectFinal(titre);
    const bx = (B.l + B.r) / 2;
    const by = (B.t + B.b) / 2;
    const sx = Math.min(1, W / 1440);
    const sy = Math.min(1, H / 900);
    const pas = 3;
    return DESSIN.map((dessin, k) => {
      const pts = dessin.points.map(([x, y]) => [bx + (x - BOUTON_DESSIN[0]) * sx, by + (y - BOUTON_DESSIN[1]) * sy]);
      // Avant le dessin : il part de sa plaque (ou d'un peu plus haut s'il n'y en a pas).
      const p = plaques.length ? plaques[Math.round((k * (plaques.length - 1)) / 3)] : null;
      const haut = pts[0];
      const depart = p ? [borner(p.x, 16, W - 16), p.y] : [haut[0], haut[1] - H * 0.3];
      const milieu = [(depart[0] + haut[0]) / 2 + (k < 2 ? -1 : 1) * 30 * sx, (depart[1] + haut[1]) / 2];
      const chemin = courbe([depart, milieu, ...pts], pas);
      const n = chemin.length;
      // Par point : proximité de la phrase (fondu du trait), et passage dans le bouton.
      const fondu = new Float32Array(n);
      let entree = -1;
      let sortie = -1;
      chemin.forEach(([x, y], i) => {
        const dx = Math.max(T.l - x, 0, x - T.r);
        const dy = Math.max(T.t - y, 0, y - T.b);
        fondu[i] = lisse(0, 46, Math.hypot(dx, dy));
        const dans = x > B.l && x < B.r && y > B.t && y < B.b;
        if (dans && entree < 0) entree = i;
        if (!dans && entree >= 0 && sortie < 0) sortie = i;
      });
      const r = hasard(97 + k * 31);
      const particules = Array.from({ length: t.particules }, (_, i) => ({
        x: depart[0] + (r() - 0.5) * 46,
        y: depart[1] + (r() - 0.5) * 11,
        dx: (r() - 0.5) * 2,
        dy: (r() - 0.5) * 2 - 0.6,
        envol: 18 + 50 * r(),
        type: Math.floor(r() * 3),
        taille: 2 + 2.6 * r(),
        rot: r() * 6.28,
        tourne: (r() - 0.5) * 9,
        place: i / t.particules,
        retard: r() * 0.06,
      }));
      return { couleur: rgb(dessin.couleur), chemin, pas, fondu, entree, sortie, particules, titre: T };
    });
  }

  function forme(type, taille) {
    if (type === 0) {
      ctx.beginPath();
      ctx.arc(0, 0, taille / 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 1) {
      ctx.fillRect(-taille / 2, -taille / 2, taille, taille);
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -taille * 0.6);
      ctx.lineTo(taille * 0.55, taille * 0.4);
      ctx.lineTo(-taille * 0.55, taille * 0.4);
      ctx.closePath();
      ctx.fill();
    }
  }

  /** Aura du bouton : bord vif et lueur de la couleur des traits qui le traversent. */
  function aura(liste) {
    if (!bouton) return;
    bouton.style.boxShadow = liste
      .filter((a) => a.force > 0.01)
      .map(({ couleur: [r, g, b], force: f }) =>
        [
          `0 0 0 ${(2.5 * f).toFixed(2)}px rgb(${r} ${g} ${b} / ${f.toFixed(3)})`,
          `0 0 ${(18 * f).toFixed(1)}px ${(5 * f).toFixed(1)}px rgb(${r} ${g} ${b} / ${(0.85 * f).toFixed(3)})`,
          `0 0 ${(70 * f).toFixed(1)}px ${(22 * f).toFixed(1)}px rgb(${r} ${g} ${b} / ${(0.45 * f).toFixed(3)})`,
        ].join(', '),
      )
      .join(', ');
  }

  function effacer() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, toile.width, toile.height);
    cv.setTransform(1, 0, 0, 1, 0, 0);
    cv.clearRect(0, 0, vitre.width, vitre.height);
  }

  return {
    mettreAJour() {
      const F = etat.galerie.F;
      const t = reglages.traits;
      if (F <= 0) {
        if (lignes) aura([]);
        lignes = null;
        if (!efface) effacer();
        efface = true;
        return;
      }
      lignes ??= preparer();
      efface = false;
      const haut = Math.min(0, vue?.getBoundingClientRect().top ?? 0);
      const d = t.desagregation;
      const rec = t.reconstruction;
      const mobile = W < 768;
      const epaisseur = mobile ? t.epaisseurMobile : t.epaisseur;
      const epaisseurVitre = mobile ? t.vitreMobile : t.vitre;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      cv.setTransform(dpr, 0, 0, dpr, 0, 0);
      cv.clearRect(0, 0, W, H);
      ctx.lineCap = cv.lineCap = 'round';
      ctx.lineJoin = cv.lineJoin = 'round';
      const auras = [];
      ct.setTransform(1, 0, 0, 1, 0, 0);
      ct.clearRect(0, 0, tampon.width, tampon.height);

      for (const ligne of lignes) {
        const { chemin, pas, fondu, couleur } = ligne;
        const [cr, cg, cb] = couleur;
        const n = chemin.length - 1;
        const amorce = Math.min(n, Math.round((t.amorce * H) / pas)); // début construit par les particules
        // Où en est la tête du trait (en points) : construite par les particules, puis elle file.
        const tete =
          F < rec
            ? amorce * lisse(d * 0.6, rec, F)
            : amorce + (n - amorce) * (1 - (1 - borner((F - rec) / (t.fin - rec))) ** 1.6);
        const fin = Math.min(n, Math.floor(tete));

        // 1. Le trait, sous les textes (son fondu derrière la phrase est fait plus bas, d'un seul geste).
        ctx.strokeStyle = `rgb(${cr},${cg},${cb})`;
        ctx.lineWidth = epaisseur;
        if (fin > 0) {
          ctx.beginPath();
          ctx.moveTo(chemin[0][0], chemin[0][1] + haut);
          for (let k = 1; k <= fin; k++) ctx.lineTo(chemin[k][0], chemin[k][1] + haut);
          ctx.stroke();
        }

        // 2. La vitre : sur la phrase, un trait large de sa couleur (dessiné dans le tampon, découpé plus bas).
        const T = ligne.titre;
        ct.setTransform(dpr, 0, 0, dpr, -T.l * dpr, -T.t * dpr);
        ct.lineCap = 'round';
        ct.lineJoin = 'round';
        ct.strokeStyle = `rgb(${cr},${cg},${cb})`;
        ct.lineWidth = epaisseurVitre;
        ct.filter = `blur(${(epaisseurVitre * 0.12).toFixed(1)}px)`; // bords doux : une vitre, pas un aplat
        ct.beginPath();
        let ouvert = false;
        let trace = false;
        for (let k = 0; k <= fin; k++) {
          if (fondu[k] < 1) {
            if (ouvert) ct.lineTo(chemin[k][0], chemin[k][1]);
            else ct.moveTo(chemin[k][0], chemin[k][1]);
            ouvert = true;
            trace = true;
          } else ouvert = false;
        }
        if (trace) ct.stroke();
        ct.filter = 'none';

        // 3. Le bouton : lueurs fixes là où le trait entre et ressort, et aura.
        if (ligne.entree >= 0) {
          auras.push({ couleur, force: lisse(ligne.entree - 6, ligne.entree + 50, tete) });
          for (const k of [ligne.entree, ligne.sortie]) {
            if (k < 0) continue;
            const v = lisse(k - 6, k + 40, tete);
            if (v <= 0) continue;
            const [x, y] = chemin[k];
            const r = 46 * v;
            const g = ctx.createRadialGradient(x, y + haut, 0, x, y + haut, r);
            g.addColorStop(0, `rgba(${cr},${cg},${cb},0.75)`);
            g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x, y + haut, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 4. Les particules : la plaque se défait, elles prennent la couleur du trait et rejoignent leur place.
        for (const p of ligne.particules) {
          const place = p.place * amorce;
          if (place <= tete - 1) continue; // déjà fondue dans le trait
          const e1 = 1 - (1 - lisse(0, d, F - p.retard)) ** 2;
          const e2 = lisse(d * 0.6 + p.place * (rec - d) * 0.9, rec + p.retard, F);
          const ex = p.x + p.dx * p.envol * e1;
          const ey = p.y + p.dy * p.envol * e1;
          const q = chemin[Math.min(n, Math.round(place))];
          const x = ex + (q[0] - ex) * e2;
          const y = ey + (q[1] - ey) * e2 + haut;
          const m = lisse(d * 0.3, d, F);
          ctx.fillStyle = `rgb(${(OR[0] + (cr - OR[0]) * m) | 0},${(OR[1] + (cg - OR[1]) * m) | 0},${(OR[2] + (cb - OR[2]) * m) | 0})`;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(p.rot + p.tourne * e1 * (1 - e2));
          forme(p.type, p.taille * (1 - 0.4 * e2));
          ctx.restore();
        }
      }
      // Fondu des traits derrière la phrase : on gomme sa zone avec un bord très doux.
      {
        const T = lignes[0].titre;
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.filter = 'blur(16px)';
        ctx.fillStyle = '#000';
        ctx.fillRect(T.l - 6, T.t - 6 + haut, T.r - T.l + 12, T.b - T.t + 12);
        ctx.restore();
      }

      // La vitre : la trace découpée à la forme des lettres, posée sur la phrase (semi-translucide).
      ct.setTransform(1, 0, 0, 1, 0, 0);
      ct.globalCompositeOperation = 'destination-in';
      ct.drawImage(masque, 0, 0);
      ct.globalCompositeOperation = 'source-over';
      const T = lignes[0].titre;
      cv.setTransform(1, 0, 0, 1, 0, 0);
      cv.globalAlpha = reglages.traits.opaciteVitre;
      cv.drawImage(tampon, Math.round(T.l * dpr), Math.round((T.t + haut) * dpr));
      cv.globalAlpha = 1;
      aura(auras);
    },
  };
}
