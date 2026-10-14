// Défilement : Lenis (pointeur fin seulement) synchronisé avec ScrollTrigger,
// une seule boucle requestAnimationFrame : gsap.ticker (§9.1).
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { pointeurFin } from '../lib/ecran.js';

gsap.registerPlugin(ScrollTrigger);

export function initDefilement({ reduit }) {
  let lenis = null;

  // Défilement natif au doigt et en mouvement réduit.
  if (pointeurFin() && !reduit) {
    lenis = new Lenis({ autoRaf: false, anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((temps) => lenis.raf(temps * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  return {
    lenis,
    bloquer() {
      lenis?.stop();
      // Au doigt, pas d'overflow: hidden : Safari sur iPhone fait alors sauter la page ailleurs (la position est
      // perdue à la fermeture). Le dialogue modal suffit (overscroll-behavior: contain).
      if (pointeurFin()) document.documentElement.classList.add('defilement-bloque');
    },
    liberer() {
      lenis?.start();
      document.documentElement.classList.remove('defilement-bloque');
    },
  };
}
