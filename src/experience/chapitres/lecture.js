// Un texte qui se lit au défilement : ses lettres, d'abord très pâles, noircissent une à une.
import { borner, lisse, plage } from '../outils.js';

export function lecture(ctx) {
  const page = ctx.el('.lecture');
  const bloc = ctx.el('.lecture__texte');
  // chaque lettre dans sa boîte ; les mots restent entiers pour ne pas se couper en fin de ligne
  const lettres = [];
  const mots = bloc.textContent.trim().split(/\s+/);
  bloc.setAttribute('aria-label', mots.join(' '));
  bloc.replaceChildren(
    ...mots.flatMap((mot, i) => {
      const m = document.createElement('span');
      m.className = 'mot';
      m.setAttribute('aria-hidden', 'true');
      for (const c of mot) {
        const s = document.createElement('span');
        s.textContent = c;
        m.append(s);
        lettres.push(s);
      }
      return i < mots.length - 1 ? [m, ' '] : [m];
    }),
  );
  let faites = -1;

  function maj(t) {
    page.style.opacity = lisse(t, 0, 0.1).toFixed(3);
    bloc.style.transform = `translate3d(0, ${((1 - lisse(t, 0, 0.16)) * 12 - lisse(t, 0.86, 1) * 16).toFixed(2)}vh, 0)`;
    bloc.style.opacity = (1 - lisse(t, 0.9, 1)).toFixed(3);
    const k = plage(t, 0.12, 0.8) * (lettres.length + 6);
    // on ne retouche que les lettres autour de la limite
    const a = Math.max(0, Math.floor(Math.min(k, faites)) - 8);
    const b = Math.min(lettres.length - 1, Math.ceil(Math.max(k, faites)) + 8);
    for (let i = a; i <= b; i++) lettres[i].style.opacity = (0.13 + 0.87 * borner((k - i) / 6)).toFixed(3);
    faites = k;
  }

  return { id: 'lecture', nom: 'Texte à lire en défilant', duree: 2.3, avance: 0.3, theme: 'clair', maj };
}
