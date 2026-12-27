// La courbe de torréfaction de Grain Noir : tout ce qui dépend du temps de cuisson (en secondes, de 0 à 720).
// Aucun accès à la page ici : ce fichier sert aussi au petit script qui écrit le tracé dans le HTML.

export const DUREE = 720;
export const T_MIN = 80; // bas du graphique, en °C
export const T_MAX = 250; // haut du graphique (de l'air au-dessus des sorties, pour leurs étiquettes)

/** Température du grain relevée par la sonde : [secondes, °C]. */
export const POINTS = [
  [0, 200], // chargement du grain vert
  [30, 148],
  [60, 110],
  [90, 95], // point de retournement
  [120, 102],
  [150, 110.5],
  [180, 119.5],
  [240, 135.5],
  [300, 150], // fin du séchage : le grain jaunit
  [360, 164],
  [420, 177.5],
  [480, 190],
  [510, 196], // premier crac
  [570, 205], // sortie de l'Éthiopie
  [615, 210], // sortie de la Colombie
  [650, 214], // sortie du Guatemala
  [710, 221], // sortie du Brésil
  [720, 222],
];

// Interpolation cubique monotone (Fritsch et Carlson) : la courbe passe par chaque point sans jamais onduler.
const pentes = (() => {
  const n = POINTS.length;
  const d = [];
  for (let k = 0; k < n - 1; k++) d.push((POINTS[k + 1][1] - POINTS[k][1]) / (POINTS[k + 1][0] - POINTS[k][0]));
  const m = [d[0]];
  for (let k = 1; k < n - 1; k++) {
    if (d[k - 1] * d[k] <= 0) m.push(0);
    else {
      const h0 = POINTS[k][0] - POINTS[k - 1][0];
      const h1 = POINTS[k + 1][0] - POINTS[k][0];
      m.push((3 * (h0 + h1)) / ((2 * h1 + h0) / d[k - 1] + (h1 + 2 * h0) / d[k]));
    }
  }
  m.push(d[n - 2]);
  return m;
})();

const borne = (v, a, b) => Math.min(b, Math.max(a, v));

function segment(t) {
  let k = 0;
  while (k < POINTS.length - 2 && t > POINTS[k + 1][0]) k++;
  return k;
}

/** Température (°C) à l'instant t. */
export function temperature(t) {
  t = borne(t, 0, DUREE);
  const k = segment(t);
  const [x0, y0] = POINTS[k];
  const [x1, y1] = POINTS[k + 1];
  const h = x1 - x0;
  const u = (t - x0) / h;
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * h * pentes[k] + (-2 * u3 + 3 * u2) * y1 + (u3 - u2) * h * pentes[k + 1];
}

/** Vitesse de montée (°C par minute) à l'instant t. */
export function montee(t) {
  const a = Math.max(0, t - 5);
  const b = Math.min(DUREE, t + 5);
  return ((temperature(b) - temperature(a)) / (b - a)) * 60;
}

/** Le tracé SVG exact de la courbe, dans le repère x = secondes, y = T_MAX − °C. */
export function trace() {
  const y = (v) => +(T_MAX - v).toFixed(2);
  let d = `M${POINTS[0][0]} ${y(POINTS[0][1])}`;
  for (let k = 0; k < POINTS.length - 1; k++) {
    const [x0, y0] = POINTS[k];
    const [x1, y1] = POINTS[k + 1];
    const h = (x1 - x0) / 3;
    d += `C${+(x0 + h).toFixed(1)} ${y(y0 + pentes[k] * h)} ${+(x1 - h).toFixed(1)} ${y(y1 - pentes[k + 1] * h)} ${x1} ${y(y1)}`;
  }
  return d;
}

// Interpolation linéaire dans une table [t, valeur ou tableau de valeurs].
function lire(table, t) {
  t = borne(t, table[0][0], table[table.length - 1][0]);
  let k = 0;
  while (k < table.length - 2 && t > table[k + 1][0]) k++;
  const [t0, a] = table[k];
  const [t1, b] = table[k + 1];
  const u = (t - t0) / (t1 - t0);
  return Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * u) : a + (b - a) * u;
}

/** Le spectre du grain : sa couleur à chaque instant (les cinq teintes de la maison, plus le presque noir). */
export const SPECTRE = [
  [0, '#8A9A5B'], // café vert
  [150, '#94A062'],
  [240, '#A8A766'],
  [300, '#C4AE6E'], // jaune paille
  [360, '#C9A26B'], // blond
  [450, '#C0843F'],
  [510, '#B5651D'], // cannelle
  [630, '#6B3A1E'], // brun
  [700, '#3B2314'], // foncé
  [720, '#1E110A'],
];
const rvb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const SPECTRE_RVB = SPECTRE.map(([t, c]) => [t, rvb(c)]);

/** Couleur du grain à l'instant t : [r, v, b] de 0 à 255. */
export const couleur = (t) => lire(SPECTRE_RVB, t).map(Math.round);
export const couleurCss = (t) => `rgb(${couleur(t).join(' ')})`;

/** Rugosité de la surface : mate tant que le grain est sec, luisante quand l'huile remonte. */
export const rugosite = (t) => lire([[0, 0.92], [510, 0.86], [630, 0.7], [690, 0.48], [720, 0.24]], t);

/** Le grain gonfle au premier crac : facteur de taille. */
export const gonflement = (t) => lire([[0, 0.84], [300, 0.86], [480, 0.9], [540, 0.98], [720, 1]], t);

/** Perte de poids, en % : l'eau d'abord, puis un peu de matière. */
export const pertePoids = (t) => lire([[0, 0], [90, 0.3], [300, 4.5], [510, 11], [615, 13.5], [720, 16.5]], t);

/** En tasse : [acidité, sucre, amertume], de 0 à 1. Avant le premier crac, le café n'est pas buvable. */
export const tasse = (t) =>
  lire(
    [
      [0, [0, 0, 0]],
      [330, [0, 0, 0]],
      [495, [0.5, 0.12, 0.04]],
      [540, [0.95, 0.32, 0.08]],
      [570, [0.9, 0.5, 0.14]],
      [615, [0.7, 0.78, 0.28]],
      [650, [0.52, 0.88, 0.44]],
      [710, [0.26, 0.6, 0.82]],
      [720, [0.2, 0.5, 0.92]],
    ],
    t,
  );

/** Nom de la couleur, en mots simples. */
export function nomCouleur(t) {
  if (t < 200) return 'vert';
  if (t < 285) return 'vert pâle';
  if (t < 345) return 'jaune paille';
  if (t < 450) return 'blond';
  if (t < 545) return 'cannelle';
  if (t < 630) return 'brun clair';
  if (t < 690) return 'brun';
  if (t < 716) return 'brun foncé';
  return 'presque noir';
}

/** Les étapes, dans l'ordre : de `de` (inclus) à l'étape suivante. */
export const ETAPES = [
  {
    de: 0,
    nom: 'Chargement',
    grain: 'Quatre kilos de grain vert, dur et dense, tombent dans le tambour chauffé à 200 °C.',
    tasse: 'Rien à boire encore : un grain vert sent le foin et le petit pois.',
  },
  {
    de: 15,
    nom: 'La chute',
    grain: 'La sonde plonge : le grain froid avale la chaleur du tambour plus vite que le brûleur n’en donne.',
    tasse: 'Aucun goût de café avant longtemps. On vérifie seulement que la chute est régulière.',
  },
  {
    de: 78,
    nom: 'Retournement',
    grain: 'À 95 °C, le grain et le tambour sont à l’équilibre. La courbe repart vers le haut.',
    tasse: 'Un retournement trop bas et toute la cuisson traîne : la tasse sera fade.',
  },
  {
    de: 105,
    nom: 'Séchage',
    grain: 'Le grain contient 11 % d’eau. Elle s’évapore, il pâlit et sent l’herbe coupée.',
    tasse: 'Séché trop vite, le cœur reste cru. Trop lentement, le café sera plat.',
  },
  {
    de: 270,
    nom: 'Jaunissement',
    grain: 'Vers 150 °C, le grain passe au jaune paille. Dans la boutique, ça sent le pain grillé.',
    tasse: 'Les sucres commencent à réagir : le goût démarre ici.',
  },
  {
    de: 335,
    nom: 'Maillard',
    grain: 'Sucres et acides aminés se combinent. Le grain brunit comme une croûte de pain.',
    tasse: 'C’est là que se fabriquent le corps et les notes de noisette, de biscuit, de caramel.',
  },
  {
    de: 495,
    nom: 'Premier crac',
    grain: 'À 196 °C, la vapeur fait éclater le grain. Il claque comme du maïs soufflé et gonfle d’un coup.',
    tasse: 'Le café devient buvable : très acide, léger, encore un peu végétal.',
  },
  {
    de: 540,
    nom: 'Développement',
    grain: 'Sortie claire. Le grain est brun clair et mat, ses acides sont au plus haut.',
    tasse: 'Acidité vive, fleurs et agrumes, presque pas d’amertume. Un café pour le filtre.',
  },
  {
    de: 595,
    nom: 'Développement',
    grain: 'Sortie médiane. Les sucres caramélisent, l’acidité se fond.',
    tasse: 'L’équilibre : fruit mûr, caramel, chocolat au lait. Filtre ou espresso.',
  },
  {
    de: 665,
    nom: 'Développement',
    grain: 'Sortie poussée. Le grain fonce, ses parois s’affinent, l’huile approche de la surface.',
    tasse: 'Corps épais, cacao, noisette grillée, amertume nette. Un café pour l’espresso.',
  },
  {
    de: 714,
    nom: 'La limite',
    grain: 'À 222 °C, l’huile perle et le grain luit. Plus loin, c’est le deuxième crac : nous n’y allons pas.',
    tasse: 'L’amertume prend le dessus et le goût de l’origine s’efface. On s’arrête avant.',
  },
];

export function etape(t) {
  let e = ETAPES[0];
  for (const x of ETAPES) if (t >= x.de) e = x;
  return e;
}

/** Les quatre cafés de la maison et leur point de sortie. */
export const CAFES = [
  { id: 'ethiopie', nom: 'Éthiopie', article: 'de l’Éthiopie', sortie: 570 },
  { id: 'colombie', nom: 'Colombie', article: 'de la Colombie', sortie: 615 },
  { id: 'guatemala', nom: 'Guatemala', article: 'du Guatemala', sortie: 650 },
  { id: 'bresil', nom: 'Brésil', article: 'du Brésil', sortie: 710 },
];

/** « 8 min 30 » */
export function duree(t) {
  const s = Math.round(t);
  return [Math.floor(s / 60), String(s % 60).padStart(2, '0')];
}
