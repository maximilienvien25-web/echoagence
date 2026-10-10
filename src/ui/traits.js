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
function chemin(depart, cap0, graine, W, H, longueur, temps) {
  const r = hasard(graine);
  const pas = 4;
  const n = Math.round(longueur / pas);
  const P1 = 380 + 260 * r();
  const P2 = 900 + 500 * r();
  const A1 = (0.0022 + 0.0018 * r()) * (r() < 0.5 ? -1 : 1);
  const A2 = 0.0012 + 0.001 * r();
  const ph1 = r() * 6.28;
  const ph2 = r() * 6.28;
  const boucle = longueur * (0.3 + 0.25 * r());
  const sigma = 70 + 30 * r();
  const sens = r() < 0.5 ? -1 : 1;
  const tour = (2 * Math.PI) / (sigma * Math.sqrt(2 * Math.PI));
  const pts = new Float32Array((n + 1) * 2);
  let x = depart.x;
  let y = depart.y;
  let cap = cap0;
  pts[0] = x;
  pts[1] = y;
  for (let i = 1; i <= n; i++) {
    const s = i * pas;
    let k = A1 * Math.sin((2 * Math.PI * s) / P1 + ph1 + temps * 0.35) + A2 * Math.sin((2 * Math.PI * s) / P2 + ph2);
    k += sens * tour * Math.exp(-0.5 * ((s - boucle) / sigma) ** 2);
    // Il descend la page (doucement ramené vers le bas) et reste dans l'écran.
    const loinDeLaBoucle = 1 - Math.exp(-0.5 * ((s - boucle) / (sigma * 2.2)) ** 2);
    k += 0.0016 * Math.sin(Math.PI / 2 - cap) * loinDeLaBoucle;
    if (x < W * 0.07) k += 0.006 * Math.sin(0 - cap) * loinDeLaBoucle;
    if (x > W * 0.93) k += 0.006 * Math.sin(Math.PI - cap) * loinDeLaBoucle;
    cap += k * pas;
    x += Math.cos(cap) * pas;
    y += Math.sin(cap) * pas;
    pts[i * 2] = x;
    pts[i * 2 + 1] = y;
  }
  return { pts, pas };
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
      return {
        depart,
        cap: Math.PI / 2 + (gauche ? -0.55 : 0.55),
        couleur: rgb(t.couleurs[k % t.couleurs.length]),
        graine: 11 + k * 7,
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

  return {
    /** À chaque image (dt en s). */
    mettreAJour(dt) {
      const F = etat.galerie.F;
      const t = reglages.traits;
      if (F <= 0) {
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

      for (const ligne of lignes) {
        const c = chemin(ligne.depart, ligne.cap, ligne.graine, W, H, longueur, temps);
        const [cr, cg, cb] = ligne.couleur;
        // Le trait, jusqu'à sa tête
        if (tete > 1) {
          ctx.beginPath();
          const n = Math.min(c.pts.length / 2 - 1, Math.floor(tete / c.pas));
          ctx.moveTo(c.pts[0], c.pts[1] + haut);
          for (let i = 1; i <= n; i++) ctx.lineTo(c.pts[i * 2], c.pts[i * 2 + 1] + haut);
          const fin = point(c, tete);
          ctx.lineTo(fin.x, fin.y + haut);
          ctx.strokeStyle = `rgb(${cr},${cg},${cb})`;
          ctx.lineWidth = epaisseur;
          ctx.stroke();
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
    },
  };
}
