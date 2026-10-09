/**
 * echo — tous les nombres du site (brief §9.3).
 *
 * DEFAUTS : les valeurs du brief, commentées.
 * AJUSTEMENTS : collez ici le JSON exporté par le bouton « Copier les réglages »
 * du panneau ?debug. Il ne contient que ce qui diffère des DEFAUTS et les remplace.
 *
 * Les valeurs propres à un écran sont rangées par palier :
 * desktop ≥ 1280 px, tablette 768–1279 px, mobile < 768 px.
 */

export const DEFAUTS = {
  couleurs: {
    fondClair: '#F5F5F7', // accueil
    encre: '#0B0B12', // textes, bouton
    fondChaud: '#EFE6D6', // le bureau du parcours (le fond de page s'y réchauffe à l'entrée)
    // Palette des formes (et seulement elle)
    palette: ['#2F4BFF', '#3B82F6', '#4C6FFF', '#6A5CFF', '#8B5CF6', '#A78BFA', '#C4B5FD'],
    vuDe: '#3B5BFF', // dégradé du mot « vu »
    vuA: '#8B5CF6',
  },

  // §3 — la pile de formes
  formes: {
    nombre: { desktop: 1500, tablette: 1000, mobile: 600 },
    tailleMin: 3, // px CSS, tirage uniforme
    tailleMax: 9,
    partContour: 0.18, // part des formes en contour seul
    epaisseurContour: 1.5, // px
    coinCarre: 1, // rayon des coins du carré, px
    graine: 7, // générateur à graine fixe : même composition à chaque visite
    bandeEntete: { desktop: 110, tablette: 110, mobile: 76 }, // px sans aucune forme
    apparitionMs: 400, // fondu à l'arrivée
    regenerationMs: 200, // anti-rebond du redimensionnement
  },

  // §3 — répartition « en pile »
  pile: {
    partLaterale: 0.66, // piles latérales (moitié à gauche, moitié à droite) ; le reste en U en bas
    expoHauteur: 0.55, // y = Hh + (H − Hh)·u^0.55
    profondeurHaut: 0.01, // dmax = 0.01·W + 0.23·W·t^1.7
    profondeurBas: 0.23,
    profondeurExpo: 1.7,
    serrageParoi: 1.5, // d = dmax·v^1.5
    hauteurCentre: 0.065, // hmax = 0.065·H + 0.28·H·(|x − W/2| / (W/2))^2.2
    hauteurMurs: 0.28,
    hauteurExpo: 2.2,
    serrageSol: 1.5, // y = H − hmax·v^1.5
  },

  // §3 — flottement (plus vivant que « à peine » : demande du 9 octobre)
  flottement: {
    amplitudeMin: 3, // px
    amplitudeMax: 7,
    periodeMin: 3.5, // s
    periodeMax: 7,
    rotationDeg: 14, // ± dérive de rotation
  },

  // §3 — attraction du curseur et du doigt : la pile reste collée aux bords, à peine attirée…
  attraction: {
    portee: 0.1, // × la plus grande dimension de l'écran (cloche : exp(−(d / portée)²))
    deplacementMax: 24, // px, pour les formes les plus proches
    plafond: 0.6, // une forme ne parcourt jamais plus de 60 % de sa distance au curseur
    raideur: 120, // ressort à amortissement critique
    etirement: 0.45, // la forme s'allonge dans le sens de son mouvement (0 = jamais)
    etirementVitesse: 900, // px/s pour l'étirement maximal
  },

  // … mais plein de formes font des allers-retours vers le curseur (demande du 9 octobre).
  excursions: {
    frequence: { desktop: 110, tablette: 80, mobile: 45 }, // départs par seconde, curseur dans l'écran
    portee: 0.4, // × la plus grande dimension de l'écran : les proches partent plus souvent…
    plancher: 0.04, // … mais même les lointaines partent parfois
    distanceMin: 0.35, // part du chemin vers le curseur
    distanceMax: 0.9,
    distanceMaxEcran: 0.42, // trajet plafonné (× la plus grande dimension de l'écran)
    dureeMin: 0.7, // s, aller et retour
    dureeMax: 1.5,
    courbe: 40, // px : écart latéral max (trajet en arc)
    rotationDeg: 180, // ± tour sur elle-même pendant le trajet
  },

  // §5 — la chute
  chute: {
    zone: true, // chaque forme tombe dès que la zone noire la touche (demande du 9 octobre)
    toutAuSeuil: false, // brief d'origine : au seuil, tout ce qui reste tombe d'un coup
    seuil: 0.8, // haut de la rue à 80 % de l'écran (≈ 20 % du bas couvert)
    seuilRetour: 0.95, // (toutAuSeuil seulement) retour quand elle redescend sous 95 %
    tirageZone: 70, // px : la zone noire qui approche tire déjà les formes vers elle…
    tirageMax: 12, // … jusqu'à 12 px
    gravite: 2.9, // × H px/s²
    vitesseXMax: 60, // ± px/s
    vitesseZoneMin: 40, // px/s vers le bas au moment où la zone noire la prend
    vitesseZoneMax: 160,
    vitesseYMin: -120, // (toutAuSeuil) petit sursaut avant de tomber
    vitesseYMax: 0,
    rotationMin: 2, // ± rad/s
    rotationMax: 8,
    delaiMaxMs: 220, // (toutAuSeuil) éboulement : le haut des piles part après le bas
    frottement: 0.02, // air
    margeSortie: 20, // px sous l'écran avant de ne plus dessiner
    margeRetour: 40, // px : la zone noire doit être redescendue de ça sous sa place pour qu'elle revienne
    retourDelaiMaxMs: 400, // retour : chacune avec un délai
    retourRebond: 0.35, // rebond amorti à l'atterrissage
  },

  // Parcours des réalisations (rue → livre → atelier → télé)
  parcours: {
    longueurVh: 1000, // défilement total du parcours épinglé
  },

  // « Votre site ici » se désagrège et ses carrés forment le bouton Réserver
  desintegration: {
    grille: { desktop: [36, 30], tablette: [32, 27], mobile: [24, 20] }, // colonnes × lignes
    delai: 0.22, // part de l'horloge F sur laquelle les départs s'étalent (le haut de l'écran d'abord)
    envol: 1, // taille du nuage où les carrés flottent (× 68 % de la largeur, 48 % de la hauteur)
    arrivee: 0.55, // horloge F : le nuage commence à se poser sur le bouton
    rotationDeg: 160, // rotation max en vol
  },

  rendu: {
    dprMax: { desktop: 2, tablette: 2, mobile: 1.5 },
  },

  // §8 — mouvement réduit
  reduit: {
    fonduMs: 300, // les formes disparaissent en fondu au seuil
  },
};

export const AJUSTEMENTS = {};

/* ------------------------------------------------------------------------ */

const estObjet = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const cloner = (v) => JSON.parse(JSON.stringify(v));

function fusionner(base, ajout) {
  for (const [cle, val] of Object.entries(ajout)) {
    if (estObjet(val) && estObjet(base[cle])) fusionner(base[cle], val);
    else base[cle] = cloner(val);
  }
  return base;
}

/** Valeurs en vigueur (modifiées en direct par le panneau ?debug). */
export const reglages = fusionner(cloner(DEFAUTS), AJUSTEMENTS);

/** Ce qui diffère des DEFAUTS : c'est ce que le panneau exporte. */
export function difference(courant = reglages, base = DEFAUTS) {
  const sortie = {};
  for (const [cle, val] of Object.entries(courant)) {
    if (estObjet(val) && estObjet(base[cle])) {
      const sous = difference(val, base[cle]);
      if (Object.keys(sous).length) sortie[cle] = sous;
    } else if (JSON.stringify(val) !== JSON.stringify(base[cle])) {
      sortie[cle] = cloner(val);
    }
  }
  return sortie;
}

/** Valeur d'un réglage rangé par palier (ou valeur simple). */
export function parPalier(valeur, palier) {
  return estObjet(valeur) && palier in valeur ? valeur[palier] : valeur;
}
