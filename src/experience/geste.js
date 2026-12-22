// Le petit signe « à vous » : une souris dessinée au trait qui se promène (ou un doigt, sur un écran tactile),
// affichée quand un écran attend un geste du visiteur. Elle s'efface dès qu'il s'y met.
//
// Une demande : { type, cle, mot, motDoigt }. Types : « souris » (bouger la souris), « prise » (attraper et
// tirer), « molette » (défiler).
const DEFILER = { mot: 'Faites défiler', motDoigt: 'Glissez vers le haut' };

export function geste(el, tactile) {
  const mot = el.querySelector('.geste__mot');
  const faits = new Set(); // les gestes déjà faits : on ne les redemande pas
  let affichee = null;
  let chemin = 0;

  function maj(demande) {
    if (demande && faits.has(demande.cle)) demande = null;
    if ((demande?.cle ?? null) === (affichee?.cle ?? null)) return;
    affichee = demande;
    chemin = 0;
    if (demande) {
      const texte = demande.type === 'molette' ? DEFILER : demande;
      el.dataset.type = tactile ? (demande.type === 'molette' ? 'glisse' : 'doigt') : demande.type;
      mot.textContent = (tactile ? (texte.motDoigt ?? texte.mot) : texte.mot) ?? '';
    }
    el.classList.toggle('visible', !!demande);
  }

  /** La souris (ou le doigt) vient de parcourir tant de pixels, bouton enfoncé ou non. */
  function bouge(pixels, enfonce) {
    if (!affichee || affichee.type === 'molette') return;
    if (affichee.type === 'prise' && !enfonce && !tactile) return;
    chemin += pixels;
    if (chemin > 70) {
      faits.add(affichee.cle);
      maj(null);
    }
  }

  return { maj, bouge, fait: (cle) => faits.has(cle) };
}
