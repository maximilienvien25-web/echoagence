// Coordination entre Emile et Maximilien (et leurs Claude), sur la branche git `coordination` :
// présence en temps réel (presence/<nom>.json) et messages (messages/*.md). Mode d'emploi : CLAUDE.md.
//   npm run coord -- debut "<sujet>" [fichiers…]
//   npm run coord -- fin [--silencieux]
//   npm run coord -- etat [--hook] [--tout]
//   npm run coord -- message "<sujet>" "<texte>" [--reponse-a <fichier>]
//   npm run coord -- lire
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  changements, chevauchements, contientSecret, lignePresence, lireEntete, nomMessage, nonLus, slug, texteMessage,
} from './coord-lib.mjs';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const COORD = join(RACINE, '.coord');
const VU = join(RACINE, '.coord-vu.json');

const [commande, ...args] = process.argv.slice(2);
const hook = args.includes('--hook');
const silencieux = args.includes('--silencieux');

// En mode hook ou silencieux, git ne doit jamais attendre quelqu'un : pas d'invite d'identifiants, délai court.
const discret = hook || silencieux;
const ENV = discret
  ? {
      ...process.env,
      GIT_TERMINAL_PROMPT: '0',
      GCM_INTERACTIVE: 'never',
      ...(process.env.GIT_SSH_COMMAND ? {} : { GIT_SSH_COMMAND: 'ssh -o BatchMode=yes' }),
    }
  : process.env;
const DELAI_GIT = discret ? 8000 : 15000;
const git = (args, cwd = COORD) =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: DELAI_GIT, env: ENV }).trim();

const maintenant = new Date().toISOString();
let moi;

function preparer() {
  if (!existsSync(COORD)) {
    git(['worktree', 'prune'], RACINE);
    git(['fetch', '-q', 'origin', 'coordination'], RACINE);
    // en HEAD détaché : la branche locale `coordination` peut déjà être utilisée par un autre worktree
    git(['worktree', 'add', '-q', '--detach', COORD, 'origin/coordination'], RACINE);
  }
  else {
    if (!existsSync(join(COORD, '.git'))) throw new Error('le dossier .coord est abîmé (pas de .git) : supprimez-le, il sera recréé');
    if (git(['status', '--porcelain'])) nettoyer();
  }
  git(['pull', '-q', '--rebase', 'origin', 'coordination']);
  // un commit resté local (envoi raté la fois d'avant) part maintenant
  if (Number(git(['rev-list', '--count', 'origin/coordination..HEAD'])) > 0) git(['push', '-q', 'origin', 'HEAD:coordination']);
}

function nettoyer() {
  if (resolve(git(['rev-parse', '--show-toplevel'])) !== resolve(COORD)) {
    throw new Error("le dossier .coord est abîmé (il n'est pas son propre dépôt git) : supprimez-le, il sera recréé");
  }
  git(['reset', '-q', '--hard', 'HEAD']);
  git(['clean', '-fdq']);
}

function envoyer(message) {
  try {
    git(['add', '-A']);
    if (!git(['status', '--porcelain'])) return;
    git(['commit', '-q', '-m', message]);
  } catch (e) {
    const detail = String(e.stderr ?? '').split('\n').find((l) => l.trim()) ?? e.message.split('\n')[0];
    nettoyer();
    throw new Error(`commit impossible sur la branche coordination (git user.name / user.email configurés ? git config --global user.email "<adresse>") : ${detail}`);
  }
  for (let essai = 0; essai < 3; essai++) {
    try {
      git(['push', '-q', 'origin', 'HEAD:coordination']);
      return;
    } catch {
      git(['pull', '-q', '--rebase', 'origin', 'coordination']);
    }
  }
  throw new Error('envoi impossible sur la branche coordination après 3 essais.');
}

function presences() {
  const dossier = join(COORD, 'presence');
  if (!existsSync(dossier)) return [];
  return readdirSync(dossier)
    .filter((f) => f.endsWith('.json'))
    .flatMap((f) => {
      try {
        const p = JSON.parse(readFileSync(join(dossier, f), 'utf8'));
        return p && typeof p.qui === 'string' ? [p] : [];
      } catch {
        return []; // fichier de présence illisible : ignoré
      }
    });
}
const autres = () => presences().filter((p) => slug(p.qui) !== slug(moi));

function messages() {
  const dossier = join(COORD, 'messages');
  if (!existsSync(dossier)) return [];
  return readdirSync(dossier)
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .map((f) => ({ fichier: f, ...lireEntete(readFileSync(join(dossier, f), 'utf8')) }));
}

const VU_PAR_DEFAUT = { presences: [], annonceJusqua: '', luJusqua: '' };
function lireVu() {
  try {
    return { ...VU_PAR_DEFAUT, ...JSON.parse(readFileSync(VU, 'utf8')) };
  } catch {
    return { ...VU_PAR_DEFAUT }; // absent ou abîmé : valeurs par défaut
  }
}
function ecrireVu(vu) {
  const temporaire = `${VU}.tmp`;
  writeFileSync(temporaire, JSON.stringify(vu, null, 2));
  renameSync(temporaire, VU);
}

// Lit le JSON que Claude Code envoie au hook, sans jamais attendre plus de `delai` ms.
function lireEntreeHook(delai = 500) {
  if (process.stdin.isTTY) return Promise.resolve({});
  return new Promise((fini) => {
    let texte = '';
    const terminer = () => {
      clearTimeout(minuteur);
      process.stdin.destroy();
      try {
        fini(JSON.parse(texte) ?? {});
      } catch {
        fini({});
      }
    };
    const minuteur = setTimeout(terminer, delai);
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (morceau) => (texte += morceau));
    process.stdin.on('end', terminer);
    process.stdin.on('error', terminer);
  });
}
const afficher = (lignes) => lignes.length && console.log(lignes.map((l) => `[coordination] ${l}`).join('\n'));

function debut() {
  const [sujet, ...fichiers] = args;
  if (!sujet) throw new Error('usage : npm run coord -- debut "<sujet>" [fichiers…]');
  preparer();
  const lesAutres = autres();
  afficher([
    ...lesAutres.map((p) => lignePresence(p, maintenant)),
    ...chevauchements(fichiers, lesAutres).map((c) => `ATTENTION : ${c.qui} travaille aussi sur ${c.fichier}.`),
  ]);
  mkdirSync(join(COORD, 'presence'), { recursive: true });
  const presence = { qui: moi, sujet, fichiers, depuis: maintenant };
  writeFileSync(join(COORD, 'presence', `${slug(moi)}.json`), `${JSON.stringify(presence, null, 2)}\n`);
  envoyer(`présence : ${moi} commence « ${sujet} »`);
  afficher([`Noté : ${moi} travaille sur « ${sujet} ».`]);
}

async function fin() {
  // /clear ferme la session sans que le travail soit fini : la présence reste.
  if (silencieux && (await lireEntreeHook()).reason === 'clear') return;
  preparer();
  const fichier = join(COORD, 'presence', `${slug(moi)}.json`);
  if (existsSync(fichier)) {
    rmSync(fichier);
    envoyer(`présence : ${moi} a fini`);
  }
  if (!silencieux) afficher([`Noté : ${moi} a fini.`]);
}

function etat() {
  const tout = !hook || args.includes('--tout');
  preparer();
  const vu = lireVu();
  const lesAutres = autres();
  const lignes = [];
  if (tout) {
    lignes.push(
      ...(lesAutres.length
        ? lesAutres.map((p) => lignePresence(p, maintenant))
        : ["Personne d'autre ne travaille sur le projet en ce moment."]),
    );
  } else {
    const { arrives, partis } = changements(vu.presences, lesAutres);
    lignes.push(...arrives.map((p) => `${p.qui} vient de commencer. ${lignePresence(p, maintenant)}`));
    lignes.push(...partis.map((p) => `${p.qui} a fini de travailler (« ${p.sujet} »).`));
  }
  const nouveaux = nonLus(messages(), moi, hook ? vu.annonceJusqua : vu.luJusqua);
  lignes.push(
    ...nouveaux.map((m) => `Message de ${m.de} (${m.date.slice(0, 16).replace('T', ' ')} UTC) : « ${m.sujet} ». Lire : npm run coord -- lire`),
  );
  if (hook) {
    ecrireVu({ ...vu, presences: lesAutres, annonceJusqua: nouveaux.at(-1)?.date ?? vu.annonceJusqua });
    if (lignes.length) lignes.push("Annonce ces lignes [coordination] à l'utilisateur, en tête de ta réponse.");
  }
  afficher(lignes);
}

function message() {
  const i = args.indexOf('--reponse-a');
  const reponseA = i >= 0 ? args[i + 1] : undefined;
  const [sujet, texte] = i >= 0 ? args.filter((_, k) => k !== i && k !== i + 1) : args;
  if (!sujet || !texte) throw new Error('usage : npm run coord -- message "<sujet>" "<texte>" [--reponse-a <fichier>]');
  if (contientSecret(`${sujet}\n${texte}`)) {
    throw new Error('message refusé : il ressemble à une clé, un mot de passe ou un secret. La branche coordination est publique : ne rien y mettre de secret.');
  }
  preparer();
  mkdirSync(join(COORD, 'messages'), { recursive: true });
  const nom = nomMessage(maintenant, moi);
  writeFileSync(join(COORD, 'messages', nom), texteMessage({ de: moi, quand: maintenant, sujet, texte, reponseA }));
  envoyer(`message : ${moi} : ${sujet}`);
  afficher([`Message envoyé : messages/${nom}`]);
}

function lire() {
  preparer();
  const vu = lireVu();
  const liste = nonLus(messages(), moi, vu.luJusqua);
  if (!liste.length) {
    afficher(['Aucun message non lu.']);
    return;
  }
  for (const m of liste) {
    const reponse = m.reponse_a ? `\nEn réponse à : ${m.reponse_a}` : '';
    console.log(`\n--- messages/${m.fichier}\nDe : ${m.de} · ${m.date}\nSujet : ${m.sujet}${reponse}\n\n${m.corps}`);
  }
  const dernier = liste.at(-1).date;
  ecrireVu({ ...vu, luJusqua: dernier, annonceJusqua: vu.annonceJusqua > dernier ? vu.annonceJusqua : dernier });
}

const commandes = { debut, fin, etat, message, lire };
try {
  moi = process.env.COORD_NOM || git(['config', 'user.name'], RACINE);
  if (!commandes[commande]) throw new Error('commandes : debut, fin, etat, message, lire (voir CLAUDE.md).');
  await commandes[commande]();
} catch (e) {
  if (hook || silencieux) {
    if (hook) console.log(`[coordination] Coordination injoignable (${e.message.split('\n')[0]}) : présence de l'autre inconnue.`);
    process.exit(0);
  }
  console.error(`[coordination] ${e.message}`);
  process.exit(1);
}
