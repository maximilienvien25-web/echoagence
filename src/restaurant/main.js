// Page restaurant : anime (films, en-tête, apparitions en défilant, maquettes, avant / après) et ouvre les sites de la
// vitrine dans la page.
// Tout le texte est dans restaurant/index.html : sans JavaScript, la page reste complète.
import './style.css';
import './maquettes.css';
import { filmDoitJouer, partSousLaMain, sourcePour } from './etat.js';
import { raconter } from './histoires.js';
import { preparerVisionneuse } from './visionneuse.js';

document.documentElement.classList.add('js');

const reduit = window.matchMedia('(prefers-reduced-motion: reduce)');

// --- Films (premier écran, burger qui tourne) : ils ne tournent qu'à l'écran -----------------------------------
// Avec « animations réduites », un film n'est même pas téléchargé : on retire ses sources, l'image fixe reste.
function suivre(film) {
  let visible = film.autoplay;
  const sources = [...film.querySelectorAll('source')];
  const bonne = sourcePour(sources, (media) => window.matchMedia(media).matches);
  for (const s of sources) if (s !== bonne) s.remove();
  if (film.currentSrc && film.currentSrc !== bonne.src) film.load(); // le navigateur en avait pris une autre
  function charger(oui) {
    if (oui === film.contains(bonne)) return;
    if (oui) film.append(bonne);
    else bonne.remove();
    film.load();
  }
  function maj() {
    charger(!reduit.matches);
    if (filmDoitJouer({ reduit: reduit.matches, visible })) film.play().catch(() => {});
    else film.pause();
  }
  if (reduit.matches) film.removeAttribute('autoplay');
  maj();
  reduit.addEventListener('change', maj);
  // marge de 2 px : un film qui touche juste le bord de l'écran ne compte plus comme visible (comme l'accueil)
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    maj();
  }, { rootMargin: '-2px 0px' }).observe(film);
}
document.querySelectorAll('video').forEach(suivre);

// --- En-tête : sans fond sur le film, avec un fondu noir une fois qu'on l'a passé ------------------------------
const entete = document.querySelector('.entete');
new IntersectionObserver(([e]) => entete.classList.toggle('plein', !e.isIntersecting), {
  rootMargin: '-72px 0px 0px',
}).observe(document.querySelector('.accroche'));

// au téléphone, il se range quand on descend et revient dès qu'on remonte (style.css, .range)
let hauteurAvant = window.scrollY;
window.addEventListener('scroll', () => {
  const y = window.scrollY;
  if (Math.abs(y - hauteurAvant) < 8) return;
  entete.classList.toggle('range', y > hauteurAvant && y > window.innerHeight / 2);
  hauteurAvant = y;
}, { passive: true });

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

// --- Maquettes : leur histoire joue et rejoue tant qu'elles sont à l'écran (histoires.js) ------------------------
document.querySelectorAll('.maquette').forEach((maquette) => raconter(maquette, reduit));

// --- Vitrine : un clic ouvre le site dans la page, avec un bouton pour revenir (visionneuse.js) -------------------
preparerVisionneuse(document.querySelector('.visionneuse'), [...document.querySelectorAll('.site-demo__lien')]);

// --- Avant / après : on fait glisser la limite à la souris ou au doigt, ou avec les flèches du clavier ----------
function comparer(cadre) {
  const curseur = cadre.querySelector('.compare__curseur');
  let depart = null; // au doigt, on attend un vrai mouvement de côté : un défilement ne doit pas bouger la limite
  function poser(part) {
    cadre.style.animation = 'none'; // la main l'emporte sur la petite histoire d'arrivée
    cadre.style.setProperty('--part', `${part}%`);
    curseur.value = part;
  }
  function suivreLaMain(e) {
    const { left, width } = cadre.getBoundingClientRect();
    poser(partSousLaMain({ x: e.clientX, gauche: left, largeur: width }));
  }
  curseur.addEventListener('input', () => poser(+curseur.value));
  cadre.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    cadre.setPointerCapture(e.pointerId);
    depart = e.pointerType === 'mouse' ? null : e.clientX;
    if (depart === null) suivreLaMain(e);
  });
  cadre.addEventListener('pointermove', (e) => {
    if (!cadre.hasPointerCapture(e.pointerId)) return;
    if (depart !== null && Math.abs(e.clientX - depart) < 8) return;
    depart = null;
    suivreLaMain(e);
  });
}
document.querySelectorAll('.maquette--compare').forEach(comparer);
