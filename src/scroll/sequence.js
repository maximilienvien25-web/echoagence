// Chute des formes (une fois, §5) et retour en haut (hystérésis), accrochés au parcours (#realisations).
// Le reste du défilement (parcours, horloge F) est dans parcours/parcours.js.
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reglages } from '../config/reglages.js';
import { etat } from '../etat.js';
import { bus } from '../lib/bus.js';

const pct = (v) => `${(v * 100).toFixed(2)}%`;

export function initSequence() {
  const parcours = document.getElementById('realisations');

  // --- Chute (80 %) et retour (95 %) : deux seuils, donc pas d'allers-retours.
  function basculer(tombe, immediat = false) {
    if (etat.chute.tombe === tombe) return;
    etat.chute.tombe = tombe;
    bus.emit(tombe ? 'chute' : 'retour', { immediat });
  }

  const chute = ScrollTrigger.create({
    trigger: parcours,
    start: () => `top ${pct(reglages.chute.seuil)}`,
    end: 'max',
    onEnter: () => basculer(true),
  });

  ScrollTrigger.create({
    trigger: parcours,
    start: () => `top ${pct(reglages.chute.seuilRetour)}`,
    end: 'max',
    onLeaveBack: () => basculer(false),
  });

  ScrollTrigger.refresh();

  // Page rechargée plus bas que le seuil : les formes sont déjà tombées.
  if (chute.scroll() >= chute.start) basculer(true, true);

  bus.on('reglages', ({ chemin }) => {
    if (/^(chute|parcours)/.test(chemin)) ScrollTrigger.refresh();
  });
}
