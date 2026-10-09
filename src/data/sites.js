// Réalisations montrées dans la galerie (§7.7).
// image: null → écran provisoire en dégradé de couleurs[0] → couleurs[1].
// titre / metier : rien n'est affiché sur les écrans pour l'instant ; ils servent
// à la liste accessible (« Réalisation 1 »… tant que le titre réel manque).
export const sites = [
  { id: 'site-1', titre: null, metier: null, image: null, couleurs: ['#2F4BFF', '#8B5CF6'] },
  { id: 'site-2', titre: null, metier: null, image: null, couleurs: ['#6A5CFF', '#C4B5FD'] },
  { id: 'site-3', titre: null, metier: null, image: null, couleurs: ['#3B82F6', '#A78BFA'] },
  { id: 'site-4', titre: null, metier: null, image: null, couleurs: ['#4C6FFF', '#2F4BFF'] },
  { id: 'site-5', titre: null, metier: null, image: null, couleurs: ['#8B5CF6', '#3B82F6'] },
  { id: 'site-6', titre: null, metier: null, image: null, couleurs: ['#A78BFA', '#4C6FFF'] },
];

export const nomAccessible = (site, i) =>
  site.titre ? [site.titre, site.metier].filter(Boolean).join(' — ') : `Réalisation ${i + 1}`;
