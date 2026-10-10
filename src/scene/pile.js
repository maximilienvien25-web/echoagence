// Répartition « en pile » des formes (§3) — fonction pure, graine fixe.
// W × H : fenêtre (px CSS) ; Hh : bande d'en-tête sans forme.
import { hasard } from '../lib/hasard.js';
import { hexVersRgb } from '../lib/couleur.js';

export const TYPES = { rond: 0, carre: 1, triangle: 2 };

/** Profils de la pile : profondeur max d'une pile latérale à la hauteur y, hauteur max de la pile du bas en x. */
export function profils({ W, H, Hh, pile: p }) {
  return {
    dmax: (y) => {
      const t = Math.min(1, Math.max(0, (y - Hh) / (H - Hh)));
      return p.profondeurHaut * W + p.profondeurBas * W * t ** p.profondeurExpo;
    },
    hmax: (x) => p.hauteurCentre * H + p.hauteurMurs * H * Math.min(1, Math.abs(x - W / 2) / (W / 2)) ** p.hauteurExpo,
  };
}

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
    let zone; // 0 : pile de gauche, 1 : de droite, 2 : du bas
    let couche; // 0 au fond de la pile → 1 à sa surface
    if (i < nLaterales) {
      zone = i % 2;
      couche = v ** p.serrageParoi;
      // Piles latérales : plus de formes en bas, serrées contre la paroi.
      y = Hh + (H - Hh) * u ** p.expoHauteur;
      const t = (y - Hh) / (H - Hh);
      const dmax = p.profondeurHaut * W + p.profondeurBas * W * t ** p.profondeurExpo;
      const d = dmax * v ** p.serrageParoi;
      x = i % 2 === 0 ? d : W - d;
    } else {
      // Pile du bas en U : plus haute près des murs.
      zone = 2;
      couche = v ** p.serrageSol;
      x = W * u;
      const hmax = p.hauteurCentre * H + p.hauteurMurs * H * (Math.abs(x - W / 2) / (W / 2)) ** p.hauteurExpo;
      y = H - hmax * v ** p.serrageSol;
    }

    // Toute forme reste entièrement dans l'écran, jamais dans la bande d'en-tête.
    const demi = (taille * Math.SQRT2) / 2 + 0.5;
    x = Math.min(W - demi, Math.max(demi, x));
    y = Math.min(H - demi, Math.max(Hh + demi, y));

    liste.push({ x, y, taille, type, contour, rotation, couleur, flottement, zone, couche, hauteur: (y - Hh) / (H - Hh) });
  }
  return liste;
}
