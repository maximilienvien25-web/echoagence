// Page contact : le message que la page compose et vérifie (`src/contact/message.js`), ce que la fonction d'envoi
// accepte et ce qu'elle répond (`api/contact.js`), et ce que la page doit contenir pour que les deux se parlent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ADRESSE, LIMITES, composer, lienMessagerie, lireReponse, moyenDeReponse, verifier } from '../src/contact/message.js';
import handler, { LIMITES as LIMITES_API, rediger, valider } from '../api/contact.js';

const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const page = lire('contact/index.html');
const api = lire('api/contact.js');

const BON = { nom: 'Léa Martin', activite: 'Pizzeria', reponse: 'lea@exemple.fr', message: 'Bonjour,\nun site ?', site: '' };

// --- La page -------------------------------------------------------------------------------------------------

test('page contact : les quatre champs, le champ-piège, un seul bouton d’envoi, l’adresse en clair', () => {
  for (const nom of ['nom', 'activite', 'reponse', 'message', 'site']) {
    assert.match(page, new RegExp(`<(?:input|textarea)[^>]*\\bname="${nom}"`), nom);
  }
  // obligatoires : le moyen de répondre et le message
  assert.match(page, /<input[^>]*name="reponse"[^>]*\brequired\b/s);
  assert.match(page, /<textarea[^>]*name="message"[^>]*\brequired\b/);
  assert.doesNotMatch(page, /<input[^>]*name="(?:nom|activite)"[^>]*\brequired\b/);
  // le champ-piège : hors du parcours au clavier, caché aux lecteurs d'écran
  assert.match(page, /<div class="piege" aria-hidden="true">[\s\S]*?<input[^>]*name="site"[^>]*tabindex="-1"/);
  assert.equal(page.match(/type="submit"/g).length, 1);
  assert.match(page, /<button[^>]*type="submit"[^>]*>\s*<span data-texte>Envoyer<\/span>/);
  assert.ok(page.includes(ADRESSE));
  assert.doesNotMatch(page, /<form[^>]*\baction=/); // l'envoi passe par main.js, qui gère aussi le repli
  assert.match(lire('vite.config.js'), /contact: resolve\(import\.meta\.dirname, 'contact\/index\.html'\)/);
});

test('page contact : le repli (Gmail, Outlook, application mail, copier) et les états annoncés', () => {
  const repli = page.match(/<div class="repli"[\s\S]*?<\/div>\s*<button class="lien"[^>]*>[^<]*<\/button>\s*<\/div>/);
  assert.ok(repli, 'bloc repli introuvable');
  assert.match(repli[0], /\bhidden\b/); // caché tant que l'envoi direct n'a pas échoué
  for (const via of ['gmail', 'outlook', 'appli']) assert.match(repli[0], new RegExp(`type="button" data-via="${via}"`));
  assert.match(repli[0], /data-copier="message"/);
  assert.match(page, /class="message__etat" role="status" aria-live="polite"/);
  assert.match(page, /class="envoye"[^>]*\bhidden\b/);
  // les longueurs écrites dans la page sont celles que la fonction accepte
  for (const [nom, max] of Object.entries(LIMITES)) {
    assert.match(page, new RegExp(`name="${nom}"[^>]*maxlength="${max}"`, 's'), `maxlength de ${nom}`);
  }
});

test('page contact : l’envoi part vers /api/contact en JSON, et le motif s’arrête quand il le faut', () => {
  const main = lire('src/contact/main.js');
  assert.match(main, /fetch\('\/api\/contact', \{\s*method: 'POST'/);
  assert.match(main, /'Content-Type': 'application\/json'/);
  const ondes = lire('src/contact/ondes.js');
  assert.match(ondes, /prefers-reduced-motion: reduce/);
  assert.match(ondes, /document\.hidden/);
  assert.match(ondes, /visibilitychange/);
  assert.doesNotMatch(ondes, /webgl|from '(?!\.)/i); // toile 2D, aucune bibliothèque
});

// --- Le message côté page ---------------------------------------------------------------------------------------

test('le message : objet selon l’activité, signature sans champ vide, le moyen de répondre en dernier', () => {
  assert.deepEqual(composer({ nom: ' Léa ', activite: 'Pizzeria', message: 'Bonjour' }), {
    objet: 'Projet de site : Pizzeria',
    corps: 'Bonjour\n\nLéa, Pizzeria',
  });
  assert.deepEqual(composer({ nom: '', activite: '', message: 'Bonjour' }), { objet: 'Projet de site', corps: 'Bonjour' });
  assert.deepEqual(composer({ nom: 'Léa', activite: '', reponse: ' 06 12 34 56 78 ', message: 'Bonjour' }), {
    objet: 'Projet de site',
    corps: 'Bonjour\n\nLéa\n06 12 34 56 78',
  });
  assert.equal(composer({ reponse: 'lea@exemple.fr', message: 'Bonjour' }).corps, 'Bonjour\n\nlea@exemple.fr');
});

test('le message s’ouvre dans Gmail, Outlook ou l’application mail, déjà rempli', () => {
  const m = { objet: 'Projet de site : café & thé', corps: 'Bonjour,\nun site ?' };
  const gmail = new URL(lienMessagerie('gmail', m));
  assert.equal(gmail.origin, 'https://mail.google.com');
  assert.equal(gmail.searchParams.get('to'), ADRESSE);
  assert.equal(gmail.searchParams.get('su'), m.objet);
  assert.equal(gmail.searchParams.get('body'), m.corps);
  const outlook = new URL(lienMessagerie('outlook', m));
  assert.equal(outlook.origin, 'https://outlook.live.com');
  assert.equal(outlook.searchParams.get('subject'), m.objet);
  assert.equal(outlook.searchParams.get('body'), m.corps);
  const appli = lienMessagerie('appli', m);
  assert.ok(appli.startsWith(`mailto:${ADRESSE}?subject=`));
  assert.equal(decodeURIComponent(appli.split('&body=')[1]), m.corps);
});

test('un moyen de répondre : un mail ou un téléphone, sans chipoter sur la forme', () => {
  assert.equal(moyenDeReponse('  ').type, 'vide');
  assert.deepEqual(moyenDeReponse(' lea@exemple.fr '), { type: 'mail', valeur: 'lea@exemple.fr', mail: 'lea@exemple.fr' });
  assert.equal(moyenDeReponse('plutôt lea.martin+site@exemple.co.uk, merci').mail, 'lea.martin+site@exemple.co.uk');
  for (const tel of ['06 12 34 56 78', '+33 6 12 34 56 78', '06.12.34.56.78', 'le soir au 0612345678']) {
    assert.equal(moyenDeReponse(tel).type, 'tel', tel);
  }
  for (const rien of ['lea', 'lea@', 'lea@exemple', '@exemple.fr', '12345', '1234567890123456', 'appelez-moi']) {
    assert.equal(moyenDeReponse(rien).type, 'invalide', rien);
  }
});

test('avant l’envoi : le moyen de répondre et le message sont obligatoires, les longueurs bornées', () => {
  assert.deepEqual(verifier(BON), {});
  assert.deepEqual(verifier({ reponse: '06 12 34 56 78', message: 'Bonjour' }), {});
  assert.deepEqual(verifier({}), { reponse: 'manquant', message: 'manquant' });
  assert.deepEqual(verifier({ ...BON, reponse: 'lea@' }), { reponse: 'invalide' });
  assert.deepEqual(verifier({ ...BON, message: ' \n ' }), { message: 'manquant' });
  assert.deepEqual(verifier({ ...BON, nom: 'a'.repeat(LIMITES.nom + 1), message: 'a'.repeat(LIMITES.message + 1) }), {
    nom: 'trop-long',
    message: 'trop-long',
  });
});

test('la réponse de l’envoi : envoyé, champs à corriger, indisponible (repli) ou échec (réessayer ou repli)', () => {
  assert.deepEqual(lireReponse(200, { ok: true }), { etat: 'envoye' });
  assert.deepEqual(lireReponse(400, { erreur: 'champs', champs: { message: 'manquant' } }), {
    etat: 'champs',
    champs: { message: 'manquant' },
  });
  // pas encore configuré (503), pas de fonction du tout (404 en local, 405 sur un hébergement statique)
  for (const statut of [503, 404, 405]) assert.equal(lireReponse(statut, null).etat, 'indisponible', statut);
  // tout le reste : une page d'erreur, Resend en panne, un « 200 » qui n'en est pas un…
  assert.equal(lireReponse(502, { erreur: 'envoi' }).etat, 'echec');
  assert.equal(lireReponse(500, null).etat, 'echec');
  assert.equal(lireReponse(200, null).etat, 'echec');
  assert.equal(lireReponse(400, { erreur: 'refuse' }).etat, 'echec');
  assert.equal(lireReponse(400, { erreur: 'champs' }).etat, 'echec');
});

// --- La fonction d'envoi : ce qu'elle accepte --------------------------------------------------------------------

test('fonction : mêmes longueurs que la page, et la page et la fonction jugent pareil', () => {
  assert.deepEqual(LIMITES_API, LIMITES);
  const essais = [
    BON,
    { reponse: '06 12 34 56 78', message: 'Bonjour' },
    {},
    { ...BON, reponse: 'lea@' },
    { ...BON, reponse: '12345' },
    { ...BON, reponse: 'le soir au 0612345678' },
    { ...BON, message: '   ' },
    { ...BON, activite: 'a'.repeat(LIMITES.activite + 1) },
    { ...BON, reponse: `${'a'.repeat(LIMITES.reponse)}@exemple.fr` },
  ];
  for (const essai of essais) {
    const fonction = valider(essai);
    assert.deepEqual(fonction.ok ? {} : fonction.champs, verifier(essai), JSON.stringify(essai).slice(0, 80));
  }
});

test('fonction : un message valable ressort nettoyé, le mail n’est gardé pour « répondre à » que s’il est sûr', () => {
  const lu = valider({ ...BON, nom: '  Léa \r\n Martin ', message: 'Bonjour,\r\nun site ?\u0000\n\n\n\n\n\nMerci' });
  assert.equal(lu.ok, true);
  assert.deepEqual(lu.donnees, {
    nom: 'Léa Martin',
    activite: 'Pizzeria',
    reponse: 'lea@exemple.fr',
    message: 'Bonjour,\nun site ?\n\n\nMerci',
    mail: 'lea@exemple.fr',
  });
  // un téléphone : pas de « répondre à »
  assert.equal(valider({ reponse: '06 12 34 56 78', message: 'Bonjour' }).donnees.mail, null);
  // un mail à l'intérieur d'une phrase : c'est lui, et lui seul, qu'on garde
  assert.equal(valider({ reponse: 'plutôt lea@exemple.fr', message: 'Bonjour' }).donnees.mail, 'lea@exemple.fr');
  // un mail accepté comme moyen de répondre mais de forme inhabituelle : il reste dans le texte, pas en « répondre à »
  for (const reponse of ['léa@exemple.fr', 'lea"x"@exemple.fr', 'lea@exemple.fr\r\nBcc: tous@exemple.fr']) {
    const r = valider({ reponse, message: 'Bonjour' });
    assert.equal(r.ok, true, reponse);
    assert.ok(r.donnees.mail === null || /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+$/.test(r.donnees.mail), reponse);
    assert.doesNotMatch(r.donnees.reponse, /[\r\n]/);
  }
  assert.equal(valider({ reponse: 'léa@exemple.fr', message: 'Bonjour' }).donnees.mail, null);
});

test('fonction : ce qu’elle refuse', () => {
  for (const corps of [null, undefined, 'texte', 42, [], [BON]]) assert.deepEqual(valider(corps), { ok: false, erreur: 'format' });
  assert.deepEqual(valider({ ...BON, message: 42 }), { ok: false, erreur: 'format' });
  assert.deepEqual(valider({ ...BON, nom: { a: 1 } }), { ok: false, erreur: 'format' });
  // le champ-piège rempli : un robot
  assert.deepEqual(valider({ ...BON, site: 'https://exemple.com' }), { ok: false, erreur: 'refuse' });
  assert.deepEqual(valider({ ...BON, site: 0 }), { ok: false, erreur: 'refuse' });
  assert.deepEqual(valider({}), { ok: false, erreur: 'champs', champs: { reponse: 'manquant', message: 'manquant' } });
  assert.deepEqual(valider({ ...BON, reponse: 'lea@' }).champs, { reponse: 'invalide' });
  assert.deepEqual(valider({ ...BON, message: 'a'.repeat(LIMITES.message + 1) }).champs, { message: 'trop-long' });
  assert.deepEqual(valider({ ...BON, message: 'a'.repeat(LIMITES.message) }).ok, true);
  assert.deepEqual(valider({ ...BON, nom: 'a'.repeat(100_000) }).champs, { nom: 'trop-long' });
});

test('fonction : le mail reçu par l’agence, en texte brut', () => {
  assert.deepEqual(rediger(valider(BON).donnees), {
    objet: 'Projet de site : Pizzeria',
    texte: 'Message reçu depuis la page contact du site.\n\nNom : Léa Martin\nActivité : Pizzeria\nPour répondre : lea@exemple.fr\n\nBonjour,\nun site ?',
  });
  const sans = rediger(valider({ reponse: '06 12 34 56 78', message: 'Bonjour' }).donnees);
  assert.equal(sans.objet, 'Message depuis la page contact');
  assert.match(sans.texte, /Nom : non précisé\nActivité : non précisée\nPour répondre : 06 12 34 56 78/);
  // l'objet tient sur une ligne, quoi qu'écrive le visiteur
  assert.doesNotMatch(rediger(valider({ ...BON, activite: 'Pizzeria\r\nBcc: tous@exemple.fr' }).donnees).objet, /[\r\n]/);
});

// --- La fonction d'envoi : ce qu'elle répond ---------------------------------------------------------------------

/** Appelle la fonction comme le ferait Vercel, avec de fausses variables d'environnement et un faux Resend. */
async function appeler({ method = 'POST', body = BON, headers = {}, env = {}, resend } = {}) {
  const avant = { fetch: globalThis.fetch, erreur: console.error };
  const noms = ['RESEND_API_KEY', 'CONTACT_VERS', 'CONTACT_DE'];
  const anciennes = Object.fromEntries(noms.map((n) => [n, process.env[n]]));
  for (const n of noms) {
    if (env[n] === undefined) delete process.env[n];
    else process.env[n] = env[n];
  }
  const appels = [];
  const journal = [];
  globalThis.fetch = async (url, options) => {
    appels.push({ url, options });
    return resend ? resend() : { ok: true, status: 200 };
  };
  console.error = (...a) => journal.push(a.join(' '));
  const res = {
    statusCode: 0,
    entetes: {},
    texte: '',
    setHeader(nom, valeur) {
      this.entetes[nom.toLowerCase()] = valeur;
    },
    end(texte = '') {
      this.texte = texte;
    },
  };
  try {
    await handler({ method, body, headers: { host: 'exemple.test', 'content-type': 'application/json', ...headers } }, res);
  } finally {
    globalThis.fetch = avant.fetch;
    console.error = avant.erreur;
    for (const n of noms) {
      if (anciennes[n] === undefined) delete process.env[n];
      else process.env[n] = anciennes[n];
    }
  }
  return { statut: res.statusCode, corps: JSON.parse(res.texte), entetes: res.entetes, appels, journal };
}
const ENV = { RESEND_API_KEY: 'cle-de-test', CONTACT_VERS: 'boite@exemple.test', CONTACT_DE: 'echo <site@exemple.test>' };

test('fonction : POST seulement', async () => {
  for (const method of ['GET', 'PUT', 'DELETE', 'OPTIONS']) {
    const r = await appeler({ method, env: ENV });
    assert.equal(r.statut, 405, method);
    assert.equal(r.entetes.allow, 'POST');
    assert.equal(r.appels.length, 0);
  }
});

test('fonction : tant qu’une variable manque, 503 « non-configure » et rien ne part', async () => {
  for (const manque of [null, 'RESEND_API_KEY', 'CONTACT_VERS', 'CONTACT_DE']) {
    const r = await appeler({ env: manque ? { ...ENV, [manque]: undefined } : {} });
    assert.equal(r.statut, 503, String(manque));
    assert.deepEqual(r.corps, { erreur: 'non-configure' });
    assert.equal(r.appels.length, 0);
  }
  assert.equal((await appeler({ env: { ...ENV, CONTACT_VERS: ' , ' } })).statut, 503);
});

test('fonction : un message refusé ne part pas (400), ni celui d’un autre site (403)', async () => {
  const vide = await appeler({ body: {}, env: ENV });
  assert.equal(vide.statut, 400);
  assert.deepEqual(vide.corps, { erreur: 'champs', champs: { reponse: 'manquant', message: 'manquant' } });
  const robot = await appeler({ body: { ...BON, site: 'x' }, env: ENV });
  assert.equal(robot.statut, 400);
  assert.deepEqual(robot.corps, { erreur: 'refuse' });
  assert.equal((await appeler({ body: '{mal formé', env: ENV })).statut, 400);
  assert.equal((await appeler({ body: JSON.stringify(BON), env: ENV })).statut, 200); // corps laissé en texte : lu quand même
  const ailleurs = await appeler({ headers: { origin: 'https://ailleurs.test' }, env: ENV });
  assert.equal(ailleurs.statut, 403);
  assert.equal((await appeler({ headers: { origin: 'https://exemple.test' }, env: ENV })).statut, 200);
  assert.equal((await appeler({ headers: { 'content-length': '999999' }, env: ENV })).statut, 413);
  for (const r of [vide, robot, ailleurs]) assert.equal(r.appels.length, 0);
});

test('fonction : le message part chez Resend avec les seules variables d’environnement', async () => {
  const r = await appeler({ env: { ...ENV, CONTACT_VERS: 'boite@exemple.test, autre@exemple.test' } });
  assert.equal(r.statut, 200);
  assert.deepEqual(r.corps, { ok: true });
  assert.equal(r.entetes['cache-control'], 'no-store');
  assert.equal(r.appels.length, 1);
  const { url, options } = r.appels[0];
  assert.equal(url, 'https://api.resend.com/emails');
  assert.equal(options.method, 'POST');
  assert.equal(options.headers.Authorization, 'Bearer cle-de-test');
  assert.deepEqual(JSON.parse(options.body), {
    from: 'echo <site@exemple.test>',
    to: ['boite@exemple.test', 'autre@exemple.test'],
    subject: 'Projet de site : Pizzeria',
    text: 'Message reçu depuis la page contact du site.\n\nNom : Léa Martin\nActivité : Pizzeria\nPour répondre : lea@exemple.fr\n\nBonjour,\nun site ?',
    reply_to: 'lea@exemple.fr',
  });
  // un téléphone : pas de « répondre à »
  const tel = await appeler({ body: { reponse: '06 12 34 56 78', message: 'Bonjour' }, env: ENV });
  assert.equal('reply_to' in JSON.parse(tel.appels[0].options.body), false);
});

test('fonction : si Resend échoue, 502 sans aucun détail pour le visiteur', async () => {
  const refus = await appeler({
    env: ENV,
    resend: () => ({ ok: false, status: 403, json: async () => ({ message: 'détail interne de Resend' }), text: async () => 'détail interne de Resend' }),
  });
  assert.equal(refus.statut, 502);
  assert.deepEqual(refus.corps, { erreur: 'envoi' });
  assert.doesNotMatch(refus.journal.join('\n'), /cle-de-test|lea@exemple|Bonjour/); // ni la clé ni le message dans les journaux
  const panne = await appeler({
    env: ENV,
    resend: () => {
      throw new Error('cle-de-test dans une erreur réseau');
    },
  });
  assert.equal(panne.statut, 502);
  assert.deepEqual(panne.corps, { erreur: 'envoi' });
  assert.doesNotMatch(panne.journal.join('\n'), /cle-de-test/);
});

test('fonction : rien de secret ni de personnel dans le code (le dépôt est public)', () => {
  assert.doesNotMatch(api, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i); // aucune adresse
  assert.doesNotMatch(api, /\bre_[A-Za-z0-9_]{8,}/); // aucune clé Resend
  assert.doesNotMatch(api, /^import\s/m); // aucune dépendance
  for (const variable of ['RESEND_API_KEY', 'CONTACT_VERS', 'CONTACT_DE']) assert.match(api, new RegExp(`${variable}: `));
  assert.match(api, /export default async function handler\(req, res\)/);
});
