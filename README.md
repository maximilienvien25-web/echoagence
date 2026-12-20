# echo — site de l'agence

Le site d'[echo](https://echoagence.com), agence de création de sites web : au premier écran un film en boucle (une mer de nuages) et le mot « echo », puis une rangée de cartes 3D en lévitation,
une par réalisation. Vite, JavaScript natif, three.js.

```bash
npm install
npm run dev      # serveur local
npm run build    # dist/
```

- `src/projets.js` : les cartes (réalisations et cartes d'exemple).
- `src/scene.js`, `src/ressort.js` : la scène 3D et la physique des cartes.
- `src/main.js`, `src/style.css`, `index.html` : la page, l'en-tête, la fiche projet.
- `experience/index.html`, `src/experience/` : la page « expérience », une démonstration en onze écrans à faire
  défiler (3D, particules, images, curseur liquide). Sources des images et objets : [experience/SOURCES.md](experience/SOURCES.md).

Chaque envoi sur `main` est mis en ligne par Vercel. Règles de travail et de mise en ligne : [CLAUDE.md](CLAUDE.md).
Points en attente : [TODO.md](TODO.md).
