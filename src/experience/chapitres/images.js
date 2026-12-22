// Page blanche : la souris sème des photos sur son chemin. Elles restent un instant, forment une traîne, puis
// s'effacent à mesure qu'on en pose de nouvelles. Rien n'apparaît tout seul : sans geste, la page reste blanche
// (sauf au doigt, où un tracé automatique montre l'effet, puisque glisser le doigt fait défiler la page).
//
// Au départ, les photos s'effacent, puis un curseur efface la phrase lettre par lettre, comme au clavier : le
// chapitre suivant tape la sienne au même endroit.
import { hasard, lisse, plage } from '../outils.js';
import { clavier, recit } from '../recit.js';

const NOMBRE = 110;
const TRAINE = 18; // photos de la traîne à l'écran en même temps
const adresse = (i) => `/experience/images/${String(i).padStart(3, '0')}.webp`;
const ARRET = 0.4;
const EFFACE = [0.62, 0.86]; // le curseur efface la phrase

export function images(ctx) {
  const page = ctx.el('.images');
  const pile = ctx.el('.images__pile');
  const phrase = recit(ctx.el('.images__recit'), { vitesse: 60 });
  const curseur = document.createElement('i');
  curseur.className = 'curseur';
  const taper = clavier(phrase.lettres, curseur);
  const alea = hasard(23);
  // les photos sortent dans un ordre mélangé
  const melanger = () => {
    const a = Array.from({ length: NOMBRE }, (_, i) => i + 1);
    for (let i = a.length - 1; i > 0; i--) {
      const j = (alea() * (i + 1)) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const semis = melanger();
  let iSemis = 0;
  let dernier = null; // dernière photo semée : { x, y }
  let ordre = 1;
  const traine = [];

  function charger() {
    // les premières tout de suite, les autres au fil de l'eau
    const tot = semis.slice(0, 28).map((i) => new Promise((ok) => Object.assign(new Image(), { onload: ok, onerror: ok, src: adresse(i) })));
    Promise.all(tot).then(() => {
      let k = 0;
      const suite = () => {
        if (k >= NOMBRE) return;
        Object.assign(new Image(), { onload: suite, onerror: suite, src: adresse(++k) });
      };
      suite();
      suite();
    });
    return Promise.all(tot);
  }

  function poser(i, x, y, classe, largeur, penche) {
    const im = document.createElement('img');
    im.className = `images__photo ${classe}`;
    im.alt = '';
    im.decoding = 'async';
    im.src = adresse(i);
    im.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${largeur.toFixed(0)}px;z-index:${ordre++};--penche:${penche.toFixed(1)}deg`;
    pile.append(im);
    return im;
  }
  function retirer(im, attente = 0) {
    setTimeout(() => {
      im.classList.add('part');
      setTimeout(() => im.remove(), 520);
    }, attente);
  }

  function maj(t) {
    const { l } = ctx.taille;
    const s = ctx.souris;
    // arrivée : le blanc monte du bas de l'écran
    const leve = lisse(t, 0, 0.34);
    page.style.clipPath = leve >= 1 ? '' : `inset(${((1 - leve) * 100).toFixed(2)}% 0 0 0)`;
    phrase.maj(ctx.dt, t > 0.24);
    pile.style.opacity = (1 - lisse(t, 0.47, 0.6)).toFixed(3);
    // départ : le curseur paraît au bout de la phrase, puis l'efface
    const efface = plage(t, EFFACE[0], EFFACE[1]);
    curseur.classList.toggle('visible', t > EFFACE[0] - 0.06);
    taper(phrase.n * (1 - efface));
    // la page blanche laisse la place à celle du texte, blanche aussi : on ne voit pas la couture
    page.style.visibility = t > EFFACE[1] + 0.005 ? 'hidden' : '';
    if (t < 0.3 || t > 0.47) return;

    // la traîne : une photo chaque fois que la souris a fait un bout de chemin
    if (s.la || s.auto) {
      const pas = Math.max(46, l * 0.045);
      if (!dernier) dernier = { x: s.x, y: s.y };
      const d = Math.hypot(s.x - dernier.x, s.y - dernier.y);
      if (d > pas) {
        dernier = { x: s.x, y: s.y };
        const large = Math.max(110, Math.min(l * (l < 760 ? 0.3 : 0.16), 250));
        const im = poser(semis[iSemis++ % NOMBRE], s.x, s.y, 'images__photo--traine', large, (alea() - 0.5) * 14);
        traine.push(im);
        retirer(im, 1500);
        if (traine.length > TRAINE) retirer(traine.shift());
      }
    }
  }

  return {
    id: 'images',
    nom: 'Images',
    duree: 2.2,
    avance: 0.75,
    theme: 'clair',
    souris: ctx.tactile, // avec une souris, seule la souris pose des photos
    // au doigt : un grand huit, pour voir la traîne se dessiner
    // (sur un écran étroit, il reste sous la phrase)
    fantome: (t) => (ctx.taille.aspect < 0.9 ? [0.62 * Math.sin(t * 1.3), -0.36 + 0.3 * Math.sin(t * 2.6)] : [0.62 * Math.sin(t * 1.3), 0.5 * Math.sin(t * 2.6)]),
    arrets: [{ t: ARRET, souris: true }],
    // après l'arrêt, les photos s'effacent puis la phrase : à allure fixe, pour qu'on ait le temps de le voir
    allure: (t) => (t > ARRET + 0.01 ? { main: 0.5, auto: 0.5 } : null),
    geste: (t) => (Math.abs(t - ARRET) < 0.05 ? { type: 'souris', mot: 'Promenez la souris', motDoigt: 'Glissez le doigt' } : null),
    charger,
    maj,
    sortir: () => {
      pile.replaceChildren();
      traine.length = 0;
      dernier = null;
    },
  };
}
