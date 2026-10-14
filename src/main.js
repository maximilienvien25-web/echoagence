import './styles/main.css';
import { reglages } from './config/reglages.js';
import { etat } from './etat.js';
import { mouvementReduit, palier } from './lib/ecran.js';
import { initDefilement } from './scroll/defilement.js';
import { initSequence } from './scroll/sequence.js';
import { initGalerieMobile } from './ui/galerie-mobile.js';
import { initReserver } from './ui/reserver.js';

const parametres = new URLSearchParams(window.location.search);
const capture = parametres.has('capture');

etat.reduit = mouvementReduit() || parametres.has('reduit');
etat.immobile = capture && parametres.has('immobile'); // pile sans flottement (images de repli)
etat.palier = palier();
window.addEventListener('resize', () => (etat.palier = palier()));

// ?apres=mur|miniature|orbite|desagregation : ce que devient un site après son passage (comparaisons).
if (parametres.get('apres')) reglages.galerie.apresPassage = parametres.get('apres');

const defilement = initDefilement({ reduit: etat.reduit || capture });
// Téléphone : vitrine verticale à la place du couloir 3D (avant la séquence : elle change la hauteur de la page,
// et avant Réserver : son bouton de fin ouvre le même dialogue).
if (!etat.reduit) initGalerieMobile();
initSequence();
initReserver({ defilement });

const echo = { etat, defilement };

// Panneau de réglage : lil-gui n'est chargé qu'avec ?debug.
if (parametres.has('debug')) {
  import('./debug/panneau.js').then(({ initPanneau }) => initPanneau());
}

// Accès pour le panneau et le script de captures (scripts/captures.mjs).
if (parametres.has('debug') || capture || parametres.has('mesure')) {
  window.__echo = echo;
  // ?disposition=murs|centre : force la disposition de la galerie sur tous les écrans (comparaisons).
  const disposition = parametres.get('disposition');
  if (disposition) {
    for (const palier of Object.keys(reglages.galerie.disposition)) reglages.galerie.disposition[palier] = disposition;
  }
}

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
function lancerRepli() {
  import('./ui/repli.js').then(({ initRepli }) => {
    initRepli();
    echo.pret = true;
  });
}

function lancerToile() {
  if (etat.reduit || !webglDisponible()) {
    lancerRepli();
    return;
  }
  import('./scene/toile.js')
    .then(({ initToile }) => {
      echo.toile = initToile(document.querySelector('.toile'), { capture });
      return import('./ui/galerie-ui.js');
    })
    .then(({ initGalerieUI }) => {
      initGalerieUI({ galerie: echo.toile.galerie, defilement });
      echo.pret = true;
    })
    .catch(lancerRepli);
}
requestAnimationFrame(() => requestAnimationFrame(lancerToile));
