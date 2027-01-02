// Osteria Lucia : démarrage. Tout le texte est dans la page ; ce fichier dessine le fil et fait vivre le formulaire.
import { creerFil } from './fil.js';
import { ORDI, TEL } from './traces.js';

const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
const etroit = matchMedia('(max-width: 760px)');
const page = document.getElementById('page');

// ───────── Il filo ─────────
const parametres = new URLSearchParams(location.search);
const fil = creerFil({
  page,
  dessous: document.getElementById('fil-dessous'),
  dessus: document.getElementById('fil-dessus'),
  reduit,
  montrerPoints: parametres.get('fil') === 'points', // outil de réglage : tout le tracé et ses points d’appui
  reglages: () =>
    etroit.matches
      ? { points: TEL, unite: innerWidth / 390, largeur: 9, bord: 2, ligne: 0.6, elan: 0.22 }
      : { points: ORDI, unite: Math.min(1.25, Math.max(0.7, innerWidth / 1440)), largeur: Math.round(Math.min(15, Math.max(10, innerWidth / 108))), bord: 2.5, ligne: 0.64, elan: 0.1 },
});

// le tracé dépend de la largeur du mot « Lucia » : on attend la police du titre
const polices = document.fonts?.ready ?? Promise.resolve();
Promise.race([polices, new Promise((r) => setTimeout(r, 1800))]).then(() => {
  fil.demarrer({ delai: 520 });
  document.fonts?.ready.then(() => fil.refaire());
});

// ───────── La barre d’action s’efface devant le formulaire ─────────
const pouce = document.getElementById('pouce');
const reserver = document.getElementById('reserver');
if ('IntersectionObserver' in window) {
  // sur ordinateur, le bouton se poserait aussi sur les liens du pied de page : il reste rangé jusqu’au bout
  const vus = new Set();
  const garde = new IntersectionObserver(
    (entrees) => {
      for (const e of entrees) vus[e.isIntersecting ? 'add' : 'delete'](e.target);
      pouce.classList.toggle('range', vus.has(reserver) || (!etroit.matches && vus.has(pied)));
    },
    { rootMargin: '-35% 0px -35% 0px' },
  );
  const pied = document.querySelector('.pied');
  garde.observe(reserver);
  garde.observe(pied);
}

// ───────── Le formulaire : il ne part nulle part, et il le dit ─────────
const formulaire = document.getElementById('formulaire');
const etat = document.getElementById('etat');
const date = formulaire.elements.date;
const couverts = formulaire.elements.couverts;

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ouvert = (d) => d.getDay() >= 2 && d.getDay() <= 6; // du mardi au samedi
const prochain = new Date();
while (!ouvert(prochain)) prochain.setDate(prochain.getDate() + 1);
date.min = iso(new Date());
date.value = iso(prochain);

for (const bouton of formulaire.querySelectorAll('.compteur-bouton')) {
  bouton.addEventListener('click', () => {
    const n = Math.min(8, Math.max(1, (Number(couverts.value) || 1) + Number(bouton.dataset.pas)));
    couverts.value = n;
    marquer(couverts, '');
  });
}

function marquer(champ, message) {
  const boite = champ.closest('.champ');
  boite.classList.toggle('erreur', Boolean(message));
  champ.setAttribute('aria-invalid', message ? 'true' : 'false');
  let ligne = boite.querySelector('.champ-msg');
  if (!message) {
    ligne?.remove();
    champ.removeAttribute('aria-describedby');
    return;
  }
  if (!ligne) {
    ligne = document.createElement('p');
    ligne.className = 'champ-msg';
    ligne.id = `${champ.id}-msg`;
    boite.append(ligne);
    champ.setAttribute('aria-describedby', ligne.id);
  }
  ligne.textContent = message;
}

function verifier() {
  const erreurs = [];
  const jour = date.value ? new Date(`${date.value}T12:00`) : null;
  let m = '';
  if (!jour) m = 'Choisissez un jour.';
  else if (date.value < date.min) m = 'Ce jour est déjà passé.';
  else if (!ouvert(jour)) m = 'Fermé le dimanche et le lundi.';
  marquer(date, m);
  if (m) erreurs.push(date);

  const n = Number(couverts.value);
  m = !Number.isInteger(n) || n < 1 ? 'Combien serez-vous\u202f?' : n > 8 ? 'Au-delà de huit, appelez-nous.' : '';
  marquer(couverts, m);
  if (m) erreurs.push(couverts);

  const nom = formulaire.elements.nom;
  m = nom.value.trim() ? '' : 'À quel nom\u202f?';
  marquer(nom, m);
  if (m) erreurs.push(nom);
  return { erreurs, jour, n, nom: nom.value.trim() };
}

formulaire.addEventListener('submit', (e) => {
  e.preventDefault();
  const { erreurs, jour, n, nom } = verifier();
  if (erreurs.length) {
    erreurs[0].focus();
    return;
  }
  const quand = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(jour);
  const heure = formulaire.elements.heure.selectedOptions[0].textContent;
  const fort = document.createElement('strong');
  fort.textContent = `C’est noté, ${nom}\u00a0: ${n === 1 ? 'une assiette' : `${n} assiettes`}, ${quand} à ${heure}.`;
  etat.replaceChildren(fort, 'Démonstration\u00a0: rien n’a été envoyé. Dans la vraie vie, Chiara aurait déjà mis l’eau à bouillir.');
  etat.classList.add('note');
});
for (const champ of [date, couverts, formulaire.elements.nom]) {
  champ.addEventListener('input', () => champ.closest('.champ').classList.contains('erreur') && verifier());
}

// ───────── « Venir » : où en est le service, à l’heure de Marseille ─────────
const aujourdhui = document.getElementById('aujourdhui');
try {
  const morceaux = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date())
      .map((m) => [m.type, m.value]),
  );
  const jour = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(morceaux.weekday);
  const minutes = Number(morceaux.hour) * 60 + Number(morceaux.minute);
  const sert = jour >= 2 && jour <= 6;
  let phrase;
  if (sert && minutes < 12 * 60) phrase = 'Aujourd’hui, on sert à midi, puis à 19\u00a0h\u00a030.';
  else if (sert && minutes < 14 * 60) phrase = 'En ce moment, on sert. Jusqu’à 14\u00a0h, puis ce soir dès 19\u00a0h\u00a030.';
  else if (sert && minutes < 19 * 60 + 30) phrase = 'Ce soir, on ouvre à 19\u00a0h\u00a030.';
  else if (sert && minutes < 22 * 60) phrase = 'En ce moment, on sert. Jusqu’à 22\u00a0h.';
  else if (jour >= 2 && jour <= 5) phrase = 'C’est fini pour ce soir. On rouvre demain à midi.';
  else if (jour === 1) phrase = 'Fermé aujourd’hui. On rouvre demain à midi.';
  else phrase = 'Fermé jusqu’à mardi midi\u00a0: on fait le marché, et la sieste.';
  aujourdhui.textContent = phrase;
  aujourdhui.hidden = false;
} catch {
  // pas d’horloge fiable : la grille des horaires suffit
}
