// Voir un site de la vitrine sans quitter la page : il s'ouvre en plein écran, sous une barre avec « Revenir en
// arrière ». Le bouton « retour » du navigateur ou du téléphone le ferme aussi, et on retrouve la page où on l'a laissée.
// Sans JavaScript, les liens ouvrent simplement le site.
export function preparerVisionneuse(boite, liens) {
  const place = boite.querySelector('.visionneuse__cadre');
  const nom = boite.querySelector('.visionneuse__nom b');
  let etapes = 0; // longueur de l'historique à l'ouverture

  function afficher(lien) {
    nom.textContent = lien.dataset.site;
    const cadre = document.createElement('iframe');
    cadre.title = `Site de démonstration : ${lien.dataset.site}`;
    cadre.addEventListener('load', () => {
      cadre.classList.add('pret');
      sortirDuCadre(cadre, lien);
    });
    cadre.src = lien.href;
    place.replaceChildren(cadre);
    if (!boite.open) boite.showModal();
    etapes = history.length;
  }

  // les démonstrations ont un lien vers l'accueil d'echo : il doit quitter la page, pas s'ouvrir dans le cadre
  function sortirDuCadre(cadre, lien) {
    if (lien.origin !== location.origin) return; // Beit Mezzé est sur une autre adresse : rien à y lire
    cadre.contentDocument.addEventListener(
      'click',
      (e) => {
        const a = e.target.closest?.('a[href]');
        if (!a || a.origin !== location.origin || a.pathname.startsWith(lien.pathname)) return;
        e.preventDefault();
        location.assign(a.href);
      },
      true,
    );
  }

  function fermer() {
    if (boite.open) boite.close();
    place.replaceChildren(); // le site fermé ne garde ni mémoire ni film en route
  }

  function revenir() {
    fermer();
    if (!history.state?.site) return;
    // le site affiché a pu ajouter ses propres étapes à l'historique : on ne recule que si on est sûr d'où l'on va
    if (history.length === etapes) history.back();
    else history.replaceState(null, '');
  }

  for (const lien of liens) {
    lien.addEventListener('click', (e) => {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; // nouvel onglet demandé
      e.preventDefault();
      history.pushState({ site: lien.dataset.site }, '');
      afficher(lien);
    });
  }
  boite.querySelector('.visionneuse__retour').addEventListener('click', revenir);
  boite.addEventListener('cancel', (e) => {
    e.preventDefault(); // touche Échap
    revenir();
  });

  // « retour » et « avancer » du navigateur, ou page rechargée pendant qu'un site est ouvert
  function suivreHistorique() {
    const lien = liens.find((l) => l.dataset.site === history.state?.site);
    if (lien) afficher(lien);
    else fermer();
  }
  window.addEventListener('popstate', suivreHistorique);
  if (history.state?.site) suivreHistorique();
}
