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

export const sites = [
  { id: 'site-1', ...vide, couleurs: ['#2F4BFF', '#8B5CF6'] },
  { id: 'site-2', ...vide, couleurs: ['#6A5CFF', '#C4B5FD'] },
  { id: 'site-3', ...vide, couleurs: ['#3B82F6', '#A78BFA'] },
  { id: 'site-4', ...vide, couleurs: ['#4C6FFF', '#2F4BFF'] },
  { id: 'site-5', ...vide, couleurs: ['#8B5CF6', '#3B82F6'] },
  { id: 'site-6', ...vide, couleurs: ['#A78BFA', '#4C6FFF'] },
];

// 7e écran : vide et éclairé, « Votre site ici » ; en se désagrégeant, ses carrés forment le bouton Réserver.
export const ecranFinal = { id: 'votre-site', final: true, titre: 'Votre site ici', couleurs: ['#6A5CFF', '#8B5CF6'] };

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
    prestations: site.prestations.length ? site.prestations : ['[À COMPLÉTER : prestations]'],
    url: site.url,
  };
}
