// Les quatre saisons de la maison : leurs dates, leurs couleurs, leur légume, et ce qu'on trouve au marché mois par mois.
// Le cadran, la page et la scène 3D lisent tous ce fichier.

/** L'ordre de l'année, à partir de l'équinoxe de mars. */
export const ORDRE = ['printemps', 'ete', 'automne', 'hiver'];

/**
 * `debut` : [mois, jour] du premier jour de la saison (équinoxes et solstices, dates fixes).
 * `surAccent` : la couleur lisible posée sur l'accent (l'encre ou le fond, selon la saison).
 */
export const SAISONS = {
  printemps: { nom: 'Printemps', minuscule: 'printemps', du: 'de printemps', debut: [3, 20], fond: '#DDE8C9', accent: '#6E8B3D', encre: '#1F2A1A', legume: 'asperges' },
  ete: { nom: 'Été', minuscule: 'été', du: 'd’été', debut: [6, 21], fond: '#F7E3D0', accent: '#C8321E', encre: '#2A1712', legume: 'tomate' },
  automne: { nom: 'Automne', minuscule: 'automne', du: 'd’automne', debut: [9, 23], fond: '#EBD9B8', accent: '#D2691E', encre: '#2B1A0E', legume: 'potimarron' },
  hiver: { nom: 'Hiver', minuscule: 'hiver', du: 'd’hiver', debut: [12, 21], fond: '#DCE3E1', accent: '#2F5D45', encre: '#14211B', legume: 'chou' },
};

export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const LONGUEURS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** Le rang du premier jour de chaque mois dans une année de 365 jours (le 29 février se lit comme le 28). */
export const PREMIERS = LONGUEURS.reduce((t, n, i) => (t.push(i ? t[i - 1] + LONGUEURS[i - 1] : 0), t), []);

/** Ce que les maraîchers apportent, mois par mois. */
export const MARCHE = [
  'chou frisé, poireau, endive, céleri-rave',
  'mâche, salsifis, betterave, chou de Milan',
  'épinard, cresson, radis, premiers navets',
  'asperge, oseille, radis rose, rhubarbe',
  'asperge, petit pois, fève, fraise',
  'petit pois, artichaut, courgette, cerise',
  'tomate, courgette, haricot vert, framboise',
  'tomate cœur-de-bœuf, aubergine, melon, pêche de vigne',
  'tomate, haricot coco, figue, raisin',
  'potimarron, champignon de cave, noix, poire',
  'potimarron, châtaigne, céleri, pomme',
  'chou frisé, topinambour, panais, endive',
];

const tour = (a) => ((a % 360) + 360) % 360;

/** Le rang d'un jour dans l'année, de 0 à 364. */
export const rang = (mois, jour) => PREMIERS[mois - 1] + Math.min(jour, LONGUEURS[mois - 1]) - 1;
/** L'angle d'un jour sur le cadran, en degrés : le 1er janvier en haut, l'année dans le sens des aiguilles. */
export const angleDuRang = (r) => ((r + 0.5) / 365) * 360;
export const angleDeLaDate = (d) => angleDuRang(rang(d.getMonth() + 1, d.getDate()));
/** L'angle où commence une saison (le tout début de son premier jour). */
export const angleDebut = (s) => (rang(...SAISONS[s].debut) / 365) * 360;

/** La date lue sous l'index : { mois: 1 à 12, jour, rang }. */
export function dateDeLAngle(angle) {
  const r = Math.min(364, Math.floor((tour(angle) / 360) * 365));
  let m = 11;
  while (PREMIERS[m] > r) m--;
  return { mois: m + 1, jour: r - PREMIERS[m] + 1, rang: r };
}

/** La saison d'un angle du cadran. */
export function saisonDeLAngle(angle) {
  const a = tour(angle);
  let trouvee = 'hiver'; // avant le 20 mars, on est encore dans l'hiver commencé en décembre
  for (const s of ORDRE) if (a >= angleDebut(s)) trouvee = s;
  return trouvee;
}

export const saisonDeLaDate = (d) => saisonDeLAngle(angleDeLaDate(d));

/** Le milieu d'une saison, pour y amener le cadran quand on la touche. */
export function angleMilieu(s) {
  const a = angleDebut(s);
  const b = angleDebut(ORDRE[(ORDRE.indexOf(s) + 1) % 4]);
  return tour(a + tour(b - a) / 2);
}

/** « 1er janvier », « 27 décembre ». */
export const dateEnLettres = ({ mois, jour }) => `${jour === 1 ? '1er' : jour} ${MOIS[mois - 1]}`;

/** Le nom du passage quand l'index tombe sur un premier jour de saison. */
export function passage({ mois, jour }) {
  for (const s of ORDRE) {
    const [m, j] = SAISONS[s].debut;
    if (m === mois && j === jour) return s === 'printemps' || s === 'automne' ? `équinoxe ${SAISONS[s].du}` : `solstice ${SAISONS[s].du}`;
  }
  return '';
}
