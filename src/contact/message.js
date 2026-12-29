// Le message de la page contact : ce que le visiteur a écrit, vérifié puis mis en forme.
// La page l'envoie à `/api/contact` ; si l'envoi direct n'est pas possible, le même message s'ouvre, déjà rempli,
// dans Gmail, Outlook ou l'application mail du visiteur (l'adresse ci-dessous est celle de l'agence, déjà publique).
export const ADRESSE = 'contact@echoagence.com';

/** Longueurs acceptées, les mêmes que dans `api/contact.js` (un test vérifie qu'elles restent d'accord). */
export const LIMITES = { nom: 120, activite: 160, reponse: 200, message: 5000 };

const propre = (v) => String(v ?? '').trim();

// un mail quelque part dans le texte (« lea@exemple.fr », « plutôt lea@exemple.fr »)
const MAIL = /[^\s@<>,;:()]+@[^\s@<>,;:()]+\.[^\s@<>,;:().]{2,}/;

/**
 * Ce que le visiteur laisse pour qu'on lui réponde : un mail, un téléphone, ou rien d'utilisable.
 * Volontairement large (on ne refuse pas un vrai contact pour une question de forme) : un mail quelque part dans
 * le texte, ou bien de 6 à 15 chiffres.
 */
export function moyenDeReponse(texte) {
  const t = propre(texte);
  if (!t) return { type: 'vide', valeur: '' };
  const mail = t.match(MAIL);
  if (mail) return { type: 'mail', valeur: t, mail: mail[0] };
  const chiffres = t.replace(/\D/g, '').length;
  if (!t.includes('@') && chiffres >= 6 && chiffres <= 15) return { type: 'tel', valeur: t };
  return { type: 'invalide', valeur: t };
}

/** Les champs à corriger avant l'envoi : `{}` si tout va bien, sinon `{ reponse?, message? }`. */
export function verifier({ nom, activite, reponse, message }) {
  const champs = {};
  if (propre(nom).length > LIMITES.nom) champs.nom = 'trop-long';
  if (propre(activite).length > LIMITES.activite) champs.activite = 'trop-long';
  const moyen = moyenDeReponse(reponse);
  if (moyen.type === 'vide') champs.reponse = 'manquant';
  else if (moyen.type === 'invalide') champs.reponse = 'invalide';
  else if (moyen.valeur.length > LIMITES.reponse) champs.reponse = 'trop-long';
  const m = propre(message);
  if (!m) champs.message = 'manquant';
  else if (m.length > LIMITES.message) champs.message = 'trop-long';
  return champs;
}

/** Objet et corps du message, à partir des champs. Un champ vide n'apparaît pas. */
export function composer({ nom, activite, reponse, message }) {
  const n = propre(nom);
  const a = propre(activite);
  const qui = [n, a].filter(Boolean).join(', ');
  const signature = [qui, propre(reponse)].filter(Boolean).join('\n');
  return {
    objet: a ? `Projet de site : ${a}` : 'Projet de site',
    corps: [propre(message), signature].filter(Boolean).join('\n\n'),
  };
}

/** L'adresse qui ouvre le message, déjà rempli, dans Gmail, Outlook ou l'application mail. */
export function lienMessagerie(via, { objet, corps }) {
  const o = encodeURIComponent(objet);
  const c = encodeURIComponent(corps);
  const a = encodeURIComponent(ADRESSE);
  if (via === 'gmail') return `https://mail.google.com/mail/?view=cm&fs=1&to=${a}&su=${o}&body=${c}`;
  if (via === 'outlook') return `https://outlook.live.com/mail/0/deeplink/compose?to=${a}&subject=${o}&body=${c}`;
  return `mailto:${ADRESSE}?subject=${o}&body=${c}`;
}

/**
 * Ce que la réponse de `/api/contact` veut dire pour la page :
 * `envoye`, `champs` (à corriger), `indisponible` (envoi direct pas en place : on passe par la messagerie du
 * visiteur) ou `echec` (ça n'a pas marché cette fois : réessayer, ou passer par la messagerie).
 */
export function lireReponse(statut, corps) {
  if (statut >= 200 && statut < 300 && corps?.ok === true) return { etat: 'envoye' };
  if (statut === 400 && corps?.erreur === 'champs' && corps.champs && typeof corps.champs === 'object') {
    return { etat: 'champs', champs: corps.champs };
  }
  if (statut === 404 || statut === 405 || statut === 501 || statut === 503) return { etat: 'indisponible' };
  return { etat: 'echec' };
}
