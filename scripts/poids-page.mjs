// Poids d'une page construite par Vite, tel qu'un téléphone le télécharge au premier chargement :
//   node scripts/poids-page.mjs dist fast-food
// Compte dist/<page>/index.html, chaque fichier qu'il cite (src, href) et chaque url(...) des CSS cités.
// html, css et js : compressés gzip (comme les sert Vercel) ; polices et images : telles quelles.
// Sort en erreur au-dessus du budget de la page fast food (100 Ko en tout, 6 Ko de JavaScript).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

export const BUDGET = { total: 100_000, js: 6_000 };

export function poidsPage(dist, page) {
  const lire = (chemin) => readFileSync(join(dist, chemin));
  const html = lire(join(page, 'index.html'));
  const cites = new Set([...html.toString().matchAll(/(?:src|href)="(\/[^"#?]+)/g)].map((m) => m[1]));
  for (const css of [...cites].filter((c) => c.endsWith('.css'))) {
    for (const m of lire(css).toString().matchAll(/url\(\s*['"]?(\/[^'")?#]+)/g)) cites.add(m[1]);
  }
  const poids = { html: gzipSync(html).length, css: 0, js: 0, polices: 0, autres: 0 };
  for (const c of cites) {
    const contenu = lire(c);
    if (/\.m?js$/.test(c)) poids.js += gzipSync(contenu).length;
    else if (c.endsWith('.css')) poids.css += gzipSync(contenu).length;
    else if (/\.woff2?$/.test(c)) poids.polices += contenu.length;
    else poids.autres += contenu.length;
  }
  return { ...poids, total: poids.html + poids.css + poids.js + poids.polices + poids.autres };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [dist = 'dist', page = 'fast-food'] = process.argv.slice(2);
  const p = poidsPage(dist, page);
  for (const [cle, octets] of Object.entries(p)) console.log(`${cle.padEnd(8)} ${(octets / 1000).toFixed(1).padStart(6)} Ko`);
  const trop = [p.total > BUDGET.total && 'total', p.js > BUDGET.js && 'js'].filter(Boolean);
  if (trop.length) {
    console.error(`au-dessus du budget : ${trop.join(', ')}`);
    process.exit(1);
  }
}
