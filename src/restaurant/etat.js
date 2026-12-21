// Quand une maquette de la page fast food s'anime (sans DOM, pour être testée par node --test).
// Comme les vidéos de la section Klaviyo : au survol sur ordinateur ; au doigt, quand elle est à l'écran ;
// jamais avec « animations réduites » (la maquette montre alors son état final).
export function doitJouer({ reduit, tactile, survol, visible }) {
  if (reduit) return false;
  return tactile ? visible : survol;
}
