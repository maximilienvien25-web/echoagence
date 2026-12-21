// Page fast food : ne fait qu'animer (apparitions en défilant, maquettes, légende des démonstrations).
// Tout le texte est dans fast-food/index.html : sans JavaScript, la page reste complète.
import './style.css';
import './maquettes.css';
import { doitJouer } from './etat.js';

document.documentElement.classList.add('js');

const reduit = window.matchMedia('(prefers-reduced-motion: reduce)');
const tactile = window.matchMedia('(hover: none)');

// --- Apparitions en défilant ---------------------------------------------------------------------------------
const apparitions = new IntersectionObserver(
  (entrees) => {
    for (const e of entrees) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('vu');
      apparitions.unobserve(e.target);
    }
  },
  { rootMargin: '0px 0px -8% 0px' },
);
document.querySelectorAll('.apparait').forEach((e) => apparitions.observe(e));

// --- Maquettes : au survol sur ordinateur, à l'écran au doigt (etat.js) -------------------------------------
const cartes = new Map(); // carte → { survol, visible }

function maj(carte) {
  const etat = cartes.get(carte);
  carte.classList.toggle('joue', doitJouer({ reduit: reduit.matches, tactile: tactile.matches, ...etat }));
}

const vues = new IntersectionObserver(
  (entrees) => {
    for (const e of entrees) {
      cartes.get(e.target).visible = e.isIntersecting;
      maj(e.target);
    }
  },
  { threshold: 0.35 },
);

for (const carte of document.querySelectorAll('.carte')) {
  cartes.set(carte, { survol: false, visible: false });
  carte.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    cartes.get(carte).survol = true;
    maj(carte);
  });
  carte.addEventListener('pointerleave', () => {
    cartes.get(carte).survol = false;
    maj(carte);
  });
  vues.observe(carte);
}

for (const requete of [reduit, tactile]) requete.addEventListener('change', () => cartes.forEach((_, c) => maj(c)));

// --- Légende « Démonstration » : visible tant qu'une démonstration est à l'écran ------------------------------
const legende = document.querySelector('.legende');
const demosVisibles = new Set();
const demos = new IntersectionObserver(
  (entrees) => {
    for (const e of entrees) {
      if (e.isIntersecting) demosVisibles.add(e.target);
      else demosVisibles.delete(e.target);
    }
    legende.classList.toggle('visible', demosVisibles.size > 0);
  },
  { threshold: 0.2 },
);
document.querySelectorAll('[data-demo]').forEach((e) => demos.observe(e));
