// Le film du héros (une boucle de 5,5 s). Il ne joue que si l’écran le montre, onglet ouvert, et si le
// visiteur accepte le mouvement ; sinon sa première image reste seule, et c’est aussi le secours si le film
// ne se charge pas. La balise n’a pas d’`autoplay` : c’est ici qu’on décide.
export function lancerFilm(heros, calme) {
  const film = heros?.querySelector('[data-film]');
  if (!film || !('IntersectionObserver' in window)) return;
  const econome = navigator.connection?.saveData === true;
  let visible = false;
  let perdu = false;

  const abandonner = () => {
    perdu = true;
    film.classList.remove('est-lance');
    heros.classList.remove('a-un-film');
  };

  const regler = () => {
    const permis = !perdu && !econome && visible && !document.hidden && !calme.matches;
    if (permis) {
      const lecture = film.play();
      // Une lecture interrompue par une pause (défilement rapide) n’est pas une panne.
      lecture?.catch((e) => e.name !== 'AbortError' && abandonner());
    } else if (!film.paused) film.pause();
  };

  // Le film n’apparaît qu’une fois lancé : jamais de cadre vide ni d’icône cassée.
  film.addEventListener('playing', () => {
    film.classList.add('est-lance');
    heros.classList.add('a-un-film');
  });
  film.addEventListener('error', abandonner);
  const sources = [...film.querySelectorAll('source')];
  sources.at(-1)?.addEventListener('error', abandonner);

  new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      regler();
    },
    { threshold: 0.2 },
  ).observe(heros);
  document.addEventListener('visibilitychange', regler);
  calme.addEventListener('change', () => {
    if (calme.matches) film.classList.remove('est-lance');
    regler();
  });
}
