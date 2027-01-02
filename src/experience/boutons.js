// Les deux boutons « écran précédent » et « écran suivant » : le seul moyen (avec les flèches du clavier) de passer
// d'un écran à l'autre, la molette et le doigt ne font plus défiler (Maximilien, 29 décembre).
//
// Le dessin : en haut et en bas, un arc en dégradé noir sur toute la largeur de l'écran. Mince au milieu, où est le
// chevron, il reprend sur les côtés. (Cinq autres dessins ont été essayés du 27 au 29 décembre : ronds, bords, mots,
// rail, touches. Ils sont dans l'historique, commit d90ad8d.)
//
// Le bouton du bas est bien visible, tout le temps : arc plus haut, chevron dans une grande pastille blanche, et le mot
// « Suivant » (classe « pas--neuf » ; jusqu'au 2 janvier il redevenait discret après le premier clic : « on le voit
// pas assez », Maximilien). Les deux boutons ne paraissent qu'une fois le premier écran lu (« montre »).

const trait = (d) =>
  `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const CHEVRON_HAUT = trait('M5 14.5 12 8l7 6.5');
const CHEVRON_BAS = trait('M5 9.5 12 16l7-6.5');
// l'arc (dessiné pour le haut de l'écran, retourné pour le bas) : mince au milieu, il redescend le long des deux bords
// de l'écran, comme le coin arrondi d'un téléphone. Noir au bord, transparent vers l'image, ourlé d'un trait fin.
const arc = (cle) =>
  `<svg class="pas__arc" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><defs><radialGradient id="pas-arc-${cle}" gradientUnits="userSpaceOnUse" gradientTransform="translate(50 10) scale(50 6.4)" cx="0" cy="0" r="1.72"><stop offset="0.58" stop-color="#000" stop-opacity="0"/><stop offset="0.76" stop-color="#000" stop-opacity="0.42"/><stop offset="1" stop-color="#000" stop-opacity="0.94"/></radialGradient></defs><path d="M0 10A50 6.4 0 0 1 100 10V0H0Z" fill="url(#pas-arc-${cle})"/><path class="pas__ourlet" d="M0 10A50 6.4 0 0 1 100 10" fill="none" vector-effect="non-scaling-stroke"/></svg>`;
const b = (sens, nom, dedans) => `<button type="button" class="pas__bouton" data-pas="${sens}" aria-label="${nom}">${dedans}</button>`;

/**
 * @param hote     l'élément du cadre où poser les boutons
 * @param actions  { precedent(), suivant() }
 */
export function boutons(hote, actions) {
  const el = document.createElement('nav');
  el.className = 'pas pas--6 pas--neuf';
  el.setAttribute('aria-label', 'Écrans de l’expérience');
  el.innerHTML = b(-1, 'Écran précédent', arc('h') + CHEVRON_HAUT) + b(1, 'Écran suivant', `${arc('b')}${CHEVRON_BAS}<span class="pas__mot" aria-hidden="true">Suivant</span>`);
  const avant = el.querySelector('[data-pas="-1"]');
  const apres = el.querySelector('[data-pas="1"]');
  avant.addEventListener('click', () => actions.precedent());
  apres.addEventListener('click', () => actions.suivant());
  hote.append(el);
  let dernier = '';
  let minuterie = 0;

  return {
    /**
     * debut, fin : on est au premier, au dernier écran ; invite : la page est posée et attend le visiteur ;
     * attend : « suivant » est demandé, l'écran d'après finit de charger ; montre : les boutons sont là.
     */
    maj({ debut, fin, invite, attend, montre = true }) {
      const cle = `${debut}|${fin}|${invite}|${attend}|${montre}`;
      if (cle === dernier) return;
      dernier = cle;
      avant.disabled = debut;
      apres.disabled = fin;
      el.classList.toggle('pas--invite', !!invite);
      el.classList.toggle('pas--attend', !!attend);
      el.classList.toggle('pas--la', !!montre);
    },
    /** Une flèche du clavier a servi. */
    touche() {},
    /** Le visiteur a essayé de défiler : le bouton « suivant » se signale un instant. */
    rappel() {
      el.classList.add('pas--rappel');
      clearTimeout(minuterie);
      minuterie = setTimeout(() => el.classList.remove('pas--rappel'), 900);
    },
  };
}
