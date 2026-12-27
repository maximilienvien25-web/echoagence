---
date: 2026-12-27
auteur: Maximilien
branche: maximilien/sites-demo
---
# Dix sites de démonstration pour des commerces de bouche inventés

## Fait
Maximilien demande dix sites « pro », les plus modernes possible, pour montrer ce qu'echo sait faire à des
restaurants, en s'inspirant des sites déjà faits ensemble. Chacun est une page autonome sous `/demos/<site>/`.

- Dix lieux inventés, une idée forte par page : Maison Braise (film de braise, découpe dessinée), Osteria Lucia
  (un spaghetto qui traverse la page), Shiosai (omakase pièce par pièce, choix du tabouret), La Table d'Anselme
  (cadran des saisons), Forno Nero (four en film, margherita en 3D), Pulpe (la page prend la couleur du parfum),
  Gros Bun (fanzine, burger en 3D), La Mie du Lavoir (les fournées à l'heure qu'il est), Grain Noir (courbe de
  torréfaction), Givre (titre qui fond, cornet à composer).
- Treize objets 3D générés avec Meshy puis allégés, quatre films courts en boucle faits avec Kling à partir de
  photos, photos Unsplash, polices libres hébergées sur place. Provenance dans chaque `SOURCES.md`.
- Règles communes dans `demos/LISEZMOI.md` : tout est inventé et c'est dit, pas d'indexation, téléphones des
  tranches réservées à la fiction, formulaires qui n'envoient rien.
- `vite.config.js` trouve seul les dossiers de `demos/`.
- Après avoir vu les dix sites, Maximilien demande de les mettre dans les cartes de l'accueil : les dix-huit cartes
  de couleur laissent la place à une carte par démonstration (treize cartes avec les trois réalisations).
  « Voir le site » mène à la page du site, dans echo, dans le même onglet (`src/projets.js`, `src/main.js`).
- Le fil gris sous les cartes est retiré (`src/scene.js`) : le rail reste, il ne se voit plus.
- La lueur de « Retour » et de « Voir le site » n'est plus coupée à gauche dans la fiche d'un site.

## Difficultés rencontrées
- La limite d'usage a arrêté les dix agents de construction avant la fin : plusieurs sites sont restés à moitié
  finis (titre d'une section tombé en bas de page, images fixes des objets 3D jamais produites).
- Sur téléphone, cinq sites dépassaient en largeur : le navigateur dézoomait toute la page et les barres du bas
  sortaient de l'écran.
- Des liens censés disparaître sur téléphone restaient affichés sur trois sites.
- Le premier nom du comptoir de sushis était celui d'un vrai restaurant parisien.
- Dans la fiche, la lueur des boutons s'arrêtait net à gauche : le panneau défile (`overflow-y: auto`), donc il
  rogne tout ce qui dépasse de son bord, et les boutons étaient collés à ce bord.

## Comment elles ont été résolues
- Reprise à la main, site par site, sur captures d'ordinateur et de téléphone ; les images fixes manquantes ont
  été rendues depuis les scènes 3D elles-mêmes.
- `overflow-x: clip` sur le contenu principal des sites concernés, et les éléments trop larges ramenés à l'écran
  (grilles en `minmax(0, 1fr)`, grandes heures réduites).
- La règle qui cachait ces liens était moins précise que celle qui les affichait : sélecteur renforcé.
- Le comptoir s'appelle Shiosai, « le bruit des vagues » ; les noms sont listés comme « à vérifier » dans `TODO.md`.
- Le panneau de la fiche commence 96 px plus à gauche que son contenu (`--halo`) : la lueur a la place de s'éteindre.
