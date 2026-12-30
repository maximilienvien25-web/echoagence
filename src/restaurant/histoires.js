// Les petites histoires des maquettes : elles jouent quand la maquette est à l'écran, l'image finale reste le temps
// d'être lue, puis tout se rembobine vite et l'histoire recommence. Hors de l'écran, tout s'arrête et revient au début.
// Les animations elles-mêmes sont dans maquettes.css, arrêtées sur leur première image.
import { doitJouer } from './etat.js';

const TENUE = 5000; // l'image finale, en millisecondes
const RETOUR = 4; // rembobiner va quatre fois plus vite

const attendre = (ms) => new Promise((fin) => setTimeout(fin, ms));
const animations = (maquette) => maquette.getAnimations({ subtree: true }).filter((a) => a.animationName);

function jouer(liste, vitesse) {
  for (const a of liste) {
    a.playbackRate = vitesse;
    a.play();
  }
  return Promise.all(liste.map((a) => a.finished));
}

export function raconter(maquette, reduit) {
  let passage = 0; // change à chaque arrivée et à chaque départ : une boucle dépassée s'arrête d'elle-même
  let enCours = false;

  async function boucle() {
    const moi = ++passage;
    enCours = true;
    maquette.classList.add('joue'); // sans getAnimations (vieux navigateur), l'histoire joue au moins une fois
    if (!maquette.getAnimations) return;
    try {
      // plus d'animation : « animations réduites », ou un avant / après que la main a pris en charge
      while (moi === passage && animations(maquette).length) {
        await jouer(animations(maquette), 1);
        await attendre(TENUE);
        if (moi === passage) await jouer(animations(maquette), -RETOUR);
      }
    } catch {
      // une animation retirée en cours de route : il n'y a plus rien à raconter
    }
  }

  function arreter() {
    passage++;
    enCours = false;
    if (!maquette.getAnimations) return;
    for (const a of animations(maquette)) {
      a.playbackRate = 1;
      a.pause();
      a.currentTime = 0;
    }
  }

  new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) arreter();
      else if (!enCours && doitJouer({ reduit: reduit.matches, visible: e.intersectionRatio >= 0.45 })) boucle();
    },
    { threshold: [0, 0.45] },
  ).observe(maquette);
}
