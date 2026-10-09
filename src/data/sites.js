// Réalisations montrées dans le parcours (rue → livre → atelier → télé).
//
// ⚠ EXEMPLES TEMPORAIRES : les 3 sites ci-dessous ne sont PAS des réalisations d'echo. Ce sont de beaux
// sites existants, pris pour montrer le rendu en attendant les vraies réalisations (captures faites avec
// scripts/captures-exemples.mjs). À remplacer avant toute mise en ligne (voir TODO.md) ; tant que
// `exemple` vaut true, la page affiche l'étiquette « Exemple » à côté du nom.
//
//   scene    où le site est montré : 'rue' (vitrine), 'livre' (double page), 'atelier' (bureau)
//   titre    nom du commerce        metier, ville : la ligne sous le nom
//   image    capture pleine page, ordinateur (1440 px de large) : elle défile dans l'écran
//   mobile   capture pleine page, téléphone (390 px × 2)
export const sites = [
  {
    id: 'poilane',
    exemple: true,
    scene: 'rue',
    titre: 'Poilâne',
    metier: 'Boulangerie',
    ville: 'Paris',
    image: '/sites/exemples/poilane.webp',
    mobile: '/sites/exemples/poilane-mobile.webp',
  },
  {
    id: 'floret',
    exemple: true,
    scene: 'livre',
    titre: 'Floret',
    metier: 'Ferme florale',
    ville: 'États-Unis',
    image: '/sites/exemples/floret.webp',
    mobile: '/sites/exemples/floret-mobile.webp',
  },
  {
    id: 'pierre-herme',
    exemple: true,
    scene: 'atelier',
    titre: 'Pierre Hermé',
    metier: 'Pâtisserie',
    ville: 'Paris',
    image: '/sites/exemples/pierreherme.webp',
    mobile: '/sites/exemples/pierreherme-mobile.webp',
  },
];

// Dernier écran, sur la télé : « Votre site ici » ; en se désagrégeant, ses carrés forment le bouton Réserver.
export const ecranFinal = { id: 'votre-site', final: true, titre: 'Votre site ici' };

/** Tous les écrans du parcours, dans l'ordre. */
export const ecransGalerie = [...sites, ecranFinal];

export const siteDe = (scene) => sites.find((s) => s.scene === scene);

export const ligneDe = (site) => [site.metier, site.ville].filter(Boolean).join(', ');

export const nomAccessible = (site, i) =>
  site.final ? site.titre : site.titre ? [site.titre, ligneDe(site)].filter(Boolean).join(' — ') : `Réalisation ${i + 1}`;
