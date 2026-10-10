// Fin de la galerie : les plaques dorées des tableaux se défont en petites formes (comme les confettis de
// l'accueil), qui prennent la couleur de leur trait, se rassemblent et construisent un trait fin ; chaque
// trait se prolonge au fil du défilement en courbes souples (une boucle), comme un geste de stylo.
//
// Tout est piloté par l'horloge F (celle du bouton Réserver) ; la petite ondulation, elle, vit avec le temps.
// Coordonnées « de la vue » : celles de la galerie épinglée, qui remontent avec elle quand elle s'en va.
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

/**
 * Chemin d'un trait, tracé « à la tortue » : la direction tourne doucement (ondulations) et, à un endroit,
 * fait un tour complet (une boucle). La courbure ne saute jamais : le trait reste fluide.
 */
function chemin(depart, cap0, graine, W, H, longueur, temps, { repousseurs = [], evite = [], cible = null } = {}) {
  const r = hasard(graine);
  const pas = 4;
  const n = Math.round(longueur / pas);
  const P1 = 520 + 420 * r();
  const P2 = 1200 + 700 * r();
  const A1 = (0.0026 + 0.002 * r()) * (r() < 0.5 ? -1 : 1);
  const A2 = 0.0016 + 0.0012 * r();
  const ph1 = r() * 6.28;
  const ph2 = r() * 6.28;
  const boucles = [longueur * (0.18 + 0.2 * r()), longueur * (0.55 + 0.25 * r())];
  const sigma = 60 + 35 * r();
  const sens = [r() < 0.5 ? -1 : 1, r() < 0.5 ? -1 : 1];
  const tour = (2 * Math.PI) / (sigma * Math.sqrt(2 * Math.PI));
  const pts = new Float32Array((n + 1) * 2);
  const tension = new Float32Array(n + 1); // 0 → 1 : proximité d'un repousseur (vibration, étincelles)
  let x = depart.x;
  let y = depart.y;
  let cap = cap0;
  pts[0] = x;
  pts[1] = y;
  const bord = W * 0.025;
  let traverse = cible ? -1 : null; // distance où le trait entre dans la cible (le bouton)
  let presTexte = 0; // proximité d'un texte (au pas précédent)
  let atteinte = false;
  for (let i = 1; i <= n; i++) {
    const s = i * pas;
    let k = A1 * Math.sin((2 * Math.PI * s) / P1 + ph1 + temps * 0.35) + A2 * Math.sin((2 * Math.PI * s) / P2 + ph2);
    let calme = 1;
    for (let b = 0; b < 2; b++) {
      k += sens[b] * tour * Math.exp(-0.5 * ((s - boucles[b]) / sigma) ** 2);
      calme *= 1 - Math.exp(-0.5 * ((s - boucles[b]) / (sigma * 2.2)) ** 2);
    }
    // Il descend la page sans se presser, et rebondit sur les bords de l'écran.
    k += 0.0009 * Math.sin(Math.PI / 2 - cap) * calme * (1 - presTexte);
    if (x < bord) k += 0.012 * Math.sin(0 - cap);
    if (x > W - bord) k += 0.012 * Math.sin(Math.PI - cap);
    // Incompatibles : en approchant du nuage de carrés ou du bouton, il est repoussé (comme deux aimants).
    let t = 0;
    for (const q of repousseurs) {
      const dx = x - q.x;
      const dy = y - q.y;
      const d = Math.hypot(dx, dy);
      const portee = q.r * 2.1;
      if (d < portee) {
        const f = (1 - d / portee) ** 2;
        k += 0.05 * f * Math.sin(Math.atan2(dy, dx) - cap);
        t = Math.max(t, borner((q.r * 1.8 - d) / (q.r * 0.8)));
      }
    }
    // Les textes : le trait les contourne en glissant le long (comme l'eau autour d'un rocher), jamais dessus.
    let pres = 0;
    for (const z of evite) {
      const nx = Math.max(z.l, Math.min(x, z.r));
      const ny = Math.max(z.t, Math.min(y, z.b));
      const dx = x - nx;
      const dy = y - ny;
      const d = Math.hypot(dx, dy);
      const marge = 90;
      if (d < marge) {
        const dedans = d < 0.01;
        const a = dedans ? (y - (z.t + z.b) / 2 < 0 ? -Math.PI / 2 : Math.PI / 2) : Math.atan2(dy, dx);
        // tangente la plus proche de la direction actuelle ; tout près, on s'écarte franchement
        const t1 = a + Math.PI / 2;
        const t2 = a - Math.PI / 2;
        const tangente = Math.cos(t1 - cap) > Math.cos(t2 - cap) ? t1 : t2;
        const u = 1 - d / marge;
        const voulu = u > 0.75 || dedans ? a : tangente;
        k += 0.05 * u * Math.sin(voulu - cap);
        pres = Math.max(pres, u);
      }
    }
    presTexte = pres;
    // La cible (le bouton) : il y va, la traverse, puis repart.
    if (cible && !atteinte) {
      const dx = cible.x - x;
      const dy = cible.y - y;
      const d = Math.hypot(dx, dy);
      if (d < H * 1.1) k += 0.012 * Math.min(1, (H * 1.1 - d) / (H * 0.4)) * Math.sin(Math.atan2(dy, dx) - cap);
      if (Math.abs(dx) < cible.l / 2 && Math.abs(dy) < cible.h / 2) {
        if (traverse < 0) traverse = s;
      } else if (traverse >= 0) atteinte = true;
    }
    cap += k * pas;
    x += Math.cos(cap) * pas;
    y += Math.sin(cap) * pas;
    pts[i * 2] = x;
    pts[i * 2 + 1] = y;
    tension[i] = t;
  }
  return { pts, pas, tension, traverse };
}

export function creerTraits({ galerie }) {
  const toile = document.createElement('canvas');
  toile.className = 'traits';
  toile.setAttribute('aria-hidden', 'true');
  document.body.append(toile);
  const ctx = toile.getContext('2d');
  const vue = document.querySelector('.galerie__vue');

  let W = 0;
  let H = 0;
  let dpr = 1;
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
    lignes = null;
  });

  let lignes = null; // une par plaque : départ, cap, couleur, particules
  let temps = 0;
  let efface = true;

  function preparer() {
    const t = reglages.traits;
    const plaques = (galerie.plaques?.() ?? []).slice(0, 4);
    if (!plaques.length) return null;
    return plaques.map((p, k) => {
      const depart = { x: borner(p.x, 24, W - 24), y: p.y };
      const gauche = depart.x < W / 2;
      const r = hasard(97 + k * 31);
      const particules = Array.from({ length: t.particules }, (_, i) => ({
        x: depart.x + (r() - 0.5) * 46,
        y: depart.y + (r() - 0.5) * 11,
        dx: (r() - 0.5) * 2,
        dy: (r() - 0.5) * 2 - 0.6,
        envol: 18 + 50 * r(),
        type: Math.floor(r() * 3),
        taille: 2 + 2.6 * r(),
        rot: r() * 6.28,
        tourne: (r() - 0.5) * 9,
        place: i / t.particules, // sa place le long du début du trait
        retard: r() * 0.06,
      }));
      // Deux partent vers le bord de leur côté, deux vers le milieu : les traits vont partout.
      const versLeBord = k % 2 === 0;
      return {
        depart,
        cap: Math.PI / 2 + (gauche === versLeBord ? 1 : -1) * (versLeBord ? 1.05 : 0.45),
        couleur: rgb(t.couleurs[k % t.couleurs.length]),
        graine: 11 + k * 7,
        traverse: k % 2 === 1,
        particules,
      };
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

  /** Point du chemin à la distance s (interpolé). */
  function point({ pts, pas }, s) {
    const n = pts.length / 2 - 1;
    const f = borner(s / pas, 0, n);
    const i = Math.min(n - 1, Math.floor(f));
    const u = f - i;
    return { x: pts[i * 2] + (pts[i * 2 + 2] - pts[i * 2]) * u, y: pts[i * 2 + 1] + (pts[i * 2 + 3] - pts[i * 2 + 1]) * u };
  }

  const bouton = document.querySelector('.fin .bouton--grand');
  const textes = [...document.querySelectorAll('.fin__titre, .pied__liens, .pied .logo')];

  /** Aura de la couleur des traits qui traversent le bouton. */
  function aura(liste) {
    if (!bouton) return;
    const ombres = liste
      .filter((a) => a.force > 0.01)
      .map((a, i) => {
        const [r, g, b] = a.couleur;
        const f = a.force;
        return `0 0 0 ${(1.5 * f).toFixed(2)}px rgb(${r} ${g} ${b} / ${(0.9 * f).toFixed(3)}), 0 0 ${18 + 10 * i}px ${(4 + 4 * i) * f}px rgb(${r} ${g} ${b} / ${(0.55 * f).toFixed(3)}), 0 0 ${60 + 20 * i}px ${12 * f}px rgb(${r} ${g} ${b} / ${(0.25 * f).toFixed(3)})`;
      });
    bouton.style.boxShadow = ombres.join(', ');
  }

  return {
    /** À chaque image (dt en s). */
    mettreAJour(dt) {
      const F = etat.galerie.F;
      const t = reglages.traits;
      if (F <= 0) {
        if (lignes) aura([]);
        lignes = null;
        if (!efface) ctx.clearRect(0, 0, toile.width, toile.height);
        efface = true;
        return;
      }
      lignes ??= preparer();
      if (!lignes) return;
      temps += dt;
      efface = false;
      const haut = Math.min(0, vue?.getBoundingClientRect().top ?? 0);
      const longueur = t.longueur * H;
      const debut = t.amorce * H; // le début du trait, construit par les particules
      // Phases : la plaque se défait (0 → d), les formes se rassemblent en trait (d → r), le trait file (r → 1).
      const d = t.desagregation;
      const rec = t.reconstruction;
      const tete =
        F < rec ? debut * lisse(d * 0.6, rec, F) : debut + (longueur - debut) * (1 - (1 - borner((F - rec) / (t.fin - rec))) ** 1.7);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const epaisseur = W < 768 ? t.epaisseurMobile : t.epaisseur;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Repousseurs (en coordonnées de la vue) : le nuage de carrés de « Votre site ici » qui va vers le
      // bouton, et le bouton lui-même.
      const repousseurs = [];
      const nuage = galerie.nuageFinal?.();
      const b = bouton?.getBoundingClientRect();
      let cible = null;
      if (nuage && b) {
        const e = lisse(0.05, 0.95, F);
        const bx = b.left + b.width / 2;
        const by = b.top + b.height / 2;
        // Le nuage de carrés qui va former le bouton : incompatible (repousse, vibrations, étincelles)
        if (F < 0.75) repousseurs.push({ x: nuage.x + (bx - nuage.x) * e, y: nuage.y + (by - nuage.y) * e - haut, r: nuage.r * (1 - e * 0.6) });
        cible = { x: bx, y: by - haut, l: b.width, h: b.height };
      }
      // Les textes à ne pas toucher (coordonnées de la vue)
      const evite = textes
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width > 0)
        .map((r) => ({ l: r.left - 6, r: r.right + 6, t: r.top - 6 - haut, b: r.bottom + 6 - haut }));
      const auras = [];

      for (const ligne of lignes) {
        // Deux traits (ceux qui partent vers le milieu) traversent le bouton ; les autres l'évitent.
        const traverse = ligne.traverse && cible;
        const options = { repousseurs: traverse ? [] : repousseurs, evite: traverse ? evite : [...evite, cible ? { l: cible.x - cible.l / 2 - 10, r: cible.x + cible.l / 2 + 10, t: cible.y - cible.h / 2 - 10, b: cible.y + cible.h / 2 + 10 } : null].filter(Boolean), cible: traverse ? cible : null };
        const c = chemin(ligne.depart, ligne.cap, ligne.graine, W, H, longueur, temps, options);
        if (traverse && c.traverse >= 0) auras.push({ couleur: ligne.couleur, force: lisse(c.traverse - 20, c.traverse + 140, tete) });
        const [cr, cg, cb] = ligne.couleur;
        // Le trait, jusqu'à sa tête
        if (tete > 1) {
          ctx.beginPath();
          const n = Math.min(c.pts.length / 2 - 1, Math.floor(tete / c.pas));
          ctx.moveTo(c.pts[0], c.pts[1] + haut);
          // Près d'un repousseur, le trait vibre (comme une interférence).
          for (let i = 1; i <= n; i++) {
            const v = c.tension[i];
            const j = v > 0 ? (Math.random() - 0.5) * 7 * v : 0;
            ctx.lineTo(c.pts[i * 2] + j, c.pts[i * 2 + 1] + j + haut);
          }
          const fin = point(c, tete);
          ctx.lineTo(fin.x, fin.y + haut);
          ctx.strokeStyle = `rgb(${cr},${cg},${cb})`;
          ctx.lineWidth = epaisseur;
          ctx.stroke();
          // Étincelles là où il frôle le nuage ou le bouton
          ctx.lineWidth = 1.2;
          for (let i = 1; i <= n; i += 3) {
            const v = c.tension[i];
            if (v < 0.25 || Math.random() > v * 0.6) continue;
            const x = c.pts[i * 2];
            const y = c.pts[i * 2 + 1] + haut;
            const a = Math.random() * Math.PI * 2;
            const l = 3 + 12 * Math.random() * v;
            ctx.strokeStyle = Math.random() < 0.5 ? '#FFFFFF' : `rgb(${cr},${cg},${cb})`;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
            ctx.stroke();
          }
        }
        // Les particules : la plaque se défait, elles prennent la couleur du trait, puis rejoignent leur place
        for (const p of ligne.particules) {
          const cible = p.place * debut;
          if (cible <= tete - 2) continue; // déjà fondue dans le trait
          const e1 = 1 - (1 - lisse(0, d, F - p.retard)) ** 2;
          const e2 = lisse(d * 0.6 + p.place * (rec - d) * 0.9, rec + p.retard, F);
          const ex = p.x + p.dx * p.envol * e1;
          const ey = p.y + p.dy * p.envol * e1;
          const q = point(c, cible);
          const x = ex + (q.x - ex) * e2;
          const y = ey + (q.y - ey) * e2 + haut;
          const m = lisse(d * 0.3, d, F);
          const col = [OR[0] + (cr - OR[0]) * m, OR[1] + (cg - OR[1]) * m, OR[2] + (cb - OR[2]) * m];
          ctx.fillStyle = `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(p.rot + p.tourne * e1 * (1 - e2));
          forme(p.type, p.taille * (1 - 0.4 * e2));
          ctx.restore();
        }
      }
      aura(auras);
    },
  };
}
