// Répartition « en pile » des formes (§3) — fonction pure, graine fixe.
// W × H : fenêtre (px CSS) ; Hh : bande d'en-tête sans forme.
import { hasard } from '../lib/hasard.js';
import { hexVersRgb } from '../lib/couleur.js';

export const TYPES = { rond: 0, carre: 1, triangle: 2 };

export function genererPile({ W, H, Hh, nombre, formes: f, pile: p, couleurs }) {
  const r = hasard(f.graine);
  const palette = couleurs.palette.map(hexVersRgb);
  const nLaterales = Math.round(nombre * p.partLaterale);
  const liste = [];

  for (let i = 0; i < nombre; i++) {
    // Tirages toujours dans le même ordre : la composition ne dépend que de la graine et de W × H.
    const taille = f.tailleMin + (f.tailleMax - f.tailleMin) * r();
    const type = Math.min(2, Math.floor(r() * 3));
    const contour = r() < f.partContour;
    const rotation = r() * Math.PI * 2;
    const couleur = palette[Math.min(palette.length - 1, Math.floor(r() * palette.length))];
    const u = r();
    const v = r();
    const flottement = { amplitude: r(), periode: r(), px: r() * 200, py: r() * 200, pr: r() * 200 };

    let x;
    let y;
    if (i < nLaterales) {
      // Piles latérales : plus de formes en bas, serrées contre la paroi.
      y = Hh + (H - Hh) * u ** p.expoHauteur;
      const t = (y - Hh) / (H - Hh);
      const dmax = p.profondeurHaut * W + p.profondeurBas * W * t ** p.profondeurExpo;
      const d = dmax * v ** p.serrageParoi;
      x = i % 2 === 0 ? d : W - d;
    } else {
      // Pile du bas en U : plus haute près des murs.
      x = W * u;
      const hmax = p.hauteurCentre * H + p.hauteurMurs * H * (Math.abs(x - W / 2) / (W / 2)) ** p.hauteurExpo;
      y = H - hmax * v ** p.serrageSol;
    }

    // Toute forme reste entièrement dans l'écran, jamais dans la bande d'en-tête.
    const demi = (taille * Math.SQRT2) / 2 + 0.5;
    x = Math.min(W - demi, Math.max(demi, x));
    y = Math.min(H - demi, Math.max(Hh + demi, y));

    liste.push({ x, y, taille, type, contour, rotation, couleur, flottement, hauteur: (y - Hh) / (H - Hh) });
  }
  return liste;
}
