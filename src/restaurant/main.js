// Page restaurant : ne fait qu'animer (film du premier écran, apparitions en défilant, maquettes, légende).
// Tout le texte est dans restaurant/index.html : sans JavaScript, la page reste complète.
import './style.css';
import './maquettes.css';
import { doitJouer, filmDoitJouer } from './etat.js';

document.documentElement.classList.add('js');

const reduit = window.matchMedia('(prefers-reduced-motion: reduce)');
const tactile = window.matchMedia('(hover: none)');

// --- Film du premier écran : il ne tourne qu'à l'écran ; avec « animations réduites », son image fixe ----------
const film = document.querySelector('.accroche__film');
let filmVisible = true;
// Avec « animations réduites », le film n'est même pas téléchargé : on retire ses sources, l'image fixe reste.
const sources = [...film.querySelectorAll('source')];
function chargerFilm(oui) {
  if (oui === film.contains(sources[0])) return;
  if (oui) film.append(...sources);
  else sources.forEach((s) => s.remove());
  film.load();
}
function majFilm() {
  chargerFilm(!reduit.matches);
  if (filmDoitJouer({ reduit: reduit.matches, visible: filmVisible })) film.play().catch(() => {});
  else film.pause();
}
if (reduit.matches) film.removeAttribute('autoplay');
majFilm();
reduit.addEventListener('change', majFilm);
// marge de 2 px : un film qui touche juste le bord de l'écran ne compte plus comme visible (comme l'accueil)
new IntersectionObserver(([e]) => {
  filmVisible = e.isIntersecting;
  majFilm();
}, { rootMargin: '-2px 0px' }).observe(film);

// --- En-tête : sans fond sur le film, avec un fondu noir une fois qu'on l'a passé ------------------------------
const entete = document.querySelector('.entete');
new IntersectionObserver(([e]) => entete.classList.toggle('plein', !e.isIntersecting), {
  rootMargin: '-72px 0px 0px',
}).observe(document.querySelector('.accroche'));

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
