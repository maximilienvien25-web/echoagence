// Le motif de la page contact : des ondes. Elles partent du point final du titre (« Parlons-en. »), par groupes de
// trois, un trait puis ses deux échos de plus en plus faibles, et traversent lentement toute la page. Le curseur
// (ou le doigt) les écarte autour de lui, comme un caillou dans l'eau ; un clic, une lettre tapée ou le message
// qui part lancent une onde de plus, de là où ça se passe.
// Une seule toile 2D fixée à la fenêtre, quelques dizaines de cercles par image. La boucle s'arrête quand l'onglet
// est caché ; avec « animations réduites », le motif est dessiné une fois, immobile.

const PERIODE = 4.2; // secondes entre deux groupes
const ECHOS = [1, 0.5, 0.24]; // force du trait, puis de ses deux échos
const TEINTE = '245, 245, 247'; // le blanc du site

const borne = (v, min, max) => Math.min(max, Math.max(min, v));
const lisse = (a, b, v) => {
  const x = borne((v - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};

/**
 * @param {HTMLCanvasElement} toile  la toile, fixée à la fenêtre
 * @param {Element} ancre  l'élément d'où partent les ondes (le point du titre)
 * @returns {{ onde(x: number, y: number, reglages?: object): void }}  `onde` lance une onde depuis un point de la fenêtre
 */
export function creerOndes(toile, ancre) {
  const ctx = toile.getContext('2d');
  if (!ctx || !ancre) return { onde() {} };

  const reduit = window.matchMedia('(prefers-reduced-motion: reduce)');
  const curseur = { x: 0, y: 0, force: 0, cible: 0 };
  const ondes = []; // les ondes lancées par le visiteur : { x, y (dans la page), nee, vitesse, portee, force, echos }
  let largeur = 0;
  let hauteur = 0;
  let pas = 150; // distance entre deux groupes
  let ecart = 20; // distance entre un trait et son écho
  let temps = 1000 * PERIODE + 1.3; // l'horloge des ondes : loin de zéro, la page est déjà pleine d'ondes à l'arrivée
  let image = 0;
  let dernier = 0;
  let enAttente = false;

  function mesurer() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    largeur = toile.clientWidth;
    hauteur = toile.clientHeight;
    toile.width = Math.round(largeur * dpr);
    toile.height = Math.round(hauteur * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pas = borne(largeur * 0.118, 104, 176);
    ecart = pas * 0.135;
  }

  /** Un cercle, écarté autour du curseur s'il passe près de lui. */
  function cercle(cx, cy, rayon, alpha) {
    if (alpha < 0.004 || rayon < 0.5) return;
    // hors de la fenêtre : rien à tracer
    const dx = Math.max(-cx, 0, cx - largeur);
    const dy = Math.max(-cy, 0, cy - hauteur);
    const loin = Math.hypot(Math.max(cx, largeur - cx), Math.max(cy, hauteur - cy));
    if (rayon < Math.hypot(dx, dy) || rayon > loin) return;

    ctx.strokeStyle = `rgba(${TEINTE}, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    const mx = curseur.x - cx;
    const my = curseur.y - cy;
    const portee = borne(largeur * 0.1, 84, 132); // jusqu'où le curseur se fait sentir
    if (curseur.force < 0.01 || Math.abs(Math.hypot(mx, my) - rayon) > portee * 2.6) {
      ctx.arc(cx, cy, rayon, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }
    // près du curseur : cette partie du cercle est tracée point par point, chaque point repoussé loin de lui
    const angle = Math.atan2(my, mx);
    const demi = Math.min(Math.PI, (portee * 2.8) / rayon);
    const n = Math.min(160, Math.max(12, Math.ceil((demi * 2 * rayon) / 5)));
    const pousse = portee * 0.24 * curseur.force;
    for (let i = 0; i <= n; i++) {
      const a = angle - demi + (i / n) * demi * 2;
      let x = cx + Math.cos(a) * rayon;
      let y = cy + Math.sin(a) * rayon;
      const ex = x - curseur.x;
      const ey = y - curseur.y;
      const d = Math.hypot(ex, ey) || 1;
      const p = pousse * Math.exp(-(d * d) / (portee * portee));
      x += (ex / d) * p;
      y += (ey / d) * p;
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    if (demi < Math.PI) ctx.arc(cx, cy, rayon, angle + demi, angle - demi + Math.PI * 2);
    ctx.stroke();
  }

  function dessiner() {
    enAttente = false;
    ctx.clearRect(0, 0, largeur, hauteur);
    ctx.lineWidth = 1;

    // la source : le point du titre, là où il est en ce moment dans la fenêtre
    const r = ancre.getBoundingClientRect();
    const sx = r.left + r.width / 2;
    const sy = r.top + r.height / 2;
    // les ondes vont jusqu'au coin de la page le plus éloigné
    const page = document.documentElement;
    const gauche = -window.scrollX;
    const haut = -window.scrollY;
    const droite = gauche + Math.max(page.scrollWidth, largeur);
    const bas = haut + Math.max(page.scrollHeight, hauteur);
    const portee = Math.hypot(Math.max(sx - gauche, droite - sx), Math.max(sy - haut, bas - sy));
    const vitesse = pas / PERIODE;
    const depart = r.width * 0.5 + 10; // les ondes naissent un peu à l'écart du point

    for (let k = Math.floor(temps / PERIODE); ; k--) {
      const front = (temps - k * PERIODE) * vitesse;
      if (front - ecart * (ECHOS.length - 1) > portee) break;
      for (let j = 0; j < ECHOS.length; j++) {
        const rayon = front - j * ecart;
        if (rayon <= depart || rayon > portee) continue;
        const u = rayon / portee;
        cercle(sx, sy, rayon, 0.62 * ECHOS[j] * lisse(depart, depart + pas * 0.5, rayon) * (0.16 + 0.84 * (1 - u) ** 1.35));
      }
    }

    // les ondes lancées par le visiteur
    for (let i = ondes.length - 1; i >= 0; i--) {
      const o = ondes[i];
      const front = (temps - o.nee) * o.vitesse;
      if (front - ecart * (o.echos - 1) > o.portee) {
        ondes.splice(i, 1);
        continue;
      }
      for (let j = 0; j < o.echos; j++) {
        const rayon = front - j * ecart;
        if (rayon <= 2) continue;
        const u = borne(rayon / o.portee, 0, 1);
        cercle(o.x - window.scrollX, o.y - window.scrollY, rayon, o.force * ECHOS[j] * lisse(2, 26, rayon) * (1 - u) ** 1.6);
      }
    }
  }

  function tourner(maintenant) {
    image = requestAnimationFrame(tourner);
    const dt = Math.min((maintenant - dernier) / 1000, 0.05);
    dernier = maintenant;
    temps += dt;
    curseur.force += (curseur.cible - curseur.force) * (1 - Math.exp(-dt * 7));
    dessiner();
  }

  /** Lance ou arrête la boucle : elle ne tourne ni onglet caché, ni avec « animations réduites ». */
  function regler() {
    const anime = !document.hidden && !reduit.matches;
    if (anime && !image) {
      dernier = performance.now();
      image = requestAnimationFrame(tourner);
    } else if (!anime && image) {
      cancelAnimationFrame(image);
      image = 0;
    }
    if (reduit.matches) {
      ondes.length = 0;
      curseur.force = curseur.cible = 0;
      redessiner();
    }
  }

  /** Motif immobile : on ne le redessine que quand la page bouge (défilement, taille). */
  function redessiner() {
    if (image || enAttente) return;
    enAttente = true;
    requestAnimationFrame(dessiner);
  }

  function onde(x, y, { portee = 260, vitesse = 96, force = 0.4, echos = 1 } = {}) {
    if (reduit.matches || document.hidden) return;
    if (ondes.length >= 18) ondes.shift();
    ondes.push({ x: x + window.scrollX, y: y + window.scrollY, nee: temps, vitesse, portee, force, echos });
  }

  // le curseur écarte les ondes ; le doigt aussi, tant qu'il touche l'écran
  let dernierAppui = 0;
  window.addEventListener(
    'pointermove',
    (e) => {
      curseur.x = e.clientX;
      curseur.y = e.clientY;
      curseur.cible = 1;
    },
    { passive: true },
  );
  window.addEventListener(
    'pointerdown',
    (e) => {
      curseur.x = e.clientX;
      curseur.y = e.clientY;
      curseur.cible = 1;
      if (e.timeStamp - dernierAppui < 260) return;
      dernierAppui = e.timeStamp;
      onde(e.clientX, e.clientY, { portee: borne(largeur * 0.3, 190, 340), echos: 2 });
    },
    { passive: true },
  );
  const lacher = (e) => {
    if (e.pointerType !== 'mouse') curseur.cible = 0;
  };
  window.addEventListener('pointerup', lacher, { passive: true });
  window.addEventListener('pointercancel', lacher, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => (curseur.cible = 0));
  window.addEventListener('blur', () => (curseur.cible = 0));

  window.addEventListener('resize', () => {
    mesurer();
    redessiner();
  });
  window.addEventListener('scroll', redessiner, { passive: true });
  document.addEventListener('visibilitychange', regler);
  reduit.addEventListener('change', regler);
  // le titre se place une fois les polices arrivées : le motif immobile le suit
  document.fonts?.ready.then(redessiner);
  new ResizeObserver(redessiner).observe(document.body);

  mesurer();
  regler();
  redessiner();
  return { onde };
}
