// Page « Tous les sites » : la planche. Les cartes de l'accueil (src/projets.js), toutes ensemble et côte à côte,
// qui paraissent doucement l'une après l'autre. Chaque vignette ouvre son site : une page de ce site-ci dans le même
// onglet, un site d'ailleurs dans un autre.
// Les vignettes (public/sites/vignettes/<id>.webp, 960 × 600) sont le haut de la capture de chaque site, en petit :
// quatorze captures pleine page pesaient trop pour un téléphone. Une carte de plus = une vignette de plus (voir
// CLAUDE.md ; scripts/tous.test.mjs le vérifie).
import './style.css';
import { projets } from '../projets.js';

const planche = document.querySelector('.planche');

const el = (nom, classe, texte) => {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (texte) e.textContent = texte;
  return e;
};

planche.append(
  ...projets.map((p, i) => {
    const li = el('li', 'planche__case');
    li.style.setProperty('--i', String(i));
    li.style.setProperty('--couleur', p.couleur);

    const a = el('a', 'vignette');
    a.href = p.url;
    if (!p.url.startsWith('/')) {
      a.target = '_blank';
      a.rel = 'noopener';
    }

    const cadre = el('span', 'vignette__cadre');
    if (p.capture) {
      const image = el('img');
      image.src = `/sites/vignettes/${p.id}.webp`;
      image.alt = '';
      image.width = 960;
      image.height = 600;
      image.decoding = 'async';
      if (i > 5) image.loading = 'lazy';
      cadre.append(image);
    }
    a.append(cadre, el('span', 'vignette__titre', p.titre), el('span', 'vignette__ligne', p.ligne));
    li.append(a);
    return li;
  }),
);

// l'état de départ est peint, puis la planche paraît
requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('pret')));
