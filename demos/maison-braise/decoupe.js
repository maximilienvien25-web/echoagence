// La découpe : un morceau s’allume (survol, toucher ou clavier) et sa fiche se pèse.
// Les sept boutons de la liste sont la commande ; le dessin répond au pointeur et suit le même état.
const DEPART = 'cote';
const TOUR = ['paleron', 'cote', 'entrecote', 'faux-filet', 'filet', 'bavette', 'onglet'];

export function lancerDecoupe(racine, calme) {
  if (!racine) return;
  const dessin = racine.querySelector('[data-planche]');
  const boutons = [...racine.querySelectorAll('.morceaux__bouton')];
  const fiches = new Map([...racine.querySelectorAll('.fiche')].map((f) => [f.dataset.morceau, f]));
  const pieces = [...dessin.querySelectorAll('.morceau, .halo, .etiquette')];
  let courant = null;
  let pesee = 0;
  let tour = 0;

  const allumer = (nom) => pieces.forEach((p) => p.classList.toggle('est-allume', p.dataset.morceau === nom));
  const ecrire = (n, decimales) => n.toFixed(decimales).replace('.', ',');

  // Les chiffres de la fiche partent de ceux de la précédente et se posent, comme l’aiguille d’une balance.
  function peser(ancienne, nouvelle) {
    const jeton = ++pesee;
    const avant = ancienne ? [...ancienne.querySelectorAll('b[data-n]')].map((b) => Number(b.dataset.n)) : [];
    const cibles = [...nouvelle.querySelectorAll('b[data-n]')].map((b, k) => ({ b, de: avant[k] ?? 0, a: Number(b.dataset.n), d: Number(b.dataset.d || 0) }));
    const debut = performance.now();
    const pas = (t) => {
      const k = jeton === pesee ? Math.min(1, (t - debut) / 460) : 1;
      const e = 1 - (1 - k) ** 3;
      for (const c of cibles) c.b.textContent = ecrire(c.de + (c.a - c.de) * e, c.d);
      if (k < 1) requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  }

  function choisir(nom, { anime = true } = {}) {
    clearTimeout(tour);
    dessin.classList.remove('fait-le-tour');
    if (!fiches.has(nom)) return;
    allumer(nom);
    if (nom === courant) return;
    const ancienne = fiches.get(courant);
    courant = nom;
    boutons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.morceau === nom)));
    fiches.forEach((f, cle) => f.classList.toggle('est-ouverte', cle === nom));
    if (anime && !calme.matches) peser(ancienne, fiches.get(nom));
  }

  // Le dessin : survol à la souris, toucher au doigt.
  dessin.querySelectorAll('.morceau, .etiquette text').forEach((el) => {
    const nom = el.closest('[data-morceau]').dataset.morceau;
    el.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && choisir(nom));
    el.addEventListener('click', () => choisir(nom));
  });

  // Les boutons : clic, focus au clavier, flèches pour passer de l’un à l’autre.
  boutons.forEach((bouton, k) => {
    const nom = bouton.dataset.morceau;
    const piece = dessin.querySelector(`.morceau[data-morceau="${nom}"]`);
    bouton.addEventListener('click', () => choisir(nom));
    bouton.addEventListener('focus', () => {
      if (!bouton.matches(':focus-visible')) return;
      choisir(nom);
      piece.classList.add('a-le-focus');
    });
    bouton.addEventListener('blur', () => piece.classList.remove('a-le-focus'));
    bouton.addEventListener('keydown', (e) => {
      const sens = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!sens) return;
      e.preventDefault();
      boutons[(k + sens + boutons.length) % boutons.length].focus();
    });
  });

  // « La faire mettre de côté » : le lien de la fiche choisit la pièce dans le formulaire.
  racine.querySelectorAll('[data-piece]').forEach((lien) => {
    lien.addEventListener('click', () => {
      const liste = document.querySelector('#r-piece');
      if (liste) liste.value = lien.dataset.piece;
    });
  });

  // Téléphone : sans étiquettes, le dessin se recadre sur la bête pour gagner en taille.
  const etroit = matchMedia('(max-width: 760px)');
  const cadrer = () => dessin.setAttribute('viewBox', etroit.matches ? '70 112 1040 572' : '40 14 1080 668');
  etroit.addEventListener('change', cadrer);
  cadrer();

  choisir(DEPART, { anime: false });

  // À la première vue, le feu fait le tour des sept morceaux, puis revient sur la côte : on comprend qu’ils répondent.
  if (!calme.matches && 'IntersectionObserver' in window) {
    const vue = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        vue.disconnect();
        let k = 0;
        dessin.classList.add('fait-le-tour');
        const suivant = () => {
          if (k < TOUR.length) {
            allumer(TOUR[k++]);
            tour = setTimeout(suivant, 75);
          } else {
            allumer(courant);
            tour = setTimeout(() => dessin.classList.remove('fait-le-tour'), 450);
          }
        };
        suivant();
      },
      { threshold: 0.55 },
    );
    vue.observe(dessin);
  }
}
