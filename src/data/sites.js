// Réalisations montrées dans la galerie (§7.7).
// Tant qu'un champ est vide, la page affiche [À COMPLÉTER : …] à sa place (rien n'est inventé).
//   titre       nom du commerce
//   metier      ex. « Boulangerie »
//   ville, annee
//   prestations ce qui a été fait, ex. ['Site vitrine', 'Réservation en ligne']
//   url         adresse du site en ligne (lien « Voir le site »)
//   image       capture 16:10 (webp 1600 × 1000)
//   pagePleine  capture pleine page (webp 1600 × hauteur de la page) : elle défile dans l'écran
//   pageMobile  capture du site en version téléphone (webp 780 × 5064) : elle défile dans l'iPhone (galerie mobile)
//   couleurs    les 2 couleurs de l'écran provisoire (et de la teinte des projecteurs)
const vide = { titre: null, metier: null, ville: null, annee: null, prestations: [], url: null, image: null, pagePleine: null, pageMobile: null };

// Réalisations d'echo. Textes relevés sur les sites eux-mêmes (rien d'inventé) ; ce qui manque reste
// [À COMPLÉTER : …] à l'écran. Captures : scripts/captures-exemples.mjs.
export const sites = [
  {
    id: 'racing-inside',
    ...vide,
    titre: 'Racing Inside',
    metier: 'Fauteuils cabriolets sur mesure',
    ville: 'Vesoul',
    annee: '2026',
    prestations: ['Création 3D sur mesure', 'Vitrine', 'Configurateur 3D en direct', 'Page de paiement', 'Page de suivi', 'Devis automatique par mail'],
    url: 'https://racinginside.fr',
    pagePleine: '/sites/realisations/racinginside.webp',
    pageMobile: '/sites/realisations/racinginside-mobile.webp',
    couleurs: ['#F4F4F5', '#111111'],
  },
  {
    id: 'excellence-model-cars',
    ...vide,
    titre: 'Excellence Model Cars',
    metier: 'Miniatures automobiles haut de gamme',
    prestations: ['Création vitrine collection', 'Redirection automatique (demande client)', 'Expérience utilisateur sur mesure'],
    url: 'https://www.excellencemodelcars.com',
    pagePleine: '/sites/realisations/excellencemodelcars.webp',
    pageMobile: '/sites/realisations/excellencemodelcars-mobile.webp',
    couleurs: ['#141210', '#C8B68A'],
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
