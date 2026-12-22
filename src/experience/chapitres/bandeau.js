// Trois bandeaux de mots qui défilent tout seuls, et s'emballent quand on fait défiler la page.
//
// Pour passer au tunnel, les bandeaux ralentissent, et celui du milieu amène un « o » au centre de l'écran. Puis
// tout grossit autour de ce « o », jusqu'à ce qu'on passe au travers : le tunnel est déjà là, derrière la lettre.
import { borner, lisse, melange, plage, sortieDouce, suivre } from '../outils.js';
import { encre } from '../recit.js';

const ARRET = 0.38;
const FREIN = [0.48, 0.61]; // les bandeaux s'arrêtent
const ZOOM = [0.62, 1]; // on entre dans le « o »

/** La silhouette pleine d'un « o » dans la police d'un élément : l'image du trou à percer dans le fond. */
function silhouette(el) {
  const style = getComputedStyle(el);
  const taille = parseFloat(style.fontSize);
  const q = Math.min(8, 1400 / taille);
  const police = `${style.fontWeight} ${taille * q}px ${style.fontFamily}`;
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  g.font = police;
  const m = g.measureText('o');
  const l = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  c.width = Math.ceil(l);
  c.height = Math.ceil(h);
  g.font = police;
  g.fillText('o', m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
  // la lettre est un anneau : on bouche son milieu
  g.beginPath();
  g.ellipse(l / 2, h / 2, l * 0.36, h * 0.36, 0, 0, Math.PI * 2);
  g.fill();
  return c.toDataURL();
}

export function bandeau(ctx) {
  const page = ctx.el('.bandeau');
  const fond = ctx.el('.bandeau__fond');
  const zoom = ctx.el('.bandeau__zoom');
  const rangs = ctx.tous('.bandeau__rang').map((el, i) => {
    // le texte est répété : quand une copie est sortie, la suivante a pris sa place
    const piste = el.firstElementChild;
    const modele = piste.innerHTML;
    piste.innerHTML = modele.repeat(4);
    return { el, piste, x: i * 300, sens: i % 2 ? -1 : 1, largeur: 1, trous: [...piste.querySelectorAll('.bandeau__trou')] };
  });
  const perce = rangs.find((r) => r.trous.length); // le bandeau dont un « o » sert de porte
  let penche = 0;
  let phase = 0; // où doit être ce bandeau pour qu'un « o » soit au milieu de l'écran
  let cale = null; // pendant le freinage : d'où il part, où il s'arrête
  let trou = null; // pendant le zoom : le « o » choisi, mesuré à l'écran
  let image = '';
  const style = (nom, valeur) => {
    fond.style.setProperty(nom, valeur);
    fond.style.setProperty(`-webkit-${nom}`, valeur);
  };

  const charger = () => document.fonts.load("500 100px 'Sora'").catch(() => {});

  function redim() {
    zoom.style.transform = '';
    for (const r of rangs) {
      r.piste.style.transform = 'none';
      r.largeur = r.piste.scrollWidth / 4 || 1;
    }
    phase = encre(perce.trous[0]).x - perce.piste.getBoundingClientRect().left - ctx.taille.l / 2;
    image = silhouette(perce.trous[0]);
    cale = trou = null;
  }

  function maj(t) {
    const { l, h } = ctx.taille;
    const leve = lisse(t, 0, 0.2);
    page.style.clipPath = leve >= 1 ? '' : `inset(${((1 - leve) * 100).toFixed(2)}% 0 0 0)`;
    const frein = 1 - lisse(t, FREIN[0], FREIN[1]);
    const elan = ctx.vitesse * h * frein; // pixels par seconde
    penche = suivre(penche, Math.max(-14, Math.min(14, elan * 0.012)), 6, ctx.dt);

    if (t < FREIN[0]) cale = null;
    else if (!cale) {
      // le bandeau percé ne s'arrête pas n'importe où : il va jusqu'au prochain « o » qui tombe au milieu
      const L = perce.largeur;
      const reste = perce.sens < 0 ? (((perce.x - phase) % L) + L) % L : (((phase - perce.x) % L) + L) % L;
      cale = { de: perce.x, a: perce.x + perce.sens * reste };
    }
    const z = plage(t, ZOOM[0], ZOOM[1]);
    for (const r of rangs) {
      if (r === perce && cale) r.x = melange(cale.de, cale.a, sortieDouce(plage(t, FREIN[0], FREIN[1])));
      else r.x += ctx.dt * r.sens * ((ctx.reduit ? 0 : 70) * frein + elan * 2.4); // animations réduites : seul le défilement les fait avancer
      const x = ((r.x % r.largeur) + r.largeur) % r.largeur;
      r.piste.style.transform = `translate3d(${(-x).toFixed(1)}px, 0, 0) skewX(${(z > 0 ? 0 : -penche * r.sens).toFixed(2)}deg)`;
    }

    // le zoom : tout grossit autour du « o », et le fond noir est percé à sa forme
    page.classList.toggle('zoom', z > 0);
    if (z <= 0) {
      if (trou) {
        trou = null;
        zoom.style.transform = '';
        style('mask-image', 'none');
      }
      return;
    }
    if (!trou) {
      zoom.style.transform = '';
      const el = perce.trous.reduce((a, b) => (Math.abs(encre(a).x - l / 2) < Math.abs(encre(b).x - l / 2) ? a : b));
      trou = encre(el);
      // assez grand pour que même le trait intérieur de la lettre sorte de l'écran
      const loin = Math.hypot(Math.max(trou.x, l - trou.x), Math.max(trou.y, h - trou.y));
      trou.max = loin / (0.55 * Math.min(trou.rx, trou.ry));
      zoom.style.transformOrigin = `${trou.x.toFixed(1)}px ${trou.y.toFixed(1)}px`;
      style('mask-image', `url(${image}), linear-gradient(#000, #000)`);
    }
    const s = Math.exp(Math.log(trou.max) * borner(z ** 1.5));
    zoom.style.transform = `scale(${s.toFixed(4)})`;
    style('mask-position', `${(trou.x - trou.rx * s).toFixed(1)}px ${(trou.y - trou.ry * s).toFixed(1)}px, 0 0`);
    style('mask-size', `${(2 * trou.rx * s).toFixed(1)}px ${(2 * trou.ry * s).toFixed(1)}px, 100% 100%`);
  }

  return {
    id: 'bandeau',
    nom: 'Mots qui s’emballent',
    duree: 2.6,
    avance: 0.3,
    theme: 'sombre',
    arrets: [{ t: ARRET, pause: 3.2 }],
    allure: (t) => (t > FREIN[0] ? { main: 0.42, auto: 0.42 } : null),
    charger,
    redim,
    maj,
    sortir: () => {
      cale = null;
    },
  };
}
