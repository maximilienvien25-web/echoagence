import './style.css';
import { projets } from './projets.js';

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

  // « Photos » : des extraits de la capture du site, ou des carrés de sa couleur pour une carte d'exemple
  const photos = detail.querySelector('.detail__photos');
  photos.replaceChildren(
    ...[0, 1, 2].map((k) => {
      const d = el('div', 'photo');
      if (p.capture) {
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
    lien.innerHTML = `<span>Voir le site</span>${FLECHE}`;
  }
}

function ouvert(p) {
  remplir(p);
  racine.classList.add('ouvert');
  detail.inert = false;
  detail.scrollTop = 0;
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
if (reduit) {
  film.removeAttribute('autoplay');
  film.pause();
} else {
  // marge de 2 px : sans elle, un film qui touche juste le bord de l'écran compte encore comme visible
  new IntersectionObserver(([e]) => (e.isIntersecting ? film.play().catch(() => {}) : film.pause()), { rootMargin: '-2px 0px' }).observe(film);
}
// Le logo de l'en-tête n'apparaît qu'une fois le grand « echo » parti vers le haut
const situer = () => racine.classList.toggle('en-haut', window.scrollY < window.innerHeight * 0.45);
window.addEventListener('scroll', situer, { passive: true });
window.addEventListener('resize', situer);
situer();

// --- Barre d'onglets -----------------------------------------------------------------------------------------
// « Nos réalisations » fait glisser la page jusqu'à l'écran des cartes ; « Vivez l'expérience » jusqu'à l'écran du grand
// bouton, sans rien lancer : la page expérience ne s'ouvre qu'en cliquant ce bouton.
// La marque blanche se place sous l'onglet de l'écran où l'on est ; elle reste cachée sur l'accueil.
const onglets = document.querySelector('.onglets');
const marque = onglets.querySelector('.onglets__marque');
const ecrans = [
  { lien: onglets.querySelector('.onglet--realisations'), n: 1 },
  { lien: onglets.querySelector('.onglet--experience'), n: 2 },
];

ecrans.forEach(({ lien, n }) => {
  lien.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    window.scrollTo({ top: window.innerHeight * n, behavior: reduit ? 'auto' : 'smooth' });
  });
});

function placerMarque() {
  const ecran = window.scrollY / window.innerHeight;
  const actif = ecrans.find(({ n }) => Math.abs(ecran - n) < 0.5) ?? null;
  onglets.classList.toggle('a-marque', !!actif);
  for (const { lien } of ecrans) {
    if (actif && lien === actif.lien) lien.setAttribute('aria-current', 'page');
    else lien.removeAttribute('aria-current');
  }
  if (actif) {
    marque.style.setProperty('--marque-x', `${actif.lien.offsetLeft - 4}px`);
    marque.style.setProperty('--marque-l', `${actif.lien.offsetWidth}px`);
  }
}
window.addEventListener('scroll', placerMarque, { passive: true });
window.addEventListener('resize', placerMarque);
placerMarque();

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
