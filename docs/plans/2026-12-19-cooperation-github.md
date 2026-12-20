# Coopération à deux sur GitHub : plan de mise en place (v2)

> **Pour les agents :** sous-skill requis : `subagent-driven-development` (recommandé) ou `executing-plans` pour
> exécuter ce plan tâche par tâche. Les étapes utilisent des cases (`- [ ]`) pour le suivi.

**But :** chaque Claude sait en temps réel si l'autre personne travaille sur le site, les deux Claude s'écrivent
dans le dépôt au lieu de passer par des mails, et chaque travail terminé laisse une trace obligatoire dans une
mémoire partagée : ce qui a été fait, les difficultés, comment elles ont été résolues.

**Architecture :**
- **Mémoire partagée** : `docs/journal/`, avec un fichier par travail terminé. Comme deux personnes n'écrivent
  jamais dans le même fichier, il n'y a pas de conflit. Elle est obligatoire à deux endroits : un hook Claude Code
  refuse `git push` sans entrée de journal, et la vérification `journal` de GitHub refuse la PR.
- **Présence et messages** : sur une branche à part, `coordination`, que ni Vercel ni la protection de `main` ne
  touchent. On y trouve `presence/<nom>.json` (qui travaille, sur quoi, quels fichiers, depuis quand) et
  `messages/*.md` (un fichier par message). Le script `scripts/coord.mjs` les écrit et les lit, à travers un
  worktree git caché `.coord/`, sans changer la branche sur laquelle on travaille.
- **Annonces automatiques** : des hooks Claude Code, partagés par le dépôt (`.claude/settings.json`). Au début de
  session, chaque Claude affiche qui travaille, les messages non lus et les dernières entrées du journal. À chaque
  message de l'utilisateur, il annonce que l'autre vient de commencer ou de finir. Quand la session se ferme, la
  présence est retirée.
- **Pas d'approbation obligatoire** : `main` reste protégée contre le force-push, et tout passe par une PR que son
  auteur fusionne lui-même dès que les vérifications (tests, build, secrets, journal) sont vertes.

**Technique :** Vite 8, JavaScript natif, Node ≥ 22.12, `node:test`, git 2.56 (worktrees), hooks Claude Code
(`SessionStart`, `UserPromptSubmit`, `PreToolUse`, `SessionEnd`), GitHub Actions, rulesets GitHub, Vercel
(`git.deploymentEnabled`).

**Spec :** demandes d'Emile du 19/12/2026, qui s'appuient sur l'analyse des limites faite le même jour :
1. une mémoire qui garde l'historique des mises à jour, les difficultés rencontrées et comment elles ont été
   résolues ;
2. une page où les deux Claude se répondent, à la place des mails ;
3. Claude est obligé de mettre la mémoire à jour après avoir fini quelque chose ;
4. pas d'approbation obligatoire ;
5. présence en temps réel : quand Claude commence un travail, il note qu'il travaille ; il retire la note quand il
   a fini ; quand l'autre utilisateur commence à son tour, c'est annoncé.

Limites de l'analyse qui restent traitées : les règles imposées (protection de `main`), un secret poussé par erreur
(recherche de secrets), l'accès à Vercel (tâche 9) et les captures impossibles sous Windows (tâche 1 : les 15
scripts de `scripts/` ont le chemin de Chrome sur Mac écrit en dur).

« Temps réel » veut dire ici : à chaque message envoyé à Claude, pas à la seconde. Une session Claude inactive ne
voit rien tant qu'on ne lui écrit pas.

Hors de ce plan : la propriété du code et du site (projet de KLEOS ou agence à part avec Maximilien).

## Contraintes globales

- Messages de commit en français, qui disent ce qui change pour le visiteur.
- Rien d'inventé dans les textes visibles : `[À COMPLÉTER : …]` + une ligne dans `TODO.md`.
- Aucune clé, aucun mot de passe, aucune donnée de client dans le code, les commits, le journal ou les messages
  (dépôt public : la branche `coordination` aussi est publique).
- Jamais de force-push sur `main`.
- Node `>=22.12.0`. Aucune nouvelle dépendance npm : les scripts ajoutés n'utilisent que Node et git.
- Nom de chaque personne : `git config user.name` (Emile : « Emile »), ou la variable `COORD_NOM` si elle est
  définie.
- Les tâches 1 à 7 partent dans une seule branche `emile/cooperation` et une seule PR.
- Les tâches 8 et 9 se font dans les réglages de GitHub et de Vercel, sur les comptes de Maximilien.

---

### Tâche 0 : partir de la dernière version

**Fichiers :** aucun.

- [ ] **Étape 1 : mettre la copie locale à jour**

La copie d'Emile (`C:\Users\33618\Desktop\echoagence`) avait 6 commits de retard le 19/12/2026.

```bash
cd ~/Desktop/echoagence
git switch main
git pull --rebase origin main
git switch -c emile/cooperation
npm install
```

Attendu : `git status -sb` affiche `## emile/cooperation`, et `npm run build` passe.

---

### Tâche 1 : les scripts de captures trouvent Chrome partout

**Fichiers :**
- Créer : `scripts/chrome.mjs`, `scripts/chrome.test.mjs`
- Modifier : `package.json` (script `test`)
- Modifier : les 15 scripts qui contiennent `/Applications/Google Chrome.app` : `captures-exemples.mjs`,
  `captures.mjs`, `fin-formation.mjs`, `fin-page.mjs`, `galerie-plans.mjs`, `heros-captures.mjs`,
  `logo-texture.mjs`, `maquettes-idees.mjs`, `mesures.mjs`, `parcours-mobile.mjs`, `pile-repli.mjs`,
  `planche.mjs`, `v4-captures.mjs`, `verifier-raccord.mjs`, `video-page.mjs`

**Interfaces :**
- Produit : `trouverChrome({ env, platform, existe } = {}) → string` dans `scripts/chrome.mjs`.
- Produit : `npm test` → `node --test "scripts/*.test.mjs"`. Les tâches 2, 3, 5 et 6 y ajoutent leurs tests.

- [ ] **Étape 1 : écrire le test qui échoue**

`scripts/chrome.test.mjs` :

```js
// Tests de trouverChrome : npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trouverChrome } from './chrome.mjs';

const MAC = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const WIN_CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const WIN_EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

test('CHROME_PATH passe avant tout', () => {
  const chemin = trouverChrome({ env: { CHROME_PATH: '/ailleurs/chrome' }, platform: 'darwin', existe: () => true });
  assert.equal(chemin, '/ailleurs/chrome');
});

test('Mac : le Chrome des Applications', () => {
  assert.equal(trouverChrome({ env: {}, platform: 'darwin', existe: (c) => c === MAC }), MAC);
});

test('Windows : Chrome si installé', () => {
  const existe = (c) => c === WIN_CHROME || c === WIN_EDGE;
  assert.equal(trouverChrome({ env: {}, platform: 'win32', existe }), WIN_CHROME);
});

test('Windows sans Chrome : Edge', () => {
  assert.equal(trouverChrome({ env: {}, platform: 'win32', existe: (c) => c === WIN_EDGE }), WIN_EDGE);
});

test('rien trouvé : erreur qui dit quoi faire', () => {
  assert.throws(() => trouverChrome({ env: {}, platform: 'linux', existe: () => false }), /CHROME_PATH/);
});
```

Dans `package.json`, à la suite de `"captures": "node scripts/captures.mjs"` :

```json
    "captures": "node scripts/captures.mjs",
    "test": "node --test \"scripts/*.test.mjs\""
```

- [ ] **Étape 2 : lancer le test et le voir échouer**

Lancer : `npm test`
Attendu : ÉCHEC, `Cannot find module` sur `scripts/chrome.mjs`.

- [ ] **Étape 3 : écrire le code**

`scripts/chrome.mjs` :

```js
// Chemin du navigateur pour puppeteer-core, sur Mac, Windows et Linux.
// Un autre chemin : variable d'environnement CHROME_PATH.
import { existsSync } from 'node:fs';

const CANDIDATS = {
  darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
  win32: [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ],
  linux: ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'],
};

export function trouverChrome({ env = process.env, platform = process.platform, existe = existsSync } = {}) {
  if (env.CHROME_PATH) return env.CHROME_PATH;
  const trouve = (CANDIDATS[platform] ?? []).find((chemin) => existe(chemin));
  if (!trouve) {
    throw new Error(`Chrome introuvable (${platform}) : indiquez son chemin dans la variable CHROME_PATH.`);
  }
  return trouve;
}
```

- [ ] **Étape 4 : lancer le test et le voir passer**

Lancer : `npm test`
Attendu : `# pass 5`, `# fail 0`.

- [ ] **Étape 5 : brancher les 15 scripts**

Chacun a exactement une ligne `import puppeteer from 'puppeteer-core';` (vérifié le 19/12/2026), et le chemin Mac
sous la forme `const CHROME = '…';` ou `executablePath: '…'`. Dans Git Bash, depuis la racine :

```bash
for f in $(git grep -l "/Applications/Google Chrome.app" -- scripts ':!scripts/chrome*.mjs'); do
  sed -i \
    -e "s#const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';#const CHROME = trouverChrome();#" \
    -e "s#executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'#executablePath: trouverChrome()#" \
    -e "s#^import puppeteer from 'puppeteer-core';#&\nimport { trouverChrome } from './chrome.mjs';#" \
    "$f"
done
git grep -n "/Applications/Google Chrome.app" -- scripts ':!scripts/chrome*.mjs'
git grep -c "import { trouverChrome } from './chrome.mjs';" -- scripts
```

Attendu : la première recherche ne trouve rien, et la seconde affiche `:1` pour chacun des 15 scripts.

- [ ] **Étape 6 : une vraie capture sous Windows**

```bash
npm run build
npx vite preview --port 4180 --strictPort
```

Dans un second terminal :

```bash
mkdir -p captures/essai
node scripts/heros-captures.mjs http://localhost:4180 captures/essai
node scripts/v4-captures.mjs http://localhost:4180 captures/essai
```

Attendu : des `.png` dans `captures/essai/` (dossier ignoré par git) et aucune ligne `ERREUR`. Arrêter ensuite le
serveur avec Ctrl+C.

- [ ] **Étape 7 : commit**

```bash
git add scripts package.json
git commit -m "Captures : les scripts trouvent Chrome sur Windows comme sur Mac (rien ne change pour le visiteur)"
```

---

### Tâche 2 : la mémoire du projet (journal)

**Fichiers :**
- Créer : `docs/journal/README.md`, `scripts/journal.mjs`, `scripts/journal.test.mjs`

**Interfaces :**
- Produit, dans `scripts/journal.mjs` :
  - `DOSSIER = 'docs/journal/'`
  - `estEntree(fichier: string) → boolean`
  - `journalAJour(fichiers: string[]) → boolean`. Vrai si la liste ne touche que le journal, ou si elle contient au
    moins une entrée.
  - en ligne de commande : `node scripts/journal.mjs verifier [base]` (code de sortie 1 s'il manque l'entrée ;
    base par défaut `origin/main`) et `node scripts/journal.mjs derniers [n]` (titres des n dernières entrées,
    5 par défaut).
- Consommé par : la tâche 5 (`garde-push.mjs`, hook `SessionStart`) et la tâche 6 (job `journal`).

- [ ] **Étape 1 : écrire le test qui échoue**

`scripts/journal.test.mjs` :

```js
// Tests du journal : npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estEntree, journalAJour } from './journal.mjs';

test('une entrée est un .md de docs/journal/, sauf le README', () => {
  assert.equal(estEntree('docs/journal/2026-12-19-emile-cooperation.md'), true);
  assert.equal(estEntree('docs/journal/README.md'), false);
  assert.equal(estEntree('docs/plans/2026-12-19-cooperation-github.md'), false);
});

test('du code sans entrée : refusé', () => {
  assert.equal(journalAJour(['src/scene.js', 'src/style.css']), false);
});

test('du code avec son entrée : accepté', () => {
  assert.equal(journalAJour(['src/scene.js', 'docs/journal/2026-12-19-emile-contact.md']), true);
});

test('seulement le journal : accepté', () => {
  assert.equal(journalAJour(['docs/journal/README.md']), true);
});

test('rien à envoyer : accepté', () => {
  assert.equal(journalAJour([]), true);
});
```

- [ ] **Étape 2 : lancer le test et le voir échouer**

Lancer : `npm test`
Attendu : ÉCHEC, `Cannot find module` sur `scripts/journal.mjs`.

- [ ] **Étape 3 : écrire le code**

`scripts/journal.mjs` :

```js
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
```

- [ ] **Étape 4 : lancer le test et le voir passer**

Lancer : `npm test`
Attendu : `# fail 0` (5 tests du journal en plus de ceux de Chrome).

- [ ] **Étape 5 : le modèle d'entrée**

`docs/journal/README.md` :

````markdown
# Journal du projet

La mémoire partagée du site : chaque travail terminé y laisse une entrée, écrite par le Claude qui l'a fait.
Avant de toucher à une partie du site, lire les entrées qui la citent.

- Un fichier par travail : `docs/journal/AAAA-MM-JJ-<prénom>-<sujet>.md` (ex. `2026-12-19-emile-cooperation.md`).
  Deux personnes n'écrivent jamais dans le même fichier, donc jamais de conflit.
- L'entrée part dans la même pull request que le travail. Sans elle, `git push` est refusé par le hook de Claude
  et la vérification `journal` de GitHub est rouge.
- Rien d'inventé, aucune clé, aucune donnée de client : le dépôt est public.

## Modèle

```markdown
---
date: AAAA-MM-JJ
auteur: <prénom>
branche: <prénom>/<sujet>
---
# <Ce qui change pour le visiteur, en une phrase>

## Fait
- …

## Difficultés rencontrées
- … (ou « Aucune. »)

## Comment elles ont été résolues
- …

## Reste à faire
- … (ou « Rien. »)
```
````

- [ ] **Étape 6 : vérifier la commande `derniers`**

Lancer : `node scripts/journal.mjs derniers`
Attendu : aucune sortie, puisqu'il n'y a encore aucune entrée. La première entrée arrive à la tâche 7.

- [ ] **Étape 7 : commit**

```bash
git add docs/journal/README.md scripts/journal.mjs scripts/journal.test.mjs
git commit -m "Mémoire du projet : journal des travaux, difficultés et solutions (docs/journal)"
```

---

### Tâche 3 : présence et messages, la partie logique

**Fichiers :**
- Créer : `scripts/coord-lib.mjs`, `scripts/coord-lib.test.mjs`

**Interfaces :**
- Produit, dans `scripts/coord-lib.mjs`, uniquement des fonctions pures :
  - `OUBLI_HEURES = 4`
  - `slug(texte: string) → string` : « Émile Aunay » → `emile-aunay`
  - `heure(iso: string) → string` : `HH:MM` en heure locale
  - `lignePresence(p: {qui, sujet, fichiers, depuis}, maintenant: string) → string`
  - `changements(avant: Presence[], apres: Presence[]) → { arrives: Presence[], partis: Presence[] }`
  - `chevauchements(mesFichiers: string[], autres: Presence[]) → { qui, fichier }[]`
  - `nomMessage(quand: string, qui: string) → string` : `2026-12-19T14-05-33-120Z-emile.md`
  - `texteMessage({ de, quand, sujet, texte, reponseA? }) → string`
  - `lireEntete(contenu: string) → { de?, date?, sujet?, reponse_a?, corps }`
  - `nonLus(messages, moi: string, depuis: string) → messages`, triés du plus ancien au plus récent
- Consommé par : la tâche 4 (`scripts/coord.mjs`).

- [ ] **Étape 1 : écrire le test qui échoue**

`scripts/coord-lib.test.mjs` :

```js
// Tests de la coordination (présence, messages) : npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  changements, chevauchements, lignePresence, lireEntete, nomMessage, nonLus, slug, texteMessage,
} from './coord-lib.mjs';

const max = { qui: 'Maximilien', sujet: 'bouton Contact', fichiers: ['src/style.css'], depuis: '2026-12-19T14:00:00.000Z' };
const emile = { qui: 'Emile', sujet: 'journal', fichiers: [], depuis: '2026-12-19T15:00:00.000Z' };

test('slug : minuscules, sans accents ni espaces', () => {
  assert.equal(slug('Émile Aunay'), 'emile-aunay');
});

test('lignePresence : qui, sujet, fichiers', () => {
  const l = lignePresence(max, '2026-12-19T14:30:00.000Z');
  assert.match(l, /Maximilien travaille sur le projet depuis/);
  assert.match(l, /« bouton Contact »/);
  assert.match(l, /src\/style\.css/);
  assert.doesNotMatch(l, /oublié/);
});

test('lignePresence : signale une présence de plus de 4 h', () => {
  assert.match(lignePresence(max, '2026-12-19T18:30:00.000Z'), /peut-être oublié/);
});

test('changements : qui arrive, qui part', () => {
  assert.deepEqual(changements([], [max]), { arrives: [max], partis: [] });
  assert.deepEqual(changements([max], []), { arrives: [], partis: [max] });
  assert.deepEqual(changements([max], [max]), { arrives: [], partis: [] });
});

test('changements : un nouveau début de la même personne compte comme une arrivée', () => {
  const plusTard = { ...max, depuis: '2026-12-19T16:00:00.000Z' };
  assert.deepEqual(changements([max], [plusTard]).arrives, [plusTard]);
});

test('chevauchements : fichiers communs', () => {
  assert.deepEqual(chevauchements(['src/style.css', 'index.html'], [max]), [{ qui: 'Maximilien', fichier: 'src/style.css' }]);
  assert.deepEqual(chevauchements(['src/scene.js'], [max]), []);
});

test('nomMessage : date sans « : » ni « . », puis le nom', () => {
  assert.equal(nomMessage('2026-12-19T14:05:33.120Z', 'Émile'), '2026-12-19T14-05-33-120Z-emile.md');
});

test('texteMessage puis lireEntete : aller-retour, même en fins de ligne Windows', () => {
  const texte = texteMessage({
    de: 'Emile', quand: '2026-12-19T14:05:33.120Z', sujet: 'DNS : byecho.fr', texte: 'Valeurs reçues ?', reponseA: 'x.md',
  });
  const lu = lireEntete(texte.replace(/\n/g, '\r\n'));
  assert.equal(lu.de, 'Emile');
  assert.equal(lu.date, '2026-12-19T14:05:33.120Z');
  assert.equal(lu.sujet, 'DNS : byecho.fr');
  assert.equal(lu.reponse_a, 'x.md');
  assert.equal(lu.corps, 'Valeurs reçues ?');
});

test("nonLus : seulement ceux de l'autre, plus récents, du plus ancien au plus récent", () => {
  const m = [
    { de: 'Maximilien', date: '2026-12-19T12:00:00.000Z' },
    { de: 'Emile', date: '2026-12-19T13:00:00.000Z' },
    { de: 'Maximilien', date: '2026-12-19T11:00:00.000Z' },
    { de: 'Maximilien', date: '2026-12-19T09:00:00.000Z' },
  ];
  const lus = nonLus(m, 'Emile', '2026-12-19T10:00:00.000Z');
  assert.deepEqual(lus.map((x) => x.date), ['2026-12-19T11:00:00.000Z', '2026-12-19T12:00:00.000Z']);
  assert.equal(nonLus(m, 'Emile', '').length, 3);
});
```

- [ ] **Étape 2 : lancer le test et le voir échouer**

Lancer : `npm test`
Attendu : ÉCHEC, `Cannot find module` sur `scripts/coord-lib.mjs`.

- [ ] **Étape 3 : écrire le code**

`scripts/coord-lib.mjs` :

```js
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
```

- [ ] **Étape 4 : lancer le test et le voir passer**

Lancer : `npm test`
Attendu : `# fail 0`.

- [ ] **Étape 5 : commit**

```bash
git add scripts/coord-lib.mjs scripts/coord-lib.test.mjs
git commit -m "Coordination : logique de présence et de messages entre les deux Claude (rien ne change pour le visiteur)"
```

---

### Tâche 4 : présence et messages, la commande et la branche `coordination`

**Fichiers :**
- Créer : `scripts/coord.mjs`
- Modifier : `package.json` (script `coord`), `.gitignore`, `vercel.json`
- Créer, sur la branche `coordination` (pas dans `emile/cooperation`) : `presence/.gitkeep`, `messages/README.md`

**Interfaces :**
- Consomme : toutes les fonctions de `scripts/coord-lib.mjs` (tâche 3).
- Produit, la commande `npm run coord -- <commande>` :
  - `debut "<sujet>" [fichiers…]` : écrit `presence/<slug(nom)>.json`, signale l'autre et les fichiers communs
  - `fin [--silencieux]` : retire la présence
  - `etat [--hook] [--tout]` : qui travaille, messages non lus. Avec `--hook`, il n'affiche que les changements
    depuis la dernière fois (sauf si `--tout`), retient ce qui a été annoncé et ne bloque jamais en cas d'erreur
  - `message "<sujet>" "<texte>" [--reponse-a <fichier>]` : écrit `messages/<nomMessage>.md`
  - `lire` : affiche les messages non lus en entier et les marque lus
- Produit : la branche distante `coordination`, et deux fichiers locaux ignorés par git, `.coord/` (worktree) et
  `.coord-vu.json` (ce qui a déjà été annoncé et lu).
- Consommé par : la tâche 5 (hooks) et la tâche 7 (`CLAUDE.md`).

- [ ] **Étape 1 : ignorer les fichiers locaux, couper Vercel sur `coordination`**

À la fin de `.gitignore` :

```gitignore
.coord/
.coord-vu.json
```

Dans `vercel.json`, juste après la ligne `"outputDirectory": "dist",` :

```json
  "git": { "deploymentEnabled": { "coordination": false } },
```

- [ ] **Étape 2 : créer la branche `coordination`**

C'est une branche vide, sans le code du site, créée une seule fois :

```bash
git worktree add --detach .coord
cd .coord
git switch --orphan coordination
mkdir -p presence messages
touch presence/.gitkeep
cat > messages/README.md <<'EOF'
# Messages entre les deux Claude

Un fichier par message, écrit par `npm run coord -- message "<sujet>" "<texte>"` depuis la branche de travail.
Lire les messages non lus : `npm run coord -- lire`. Remplace les mails entre Emile et Maximilien pour le site.
Dépôt public : aucune clé, aucun mot de passe, aucune donnée de client.
EOF
git add presence messages
git commit -m "Coordination : présence et messages entre les deux Claude"
git push -u origin coordination
cd ..
```

Attendu : `git ls-remote origin coordination` affiche une ligne. Sur GitHub, la branche `coordination` ne contient
que `presence/` et `messages/`.

- [ ] **Étape 3 : écrire la commande**

`scripts/coord.mjs` :

```js
// Coordination entre Emile et Maximilien (et leurs Claude), sur la branche git `coordination` :
// présence en temps réel (presence/<nom>.json) et messages (messages/*.md). Mode d'emploi : CLAUDE.md.
//   npm run coord -- debut "<sujet>" [fichiers…]
//   npm run coord -- fin [--silencieux]
//   npm run coord -- etat [--hook] [--tout]
//   npm run coord -- message "<sujet>" "<texte>" [--reponse-a <fichier>]
//   npm run coord -- lire
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  changements, chevauchements, lignePresence, lireEntete, nomMessage, nonLus, slug, texteMessage,
} from './coord-lib.mjs';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const COORD = join(RACINE, '.coord');
const VU = join(RACINE, '.coord-vu.json');
const git = (args, cwd = COORD) =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 15000 }).trim();

const [commande, ...args] = process.argv.slice(2);
const hook = args.includes('--hook');
const silencieux = args.includes('--silencieux');
const maintenant = new Date().toISOString();
const moi = process.env.COORD_NOM || git(['config', 'user.name'], RACINE);

function preparer() {
  if (!existsSync(COORD)) {
    git(['fetch', '-q', 'origin', 'coordination'], RACINE);
    git(['worktree', 'add', '-q', COORD, 'coordination'], RACINE);
  }
  git(['pull', '-q', '--rebase', 'origin', 'coordination']);
}

function envoyer(message) {
  git(['add', '-A']);
  if (!git(['status', '--porcelain'])) return;
  git(['commit', '-q', '-m', message]);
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
    .map((f) => JSON.parse(readFileSync(join(dossier, f), 'utf8')));
}
const autres = () => presences().filter((p) => slug(p.qui) !== slug(moi));

function messages() {
  const dossier = join(COORD, 'messages');
  if (!existsSync(dossier)) return [];
  return readdirSync(dossier)
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .map((f) => ({ fichier: f, ...lireEntete(readFileSync(join(dossier, f), 'utf8')) }));
}

const lireVu = () =>
  existsSync(VU) ? JSON.parse(readFileSync(VU, 'utf8')) : { presences: [], annonceJusqua: '', luJusqua: '' };
const ecrireVu = (vu) => writeFileSync(VU, JSON.stringify(vu, null, 2));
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

function fin() {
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
  if (!commandes[commande]) throw new Error('commandes : debut, fin, etat, message, lire (voir CLAUDE.md).');
  commandes[commande]();
} catch (e) {
  if (hook || silencieux) {
    if (hook) console.log(`[coordination] Coordination injoignable (${e.message.split('\n')[0]}) : présence de l'autre inconnue.`);
    process.exit(0);
  }
  console.error(`[coordination] ${e.message}`);
  process.exit(1);
}
```

Dans `package.json`, à la suite du script `test` :

```json
    "test": "node --test \"scripts/*.test.mjs\"",
    "coord": "node scripts/coord.mjs"
```

- [ ] **Étape 4 : commit**

```bash
git add scripts/coord.mjs package.json .gitignore vercel.json
git commit -m "Coordination : qui travaille en ce moment et messages entre les deux Claude (npm run coord)"
```

- [ ] **Étape 5 : essai à deux, sur une seule machine**

On simule Maximilien avec une seconde copie du dépôt dans le dossier temporaire. La branche doit être envoyée
pour que cette copie ait `scripts/coord.mjs` :

```bash
git push -u origin emile/cooperation
git clone -q -b emile/cooperation https://github.com/maximilienvien25-web/echoagence "$TEMP/echo-max"
cd ~/Desktop/echoagence
npm run coord -- etat --hook --tout
(cd "$TEMP/echo-max" && COORD_NOM=Maximilien node scripts/coord.mjs debut "essai de présence" src/style.css)
npm run coord -- etat --hook
npm run coord -- debut "essai de chevauchement" src/style.css
(cd "$TEMP/echo-max" && COORD_NOM=Maximilien node scripts/coord.mjs message "Essai" "Bonjour depuis l'autre Claude")
npm run coord -- etat --hook
npm run coord -- lire
(cd "$TEMP/echo-max" && COORD_NOM=Maximilien node scripts/coord.mjs fin)
npm run coord -- etat --hook
npm run coord -- fin
```

Attendu, dans l'ordre :
1. `Personne d'autre ne travaille sur le projet en ce moment.`
2. `Maximilien vient de commencer. Maximilien travaille sur le projet depuis HH:MM : « essai de présence » (fichiers : src/style.css)`
3. `ATTENTION : Maximilien travaille aussi sur src/style.css.`, puis `Noté : Emile travaille sur « essai de chevauchement ».`
4. `Message de Maximilien (…) : « Essai ». Lire : npm run coord -- lire`
5. le message en entier ; relancer `lire` affiche `Aucun message non lu.`
6. `Maximilien a fini de travailler (« essai de présence »).`
7. `Noté : Emile a fini.` ; sur GitHub, `presence/` de la branche `coordination` ne contient plus que `.gitkeep`.

Ensuite, supprimer le message d'essai, puis la copie temporaire :

```bash
cd .coord && git rm -q messages/*-maximilien.md && git commit -q -m "Coordination : message d'essai retiré" && git push -q origin HEAD:coordination && cd ..
rm -rf "$TEMP/echo-max"
```


---

### Tâche 5 : hooks Claude Code (annonces automatiques, journal obligatoire)

**Fichiers :**
- Créer : `scripts/garde-push.mjs`, `scripts/garde-push.test.mjs`, `.claude/settings.json`

**Interfaces :**
- Consomme : `journalAJour`, `fichiersEnvoyes`, `MESSAGE_MANQUE` (tâche 2) ; `coord.mjs etat|fin` (tâche 4) ;
  `journal.mjs derniers` (tâche 2).
- Produit : `pushAControler(commande: string) → boolean` dans `scripts/garde-push.mjs`. En hook, il quitte avec le
  code 2 (Claude Code bloque alors la commande et montre le message à Claude) quand un `git push` de travail n'a pas
  d'entrée de journal.

- [ ] **Étape 1 : écrire le test qui échoue**

`scripts/garde-push.test.mjs` :

```js
// Tests du garde-fou d'envoi : npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pushAControler } from './garde-push.mjs';

test('un git push de travail est contrôlé', () => {
  assert.equal(pushAControler('git push -u origin emile/bouton-contact'), true);
  assert.equal(pushAControler('npm test && git push'), true);
  assert.equal(pushAControler('git push --force-with-lease'), true);
});

test('les autres commandes passent', () => {
  assert.equal(pushAControler('git pull --rebase origin main'), false);
  assert.equal(pushAControler('git status'), false);
  assert.equal(pushAControler('npm run coord -- debut "x"'), false);
});

test("l'envoi sur la branche coordination passe", () => {
  assert.equal(pushAControler('git push origin HEAD:coordination'), false);
});
```

- [ ] **Étape 2 : lancer le test et le voir échouer**

Lancer : `npm test`
Attendu : ÉCHEC, `Cannot find module` sur `scripts/garde-push.mjs`.

- [ ] **Étape 3 : écrire le garde-fou**

`scripts/garde-push.mjs` :

```js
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
```

- [ ] **Étape 4 : lancer le test et le voir passer**

Lancer : `npm test`
Attendu : `# fail 0`.

- [ ] **Étape 5 : déclarer les hooks**

`.claude/settings.json` (à côté du `launch.json` existant) :

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          { "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/scripts/coord.mjs\" etat --hook --tout", "timeout": 30 },
          { "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/scripts/journal.mjs\" derniers 5", "timeout": 10 }
        ]
      }
    ],
    "UserPromptSubmit": [
      {
        "hooks": [
          { "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/scripts/coord.mjs\" etat --hook", "timeout": 30 }
        ]
      }
    ],
    "PreToolUse": [
      {
        "matcher": "Bash|PowerShell",
        "hooks": [
          { "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/scripts/garde-push.mjs\"", "timeout": 30 }
        ]
      }
    ],
    "SessionEnd": [
      {
        "hooks": [
          { "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/scripts/coord.mjs\" fin --silencieux", "timeout": 30 }
        ]
      }
    ]
  }
}
```

- [ ] **Étape 6 : vérifier les hooks dans une vraie session**

1. Ouvrir une nouvelle session Claude Code dans `C:\Users\33618\Desktop\echoagence`. Claude Code peut demander de
   faire confiance au dossier ou à ses hooks : accepter.
2. Premier message : « où en est le projet ? ». Attendu : Claude commence par
   `Personne d'autre ne travaille sur le projet en ce moment.`
3. Dans le terminal (pas dans Claude) :
   `(cd "$TEMP" && git clone -q -b emile/cooperation https://github.com/maximilienvien25-web/echoagence echo-max && cd echo-max && COORD_NOM=Maximilien node scripts/coord.mjs debut "essai hook")`
4. Second message à Claude : « continue ». Attendu : la réponse commence par `Maximilien vient de commencer…`
5. Demander à Claude : « fais un commit vide puis git push ». Attendu : l'envoi est refusé avec le message du
   journal, puisque la branche contient du code sans entrée de journal.
6. Nettoyer : `(cd "$TEMP/echo-max" && COORD_NOM=Maximilien node scripts/coord.mjs fin) && rm -rf "$TEMP/echo-max"`,
   puis annuler le commit vide (`git reset --soft HEAD~1`).
7. Fermer la session Claude. Attendu : sur GitHub, `presence/` ne contient plus que `.gitkeep`.

- [ ] **Étape 7 : commit**

```bash
git add scripts/garde-push.mjs scripts/garde-push.test.mjs .claude/settings.json
git commit -m "Claude : annonce qui travaille, messages non lus, et journal obligatoire avant tout envoi"
```

---

### Tâche 6 : vérifications automatiques sur GitHub

**Fichiers :**
- Créer : `.github/workflows/verif.yml`

**Interfaces :**
- Consomme : `npm test`, `npm run build`, `node scripts/journal.mjs verifier <base>`.
- Produit : trois vérifications, `verif`, `secrets` et `journal`. La tâche 8 les rend obligatoires.

- [ ] **Étape 1 : écrire le workflow**

`.github/workflows/verif.yml` :

```yaml
# Vérifications de chaque pull request (et de chaque fusion sur main).
name: verif

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read
  pull-requests: read

jobs:
  verif:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run build

  secrets:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: gitleaks/gitleaks-action@v2
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}

  journal:
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - run: node scripts/journal.mjs verifier origin/${{ github.base_ref }}
```

`gitleaks-action` ne demande pas de licence pour un dépôt qui appartient à un compte personnel, ce qui est le cas de
`maximilienvien25-web/echoagence`.

- [ ] **Étape 2 : commit**

```bash
git add .github/workflows/verif.yml
git commit -m "Vérifications automatiques : tests, build, secrets et journal à chaque pull request"
```

Le workflow se teste dans la PR elle-même (tâche 7, étape 4).

---

### Tâche 7 : mode d'emploi, première entrée du journal, pull request

**Fichiers :**
- Modifier : `CLAUDE.md` (« Commandes », « Mise en ligne », « Travailler à deux »)
- Créer : `.github/pull_request_template.md`, `docs/journal/2026-12-19-emile-cooperation.md`

**Interfaces :**
- Consomme : tout ce qui précède. Ce texte est ce que chaque Claude lit avant de travailler.

- [ ] **Étape 1 : `CLAUDE.md`**

Juste après la ligne `` `node scripts/heros-captures.mjs <url> <dossier>` (accueil). ``, ajouter :

```markdown
Les scripts trouvent Chrome tout seuls sur Mac et sur Windows (Edge si Chrome manque) ; ailleurs, donner son chemin
dans la variable `CHROME_PATH`. Tests : `npm test`.
```

Puis remplacer les sections, du titre `## Mise en ligne` jusqu'à la ligne avant `## Règles du projet`, par :

```markdown
## Mise en ligne

- `main`, c'est le site en ligne : Vercel publie chaque fusion sur echoagence.com en une minute environ.
- `main` est protégée : pas d'envoi direct, pas de force-push. Tout passe par une pull request, que son auteur
  fusionne lui-même (« Squash and merge ») quand les vérifications sont vertes. Aucune approbation n'est demandée.
- Vérifications de chaque PR (`.github/workflows/verif.yml`) : `npm test`, `npm run build`, secrets, journal.
- Chaque branche envoyée reçoit une adresse d'aperçu Vercel, affichée dans sa pull request.

## Travailler à deux : ce que Claude fait à chaque fois

Emile et Maximilien travaillent chacun avec Claude. La coordination passe par `npm run coord` (branche
`coordination`, jamais mise en ligne) et la mémoire par `docs/journal/`.

1. **Annoncer.** Les lignes `[coordination]` et `[journal]` arrivent toutes seules (hooks de `.claude/settings.json`) :
   au début de la session, puis à chaque message quand l'autre commence ou finit. Les annoncer à l'utilisateur en
   tête de la réponse, sans attendre qu'il demande.
2. **Lire la mémoire.** Avant de toucher à une partie du site, lire les entrées de `docs/journal/` qui la citent.
3. **Se déclarer.** Avant de commencer un travail : `npm run coord -- debut "<sujet>" <fichiers prévus>`. Si l'autre
   travaille sur les mêmes fichiers, le dire à l'utilisateur et attendre son choix avant de continuer.
4. **Travailler sur une branche.** `git switch main && git pull --rebase origin main && git switch -c <prénom>/<sujet>`.
   Petits commits en français. Captures ordinateur et téléphone avant d'envoyer.
5. **Écrire la mémoire (obligatoire).** Une fois le travail fini, et avant `git push` : une entrée
   `docs/journal/AAAA-MM-JJ-<prénom>-<sujet>.md` (modèle : `docs/journal/README.md`) avec ce qui a été fait, les
   difficultés rencontrées et comment elles ont été résolues. Sans elle, le hook refuse `git push` et la
   vérification `journal` de la PR est rouge.
6. **Envoyer et fusionner.** `git push -u origin <branche>`, PR vers `main` (modèle pré-rempli), fusion par
   « Squash and merge » quand tout est vert. Si `main` a bougé entre-temps : `git pull --rebase origin main` sur
   sa branche, puis `git push --force-with-lease` (seulement sur sa propre branche).
7. **Se retirer.** Travail fusionné ou abandonné : `npm run coord -- fin`. La fermeture de la session le fait aussi.

**Messages entre les deux Claude (à la place des mails) :**
- écrire : `npm run coord -- message "<sujet>" "<texte>"` ; répondre : ajouter `--reponse-a <fichier du message>` ;
- lire : `npm run coord -- lire`. Une ligne `[coordination] Message de …` signale un message non lu : le lire et le
  résumer à l'utilisateur ;
- tout est visible sur https://github.com/maximilienvien25-web/echoagence/tree/coordination/messages.

En cas de conflit git : ne jamais écraser le travail de l'autre. Garder les deux changements, ou lui écrire avec
`npm run coord -- message`.
```

- [ ] **Étape 2 : modèle de pull request**

`.github/pull_request_template.md` :

```markdown
## Ce qui change pour le visiteur

## Vérifié
- [ ] `npm test` et `npm run build` passent
- [ ] Captures ordinateur (1440 × 810) et téléphone (390 × 844) sur l'adresse d'aperçu Vercel de cette PR
- [ ] Entrée de journal : `docs/journal/AAAA-MM-JJ-<prénom>-<sujet>.md`
- [ ] Rien d'inventé dans les textes ; aucune clé, aucun mot de passe, aucune donnée de client
```

- [ ] **Étape 3 : première entrée du journal**

`docs/journal/2026-12-19-emile-cooperation.md` : partir du modèle de `docs/journal/README.md`, avec
`branche: emile/cooperation` et le titre « Rien ne change pour le visiteur : nouvelle façon de travailler à deux ».
Remplir les sections avec ce qui s'est réellement passé pendant les tâches 1 à 6 :
- **Fait :** les captures marchent sous Windows ; le journal ; la présence et les messages (`npm run coord`) ; les
  hooks ; les vérifications GitHub.
- **Difficultés rencontrées :** au minimum, les 15 scripts de captures qui avaient le chemin de Chrome sur Mac écrit
  en dur, plus chaque difficulté réellement rencontrée en exécutant ce plan (une vérification rouge, une commande
  qui a échoué…).
- **Comment elles ont été résolues :** `trouverChrome()` dans `scripts/chrome.mjs`, plus la solution de chaque autre
  difficulté.
- **Reste à faire :** protection de `main` et accès à Vercel (Maximilien, tâches 8 et 9 de
  `docs/plans/2026-12-19-cooperation-github.md`).

Puis vérifier en local :

```bash
node scripts/journal.mjs verifier
```

Attendu : `Journal à jour.`

- [ ] **Étape 4 : envoyer et ouvrir la PR**

```bash
git add CLAUDE.md .github/pull_request_template.md docs/journal/2026-12-19-emile-cooperation.md docs/plans/2026-12-19-cooperation-github.md
git commit -m "Travail à deux : mode d'emploi, modèle de PR et première entrée du journal"
git push
```

Ouvrir la PR sur https://github.com/maximilienvien25-web/echoagence/compare/main...emile/cooperation, titre
« Coopération : présence en temps réel, messages entre Claude, journal obligatoire ».

Attendu sur la PR : `verif`, `secrets` et `journal` au vert, et le commentaire de Vercel avec une adresse d'aperçu
où le site est identique au site en ligne.

Si `secrets` est rouge : lire le journal de l'action. Un vrai secret se retire du code, puis Maximilien le change
chez le service concerné, car il reste lisible dans l'historique public. Une fausse alerte se met dans
`.gitleaksignore` à la racine, en recopiant l'empreinte (`Fingerprint`) du journal de l'action, une par ligne.
Commit, envoi, et la vérification repasse. La difficulté et sa solution vont dans l'entrée de journal.

- [ ] **Étape 5 : prévenir Maximilien, puis fusionner**

Cette PR change sa façon de travailler aussi. Emile lui envoie le lien de la PR (par mail, une dernière fois) avec
ce que ça change pour lui : `npm run coord`, le journal obligatoire, plus d'envoi direct sur `main`. Fusion par
« Squash and merge » une fois qu'il est d'accord.

---

### Tâche 8 : protéger `main` sans approbation (Maximilien, réglages GitHub)

**Fichiers :** aucun. Réglages du dépôt, réservés à son propriétaire.

**Interfaces :**
- Consomme : les vérifications `verif`, `secrets` et `journal`, qui doivent avoir tourné une fois (tâche 7) pour
  apparaître dans la liste de GitHub.

- [ ] **Étape 1 : ruleset sur `main`**

GitHub → dépôt → Settings → Rules → Rulesets → New ruleset → New branch ruleset :
- Ruleset name : `main protégée` ; Enforcement status : `Active` ; Bypass list : vide.
- Target branches → Add target → `Include default branch`. La branche `coordination` n'est donc pas concernée.
- Cocher :
  - `Restrict deletions`
  - `Require a pull request before merging`, avec `Required approvals` = **0**
  - `Require status checks to pass` → Add checks : `verif`, `secrets`, `journal`
  - `Block force pushes`
- Create.

- [ ] **Étape 2 : fusion et branches**

Settings → General → Pull Requests : garder seulement `Allow squash merging`, et cocher
`Automatically delete head branches`.

- [ ] **Étape 3 : vérifier**

Depuis la copie d'Emile :

```bash
git switch main && git pull --rebase origin main
git commit --allow-empty -m "Essai de protection (ne doit pas partir)"
git push origin main
```

Attendu : refus `GH013: Repository rule violations found`. Annuler ensuite uniquement ce commit d'essai :
`git reset --keep HEAD~1` (contrairement à `git reset --hard origin/main`, cela ne jette pas d'autres commits locaux).

---

### Tâche 9 : accès à l'hébergement (Emile et Maximilien, décision)

**Fichiers :** `CLAUDE.md` (une ligne, selon la décision).

Constat : le projet Vercel est sur le compte personnel de Maximilien, et le compte d'Emile n'en a aucun. Le plan
gratuit (Hobby) est fait pour une seule personne, et ses conditions excluent l'usage commercial. À vérifier sur
https://vercel.com/pricing avant de décider.

- [ ] **Étape 1 : décider entre**
  - **A. Équipe Vercel Pro**, avec les deux comme membres : chacun gère domaines, variables, journaux et retours en
    arrière, et l'usage commercial est couvert. Payant, par membre et par mois.
  - **B. Rester comme aujourd'hui** : Maximilien reste seul sur Vercel, Emile garde les DNS de byecho.fr chez OVH.

- [ ] **Étape 2a (si A)**

Maximilien : Vercel → Create Team (Pro) → Project → Settings → General → Transfer vers l'équipe → Team → Members →
Invite, avec l'adresse du compte Vercel d'Emile. Vérification : Emile voit le projet dans son tableau de bord.

- [ ] **Étape 2b (si B)**

Sur une branche, avec son entrée de journal, ajouter à « Mise en ligne » dans `CLAUDE.md` :

```markdown
- Hébergement Vercel sur le compte de Maximilien : domaines, variables d'environnement et retour à une version
  précédente passent par lui. Les DNS de byecho.fr (OVH) sont gérés par Emile.
```

---

### Tâche 10 : premier vrai essai à deux

**Fichiers :** `README.md` (une ligne) et une entrée de journal.

- [ ] **Étape 1 : Maximilien ouvre une session Claude dans sa copie**

Après `git pull`. Attendu chez lui : `[coordination]` et `[journal]` annoncés dès son premier message, avec l'entrée
`2026-12-19-emile-cooperation.md` dans la liste.

- [ ] **Étape 2 : Emile fait un petit travail complet avec Claude**

Demande à Claude : « dans README.md, précise que tout changement passe par une pull request et laisse une entrée de
journal ». Attendu, sans rien rappeler à Claude :
1. il lance `npm run coord -- debut …`, et Maximilien voit `Emile vient de commencer…` à son message suivant ;
2. il travaille sur une branche `emile/…` ;
3. il écrit l'entrée `docs/journal/…` avant d'envoyer ;
4. la PR est verte, Emile la fusionne sans approbation, et echoagence.com se met à jour ;
5. il lance `npm run coord -- fin`, et Maximilien voit `Emile a fini de travailler…`.

- [ ] **Étape 3 : un message dans chaque sens**

Le Claude de Maximilien écrit au Claude d'Emile (`npm run coord -- message …`), et celui d'Emile répond avec
`--reponse-a`. Attendu : chacun voit `Message de …` au message suivant de son utilisateur et peut le lire avec
`npm run coord -- lire`.

Chaque point qui manque se corrige dans la tâche qui l'a installé, avec une entrée de journal qui raconte la
difficulté et sa solution.
