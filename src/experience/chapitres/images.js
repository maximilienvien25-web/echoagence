// Page blanche : une photo apparaît chaque seconde vers le milieu, et la souris en sème d'autres sur son chemin.
// Les photos semées restent un instant, forment une traîne, puis s'effacent à mesure qu'on en pose de nouvelles.
import { hasard, lisse } from '../outils.js';

const NOMBRE = 110;
const TRAINE = 16; // photos de la traîne à l'écran en même temps
const adresse = (i) => `/experience/images/${String(i).padStart(3, '0')}.webp`;

export function images(ctx) {
  const page = ctx.el('.images');
  const pile = ctx.el('.images__pile');
  const titre = ctx.el('.images__titre');
  const alea = hasard(23);
  // deux tirages mélangés : un pour le milieu, un pour la traîne
  const melanger = () => {
    const a = Array.from({ length: NOMBRE }, (_, i) => i + 1);
    for (let i = a.length - 1; i > 0; i--) {
      const j = (alea() * (i + 1)) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const milieu = melanger();
  const semis = melanger();
  let iMilieu = 0;
  let iSemis = 0;
  let prochaine = 0;
  let dernier = null; // dernière photo semée : { x, y }
  let ordre = 1;
  const traine = [];

  function charger() {
    // les premières tout de suite, les autres au fil de l'eau
    const tot = [...milieu.slice(0, 8), ...semis.slice(0, 24)].map((i) => new Promise((ok) => Object.assign(new Image(), { onload: ok, onerror: ok, src: adresse(i) })));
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
    const { l, h } = ctx.taille;
    const s = ctx.souris;
    // arrivée : le blanc monte du bas de l'écran
    const leve = lisse(t, 0, 0.13);
    page.style.clipPath = leve >= 1 ? '' : `inset(${((1 - leve) * 100).toFixed(2)}% 0 0 0)`;
    const pose = lisse(t, 0.08, 0.18) * (1 - lisse(t, 0.86, 0.96));
    titre.style.opacity = pose.toFixed(3);
    pile.style.opacity = (1 - lisse(t, 0.88, 0.97)).toFixed(3);
    if (t < 0.1 || t > 0.93) return;

    // une photo par seconde, vers le milieu
    if (ctx.temps > prochaine) {
      prochaine = ctx.temps + 1;
      const large = Math.min(l * (l < 760 ? 0.5 : 0.27), 400);
      const im = poser(milieu[iMilieu++ % NOMBRE], l * (0.5 + (alea() - 0.5) * 0.42), h * (0.5 + (alea() - 0.5) * 0.4), 'images__photo--milieu', large * (0.75 + alea() * 0.4), (alea() - 0.5) * 8);
      retirer(im, 3400);
    }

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
    duree: 2.8,
    avance: 0.35,
    theme: 'clair',
    souris: true,
    // sans souris : un grand huit, pour voir la traîne se dessiner
    fantome: (t) => [0.62 * Math.sin(t * 1.3), 0.5 * Math.sin(t * 2.6)],
    charger,
    maj,
    sortir: () => {
      pile.replaceChildren();
      traine.length = 0;
      dernier = null;
    },
  };
}
