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
  galerie: {
    S: 0, // progression dans la section épinglée
    sortie: 0, // la fin de page arrive (0 → 1) : les lumières s'éteignent
    F: 0, // l'écran final forme le bouton « Réserver » (0 → 1)
    actuel: 0, // site actuel (celui du milieu)
    intensite: 0, // sa lumière
    survol: -1, // écran sous le curseur (−1 : aucun)
    ancre: { visible: false }, // repère du cartel, en px
    zoom: { index: -1, t: 0 }, // écran ouvert en grand (#19)
  },
};
