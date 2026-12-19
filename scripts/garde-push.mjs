// Hook Claude Code (PreToolUse) : refuse un `git push` de travail qui n'a pas son entrée de journal.
// Code de sortie 2 : Claude Code bloque la commande et montre le message à Claude.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fichiersEnvoyes, journalAJour, MESSAGE_MANQUE } from './journal.mjs';

export const pushAControler = (commande) => /\bgit\s+push\b/.test(commande) && !/\bcoordination\b/.test(commande);

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const entree = JSON.parse(readFileSync(0, 'utf8') || '{}');
  if (pushAControler(entree.tool_input?.command ?? '')) {
    const racine = fileURLToPath(new URL('..', import.meta.url));
    try {
      execFileSync('git', ['fetch', '-q', 'origin', 'main'], { cwd: racine, stdio: 'ignore', timeout: 15000 });
    } catch {
      // hors ligne : on compare avec la dernière copie connue de origin/main
    }
    if (!journalAJour(fichiersEnvoyes('origin/main'))) {
      process.stderr.write(`Envoi refusé. ${MESSAGE_MANQUE} Puis commit, et relancer l'envoi.\n`);
      process.exit(2);
    }
  }
}
