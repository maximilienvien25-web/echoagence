// Maison Braise : démarrage. Tout le texte est dans le HTML ; ici, on anime et on répond aux gestes.
import { lancerFilm } from './film.js';
import { lancerDecoupe } from './decoupe.js';
import { lancerReservation } from './reserver.js';

const calme = matchMedia('(prefers-reduced-motion: reduce)');
const telephone = matchMedia('(max-width: 760px)');

const entete = document.querySelector('[data-entete]');
const heros = document.querySelector('[data-heros]');

// L’en-tête est nu sur le film, puis prend le fond de suie et montre le nom une fois le héros passé.
function suivreEntete() {
  let prevu = false;
  const regler = () => {
    prevu = false;
    entete.classList.toggle('est-pleine', scrollY > heros.offsetHeight - 90);
  };
  addEventListener('scroll', () => !prevu && (prevu = true) && requestAnimationFrame(regler), { passive: true });
  addEventListener('resize', regler);
  regler();
}

// Téléphone : le menu occupe tout l’écran, en très grandes lettres.
function lancerMenu() {
  const bouton = entete.querySelector('[data-menu]');
  const nav = entete.querySelector('.entete__nav');
  const reste = [document.querySelector('main'), document.querySelector('footer'), document.querySelector('[data-pouce]')];
  const ouvrir = (oui) => {
    entete.classList.toggle('est-ouverte', oui);
    bouton.setAttribute('aria-expanded', String(oui));
    bouton.textContent = oui ? 'Fermer' : 'Menu';
    document.documentElement.style.overflow = oui ? 'hidden' : '';
    reste.forEach((el) => el && (el.inert = oui));
  };
  bouton.addEventListener('click', () => ouvrir(!entete.classList.contains('est-ouverte')));
  nav.addEventListener('click', (e) => e.target.closest('a') && ouvrir(false));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && entete.classList.contains('est-ouverte')) {
      ouvrir(false);
      bouton.focus();
    }
  });
  telephone.addEventListener('change', () => ouvrir(false));
}

// Le lien de la section qu’on lit s’allume dans l’en-tête.
function suivreSections() {
  const liens = new Map([...entete.querySelectorAll('.entete__nav a')].map((a) => [a.getAttribute('href').slice(1), a]));
  if (!('IntersectionObserver' in window)) return;
  const vues = new IntersectionObserver(
    (entrees) => {
      for (const e of entrees) {
        if (e.isIntersecting) liens.forEach((a, id) => (id === e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
        else liens.get(e.target.id)?.removeAttribute('aria-current');
      }
    },
    { rootMargin: '-45% 0px -54% 0px' },
  );
  liens.forEach((_, id) => document.getElementById(id) && vues.observe(document.getElementById(id)));
}

// Les trois chiffres du feu montent comme une sonde quand ils entrent à l’écran (une seule fois).
function lancerComptes() {
  const chiffres = document.querySelectorAll('[data-compte]');
  if (calme.matches || !('IntersectionObserver' in window)) return;
  const vus = new IntersectionObserver(
    (entrees) => {
      for (const e of entrees) {
        if (!e.isIntersecting) continue;
        vus.unobserve(e.target);
        const but = Number(e.target.dataset.compte);
        const debut = performance.now();
        const duree = 520;
        const pas = (t) => {
          const k = Math.min(1, (t - debut) / duree);
          e.target.textContent = String(Math.round(but * (1 - (1 - k) ** 3)));
          if (k < 1) requestAnimationFrame(pas);
        };
        requestAnimationFrame(pas);
      }
    },
    { threshold: 0.35 },
  );
  chiffres.forEach((c) => vus.observe(c));
}

// Téléphone : la barre « Réserver » se range quand le formulaire est à l’écran.
function lancerPouce() {
  const barre = document.querySelector('[data-pouce]');
  const formulaire = document.querySelector('#reserver');
  if (!barre || !formulaire || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(([e]) => barre.classList.toggle('est-rangee', e.isIntersecting), { rootMargin: '0px 0px -30% 0px' }).observe(formulaire);
}

suivreEntete();
suivreSections();
lancerMenu();
lancerComptes();
lancerPouce();
lancerFilm(heros, calme);
lancerDecoupe(document.querySelector('[data-decoupe]'), calme);
lancerReservation(document.querySelector('[data-reserver]'));
