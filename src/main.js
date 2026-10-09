import './styles/main.css';
import { etat } from './etat.js';
import { mouvementReduit, palier } from './lib/ecran.js';
import { initDefilement } from './scroll/defilement.js';
import { initSequence } from './scroll/sequence.js';
import { initReserver } from './ui/reserver.js';

const parametres = new URLSearchParams(window.location.search);
const capture = parametres.has('capture');

etat.reduit = mouvementReduit() || parametres.has('reduit');
etat.immobile = capture && parametres.has('immobile'); // pile sans flottement (images de repli)
etat.palier = palier();
window.addEventListener('resize', () => (etat.palier = palier()));

const defilement = initDefilement({ reduit: etat.reduit || capture });
initSequence();
initReserver({ defilement });

const echo = { etat, defilement };

// Panneau de réglage : lil-gui n'est chargé qu'avec ?debug.
if (parametres.has('debug')) {
  import('./debug/panneau.js').then(({ initPanneau }) => initPanneau());
}

// Accès pour le panneau et les scripts de captures et de mesures.
if (parametres.has('debug') || capture || parametres.has('mesure')) window.__echo = echo;

function webglDisponible() {
  if (parametres.has('sansgl')) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

// Après le premier affichage (le H1 HTML reste l'élément LCP) : le parcours (HTML/CSS 3D), puis
// la toile WebGL (formes de l'accueil, carrés du bouton Réserver).
// Mouvement réduit : pas de parcours, les réalisations en liste et la pile en image fixe.
// WebGL absent : le parcours, avec la pile en image fixe et un simple fondu pour le bouton.
function repli(options) {
  return import('./ui/repli.js').then(({ initRepli }) => initRepli(options));
}

async function demarrer() {
  if (etat.reduit) {
    await repli({ liste: true });
    echo.pret = true;
    return;
  }
  const { initParcours } = await import('./parcours/parcours.js');
  echo.parcours = initParcours({ defilement });
  if (!webglDisponible()) {
    await repli({ liste: false });
    echo.pret = true;
    return;
  }
  try {
    const { initToile } = await import('./scene/toile.js');
    echo.toile = initToile(document.querySelector('.toile'), { capture, parcours: echo.parcours });
  } catch (e) {
    console.error(e);
    await repli({ liste: false });
  }
  echo.pret = true;
}
requestAnimationFrame(() => requestAnimationFrame(demarrer));
