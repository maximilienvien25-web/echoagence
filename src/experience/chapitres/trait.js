// Une page vide, un trait. Le trait s'ouvre : c'était un paysage, qui prend tout l'écran.
import { entreeSortie, lisse, plage } from '../outils.js';

export function trait(ctx) {
  const page = ctx.el('.trait');
  const ligne = ctx.el('.trait__ligne');
  const fenetre = ctx.el('.trait__fenetre');
  const photo = ctx.el('.trait__fenetre img');
  const texte = ctx.el('.trait__texte');

  function charger() {
    photo.src = ctx.taille.l < 760 ? '/experience/paysage-1200.webp' : '/experience/paysage.webp';
    return photo.decode().catch(() => {});
  }

  function maj(t) {
    const { h } = ctx.taille;
    page.style.opacity = lisse(t, 0, 0.07).toFixed(3);
    // le trait se tire de gauche à droite…
    const tire = entreeSortie(plage(t, 0.07, 0.3));
    // … puis s'ouvre vers le haut et le bas, et gagne les bords
    const ouvre = entreeSortie(plage(t, 0.32, 0.7));
    const marge = (1 - ouvre) * 14; // en vw
    const demi = 1 + ouvre * (h / 2 + 2); // demi-hauteur visible, en pixels
    ligne.style.transform = `scaleX(${tire.toFixed(4)})`;
    ligne.style.opacity = ouvre > 0.02 ? '0' : '1';
    fenetre.style.visibility = ouvre > 0 ? '' : 'hidden'; // jamais « visible » : il passerait outre l'écran masqué
    fenetre.style.clipPath = ouvre >= 1 ? 'none' : `inset(calc(50% - ${demi.toFixed(1)}px) ${marge.toFixed(2)}vw calc(50% - ${demi.toFixed(1)}px) ${marge.toFixed(2)}vw)`;
    photo.style.transform = `scale(${(1.28 - 0.28 * ouvre + 0.05 * plage(t, 0.7, 1)).toFixed(4)})`;
    const pose = lisse(t, 0.66, 0.78);
    texte.style.opacity = pose.toFixed(3);
    texte.style.transform = `translate3d(0, ${((1 - pose) * 40).toFixed(1)}px, 0)`;
  }

  return { id: 'trait', nom: 'La page derrière un trait', duree: 3, avance: 0.25, theme: (t) => (t > 0.5 ? 'sombre' : 'clair'), charger, maj };
}
