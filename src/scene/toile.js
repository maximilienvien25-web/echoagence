// La toile WebGL fixe, pour toute la page : un seul WebGLRenderer, une seule boucle (gsap.ticker).
// Chargée après le premier affichage (avec three.js) : le H1 HTML reste l'élément LCP.
import gsap from 'gsap';
import { Camera, ColorManagement, LinearSRGBColorSpace, WebGLRenderer } from 'three';
import { parPalier, reglages } from '../config/reglages.js';
import { etat } from '../etat.js';
import { bus } from '../lib/bus.js';
import { palier, pointeurFin } from '../lib/ecran.js';
import { creerFormes } from './formes.js';
import { creerGalerie } from './galerie/galerie.js';

export function initToile(canvas, { capture = false } = {}) {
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

  // Haut de la section sombre dans la fenêtre : chaque forme qu'elle touche tombe.
  const sectionSombre = document.getElementById('realisations');
  const zoneNoire = () => sectionSombre.getBoundingClientRect().top;
  const formes = creerFormes({ reglages, etat, bus, zoneNoire });
  const galerie = creerGalerie({ reglages, etat, bus });

  // Hauteur de la toile = 100lvh : la barre d'adresse mobile ne la redimensionne pas.
  const sonde = document.createElement('div');
  sonde.style.cssText =
    'position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none';
  document.body.append(sonde);

  // Résolution adaptée à l'appareil : si la galerie tourne sous ~40 images/s pendant une seconde,
  // la toile passe en résolution plus basse (une fois par palier, sans jamais descendre sous rendu.dprMin).
  let plafondMesure = Infinity;
  const mesure = { n: 0, total: 0 };
  function surveiller(deltaMs) {
    if (deltaMs > 100) return; // onglet masqué, chargement : ne compte pas
    mesure.n += 1;
    mesure.total += deltaMs;
    if (mesure.n < 60) return;
    const moyenne = mesure.total / mesure.n;
    mesure.n = mesure.total = 0;
    const actuel = renderer.getPixelRatio();
    const plancher = parPalier(reglages.rendu.dprMin, etat.palier);
    if (moyenne > 25 && actuel > plancher + 0.01) {
      plafondMesure = Math.max(plancher, actuel - 0.5);
      dimensionner(true);
    }
  }

  let largeur = 0;
  function dimensionner(force = false) {
    const W = window.innerWidth;
    if (!force && !pointeurFin() && W === largeur) return; // au doigt : seule la largeur compte
    largeur = W;
    const H = window.innerHeight;
    const Hc = Math.max(H, sonde.offsetHeight);
    etat.palier = palier(W);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, parPalier(reglages.rendu.dprMax, etat.palier), plafondMesure));
    renderer.setSize(W, Hc, false);
    formes.redimensionner(W, H, Hc);
    galerie.redimensionner(W, Hc, renderer);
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
  function image(dt, dtMs = 0) {
    renderer.info.reset();
    temps += dt;
    formes.mettreAJour(dt, temps);
    // Téléphone : pas de couloir 3D (ui/galerie-mobile.js le remplace) ; la toile ne dessine que les formes.
    const couloir = etat.palier !== 'mobile' || !document.documentElement.classList.contains('gm-actif');
    if (couloir) galerie.mettreAJour(dt, temps);

    const avecFormes = formes.actif();
    const avecGalerie = couloir && galerie.actif();
    if (!avecFormes && !avecGalerie) {
      // La toile ne montre plus rien : on l'efface une fois, puis plus aucun rendu.
      if (aEffacer) renderer.clear();
      aEffacer = false;
      return;
    }
    aEffacer = true;
    if (avecGalerie && dtMs) surveiller(dtMs);
    renderer.clear();
    if (avecGalerie) galerie.dessiner(renderer);
    if (avecFormes) renderer.render(formes.scene, camera);
  }

  // Une seule boucle pour tout le site (Lenis, ScrollTrigger, toile) ; mise en pause onglet masqué.
  const tic = (_, deltaMs) => image(Math.min(deltaMs / 1000, 1 / 20), deltaMs);
  if (!capture) gsap.ticker.add(tic);

  canvas.classList.add('toile--prete');
  return {
    renderer,
    formes,
    galerie,
    avancer: image, // pilotage image par image (scripts/captures.mjs)
  };
}
