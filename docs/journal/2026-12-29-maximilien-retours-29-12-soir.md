---
date: 2026-12-29
auteur: maximilien
branche: maximilien/retours-29-12-soir
---
# L'accueil est resserré, l'expérience ne se parcourt plus qu'aux boutons, et la page contact envoie le message

## Fait
- Accueil, premier écran : l'image ne recule plus à l'arrivée (le « zoom » saccadé quand on défilait tout de
  suite). Sur téléphone, une photo en haute définition cadrée en hauteur (`public/heros/montagne-portrait.webp`,
  et une version large pour un téléphone couché) ; le film ne se charge plus que sur grand écran, par
  `src/main.js`, et paraît par-dessus son image de départ.
- Accueil, mise en page : la page ne compte plus des écrans de hauteur fixe. La toile des cartes commence avant
  la fin du premier écran (`--y-cartes` dans `src/style.css`), le reste se range à la suite : plus de vide noir
  entre le film et les cartes, moins d'espace autour de « Êtes-vous prêt ? » et avant le pied de page.
  `src/scene.js` lit dans la page où est sa toile (plus de `ECRANS`), le menu et le pied de page mènent aux
  parties par `data-vers`.
- Accueil, cartes : elles défilent un peu plus vite (`VITESSE` 0,14). Dessous, une ligne avec un cran par site,
  un curseur qui avance avec la rangée, le nom du site au milieu et son rang ; tirer le curseur, cliquer la
  ligne ou les flèches du clavier font défiler la rangée.
- « Voir tous les sites » mène à une nouvelle page, `/tous-les-sites/` : la planche de toutes les cartes côte à
  côte, en vignettes (`public/sites/vignettes/`), qui paraissent doucement l'une après l'autre.
- Accueil, en-tête : un fondu noir derrière le logo et Contact une fois qu'on a défilé, pour que les cartes et
  les textes qui passent dessous ne s'y mêlent plus.
- Expérience : on passe d'un écran à l'autre avec les boutons (ou les flèches du clavier) seulement, la molette
  et le doigt ne font plus défiler. Tant que le visiteur ne s'est pas servi du bouton du bas, il est bien plus
  visible (pastille blanche, mot « Suivant ») ; les arcs sont gardés, les cinq autres dessins de boutons et
  leur barre d'essai sont retirés.
- Expérience, écrans : celui du texte à lire et « Parfois, il suffit d'un trait » sont retirés (on passe du
  tunnel d'images au restaurant, qui sort du noir) ; plus de carré blanc au fond du tunnel ; sous la maison, la
  goutte découvre un plan d'architecte bleu avec ses fondations ; le robot finit plus lentement, sa pince se
  referme et la page se déchire au bout de ses doigts ; le lien « Crédits » quitte le dernier écran et va dans
  le pied de page de l'accueil.
- Téléphone : après « Commencer l'expérience », la page chargeait tout d'un coup. Elle charge maintenant l'écran
  où l'on est et les deux suivants, avec des images réduites pour les objets 3D ; les captures des cartes de
  l'accueil sont réduites aussi.
- Page contact : un motif d'ondes animé qui part du point final du titre, et un formulaire qui envoie le
  message (`POST /api/contact`, fonction Vercel `api/contact.js`, par Resend). Tant que la fonction n'est pas
  configurée, ou si l'envoi échoue, la page propose comme avant d'ouvrir le message dans Gmail, Outlook ou
  l'application mail, ou de le copier.

## Difficultés rencontrées
- L'écran noir suivi d'un rechargement en boucle sur téléphone ne se reproduisait pas sur ordinateur.
- Le fondu noir de l'en-tête, d'abord trop léger, laissait encore lire le grand « echo » du film sous le logo.
- La page blanche des images passait devant la toile 3D : le point noir d'où naît la maison ne se voyait pas.
- Le mot « Suivant » du premier bouton tombait sur l'invite au geste (« Passez sur la statue »).
- Le lien « Crédits » ne pouvait pas simplement disparaître : des objets de l'expérience sont sous licence
  CC BY, leurs auteurs doivent rester cités à un endroit qu'on peut atteindre.
- La fonction d'envoi ne peut pas être essayée en entier sans compte Resend ni variables d'environnement.

## Comment elles ont été résolues
- La mémoire demandée à la carte graphique a été comptée sur un téléphone simulé : 427 Mo d'images au clic
  (quatre verres avec chacun trois images de 2048 points, tous les écrans chargés d'avance), jusqu'à 507 Mo au
  bout. Avec le chargement au fur et à mesure et les images réduites (`LEGER` dans
  `src/experience/outils3d.js`, `max` dans `src/images.js`) : 44 Mo au départ, 208 Mo au bout ; l'accueil passe
  de 130 à 57 Mo. Pas vérifié sur un vrai iPhone.
- Le fondu est noir plein sur toute la hauteur du logo et du bouton, puis se dégrade.
- Une seconde page blanche, derrière la toile 3D, prend le relais de la première une fois la phrase effacée.
- Le mot « Suivant » est à côté de la pastille, et l'invite au geste se tient un peu plus haut tant qu'elle
  est là.
- Le lien « Crédits » est dans le pied de page de l'accueil ; un test le vérifie.
- La fonction répond « non configurée » (503) tant qu'une variable manque, et la page retombe alors sur
  l'ouverture dans la messagerie ; ses règles sont testées avec un faux Resend (`scripts/contact.test.mjs`).
  Le vrai envoi reste à activer : compte Resend, domaine d'envoi vérifié, puis `RESEND_API_KEY`, `CONTACT_VERS`
  et `CONTACT_DE` dans Vercel.
