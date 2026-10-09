// Géométrie de la galerie (§7.2 à §7.4) — fonctions pures de p, donc réversibles.
// Unités : hauteur d'un écran = 1 (16:10 → largeur 1,6). Caméra à l'origine, regard vers −z.
//
// Profondeur : la taille apparente (1 / distance) suit une courbe douce qui passe par trois repères :
//   p = 0   → petit, près du point de fuite (profondeurFond)
//   p = 0,5 → grand, éclairé : côté proche ≈ 60 % de la hauteur d'écran (profondeurMilieu)
//   p = 0,8 → le côté proche touche le bord de l'écran (calculé)
// Une profondeur strictement linéaire ne peut pas tenir ces trois cibles à la fois
// (l'écran ferait encore ~30 % de haut à p = 0) ; la taille apparente, elle, grandit presque régulièrement.
import { parPalier } from '../../config/reglages.js';

export const LARGEUR = 1.6;
const DEG = Math.PI / 180;
const borner = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sortieCubique = (t) => 1 - (1 - t) ** 3;

/** Paramètres résolus pour le palier et le cadrage courants. */
export function parametres(reglages, palier, aspect) {
  const g = reglages.galerie;
  const fov = parPalier(g.fov, palier);
  const rotation = parPalier(g.rotationDeg, palier) * DEG;
  const ecartMur = parPalier(g.ecartMur, palier);
  const tanV = Math.tan((fov * DEG) / 2);
  const tanH = tanV * aspect;
  const dFond = parPalier(g.profondeurFond, palier);

  const centre = parPalier(g.disposition, palier) === 'centre';
  const demi = LARGEUR / 2;
  let dMilieu = parPalier(g.profondeurMilieu, palier);
  let dBord;
  if (centre) {
    // Un écran à la fois, centré : largeur voulue à p = 0,5, bords de la fenêtre atteints à p = sortieDebut.
    dMilieu = demi / (g.largeurCentre * tanH);
    dBord = demi / (1.02 * tanH);
  } else {
    // Profondeur du centre quand le côté proche touche le bord de l'écran (à p = sortieDebut).
    const xProche = ecartMur + demi * Math.cos(rotation);
    dBord = xProche / tanH + demi * Math.sin(rotation);
  }
  dBord = Math.min(dBord, dMilieu * 0.92);

  // Courbe de taille apparente s(p) = a + b·p + c·p² par (0, 1/dFond), (0,5, 1/dMilieu), (pb, 1/dBord).
  const pb = g.sortieDebut;
  const s0 = 1 / dFond;
  const s1 = 1 / dMilieu;
  const s2 = 1 / dBord;
  const c = ((s2 - s0) / pb - (s1 - s0) / 0.5) / (pb - 0.5);
  const b = (s1 - s0) / 0.5 - c * 0.5;

  return { fov, tanV, tanH, rotation, ecartMur, dFond, dMilieu, dBord, centre, courbe: [s0, b, c], g };
}

/** Distance du centre de l'écran à la caméra pour une progression p. */
export function profondeur(P, p) {
  const [a, b, c] = P.courbe;
  const pp = Math.min(p, 1.2);
  // Au-delà de 1 la courbe pourrait redescendre : on prolonge par la tangente.
  const s = pp <= 1 ? a + b * pp + c * pp * pp : a + b + c + (b + 2 * c) * (pp - 1);
  return 1 / Math.max(s, 1e-3);
}

/**
 * Pose de l'écran sur son mur. cote : −1 mur gauche, +1 mur droit.
 * Renvoie le centre (x, y, z), la rotation autour de y et la luminosité d'apparition.
 */
export function pose(P, p, cote) {
  const { g } = P;
  const u = sortieCubique(borner(p / g.virageFin));
  const d = profondeur(P, p);
  let ecart;
  let angle;
  if (P.centre) {
    // Disposition centre : il arrive en virage depuis le côté, puis file droit vers nous, à peine tourné.
    ecart = P.ecartMur * g.virageEcart * (1 - u);
    angle = (28 + (5 - 28) * u) * DEG;
  } else {
    // Virage d'entrée : né derrière le bord du mur, presque face à nous, il vient se plaquer contre le mur.
    ecart = P.ecartMur * (g.virageEcart + (1 - g.virageEcart) * u);
    angle = g.virageRotationDeg * DEG + (P.rotation - g.virageRotationDeg * DEG) * u;
  }
  const lumiere = borner(p / g.eclaircissementFin);
  return {
    x: cote * ecart,
    y: 0,
    z: -d,
    rotY: -cote * angle,
    lumiere: lumiere * lumiere * (3 - 2 * lumiere),
  };
}

/** Intensité des lumières sur un écran : 0,15 + 0,85·exp(−((p − 0,5) / 0,26)²). */
export function intensite(reglages, p) {
  const l = reglages.lumieres;
  return l.base + (1 - l.base) * Math.exp(-(((p - 0.5) / l.largeur) ** 2));
}

/** Horloge (§7.2) : progression p de chaque site pour la progression S du défilement. */
export function progressions(S, n, decalage) {
  const t = S * ((n - 1) * decalage + 1);
  return Array.from({ length: n }, (_, i) => t - decalage * i);
}
