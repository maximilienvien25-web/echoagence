// Fonction Vercel (`POST /api/contact`) : reçoit le message de la page contact et l'envoie par mail avec Resend.
// Le dépôt est public : rien de secret ni de personnel ici. Tout vient des variables d'environnement de Vercel :
//   RESEND_API_KEY  la clé Resend
//   CONTACT_VERS    l'adresse qui reçoit les messages (plusieurs : séparées par des virgules)
//   CONTACT_DE      l'expéditeur, sur un domaine vérifié chez Resend (« echo <contact@domaine> »)
// Tant qu'une des trois manque, la fonction répond 503 « non-configure » et la page propose au visiteur d'ouvrir
// son message dans sa propre messagerie (`src/contact/main.js`).

/** Longueurs acceptées, les mêmes que dans `src/contact/message.js`. */
export const LIMITES = { nom: 120, activite: 160, reponse: 200, message: 5000 };

const RESEND = 'https://api.resend.com/emails';
const POIDS_MAX = 64_000; // octets : bien plus qu'un message aux longueurs ci-dessus
const DELAI = 8000; // ms laissées à Resend

// un mail quelque part dans le texte (la page applique la même règle)
const MAIL = /[^\s@<>,;:()]+@[^\s@<>,;:()]+\.[^\s@<>,;:().]{2,}/;
// le seul mail qu'on accepte de mettre en « répondre à » : forme simple, sans rien d'exotique
const MAIL_STRICT = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]{1,63}(?:\.[A-Za-z0-9-]{1,63})+$/;

/** Sur une ligne, sans caractère de contrôle (rien qui puisse casser un objet de mail). */
const uneLigne = (v) =>
  v
    .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Texte libre : les retours à la ligne restent, les autres caractères de contrôle partent. */
const texteLibre = (v) =>
  v
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g, '')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();

/**
 * Vérifie ce que la page envoie. Rend `{ ok: true, donnees }` (champs nettoyés, et `mail` si le moyen de réponse
 * est un mail sûr), ou `{ ok: false, erreur, champs? }` :
 *   `format`  ce n'est pas un objet de textes ;
 *   `refuse`  le champ-piège, invisible pour un visiteur, est rempli (un robot) ;
 *   `champs`  des champs sont à corriger, détaillés dans `champs` (`manquant`, `invalide`, `trop-long`).
 */
export function valider(corps) {
  if (!corps || typeof corps !== 'object' || Array.isArray(corps)) return { ok: false, erreur: 'format' };
  if (corps.site !== undefined && corps.site !== '') return { ok: false, erreur: 'refuse' };

  const champs = {};
  const lus = {};
  for (const nom of Object.keys(LIMITES)) {
    const brut = corps[nom] ?? '';
    if (typeof brut !== 'string') return { ok: false, erreur: 'format' };
    // bien trop long : inutile de le nettoyer
    if (brut.length > LIMITES[nom] * 4) champs[nom] = 'trop-long';
    lus[nom] = champs[nom] ? '' : nom === 'message' ? texteLibre(brut) : uneLigne(brut);
    if (lus[nom].length > LIMITES[nom]) champs[nom] = 'trop-long';
  }

  let mail = null;
  if (!champs.reponse) {
    const trouve = lus.reponse.match(MAIL);
    const chiffres = lus.reponse.replace(/\D/g, '').length;
    if (!lus.reponse) champs.reponse = 'manquant';
    else if (trouve) mail = MAIL_STRICT.test(trouve[0]) ? trouve[0] : null;
    else if (lus.reponse.includes('@') || chiffres < 6 || chiffres > 15) champs.reponse = 'invalide';
  }
  if (!champs.message && !lus.message) champs.message = 'manquant';

  if (Object.keys(champs).length) return { ok: false, erreur: 'champs', champs };
  return { ok: true, donnees: { ...lus, mail } };
}

/** L'objet et le texte du mail que l'agence reçoit (texte brut : rien de ce qu'écrit le visiteur n'est interprété). */
export function rediger({ nom, activite, reponse, message }) {
  return {
    objet: activite ? `Projet de site : ${activite}` : 'Message depuis la page contact',
    texte: [
      'Message reçu depuis la page contact du site.',
      [`Nom : ${nom || 'non précisé'}`, `Activité : ${activite || 'non précisée'}`, `Pour répondre : ${reponse}`].join('\n'),
      message,
    ].join('\n\n'),
  };
}

function repondre(res, statut, objet) {
  res.statusCode = statut;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(objet));
}

/** Un formulaire d'un autre site n'a pas à poster ici : si le navigateur annonce une origine, c'est la nôtre. */
function memeOrigine(req) {
  const origine = req.headers.origin;
  if (!origine) return true;
  try {
    const hote = new URL(origine).host;
    return hote === req.headers.host || hote === req.headers['x-forwarded-host'];
  } catch {
    return false;
  }
}

/** Le corps de la requête, en objet. Vercel le lit déjà ; sinon on le lit nous-mêmes, sans dépasser POIDS_MAX. */
async function lireCorps(req) {
  let corps = req.body; // peut lever une erreur si le JSON est mal formé
  if (corps === undefined) {
    const morceaux = [];
    let poids = 0;
    for await (const morceau of req) {
      poids += morceau.length;
      if (poids > POIDS_MAX) throw new Error('trop lourd');
      morceaux.push(morceau);
    }
    corps = Buffer.concat(morceaux);
  }
  if (Buffer.isBuffer(corps)) corps = corps.toString('utf8');
  if (typeof corps === 'string') {
    if (corps.length > POIDS_MAX) throw new Error('trop lourd');
    corps = JSON.parse(corps);
  }
  return corps;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return repondre(res, 405, { erreur: 'methode' });
  }
  if (!memeOrigine(req)) return repondre(res, 403, { erreur: 'origine' });
  if (Number(req.headers['content-length']) > POIDS_MAX) return repondre(res, 413, { erreur: 'format' });

  let corps;
  try {
    corps = await lireCorps(req);
  } catch {
    return repondre(res, 400, { erreur: 'format' });
  }
  const lu = valider(corps);
  if (!lu.ok) return repondre(res, 400, lu.champs ? { erreur: lu.erreur, champs: lu.champs } : { erreur: lu.erreur });

  const { RESEND_API_KEY: cle, CONTACT_VERS: vers, CONTACT_DE: de } = process.env;
  const destinataires = (vers ?? '')
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean);
  if (!cle || !de || !destinataires.length) return repondre(res, 503, { erreur: 'non-configure' });

  const { objet, texte } = rediger(lu.donnees);
  try {
    const envoi = await fetch(RESEND, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: de,
        to: destinataires,
        subject: objet,
        text: texte,
        ...(lu.donnees.mail ? { reply_to: lu.donnees.mail } : {}),
      }),
      signal: AbortSignal.timeout(DELAI),
    });
    if (!envoi.ok) {
      // le détail reste dans les journaux de Vercel (le code seulement : ni la clé, ni le message) ; le visiteur
      // n'en voit rien
      console.error(`contact : Resend a répondu ${envoi.status}`);
      return repondre(res, 502, { erreur: 'envoi' });
    }
  } catch (e) {
    console.error(`contact : Resend injoignable (${e?.name ?? 'erreur'})`);
    return repondre(res, 502, { erreur: 'envoi' });
  }
  return repondre(res, 200, { ok: true });
}
