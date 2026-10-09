import './styles/main.css';
import { etat } from './etat.js';
import { mouvementReduit, palier } from './lib/ecran.js';
import { initDefilement } from './scroll/defilement.js';
import { initSequence } from './scroll/sequence.js';
import { initReserver } from './ui/reserver.js';

const parametres = new URLSearchParams(window.location.search);
const capture = parametres.has('capture');

etat.reduit = mouvementReduit() || parametres.has('reduit');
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

// Accès pour le panneau et le script de captures (scripts/captures.mjs).
if (parametres.has('debug') || capture) window.__echo = echo;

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

// La toile WebGL (three.js) est chargée juste après le premier affichage.
// Mouvement réduit ou WebGL absent : rendu de repli (image fixe de la pile, galerie en liste).
function lancerToile() {
  if (etat.reduit || !webglDisponible()) {
    document.documentElement.classList.add('repli');
    echo.pret = true;
    return;
  }
  import('./scene/toile.js')
    .then(({ initToile }) => {
      echo.toile = initToile(document.querySelector('.toile'), { capture });
      echo.pret = true;
    })
    .catch(() => {
      document.documentElement.classList.add('repli');
      echo.pret = true;
    });
}
requestAnimationFrame(() => requestAnimationFrame(lancerToile));
