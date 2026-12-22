// Un texte qui s'écrit puis se lit. Le curseur du chapitre précédent vient d'effacer sa phrase : il tape celle-ci,
// vite, en gris très pâle. Puis les lettres noircissent une à une, à l'allure d'une lecture : la page avance ici à
// vitesse fixe, que le visiteur défile fort ou pas du tout. À la fin, le point final enfle : il devient l'image
// du chapitre suivant (qui lit sa place dans ctx.partage.point).
import { plage } from '../outils.js';
import { clavier, encre, recit } from '../recit.js';

const TAPE = [0.03, 0.2];
const LIT = [0.24, 0.79];
const ARRET = 0.83;
const ALLURE = 0.28; // écrans par seconde : environ six secondes pour lire

export function lecture(ctx) {
  const bloc = ctx.el('.lecture__texte');
  const phrase = recit(bloc, { pale: 0.13, vitesse: 1, fondu: 6 });
  const curseur = document.createElement('i');
  curseur.className = 'curseur';
  const taper = clavier(phrase.lettres, curseur);
  const point = phrase.lettres[phrase.n - 1];

  function maj(t) {
    taper(phrase.n * plage(t, TAPE[0], TAPE[1]));
    curseur.classList.toggle('visible', t < LIT[0] + 0.03);
    phrase.poser(plage(t, LIT[0], LIT[1]) * phrase.fin);
    // le point final : le chapitre suivant le recouvre d'un disque noir de la même taille, puis le fait grandir
    point.style.visibility = ctx.partage.disque ? 'hidden' : '';
    if (t > LIT[1]) ctx.partage.point = encre(point);
  }

  return {
    id: 'lecture',
    nom: 'Texte',
    duree: 3.2,
    avance: 0.3,
    theme: 'clair',
    arrets: [{ t: ARRET, attente: 1 }],
    allure: (t) => (t < ARRET ? { main: ALLURE, auto: ALLURE } : { main: 0.32, auto: 0.32 }),
    maj,
  };
}
