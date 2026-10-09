// Rendu de repli (§8) : mouvement réduit, ou WebGL absent.
// Formes : image fixe pré-rendue de la pile (scripts/pile-repli.mjs), qui disparaît en fondu au seuil.
// Galerie : les captures des sites en liste verticale sur fond sombre, avec une lumière fixe.
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { nomAccessible, sites } from '../data/sites.js';
import { bus } from '../lib/bus.js';
import { dessinerProvisoire } from '../scene/galerie/provisoire.js';

export function initRepli() {
  document.documentElement.classList.add('repli');

  const pile = document.createElement('picture');
  pile.className = 'pile-repli';
  pile.setAttribute('aria-hidden', 'true');
  pile.innerHTML =
    '<source media="(max-width: 767px)" srcset="/repli/pile-mobile.webp">' +
    '<source media="(max-width: 1279px)" srcset="/repli/pile-tablette.webp">' +
    '<img src="/repli/pile-desktop.webp" alt="" decoding="async">';
  document.body.prepend(pile);

  bus.on('chute', ({ immediat }) => {
    pile.classList.toggle('pile-repli--immediat', !!immediat);
    pile.classList.add('pile-repli--cachee');
  });
  bus.on('retour', () => {
    pile.classList.remove('pile-repli--immediat');
    pile.classList.remove('pile-repli--cachee');
  });

  const liste = document.querySelector('.galerie__liste');
  liste.classList.remove('sr-only');
  liste.replaceChildren(
    ...sites.map((site, i) => {
      const li = document.createElement('li');
      const figure = document.createElement('figure');
      figure.className = 'realisation';
      if (site.image) {
        const img = document.createElement('img');
        img.src = site.image;
        img.alt = nomAccessible(site, i);
        img.loading = 'lazy';
        img.width = 1600;
        img.height = 1000;
        figure.append(img);
      } else {
        const toile = dessinerProvisoire(site, 1024);
        toile.setAttribute('role', 'img');
        toile.setAttribute('aria-label', nomAccessible(site, i));
        figure.append(toile);
      }
      li.append(figure);
      return li;
    }),
  );

  ScrollTrigger.refresh();
}
