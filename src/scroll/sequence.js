// Les déclencheurs de la séquence, tous accrochés à la section sombre (#realisations) :
// chute (une fois, §5), retour en haut (hystérésis), assombrissement (§6), horloge de la galerie (§7.2).
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reglages } from '../config/reglages.js';
import { ecransGalerie } from '../data/sites.js';
import { etat } from '../etat.js';
import { bus } from '../lib/bus.js';
import { melangeOklch, rgbVersHex } from '../lib/couleur.js';

const borner = (v) => Math.min(1, Math.max(0, v));
const pct = (v) => `${(v * 100).toFixed(2)}%`;

/** Nombre de cases de la galerie : (N − 1)·0,5 + 1 (N = les sites + l'écran final). */
export const nombreCases = () => (ecransGalerie.length - 1) * reglages.galerie.decalage + 1;

export function initSequence() {
  const racine = document.documentElement;
  const galerie = document.getElementById('realisations');
  let sombre = null;

  function appliquerLongueurGalerie() {
    galerie.style.setProperty('--galerie-longueur', `${nombreCases() * reglages.galerie.caseVh}vh`);
  }

  // --- Chute (80 %) et retour (95 %) : deux seuils, donc pas d'allers-retours.
  function basculer(tombe, immediat = false) {
    if (etat.chute.tombe === tombe) return;
    etat.chute.tombe = tombe;
    bus.emit(tombe ? 'chute' : 'retour', { immediat });
  }

  const chute = ScrollTrigger.create({
    trigger: galerie,
    start: () => `top ${pct(reglages.chute.seuil)}`,
    end: 'max',
    onEnter: () => basculer(true),
  });

  ScrollTrigger.create({
    trigger: galerie,
    start: () => `top ${pct(reglages.chute.seuilRetour)}`,
    end: 'max',
    onLeaveBack: () => basculer(false),
  });

  // --- Assombrissement : lié au défilement, à partir du seuil de chute.
  function assombrir(p) {
    const { couleurs, assombrissement: a } = reglages;
    const rgb = melangeOklch(couleurs.fondClair, couleurs.fondSombre, p);
    racine.style.setProperty('--fond', rgbVersHex(rgb));
    etat.fond.progression = p;
    etat.fond.rgb = rgb;
    etat.fond.lumieres = borner((p * a.longueurVh - (a.longueurVh - a.lumieresVh)) / a.lumieresVh);

    const estSombre = p >= a.seuilEntete;
    if (estSombre !== sombre) {
      sombre = estSombre;
      racine.dataset.fond = estSombre ? 'sombre' : 'clair';
    }
  }

  ScrollTrigger.create({
    trigger: galerie,
    start: () => `top ${pct(reglages.chute.seuil)}`,
    end: () => `+=${(window.innerHeight * reglages.assombrissement.longueurVh) / 100}`,
    onUpdate: (st) => assombrir(st.progress),
    onRefresh: (st) => assombrir(st.progress),
  });

  // --- Horloge de la galerie : S ∈ [0, 1] sur la section épinglée (sticky).
  ScrollTrigger.create({
    trigger: galerie,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (st) => (etat.galerie.S = st.progress),
    onRefresh: (st) => (etat.galerie.S = st.progress),
  });

  // --- Fin de la galerie : les lumières s'éteignent pendant que la fin de page monte.
  ScrollTrigger.create({
    trigger: '.fin',
    start: 'top bottom',
    end: 'top 45%',
    onUpdate: (st) => (etat.galerie.sortie = st.progress),
    onRefresh: (st) => (etat.galerie.sortie = st.progress),
  });

  // --- L'écran final forme le bouton « Réserver » : du début de sa désagrégation jusqu'à ce que
  // la fin de page soit bien en place.
  const fin = document.querySelector('.fin');
  const debutFormation = () => {
    const { decalage, sortieDebut } = reglages.galerie;
    const S = ((ecransGalerie.length - 1) * decalage + sortieDebut) / nombreCases();
    return galerie.offsetTop + S * (galerie.offsetHeight - window.innerHeight);
  };
  ScrollTrigger.create({
    start: debutFormation,
    end: () => Math.max(debutFormation() + 1, fin.offsetTop - window.innerHeight * 0.15),
    onUpdate: (st) => (etat.galerie.F = st.progress),
    onRefresh: (st) => {
      etat.galerie.F = st.progress;
      // positions de défilement (px) du début et de la fin de la formation, pour les traits (ui/lignes.js)
      etat.galerie.plageF = [st.start, st.end];
    },
  });

  appliquerLongueurGalerie();
  ScrollTrigger.refresh();

  // Page rechargée plus bas que le seuil : les formes sont déjà tombées.
  if (chute.scroll() >= chute.start) basculer(true, true);

  bus.on('reglages', ({ chemin }) => {
    if (/^(chute|assombrissement|galerie|couleurs)/.test(chemin)) {
      appliquerLongueurGalerie();
      ScrollTrigger.refresh();
    }
  });
}
