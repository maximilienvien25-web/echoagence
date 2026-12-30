// Page /restaurant/ : ce que la page doit tenir (un seul appel à l'action, rien d'inventé, page légère).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { existsSync, statSync } from 'node:fs';
import { doitJouer, filmDoitJouer, partSousLaMain, sourcePour } from '../src/restaurant/etat.js';

const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const page = lire('restaurant/index.html');
const CTA = 'mailto:contact@echoagence.com?subject=Ma%20maquette%20gratuite';

// les trois sites montrés dans la vitrine, et leur adresse
const VITRINE = {
  'Gros Bun': '/demos/gros-bun/',
  'Osteria Lucia': '/demos/osteria-lucia/',
  'Beit Mezzé': 'https://beit-mezze-maquette.netlify.app/',
};

// seul chiffre permis dans le texte : le délai de réponse, donné par Emile le 29 décembre 2026
const DELAI = /Réponse sous\s48\sh\./; // \s : espaces insécables

// texte lisible hors démonstration, hors délai de réponse et hors [À COMPLÉTER]
const texteReel = (html) =>
  html
    .replace(/<!-- demo -->[\s\S]*?<!-- \/demo -->/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[À COMPLÉTER : [^\]]+\]/g, ' ')
    .replace(DELAI, ' ')
    .replace(/\b3D\b/g, ' '); // « menu 3D » est le nom du service, pas un chiffre

test('un seul appel à l’action, en haut, au milieu et en bas', () => {
  const ctas = [...page.matchAll(/<a\b[^>]*\bdata-cta\b[^>]*>/g)].map(([a]) => a.match(/href="([^"]+)"/)[1]);
  assert.ok(ctas.length >= 3);
  assert.deepEqual([...new Set(ctas)], [CTA]);
  // seuls autres liens permis : l'accueil, les trois sites de la vitrine, et les ancres vers une section de la page
  const autres = [...page.matchAll(/<a\b[^>]*href="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((h) => h !== CTA && h !== '/' && !Object.values(VITRINE).includes(h));
  for (const h of autres) {
    assert.match(h, /^#[\w-]+$/, h);
    assert.match(page, new RegExp(`<section[^>]*id="${h.slice(1)}"`), h);
  }
});

test('l’adresse reste lisible en clair (appli de mail sans mailto)', () => {
  assert.match(texteReel(page), /contact@echoagence\.com/);
});

test('le premier écran annonce le délai de réponse', () => {
  const accroche = page.match(/<section class="accroche"[\s\S]*?<\/section>/)[0];
  assert.match(accroche, DELAI);
});

test('aucun chiffre, prix ou pourcentage hors démonstration, délai de réponse et [À COMPLÉTER]', () => {
  assert.doesNotMatch(texteReel(page), /[0-9€%]/);
});

test('chaque [À COMPLÉTER] de la page est noté dans TODO.md', () => {
  const todo = lire('TODO.md');
  for (const [m] of page.matchAll(/\[À COMPLÉTER : [^\]]+\]/g)) assert.ok(todo.includes(m), m);
});

test('la démonstration est annoncée comme inventée', () => {
  assert.ok(page.includes('<!-- demo -->'));
  assert.match(texteReel(page), /Démonstration\s:\srestaurants, plats et prix inventés/); // \s : espace insécable avant « : »
});

test('la page a sa route', () => {
  assert.match(lire('vite.config.js'), /'restaurant\/index\.html'/);
  assert.match(page, /<html lang="fr"/);
  assert.match(page, /<meta name="description" content="[^"]+"/);
  assert.match(page, /<meta property="og:title" content="[^"]+"/);
});

test('page légère : ni Mona Sans, ni bibliothèque 3D', () => {
  assert.doesNotMatch(page, /MonaSans|three|gsap|lenis/);
});

test('le premier écran a son film : muet, en boucle, image fixe, version téléphone, caché aux lecteurs d’écran', () => {
  const video = page.match(/<section class="accroche"[\s\S]*?(<video\b[^>]*>)([\s\S]*?)<\/video>/);
  assert.ok(video, 'une <video> dans .accroche');
  for (const attr of ['autoplay', 'muted', 'loop', 'playsinline', 'aria-hidden="true"', 'poster="/restaurant/service.jpg"']) {
    assert.ok(video[1].includes(attr), attr);
  }
  // dans cet ordre : le navigateur prend la première source qui lui va
  assert.match(video[2], /^\s*<source src="\/restaurant\/service-portrait\.mp4" type="video\/mp4" media="\(max-width: 760px\) and \(orientation: portrait\)" \/>/);
  assert.match(video[2], /<source src="\/restaurant\/service-720\.mp4" type="video\/mp4" media="\(max-width: 760px\)" \/>/);
  assert.match(video[2], /<source src="\/restaurant\/service\.mp4" type="video\/mp4" \/>/);
  for (const f of ['service.mp4', 'service-720.mp4', 'service-portrait.mp4', 'service.jpg']) {
    assert.ok(existsSync(new URL(`../public/restaurant/${f}`, import.meta.url)), f);
  }
  const sources = lire('restaurant/SOURCES.md');
  for (const site of ['pixabay.com', 'pexels.com', 'mixkit.co']) assert.ok(sources.includes(site), site);
});

test('le film tourne seulement à l’écran, jamais avec « animations réduites »', () => {
  assert.equal(filmDoitJouer({ reduit: false, visible: true }), true);
  assert.equal(filmDoitJouer({ reduit: false, visible: false }), false);
  assert.equal(filmDoitJouer({ reduit: true, visible: true }), false);
});

test('en bas du premier écran, un bouton mène à la suite', () => {
  const accroche = page.match(/<section class="accroche"[\s\S]*?<\/section>/)[0];
  const lien = accroche.match(/<a class="descendre" href="#vitrine"[^>]*>([\s\S]*?)<\/a>/);
  assert.ok(lien, '<a class="descendre" href="#vitrine">');
  assert.doesNotMatch(lien[1], /invisible/); // les mots se voient : on comprend qu'il faut descendre
  assert.match(lien[1].replace(/<[^>]+>/g, ' '), /Continuer/);
  assert.match(page, /<section class="vitrine" id="vitrine"/);
  const css = lire('src/restaurant/style.css');
  const regle = css.match(/\n\.descendre \{[^}]*\}/)[0];
  assert.match(regle, /left:\s*50%/);
  assert.match(regle, /bottom:/);
  assert.match(regle, /min-height:\s*(6[4-9]|[7-9]\d)px/); // gros : il doit se voir au premier coup d'œil
  assert.match(regle, /background:\s*var\(--blanc\)/); // blanc, demandé par Emile le 30 décembre
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*html\s*\{\s*scroll-behavior:\s*smooth/);
});

test('le contenu reste visible sans JavaScript', () => {
  const css = lire('src/restaurant/style.css');
  assert.match(css, /\.js \.apparait\s*\{[^}]*opacity:\s*0/);
  assert.doesNotMatch(css, /(^|\})\s*\.apparait\s*\{[^}]*opacity:\s*0/m);
});

test('maquettes : leur histoire joue et rejoue tant qu’elles sont à l’écran', () => {
  assert.equal(doitJouer({ reduit: false, visible: true }), true); // ordinateur et téléphone : pareil, sans survol à deviner
  assert.equal(doitJouer({ reduit: false, visible: false }), false);
  assert.equal(doitJouer({ reduit: true, visible: true }), false);
  const histoires = lire('src/restaurant/histoires.js');
  // l'image finale reste bien plus longtemps que l'histoire ne dure : une carte n'est presque jamais vide
  assert.ok(+histoires.match(/const TENUE = (\d+);/)[1] >= 4000);
  const css = lire('src/restaurant/maquettes.css');
  assert.doesNotMatch(css, /infinite/); // c'est histoires.js qui relance, après une pause
  assert.doesNotMatch(css, /\n\.joue /); // rien ne se cache sans JavaScript : toutes ces règles commencent par .js
});

test('le menu de l’accueil mène à la page', () => {
  // la ligne du menu fait glisser l'accueil jusqu'au cadre « restaurant » (data-vers), et le cadre ouvre la page ;
  // sans JavaScript, la ligne l'ouvre directement
  const accueil = lire('index.html');
  assert.match(accueil, /<a class="menu__lien" href="\/restaurant\/"( data-vers="resto")?><span>Pour votre restaurant<\/span><\/a>/);
  assert.match(accueil, /<a class="resto__cadre" href="\/restaurant\/">/);
});

test('chaque démonstration porte sa mention, fixe, sans étiquette qui flotte sur les textes', () => {
  assert.doesNotMatch(page, /class="legende"|data-demo/);
  assert.doesNotMatch(lire('src/restaurant/style.css'), /\.legende/);
  assert.equal(page.match(/<p class="mention">Démonstration\s:\srestaurants?, plats et prix inventés\.<\/p>/g).length, 2);
});

test('l’adresse est écrite en clair dès le premier écran, pas seulement en bas', () => {
  const texte = texteReel(page);
  assert.ok(texte.indexOf('contact@echoagence.com') < texte.indexOf('Ce qui vous coûte des clients'));
});

test('les cartes n’ont plus de petite ligne grisée sous leur message', () => {
  assert.doesNotMatch(page, /carte__preuve/);
});

test('la phrase « echo fait le site… » est en fin de page, juste avant « Et si le prochain… », plus dans l’accroche', () => {
  const phrase = 'echo fait le site de votre restaurant';
  const accroche = page.match(/<section class="accroche"[\s\S]*?<\/section>/)[0];
  assert.ok(!accroche.includes(phrase));
  const fin = page.match(/<section class="fin"[\s\S]*?<\/section>/)[0];
  assert.match(fin, /<p class="fin__texte[^"]*">\s*echo fait le site de votre restaurant[\s\S]*?technique à faire\.\s*<\/p>\s*<h2 class="fin__titre/);
});

test('le titre du premier écran est celui choisi par Emile', () => {
  assert.match(page, /<h1 class="accroche__titre leve">Le bon restaurant, c’est celui qu’on trouve\.<\/h1>/);
});

test('les images et les films tirés des démonstrations sont là, à leur poids', () => {
  const plafonds = {
    'vitrine/gros-bun.webp': 80_000,
    'vitrine/osteria-lucia.webp': 80_000,
    'vitrine/beit-mezze.webp': 80_000,
    'avant.webp': 120_000,
    'avant-mobile.webp': 80_000,
    'apres.webp': 120_000,
    'burger-tour.webp': 60_000,
    'burger-tour.mp4': 900_000,
    'service-portrait.mp4': 3_000_000,
    'partage.jpg': 200_000,
  };
  const sources = lire('restaurant/SOURCES.md');
  for (const [f, plafond] of Object.entries(plafonds)) {
    const { size } = statSync(new URL(`../public/restaurant/${f}`, import.meta.url));
    assert.ok(size > 0 && size <= plafond, `${f} : ${size} octets pour ${plafond}`);
    assert.ok(sources.includes(f), `${f} absent de restaurant/SOURCES.md`);
  }
});

test('le bouton principal est blanc, celui de l’en-tête reste en contour', () => {
  const css = lire('src/restaurant/style.css');
  assert.match(css.match(/\n\.bouton \{[^}]*\}/)[0], /background:\s*var\(--blanc\);\s*color:\s*var\(--noir\)/);
  assert.match(css.match(/\n\.bouton--petit \{[^}]*\}/)[0], /color:\s*var\(--blanc\)/);
});

test('toutes les parties partagent le même bord gauche', () => {
  const css = lire('src/restaurant/style.css');
  assert.match(css, /--bord:\s*max\(var\(--marge\), calc\(\(100% - 1400px\) \/ 2\)\)/);
  for (const partie of ['entete', 'accroche', 'problemes', 'benefices', 'fin']) {
    assert.match(css.match(new RegExp(`\\n\\.${partie} \\{[^}]*\\}`))[0], /var\(--bord\)/, partie);
  }
});

test('sur le premier écran, le texte est en bas et l’action n’annonce plus de panne', () => {
  const css = lire('src/restaurant/style.css');
  assert.match(css.match(/\n\.accroche \{[^}]*\}/)[0], /align-content:\s*end/);
  const accroche = page.match(/<section class="accroche"[\s\S]*?<\/section>/)[0];
  assert.doesNotMatch(accroche, /n’ouvre rien/);
  assert.match(accroche, /contact@echoagence\.com/);
});

test('l’en-tête n’a pas de fond sur le film, et en a un ensuite, même sans JavaScript', () => {
  const css = lire('src/restaurant/style.css');
  assert.match(css, /\n\.entete::before \{[^}]*linear-gradient/);
  assert.match(css, /\.js \.entete:not\(\.plein\)::before \{\s*opacity:\s*0/);
  assert.match(lire('src/restaurant/main.js'), /classList\.toggle\('plein'/);
});

test('la vitrine montre trois sites de démonstration, juste après le film, puis le bouton', () => {
  const vitrine = page.match(/<section class="vitrine"[\s\S]*?<\/section>/)[0];
  assert.ok(page.indexOf('class="vitrine"') < page.indexOf('class="problemes"'));
  const images = [...vitrine.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  assert.equal(images.length, 3);
  for (const site of ['gros-bun', 'osteria-lucia', 'beit-mezze']) {
    const image = images.find((i) => i.includes(`src="/restaurant/vitrine/${site}.webp"`));
    assert.ok(image, site);
    assert.match(image, /width="560" height="1212" loading="lazy"/); // place réservée : rien ne saute au chargement
    assert.match(image, /alt="[^"]{20,}"/);
  }
  assert.match(vitrine, /Démonstration\s:\srestaurants, plats et prix inventés\.[\s\S]*data-cta|data-cta[\s\S]*Démonstration\s:\srestaurants, plats et prix inventés\./);
});

test('le téléphone de « Snack Démo » a disparu de la page et des styles', () => {
  assert.doesNotMatch(page, /class="telephone|class="site"/);
  assert.doesNotMatch(lire('src/restaurant/maquettes.css'), /\n\.(telephone|site)\b/);
});

test('un lien partagé montre une image', () => {
  assert.match(page, /<meta property="og:image" content="https:\/\/byecho\.fr\/restaurant\/partage\.jpg" \/>/);
  assert.match(page, /<meta name="twitter:card" content="summary_large_image" \/>/);
});

test('avant / après : le même Gros Bun, mal fait puis bien fait, et une poignée à faire glisser', () => {
  const cadre = page.match(/<div class="maquette maquette--compare">[\s\S]*?<!-- \/demo -->/)[0];
  for (const image of ['avant.webp', 'avant-mobile.webp', 'apres.webp', 'vitrine/gros-bun.webp']) {
    assert.ok(cadre.includes(`"/restaurant/${image}"`), image);
  }
  // un vrai curseur, pour le clavier et les lecteurs d'écran
  assert.match(cadre, /<input class="compare__curseur" type="range" min="0" max="100" step="5" value="50" aria-label="[^"]+" \/>/);
  const css = lire('src/restaurant/maquettes.css');
  assert.match(css.match(/\n\.maquette--compare \{[^}]*\}/)[0], /touch-action:\s*pan-y/); // la page défile encore au doigt
  assert.match(css, /\n\.compare__curseur \{[^}]*display:\s*none/); // sans JavaScript, pas de curseur qui ne fait rien
});

test('avant / après : la limite suit la main sans sortir du cadre', () => {
  const cadre = { gauche: 100, largeur: 400 };
  assert.equal(partSousLaMain({ x: 300, ...cadre }), 50);
  assert.equal(partSousLaMain({ x: 0, ...cadre }), 3); // la poignée reste toujours attrapable
  assert.equal(partSousLaMain({ x: 900, ...cadre }), 97);
});

test('cinq bénéfices, et une vraie image de burger', () => {
  const benefices = page.match(/<section class="benefices"[\s\S]*?<\/section>/)[0];
  const titres = [...benefices.matchAll(/<h3>([^<]+)<\/h3>/g)].map((m) => m[1]);
  assert.deepEqual(titres, ['Votre menu en 3D', 'On vous trouve', 'Des avis Google en un geste', 'Carte et horaires à jour', 'Une image aussi propre que les chaînes']);
  assert.match(benefices, /<img [^>]*src="\/restaurant\/burger-tour\.webp"[^>]*loading="lazy"/);
  assert.match(benefices, /<video [^>]*preload="none"[^>]*>\s*<source src="\/restaurant\/burger-tour\.mp4"/);
  assert.doesNotMatch(benefices.match(/<video [^>]*>/)[0], /autoplay|poster/); // ni lecture ni image prises d'avance
  assert.match(lire('src/restaurant/maquettes.css'), /\nvideo\.tour \{\s*display:\s*none/); // sans JavaScript, l'image seule
  assert.doesNotMatch(page, /burger3d|mini-burger|Snack Démo/);
});

test('la fin de page : la phrase, les trois étapes, le bouton, puis un pied de page', () => {
  const fin = page.match(/<section class="fin"[\s\S]*?<\/section>/)[0];
  assert.match(fin, /<img class="fin__photo" src="\/accueil\/restaurant-900\.webp"[^>]*loading="lazy"[^>]*alt=""/);
  const etapes = [...fin.match(/<ol class="etapes[\s\S]*?<\/ol>/)[0].matchAll(/<li>([^<]+)<\/li>/g)].map((m) => m[1]);
  assert.deepEqual(etapes, ['Votre maquette gratuite', 'On prépare votre site', 'Il est en ligne']);
  assert.ok(fin.indexOf('class="etapes') < fin.indexOf('data-cta'));
  const pied = page.match(/<footer class="pied">[\s\S]*?<\/footer>/)[0];
  assert.match(pied, /Agence de création de sites web/);
  assert.match(pied, /<a href="\/">/);
});

test('chaque site de la vitrine s’ouvre au clic, même sans JavaScript', () => {
  const vitrine = page.match(/<section class="vitrine"[\s\S]*?<\/section>/)[0];
  const liens = [...vitrine.matchAll(/<a class="site-demo__lien" href="([^"]+)" data-site="([^"]+)">([\s\S]*?)<\/a>/g)];
  assert.deepEqual(Object.fromEntries(liens.map(([, href, nom]) => [nom, href])), VITRINE);
  for (const [, , nom, texte] of liens) assert.match(texte.replace(/<[^>]+>/g, ''), new RegExp(`Voir le site.*${nom}`));
});

test('le site ouvert garde un bouton pour revenir en arrière, et reste annoncé comme démonstration', () => {
  const boite = page.match(/<dialog class="visionneuse"[\s\S]*?<\/dialog>/)[0];
  assert.match(boite, /<button class="visionneuse__retour" type="button">[\s\S]*?Revenir en arrière\s*<\/button>/);
  assert.match(boite, /Site de démonstration/);
  assert.doesNotMatch(page, /<iframe/); // le site n'est chargé qu'au clic
  const code = lire('src/restaurant/visionneuse.js');
  assert.match(code, /popstate/); // le bouton « retour » du téléphone ferme aussi le site
  assert.match(code, /replaceChildren\(\)/); // et le site fermé libère la mémoire
});

test('au téléphone, l’en-tête se range quand on descend et ne se mélange pas aux textes', () => {
  assert.match(lire('src/restaurant/main.js'), /classList\.toggle\('range'/);
  const css = lire('src/restaurant/style.css');
  assert.match(css, /\.entete\.range \{\s*transform:\s*translateY\(-1\d\d%\)/);
});

test('le film est choisi d’après l’écran, pas par le navigateur', () => {
  const sources = [
    { src: 'droit', media: '(max-width: 760px) and (orientation: portrait)' },
    { src: 'petit', media: '(max-width: 760px)' },
    { src: 'large', media: '' },
  ];
  assert.equal(sourcePour(sources, () => true).src, 'droit');
  assert.equal(sourcePour(sources, (m) => m === '(max-width: 760px)').src, 'petit');
  assert.equal(sourcePour(sources, () => false).src, 'large');
});
