// Trois bandeaux de mots qui défilent tout seuls, et s'emballent quand on fait défiler la page.
import { lisse, suivre } from '../outils.js';

export function bandeau(ctx) {
  const page = ctx.el('.bandeau');
  const rangs = ctx.tous('.bandeau__rang').map((el, i) => {
    // le texte est répété : quand une copie est sortie, la suivante a pris sa place
    const piste = el.firstElementChild;
    const modele = piste.innerHTML;
    piste.innerHTML = modele.repeat(4);
    return { el, piste, x: i * 300, sens: i % 2 ? -1 : 1, largeur: 1 };
  });
  let penche = 0;

  function redim() {
    for (const r of rangs) r.largeur = r.piste.scrollWidth / 4 || 1;
  }

  function maj(t) {
    const { h } = ctx.taille;
    const leve = lisse(t, 0, 0.2);
    page.style.clipPath = leve >= 1 ? '' : `inset(${((1 - leve) * 100).toFixed(2)}% 0 0 0)`;
    const elan = ctx.vitesse * h; // pixels par seconde
    penche = suivre(penche, Math.max(-14, Math.min(14, elan * 0.012)), 6, ctx.dt);
    for (const r of rangs) {
      r.x += ctx.dt * r.sens * ((ctx.reduit ? 0 : 70) + elan * 2.4); // animations réduites : seul le défilement les fait avancer
      const x = ((r.x % r.largeur) + r.largeur) % r.largeur;
      r.piste.style.transform = `translate3d(${(-x).toFixed(1)}px, 0, 0) skewX(${(-penche * r.sens).toFixed(2)}deg)`;
    }
  }

  return { id: 'bandeau', nom: 'Mots qui s’emballent', duree: 2, avance: 0.3, theme: 'sombre', redim, maj };
}
