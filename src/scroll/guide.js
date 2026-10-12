// Défilement guidé dans la galerie : chaque geste (molette, pavé tactile) fait passer à l'étape suivante ou
// précédente, avec une animation de durée réglée, au lieu de défiler de la distance du geste.
// Étapes : chaque site au milieu, puis « Votre site ici » qui forme le bouton, puis le bas de page.
// L'inertie du pavé (les petits défilements qui suivent un geste) est ignorée : un geste = une étape. Un nouveau geste
// pendant une animation n'est pas perdu : il enchaîne aussitôt sur l'étape d'après.
// Au-dessus de la galerie (accueil), le défilement reste libre. Au doigt (sans Lenis), il reste natif.
import { reglages } from '../config/reglages.js';
import { etat } from '../etat.js';

const doux = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const tresDoux = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

export function initGuide({ lenis, galerie, nombre }) {
  if (!lenis) return;
  const section = document.getElementById('realisations');
  let enCours = false;
  let cibleEnCours = null;
  let dernierEvenement = 0;
  let pic = 0; // élan le plus fort du geste en cours
  let creux = 0; // élan le plus faible depuis ce pic

  /** Étapes (positions de défilement, px), recalculées à chaque geste : la page peut avoir changé de taille. */
  function etapes() {
    const sites = Array.from({ length: nombre }, (_, i) => ({ y: galerie.defilementPour(i), type: 'site' }));
    const finFormation = etat.galerie.plageF?.[1];
    const bas = document.documentElement.scrollHeight - window.innerHeight;
    const liste = [...sites];
    if (finFormation && finFormation > sites[sites.length - 1].y + 4) liste.push({ y: finFormation, type: 'formation' });
    if (bas > liste[liste.length - 1].y + 4) liste.push({ y: bas, type: 'bas' });
    return liste;
  }

  lenis.options.virtualScroll = ({ deltaY, event }) => {
    const g = reglages.guide;
    if (!g.actif || event.type !== 'wheel' || event.ctrlKey) return true;
    if (etat.galerie.zoom.index >= 0 || document.querySelector('dialog[open]')) return true;
    const y = lenis.animatedScroll;
    const liste = etapes();
    const premiere = liste[0].y;
    const descend = deltaY > 0;
    // hors de la galerie (au-dessus du premier site en remontant, ou avant la galerie en descendant) : libre
    const zoneDebut = section.offsetTop - window.innerHeight * 0.5;
    if (descend ? y < zoneDebut : y <= premiere + 4) return true;

    // Un geste = une étape : l'inertie (même sens, élan qui retombe) est ignorée.
    const maintenant = performance.now();
    const ecart = Math.abs(deltaY);
    // Nouveau geste : après une pause, ou quand l'élan, retombé, repart nettement (un geste commence par monter,
    // puis l'inertie retombe ; on ne compte pas la montée du même geste).
    const nouveauGeste = maintenant - dernierEvenement > g.pause * 1000 || (creux < pic * 0.5 && ecart > creux * 2 + 6);
    dernierEvenement = maintenant;
    if (nouveauGeste || ecart >= pic) {
      pic = ecart;
      creux = ecart;
    } else creux = Math.min(creux, ecart);
    if (event.cancelable) event.preventDefault();
    if (!nouveauGeste || ecart < 2) return false;

    // depuis l'étape visée si une animation est en cours (le geste enchaîne), sinon depuis la position actuelle
    const depuis = enCours && cibleEnCours ? cibleEnCours.y : y;
    const cible = descend ? liste.find((e) => e.y > depuis + 4) : [...liste].reverse().find((e) => e.y < depuis - 4);
    if (!cible) return false;
    // Durée : le trajet « Votre site ici » ↔ bouton formé est long (la formation prend son temps), le reste est vif.
    const ici = (type) => liste.some((e) => e.type === type && Math.abs(e.y - depuis) < 4);
    const formation = descend ? cible.type === 'formation' : ici('formation');
    const bas = descend ? cible.type === 'bas' : ici('bas');
    enCours = true;
    cibleEnCours = cible;
    lenis.scrollTo(cible.y, {
      duration: formation ? g.dureeFormation : bas ? g.dureeBas : g.duree,
      easing: formation ? tresDoux : doux,
      lock: true,
      force: true,
      onComplete: () => {
        enCours = false;
        cibleEnCours = null;
      },
    });
    return false;
  };
}
