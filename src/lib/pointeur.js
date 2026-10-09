// Position du curseur (ou du doigt pendant qu'il glisse), en px CSS dans la fenêtre.
// Écouteurs passifs : le défilement n'est jamais bloqué.
export const pointeur = { x: -9999, y: -9999, actif: false };

const options = { passive: true };

window.addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType === 'touch') return; // le doigt : voir touchmove
    pointeur.x = e.clientX;
    pointeur.y = e.clientY;
    pointeur.actif = true;
  },
  options,
);

document.documentElement.addEventListener('pointerleave', () => (pointeur.actif = false), options);
window.addEventListener('blur', () => (pointeur.actif = false));

const toucher = (e) => {
  const t = e.touches[0];
  if (!t) return;
  pointeur.x = t.clientX;
  pointeur.y = t.clientY;
  pointeur.actif = true;
};
window.addEventListener('touchstart', toucher, options);
window.addEventListener('touchmove', toucher, options);
window.addEventListener('touchend', () => (pointeur.actif = false), options);
window.addEventListener('touchcancel', () => (pointeur.actif = false), options);
