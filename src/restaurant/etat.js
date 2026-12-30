// Quand une maquette de la page restaurant s'anime (sans DOM, pour être testée par node --test) : tant qu'elle est à
// l'écran, sur ordinateur comme au téléphone (histoires.js) ; jamais avec « animations réduites » (elle montre alors
// directement son état final).
export function doitJouer({ reduit, visible }) {
  return !reduit && visible;
}

// Un film (premier écran, burger qui tourne) : il ne tourne que quand on le voit, et jamais avec « animations
// réduites » (il montre alors son image fixe), comme le film de l'accueil.
export function filmDoitJouer({ reduit, visible }) {
  return !reduit && visible;
}

// Avant / après : où tombe la limite, en pourcentage de la largeur du cadre, quand la main est en x. Jamais tout au
// bord : la poignée doit rester attrapable.
export function partSousLaMain({ x, gauche, largeur }) {
  return Math.min(97, Math.max(3, ((x - gauche) / largeur) * 100));
}

// La source d'un film qui convient à l'écran. Safari choisit parfois avant de connaître la largeur de la page, et prend
// alors le film large d'un ordinateur sur un téléphone (vu à la deuxième visite sur un iPhone) : on choisit nous-mêmes.
export function sourcePour(sources, convient) {
  return sources.find((s) => !s.media || convient(s.media));
}
