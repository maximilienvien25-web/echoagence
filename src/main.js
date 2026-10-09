import './styles/main.css';
import { etat } from './etat.js';
import { mouvementReduit, palier } from './lib/ecran.js';
import { initDefilement } from './scroll/defilement.js';
import { initSequence } from './scroll/sequence.js';
import { initReserver } from './ui/reserver.js';

etat.reduit = mouvementReduit();
etat.palier = palier();
window.addEventListener('resize', () => (etat.palier = palier()));

const defilement = initDefilement({ reduit: etat.reduit });
initSequence();
initReserver({ defilement });

const parametres = new URLSearchParams(window.location.search);

// Panneau de réglage : lil-gui n'est chargé qu'avec ?debug.
if (parametres.has('debug')) {
  import('./debug/panneau.js').then(({ initPanneau }) => initPanneau());
}

// Accès pour le panneau et le script de captures (scripts/captures.mjs).
if (parametres.has('debug') || parametres.has('capture')) {
  window.__echo = { etat, defilement };
}

// Étape 2 : la toile WebGL (three.js) sera chargée ici, juste après le premier affichage.
