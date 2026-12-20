// Fonctions pures de la coordination (présence et messages). Tests : scripts/coord-lib.test.mjs.
export const OUBLI_HEURES = 4;

export function slug(texte) {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const heure = (iso) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

export function lignePresence(p, maintenant) {
  const heures = (new Date(maintenant) - new Date(p.depuis)) / 3_600_000;
  const fichiers = p.fichiers?.length ? ` (fichiers : ${p.fichiers.join(', ')})` : '';
  const oubli =
    heures > OUBLI_HEURES
      ? ` ; commencé il y a plus de ${OUBLI_HEURES} h, peut-être oublié : vérifier avec ${p.qui}`
      : '';
  return `${p.qui} travaille sur le projet depuis ${heure(p.depuis)} : « ${p.sujet} »${fichiers}${oubli}`;
}

export function changements(avant, apres) {
  const cle = (p) => `${slug(p.qui)}|${p.depuis}`;
  const avantCles = new Set(avant.map(cle));
  const apresCles = new Set(apres.map(cle));
  return {
    arrives: apres.filter((p) => !avantCles.has(cle(p))),
    partis: avant.filter((p) => !apresCles.has(cle(p))),
  };
}

export function chevauchements(mesFichiers, autres) {
  const miens = new Set(mesFichiers);
  return autres.flatMap((p) => (p.fichiers ?? []).filter((f) => miens.has(f)).map((fichier) => ({ qui: p.qui, fichier })));
}

export const nomMessage = (quand, qui) => `${quand.replace(/[:.]/g, '-')}-${slug(qui)}.md`;

export function texteMessage({ de, quand, sujet, texte, reponseA }) {
  return [
    '---',
    `de: ${de}`,
    `date: ${quand}`,
    `sujet: ${sujet}`,
    ...(reponseA ? [`reponse_a: ${reponseA}`] : []),
    '---',
    '',
    texte,
    '',
  ].join('\n');
}

export function lireEntete(contenu) {
  const texte = contenu.replace(/\r\n/g, '\n');
  const m = texte.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { corps: texte.trim() };
  const entete = Object.fromEntries(
    m[1].split('\n').map((ligne) => {
      const i = ligne.indexOf(':');
      return [ligne.slice(0, i).trim(), ligne.slice(i + 1).trim()];
    }),
  );
  return { ...entete, corps: m[2].trim() };
}

export function nonLus(messages, moi, depuis) {
  return messages
    .filter((m) => m.de && m.date && slug(m.de) !== slug(moi) && (!depuis || m.date > depuis))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// Un message de coordination est public : refuse ce qui ressemble à une clé, un jeton ou un mot de passe.
const MOTIFS_SECRETS = [
  /\bsk-[A-Za-z0-9_-]{8,}/,
  /\bghp_[A-Za-z0-9]{8,}/,
  /\bgithub_pat_[A-Za-z0-9_]{8,}/,
  /\bAKIA[0-9A-Z]{8,}/,
  /-----BEGIN/,
  /password\s*=/i,
  /mot de passe\s*:/i,
];
export const contientSecret = (texte) => MOTIFS_SECRETS.some((motif) => motif.test(texte));
