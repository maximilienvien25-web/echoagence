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

export function journalAJour(fichiers) {
  const horsJournal = fichiers.filter((f) => !f.startsWith(DOSSIER));
  return horsJournal.length === 0 || fichiers.some(estEntree);
}

export function fichiersEnvoyes(base = 'origin/main') {
  const sortie = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], { cwd: RACINE, encoding: 'utf8' });
  return sortie.split('\n').map((l) => l.trim()).filter(Boolean);
}

export const MESSAGE_MANQUE =
  "Il manque l'entrée de journal : ajouter docs/journal/AAAA-MM-JJ-<prénom>-<sujet>.md (modèle : " +
  'docs/journal/README.md) : ce qui a été fait, les difficultés rencontrées, comment elles ont été résolues.';

function verifier(base) {
  if (journalAJour(fichiersEnvoyes(base))) {
    console.log('Journal à jour.');
    return;
  }
  console.error(MESSAGE_MANQUE);
  process.exit(1);
}

function derniers(n = 5) {
  const dossier = join(RACINE, DOSSIER);
  if (!existsSync(dossier)) return;
  const entrees = readdirSync(dossier).filter((f) => f.endsWith('.md') && f !== 'README.md').sort().slice(-n);
  if (!entrees.length) return;
  console.log('[journal] Dernières entrées (à lire avant de toucher à ce qu\'elles citent) :');
  for (const f of entrees) {
    const titre = readFileSync(join(dossier, f), 'utf8').match(/^# (.+)$/m)?.[1] ?? '';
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
