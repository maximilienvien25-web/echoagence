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
  // derrière les pâtes que tient la main, puis le tour de l’assiette
  p('hphoto', 0.68, 0.79),
  p('hphoto', 0.86, 0.845),
  p('hphoto', 0.84, 0.915),
  p('hphoto', 0.6, 0.965),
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
  // la carte : il passe derrière l’assiette de burrata, puis deux boucles dans la colonne de droite
  p('s-carte', 0.18, -0.04),
  p('s-carte', 0.4, 0.055),
  p('s-carte', 0.7, 0.06),
  p('s-carte', 0.93, 0.15),
  boucle('s-carte', 0.9, 0.37, { r: 86, aplat: 0.8, incl: -25, de: -30, tours: 1, sens: 1 }),
  p('s-carte', 0.935, 0.55),
  boucle('s-carte', 0.9, 0.71, { r: 70, aplat: 0.8, incl: 25, de: 210, tours: 1, sens: -1 }),
  p('s-carte', 0.9, 0.9),
  // la maison : il descend à droite du titre et du récit, puis revient entre les deux blocs
  p('maison-titre', 1.0, -0.6),
  p('maison-titre', 1.03, 0.4),
  p('m-texte', 1.08, 0.2),
  p('m-texte', 1.05, 0.75),
  p('m-texte', 0.8, 1.2),
  p('m-texte', 0.3, 1.24),
  boucle('m-texte', -0.05, 1.36, { r: 62, aplat: 0.8, incl: -18, de: 270, tours: 1, sens: -1 }),
  // derrière les nids, et il ressort à droite
  p('nids', -0.15, 0.2),
  p('nids', 0.3, 0.45),
  p('nids', 1.035, 0.72),
  p('nids', 1.03, 1.1),
  // venir : une boucle à droite du titre, puis il passe entre la photo de la salle et son mot
  p('venir-titre', 1.19, -0.1),
  boucle('venir-titre', 1.1, 1.0, { r: 92, aplat: 0.85, incl: 15, de: -40, tours: 1, sens: 1 }),
  p('v-grille', 1.17, 0.35),
  p('v-grille', 1.14, 0.85),
  p('salle', 1.24, -0.13),
  p('salle', 1.09, 0.03),
  p('salle', 1.065, 0.4),
  p('salle', 1.09, 0.85),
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
  p('base', 0.5, 1.74, { nom: 'depart' }),
  // du rouge au crème : il rentre par la droite et boucle à cheval sur la limite
  p('paste-titre', 1.2, -1.9),
  p('paste-titre', 1.05, -1.25),
  boucle('paste-titre', 0.515, -0.83, { r: 36, aplat: 0.78, incl: 14, de: 90, tours: 1, sens: 1 }),
  // il sort à gauche, longe le titre hors champ et vient faire le tour de l’assiette
  p('paste-titre', -0.1, -0.5),
  p('paste-titre', -0.15, 0.6),
  p('paste-titre', -0.05, 1.25),
  boucle('plat', 0.5, 0.5, { rl: 0.565, de: 200, tours: 1.5, sens: 1 }),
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
  // du crème au vert : une boucle à cheval sur la limite, puis il passe derrière la burrata
  p('burrata', -0.6, 0.2),
  boucle('burrata', -0.28, 0.57, { r: 32, aplat: 0.82, incl: -12, de: 90, tours: 1, sens: -1 }),
  p('burrata', 0.3, 0.6),
  p('burrata', 1.2, 0.8),
  p('carte-titre', 1.15, 0.5),
  p('c-anti', 1.15, 0.5),
  // entre les antipasti et les secondi
  p('c-anti', 1.12, 0.95),
  p('c-anti', 0.75, 1.1),
  p('c-secondi', 0.25, -0.2),
  p('c-secondi', -0.15, 0.1),
  p('c-secondi', -0.15, 0.7),
  p('c-dolci', -0.15, 0.5),
  // entre les dolci et le vin
  p('c-dolci', -0.1, 0.97),
  p('c-dolci', 0.28, 1.17),
  p('c-vino', 0.75, -0.07),
  p('c-vino', 1.14, 0.03),
  p('c-vino', 1.15, 0.6),
  // du vert au crème, dans le couloir que lui laisse la photo
  p('c-vino', 1.12, 0.98),
  p('petrir', 1.13, 0.08),
  boucle('petrir', 1.115, 0.43, { r: 22, aplat: 1.1, de: 0, tours: 1, sens: 1 }),
  p('petrir', 1.12, 0.8),
  p('petrir', 1.25, 1.05),
  p('m-texte', 1.15, 0.5),
  // entre le récit et le matin
  p('m-texte', 1.1, 0.98),
  p('matin', 0.72, -0.1),
  p('matin', 0.25, -0.065),
  p('matin', -0.14, 0.0),
  p('matin', -0.15, 0.5),
  // à côté des nids, puis dessous, vers la droite
  p('matin', -0.12, 0.95),
  p('nids', -0.16, 0.08),
  boucle('nids', -0.14, 0.45, { r: 24, aplat: 1.1, de: 180, tours: 1, sens: -1 }),
  p('nids', -0.15, 0.85),
  p('nids', 0.12, 1.09),
  p('nids', 0.6, 1.1),
  // le couloir de droite : il ne touche pas une lettre
  p('venir-titre', 0.92, 0.35),
  p('venir-titre', 0.93, 1.1),
  p('v-grille', 1.15, 0.06),
  p('v-grille', 1.08, 0.28),
  p('v-grille', 1.18, 0.5),
  p('v-grille', 1.08, 0.72),
  p('v-grille', 1.15, 0.93),
  // du crème au rouge : il passe derrière la salle
  p('salle-mot', 1.16, 0.4),
  p('salle', 0.85, -0.05),
  p('salle', 0.5, 0.5),
  p('salle', 0.2, 1.06),
  p('res-titre', 0.0, -0.3),
  p('res-titre', -0.15, 0.2),
  p('formulaire', -0.15, 0.5),
  // la fourchette
  p('formulaire', -0.1, 0.99),
  p('fourchette', 0.15, -0.08),
  { a: 'fourchette', pelote: true },
];
