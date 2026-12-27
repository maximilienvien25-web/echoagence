// Trois bandeaux de mots qui défilent tout seuls, à vitesse égale et constante (le défilement de la page ne les
// bouscule plus : ils s'emballaient puis calaient à chaque arrêt, ce qui se lisait comme des saccades).
//
// Pour passer au tunnel, les bandeaux ralentissent, et celui du milieu amène un « o » au centre de l'écran. Puis
// tout grossit autour de ce « o », jusqu'à ce qu'on passe au travers : le tunnel est déjà là, derrière la lettre.
import { borner, lisse, plage } from '../outils.js';
import { encre } from '../recit.js';

const ARRET = 0.38;
const FREIN = [0.46, 0.615]; // les bandeaux s'arrêtent
const ALLURE_FREIN = 0.3; // écrans par seconde pendant le freinage : il dure assez pour se voir
const DUREE = 2.6;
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
  let phases = []; // où doit être ce bandeau pour qu'un de ses « o » soit au milieu de l'écran
  let pas = 80; // vitesse des bandeaux, en pixels par seconde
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
    const gauche = perce.piste.getBoundingClientRect().left;
    const n = perce.trous.length / 4; // les « o » d'une seule copie du texte
    phases = perce.trous.slice(0, n).map((el) => encre(el).x - gauche - ctx.taille.l / 2);
    pas = Math.max(60, ctx.taille.l * 0.085);
    image = silhouette(perce.trous[0]);
    cale = trou = null;
  }

  function maj(t) {
    const { l, h } = ctx.taille;
    const leve = lisse(t, 0, 0.2);
    page.style.clipPath = leve >= 1 ? '' : `inset(${((1 - leve) * 100).toFixed(2)}% 0 0 0)`;
    const frein = 1 - lisse(t, FREIN[0], FREIN[1]);
    // animations réduites : les bandeaux ne bougent pas tout seuls, seul le défilement les fait avancer
    const v = ctx.reduit ? ctx.vitesse * h * 0.6 : pas;

    if (t < FREIN[0]) cale = null;
    else if (!cale) {
      // le bandeau percé ne s'arrête pas n'importe où : il glisse jusqu'à un « o » qui tombe au milieu de l'écran.
      // Il part à sa vitesse du moment (élan), sans à-coup ; on écarte un « o » trop proche, qui le ferait caler.
      const L = perce.largeur;
      const elan = pas * (((FREIN[1] - FREIN[0]) * DUREE) / ALLURE_FREIN);
      const restes = phases.map((ph) => (perce.sens < 0 ? (((perce.x - ph) % L) + L) % L : (((ph - perce.x) % L) + L) % L)).flatMap((d) => [d, d + L]);
      const reste = Math.min(...restes.filter((d) => d >= elan * 0.45));
      cale = { de: perce.x, a: perce.x + perce.sens * reste, elan: perce.sens * elan };
    }
    const z = plage(t, ZOOM[0], ZOOM[1]);
    for (const r of rangs) {
      if (r === perce && cale) {
        // courbe de Hermite : vitesse de départ = celle du bandeau, vitesse d'arrivée nulle
        const u = plage(t, FREIN[0], FREIN[1]);
        r.x = cale.de + (u * u * u - 2 * u * u + u) * cale.elan + (3 * u * u - 2 * u * u * u) * (cale.a - cale.de);
      } else r.x += ctx.dt * r.sens * v * frein;
      const x = ((r.x % r.largeur) + r.largeur) % r.largeur;
      r.piste.style.transform = `translate3d(${(-x).toFixed(2)}px, 0, 0)`;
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
    duree: DUREE,
    avance: 0.3,
    theme: 'sombre',
    arrets: [{ t: ARRET, pause: 3.2 }],
    allure: (t) => (t > FREIN[1] ? { main: 0.42, auto: 0.42 } : t > FREIN[0] ? { main: ALLURE_FREIN, auto: ALLURE_FREIN } : null),
    charger,
    redim,
    maj,
    sortir: () => {
      cale = null;
    },
  };
}
