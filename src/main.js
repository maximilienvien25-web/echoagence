import './style.css';
import { projets } from './projets.js';
import { Ressort } from './ressort.js';

const racine = document.documentElement;
const canvas = document.querySelector('.scene');
const detail = document.querySelector('.detail');
const liste = document.querySelector('.liste');
const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let scene = null;
let declencheur = null;

const FLECHE =
  '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 12L12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function el(tag, classe, texte) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texte != null) e.textContent = texte;
  return e;
}

// --- Panneau de description -------------------------------------------------------------------------------
function remplir(p) {
  racine.style.setProperty('--couleur', p.couleur);
  detail.querySelector('.detail__titre').textContent = p.titre;
  detail.querySelector('.detail__ligne').textContent = p.ligne ?? '';
  const texte = detail.querySelector('.detail__texte');
  texte.textContent = p.texte ?? '';
  texte.hidden = !p.texte;
  detail.querySelector('.detail__prestations').replaceChildren(...p.prestations.map((t) => el('li', '', t)));

  // « Photos » : trois images du site, des extraits de sa capture pleine page, ou des carrés de sa couleur
  // pour une carte d'exemple
  const photos = detail.querySelector('.detail__photos');
  photos.replaceChildren(
    ...[0, 1, 2].map((k) => {
      const d = el('div', 'photo');
      if (p.photos?.[k]) {
        d.style.backgroundImage = `url(${p.photos[k]})`;
        d.style.backgroundSize = 'cover';
      } else if (p.capture) {
        d.style.backgroundImage = `url(${p.capture})`;
        d.style.backgroundPosition = `0 ${[34, 62, 92][k]}%`;
      } else {
        d.classList.add('photo--exemple');
        d.style.setProperty('--k', k);
      }
      return d;
    }),
  );

  const lien = detail.querySelector('.detail__lien');
  lien.hidden = !p.url;
  if (p.url) {
    lien.href = p.url;
    // une page de ce site (les démonstrations) s'ouvre ici même ; un autre site, dans un nouvel onglet
    if (p.url.startsWith('/')) {
      lien.removeAttribute('target');
      lien.removeAttribute('rel');
    } else {
      lien.target = '_blank';
      lien.rel = 'noopener';
    }
    lien.innerHTML = `<span>Voir le site</span>${FLECHE}`;
  }
}

function ouvert(p) {
  remplir(p);
  racine.classList.add('ouvert');
  detail.inert = false;
  detail.scrollTop = 0;
  detail.querySelector('.detail__corps').scrollTop = 0;
  // ouvert au clavier (depuis la liste) : le focus va sur Retour ; à la souris, on ne montre pas d'anneau
  if (declencheur) detail.querySelector('.retour').focus({ preventScroll: true });
}

function ferme() {
  racine.classList.remove('ouvert');
  detail.inert = true;
  declencheur?.focus?.({ preventScroll: true });
  declencheur = null;
}

function fermer() {
  if (scene) scene.fermer();
  else ferme();
}

detail.querySelector('.retour').addEventListener('click', fermer);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && racine.classList.contains('ouvert')) fermer();
});

// --- Liste des projets (clavier, lecteurs d'écran, et affichage sans WebGL) ---------------------------------
projets.forEach((p, i) => {
  const b = el('button', 'liste__projet', p.exemple ? `${p.titre} (carte d’exemple)` : p.titre);
  b.type = 'button';
  b.style.setProperty('--couleur-carte', p.couleur);
  b.addEventListener('click', () => {
    declencheur = b;
    if (scene) scene.ouvrir(i);
    else ouvert(p);
  });
  const li = el('li');
  li.append(b);
  liste.append(li);
});

// --- Accueil : le film en boucle ---------------------------------------------------------------------------
// Le film ne tourne que quand on le voit ; avec « animations réduites », on garde son image fixe.
const film = document.querySelector('.heros__film');
let filmVu = false;
if (reduit) {
  film.removeAttribute('autoplay');
  film.pause();
} else {
  // marge de 2 px : sans elle, un film qui touche juste le bord de l'écran compte encore comme visible
  new IntersectionObserver(
    ([e]) => {
      filmVu = e.isIntersecting;
      filmVu ? film.play().catch(() => {}) : film.pause();
    },
    { rootMargin: '-2px 0px' },
  ).observe(film);
}

// Le film suit un peu la souris : il glisse à l'opposé du pointeur (au plus 1,875 % de sa taille, cf. --dx/--dy dans
// style.css), comme un fond vu de loin. Seulement avec une vraie souris, et jamais avec « animations réduites ».
if (!reduit && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  // ressorts souples et amortis juste ce qu'il faut : le film glisse longuement, sans à-coup ni rebond
  const dx = new Ressort(0, 14, 2 * Math.sqrt(14));
  const dy = new Ressort(0, 14, 2 * Math.sqrt(14));
  let avant = 0;
  let boucle = 0;
  const pas = (t) => {
    const dt = Math.min((t - avant) / 1000, 1 / 30);
    avant = t;
    film.style.setProperty('--dx', dx.pas(dt).toFixed(4));
    film.style.setProperty('--dy', dy.pas(dt).toFixed(4));
    const pose = [dx, dy].every((r) => Math.abs(r.x - r.cible) < 2e-4 && Math.abs(r.v) < 2e-4);
    boucle = pose ? 0 : requestAnimationFrame(pas);
  };
  const viser = (x, y) => {
    dx.cible = x;
    dy.cible = y;
    if (!boucle && filmVu) {
      avant = performance.now();
      boucle = requestAnimationFrame(pas);
    }
  };
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') viser(1 - (2 * e.clientX) / innerWidth, 1 - (2 * e.clientY) / innerHeight);
  }, { passive: true });
  // la souris quitte la fenêtre : le film revient doucement au centre
  document.documentElement.addEventListener('mouseleave', () => viser(0, 0));
}
// Le logo de l'en-tête n'apparaît qu'une fois le grand « echo » parti vers le haut
const situer = () => racine.classList.toggle('en-haut', window.scrollY < window.innerHeight * 0.45);
window.addEventListener('scroll', situer, { passive: true });
window.addEventListener('resize', situer);
situer();

// --- Menu (3 traits) -----------------------------------------------------------------------------------------
// Comme sur le site Kleos : les 3 traits ouvrent un menu plein écran. Chaque ligne fait glisser la page jusqu'à son
// écran : les cartes, le cadre « restaurant », puis « Êtes-vous prêt ? ». Rien ne se lance : la page restaurant et
// l'expérience ne s'ouvrent qu'en cliquant, sur place, le cadre ou le bouton.
const burger = document.querySelector('.burger');
const menu = document.querySelector('.menu');
const liens = [...menu.querySelectorAll('.menu__lien')];
const FERMETURE_MS = 500; // = durée du fondu de .menu dans style.css
const autour = ['.heros', '.scene', '.entete', 'main'].map((q) => document.querySelector(q));
let menuOuvert = false;
let minuterie = 0;

/** Marque la ligne de l'écran où l'on est (accueil : aucune). */
function marquerEcran() {
  const ecran = window.scrollY / window.innerHeight;
  for (const a of liens) {
    if (Math.abs(ecran - Number(a.dataset.ecran)) < 0.5) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  }
}

function basculerMenu(v) {
  if (v === menuOuvert) return;
  menuOuvert = v;
  clearTimeout(minuterie);
  burger.setAttribute('aria-expanded', String(v));
  burger.setAttribute('aria-label', v ? 'Fermer le menu' : 'Ouvrir le menu');
  if (!v) racine.classList.remove('menu-ouvert');
  autour.forEach((e) => e && (e.inert = v));
  if (v) {
    marquerEcran();
    menu.hidden = false;
    void menu.offsetWidth; // l'état de départ est peint avant le fondu
    racine.classList.add('menu-ouvert');
    (liens.find((a) => a.hasAttribute('aria-current')) ?? liens[0]).focus({ preventScroll: true });
  } else {
    burger.focus({ preventScroll: true });
    const fini = () => !menuOuvert && (menu.hidden = true);
    if (reduit) fini();
    else minuterie = setTimeout(fini, FERMETURE_MS);
  }
}

burger.addEventListener('click', () => basculerMenu(!menuOuvert));

/** Fait glisser l'accueil jusqu'à un écran (0 : le film, 1 : les cartes, 2 : le restaurant, 3 : l'expérience). */
const allerEcran = (n) => window.scrollTo({ top: window.innerHeight * Number(n), behavior: reduit ? 'auto' : 'smooth' });
// Sans 3D, l'accueil tient en un écran (la grille des projets) : un lien qui a une vraie adresse l'ouvre, au lieu de
// faire défiler vers un écran qui n'existe pas.
const ouvreSaPage = (a) => a.dataset.ecran === undefined || (racine.classList.contains('sans-3d') && !a.getAttribute('href').startsWith('#'));

// Les lignes du menu font défiler l'accueil jusqu'à leur écran.
for (const a of liens) {
  a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (ouvreSaPage(a)) {
      basculerMenu(false); // au retour sur l'accueil (page gardée en mémoire), le menu est fermé
      return;
    }
    e.preventDefault();
    basculerMenu(false);
    allerEcran(a.dataset.ecran);
  });
}

// --- Pied de page ----------------------------------------------------------------------------------------------
// « Nos réalisations », « Pour votre restaurant » et « Haut de page » font glisser l'accueil jusqu'à leur écran,
// comme les lignes du menu.
for (const a of document.querySelectorAll('.pied [data-ecran]')) {
  a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || ouvreSaPage(a)) return;
    e.preventDefault();
    allerEcran(a.dataset.ecran);
  });
}
const annee = document.querySelector('.pied__annee');
if (annee) annee.textContent = String(new Date().getFullYear());

window.addEventListener('keydown', (e) => {
  if (!menuOuvert) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    basculerMenu(false);
  } else if (e.key === 'Tab') {
    // le focus tourne entre les 3 traits et les lignes tant que le menu est ouvert
    const cercle = [burger, ...liens];
    const i = cercle.indexOf(document.activeElement);
    e.preventDefault();
    cercle[i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + cercle.length) % cercle.length].focus({ preventScroll: true });
  }
});

// --- Scène 3D ------------------------------------------------------------------------------------------------
function webgl() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

if (webgl()) {
  import('./scene.js')
    .then(({ creerScene }) => {
      scene = creerScene({ canvas, projets, reduit, surOuverture: ouvert, surFermeture: ferme });
      racine.classList.add('pret');
      if (new URLSearchParams(location.search).has('capture')) window.__echo = { scene, projets };
    })
    .catch(() => racine.classList.add('sans-3d'));
} else {
  racine.classList.add('sans-3d');
}
