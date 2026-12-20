// Petites fonctions partagées par tous les écrans de l'expérience.
export const borner = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Où en est v entre a et b : 0 avant a, 1 après b. */
export const plage = (v, a, b) => borner((v - a) / (b - a));
/** Pareil, avec un départ et une arrivée en douceur. */
export const lisse = (v, a, b) => {
  const x = plage(v, a, b);
  return x * x * (3 - 2 * x);
};
export const melange = (a, b, t) => a + (b - a) * t;
export const sortieDouce = (x) => 1 - (1 - x) ** 3;
export const entreeSortie = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
/** Rapproche une valeur de sa cible, à la même allure quel que soit le nombre d'images par seconde. */
export const suivre = (valeur, cible, vitesse, dt) => valeur + (cible - valeur) * (1 - Math.exp(-vitesse * dt));
/** Hasard reproductible (mêmes points, mêmes places à chaque visite). */
export function hasard(graine = 1) {
  let s = graine >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const image = (src) =>
  new Promise((ok, non) => {
    const i = new Image();
    i.decoding = 'async';
    i.onload = () => ok(i);
    i.onerror = non;
    i.src = src;
  });
