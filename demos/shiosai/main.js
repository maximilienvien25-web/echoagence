// Shiosai : démarrage. Tout le texte est dans le HTML ; ici, on anime et on répond aux gestes.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { lancerComptoir } from './comptoir.js';

gsap.registerPlugin(ScrollTrigger);

const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fixe = new URLSearchParams(location.search).has('fixe'); // pour photographier : rien ne tourne

// Le menu du téléphone (un « popover ») se referme quand on choisit une section.
function lancerMenu() {
  const menu = document.getElementById('menu');
  if (!menu?.hidePopover) return;
  menu.addEventListener('click', (e) => e.target.closest('a') && menu.hidePopover());
}

// Le lien de la section qu'on lit se souligne dans l'en-tête.
function suivreSections() {
  const liens = new Map([...document.querySelectorAll('.entete__nav a')].map((a) => [a.getAttribute('href').slice(1), a]));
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

// L'omakase : sur ordinateur, la section s'épingle et le défilement vertical fait glisser la séquence ;
// ailleurs (téléphone, animations réduites), c'est une liste que l'on fait glisser au doigt.
function lancerOmakase() {
  const section = document.getElementById('omakase');
  const cadre = section.querySelector('[data-omakase]');
  const piste = section.querySelector('[data-piste]');
  const liste = section.querySelector('[data-pieces]');
  const pieces = [...liste.children];
  const avance = section.querySelector('[data-avance]');
  const rang = avance.querySelector('[data-avance-rang]');
  const reperes = [...avance.querySelectorAll('i')];
  avance.hidden = false;

  let ici = -1;
  function suivre() {
    const epingle = section.classList.contains('est-epingle');
    const seuil = epingle ? innerWidth * 0.46 : liste.getBoundingClientRect().left + innerWidth * 0.3;
    let k = 0;
    pieces.forEach((p, i) => p.getBoundingClientRect().left < seuil && (k = i));
    if (k === ici) return;
    ici = k;
    rang.textContent = k + 1;
    reperes.forEach((r, i) => {
      r.classList.toggle('est-passe', i < k);
      r.classList.toggle('est-ici', i === k);
    });
  }
  suivre();
  let prevu = false;
  liste.addEventListener('scroll', () => !prevu && (prevu = true) && requestAnimationFrame(() => ((prevu = false), suivre())), { passive: true });

  if (calme) return;
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px) and (hover: hover)', () => {
    section.classList.add('est-epingle');
    liste.removeAttribute('tabindex');
    liste.scrollLeft = 0;
    const course = () => Math.max(0, piste.scrollWidth - cadre.clientWidth);
    gsap.to(piste, {
      x: () => -course(),
      ease: 'none',
      onUpdate: suivre,
      scrollTrigger: {
        trigger: cadre,
        pin: true,
        start: 'top top',
        end: () => `+=${course()}`,
        scrub: 0.55,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });
    return () => {
      section.classList.remove('est-epingle');
      liste.tabIndex = 0;
      gsap.set(piste, { clearProps: 'transform' });
      ici = -1;
      suivre();
    };
  });
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

// Les nigiris en 3D : three.js n'est chargé qu'après le premier affichage.
function lancer3d() {
  const charger = () =>
    import('./nigiri.js')
      .then((m) => m.lancerNigiris({ calme: calme || fixe }))
      .then((ok) => (document.documentElement.dataset.nigiris = ok ? 'oui' : 'non'))
      .catch(() => (document.documentElement.dataset.nigiris = 'non')); // les images fixes restent
  const attendre = () => setTimeout(charger, 250);
  if (document.readyState === 'complete') attendre();
  else addEventListener('load', attendre, { once: true });
}

lancerMenu();
suivreSections();
lancerOmakase();
lancerComptoir();
lancer3d();
