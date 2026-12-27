// La Table d'Anselme : la page. Elle tient la saison affichée, branche le cadran, charge le légume en 3D après le
// premier affichage, et fait vivre les formules, les horaires et la réservation. Tout le texte est déjà dans le HTML.
import { SAISONS, ORDRE, MARCHE, JOURS, MOIS, angleDeLaDate, angleMilieu, dateDeLAngle, dateEnLettres, passage, saisonDeLAngle, saisonDeLaDate } from './saisons.js';
import { creerCadran } from './cadran.js';

const racine = document.documentElement;
const $ = (s, d = document) => d.querySelector(s);
const $$ = (s, d = document) => [...d.querySelectorAll(s)];
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;

// La date du jour (ou celle de l'adresse : ?date=2026-07-14, pour voir une autre saison s'ouvrir).
const voulue = /[?&]date=(\d{4})-(\d\d)-(\d\d)/.exec(location.search);
const jour = voulue ? new Date(+voulue[1], voulue[2] - 1, +voulue[3]) : new Date();
const angleDuJour = angleDeLaDate(jour);

const etat = { saison: saisonDeLaDate(jour), visee: null };
racine.dataset.saison = etat.saison;

// ---------- La saison : un seul endroit change tout ----------
const theme = $('meta[name="theme-color"]');
const hoteCadran = $('#cadran');
let scene = null; // la scène 3D, quand elle est chargée
let pretPour = null; // le légume que la toile montre

function majSaison(s) {
  etat.saison = s;
  etat.visee = null;
  racine.dataset.saison = s;
  theme.content = SAISONS[s].fond;
  for (const b of $$('.saisons button')) b.setAttribute('aria-pressed', String(b.dataset.saison === s));
  hoteCadran.classList.toggle('cadran--3d', pretPour === SAISONS[s].legume);
  if (scene) {
    scene.teinter(SAISONS[s].encre);
    scene.montrer(SAISONS[s].legume);
    // les voisines seront sans doute les suivantes
    const i = ORDRE.indexOf(s);
    scene.preparer(SAISONS[ORDRE[(i + 1) % 4]].legume);
    scene.preparer(SAISONS[ORDRE[(i + 3) % 4]].legume);
  }
  majTotal();
}

/** Change de saison. `depuis` : le point de l'écran d'où la nouvelle palette s'ouvre (le centre du cadran par défaut). */
function changerSaison(s, depuis) {
  if (s === etat.saison || s === etat.visee) return;
  etat.visee = s;
  if (!document.startViewTransition || reduit) {
    // repli : les couleurs glissent de l'une à l'autre
    racine.classList.add('fondu');
    majSaison(s);
    setTimeout(() => racine.classList.remove('fondu'), 700);
    return;
  }
  const b = hoteCadran.getBoundingClientRect();
  const visible = b.bottom > 80 && b.top < innerHeight - 80;
  const p = depuis || (visible ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : { x: innerWidth / 2, y: innerHeight / 2 });
  racine.style.setProperty('--vt-x', `${Math.round(p.x)}px`);
  racine.style.setProperty('--vt-y', `${Math.round(p.y)}px`);
  racine.style.setProperty('--vt-r', `${Math.ceil(Math.hypot(Math.max(p.x, innerWidth - p.x), Math.max(p.y, innerHeight - p.y)))}px`);
  document.startViewTransition(() => majSaison(s));
}

// ---------- Le cadran ----------
const lectureDate = $('#lecture-date');
const lectureMarche = $('#lecture-marche');
const retour = $('#retour');
let lu = '';

function lire(angle) {
  const d = dateDeLAngle(angle);
  const cle = `${d.mois}-${d.jour}`;
  if (cle === lu) return;
  lu = cle;
  const ici = Math.abs(d.rang - dateDeLAngle(angleDuJour).rang) < 1;
  const note = ici ? 'aujourd’hui' : passage(d);
  lectureDate.textContent = dateEnLettres(d) + (note ? `, ${note}` : '');
  lectureMarche.textContent = MARCHE[d.mois - 1];
  retour.hidden = ici;
  hoteCadran.setAttribute('aria-valuenow', String(d.rang + 1));
  hoteCadran.setAttribute('aria-valuetext', `${dateEnLettres(d)}, ${SAISONS[saisonDeLAngle(angle)].minuscule}`);
}

Object.assign(hoteCadran, { tabIndex: 0 });
hoteCadran.setAttribute('role', 'slider');
hoteCadran.setAttribute('aria-label', 'Cadran des saisons\u00a0: tournez-le pour changer de saison');
hoteCadran.setAttribute('aria-valuemin', '1');
hoteCadran.setAttribute('aria-valuemax', '365');
hoteCadran.setAttribute('aria-orientation', 'horizontal');

const cadran = creerCadran(hoteCadran, {
  angle: angleDuJour,
  aujourdhui: angleDuJour,
  reduit,
  surAngle(angle, { libre }) {
    lire(angle);
    scene?.tourner(angle - angleDuJour);
    // la saison se lit sous l'index, avec un degré de marge pour ne pas clignoter sur la frontière
    if (libre && saisonDeLAngle(angle - 0.6) === saisonDeLAngle(angle + 0.6)) changerSaison(saisonDeLAngle(angle));
  },
  surSaison: (s) => allerA(s),
  surGeste() {
    $('#geste')?.classList.add('visuellement-cache');
    chargerScene().then(() => {
      const i = ORDRE.indexOf(etat.saison);
      scene?.preparer(SAISONS[ORDRE[(i + 1) % 4]].legume);
      scene?.preparer(SAISONS[ORDRE[(i + 3) % 4]].legume);
    });
  },
});

/** Va à une saison : la page change tout de suite, le cadran tourne jusqu'à elle. */
function allerA(s, depuis) {
  changerSaison(s, depuis);
  cadran.viser(s === saisonDeLaDate(jour) ? angleDuJour : angleMilieu(s), { libre: false });
}
retour.addEventListener('click', () => allerA(saisonDeLaDate(jour)));
for (const b of $$('.saisons button')) {
  b.setAttribute('aria-pressed', String(b.dataset.saison === etat.saison));
  b.addEventListener('click', () => {
    const r = b.getBoundingClientRect();
    allerA(b.dataset.saison, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  });
}

// L'arrivée : le cadran vient de trois mois plus tôt et se pose sur la date du jour.
if (!reduit) {
  cadran.placer(angleDuJour - 96);
  setTimeout(() => cadran.viser(angleDuJour, { libre: false, court: false }), 220);
}
setTimeout(() => racine.classList.remove('arrivee'), 1900);

// ---------- Le légume en 3D, après le premier affichage ----------
let chargement = null;
function chargerScene() {
  if (chargement) return chargement;
  const toile = $('.cadran__toile');
  chargement = import('./legume.js')
    .then(({ creerScene }) => {
      scene = creerScene(toile, {
        encre: SAISONS[etat.saison].encre,
        reduit,
        surPret(nom) {
          pretPour = nom;
          hoteCadran.classList.toggle('cadran--3d', nom === SAISONS[etat.saison].legume);
        },
      });
      scene.tourner(cadran.angle - angleDuJour);
      if (/[?&]atelier\b/.test(location.search)) window.__anselme = { scene, cadran, allerA };
      return scene.montrer(SAISONS[etat.saison].legume);
    })
    .catch(() => {
      // pas de WebGL, ou un objet qui ne vient pas : l'image fixe reste, et suit les saisons
      scene = null;
    });
  return chargement;
}
function apresAffichage(f) {
  const quand = () => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 1200 }) : setTimeout(f, 300));
  if (document.readyState === 'complete') quand();
  else addEventListener('load', quand, { once: true });
}
apresAffichage(chargerScene);

// Le légume se penche un peu vers le pointeur (ou le doigt).
addEventListener(
  'pointermove',
  (e) => {
    if (!scene) return;
    const b = hoteCadran.getBoundingClientRect();
    if (b.bottom < 0 || b.top > innerHeight) return;
    scene.pencher((e.clientX - (b.left + b.width / 2)) / (innerWidth / 2), (e.clientY - (b.top + b.height / 2)) / (innerHeight / 2));
  },
  { passive: true },
);

// ---------- En-tête : le petit nom n'apparaît que quand le grand a quitté l'écran ----------
racine.classList.add('au-heros');
new IntersectionObserver(([e]) => racine.classList.toggle('au-heros', e.isIntersecting), { rootMargin: '-64px 0px 0px 0px' }).observe($('.heros__nom'));

// La barre du pouce se range quand le formulaire est à l'écran (il a son propre bouton).
const pouce = $('.pouce');
new IntersectionObserver(([e]) => pouce.classList.toggle('pouce--range', e.isIntersecting), { rootMargin: '0px 0px -30% 0px' }).observe($('#reserver'));

// ---------- Les formules : la formule choisie éclaire ses temps, et fait le compte ----------
const PRIX = { trois: 34, quatre: 58, six: 82 };
const formules = $('#formules');
const temps = $('#temps');
const total = $('#total');
function majTotal() {
  const f = new FormData(formules);
  const choix = f.get('formule') || 'six';
  const accord = f.get('accord') ? 38 : 0;
  temps.dataset.formule = choix;
  total.innerHTML = `Par personne&nbsp;: <strong>${PRIX[choix] + accord}&nbsp;€</strong>${accord ? `, soit ${PRIX[choix]}&nbsp;€ de menu et 38&nbsp;€ de vins` : ''}`;
}
formules.addEventListener('change', () => {
  majTotal();
  const f = new FormData(formules);
  $('#r-formule').value = f.get('formule');
});
formules.addEventListener('submit', (e) => e.preventDefault());

// ---------- Venir : ce qu'il en est aujourd'hui ----------
{
  const j = jour.getDay();
  const ligne = $(`.horaires tr[data-jours~="${j}"]`);
  ligne?.classList.add('ce-jour');
  const dit = $('#aujourdhui');
  const nom = JOURS[j];
  if (j === 1 || j === 2) dit.textContent = `Aujourd’hui ${nom}, la maison est fermée. Elle rouvre mercredi à midi.`;
  else if (j === 0) dit.textContent = 'Aujourd’hui dimanche\u00a0: déjeuner seulement, de 12\u00a0h\u00a015 à 13\u00a0h\u00a045.';
  else dit.textContent = `Aujourd’hui ${nom}\u00a0: déjeuner à partir de 12\u00a0h\u00a015, dîner à partir de 19\u00a0h\u00a030.`;
}

// ---------- Réserver : rien ne part, et la page le dit ----------
{
  const f = $('#reserver');
  const date = $('#r-date');
  const service = $('#r-service');
  const dit = $('#r-saison');
  const retourForm = $('#r-retour');
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const lireDate = () => {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(date.value);
    return m ? new Date(+m[1], m[2] - 1, +m[3]) : null;
  };
  // la prochaine date ouverte, proposée d'office
  const propose = new Date(jour);
  do propose.setDate(propose.getDate() + 1);
  while (propose.getDay() === 1 || propose.getDay() === 2);
  date.min = iso(jour);
  date.value = iso(propose);

  /** Ce qui empêche de venir ce jour-là à ce service, ou rien. */
  function empechement() {
    const d = lireDate();
    if (!d) return 'Choisissez une date.';
    const j = d.getDay();
    if (j === 1 || j === 2) return `La maison est fermée le ${JOURS[j]}. Elle ouvre du mercredi au dimanche midi.`;
    if (j === 0 && service.value === 'diner') return 'Le dimanche, on ne sert que le déjeuner.';
    if ($('#r-formule').value === 'trois' && (service.value === 'diner' || j === 0 || j === 6)) return 'Le déjeuner en trois temps se sert du mercredi au vendredi, à midi.';
    return '';
  }
  function majDate() {
    const d = lireDate();
    const souci = empechement();
    date.setAttribute('aria-invalid', String(Boolean(souci && d && /fermée|dimanche/.test(souci))));
    if (!d) return void (dit.textContent = '');
    if (souci) return void (dit.textContent = souci);
    const s = saisonDeLaDate(d);
    dit.textContent = `Le ${JOURS[d.getDay()]} ${d.getDate() === 1 ? '1er' : d.getDate()} ${MOIS[d.getMonth()]}, vous mangerez le menu ${SAISONS[s].du}. `;
    if (s !== etat.saison) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = 'Le lire';
      b.addEventListener('click', () => {
        allerA(s);
        $('#menu').scrollIntoView();
      });
      dit.append(b);
    }
  }
  for (const c of [date, service, $('#r-formule')]) c.addEventListener('change', majDate);
  majDate();

  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const souci = empechement();
    const manque = [$('#r-nom'), $('#r-tel')].filter((c) => !c.value.trim());
    for (const c of [$('#r-nom'), $('#r-tel')]) c.setAttribute('aria-invalid', String(!c.value.trim()));
    if (souci || manque.length) {
      retourForm.textContent = souci || 'Il manque un nom et un téléphone pour vous rappeler.';
      (souci ? date : manque[0]).focus();
      return;
    }
    const d = lireDate();
    const n = $('#r-couverts').value;
    retourForm.textContent = `Démonstration\u00a0: rien n’a été envoyé. Dans le vrai site, une table de ${n} ${n === '1' ? 'couvert' : 'couverts'} serait demandée pour le ${JOURS[d.getDay()]} ${d.getDate() === 1 ? '1er' : d.getDate()} ${MOIS[d.getMonth()]}, au ${service.value === 'diner' ? 'dîner' : 'déjeuner'}, et vous recevriez une confirmation.`;
    retourForm.focus();
  });
}

majSaison(etat.saison);
lire(cadran.angle);
