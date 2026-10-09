// Rendu de repli (§8).
// Formes : image fixe pré-rendue de la pile (scripts/pile-repli.mjs), qui disparaît en fondu au seuil.
// Mouvement réduit (liste: true) : pas de parcours animé ; les réalisations en liste (capture, nom,
// métier), et à la fin « Votre site ici » avec le bouton Réserver.
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ecransGalerie, ligneDe, nomAccessible } from '../data/sites.js';
import { bus } from '../lib/bus.js';

function el(tag, classe, texte) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texte != null) e.textContent = texte;
  return e;
}

export function initRepli({ liste = true } = {}) {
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

  if (!liste) return;
  document.documentElement.classList.add('repli-liste');
  const ul = document.querySelector('.galerie__liste');
  ul.classList.remove('sr-only');
  ul.replaceChildren(
    ...ecransGalerie.map((site, i) => {
      const li = document.createElement('li');
      const figure = el('figure', 'realisation');
      if (site.final) {
        figure.classList.add('realisation--final');
        figure.append(el('p', 'realisation__final', 'Votre site ici.'));
        const b = el('button', 'bouton bouton--grand', 'Réserver un appel');
        b.type = 'button';
        b.setAttribute('aria-haspopup', 'dialog');
        b.addEventListener('click', () => document.querySelector('.entete [data-reserver]')?.click());
        figure.append(b);
      } else {
        const cadre = el('div', 'realisation__ecran');
        const img = document.createElement('img');
        img.src = site.image;
        img.alt = nomAccessible(site, i);
        img.loading = 'lazy';
        cadre.append(img);
        const legende = el('figcaption', 'realisation__legende');
        const nom = el('strong', '', site.titre);
        legende.append(nom);
        if (site.exemple) legende.append(el('span', 'pastille-exemple', 'Exemple'));
        legende.append(el('span', 'realisation__ligne', ligneDe(site)));
        figure.append(cadre, legende);
      }
      li.append(figure);
      return li;
    }),
  );

  ScrollTrigger.refresh();
}
