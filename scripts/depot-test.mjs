// Aide des tests : un dépôt temporaire avec un origin nu (aucun réseau, rien dans le vrai dépôt).
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

export const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

export function ecrire(depot, fichier, contenu) {
  const chemin = join(depot, fichier);
  mkdirSync(dirname(chemin), { recursive: true });
  writeFileSync(chemin, contenu);
}

// Retourne le dossier du clone : main (avec un README) est déjà envoyée sur origin, on est sur la branche `travail`.
export function depotTemporaire() {
  const base = mkdtempSync(join(tmpdir(), 'echo-test-'));
  const nu = join(base, 'origin.git');
  const clone = join(base, 'clone');
  git(base, 'init', '-q', '--bare', '-b', 'main', nu);
  git(base, 'clone', '-q', nu, clone);
  git(clone, 'config', 'user.name', 'Test');
  git(clone, 'config', 'user.email', 'test@example.invalid');
  git(clone, 'checkout', '-q', '-b', 'main');
  ecrire(clone, 'README.md', 'x\n');
  git(clone, 'add', '-A');
  git(clone, 'commit', '-q', '-m', 'départ');
  git(clone, 'push', '-q', 'origin', 'main');
  git(clone, 'checkout', '-q', '-b', 'travail');
  return clone;
}

export function valider(depot, message = 'travail') {
  git(depot, 'add', '-A');
  git(depot, 'commit', '-q', '-m', message);
}

export const ENTREE_COMPLETE = '# Titre\n\n## Fait\n- x\n\n## Difficultés rencontrées\n- Aucune.\n\n## Comment elles ont été résolues\n- Rien.\n';
