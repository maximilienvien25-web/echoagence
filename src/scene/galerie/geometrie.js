// Géométrie de la galerie (§7.2 à §7.4) — fonctions pures de p, donc réversibles.
// Unités : hauteur d'un écran = 1 (16:10 → largeur 1,6). Caméra à l'origine, regard vers −z.
//
// Profondeur : jusqu'au milieu, la taille apparente (1 / distance) grandit doucement :
//   p = 0   → petit, près du point de fuite (profondeurFond)
//   p = 0,5 → grand, éclairé (profondeurMilieu)
// puis l'écran continue de glisser vers nous à vitesse constante et sort sur le côté (profondeurSortie à p = 1).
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

  // Avant le milieu : taille apparente s(p) = a + b·p + c·p², de (0, 1/dFond) à (0,5, 1/dMilieu).
  // Après le milieu : l'écran continue d'avancer vers nous à vitesse constante (profondeur linéaire,
  // dSortie à p = 1) et sort sur le côté ; il se défait en traversant la zone (desagregation.zone).
  // Les deux morceaux se raccordent sans à-coup (même vitesse à p = 0,5).
  const dSortie = parPalier(g.profondeurSortie, palier);
  const vitesse = (dMilieu - dSortie) / 0.5;
  const s0 = 1 / dFond;
  const s1 = 1 / dMilieu;
  const pente = vitesse / (dMilieu * dMilieu);
  const b = 4 * (s1 - s0) - pente;
  const c = 2 * pente - 4 * (s1 - s0);

  const lateral = parPalier(g.sortieLaterale, palier);
  return { fov, tanV, tanH, rotation, ecartMur, dFond, dMilieu, dBord, dSortie, vitesse, lateral, centre, courbe: [s0, b, c], g };
}

/** Distance du centre de l'écran à la caméra pour une progression p. */
export function profondeur(P, p) {
  if (p > 0.5) return Math.max(0.12, P.dMilieu - P.vitesse * (p - 0.5));
  const [a, b, c] = P.courbe;
  return 1 / Math.max(a + b * p + c * p * p, 1e-3);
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
  // Après le milieu, il part aussi sur le côté (vers son mur) : il libère le centre pour le site suivant.
  ecart += sortieLaterale(P, p);
  const lumiere = borner(p / g.eclaircissementFin);
  const regulier = {
    x: cote * ecart,
    y: 0,
    z: -d,
    rotY: -cote * angle,
    lumiere: lumiere * lumiere * (3 - 2 * lumiere),
  };
  // Entrée : il arrive vite du bord de l'écran (son côté), file au fond, puis avance normalement.
  const pE = g.entreeDuree;
  if (pE > 0 && p < pE) {
    const fin = pose(P, pE, cote);
    const dB = g.entreeProfondeur;
    const u = borner(p / pE);
    const e = 1 - (1 - u) ** 3;
    const xB = cote * (P.tanH * dB + 1.1);
    return {
      x: xB + (fin.x - xB) * e,
      y: 0,
      z: -dB + (fin.z + dB) * e,
      rotY: -cote * 70 * DEG + (fin.rotY + cote * 70 * DEG) * e,
      lumiere: 0.55 + (fin.lumiere - 0.55) * e,
    };
  }
  return regulier;
}

/** Écran final (« Votre site ici ») : il descend d'en haut, centré et de face, puis reste au milieu. */
export function poseFinale(P, p) {
  const d = p <= 0.5 ? profondeur(P, p) : P.dMilieu;
  const u = borner(p / 0.5);
  const e = 1 - (1 - u) ** 3;
  const lumiere = borner(p / P.g.eclaircissementFin);
  return {
    x: 0,
    y: (1 - e) * P.tanV * d * 1.35,
    z: -d,
    rotY: 0,
    lumiere: lumiere * lumiere * (3 - 2 * lumiere),
  };
}

/** Écart latéral ajouté après le milieu : sortieLaterale · (p − 0,5)². */
export function sortieLaterale(P, p) {
  return P.lateral * Math.max(0, p - 0.5) ** 2;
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
