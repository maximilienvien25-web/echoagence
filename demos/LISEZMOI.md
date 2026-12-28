# Sites de démonstration

Dix sites de commerces de bouche **qui n'existent pas**, imaginés par echo pour montrer ce que l'agence sait faire.
Chacun est une page autonome : `demos/<site>/index.html`, servie à l'adresse `/demos/<site>/`.

## Règles communes

- **Tout est inventé et c'est dit.** Nom, adresse, téléphone, plats, prix, avis : rien n'est réel. Chaque page porte
  dans son pied la mention « Site de démonstration imaginé par echo. Ce lieu n'existe pas. » avec un lien vers
  `/` (echo), et dans son `<head>` : `<meta name="robots" content="noindex, nofollow">`.
  Pas de vraie adresse postale : un quartier et une ville, sans rue ni numéro. Téléphone : seulement un numéro des
  tranches réservées à la fiction par l'Arcep (`01 99 00 xx xx`, `02 61 91 xx xx`, `03 53 01 xx xx`, `04 65 71 xx xx`,
  `05 36 49 xx xx`, `06 39 98 xx xx`). Courriel : une adresse en `.example`.
  Aucun avis attribué à une personne (pas de faux témoignages nommés), aucun label, prix ou récompense inventé.
- **Autonome.** Le code du site vit dans `demos/<site>/` (`index.html`, `style.css`, `main.js`, modules à côté), ses
  images, polices et objets dans `public/demos/<site>/`. Un site n'importe rien d'un autre site ni de `src/`.
  Bibliothèques permises : celles du dépôt (`three`, `gsap` et ses modules, `lenis`). Aucune dépendance ajoutée,
  aucun appel à un serveur tiers (polices hébergées sur place, en `woff2`, licence libre OFL).
- **Lisible sans JavaScript.** Tout le texte est dans le HTML ; le JavaScript anime et enrichit.
- **Accessibilité.** Navigation au clavier, focus visible, contrastes suffisants, `prefers-reduced-motion` respecté
  (pas de film ni de mouvement imposé), images avec un texte de remplacement, formulaires étiquetés.
- **Poids.** Moins de 4 Mo par site, sans compter ses objets 3D et ses films, qui se chargent après le premier
  affichage. Images en `webp` (une version 900 px pour les écrans étroits), objets 3D compressés (meshopt), films
  courts en boucle avec image fixe de secours. Le plus lourd, Forno Nero, pèse 4,1 Mo en tout.
- **Provenance.** Chaque image, objet ou police venu d'ailleurs est noté dans `demos/<site>/SOURCES.md`.
- **Les formulaires n'envoient rien.** Une réservation ou une commande se termine par un message qui le dit
  (« Démonstration : rien n'a été envoyé. »).

## Les onze sites

| Dossier | Lieu inventé | Idée de la page |
| --- | --- | --- |
| `maison-braise` | Maison Braise, bœuf maturé à Lyon | un film de braise en ouverture, la découpe du bœuf dessinée |
| `osteria-lucia` | Osteria Lucia, pâtes à Marseille | un spaghetto traverse toute la page jusqu'à la fourchette |
| `shiosai` | Shiosai, comptoir de sushis à Paris | l'omakase défile pièce par pièce, on choisit son tabouret |
| `la-table-d-anselme` | La Table d'Anselme, cuisine de saison à Tours | un cadran des saisons change tout le site |
| `forno-nero` | Forno Nero, pizza napolitaine à Nice | le four en film, une margherita en 3D à faire tourner |
| `pulpe` | Pulpe, smoothies à Montpellier | la page prend la couleur du parfum, on compose son verre |
| `gros-bun` | Gros Bun, smash burgers à Lille | un fanzine, un burger en 3D, « Monte ton bun » |
| `la-mie-du-lavoir` | La Mie du Lavoir, boulangerie à Annecy | les fournées suivent l'heure qu'il est |
| `grain-noir` | Grain Noir, torréfacteur à Nantes | la courbe de torréfaction teinte un grain en 3D |
| `givre` | Givre, glacier à Biarritz | un titre qui fond, un cornet en 3D à composer |
| `patatras` | Pâtatras !, pizzeria à Toulouse | six pizzas en défilé de couleurs, des parts à tirer dont le fromage file |

Les noms ont été cherchés sur le web le 27 décembre 2026 : aucun commerce du même nom trouvé dans la même ville.
Ce n'est pas une recherche de marque : à refaire sérieusement avant de montrer un de ces sites à un client.
« Shiosai » s'appelait d'abord autrement ; le premier nom était celui d'un vrai restaurant de sushis à Paris.
Une pizzeria « Forno Nero » existe en Pologne.

« Pâtatras ! » a été ajouté le 28 décembre 2026, à la demande de Maximilien, d'après une vidéo d'un site de pizzeria
vu sur TikTok : les mécaniques sont reprises (défilé de pizzas en aplats de couleur, pizza qui se coupe, boîte qui se
referme, compteurs, moitié-moitié), pas le nom, les textes ni le dessin. Nom cherché sur le web le même jour : aucune
pizzeria de ce nom trouvée. Ses pizzas sont des photos détourées, pas des objets 3D.

Chaque site a sa carte sur l'accueil d'echo (`src/projets.js`, images dans `public/sites/demos/`) : « Voir le site »
y mène, dans le même onglet. Pas d'adresse à part : les démonstrations vivent dans le site d'echo.
