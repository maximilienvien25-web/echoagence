// La toile WebGL fixe, pour toute la page : un seul WebGLRenderer, une seule boucle (gsap.ticker).
// Chargée après le premier affichage (avec three.js) : le H1 HTML reste l'élément LCP.
import gsap from 'gsap';
import { Camera, ColorManagement, LinearSRGBColorSpace, WebGLRenderer } from 'three';
import { parPalier, reglages } from '../config/reglages.js';
import { etat } from '../etat.js';
import { bus } from '../lib/bus.js';
import { palier, pointeurFin } from '../lib/ecran.js';
import { creerFormes } from './formes.js';
import { creerDesintegration } from './desintegration.js';

export function initToile(canvas, { capture = false, parcours }) {
  ColorManagement.enabled = false; // couleurs sRGB passées telles quelles aux shaders
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    premultipliedAlpha: true,
    antialias: false, // l'anticrénelage est fait dans les shaders (SDF)
    powerPreference: 'high-performance',
    preserveDrawingBuffer: capture,
  });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  renderer.info.autoReset = false; // compteurs par image (toutes passes comprises)
  const camera = new Camera(); // les formes calculent leur position à l'écran elles-mêmes

  // Ligne des toits de la rue qui monte : chaque forme qu'elle touche tombe.
  const formes = creerFormes({ reglages, etat, bus, zoneNoire: parcours.zone });
  const desintegration = creerDesintegration({ reglages, etat, parcours });

  // Hauteur de la toile = 100lvh : la barre d'adresse mobile ne la redimensionne pas.
  const sonde = document.createElement('div');
  sonde.style.cssText =
    'position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none';
  document.body.append(sonde);

  let largeur = 0;
  function dimensionner(force = false) {
    const W = window.innerWidth;
    if (!force && !pointeurFin() && W === largeur) return; // au doigt : seule la largeur compte
    largeur = W;
    const H = window.innerHeight;
    const Hc = Math.max(H, sonde.offsetHeight);
    etat.palier = palier(W);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, parPalier(reglages.rendu.dprMax, etat.palier)));
    renderer.setSize(W, Hc, false);
    formes.redimensionner(W, H, Hc);
    desintegration.redimensionner(W, Hc);
  }
  dimensionner(true);

  let minuteur = 0;
  window.addEventListener('resize', () => {
    clearTimeout(minuteur);
    minuteur = setTimeout(() => dimensionner(), reglages.formes.regenerationMs);
  });

  bus.on('reglages', ({ chemin }) => {
    if (/^(formes|pile|couleurs\.palette|rendu)/.test(chemin)) dimensionner(true);
  });

  let temps = 0;
  let aEffacer = true;
  function image(dt) {
    renderer.info.reset();
    temps += dt;
    formes.mettreAJour(dt, temps);
    desintegration.mettreAJour(temps);

    const avecFormes = formes.actif();
    const avecCarres = desintegration.actif();
    if (!avecFormes && !avecCarres) {
      // La toile ne montre plus rien : on l'efface une fois, puis plus aucun rendu.
      if (aEffacer) renderer.clear();
      aEffacer = false;
      return;
    }
    aEffacer = true;
    renderer.clear();
    if (avecFormes) renderer.render(formes.scene, camera);
    if (avecCarres) desintegration.dessiner(renderer);
  }

  // Une seule boucle pour tout le site (Lenis, ScrollTrigger, toile) ; mise en pause onglet masqué.
  const tic = (_, deltaMs) => image(Math.min(deltaMs / 1000, 1 / 20));
  if (!capture) gsap.ticker.add(tic);

  canvas.classList.add('toile--prete');
  return {
    renderer,
    formes,
    desintegration,
    avancer: image, // pilotage image par image (scripts/captures.mjs)
  };
}
