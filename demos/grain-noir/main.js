// Grain Noir : démarrage. Tout le texte est déjà dans la page ; ce fichier branche la courbe, les dates,
// le film, le formulaire, puis charge le grain 3D une fois la page affichée.
import { creerCourbe } from './courbe.js';

const calme = window.matchMedia('(prefers-reduced-motion: reduce)');
const racine = document.documentElement;

/* ---------- La courbe ---------- */

const cuisson = creerCourbe(document.querySelector('[data-instrument]'), calme);

/* ---------- Les dates : prochaine torréfaction, ouverture ---------- */

const OUVERTURE = 8 * 60;
const FERMETURE = 18 * 60 + 30;
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const ouvertLe = (jour) => jour >= 2 && jour <= 6;

/** L'heure qu'il est à Nantes, quel que soit le fuseau du visiteur. */
function heureDeNantes() {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' }));
}

function jourEnLettres(date) {
  const texte = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return texte.replace(/ 1 /, ' 1er ');
}

function dates() {
  const ici = heureDeNantes();
  if (Number.isNaN(ici.getTime())) return;
  const jour = ici.getDay();
  const minutes = ici.getHours() * 60 + ici.getMinutes();

  // Prochaine torréfaction : le mardi, de 8 h 15 à 12 h 30.
  const mardi = document.querySelector('[data-prochain-mardi]');
  if (jour === 2 && minutes < 12 * 60 + 30) mardi.textContent = minutes < 8 * 60 + 15 ? 'ce matin, à 8\u00a0h\u00a015' : 'en ce moment, jusqu’à 12\u00a0h\u00a030';
  else {
    const prochain = new Date(ici);
    prochain.setDate(ici.getDate() + ((2 - jour + 7) % 7 || 7));
    mardi.textContent = jourEnLettres(prochain);
  }

  // Ouverture du comptoir.
  let long;
  let court;
  if (ouvertLe(jour) && minutes >= OUVERTURE && minutes < FERMETURE) {
    long = 'ouvert jusqu’à 18\u00a0h\u00a030';
    court = 'Ouvert jusqu’à 18\u00a0h\u00a030';
  } else if (ouvertLe(jour) && minutes < OUVERTURE) {
    long = 'ouvre ce matin à 8\u00a0h';
    court = 'Ouvre à 8\u00a0h';
  } else {
    let k = 1;
    while (!ouvertLe((jour + k) % 7)) k++;
    const quand = k === 1 ? 'demain' : JOURS[(jour + k) % 7];
    long = `fermé, on rouvre ${quand} à 8\u00a0h`;
    court = `Fermé, rouvre ${quand} à 8\u00a0h`;
  }
  document.querySelector('[data-ouverture]').textContent = long;
  document.querySelector('[data-etat-ouverture]').textContent = long;
  document.querySelector('.barre').dataset.etat = court;
  document.querySelector(`.horaires tr[data-jour="${jour}"]`)?.classList.add('est-aujourdhui');
}
try {
  dates();
} catch {
  /* sans fuseau horaire disponible, les horaires écrits dans la page suffisent */
}

/* ---------- Le film : il ne joue que visible, onglet ouvert, et si le visiteur accepte le mouvement ---------- */

const film = document.querySelector('[data-film]');
if (film && 'IntersectionObserver' in window) {
  let visible = false;
  let perdu = false;
  const econome = navigator.connection?.saveData === true;
  const reglerFilm = () => {
    const permis = !perdu && !econome && visible && !document.hidden && !calme.matches;
    if (permis) {
      // Une lecture interrompue par une pause (défilement rapide) n'est pas une panne ; le reste, si : l'affiche reste seule.
      film.play()?.catch((e) => {
        if (e.name !== 'AbortError') perdu = true;
      });
    } else if (!film.paused) film.pause();
  };
  film.querySelectorAll('source').forEach((s) => s.addEventListener('error', () => (perdu = true)));
  film.addEventListener('error', () => (perdu = true));
  new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      reglerFilm();
    },
    { threshold: 0.15 },
  ).observe(film);
  document.addEventListener('visibilitychange', reglerFilm);
  calme.addEventListener('change', reglerFilm);
}

/* ---------- L'abonnement : rien ne part, et la page le dit ---------- */

const formulaire = document.querySelector('[data-abonnement]');
formulaire?.removeAttribute('novalidate');
formulaire?.addEventListener('submit', (e) => {
  e.preventDefault();
  const d = new FormData(formulaire);
  const retour = formulaire.querySelector('[data-retour]');

  // Premier mardi du mois prochain.
  const ici = heureDeNantes();
  const mardi = new Date(ici.getFullYear(), ici.getMonth() + 1, 1);
  mardi.setDate(1 + ((2 - mardi.getDay() + 7) % 7));

  const titre = document.createElement('b');
  titre.textContent = 'Démonstration\u00a0: rien n’a été envoyé.';
  const prenom = String(d.get('prenom')).trim();
  const cafe = String(d.get('cafe'));
  const texte = document.createTextNode(
    `Dans la vraie boutique, ${prenom}, votre premier sachet (${cafe.charAt(0).toLowerCase() + cafe.slice(1)}, ${d.get('mouture')}, ${d.get('reception')}) serait torréfié le ${jourEnLettres(mardi)}.`,
  );
  retour.replaceChildren(titre, texte);
  retour.focus({ preventScroll: true });
  retour.scrollIntoView({ behavior: calme.matches ? 'auto' : 'smooth', block: 'nearest' });
});

/* ---------- Le grain 3D : chargé après le premier affichage ---------- */

function lancerGrain() {
  const toile = document.querySelector('[data-toile]');
  const ancres = Object.fromEntries([...document.querySelectorAll('[data-ancre]')].map((el) => [el.dataset.ancre, el]));
  import('./grain3d.js')
    .then(({ creerGrain }) => creerGrain({ toile, ancres, cuisson, calme }))
    .then(() => racine.classList.add('a-le-grain'))
    .catch(() => {
      /* pas de WebGL ou objet introuvable : la lettre « o » et le grain dessiné restent en place */
    });
}
const apresAffichage = () => ('requestIdleCallback' in window ? requestIdleCallback(lancerGrain, { timeout: 1200 }) : setTimeout(lancerGrain, 200));
if (document.readyState === 'complete') apresAffichage();
else window.addEventListener('load', apresAffichage, { once: true });
