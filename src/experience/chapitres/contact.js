// Dernier écran : la phrase de fin et le moyen d'écrire à l'agence.
import { lisse } from '../outils.js';

export function contact(ctx) {
  const page = ctx.el('.contact');
  let pose = false;
  function maj(t) {
    const leve = lisse(t, 0, 0.45);
    page.style.clipPath = leve >= 1 ? '' : `inset(${((1 - leve) * 100).toFixed(2)}% 0 0 0)`;
    const la = t > 0.4;
    if (la !== pose) {
      pose = la;
      page.classList.toggle('visible', la);
    }
  }
  // la page finit ici : c'est son dernier arrêt
  return { id: 'contact', nom: 'Contact', duree: 1.5, avance: 0.4, theme: 'sombre', arrets: [{ t: 0.5, attente: 0 }], maj };
}
