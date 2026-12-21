// Quand une maquette de la page restaurant s'anime (sans DOM, pour être testée par node --test).
// Comme les vidéos de la section Klaviyo : au survol sur ordinateur ; au doigt, quand elle est à l'écran ;
// jamais avec « animations réduites » (la maquette montre alors son état final).
export function doitJouer({ reduit, tactile, survol, visible }) {
  if (reduit) return false;
  return tactile ? visible : survol;
}

// Le film du premier écran : il ne tourne que quand on le voit, et jamais avec « animations réduites »
// (il montre alors son image fixe), comme le film de l'accueil.
export function filmDoitJouer({ reduit, visible }) {
  return !reduit && visible;
}
