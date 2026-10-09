// État partagé, lu à chaque image par le rendu (pas d'évènement par image).
export const etat = {
  palier: 'desktop', // desktop | tablette | mobile
  reduit: false, // prefers-reduced-motion
  immobile: false, // pile sans flottement ni attraction (captures)
  chute: { tombe: false },
  parcours: {
    progression: 0, // timeline du parcours, 0 → 1
    F: 0, // « Votre site ici » forme le bouton « Réserver » (0 → 1)
  },
};
