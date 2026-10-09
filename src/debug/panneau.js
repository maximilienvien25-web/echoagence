// Panneau de réglage, chargé seulement avec ?debug (§9.3).
// Chaque changement est appliqué en direct (bus 'reglages') ;
// « Copier les réglages » exporte le JSON à coller dans AJUSTEMENTS (src/config/reglages.js).
import GUI from 'lil-gui';
import gsap from 'gsap';
import { reglages, difference } from '../config/reglages.js';
import { etat } from '../etat.js';
import { bus } from '../lib/bus.js';

// [motif du chemin, min, max, pas]
const BORNES = [
  [/^formes\.nombre\./, 100, 4000, 50],
  [/^formes\.taille(Min|Max)$/, 1, 20, 0.5],
  [/^formes\.partContour$/, 0, 1, 0.01],
  [/^formes\.epaisseurContour$/, 0.5, 4, 0.1],
  [/^formes\.coinCarre$/, 0, 4, 0.1],
  [/^formes\.graine$/, 1, 9999, 1],
  [/^formes\.bandeEntete\./, 0, 240, 1],
  [/Ms$/, 0, 2000, 10],
  [/^pile\.partLaterale$/, 0, 1, 0.01],
  [/^pile\.profondeurHaut$/, 0, 0.1, 0.001],
  [/^pile\.profondeurBas$/, 0, 0.5, 0.005],
  [/^pile\.hauteur(Centre)$/, 0, 0.3, 0.005],
  [/^pile\.hauteurMurs$/, 0, 0.6, 0.005],
  [/^pile\./, 0.1, 5, 0.05],
  [/^flottement\.amplitude/, 0, 20, 0.1],
  [/^flottement\.periode/, 0.5, 30, 0.5],
  [/^flottement\.rotationDeg$/, 0, 45, 0.5],
  [/^attraction\.portee$/, 0.02, 1, 0.01],
  [/^attraction\.deplacementMax$/, 0, 400, 1],
  [/^attraction\.plafond$/, 0, 1, 0.01],
  [/^attraction\.raideur$/, 10, 600, 1],
  [/^attraction\.etirement$/, 0, 2, 0.01],
  [/^attraction\.etirementVitesse$/, 50, 4000, 10],
  [/^excursions\.frequence\./, 0, 600, 1],
  [/^excursions\.(portee|plancher|distanceMin|distanceMax|distanceMaxEcran)$/, 0, 1, 0.01],
  [/^excursions\.duree/, 0.1, 5, 0.05],
  [/^excursions\.courbe$/, 0, 200, 1],
  [/^excursions\.rotationDeg$/, 0, 720, 5],
  [/^chute\.seuil$/, 0.3, 1, 0.01],
  [/^chute\.seuilRetour$/, 0.3, 1.2, 0.01],
  [/^chute\.gravite$/, 0.2, 8, 0.05],
  [/^chute\.vitesseXMax$/, 0, 400, 1],
  [/^chute\.vitesse(Y|Zone)/, -600, 600, 1],
  [/^chute\.tirageZone$/, 0, 300, 1],
  [/^chute\.tirageMax$/, 0, 80, 1],
  [/^chute\.margeRetour$/, 0, 300, 1],
  [/^chute\.rotation/, 0, 20, 0.1],
  [/^chute\.frottement$/, 0, 0.3, 0.005],
  [/^chute\.margeSortie$/, 0, 200, 1],
  [/^chute\.retourRebond$/, 0, 1, 0.01],
  [/^parcours\.longueurVh$/, 300, 3000, 10],
  [/^desintegration\.grille\.\w+\.\d$/, 4, 96, 1],
  [/^desintegration\.(delai|envol|arrivee)$/, 0, 1.5, 0.01],
  [/^desintegration\.rotationDeg$/, 0, 720, 5],
  [/^rendu\.dprMax\./, 0.5, 3, 0.25],
];

const LIBELLES = {
  couleurs: 'Couleurs',
  formes: 'Formes — nombre et taille',
  pile: 'Formes — profil de la pile',
  flottement: 'Flottement',
  attraction: 'Attraction',
  excursions: 'Allers-retours vers le curseur',
  chute: 'Chute et retour',
  parcours: 'Parcours des réalisations',
  desintegration: 'Votre site → bouton Réserver',
  rendu: 'Rendu',
  reduit: 'Mouvement réduit',
};

const libelle = (cle) => LIBELLES[cle] ?? cle.replace(/([A-Z])/g, ' $1').toLowerCase();
const estCouleur = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

function construire(dossier, objet, chemin) {
  for (const [cle, valeur] of Object.entries(objet)) {
    const ici = chemin ? `${chemin}.${cle}` : cle;
    if (valeur !== null && typeof valeur === 'object') {
      const sous = dossier.addFolder(libelle(cle));
      construire(sous, valeur, ici);
      sous.close();
      continue;
    }
    let controle;
    if (estCouleur(valeur)) {
      controle = dossier.addColor(objet, cle);
    } else if (typeof valeur === 'number') {
      const bornes = BORNES.find(([motif]) => motif.test(ici));
      controle = bornes ? dossier.add(objet, cle, bornes[1], bornes[2], bornes[3]) : dossier.add(objet, cle);
    } else {
      controle = dossier.add(objet, cle);
    }
    controle.name(libelle(cle)).onChange((v) => bus.emit('reglages', { chemin: ici, valeur: v }));
  }
}

export function initPanneau() {
  const gui = new GUI({ title: 'echo — réglages', width: 320 });
  gui.domElement.classList.add('panneau-debug');

  // Lecture seule : où en est la séquence.
  const lecture = { fps: 0, appels: 0, palier: '', defilement: 0, parcours: 0, F: 0, chute: '' };
  const dossierEtat = gui.addFolder('État (lecture)');
  const nomsLecture = {
    fps: 'fps',
    appels: 'appels de dessin',
    palier: 'palier',
    defilement: 'défilement (px)',
    parcours: 'parcours',
    F: 'horloge F (bouton)',
    chute: 'formes',
  };
  for (const cle of Object.keys(lecture)) dossierEtat.add(lecture, cle).name(nomsLecture[cle]).listen().disable();

  let images = 0;
  let depuis = performance.now();
  gsap.ticker.add(() => {
    images += 1;
    const maintenant = performance.now();
    if (maintenant - depuis >= 500) {
      lecture.fps = Math.round((images * 1000) / (maintenant - depuis));
      images = 0;
      depuis = maintenant;
    }
    lecture.appels = window.__echo?.toile?.renderer.info.render.calls ?? 0;
    lecture.palier = etat.palier;
    lecture.defilement = Math.round(window.scrollY);
    lecture.parcours = +etat.parcours.progression.toFixed(3);
    lecture.F = +etat.parcours.F.toFixed(3);
    lecture.chute = etat.chute.tombe ? 'tombée' : 'pile';
  });

  // Repères : bande d'en-tête et seuils de chute / retour.
  const reperes = document.createElement('div');
  reperes.className = 'reperes';
  reperes.hidden = true;
  reperes.innerHTML =
    '<i data-r="bande"><span>bande d’en-tête</span></i><i data-r="seuil"><span>seuil de chute</span></i><i data-r="retour"><span>seuil de retour</span></i>';
  document.body.append(reperes);
  const placerReperes = () => {
    const h = window.innerHeight;
    const bande = reglages.formes.bandeEntete[etat.palier];
    reperes.querySelector('[data-r="bande"]').style.top = `${bande}px`;
    reperes.querySelector('[data-r="seuil"]').style.top = `${reglages.chute.seuil * h}px`;
    reperes.querySelector('[data-r="retour"]').style.top = `${reglages.chute.seuilRetour * h}px`;
  };
  placerReperes();
  bus.on('reglages', placerReperes);
  window.addEventListener('resize', placerReperes);
  const options = { reperes: false };
  gui.add(options, 'reperes').name('afficher les repères').onChange((v) => (reperes.hidden = !v));

  construire(gui, reglages, '');

  const actions = {
    copier: async () => {
      const json = JSON.stringify(difference(), null, 2);
      try {
        await navigator.clipboard.writeText(json);
        boutonCopier.name('Copié ✓ — à coller dans AJUSTEMENTS');
      } catch {
        console.log(json);
        boutonCopier.name('Copie refusée : JSON dans la console');
      }
      setTimeout(() => boutonCopier.name('Copier les réglages'), 2500);
    },
    annuler: () => gui.reset(),
  };
  const boutonCopier = gui.add(actions, 'copier').name('Copier les réglages');
  gui.add(actions, 'annuler').name('Annuler les modifications');

  return gui;
}
