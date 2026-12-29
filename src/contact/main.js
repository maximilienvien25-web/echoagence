// Page contact : le visiteur écrit son message, la page l'envoie (`POST /api/contact`, qui le transmet par mail).
// Si l'envoi direct n'est pas possible (fonction pas encore configurée, pas de réseau, erreur), le message n'est pas
// perdu : la page propose de l'ouvrir, déjà rempli, dans Gmail, Outlook ou l'application mail, ou de le copier.
import './style.css';
import { ADRESSE, composer, lienMessagerie, lireReponse, verifier } from './message.js';
import { creerOndes } from './ondes.js';

const formulaire = document.querySelector('.message');
const champs = formulaire.elements;
const saisie = formulaire.querySelector('[data-saisie]');
const envoyer = formulaire.querySelector('[data-envoyer]');
const libelle = envoyer.querySelector('[data-texte]');
const repli = formulaire.querySelector('[data-repli]');
const repliTexte = repli.querySelector('[data-repli-texte]');
const envoye = formulaire.querySelector('[data-envoye]');
const etatAdresse = document.querySelector('.adresse__etat');
const etatMessage = formulaire.querySelector('.message__etat');

const ondes = creerOndes(document.querySelector('.ondes'), document.querySelector('[data-source]'));

const NOMS = { gmail: 'Gmail', outlook: 'Outlook', appli: 'votre application mail' };
const ERREURS = {
  nom: { 'trop-long': 'Ce nom est trop long.' },
  activite: { 'trop-long': 'Ce texte est trop long.' },
  reponse: {
    manquant: 'Indiquez un mail ou un numéro de téléphone.',
    invalide: 'Indiquez un mail ou un numéro de téléphone.',
    'trop-long': 'Ce texte est trop long.',
  },
  message: { manquant: 'Écrivez votre message.', 'trop-long': 'Ce message est trop long.' },
};
const REPLIS = {
  indisponible: 'L’envoi direct n’est pas disponible pour le moment. Votre message est prêt : ouvrez-le dans votre messagerie.',
  echec: 'L’envoi n’a pas marché. Réessayez, ou ouvrez votre message dans votre messagerie.',
};
const DELAI = 12000; // ms avant de renoncer à l'envoi direct

const lire = () => Object.fromEntries(new FormData(formulaire));
const centre = (element) => {
  const r = element.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
};

// --- Erreurs de saisie : sous le champ, annoncées avec lui, effacées dès qu'il est corrigé ----------------------
function marquer(nom, raison) {
  const champ = champs[nom];
  const erreur = document.getElementById(champ.dataset.erreur);
  const texte = raison ? (ERREURS[nom][raison] ?? ERREURS[nom].manquant ?? 'Ce champ est à corriger.') : '';
  erreur.textContent = texte;
  erreur.hidden = !texte;
  champ.setAttribute('aria-invalid', String(Boolean(texte)));
  // l'erreur n'est rattachée au champ que tant qu'elle est affichée (sinon elle serait lue d'avance)
  const ids = (champ.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((id) => id && id !== erreur.id);
  if (texte) ids.push(erreur.id);
  if (ids.length) champ.setAttribute('aria-describedby', ids.join(' '));
  else champ.removeAttribute('aria-describedby');
}

/** Affiche les erreurs trouvées et place le curseur dans le premier champ à corriger. Vrai si tout va bien. */
function montrerErreurs(trouvees) {
  let premier = null;
  for (const nom of ['nom', 'activite', 'reponse', 'message']) {
    marquer(nom, trouvees[nom]);
    if (trouvees[nom]) premier ??= champs[nom];
  }
  premier?.focus();
  return !premier;
}

for (const nom of ['nom', 'activite', 'reponse', 'message']) {
  const champ = champs[nom];
  champ.setAttribute('aria-invalid', 'false');
  let derniere = 0;
  champ.addEventListener('input', (e) => {
    // corrigé : l'erreur s'en va (on n'en fait pas apparaître pendant la frappe)
    if (champ.getAttribute('aria-invalid') === 'true' && !verifier(lire())[nom]) marquer(nom, null);
    // chaque mot écrit lance une petite onde, de là où il s'écrit
    if (e.timeStamp - derniere < 340) return;
    derniere = e.timeStamp;
    ondes.onde(...positionSaisie(champ), { portee: 210, vitesse: 84, force: 0.34 });
  });
}

// là où le texte s'écrit dans le champ, à peu près (pour y faire naître l'onde)
const regle = document.createElement('canvas').getContext('2d');
function positionSaisie(champ) {
  const r = champ.getBoundingClientRect();
  const style = getComputedStyle(champ);
  const ligne = (champ.value.slice(0, champ.selectionStart ?? champ.value.length).split('\n').pop() ?? '').slice(-200);
  let avance = r.width / 2;
  if (regle) {
    regle.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    avance = regle.measureText(ligne).width;
  }
  if (champ.tagName !== 'TEXTAREA') return [r.left + Math.min(avance, r.width), r.bottom - 4];
  const interligne = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.45;
  const lignes = champ.value.slice(0, champ.selectionStart ?? champ.value.length).split('\n').length - 1 + Math.floor(avance / r.width);
  return [r.left + (avance % r.width), Math.min(r.bottom - 4, r.top + (lignes + 1) * interligne + 6 - champ.scrollTop)];
}

// --- Copier -------------------------------------------------------------------------------------------------
async function copier(texte) {
  try {
    await navigator.clipboard.writeText(texte);
    return true;
  } catch {
    // presse-papiers refusé (vieux navigateur, page non sécurisée) : l'ancienne méthode
    const zone = Object.assign(document.createElement('textarea'), { value: texte });
    zone.setAttribute('readonly', '');
    zone.style.cssText = 'position:fixed;opacity:0';
    document.body.append(zone);
    zone.select();
    let fait = false;
    try {
      fait = document.execCommand('copy');
    } catch {}
    zone.remove();
    return fait;
  }
}

/** Pour ouvrir ou copier le message, il suffit qu'il soit écrit. */
const messageEcrit = () => montrerErreurs({ message: verifier(lire()).message });

for (const bouton of document.querySelectorAll('[data-copier]')) {
  bouton.addEventListener('click', async () => {
    if (bouton.dataset.copier === 'adresse') {
      etatAdresse.textContent = (await copier(ADRESSE)) ? 'Adresse copiée.' : 'La copie n’a pas marché : sélectionnez l’adresse à la main.';
      return;
    }
    if (!messageEcrit()) return;
    const { objet, corps } = composer(lire());
    etatMessage.textContent = (await copier(`${objet}\n\n${corps}`))
      ? `Message copié. Collez-le dans un mail à ${ADRESSE}.`
      : 'La copie n’a pas marché : sélectionnez votre message à la main.';
  });
}

// --- Envoi --------------------------------------------------------------------------------------------------
let enCours = false;

function occuper(oui) {
  enCours = oui;
  envoyer.disabled = oui;
  envoyer.setAttribute('aria-busy', String(oui));
  formulaire.classList.toggle('message--envoi', oui);
  libelle.textContent = oui ? 'Envoi en cours…' : envoyer.dataset.libelle;
  if (oui) etatMessage.textContent = '';
}

/** L'envoi direct n'a pas abouti : le message reste là, et s'ouvre dans la messagerie du visiteur. */
function montrerRepli(etat) {
  repliTexte.textContent = REPLIS[etat];
  // envoi direct pas en place : inutile de proposer de réessayer ; sinon le bouton reste, pour un nouvel essai
  envoyer.hidden = etat === 'indisponible';
  envoyer.dataset.libelle = 'Réessayer';
  envoyer.classList.remove('pilule--pleine');
  libelle.textContent = envoyer.dataset.libelle;
  repli.hidden = false;
  repli.focus({ preventScroll: true });
  repli.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

function montrerEnvoye() {
  formulaire.reset();
  for (const nom of ['nom', 'activite', 'reponse', 'message']) marquer(nom, null);
  saisie.hidden = true;
  envoye.hidden = false;
  formulaire.classList.add('message--envoye');
  envoye.focus({ preventScroll: true });
}

formulaire.querySelector('[data-nouveau]').addEventListener('click', () => {
  // retour au formulaire de départ, vide
  envoye.hidden = true;
  saisie.hidden = false;
  repli.hidden = true;
  envoyer.hidden = false;
  envoyer.dataset.libelle = 'Envoyer';
  envoyer.classList.add('pilule--pleine');
  libelle.textContent = envoyer.dataset.libelle;
  formulaire.classList.remove('message--envoye');
  etatMessage.textContent = '';
  champs.message.focus();
});

formulaire.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (enCours || envoyer.hidden) return;
  const donnees = lire();
  if (!montrerErreurs(verifier(donnees))) return;

  occuper(true);
  let resultat;
  try {
    const reponse = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(donnees),
      signal: AbortSignal.timeout?.(DELAI),
    });
    resultat = lireReponse(reponse.status, await reponse.json().catch(() => null));
  } catch {
    resultat = { etat: 'echec' }; // pas de réseau, ou pas de réponse à temps
  }
  occuper(false);

  if (resultat.etat === 'envoye') {
    ondes.onde(...centre(envoyer), { portee: Math.hypot(innerWidth, innerHeight), vitesse: 420, force: 0.85, echos: 3 });
    montrerEnvoye();
  } else if (resultat.etat === 'champs' && !montrerErreurs(resultat.champs)) {
    etatMessage.textContent = 'Le message n’est pas parti : un champ est à corriger.';
  } else {
    montrerRepli(resultat.etat === 'indisponible' ? 'indisponible' : 'echec');
  }
});

for (const bouton of formulaire.querySelectorAll('[data-via]')) {
  bouton.addEventListener('click', () => {
    if (!messageEcrit()) return;
    const via = bouton.dataset.via;
    const lien = lienMessagerie(via, composer(lire()));
    if (via === 'appli') window.location.href = lien;
    else window.open(lien, '_blank', 'noopener');
    ondes.onde(...centre(bouton), { portee: Math.hypot(innerWidth, innerHeight), vitesse: 420, force: 0.7, echos: 3 });
    etatMessage.textContent = `Votre message s’ouvre dans ${NOMS[via]} : il vous reste à l’envoyer.`;
  });
}
