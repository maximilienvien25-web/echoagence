// Quand une maquette de la page restaurant s'anime (sans DOM, pour être testée par node --test).
// Son histoire joue une seule fois, quand elle arrive à l'écran, puis l'état final reste ; jamais avec « animations
// réduites » (la maquette montre alors directement son état final).
export function doitJouer({ reduit, visible, jouee }) {
  return !reduit && visible && !jouee;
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
