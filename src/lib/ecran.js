// Paliers d'écran du brief : desktop ≥ 1280 px, tablette 768–1279 px, mobile < 768 px.
export function palier(largeur = window.innerWidth) {
  if (largeur >= 1280) return 'desktop';
  if (largeur >= 768) return 'tablette';
  return 'mobile';
}

export const mouvementReduit = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const pointeurFin = () => window.matchMedia('(pointer: fine)').matches;
