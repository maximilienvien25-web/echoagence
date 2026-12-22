// Une page vide, un trait. Le trait se dédouble et s'écarte : derrière, la table du chapitre suivant est déjà
// dressée, et on la découvre par cette fente qui gagne tout l'écran.
import { entreeSortie, lisse, plage } from '../outils.js';
import { recit } from '../recit.js';

const TIRE = [0.08, 0.3];
const ARRET = 0.36;
export const OUVRE = [0.42, 0.97];

export function trait(ctx) {
  const ecran = ctx.el('.trait');
  const page = ctx.el('.trait__page');
  const ligne = ctx.el('.trait__ligne');
  const phrase = recit(ctx.el('.trait__recit'));

  function maj(t) {
    const { l, h } = ctx.taille;
    ecran.style.opacity = lisse(t, 0, 0.07).toFixed(3);
    phrase.maj(ctx.dt, t > 0.2 && t < OUVRE[0] + 0.01);
    // le trait se tire de gauche à droite…
    const tire = entreeSortie(plage(t, TIRE[0], TIRE[1]));
    // … puis s'ouvre vers le haut et le bas, et gagne les bords
    const ouvre = entreeSortie(plage(t, OUVRE[0], OUVRE[1]));
    const marge = (1 - ouvre) * 0.14 * l - ouvre * 4;
    const demi = 1 + ouvre * (h / 2 + 4); // demi-hauteur de la fente, en pixels
    ligne.style.transform = `scaleX(${tire.toFixed(4)})`;
    ligne.style.setProperty('--m', `${marge.toFixed(1)}px`);
    ligne.style.setProperty('--d', `${demi.toFixed(1)}px`);
    ligne.style.opacity = (1 - lisse(ouvre, 0.75, 0.98)).toFixed(3);
    if (ouvre <= 0) page.style.clipPath = '';
    else {
      const [x0, x1, y0, y1] = [marge, l - marge, h / 2 - demi, h / 2 + demi].map((v) => `${v.toFixed(1)}px`);
      // la page, moins la fente (un polygone avec un trou)
      page.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${x0} ${y0}, ${x1} ${y0}, ${x1} ${y1}, ${x0} ${y1}, ${x0} ${y0})`;
    }
  }

  return {
    id: 'trait',
    nom: 'La page derrière un trait',
    duree: 2.6,
    avance: 0.3,
    theme: (t) => (t > 0.9 ? 'sombre' : 'clair'),
    arrets: [{ t: ARRET, attente: 1.4, pause: 1.6 }],
    allure: (t) => (t > ARRET + 0.01 ? { main: 0.55, auto: 0.5 } : { auto: 0.5 }),
    maj,
  };
}
