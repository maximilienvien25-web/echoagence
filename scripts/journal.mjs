// Mémoire du projet (docs/journal/), une entrée par travail terminé.
//   node scripts/journal.mjs verifier [base]   refuse un envoi de code sans entrée (base : origin/main)
//   node scripts/journal.mjs derniers [n]      titres des n dernières entrées (5 par défaut)
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DOSSIER = 'docs/journal/';
const RACINE = fileURLToPath(new URL('..', import.meta.url));

export const estEntree = (fichier) =>
  fichier.startsWith(DOSSIER) && fichier.endsWith('.md') && fichier !== `${DOSSIER}README.md`;

// Titres exigés dans chaque entrée (modèle : docs/journal/README.md).
export const TITRES = ['## Fait', '## Difficultés rencontrées', '## Comment elles ont été résolues'];

export function titresManquants(contenu) {
  const lignes = new Set(contenu.replace(/\r\n?/g, '\n').split('\n').map((l) => l.trim()));
  return TITRES.filter((t) => !lignes.has(t));
}

// `fichiers` : des noms (comptés comme ajoutés) ou des objets { statut, fichier } (A, M, R…).
const nomDe = (f) => (typeof f === 'string' ? f : f.fichier);
const statutDe = (f) => (typeof f === 'string' ? 'A' : f.statut);
export const estNouvelleEntree = (f) => estEntree(nomDe(f)) && /^[AR]/.test(statutDe(f));

export function journalAJour(fichiers) {
  const horsJournal = fichiers.filter((f) => !nomDe(f).startsWith(DOSSIER));
  return horsJournal.length === 0 || fichiers.some(estNouvelleEntree);
}

const gitDans = (cwd, args) => execFileSync('git', ['-c', 'core.quotePath=false', ...args], { cwd, encoding: 'utf8' });

// Fichiers qui changent entre `base` et HEAD, avec leur statut (-z : les noms accentués restent lisibles).
export function changementsEnvoyes(base = 'origin/main', cwd = RACINE) {
  const jetons = gitDans(cwd, ['diff', '--name-status', '-z', '-M', `${base}...HEAD`]).split('\0').filter(Boolean);
  const liste = [];
  for (let i = 0; i < jetons.length; ) {
    const statut = jetons[i];
    const nb = /^[RC]/.test(statut) ? 2 : 1;
    liste.push({ statut, fichier: jetons[i + nb] });
    i += 1 + nb;
  }
  return liste;
}

export const fichiersEnvoyes = (base = 'origin/main', cwd = RACINE) => changementsEnvoyes(base, cwd).map((c) => c.fichier);

export const MESSAGE_MANQUE =
  "Il manque l'entrée de journal : ajouter docs/journal/AAAA-MM-JJ-<prénom>-<sujet>.md (modèle : " +
  'docs/journal/README.md) : ce qui a été fait, les difficultés rencontrées, comment elles ont été résolues.';

// { ok, message } : l'envoi de `base` à HEAD a-t-il son entrée de journal, complète ?
export function diagnostic(base = 'origin/main', cwd = RACINE) {
  const changements = changementsEnvoyes(base, cwd);
  if (journalAJour(changements.filter((c) => !estEntree(c.fichier)))) return { ok: true };
  const entrees = changements.filter(estNouvelleEntree);
  if (!entrees.length) return { ok: false, message: MESSAGE_MANQUE };
  const problemes = [];
  for (const { fichier } of entrees) {
    const manquants = titresManquants(gitDans(cwd, ['show', `HEAD:${fichier}`]));
    if (!manquants.length) return { ok: true };
    problemes.push(`${fichier} : il manque le titre ${manquants.map((t) => `« ${t} »`).join(', ')}`);
  }
  return { ok: false, message: `L'entrée de journal est incomplète (modèle : docs/journal/README.md). ${problemes.join(' ; ')}.` };
}

function verifier(base) {
  const { ok, message } = diagnostic(base);
  if (ok) {
    console.log('Journal à jour.');
    return;
  }
  console.error(message);
  process.exit(1);
}

function derniers(n = 5) {
  const dossier = join(RACINE, DOSSIER);
  if (!existsSync(dossier)) return;
  const entrees = readdirSync(dossier).filter((f) => f.endsWith('.md') && f !== 'README.md').sort().slice(-n);
  if (!entrees.length) return;
  console.log('[journal] Dernières entrées (à lire avant de toucher à ce qu\'elles citent) :');
  for (const f of entrees) {
    const titre = readFileSync(join(dossier, f), 'utf8').match(/^# (.+)$/m)?.[1].trim() ?? '';
    console.log(`[journal] ${DOSSIER}${f} : ${titre}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [commande, argument] = process.argv.slice(2);
  if (commande === 'verifier') verifier(argument);
  else if (commande === 'derniers') derniers(argument ? Number(argument) : 5);
  else {
    console.error('Commandes : verifier [base], derniers [n]');
    process.exit(1);
  }
}
