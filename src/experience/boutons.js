// Les deux boutons « écran précédent » et « écran suivant ».
//
// Le dessin retenu est le 6, « arcs » (Maximilien, 29 décembre) : c'est lui qu'on voit sans rien demander. Les cinq
// autres restent à l'essai par l'adresse, /experience/?boutons=1 … 6 (une petite réglette en haut de l'écran permet
// alors de passer de l'un à l'autre), le temps qu'il confirme qu'on peut les retirer.
//   1 « ronds »   deux petits ronds en bas à droite ; l'anneau du second se remplit avec l'avancée dans la page
//   2 « bords »   les deux bords de l'écran sont les boutons, sur toute la hauteur
//   3 « mots »    « Précédent » et « Suivant » en très grandes lettres au trait, à moitié sorties du bas de l'écran
//   4 « rail »    un rail vertical dans la marge droite : un cran par écran, deux chevrons, un compteur
//   5 « touches » deux touches de clavier, qui s'enfoncent (aussi quand on appuie sur les vraies flèches)
//   6 « arcs »    en haut et en bas, un arc en dégradé noir sur toute la largeur de l'écran : mince au milieu, il
//                 reprend sur les côtés (le 27 décembre c'était l'inverse, une calotte bombée au milieu)

const trait = (d, l = 24, h = 24) =>
  `<svg viewBox="0 0 ${l} ${h}" width="${l}" height="${h}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const HAUT = trait('M12 19V5M5.5 11.5 12 5l6.5 6.5');
const BAS = trait('M12 5v14M5.5 12.5 12 19l6.5-6.5');
const CHEVRON_HAUT = trait('M5 14.5 12 8l7 6.5');
const CHEVRON_BAS = trait('M5 9.5 12 16l7-6.5');
// l'arc (dessiné pour le haut de l'écran, retourné pour le bas) : mince au milieu, il redescend le long des deux bords
// de l'écran, comme le coin arrondi d'un téléphone. Noir au bord, transparent vers l'image, ourlé d'un trait fin.
const arc = (cle) =>
  `<svg class="pas__arc" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><defs><radialGradient id="pas-arc-${cle}" gradientUnits="userSpaceOnUse" gradientTransform="translate(50 10) scale(50 6.4)" cx="0" cy="0" r="1.72"><stop offset="0.58" stop-color="#000" stop-opacity="0"/><stop offset="0.76" stop-color="#000" stop-opacity="0.42"/><stop offset="1" stop-color="#000" stop-opacity="0.94"/></radialGradient></defs><path d="M0 10A50 6.4 0 0 1 100 10V0H0Z" fill="url(#pas-arc-${cle})"/><path class="pas__ourlet" d="M0 10A50 6.4 0 0 1 100 10" fill="none" vector-effect="non-scaling-stroke"/></svg>`;
const b = (sens, nom, dedans, classe = '') => `<button type="button" class="pas__bouton ${classe}" data-pas="${sens}" aria-label="${nom}">${dedans}</button>`;

const GABARITS = {
  1: () => b(-1, 'Écran précédent', HAUT) + b(1, 'Écran suivant', `<svg class="pas__anneau" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26.5" pathLength="1"/></svg>${BAS}`),
  2: () => b(-1, 'Écran précédent', trait('M19 4 5 44l14 40', 24, 88)) + b(1, 'Écran suivant', trait('M5 4l14 40L5 84', 24, 88)),
  3: () => b(-1, 'Écran précédent', '<span>Précédent</span>') + b(1, 'Écran suivant', '<span>Suivant</span>'),
  4: (n) =>
    b(-1, 'Écran précédent', CHEVRON_HAUT) +
    `<ol class="pas__rail" aria-hidden="true">${'<li></li>'.repeat(n)}</ol>` +
    b(1, 'Écran suivant', CHEVRON_BAS) +
    '<p class="pas__compte" aria-hidden="true"><b></b><span></span></p>',
  6: () => b(-1, 'Écran précédent', arc('h') + CHEVRON_HAUT) + b(1, 'Écran suivant', arc('b') + CHEVRON_BAS),
  5: () => b(-1, 'Écran précédent', HAUT, 'pas__touche') + b(1, 'Écran suivant', BAS, 'pas__touche') + '<span class="pas__aide">ou les flèches du clavier</span>',
};
const RETENU = 6;
const NOMS = { 1: 'Ronds', 2: 'Bords', 3: 'Mots', 4: 'Rail', 5: 'Touches', 6: 'Arcs' };

/**
 * @param hote     l'élément du cadre où poser les boutons
 * @param n        nombre d'écrans (d'arrêts)
 * @param actions  { precedent(), suivant() }
 */
export function boutons(hote, n, actions) {
  const params = new URLSearchParams(location.search);
  let style = Number(params.get('boutons')) || RETENU;
  if (!GABARITS[style]) style = RETENU;
  const essai = params.has('boutons');
  let el = null;
  let dernier = '';

  function monter() {
    el?.remove();
    el = null;
    dernier = '';
    if (!style) return;
    el = document.createElement('nav');
    el.className = `pas pas--${style}`;
    el.setAttribute('aria-label', 'Écrans de l’expérience');
    el.innerHTML = GABARITS[style](n);
    for (const bouton of el.querySelectorAll('[data-pas]')) bouton.addEventListener('click', () => (bouton.dataset.pas === '1' ? actions.suivant() : actions.precedent()));
    hote.append(el);
  }
  monter();

  if (essai) {
    // la réglette d'essai : passer d'un dessin à l'autre sans recharger
    const reglette = document.createElement('div');
    reglette.className = 'pas-essai';
    reglette.innerHTML = `<span>Boutons à l’essai</span>${Object.keys(GABARITS)
      .map((k) => `<button type="button" data-style="${k}">${k} · ${NOMS[k]}</button>`)
      .join('')}`;
    const marquer = () => {
      reglette.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(Number(x.dataset.style) === style)));
      reglette.classList.toggle('pas-essai--bas', style === 6); // l'arc du haut prend sa place
    };
    reglette.addEventListener('click', (e) => {
      const k = Number(e.target.closest('button')?.dataset.style);
      if (!k) return;
      style = k;
      monter();
      marquer();
      params.set('boutons', k);
      history.replaceState(null, '', `${location.pathname}?${params}`);
    });
    marquer();
    hote.append(reglette);
  }

  return {
    /** i : l'écran où l'on est (0 = avant le premier), part : avancée dans la page de 0 à 1. */
    maj({ i, part, debut, fin }) {
      if (!el) return;
      const cle = `${i}|${debut}|${fin}|${style === 1 ? part.toFixed(3) : ''}`;
      if (cle === dernier) return;
      dernier = cle;
      el.querySelector('[data-pas="-1"]').disabled = debut;
      el.querySelector('[data-pas="1"]').disabled = fin;
      if (style === 1) el.querySelector('.pas__anneau circle').style.strokeDashoffset = (1 - part).toFixed(3);
      if (style === 4) {
        el.querySelectorAll('.pas__rail li').forEach((li, k) => {
          li.classList.toggle('ici', k === i - 1);
          li.classList.toggle('vu', k < i - 1);
        });
        el.querySelector('.pas__compte b').textContent = String(Math.max(1, i)).padStart(2, '0');
        el.querySelector('.pas__compte span').textContent = ` / ${n}`;
      }
    },
    /** Une flèche du clavier a servi : la touche dessinée s'enfonce aussi. */
    touche(sens) {
      const bouton = el?.querySelector(`[data-pas="${sens}"]`);
      if (!bouton) return;
      bouton.classList.add('enfonce');
      setTimeout(() => bouton.classList.remove('enfonce'), 160);
    },
  };
}
