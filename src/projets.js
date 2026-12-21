// Les cartes de l'accueil. Les vraies réalisations ont leur capture ; les autres sont des cartes de couleur
// qui tiennent la place des prochains sites (textes d'exemple, à remplacer projet par projet).
//   couleur   la couleur forte du site : lueur de sa carte et dégradés du fond quand il est ouvert
//   capture   capture pleine page (1440 × 2880) : le haut sert de face à la carte, des extraits de « photos »
const reels = [
  {
    id: 'racing-inside',
    titre: 'Racing Inside',
    ligne: 'Fauteuils cabriolets sur mesure, Vesoul, 2026',
    prestations: ['Création 3D sur mesure', 'Vitrine', 'Configurateur 3D en direct', 'Page de paiement', 'Page de suivi', 'Devis automatique par mail'],
    url: 'https://racinginside.fr',
    capture: '/sites/realisations/racinginside.webp',
    couleur: '#2F6BFF',
  },
  {
    id: 'excellence-model-cars',
    titre: 'Excellence Model Cars',
    ligne: 'Miniatures automobiles haut de gamme',
    prestations: ['Création vitrine collection', 'Redirection automatique (demande client)', 'Expérience utilisateur sur mesure'],
    url: 'https://www.excellencemodelcars.com',
    capture: '/sites/realisations/excellencemodelcars.webp',
    couleur: '#C9A35C',
  },
  {
    // Maquette : le restaurant n'existe pas (le site l'annonce lui-même en haut de page)
    id: 'beit-mezze',
    titre: 'Beit Mezzé',
    ligne: 'Maquette de démonstration : restaurant libanais fictif',
    prestations: ['Web design', 'Carte en ligne avec photos des plats', 'Bouton de réservation'],
    url: 'https://beit-mezze-maquette.netlify.app',
    capture: '/sites/realisations/beit-mezze.webp',
    couleur: '#D9A05B',
  },
];

const COULEURS = [
  '#FF4FA0', '#FFC531', '#22C58B', '#FF6B2C', '#8B5CF6', '#00B8D9', '#FF5A5A', '#B6F03C', '#F2EDE4',
  '#3B5BFF', '#12B886', '#FF8FB1', '#7A5CFF', '#FF9F1C', '#E84393', '#00D1A0', '#F6E05E', '#5AC8FA',
];

const exemples = COULEURS.map((couleur, i) => ({
  id: `exemple-${i + 1}`,
  exemple: true,
  titre: 'Projet à venir',
  ligne: 'Carte d’exemple',
  texte:
    'Texte d’exemple. Ici viendra la présentation du projet : le client, son activité, et ce que nous avons créé pour lui.',
  prestations: ['Exemple de prestation', 'Exemple de prestation', 'Exemple de prestation'],
  couleur,
}));

// Les vraies réalisations sont réparties dans la rangée, pas rangées côte à côte.
export const projets = [...exemples];
projets.splice(4, 0, reels[0]);
projets.splice(12, 0, reels[1]);
projets.splice(19, 0, reels[2]);
