// Le cadran des saisons : un anneau gradué (365 jours, douze mois, quatre saisons) qui tourne sous un index fixe.
// On le tourne en le faisant glisser, à la molette, aux flèches du clavier, ou en touchant une saison.
// Ce fichier dessine le cadran (SVG) et gère le geste ; il ne sait rien de la page : il rend l'angle lu sous l'index.
import { ORDRE, SAISONS, MOIS, PREMIERS, angleDebut, saisonDeLAngle } from './saisons.js';

const RAD = Math.PI / 180;
const f = (x) => Math.round(x * 100) / 100;
/** Un point du cadran : rayon, angle en degrés (0 en haut, sens des aiguilles). */
const pt = (r, deg) => `${f(r * Math.sin(deg * RAD))} ${f(-r * Math.cos(deg * RAD))}`;
/** Un arc de cercle dans le sens des aiguilles. */
const arc = (r, a, b) => `M${pt(r, a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${pt(r, b)}`;
/** Un morceau d'anneau, entre deux rayons et deux angles. */
const bande = (r1, r2, a, b) => `${arc(r2, a, b)}L${pt(r1, b)}A${r1} ${r1} 0 ${b - a > 180 ? 1 : 0} 0 ${pt(r1, a)}Z`;

// Les rayons, du bord vers le centre (le dessin tient dans un carré de 1000).
const R = { bord: 492, jour: 478, dizaine: 470, mois: 458, repere: 446, nomMois: 410, filet: 398, saisonHaut: 392, saisonBas: 338, nomSaison: 353, face: 326 };

function dessin(angleAujourdhui) {
  const traits = { jour: '', dizaine: '', mois: '' };
  for (let m = 0; m < 12; m++) {
    const fin = m === 11 ? 365 : PREMIERS[m + 1];
    for (let r = PREMIERS[m]; r < fin; r++) {
      const j = r - PREMIERS[m] + 1;
      const a = (r / 365) * 360; // le trait marque le début du jour
      const genre = j === 1 ? 'mois' : j === 11 || j === 21 ? 'dizaine' : 'jour';
      traits[genre] += `M${pt(R[genre], a)}L${pt(R.bord, a)}`;
    }
  }
  const mois = MOIS.map((nom, m) => {
    const a = (PREMIERS[m] / 365) * 360;
    const b = ((m === 11 ? 365 : PREMIERS[m + 1]) / 365) * 360;
    return `<path id="cad-m${m}" d="${arc(R.nomMois, a, b)}" fill="none"/><text class="cadran__mois"><textPath href="#cad-m${m}" startOffset="50%" text-anchor="middle">${nom}</textPath></text>`;
  }).join('');
  const JEU = 1.7; // degrés laissés libres de part et d'autre d'un passage de saison, pour sa pastille
  const saisons = ORDRE.map((s, i) => {
    const a = angleDebut(s);
    let b = angleDebut(ORDRE[(i + 1) % 4]);
    if (b < a) b += 360;
    return `<g class="cadran__saison" data-s="${s}">
      <path class="cadran__bande" d="${bande(R.saisonBas, R.saisonHaut, a + JEU, b - JEU)}"/>
      <path id="cad-s${i}" d="${arc(R.nomSaison, a, b)}" fill="none"/>
      <text class="cadran__nom"><textPath href="#cad-s${i}" startOffset="50%" text-anchor="middle">${SAISONS[s].nom}</textPath></text>
      <circle class="cadran__pastille" r="8.5" transform="rotate(${f(a)}) translate(0 ${-(R.saisonBas + R.saisonHaut) / 2})" fill="${SAISONS[s].accent}"/>
    </g>`;
  }).join('');
  return `<svg class="cadran__svg" viewBox="-500 -500 1000 1000" aria-hidden="true" focusable="false">
    <circle class="cadran__face" r="${R.face}"/>
    <g class="cadran__anneau">
      <path class="cadran__trait" d="${traits.jour}"/>
      <path class="cadran__trait cadran__trait--dizaine" d="${traits.dizaine}"/>
      <path class="cadran__trait cadran__trait--mois" d="${traits.mois}"/>
      ${mois}
      <circle class="cadran__filet" r="${R.filet}"/>
      ${saisons}
      <g class="cadran__jour" transform="rotate(${f(angleAujourdhui)})">
        <path d="M0 ${-R.bord - 4}V${-R.jour + 2}"/>
        <circle cy="${-R.repere}" r="7.5"/>
      </g>
    </g>
    <g class="cadran__index">
      <path class="cadran__aiguille" d="M0 -499V-428"/>
      <path class="cadran__pointe" d="M-11 -500H11L0 -480Z"/>
    </g>
  </svg>`;
}

/**
 * Monte le cadran dans `hote`.
 * - `angle` : l'angle (la date) placé sous l'index au départ ;
 * - `aujourdhui` : l'angle de la date du jour, marqué d'un repère sur l'anneau ;
 * - `surAngle(angle, { libre })` : appelé à chaque mouvement ; `libre` est faux pendant un trajet commandé par la page ;
 * - `surSaison(saison)` : appelé quand on touche le quartier d'une saison ;
 * - `surGeste()` : appelé au premier geste (pour charger les autres légumes).
 */
export function creerCadran(hote, { angle, aujourdhui, surAngle, surSaison, surGeste, reduit = false }) {
  const dessus = document.createElement('div');
  dessus.className = 'cadran__dessin';
  dessus.innerHTML = dessin(aujourdhui);
  hote.prepend(dessus);
  const anneau = dessus.querySelector('.cadran__anneau');
  const prise = hote.querySelector('.cadran__prise');
  const coeur = hote.querySelector('.cadran__coeur');

  let a = angle; // l'angle sous l'index, continu (il peut dépasser 360)
  let vitesse = 0; // degrés par milliseconde
  let cible = null; // un trajet commandé : { vers, libre, fin }
  let image = 0;
  let dernier = 0;
  let geste = false;

  const poser = (libre = true) => {
    anneau.setAttribute('transform', `rotate(${f(-a)})`);
    surAngle(a, { libre });
  };
  const premierGeste = () => {
    if (geste) return;
    geste = true;
    surGeste?.();
  };

  // Le mouvement : l'élan après un lâcher, ou un ressort vers une cible.
  function boucle(t) {
    const dt = Math.min(40, t - (dernier || t));
    dernier = t;
    let encore = false;
    if (cible) {
      const ecart = cible.vers - a;
      // ressort amorti : il arrive vite, dépasse à peine, se pose
      vitesse += (ecart * 0.00011 - vitesse * 0.019) * dt;
      a += vitesse * dt;
      if (Math.abs(ecart) < 0.05 && Math.abs(vitesse) < 0.0005) {
        a = cible.vers;
        const { libre, fin } = cible;
        cible = null;
        vitesse = 0;
        poser(libre);
        fin?.();
      } else {
        encore = true;
        poser(cible.libre);
      }
    } else if (Math.abs(vitesse) > 0.004) {
      a += vitesse * dt;
      vitesse *= Math.exp(-dt / 320);
      encore = true;
      poser();
    }
    image = encore ? requestAnimationFrame(boucle) : 0;
    if (!encore) dernier = 0;
  }
  const lancer = () => {
    if (!image) {
      dernier = 0;
      image = requestAnimationFrame(boucle);
    }
  };

  /** Amène `vers` sous l'index, par le plus court chemin. `libre` : la page lit la saison pendant le trajet. */
  function viser(vers, { libre = true, court = true, fin } = {}) {
    let but = vers;
    if (court) {
      const ecart = ((((vers - a) % 360) + 540) % 360) - 180;
      but = a + ecart;
    }
    if (reduit) {
      a = but;
      cible = null;
      vitesse = 0;
      poser(libre);
      fin?.();
      return;
    }
    cible = { vers: but, libre, fin };
    lancer();
  }

  // Le geste. Sur l'anneau, le cadran suit le doigt autour du centre ; sur le cœur (le légume), un glissé
  // de côté le fait tourner comme un plateau, et un glissé vertical laisse défiler la page.
  const centre = () => {
    const b = hote.getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2 };
  };
  const angleEcran = (e, c) => Math.atan2(e.clientX - c.x, -(e.clientY - c.y)) / RAD; // 0 en haut, sens des aiguilles
  let saisi = null;

  function appui(e) {
    if (e.button) return;
    premierGeste();
    const c = centre();
    const surCoeur = e.currentTarget === coeur;
    saisi = { id: e.pointerId, c, surCoeur, x0: e.clientX, y0: e.clientY, x: e.clientX, phi: angleEcran(e, c), t0: e.timeStamp, t: e.timeStamp, bouge: false, cible: e.currentTarget };
    cible = null;
    vitesse = 0;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }
  function glisse(e) {
    if (!saisi || e.pointerId !== saisi.id) return;
    const dx = e.clientX - saisi.x0;
    const dy = e.clientY - saisi.y0;
    if (!saisi.bouge && Math.hypot(dx, dy) < 5) return;
    if (!saisi.bouge) {
      saisi.bouge = true;
      hote.classList.add('cadran--saisi');
    }
    let delta;
    if (saisi.surCoeur) {
      delta = ((e.clientX - saisi.x) / saisi.c.r) * 62; // un rayon de glissé : deux mois
    } else {
      const phi = angleEcran(e, saisi.c);
      delta = ((phi - saisi.phi + 540) % 360) - 180;
      saisi.phi = phi;
    }
    saisi.x = e.clientX;
    const dt = Math.max(1, e.timeStamp - saisi.t);
    saisi.t = e.timeStamp;
    a -= delta; // l'anneau suit le doigt : la date lue recule quand on tourne dans le sens des aiguilles
    vitesse = vitesse * 0.6 + (-delta / dt) * 0.4;
    poser();
  }
  function relache(e) {
    if (!saisi || e.pointerId !== saisi.id) return;
    const s = saisi;
    saisi = null;
    hote.classList.remove('cadran--saisi');
    if (!s.bouge && e.type === 'pointerup') {
      // un simple toucher sur l'anneau : la saison de ce quartier
      vitesse = 0;
      if (!s.surCoeur) surSaison(saisonDeLAngle(angleEcran(e, s.c) + a));
      return;
    }
    if (e.type === 'pointercancel' || e.timeStamp - s.t > 80 || reduit) vitesse = 0;
    vitesse = Math.max(-0.5, Math.min(0.5, vitesse));
    lancer();
  }
  for (const zone of [prise, coeur]) {
    zone.addEventListener('pointerdown', appui);
    zone.addEventListener('pointermove', glisse);
    zone.addEventListener('pointerup', relache);
    zone.addEventListener('pointercancel', relache);
  }

  // La molette, sur l'anneau seulement (au centre et ailleurs, la page défile). Un défilement commencé hors de
  // l'anneau ne se transforme pas en rotation quand le pointeur passe dessus.
  let derniereMolette = 0;
  let moletteLibre = true;
  window.addEventListener('wheel', (e) => { // écoute passive : note seulement si le défilement en cours a commencé ailleurs
    if (e.timeStamp - derniereMolette > 260) moletteLibre = e.target === prise;
    derniereMolette = e.timeStamp;
  }, { passive: true, capture: true });
  prise.addEventListener('wheel', (e) => {
    if (!moletteLibre) return;
    e.preventDefault();
    premierGeste();
    const pas = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode ? 16 : 1);
    cible = null;
    if (reduit) {
      a += Math.sign(pas) * 30;
      poser();
      return;
    }
    vitesse = Math.max(-0.4, Math.min(0.4, vitesse + pas * 0.0011));
    lancer();
  }, { passive: false });

  // Le clavier : une flèche, un mois ; page précédente ou suivante, une saison ; Début, la date du jour.
  hote.addEventListener('keydown', (e) => {
    const pas = { ArrowRight: 30, ArrowUp: 30, ArrowLeft: -30, ArrowDown: -30, PageUp: 90, PageDown: -90 }[e.key];
    if (pas) {
      e.preventDefault();
      premierGeste();
      viser((cible ? cible.vers : a) + pas, { court: false });
    } else if (e.key === 'Home') {
      e.preventDefault();
      viser(aujourdhui);
    }
  });
  hote.addEventListener('focus', premierGeste);

  poser(false);
  return {
    viser,
    /** Place le cadran sans mouvement. */
    placer(vers) {
      a = vers;
      cible = null;
      vitesse = 0;
      poser(false);
    },
    get angle() {
      return a;
    },
  };
}
