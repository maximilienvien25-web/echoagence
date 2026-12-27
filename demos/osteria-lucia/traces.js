// Les deux tracés du fil : un pour l’ordinateur, un pour le téléphone (pensé pour la colonne étroite).
//
// Un point d’appui = une ancre (`data-f` dans la page), une position dans sa boîte (0 à 1, on peut déborder),
// un décalage éventuel en pixels (`dx`, `dy`, multipliés par l’unité de l’écran).
// `h: 1` fait passer le fil au calque du dessus à partir de ce point, `h: 0` le renvoie dessous.
// Une boucle = un cercle autour du point : rayon `r` (pixels) ou `rl` (part de la largeur de l’ancre),
// angle de départ `de` (0 = est, 90 = sud, 180 = ouest, 270 = nord), `sens` 1 = sens des aiguilles, -1 = inverse.

const p = (a, x, y, o = {}) => ({ a, x, y, ...o });
const boucle = (a, x, y, o = {}) => ({ a, x, y, boucle: true, ...o });

export const ORDI = [
  // la signature : le fil sort de la queue du « a », revient sous le nom, se retourne et le souligne.
  // « base » est un carré d’un demi-cadratin posé sur la ligne de base, au bout du mot (y = 1 : la ligne de base).
  p('base', -0.19, 0.965),
  p('base', 0.045, 0.89),
  p('base', 0.14, 1.05),
  p('base', -0.015, 1.22),
  p('base', -1.7, 1.33),
  p('base', -3.13, 1.46),
  boucle('base', -3.45, 1.35, { rl: 0.12, de: 90, tours: 0.5, sens: 1 }),
  p('base', -2.02, 1.26),
  p('base', -0.75, 1.51),
  p('base', 0.44, 1.74, { nom: 'depart' }),
  // derrière la photo, puis le tour de l’assiette
  p('plat', 0.78, -0.5),
  p('plat', 0.5, -0.3),
  boucle('plat', 0.5, 0.5, { rl: 0.565, de: 225, tours: 1, sens: -1 }),
  p('plat', -0.25, 0.52),
  p('paste-intro', 0.95, 1.25),
  p('paste-intro', 0.3, 1.38),
  // le couloir de gauche, le long des trois premières pâtes
  p('paste-liste', -0.055, 0.1),
  p('paste-liste', -0.075, 0.4),
  p('paste-liste', -0.05, 0.68),
  p('boucle', -0.5, 0.2),
  // la quatrième, c’est lui : il fait sa boucle à la place du dessin
  boucle('boucle', 0.5, 0.46, { r: 42, de: 120, tours: 1, sens: -1 }),
  p('boucle', 1.05, 1.55),
  p('boucle', 0.9, 2.6),
  // la carte : par le haut, puis deux grandes boucles dans la colonne de droite
  p('s-carte', 0.18, -0.04),
  p('s-carte', 0.4, 0.055),
  p('s-carte', 0.7, 0.06),
  p('s-carte', 0.9, 0.14),
  boucle('s-carte', 0.845, 0.31, { r: 115, aplat: 0.8, incl: -25, de: -30, tours: 1, sens: 1 }),
  p('s-carte', 0.9, 0.52),
  boucle('s-carte', 0.85, 0.7, { r: 90, aplat: 0.8, incl: 25, de: 210, tours: 1, sens: -1 }),
  p('s-carte', 0.8, 0.93),
  // la maison : devant le titre, derrière la photo, une boucle, puis en lacets entre les blocs
  // il contourne le titre par la droite, puis file à gauche entre le titre et la photo
  p('maison-titre', 0.8, -0.05),
  p('maison-titre', 0.77, 0.5),
  p('maison-titre', 0.71, 0.97),
  p('maison-titre', 0.5, 1.22),
  p('maison-titre', 0.2, 1.22),
  p('maison-titre', -0.03, 1.38),
  p('petrir', -0.07, 0.26),
  p('petrir', 0.4, 0.6),
  p('petrir', 1.1, 0.3),
  boucle('m-texte', 0.29, -0.41, { rl: 0.16, aplat: 0.82, incl: -20, de: 200, tours: 1, sens: 1 }),
  p('petrir', 1.125, 0.62),
  p('petrir', 1.14, 1.0),
  p('matin', 0.6, -0.3),
  p('matin', 0.9, -0.22),
  p('matin', 1.008, 0.3),
  p('matin', 0.99, 1.15),
  p('matin', 0.62, 1.42),
  p('salle', 1.085, 0.2),
  p('salle', 1.08, 0.95),
  // venir : une grande boucle à droite du titre, puis le couloir de droite
  p('s-venir', 0.7, 0.05),
  p('s-venir', 0.87, 0.2),
  boucle('s-venir', 0.86, 0.33, { r: 110, aplat: 0.85, incl: 15, de: -40, tours: 1, sens: 1 }),
  p('s-venir', 0.9, 0.62),
  p('s-venir', 0.87, 0.95),
  // la fourchette
  p('fourchette', 0.04, -0.13),
  { a: 'fourchette', pelote: true },
];

// Au téléphone, la colonne est pleine : le fil lace la page. Il sort par un bord, revient par l’autre dans
// l’intervalle entre deux blocs, longe les photos dans le couloir qu’elles lui laissent, et boucle à chaque
// changement de couleur. Hors de l’écran, il file droit ; on ne le voit que là où il a la place d’être beau.
export const TEL = [
  // la signature, la même qu’à l’ordinateur
  p('base', -0.19, 0.965),
  p('base', 0.045, 0.89),
  p('base', 0.14, 1.05),
  p('base', -0.015, 1.22),
  p('base', -1.7, 1.33),
  p('base', -3.13, 1.46),
  boucle('base', -3.45, 1.35, { rl: 0.12, de: 90, tours: 0.5, sens: 1 }),
  p('base', -2.02, 1.26),
  p('base', -0.75, 1.51),
  // derrière la photo, puis le couloir de gauche
  p('hphoto', 0.75, -0.12),
  p('hphoto', 0.8, 0.1),
  p('hphoto', 0.3, 0.32),
  p('hphoto', -0.2, 0.5, { nom: 'depart' }),
  p('hphoto', -0.22, 0.8),
  p('hphoto', -0.3, 1.0),
  p('paste-titre', -0.15, -2.3),
  p('paste-titre', -0.15, -1.3),
  // du rouge au crème : une boucle à cheval sur la limite
  p('paste-titre', 0.2, -0.95),
  boucle('paste-titre', 0.515, -0.83, { r: 36, aplat: 0.78, incl: -14, de: 90, tours: 1, sens: -1 }),
  // il sort à droite au-dessus du titre, descend hors champ et revient faire le tour de l’assiette
  p('paste-titre', 1.12, -0.5),
  p('paste-titre', 1.2, 0.6),
  boucle('plat', 0.5, 0.5, { rl: 0.565, de: 345, tours: 1, sens: 1 }),
  // puis il traverse de droite à gauche, entre le texte et la liste
  p('paste-intro', 1.2, 0.7),
  p('paste-intro', 0.85, 1.3),
  p('paste-intro', 0.25, 1.34),
  p('paste-intro', -0.12, 1.7),
  p('paste-liste', -0.15, 0.3),
  p('paste-liste', -0.15, 0.7),
  // la boucle des spaghetti
  p('boucle', -0.7, 0.9),
  boucle('boucle', 0.5, 0.42, { r: 22, de: 90, tours: 1, sens: -1 }),
  p('boucle', 0.8, 1.3),
  p('boucle', 0.5, 2.1),
  p('boucle', -0.2, 2.7),
  p('boucle', -0.9, 3.0),
  // du crème au vert
  p('carte-titre', -0.15, -1.6),
  p('carte-titre', 0.15, -1.1),
  boucle('carte-titre', 0.56, -0.82, { r: 38, aplat: 0.78, incl: -12, de: 90, tours: 1, sens: -1 }),
  p('carte-titre', 1.02, -0.5),
  p('carte-titre', 1.15, -0.1),
  p('c-anti', 1.15, 0.5),
  // entre les antipasti et les secondi
  p('c-anti', 1.12, 0.95),
  p('c-anti', 0.75, 1.1),
  p('c-secondi', 0.25, -0.2),
  p('c-secondi', -0.15, 0.1),
  p('c-secondi', -0.15, 0.7),
  // le long de la burrata
  p('burrata', -0.05, -0.2),
  p('burrata', 0.5, -0.17),
  p('burrata', 1.1, -0.02),
  p('burrata', 1.2, 0.35),
  p('burrata', 1.1, 0.75),
  p('burrata', 0.9, 1.14),
  p('burrata', 0.3, 1.18),
  p('burrata', -0.12, 1.3),
  p('c-dolci', -0.15, 0.5),
  // entre les dolci et le vin
  p('c-dolci', -0.1, 0.97),
  p('c-dolci', 0.28, 1.17),
  p('c-vino', 0.75, -0.07),
  p('c-vino', 1.14, 0.03),
  p('c-vino', 1.15, 0.6),
  // du vert au rouge, puis devant le titre
  p('c-vino', 1.12, 0.98),
  boucle('maison-titre', 0.7, -0.95, { r: 38, aplat: 0.78, incl: 12, de: 90, tours: 1, sens: 1 }),
  // il sort à gauche au-dessus du titre et revient par-derrière la photo
  p('maison-titre', 0.25, -0.5),
  p('maison-titre', -0.12, -0.1),
  p('maison-titre', -0.15, 0.6),
  p('petrir', -0.1, 0.05),
  // derrière les mains, puis le couloir de droite
  p('petrir', 0.5, 0.25),
  p('petrir', 1.1, 0.36),
  p('petrir', 1.22, 0.62),
  p('petrir', 1.1, 0.9),
  p('petrir', 1.4, 1.05),
  p('m-texte', 1.15, 0.5),
  // entre le récit et le matin
  p('m-texte', 1.1, 0.98),
  p('matin', 0.72, -0.1),
  p('matin', 0.25, -0.065),
  p('matin', -0.14, 0.0),
  p('matin', -0.15, 0.5),
  // derrière la salle, à côté des nids
  p('matin', -0.1, 0.99),
  p('matin', 0.3, 1.08),
  p('salle', 0.6, -0.1),
  p('salle', 0.8, 0.3),
  p('salle', 0.3, 0.8),
  p('salle', -0.1, 1.0),
  p('salle-mot', -0.15, 0.7),
  p('nids', -0.5, 0.15),
  boucle('nids', -0.3, 0.5, { r: 38, de: 180, tours: 1, sens: -1 }),
  p('nids', -0.4, 1.05),
  // derrière le titre, puis le couloir de droite
  // au-dessus du titre, puis le couloir de droite : il ne touche pas une lettre
  p('venir-titre', 0.3, -0.75),
  p('venir-titre', 0.75, -0.3),
  p('venir-titre', 0.92, 0.35),
  p('venir-titre', 0.93, 1.1),
  p('v-grille', 1.15, 0.06),
  p('v-grille', 1.08, 0.28),
  p('v-grille', 1.18, 0.5),
  p('v-grille', 1.08, 0.72),
  p('v-grille', 1.15, 0.93),
  // du crème au rouge
  p('res-titre', 0.8, -1.1),
  boucle('res-titre', 0.45, -0.88, { r: 38, aplat: 0.78, incl: 12, de: 90, tours: 1, sens: 1 }),
  p('res-titre', 0.0, -0.3),
  p('res-titre', -0.15, 0.2),
  p('formulaire', -0.15, 0.5),
  // la fourchette
  p('formulaire', -0.1, 0.99),
  p('fourchette', 0.15, -0.08),
  { a: 'fourchette', pelote: true },
];
