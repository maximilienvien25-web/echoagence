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

// --- Scène 3D ------------------------------------------------------------------------------------------------
function webgl() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

if (webgl()) {
  racine.classList.add('verre'); // le logo sera dessiné dans la scène : on ne montre pas le texte en attendant
  import('./scene.js')
    .then(({ creerScene }) => {
      scene = creerScene({ canvas, projets, reduit, surOuverture: ouvert, surFermeture: ferme });
      racine.classList.add('pret');
      if (new URLSearchParams(location.search).has('capture')) window.__echo = { scene, projets };
    })
    .catch(() => {
      racine.classList.remove('verre');
      racine.classList.add('sans-3d');
    });
} else {
  racine.classList.add('sans-3d');
}
