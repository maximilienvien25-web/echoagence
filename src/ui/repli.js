// Rendu de repli (§8) : mouvement réduit, ou WebGL absent.
// Formes : image fixe pré-rendue de la pile (scripts/pile-repli.mjs), qui disparaît en fondu au seuil.
// Galerie : les captures des sites en liste verticale sur fond sombre, avec une lumière fixe,
// et à la fin « Votre site ici » avec le bouton Réserver.
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ecransGalerie, nomAccessible } from '../data/sites.js';
import { bus } from '../lib/bus.js';
import { dessinerEcranFinal, dessinerProvisoire } from '../scene/galerie/provisoire.js';

function el(tag, classe, texte) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texte != null) e.textContent = texte;
  return e;
}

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
    ...ecransGalerie.map((site, i) => {
      const li = document.createElement('li');
      const figure = el('figure', 'realisation');
      if (site.image) {
        const img = document.createElement('img');
        img.src = site.image;
        img.alt = nomAccessible(site, i);
        img.loading = 'lazy';
        img.width = 1600;
        img.height = 1000;
        figure.append(img);
      } else {
        const toile = site.final ? dessinerEcranFinal(1024) : dessinerProvisoire(site, 1024);
        toile.setAttribute('role', 'img');
        toile.setAttribute('aria-label', nomAccessible(site, i));
        figure.append(toile);
      }
      // « Votre site ici » : le bouton Réserver juste dessous
      const legende = el('figcaption', 'realisation__action');
      if (site.final) {
        const b = el('button', 'bouton bouton--grand', 'Réserver un appel');
        b.type = 'button';
        b.setAttribute('aria-haspopup', 'dialog');
        b.addEventListener('click', () => document.querySelector('.entete [data-reserver]')?.click());
        legende.append(b);
      }
      if (site.final) figure.append(legende);
      li.append(figure);
      return li;
    }),
  );

  ScrollTrigger.refresh();
}
