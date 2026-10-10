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
  [/^assombrissement\.longueurVh$/, 10, 200, 1],
  [/^assombrissement\.seuilEntete$/, 0, 1, 0.01],
  [/^assombrissement\.lumieresVh$/, 0, 100, 1],
  [/^galerie\.caseVh$/, 30, 300, 1],
  [/^galerie\.decalage$/, 0.1, 1, 0.05],
  [/^galerie\.fov\./, 20, 110, 0.5],
  [/^galerie\.(rotationDeg\.|virageRotationDeg)/, 0, 90, 0.5],
  [/^galerie\.ecartMur\./, 0.1, 3, 0.01],
  [/^galerie\.profondeurMilieu\./, 0.5, 10, 0.05],
  [/^galerie\.profondeurFond\./, 1, 40, 0.1],
  [/^galerie\.virageFin$/, 0, 0.6, 0.01],
  [/^galerie\.virageEcart$/, 1, 5, 0.05],
  [/^galerie\.eclaircissementFin$/, 0, 0.5, 0.01],
  [/^galerie\.sortieDebut$/, 0.5, 1, 0.01],
  [/^galerie\.(coins|cadre)$/, 0, 0.1, 0.001],
  [/^lumieres\.gain$/, 0, 4, 0.01],
  [/^lumieres\.nettete$/, 1, 30, 0.5],
  [/^lumieres\.cone(Interieur)?Deg$/, 0, 60, 0.5],
  [/^lumieres\.faisceauDemiAngleDeg$/, 1, 30, 0.5],
  [/^lumieres\.(haloEcran|bloom|bloomSeuil)$/, 0, 3, 0.01],
  [/^galerie\.largeurCentre$/, 0.3, 1.2, 0.01],
  [/^lumieres\./, 0, 1, 0.01],
  [/^desagregation\.grille\.\w+\.0$/, 4, 128, 1],
  [/^desagregation\.grille\.\w+\.1$/, 4, 96, 1],
  [/^desagregation\.(sortieMin|sortieMax|versCamera|montee)$/, 0, 3, 0.01],
  [/^desagregation\.rotationDeg$/, 0, 360, 1],
  [/^desagregation\.dureeReste$/, 0.3, 3, 0.05],
  [/^desagregation\.zone\./, 0.2, 4, 0.01],
  [/^decor\.vitesseLettres$/, 0, 6, 0.05],
  [/^traits\.epaisseur/, 0.5, 20, 0.5],
  [/^traits\.particules$/, 0, 400, 1],
  [/^traits\.amorce$/, 0, 2, 0.01],
  [/^traits\.suivi$/, 1, 30, 0.5],
  [/^traits\.vitre/, 2, 80, 1],
  [/^traits\./, 0, 1, 0.01],
  [/^pluie\.(delai|duree|dureeMaxSol|stabilisation)$/, 0, 8, 0.05],
  [/^pluie\.gravite$/, 0.2, 8, 0.05],
  [/^pluie\.(vitesseMax|vitesseRepos)$/, 0, 3000, 10],
  [/^pluie\./, 0, 1, 0.01],
  [/^desagregation\.pente\./, -2, 2, 0.01],
  [/^galerie\.profondeurSortie\./, 0.12, 3, 0.01],
  [/^galerie\.sortieLaterale\./, 0, 10, 0.05],
  [/^galerie\.(murProfondeur|murEcart|murRecul|murEchelle|entreeProfondeur)$/, 0, 8, 0.05],
  [/^galerie\.entreeDuree$/, 0, 0.4, 0.01],
  [/^galerie\.orbite(Rayon|Vitesse|Echelle)$/, 0, 3, 0.01],
  [/^desagregation\./, 0, 1, 0.01],
  [/^galerie\.sol$/, -2, -0.5, 0.01],
  [/^decor\.(poussiere|formes)\./, 0, 3000, 10],
  [/^decor\.logoRecul$/, 0, 10, 0.1],
  [/^decor\./, 0, 1.5, 0.01],
  [/^interaction\.inclinaisonDeg$/, 0, 30, 0.5],
  [/^interaction\.zoomDuree$/, 0.1, 3, 0.05],
  [/^lumieres\.teinteSite$/, 0, 1, 0.01],
  [/^rendu\.dprMax\./, 0.5, 3, 0.25],
];

const LIBELLES = {
  couleurs: 'Couleurs',
  formes: 'Formes — nombre et taille',
  pile: 'Formes — profil de la pile',
  flottement: 'Flottement',
  attraction: 'Attraction',
  excursions: 'Allers-retours vers le curseur',
  pluie: "Pluie d'arrivée",
  chute: 'Chute et retour',
  assombrissement: 'Assombrissement',
  galerie: 'Galerie — écrans',
  lumieres: 'Lumières',
  desagregation: 'Désagrégation',
  decor: 'Décor du couloir',
  interaction: 'Interaction avec les écrans',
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
    } else if (/disposition/.test(ici)) {
      controle = dossier.add(objet, cle, ['murs', 'centre']);
    } else if (ici === 'lumieres.cible') {
      controle = dossier.add(objet, cle, ['actuel', 'murs']);
    } else if (ici === 'galerie.apresPassage') {
      controle = dossier.add(objet, cle, ['desagregation', 'mur', 'miniature', 'orbite']);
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
  const lecture = { fps: 0, appels: 0, palier: '', defilement: 0, assombrissement: 0, lumieres: 0, galerieS: 0, chute: '' };
  const dossierEtat = gui.addFolder('État (lecture)');
  const nomsLecture = {
    fps: 'fps',
    appels: 'appels de dessin',
    palier: 'palier',
    defilement: 'défilement (px)',
    assombrissement: 'assombrissement',
    lumieres: 'lumières',
    galerieS: 'galerie S',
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
    lecture.assombrissement = +etat.fond.progression.toFixed(3);
    lecture.lumieres = +etat.fond.lumieres.toFixed(3);
    lecture.galerieS = +etat.galerie.S.toFixed(3);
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
