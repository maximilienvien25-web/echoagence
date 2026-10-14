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
    fondSombre: '#121110', // galerie : anthracite chaud (salle d'exposition, pas un vide bleu-noir)
    // Palette des formes (et seulement elle)
    // Confettis multicolores (demande du 10 octobre) : jaune, rose, orange, vert, bleu, violet.
    palette: ['#FFC531', '#FF4FA0', '#FF7A33', '#22C58B', '#2F7BFF', '#8B5CF6', '#00B8D9', '#FF5A5A'],
    vuDe: '#3B5BFF', // dégradé du mot « vu »
    vuA: '#8B5CF6',
    spot: '#FFF4E4', // lumière des spots : blanc chaud de musée
    spotTeinte: '#E8D2B0',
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

  // Arrivée : seules 60 % des formes sont là ; les autres tombent en petite pluie sur la pile,
  // rebondissent sur sa pente (gravité, rebond, frottement) et se posent à leur place.
  pluie: {
    part: 0.4, // part des formes qui tombent (la couche du dessus de chaque pile)
    delai: 0.35, // s avant les premières gouttes
    duree: 3.2, // s sur lesquelles les départs s'étalent (plus serrés au début)
    gravite: 2.4, // × hauteur d'écran par s²
    vitesseMax: 1100, // px/s (pour 900 px de haut) : la résistance de l'air
    restitution: 0.38, // rebond (0 : aucun, 1 : parfait)
    frottement: 0.78, // vitesse gardée le long de la pente à chaque contact
    vitesseRepos: 70, // px/s : en dessous, elle se pose
    dureeMaxSol: 0.9, // s après le premier contact, au plus
    stabilisation: 0.35, // s pour glisser à sa place exacte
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
    seuil: 0.8, // haut de la section sombre à 80 % de l'écran (≈ 20 % du bas couvert) : début de l'assombrissement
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

  // §6 — assombrissement
  assombrissement: {
    longueurVh: 60, // de #F5F5F7 à #08080D en OKLCH, lié au défilement
    seuilEntete: 0.5, // l'en-tête s'inverse à 50 %
    lumieresVh: 20, // les 4 lumières s'allument sur les 20 derniers vh
  },

  // §7 — la galerie
  galerie: {
    caseVh: 100, // 1 case = 100 vh de défilement
    decalage: 0.5, // un site toutes les 0,5 case
    // murs : deux écrans, un par mur (§7.1). centre : un écran à la fois, centré, qui avance du fond
    // (alternative du §8 : en portrait, deux écrans muraux se chevauchent ou deviennent des lamelles).
    disposition: { desktop: 'murs', tablette: 'murs', mobile: 'centre' },
    largeurCentre: 0.94, // disposition centre : largeur de l'écran à p = 0,5, × largeur de la fenêtre
    fov: { desktop: 60, tablette: 60, mobile: 70 }, // champ de vision vertical, degrés
    rotationDeg: { desktop: 46, tablette: 46, mobile: 52 }, // murs : écran tourné vers l'axe du couloir (plus bas = plus de face)
    ecartMur: { desktop: 0.64, tablette: 0.64, mobile: 0.36 }, // centre de l'écran ↔ axe, × hauteur d'un écran
    profondeurMilieu: { desktop: 1.95, tablette: 1.95, mobile: 2.4 }, // murs : distance du centre à p = 0,5 (× hauteur d'écran) ; centre : déduite de largeurCentre
    profondeurFond: { desktop: 9, tablette: 9, mobile: 9 }, // distance à p = 0 : petit, près du point de fuite
    entreeDuree: 0.12, // entrée : il arrive vite du bord de l'écran et file au fond sur p ∈ [0, 0,12]
    entreeProfondeur: 2.4, // entrée : distance du point de départ, au bord de l'écran
    virageFin: 0.22, // virage d'entrée sur p ∈ [0, 0,22]
    virageEcart: 2.3, // écart latéral de départ = 2,3 × l'écart du mur
    virageRotationDeg: 12, // presque face à nous au départ
    eclaircissementFin: 0.12, // luminosité de 0 à 1 sur p ∈ [0, 0,12]
    profondeurSortie: { desktop: 0.55, tablette: 0.55, mobile: 1.7 }, // après le milieu, l'écran glisse vers nous : distance à p = 1
    sortieLaterale: { desktop: 3.2, tablette: 3.2, mobile: 9 }, // après le milieu, il part aussi sur le côté : + valeur·(p − 0,5)²
    sortieDebut: 0.62,
    // Après le milieu, chaque site (sauf « Votre site ici ») : 'desagregation' (il se défait en carrés),
    // 'mur' (il s'accroche au mur), 'miniature' (il se range dans la barre du bas), 'orbite' (autour de « echo »)
    apresPassage: 'mur',
    murProfondeur: 2.1, // mur : distance du premier tableau (plus près = plus grand)
    murEcart: 0.22, // mur : espace entre deux tableaux d'un même mur (ils sont accrochés côte à côte)
    murEchelle: 0.72, // mur : taille des tableaux (× taille d'un écran)
    murRotationDeg: 72, // mur : angle des tableaux (90 = plaqués au mur de profil, moins = plus tournés vers nous)
    murRecul: 0.55, // mur : plus loin de l'axe que les écrans qui arrivent
    orbiteRayon: 0.62, // orbite : rayon × largeur du logo
    orbiteVitesse: 0.12, // orbite : tours (rad) par seconde
    orbiteEchelle: 1.25, // orbite : taille des écrans autour du logo // écran final : ses carrés partent former le bouton à partir de ce p
    coins: 0.012, // × largeur
    cadre: 0.016, // × largeur
    sol: -0.72, // hauteur du sol (le centre des écrans est à 0, leur bas à −0,5)
  },

  // §7.5 — les 4 lumières
  lumieres: {
    // actuel : les 4 projecteurs suivent le site actuel, celui du milieu (demande du 9 octobre).
    // murs : chaque paire suit l'écran de son mur (§7.5 d'origine).
    cible: 'actuel',
    nettete: 8, // actuel : plus c'est haut, plus la lumière reste sur un seul site avant de passer au suivant
    suivi: 0.12, // interpolation de la cible par image
    base: 0.15, // intensité = 0.15 + 0.85·exp(−((p − 0.5) / 0.26)²)
    largeur: 0.26,
    ambiance: 0.16,
    gain: 1.0, // force des projecteurs sur les écrans (avant saturation douce)
    coneDeg: 34, // demi-angle du cône
    coneInterieurDeg: 4, // pleine lumière en dessous de cet angle
    opaciteMin: 0.1, // faisceaux visibles dans l'air (discrets, blanc chaud)
    opaciteMax: 0.2,
    faisceauDemiAngleDeg: 9, // ouverture des faisceaux à l'écran
    halo: 0.18, // halo dans chaque coin
    haloEcran: 0.14, // halo autour de l'écran le plus éclairé
    bloom: 0.18, // bloom à mi-résolution (desktop) ; 0 = coupé
    bloomSeuil: 0.85, // seuil de luminosité du bloom
    teinteSite: 0.1, // la lumière prend (un peu) la couleur du site éclairé (idée 11)
    extinctionCote: 1, // le site regardé est sur un mur : les projecteurs de ce côté s'éteignent (0 = jamais)
  },

  // §7.6 — désagrégation en minuscules carrés : chaque carré se détache quand il traverse la zone
  // (un plan à distance fixe de la caméra), pendant que l'écran continue de glisser vers nous
  desagregation: {
    grille: { desktop: [80, 50], tablette: [64, 40], mobile: [48, 30] },
    sortieMin: 0.04, // vers l'extérieur de l'écran (unités du monde, en fin de course)
    sortieMax: 0.28,
    versCamera: 0.05, // vers nous
    montee: 0.2, // ils montent doucement en s'envolant
    rotationDeg: 120, // ± en tournant sur eux-mêmes
    echelleFin: 0.25,
    zone: { desktop: 1.15, tablette: 1.15, mobile: 2.1 }, // distance de la zone que l'écran traverse (plan z = −zone)
    pente: { desktop: 0.25, tablette: 0.25, mobile: 0.8 }, // zone inclinée : le haut de l'écran la traverse un peu plus tôt
    reste: 0.012, // part des carrés qui restent à flotter dans l'air, discrets
    dureeReste: 1.1, // leur durée de vie (unités de p : ~2 sites plus loin)
  },

  // Décor du couloir (idées 12, 13, 15, 16)
  decor: {
    reflet: 0.22, // sol satiné (0 = pas de reflet)
    flaque: 0.14, // flaque de lumière au sol sous le site éclairé
    poussiere: { desktop: 500, tablette: 400, mobile: 200 }, // grains dans les faisceaux
    formes: { desktop: 0, tablette: 0, mobile: 0 }, // formes de l'accueil qui flottent (coupées)
    formesOpacite: 0.25,
    logoLargeur: 0.62, // « echo » au fond : part de la largeur de l'écran (0 = pas de logo)
    logoLargeurMobile: 0.94, // sur téléphone
    vitesseLettres: 1.6, // la couleur traverse « echo » lettre par lettre (lettres par seconde)
    logoRecul: 1.5, // derrière le point d'apparition des écrans
    logoLumiere: 0.85, // les projecteurs l'éclairent avant le premier écran et après le dernier
  },

  // Interaction avec les écrans (idées 18 et 19)
  interaction: {
    inclinaisonDeg: 0, // l'écran éclairé s'incline vers le curseur au survol (0 = non : retiré le 10 octobre)
    zoomDuree: 0.9, // s : l'écran vient en grand au clic, puis repart
  },




  // Défilement guidé dans la galerie (scroll/guide.js) : un geste = une étape (site suivant, bouton, bas de page)
  guide: {
    actif: false, // retiré à la demande du 14 octobre : défilement libre partout (remettre true pour le réactiver)
    duree: 1.5, // s : d'un site au suivant
    dureeFormation: 4.5, // s : de « Votre site ici » au bouton formé (la fin prend son temps)
    dureeBas: 1.2, // s : du bouton au bas de page
    pause: 0.12, // s sans défilement pour qu’un nouveau geste compte (l’inertie du pavé est ignorée)
  },

  // Fin : deux traits bleus (ui/lignes.js), nés des particules du logo « echo »
  lignes: {
    epaisseur: 18, // px
    epaisseurMobile: 10,
    amorce: 0.3, // départ des traits, construit par les particules du logo (× hauteur d'écran)
    logoDebut: 0.22, // horloge F : le logo du fond (découvert par le nuage blanc) commence à se défaire, de gauche à droite
    logoDuree: 0.16, // durée de ce balayage
    depart: 0.48, // horloge F : les traits commencent ; ils avancent ensuite avec le défilement jusqu'en bas de page
    approche: 0.1,
    surTelephone: false, // pas de traits sur téléphone : les particules du logo descendent et s'éteignent // durée du vol d'une particule jusqu'à sa place sur le trait (horloge F)
  },

  rendu: {
    dprMax: { desktop: 2, tablette: 2, mobile: 2 }, // téléphone : 2 reste net (écrans en 1280 px) et deux fois moins de pixels qu'en 3
    dprMin: { desktop: 1, tablette: 1, mobile: 1.5 }, // plancher si l'appareil n'arrive pas à suivre (toile.js)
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
