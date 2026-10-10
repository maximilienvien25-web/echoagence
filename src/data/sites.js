// Réalisations montrées dans la galerie (§7.7).
// Tant qu'un champ est vide, la page affiche [À COMPLÉTER : …] à sa place (rien n'est inventé).
//   titre       nom du commerce
//   metier      ex. « Boulangerie »
//   ville, annee
//   prestations ce qui a été fait, ex. ['Site vitrine', 'Réservation en ligne']
//   url         adresse du site en ligne (lien « Voir le site »)
//   image       capture 16:10 (webp 1600 × 1000)
//   pagePleine  capture pleine page (webp 1600 × hauteur de la page) : elle défile dans l'écran
//   couleurs    les 2 couleurs de l'écran provisoire (et de la teinte des projecteurs)
const vide = { titre: null, metier: null, ville: null, annee: null, prestations: [], url: null, image: null, pagePleine: null };

// ⚠ EXEMPLES TEMPORAIRES : ces 4 sites ne sont PAS des réalisations d'echo. Ce sont de beaux sites existants,
// capturés pour montrer le rendu (scripts/captures-exemples.mjs). À remplacer avant toute mise en ligne
// (voir TODO.md) ; tant que `exemple` vaut true, l'étiquette « Exemple » s'affiche à côté du nom.
export const sites = [
  {
    id: 'poilane',
    ...vide,
    exemple: true,
    titre: 'Poilâne',
    metier: 'Boulangerie',
    ville: 'Paris',
    pagePleine: '/sites/exemples/poilane.webp',
    couleurs: ['#3E5C4E', '#C9B79A'],
  },
  {
    id: 'floret',
    ...vide,
    exemple: true,
    titre: 'Floret',
    metier: 'Ferme florale',
    ville: 'États-Unis',
    pagePleine: '/sites/exemples/floret.webp',
    couleurs: ['#8C5A33', '#E6DFD3'],
  },
  {
    id: 'pierre-herme',
    ...vide,
    exemple: true,
    titre: 'Pierre Hermé',
    metier: 'Pâtisserie',
    ville: 'Paris',
    pagePleine: '/sites/exemples/pierreherme.webp',
    couleurs: ['#B7735A', '#F1E4DC'],
  },
  {
    id: 'tartine',
    ...vide,
    exemple: true,
    titre: 'Tartine',
    metier: 'Boulangerie',
    ville: 'San Francisco',
    pagePleine: '/sites/exemples/tartine.webp',
    couleurs: ['#5A4636', '#EFE8DD'],
  },
];

// Dernier écran : vide et éclairé, « Votre site ici » ; en se désagrégeant, ses carrés forment le bouton Réserver.
export const ecranFinal = { id: 'votre-site', final: true, titre: 'Votre site ici', couleurs: ['#2A2723', '#3A352F'] };

/** Tous les écrans de la galerie, dans l'ordre. */
export const ecransGalerie = [...sites, ecranFinal];

export const nomAccessible = (site, i) =>
  site.final ? site.titre : site.titre ? [site.titre, site.metier].filter(Boolean).join(' — ') : `Réalisation ${i + 1}`;

/** Textes du cartel : les champs vides deviennent [À COMPLÉTER : …]. */
export function cartel(site) {
  if (site.final) return { titre: site.titre, ligne: null, prestations: [], url: null };
  const ligne = [site.metier, site.ville, site.annee].filter(Boolean).join(' · ');
  return {
    titre: site.titre ?? '[À COMPLÉTER : nom du commerce]',
    ligne: ligne || '[À COMPLÉTER : métier · ville · année]',
    prestations: site.prestations.length ? site.prestations : site.exemple ? [] : ['[À COMPLÉTER : prestations]'],
    exemple: !!site.exemple,
    url: site.url,
  };
}
