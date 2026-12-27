// Le message de la page contact : ce qu'on écrit dans la messagerie du visiteur, et l'adresse qui l'y ouvre.
// Rien n'est envoyé par le site : on ne fait que préparer le message.
export const ADRESSE = 'contact@echoagence.com';

const propre = (v) => String(v ?? '').trim();

/** Objet et corps du message, à partir des trois champs. Un champ vide n'apparaît pas. */
export function composer({ nom, activite, message }) {
  const n = propre(nom);
  const a = propre(activite);
  const qui = [n, a].filter(Boolean).join(', ');
  return {
    objet: a ? `Projet de site : ${a}` : 'Projet de site',
    corps: [propre(message), qui].filter(Boolean).join('\n\n'),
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
