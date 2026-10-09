// État partagé, lu à chaque image par le rendu (pas d'évènement par image).
export const etat = {
  palier: 'desktop', // desktop | tablette | mobile
  reduit: false, // prefers-reduced-motion
  immobile: false, // pile sans flottement ni attraction (captures)
  fond: {
    progression: 0, // assombrissement, 0 → 1
    rgb: [245 / 255, 245 / 255, 247 / 255], // couleur courante, 0 → 1
    lumieres: 0, // intensité des 4 lumières, 0 → 1
  },
  chute: { tombe: false },
  galerie: { S: 0, sortie: 0 }, // S : progression dans la section épinglée ; sortie : la fin de page arrive (0 → 1)
};
