import './style.css';
import { projets } from './projets.js';
import { Ressort } from './ressort.js';

const racine = document.documentElement;
const canvas = document.querySelector('.scene');
const detail = document.querySelector('.detail');
const fond = document.querySelector('.fond-detail');
const liste = document.querySelector('.liste');
const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let scene = null;
let declencheur = null;

const FLECHE =
  '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 12L12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function el(tag, classe, texte) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texte != null) e.textContent = texte;
  return e;
}

// --- Panneau de description -------------------------------------------------------------------------------
function remplir(p) {
  // (posée là où elle sert, et non sur toute la page : le navigateur recalculait le style de chaque élément)
  for (const e of [fond, detail]) e.style.setProperty('--couleur', p.couleur);
  detail.querySelector('.detail__titre').textContent = p.titre;
  detail.querySelector('.detail__ligne').textContent = p.ligne ?? '';
  const texte = detail.querySelector('.detail__texte');
  texte.textContent = p.texte ?? '';
  texte.hidden = !p.texte;
  detail.querySelector('.detail__prestations').replaceChildren(...p.prestations.map((t) => el('li', '', t)));

  // « Photos » : trois images du site, des extraits de sa capture pleine page, ou des carrés de sa couleur
  // pour une carte d'exemple
  const photos = detail.querySelector('.detail__photos');
  photos.replaceChildren(
    ...[0, 1, 2].map((k) => {
      const d = el('div', 'photo');
      if (p.photos?.[k]) {
        d.style.backgroundImage = `url(${p.photos[k]})`;
        d.style.backgroundSize = 'cover';
      } else if (p.capture) {
        d.style.backgroundImage = `url(${p.capture})`;
        d.style.backgroundPosition = `0 ${[34, 62, 92][k]}%`;
      } else {
        d.classList.add('photo--exemple');
        d.style.setProperty('--k', k);
      }
      return d;
    }),
  );

  const lien = detail.querySelector('.detail__lien');
  lien.hidden = !p.url;
  if (p.url) {
    lien.href = p.url;
    // une page de ce site (les démonstrations) s'ouvre ici même ; un autre site, dans un nouvel onglet
    if (p.url.startsWith('/')) {
      lien.removeAttribute('target');
      lien.removeAttribute('rel');
    } else {
      lien.target = '_blank';
      lien.rel = 'noopener';
    }
    lien.innerHTML = `<span>Voir le site</span>${FLECHE}`;
  }
}

function ouvert(p) {
  // en haut de la fiche, avant de rien y changer : après, le navigateur devrait remettre toute la page en forme sur le champ
  detail.scrollTop = 0;
  detail.querySelector('.detail__corps').scrollTop = 0;
  remplir(p);
  racine.classList.add('ouvert');
  detail.inert = false;
  // ouvert au clavier (depuis la liste) : le focus va sur Retour ; à la souris, on ne montre pas d'anneau
  if (declencheur) detail.querySelector('.retour').focus({ preventScroll: true });
}

// Les grands dégradés (les lueurs d'une fiche, le fondu derrière le logo) sont peints une première fois à l'avance,
// invisibles : la carte graphique assemble alors de quoi les dessiner. Sinon elle le faisait à l'ouverture de la première
// fiche, pendant que la carte grandit, et l'image se figeait (mesuré le 30 décembre).
function prechauffer() {
  racine.classList.add('prechauffe');
  setTimeout(() => racine.classList.remove('prechauffe'), 120);
}

function ferme() {
  racine.classList.remove('ouvert');
  detail.inert = true;
  declencheur?.focus?.({ preventScroll: true });
  declencheur = null;
}

function fermer() {
  if (scene) scene.fermer();
  else ferme();
}

detail.querySelector('.retour').addEventListener('click', fermer);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && racine.classList.contains('ouvert')) fermer();
});

// --- Liste des projets (clavier, lecteurs d'écran, et affichage sans WebGL) ---------------------------------
projets.forEach((p, i) => {
  const b = el('button', 'liste__projet', p.exemple ? `${p.titre} (carte d’exemple)` : p.titre);
  b.type = 'button';
  b.style.setProperty('--couleur-carte', p.couleur);
  b.addEventListener('click', () => {
    declencheur = b;
    if (scene) scene.ouvrir(i);
    else ouvert(p);
  });
  const li = el('li');
  li.append(b);
  liste.append(li);
});

// --- Accueil : la photo, et le film en boucle sur grand écran ------------------------------------------------
// Sur téléphone, une photo en haute définition et rien d'autre : le film coûtait en fluidité (Maximilien,
// 29 décembre). Sur un grand écran, le film est chargé après coup et paraît par-dessus son image de départ, une fois
// qu'il tourne. Il ne tourne que quand on le voit ; avec « animations réduites », on garde l'image.
const heros = document.querySelector('.heros');
const film = document.querySelector('.heros__film');
const grandEcran = window.matchMedia('(min-width: 761px) and (min-height: 500px) and (orientation: landscape)');
let filmVu = false;
const jouer = () => {
  if (reduit || !grandEcran.matches) return film.pause();
  if (!film.src) {
    film.src = film.dataset.src;
    film.addEventListener('playing', () => film.classList.add('tourne'), { once: true });
  }
  filmVu ? film.play().catch(() => {}) : film.pause();
};
// marge de 2 px : sans elle, un film qui touche juste le bord de l'écran compte encore comme visible
new IntersectionObserver(
  ([e]) => {
    filmVu = e.isIntersecting;
    jouer();
  },
  { rootMargin: '-2px 0px' },
).observe(heros);
grandEcran.addEventListener('change', jouer);

// L'image suit un peu la souris : elle glisse à l'opposé du pointeur (au plus 1,875 % de sa taille, cf. --dx/--dy dans
// style.css), comme un fond vu de loin. Seulement avec une vraie souris, et jamais avec « animations réduites ».
if (!reduit && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  // ressorts souples et amortis juste ce qu'il faut : le film glisse longuement, sans à-coup ni rebond
  const dx = new Ressort(0, 14, 2 * Math.sqrt(14));
  const dy = new Ressort(0, 14, 2 * Math.sqrt(14));
  let avant = 0;
  let boucle = 0;
  const pas = (t) => {
    const dt = Math.min((t - avant) / 1000, 1 / 30);
    avant = t;
    heros.style.setProperty('--dx', dx.pas(dt).toFixed(4));
    heros.style.setProperty('--dy', dy.pas(dt).toFixed(4));
    const pose = [dx, dy].every((r) => Math.abs(r.x - r.cible) < 2e-4 && Math.abs(r.v) < 2e-4);
    boucle = pose ? 0 : requestAnimationFrame(pas);
  };
  const viser = (x, y) => {
    dx.cible = x;
    dy.cible = y;
    if (!boucle && filmVu) {
      avant = performance.now();
      boucle = requestAnimationFrame(pas);
    }
  };
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') viser(1 - (2 * e.clientX) / innerWidth, 1 - (2 * e.clientY) / innerHeight);
  }, { passive: true });
  // la souris quitte la fenêtre : le film revient doucement au centre
  document.documentElement.addEventListener('mouseleave', () => viser(0, 0));
}
// Le logo de l'en-tête, et le fondu noir derrière lui, n'apparaissent qu'une fois le grand « echo » parti vers le haut
const situer = () => racine.classList.toggle('en-haut', window.scrollY < window.innerHeight * 0.45);
window.addEventListener('scroll', situer, { passive: true });
window.addEventListener('resize', situer);
situer();

// --- Menu (3 traits) -----------------------------------------------------------------------------------------
// Comme sur le site Kleos : les 3 traits ouvrent un menu plein écran. Chaque ligne fait glisser la page jusqu'à sa
// partie : les cartes, le cadre « restaurant », puis « Êtes-vous prêt ? ». Rien ne se lance : la page restaurant et
// l'expérience ne s'ouvrent qu'en cliquant, sur place, le cadre ou le bouton.
const burger = document.querySelector('.burger');
const menu = document.querySelector('.menu');
const liens = [...menu.querySelectorAll('.menu__lien')];
const FERMETURE_MS = 500; // = durée du fondu de .menu dans style.css
const autour = ['.heros', '.scene', '.entete', 'main'].map((q) => document.querySelector(q));
let menuOuvert = false;
let minuterie = 0;

// Les parties de l'accueil où mènent le menu et le pied de page (data-vers), et où la page s'arrête pour chacune :
// les cartes au milieu de la fenêtre, le cadre « restaurant » en haut, « Êtes-vous prêt ? » au milieu.
const PARTIES = {
  haut: () => 0,
  cartes: () => {
    const r = canvas.getBoundingClientRect();
    return window.scrollY + r.top + r.height * 0.56 - window.innerHeight / 2;
  },
  // (le cadre s'arrête sous le logo et Contact)
  resto: () => window.scrollY + document.querySelector('.resto__cadre').getBoundingClientRect().top - Math.max(84, Math.min(124, window.innerHeight * 0.12)),
  suite: () => {
    const r = document.querySelector('.suite').getBoundingClientRect();
    return window.scrollY + r.top + r.height / 2 - window.innerHeight / 2;
  },
};
const hautDe = (nom) => Math.max(0, Math.min(PARTIES[nom](), document.documentElement.scrollHeight - window.innerHeight));

/** Marque la ligne de la partie où l'on est (en haut de page : aucune). */
function marquerEcran() {
  const y = window.scrollY;
  let proche = null;
  for (const a of liens) {
    a.removeAttribute('aria-current');
    const ecart = Math.abs(hautDe(a.dataset.vers) - y);
    if (ecart < window.innerHeight * 0.5 && (!proche || ecart < proche.ecart)) proche = { a, ecart };
  }
  proche?.a.setAttribute('aria-current', 'true');
}

function basculerMenu(v) {
  if (v === menuOuvert) return;
  menuOuvert = v;
  clearTimeout(minuterie);
  burger.setAttribute('aria-expanded', String(v));
  burger.setAttribute('aria-label', v ? 'Fermer le menu' : 'Ouvrir le menu');
  if (!v) racine.classList.remove('menu-ouvert');
  autour.forEach((e) => e && (e.inert = v));
  if (v) {
    marquerEcran();
    menu.hidden = false;
    void menu.offsetWidth; // l'état de départ est peint avant le fondu
    racine.classList.add('menu-ouvert');
    (liens.find((a) => a.hasAttribute('aria-current')) ?? liens[0]).focus({ preventScroll: true });
  } else {
    burger.focus({ preventScroll: true });
    const fini = () => !menuOuvert && (menu.hidden = true);
    if (reduit) fini();
    else minuterie = setTimeout(fini, FERMETURE_MS);
  }
}

burger.addEventListener('click', () => basculerMenu(!menuOuvert));

/** Fait glisser l'accueil jusqu'à une de ses parties (haut, cartes, resto, suite). */
const allerEcran = (nom) => window.scrollTo({ top: hautDe(nom), behavior: reduit ? 'auto' : 'smooth' });
// Sans 3D, l'accueil tient en un écran (la grille des projets) : un lien qui a une vraie adresse l'ouvre, au lieu de
// faire défiler vers une partie qui n'existe pas.
const ouvreSaPage = (a) => a.dataset.vers === undefined || (racine.classList.contains('sans-3d') && !a.getAttribute('href').startsWith('#'));

// Les lignes du menu font défiler l'accueil jusqu'à leur partie.
for (const a of liens) {
  a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (ouvreSaPage(a)) {
      basculerMenu(false); // au retour sur l'accueil (page gardée en mémoire), le menu est fermé
      return;
    }
    e.preventDefault();
    basculerMenu(false);
    allerEcran(a.dataset.vers);
  });
}

// --- Pied de page ----------------------------------------------------------------------------------------------
// « Nos réalisations », « Pour votre restaurant » et « Haut de page » font glisser l'accueil jusqu'à leur partie,
// comme les lignes du menu.
for (const a of document.querySelectorAll('.pied [data-vers]')) {
  a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || ouvreSaPage(a)) return;
    e.preventDefault();
    allerEcran(a.dataset.vers);
  });
}
const annee = document.querySelector('.pied__annee');
if (annee) annee.textContent = String(new Date().getFullYear());

window.addEventListener('keydown', (e) => {
  if (!menuOuvert) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    basculerMenu(false);
  } else if (e.key === 'Tab') {
    // le focus tourne entre les 3 traits et les lignes tant que le menu est ouvert
    const cercle = [burger, ...liens];
    const i = cercle.indexOf(document.activeElement);
    e.preventDefault();
    cercle[i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + cercle.length) % cercle.length].focus({ preventScroll: true });
  }
});

// --- La ligne sous les cartes ---------------------------------------------------------------------------------
// Un cran par site, un curseur qui avance avec la rangée, le nom du site au milieu et son rang : on voit où l'on en
// est parmi tous les sites. Tirer le curseur (ou cliquer sur la ligne, ou les flèches du clavier) fait défiler la
// rangée.
const ligne = (() => {
  const boite = document.querySelector('.ligne');
  const piste = boite.querySelector('.ligne__piste');
  const crans = boite.querySelector('.ligne__crans');
  const curseur = boite.querySelector('.ligne__curseur');
  const nom = boite.querySelector('.ligne__nom');
  const compte = boite.querySelector('.ligne__compte');
  let rangee = null;
  let rangs = []; // rangs[i] : la place du site i sur la ligne, de gauche à droite
  let ordre = []; // l'inverse : le site de chaque place
  let places = []; // où est le cran de chaque site, de 0 à 1
  let ici = -1;
  let tenue = false;

  function brancher(s) {
    rangee = s;
    const n = s.nombre;
    places = Array.from({ length: n }, (_, i) => s.cran(i));
    ordre = places.map((_, i) => i).sort((a, b) => places[a] - places[b]);
    rangs = [];
    ordre.forEach((i, k) => (rangs[i] = k));
    crans.replaceChildren(
      ...places.map((u) => {
        const c = document.createElement('i');
        c.style.setProperty('--u', u.toFixed(4));
        return c;
      }),
    );
    curseur.setAttribute('aria-valuemax', String(n));
    boite.hidden = false;
    requestAnimationFrame(() => boite.classList.add('la'));
  }

  function montrer(u, i) {
    curseur.style.setProperty('--u', u.toFixed(4));
    if (i === ici || !rangs.length) return;
    ici = i;
    nom.textContent = projets[i].titre;
    compte.textContent = `${rangs[i] + 1} / ${rangs.length}`;
    curseur.setAttribute('aria-valuenow', String(rangs[i] + 1));
    curseur.setAttribute('aria-valuetext', `${projets[i].titre}, ${rangs[i] + 1} sur ${rangs.length}`);
  }

  // (la place de la ligne est lue une fois, quand on la prend : la relire à chaque geste forçait une mise en page)
  let cadre = null;
  const partDe = (e) => (e.clientX - cadre.left) / cadre.width;
  piste.addEventListener('pointerdown', (e) => {
    if (!rangee || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    cadre = piste.getBoundingClientRect();
    tenue = true;
    boite.classList.add('tenue');
    piste.setPointerCapture(e.pointerId);
    // sur le curseur : il suit le doigt ; ailleurs sur la ligne : la rangée y glisse
    rangee.tenir(true);
    rangee.glisser(partDe(e), !curseur.contains(e.target));
    curseur.focus({ preventScroll: true });
  });
  piste.addEventListener('pointermove', (e) => tenue && rangee.glisser(partDe(e)));
  const lacher = () => {
    if (tenue) rangee.tenir(false);
    tenue = false;
    boite.classList.remove('tenue');
  };
  piste.addEventListener('pointerup', lacher);
  piste.addEventListener('pointercancel', lacher);
  piste.addEventListener('lostpointercapture', lacher);
  // au clavier : d'un site au suivant
  curseur.addEventListener('keydown', (e) => {
    const sens = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!rangee || (!sens && e.key !== 'Home' && e.key !== 'End')) return;
    e.preventDefault();
    const n = ordre.length;
    const k = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : Math.max(0, Math.min(n - 1, rangs[ici] + sens));
    rangee.glisser(places[ordre[k]], true);
  });

  return { brancher, montrer };
})();

// --- Départ vers l'expérience -----------------------------------------------------------------------------------
// Un clic sur « Commencer l'expérience » : l'accueil se fond au noir, puis la page de l'expérience s'ouvre, noire elle
// aussi, et commence d'elle-même (« ?depart », lu par experience/index.html). Avant, on voyait un écran noir, le
// bouton revenait, puis il éclatait (Maximilien, 2 janvier). Dès que le bouton approche de l'écran, la page de
// l'expérience et ses fichiers sont chargés d'avance, pour qu'elle s'ouvre sans attendre.
{
  const bouton = document.querySelector('.suite__bouton');
  let prevu = false;
  const prevoir = async () => {
    if (prevu) return;
    prevu = true;
    try {
      const page = new DOMParser().parseFromString(await (await fetch('/experience/')).text(), 'text/html');
      const lien = (rel, href, as) => {
        const l = document.createElement('link');
        l.rel = rel;
        l.href = href;
        if (as) l.as = as;
        document.head.append(l);
      };
      for (const e of page.querySelectorAll('script[type="module"][src], link[rel="modulepreload"]')) lien('modulepreload', e.getAttribute('src') ?? e.getAttribute('href'));
      for (const e of page.querySelectorAll('link[rel="stylesheet"]')) lien('preload', e.getAttribute('href'), 'style');
      new Image().src = '/experience/statue.jpg'; // ce dont sont faits les points du premier écran
    } catch {
      // (sans réseau : la page de l'expérience se chargera quand on y ira)
    }
  };
  new IntersectionObserver(([e], o) => e.isIntersecting && (prevoir(), o.disconnect()), { rootMargin: '60% 0px' }).observe(bouton);
  bouton.addEventListener('pointerdown', prevoir, { passive: true });
  bouton.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    racine.classList.add('depart');
    setTimeout(() => (location.href = bouton.href), reduit ? 0 : 330);
  });
  // (retour arrière depuis l'expérience : la page revient telle quelle, voile compris ; on le retire)
  window.addEventListener('pageshow', () => racine.classList.remove('depart'));
}

// --- Scène 3D ------------------------------------------------------------------------------------------------
// (pas de toile d'essai pour savoir si la 3D marche : s'en débarrasser figeait la page près de 200 ms un peu plus tard. Si
// elle ne marche pas, creerScene échoue, et la grille des projets prend la place des cartes.)
if ('WebGL2RenderingContext' in window) {
  import('./scene.js')
    .then(({ creerScene }) => {
      scene = creerScene({ canvas, projets, reduit, surOuverture: ouvert, surFermeture: ferme, surProgression: (u, i) => ligne.montrer(u, i), surPrete: prechauffer });
      ligne.brancher(scene);
      racine.classList.add('pret');
      if (new URLSearchParams(location.search).has('capture')) window.__echo = { scene, projets };
    })
    .catch(() => racine.classList.add('sans-3d'));
} else {
  racine.classList.add('sans-3d');
}
