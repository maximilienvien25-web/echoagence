// Les cartes de l'accueil : les réalisations, et les dix sites de démonstration (des commerces qui n'existent pas,
// imaginés par echo, hébergés dans ce site sous /demos/<site>/ ; voir demos/LISEZMOI.md).
//   couleur   la couleur forte du site : lueur de sa carte et dégradés du fond quand il est ouvert
//   capture   image du site : son haut (format 16:10) sert de face à la carte. Pour une capture pleine page
//             (1440 × 2880), trois extraits servent de « photos » dans la fiche
//   photos    à la place des extraits : trois images (16:10) à montrer dans la fiche
//   url       commence par « / » pour une page de ce site (ouverte dans le même onglet), sinon s'ouvre à part
// Une carte sans capture reste possible (exemple: true) : un aplat de sa couleur, pour tenir une place.
const realisations = [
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

// Tout y est inventé (nom, adresse, plats, prix) et chaque page le dit dans son pied.
const demonstrations = [
  {
    id: 'patatras',
    titre: 'Pâtatras !',
    ligne: 'Site de démonstration : pizzeria fictive, Toulouse',
    prestations: ['Six pizzas en défilé, une couleur chacune', 'Parts à tirer, le fromage file', 'Moitié-moitié à composer', 'Panier à emporter'],
    url: '/demos/patatras/',
    capture: '/sites/demos/patatras.webp',
    photos: [1, 2, 3].map((k) => `/sites/demos/patatras-${k}.webp`),
    couleur: '#FFD23F',
  },
  {
    id: 'maison-braise',
    titre: 'Maison Braise',
    ligne: 'Site de démonstration : restaurant de viande fictif, Lyon',
    prestations: ['Film en boucle en ouverture', 'Schéma de découpe à explorer', 'Carte au poids, cave de maturation', 'Réservation en ligne'],
    url: '/demos/maison-braise/',
    capture: '/sites/demos/maison-braise.webp',
    photos: [1, 2, 3].map((k) => `/sites/demos/maison-braise-${k}.webp`),
    couleur: '#E8622C',
  },
  {
    id: 'pulpe',
    titre: 'Pulpe',
    ligne: 'Site de démonstration : bar à smoothies fictif, Montpellier',
    prestations: ['Verre en 3D', 'La page prend la couleur du parfum', 'Composer son verre', 'Commande à emporter, carte de fidélité'],
    url: '/demos/pulpe/',
    capture: '/sites/demos/pulpe.webp',
    photos: [1, 2, 3].map((k) => `/sites/demos/pulpe-${k}.webp`),
    couleur: '#F2566E',
  },
  {
    id: 'shiosai',
    titre: 'Shiosai',
    ligne: 'Site de démonstration : comptoir de sushis fictif, Paris',
    prestations: ['Omakase qui défile pièce par pièce', 'Nigiri en 3D', 'Choix du tabouret au comptoir', 'Réservation en ligne'],
    url: '/demos/shiosai/',
    capture: '/sites/demos/shiosai.webp',
    photos: [1, 2, 3].map((k) => `/sites/demos/shiosai-${k}.webp`),
    couleur: '#F0734F',
  },
  {
    id: 'gros-bun',
    titre: 'Gros Bun',
    ligne: 'Site de démonstration : smash burgers fictifs, Lille',
    prestations: ['Burger en 3D', '« Monte ton bun » : composer son burger', 'Carte illustrée', 'Horaires en direct'],
    url: '/demos/gros-bun/',
    capture: '/sites/demos/gros-bun.webp',
    photos: [1, 2, 3].map((k) => `/sites/demos/gros-bun-${k}.webp`),
    couleur: '#F5B800',
  },
  {
    id: 'la-table-d-anselme',
    titre: 'La Table d’Anselme',
    ligne: 'Site de démonstration : restaurant de saison fictif, Tours',
    prestations: ['Cadran des saisons qui change tout le site', 'Légumes en 3D', 'Menu et formules', 'Réservation en ligne'],
    url: '/demos/la-table-d-anselme/',
    capture: '/sites/demos/la-table-d-anselme.webp',
    photos: [1, 2, 3].map((k) => `/sites/demos/la-table-d-anselme-${k}.webp`),
    couleur: '#3E8262',
  },
  {
    id: 'givre',
    titre: 'Givre',
    ligne: 'Site de démonstration : glacier fictif, Biarritz',
    prestations: ['Cornet en 3D à composer', 'Titre qui fond', 'Douze parfums', 'Horaires selon la saison'],
    url: '/demos/givre/',
    capture: '/sites/demos/givre.webp',
    photos: [1, 2, 3].map((k) => `/sites/demos/givre-${k}.webp`),
    couleur: '#FF8FB1',
  },
  {
    id: 'forno-nero',
    titre: 'Forno Nero',
    ligne: 'Site de démonstration : pizzeria napolitaine fictive, Nice',
    prestations: ['Film du four en ouverture', 'Margherita en 3D à faire tourner', 'Carte', 'Commande à emporter'],
    url: '/demos/forno-nero/',
    capture: '/sites/demos/forno-nero.webp',
    photos: [1, 2, 3].map((k) => `/sites/demos/forno-nero-${k}.webp`),
    couleur: '#FF6A1A',
  },
  {
    id: 'la-mie-du-lavoir',
    titre: 'La Mie du Lavoir',
    ligne: 'Site de démonstration : boulangerie fictive, Annecy',
    prestations: ['Les fournées suivent l’heure qu’il est', 'Miche et croissant en 3D', 'Film du pétrin', 'Commander pour le lendemain'],
    url: '/demos/la-mie-du-lavoir/',
    capture: '/sites/demos/la-mie-du-lavoir.webp',
    photos: [1, 2, 3].map((k) => `/sites/demos/la-mie-du-lavoir-${k}.webp`),
    couleur: '#4A76A8',
  },
  {
    id: 'grain-noir',
    titre: 'Grain Noir',
    ligne: 'Site de démonstration : torréfacteur fictif, Nantes',
    prestations: ['Courbe de torréfaction à parcourir', 'Grain en 3D qui change de couleur', 'Carte du comptoir', 'Abonnement au café'],
    url: '/demos/grain-noir/',
    capture: '/sites/demos/grain-noir.webp',
    photos: [1, 2, 3].map((k) => `/sites/demos/grain-noir-${k}.webp`),
    couleur: '#8FA35A',
  },
  {
    id: 'osteria-lucia',
    titre: 'Osteria Lucia',
    ligne: 'Site de démonstration : restaurant de pâtes fictif, Marseille',
    prestations: ['Un spaghetto dessiné traverse toute la page', 'Carte des pâtes', 'Horaires de la vitrine', 'Garder une assiette en ligne'],
    url: '/demos/osteria-lucia/',
    capture: '/sites/demos/osteria-lucia.webp',
    photos: [1, 2, 3].map((k) => `/sites/demos/osteria-lucia-${k}.webp`),
    couleur: '#D8371F',
  },
];

// Les réalisations sont réparties dans la rangée, pas rangées côte à côte.
export const projets = [...demonstrations];
projets.splice(3, 0, realisations[0]);
projets.splice(8, 0, realisations[1]);
projets.splice(12, 0, realisations[2]);
