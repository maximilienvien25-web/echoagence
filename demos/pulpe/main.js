// Pulpe : le sélecteur de parfum, « Compose ton verre », la carte de fidélité, les horaires.
// Tout le texte est dans le HTML ; ce fichier fait vivre la page. Le verre en 3D arrive après (verre.js).

const racine = document.documentElement;
const reduit = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, d = document) => d.querySelector(s);
const $$ = (s, d = document) => [...d.querySelectorAll(s)];
const borner = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lisse = (a, b, x) => {
  const t = borner((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const melange = (a, b, t) => a + (b - a) * t;
const euros = (n) => `${n.toFixed(2).replace('.', ',')}\u00a0€`;

// --- Les parfums : lus dans la carte (une seule source, le HTML) -----------------------------------------------
const bandes = $$('.bande');
const PARFUMS = Object.fromEntries(
  bandes.map((b) => [
    b.dataset.parfum,
    {
      id: b.dataset.parfum,
      prix: Number(b.dataset.prix),
      article: b.dataset.article,
      recette: $('.bande__recette', b).textContent,
      alt: $('.bande__verre img', b)?.alt ?? '',
    },
  ]),
);
const COULEURS = { fraise: '#f2566a', banane: '#ffd23f', myrtille: '#5b4fd6', kiwi: '#8cc63f' };
const TAILLES = { petit: { nom: 'petit, 30 cl', echelle: 0.84 }, moyen: { nom: 'moyen, 45 cl', echelle: 1 }, grand: { nom: 'grand, 60 cl', echelle: 1.15 } };

const etat = { parfum: 'fraise', taille: 'moyen', ecart: 0, ajouts: [] };
let verre = null; // le verre en 3D, quand il est prêt

const heros = $('.heros');
const nom = $('[data-nom]');
const recette = $('[data-recette]');
const onglets = $$('.onglet');
const barre = $('.barre');
const commander = $('.barre__commander');
const maree = $('.maree');
const formulaire = $('#commande');
const theme = $('meta[name="theme-color"]');

const prix = () => PARFUMS[etat.parfum].prix + etat.ecart + etat.ajouts.reduce((s, a) => s + a.prix, 0);

function ecrirePrix(bat = false) {
  const total = euros(prix());
  for (const el of $$('[data-total]')) {
    if (el.textContent === total) continue;
    el.textContent = total;
    if (bat && !reduit.matches && el.matches('output')) {
      el.classList.remove('bat');
      void el.offsetWidth;
      el.classList.add('bat');
    }
  }
  $('[data-prix-moyen]').textContent = euros(PARFUMS[etat.parfum].prix);
}

// --- Les très grands mots : on règle leur taille, puis on presse leur largeur pour qu'ils tiennent ------------
const toise = document.createElement('span');
toise.className = 'geant';
toise.setAttribute('aria-hidden', 'true');
toise.style.cssText = 'position:absolute;left:-200vw;top:0;visibility:hidden;font-size:100px;';
document.body.append(toise);
const mesures = new Map();
/** Largeur d'un mot à 100 px de corps, à pleine largeur (100) et pressé (75). */
function mesurer(mot, espace = '-0.018em') {
  const cle = mot + espace;
  if (!mesures.has(cle)) {
    toise.textContent = mot;
    toise.style.letterSpacing = espace;
    toise.style.fontStretch = '100%';
    const large = toise.offsetWidth;
    toise.style.fontStretch = '75%';
    mesures.set(cle, { large, serre: toise.offsetWidth });
  }
  return mesures.get(cle);
}

function ajusterNom() {
  const colonne = nom.parentElement.clientWidth;
  const etroit = innerWidth <= 700;
  const cap = etroit ? Math.min(innerWidth * 0.3, innerHeight * 0.17) : Math.min(innerHeight * 0.42, innerWidth * 0.265);
  const { large, serre } = mesurer(nom.textContent);
  let taille = cap;
  let largeur = 100;
  if ((large * taille) / 100 > colonne) {
    largeur = 75 + (25 * ((colonne * 100) / taille - serre)) / (large - serre);
    if (largeur < 75) {
      largeur = 75;
      taille = (colonne * 100) / serre;
    }
  }
  heros.style.setProperty('--cap', `${cap.toFixed(1)}px`);
  nom.style.setProperty('--taille', `${taille.toFixed(1)}px`);
  nom.style.setProperty('--wdth', `${largeur.toFixed(1)}%`);
}

const mot = $('[data-mot]');
function ajusterMot() {
  const { large } = mesurer(mot.textContent, '-0.045em');
  mot.style.setProperty('--taille', `${((mot.parentElement.clientWidth * 100) / large).toFixed(1)}px`);
}

// --- Changer de parfum : la couleur de l'onglet prend toute la page, et tout change dessous ------------------
let tour = 0;
let vague = null;

/** Ce qui change d'un coup : la couleur, le nom, la recette, le prix, la carte, le formulaire. */
function appliquer(id) {
  const p = PARFUMS[id];
  racine.dataset.teinte = id;
  theme?.setAttribute('content', COULEURS[id]);
  nom.textContent = id;
  recette.textContent = p.recette;
  ajusterNom();
  if (!reduit.matches) {
    // le nom arrive pressé, puis se relâche
    nom.style.animation = 'none';
    void nom.offsetWidth;
    nom.style.animation = '';
  }
  for (const b of bandes) b.classList.toggle('choisie', b.dataset.parfum === id);
  for (const img of $$('[data-image]')) {
    img.src = `/demos/pulpe/img/verre-${id}.webp`;
    if (img.alt) img.alt = p.alt;
  }
  const radio = formulaire.elements.parfum;
  if (radio.value !== id) radio.value = id;
  ecrirePrix(true);
}

function changer(id, origine) {
  if (!PARFUMS[id] || id === etat.parfum) return;
  etat.parfum = id;
  for (const o of onglets) o.setAttribute('aria-pressed', String(o.dataset.choisir === id));
  verre?.changer(id);
  const jeton = ++tour;
  vague?.cancel();
  if (reduit.matches || !origine || !maree.animate) {
    maree.style.visibility = 'hidden';
    appliquer(id);
    return;
  }
  const r = origine.getBoundingClientRect();
  const L = racine.clientWidth;
  const H = innerHeight;
  maree.style.background = COULEURS[id];
  maree.style.visibility = 'visible';
  const depart = `inset(${Math.max(0, r.top)}px ${Math.max(0, L - r.right)}px ${Math.max(0, H - r.bottom)}px ${Math.max(0, r.left)}px)`;
  vague = maree.animate([{ clipPath: depart }, { clipPath: 'inset(0px 0px 0px 0px)' }], { duration: 480, easing: 'cubic-bezier(0.65, 0, 0.2, 1)', fill: 'forwards' });
  vague.finished
    .then(() => {
      if (jeton !== tour) return null;
      appliquer(id);
      vague = maree.animate([{ clipPath: 'inset(0px 0px 0px 0px)' }, { clipPath: 'inset(0px 0px 100% 0px)' }], { duration: 420, easing: 'cubic-bezier(0.6, 0, 0.3, 1)', fill: 'forwards' });
      return vague.finished;
    })
    .then(() => {
      if (jeton === tour) maree.style.visibility = 'hidden';
    })
    .catch(() => {});
}

document.addEventListener('click', (e) => {
  const cible = e.target.closest('[data-choisir], .bande');
  if (!cible || e.target.closest('a')) return;
  const id = cible.dataset.choisir ?? cible.dataset.parfum;
  changer(id, cible.closest('.bande') ?? cible);
});
// l'intention suffit pour aller chercher le verre suivant
for (const o of onglets) {
  const viser = () => verre?.precharger(o.dataset.choisir);
  o.addEventListener('pointerenter', viser);
  o.addEventListener('focus', viser);
}

// --- La barre : grande en haut de page, compacte ensuite -------------------------------------------------------
let enHaut = true;
function situer() {
  const haut = scrollY < innerHeight * 0.3;
  if (haut !== enHaut) {
    enHaut = haut;
    racine.classList.toggle('au-heros', haut);
  }
}

// --- Compose ton verre ------------------------------------------------------------------------------------------
formulaire.addEventListener('change', (e) => {
  if (e.target.name === 'parfum') changer(e.target.value, e.target.closest('label'));
  const taille = formulaire.elements.taille.value;
  etat.taille = taille;
  etat.ecart = Number($(`[name="taille"][value="${taille}"]`, formulaire).dataset.ecart);
  etat.ajouts = $$('[name="ajout"]:checked', formulaire).map((i) => ({ nom: i.dataset.nom, prix: Number(i.dataset.prix) }));
  ecrirePrix(true);
  if (e.target.name === 'taille' || e.target.name === 'ajout') verre?.sauter();
});

const recap = $('#recap');
formulaire.addEventListener('submit', (e) => {
  e.preventDefault();
  const p = PARFUMS[etat.parfum];
  const lignes = [[`Smoothie ${p.article} ${p.id}, ${TAILLES[etat.taille].nom}`, euros(p.prix + etat.ecart)], ...etat.ajouts.map((a) => [`Avec ${a.nom}`, `+\u00a0${euros(a.prix)}`])];
  const prenom = formulaire.elements.prenom.value.trim();
  lignes.push(['Retrait', formulaire.elements.retrait.value.toLowerCase()]);
  if (prenom) lignes.push(['On appellera', prenom]);
  $('[data-recap]').replaceChildren(
    ...lignes.map(([a, b]) => {
      const li = document.createElement('li');
      const gauche = document.createElement('span');
      const droite = document.createElement('span');
      gauche.textContent = a;
      droite.textContent = b;
      li.append(gauche, droite);
      return li;
    }),
  );
  $('[data-recap-total]').textContent = euros(prix());
  if (recap.showModal) recap.showModal();
  else recap.setAttribute('open', '');
});
// un clic sur le fond referme
recap.addEventListener('click', (e) => {
  if (e.target === recap) recap.close();
});

// --- La carte de fidélité : un tampon par verre -----------------------------------------------------------------
{
  const cases = $$('.carton__cases li');
  const carton = $('.carton');
  const bouton = $('[data-tamponner]');
  const texte = $('[data-tampons-etat]');
  const MOTS = ['Aucun verre', 'Un verre', 'Deux verres', 'Trois verres', 'Quatre verres', 'Cinq verres', 'Six verres', 'Sept verres', 'Huit verres', 'Neuf verres'];
  let n = cases.filter((c) => c.classList.contains('pris')).length;
  cases.forEach((c, i) => c.style.setProperty('--angle', `${((i * 37) % 29) - 14}deg`));
  const dire = () => {
    texte.textContent = n >= 10 ? 'Dixième verre\u00a0: offert. Tu ne paies rien.' : n === 9 ? 'Neuf verres. Le prochain est pour nous.' : `${MOTS[n]} sur cette carte. Encore ${10 - n}.`;
    bouton.textContent = n >= 10 ? 'Nouvelle carte' : 'Tamponner';
  };
  bouton.hidden = false;
  dire();
  bouton.addEventListener('click', () => {
    if (n >= 10) {
      n = 0;
      for (const c of cases) c.classList.remove('pris', 'frappe');
    } else {
      const c = cases[n++];
      c.classList.add('pris');
      if (!reduit.matches) {
        c.classList.add('frappe');
        carton.classList.add('tape');
        setTimeout(() => carton.classList.remove('tape'), 110);
      }
    }
    dire();
  });
}

// --- Ouvert ou fermé, à l'heure de Montpellier ------------------------------------------------------------------
{
  const heure = (h) => `${Math.floor(h)}\u00a0h${h % 1 ? `\u00a0${Math.round((h % 1) * 60)}` : ''}`;
  const lignes = $$('.horaires tr').map((tr) => ({ tr, jours: tr.dataset.jours.split(' ').map(Number), de: Number(tr.dataset.de), a: Number(tr.dataset.a) }));
  const sortie = $('[data-ouvert]');
  try {
    const morceaux = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((p) => [p.type, p.value]));
    const jour = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(morceaux.weekday);
    const maintenant = Number(morceaux.hour) + Number(morceaux.minute) / 60;
    const du = (j) => lignes.find((l) => l.jours.includes(j));
    const ici = du(jour);
    ici.tr.classList.add('aujourdhui');
    let message;
    if (maintenant >= ici.de && maintenant < ici.a) message = `Ouvert jusqu’à ${heure(ici.a)}`;
    else if (maintenant < ici.de) message = `Fermé, on ouvre à ${heure(ici.de)}`;
    else message = `Fermé, on ouvre demain à ${heure(du((jour + 1) % 7).de)}`;
    sortie.textContent = message;
    sortie.classList.toggle('ferme', !message.startsWith('Ouvert'));
    sortie.hidden = false;
  } catch {
    /* pas d'Intl : les horaires restent, sans l'état du moment */
  }
}

// --- Où le verre doit se tenir, image par image -----------------------------------------------------------------
const emplacements = $$('.emplacement[data-verre]');
const mixe = $('.etapes li:nth-child(3)');
const emplacementMinute = $('.minute__verre');
let minuteColle = true;

/** Le cadre 4:5 posé en bas d'un emplacement : le verre et ses fruits tiennent dedans (les images fixes aussi). */
function cadre(r) {
  const l = Math.min(r.width, r.height * 0.8);
  return { x: r.left + r.width / 2, bas: r.bottom, h: l * 1.25 };
}

let tenue = null; // l'emplacement où le verre se tient

function lire() {
  const L = racine.clientWidth;
  const H = innerHeight;
  const comptoir = commander.getBoundingClientRect().top; // le dessus de la barre
  // Le verre se tient au premier emplacement assez visible. Il ne voyage pas à travers le texte :
  // quand sa place s'en va, il rentre, et ressort à la suivante (voir verre.js).
  let choix = null;
  for (const el of emplacements) {
    const bande = el.closest('.bande');
    if (bande && !bande.classList.contains('choisie')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const c = cadre(r);
    // ce qu'on voit du cadre du verre, entre le haut de l'écran et la barre
    const vu = (Math.min(c.bas, comptoir) - Math.max(c.bas - c.h, 0)) / Math.min(c.h, comptoir);
    if (vu < (el === tenue ? 0.34 : 0.46)) continue;
    choix = { el, r, c };
    break;
  }
  tenue = choix?.el ?? null;
  // les fruits sautent dans le verre pendant « Pressé minute »
  let saut = 0;
  if (minuteColle) {
    // grand écran : le verre reste à côté du texte, et les fruits sautent quand « On mixe. » monte dans la page
    saut = borner((H * 0.9 - mixe.getBoundingClientRect().top) / (H * 0.5));
  } else {
    saut = borner((H * 0.74 - emplacementMinute.getBoundingClientRect().bottom) / (H * 0.42));
  }
  const commun = { saut, echelle: TAILLES[etat.taille].echelle, defile: scrollY };
  if (!choix) {
    // sans emplacement à l'écran, le verre suit : il dépasse de la barre, à droite, sans cacher le texte
    const hc = L <= 700 ? 112 : borner(H * 0.17, 120, 156);
    return { cle: 'couloir', x: L - Math.max(14, L * 0.022) - hc * 0.29, y: comptoir + hc * 0.4, h: hc, fruits: 0, ...commun };
  }
  const { el, r, c } = choix;
  const lettre = el.dataset.pose === 'lettre'; // posé pile sur le bas de l'emplacement, sans fruits autour
  return {
    cle: el.dataset.verre + (el.closest('.bande')?.dataset.parfum ?? ''),
    x: c.x,
    y: lettre ? r.bottom : c.bas - 0.13 * c.h,
    h: lettre ? Math.min(r.height * 0.94, r.width * 1.7) : 0.74 * c.h,
    fruits: Number(el.dataset.fruits ?? 0),
    ...commun,
  };
}

// le verre se tourne à la main, et saute quand on le touche
{
  let prise = null;
  for (const el of emplacements) {
    el.addEventListener('pointerdown', (e) => {
      if (!verre || (e.pointerType === 'mouse' && e.button !== 0)) return;
      prise = { x: e.clientX, id: e.pointerId, chemin: 0 };
      el.setPointerCapture?.(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (!prise || e.pointerId !== prise.id) return;
      const dx = e.clientX - prise.x;
      prise.x = e.clientX;
      prise.chemin += Math.abs(dx);
      verre?.tourner(dx * 0.011);
    });
    const lacher = (e) => {
      if (!prise || e.pointerId !== prise.id) return;
      if (e.type === 'pointerup' && prise.chemin < 6) verre?.sauter();
      prise = null;
    };
    el.addEventListener('pointerup', lacher);
    el.addEventListener('pointercancel', lacher);
  }
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse') verre?.regarder((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    },
    { passive: true },
  );
}

// --- Le mot du pied : pressé tant qu'on n'est pas arrivé, il se relâche en bas de page --------------------------
function presserMot() {
  if (reduit.matches) return;
  const reste = racine.scrollHeight - innerHeight - scrollY; // ce qu'il reste à défiler
  const t = 1 - lisse(0, innerHeight * 0.55, reste);
  mot.style.setProperty('--wdth', `${(75 + 25 * t).toFixed(1)}%`);
}

// --- Mise en route ------------------------------------------------------------------------------------------------
function redim() {
  ajusterNom();
  ajusterMot();
  minuteColle = getComputedStyle(emplacementMinute).position === 'sticky';
  situer();
  presserMot();
}
addEventListener('resize', redim);
addEventListener(
  'scroll',
  () => {
    situer();
    presserMot();
  },
  { passive: true },
);
document.fonts?.ready.then(() => {
  mesures.clear();
  redim();
});
redim();

// un parfum dans l'adresse (?parfum=kiwi) : on arrive directement dessus
{
  const voulu = new URLSearchParams(location.search).get('parfum');
  if (PARFUMS[voulu] && voulu !== etat.parfum) {
    etat.parfum = voulu;
    for (const o of onglets) o.setAttribute('aria-pressed', String(o.dataset.choisir === voulu));
    appliquer(voulu);
  } else {
    appliquer(etat.parfum);
  }
}

// Le verre en 3D : après le premier affichage, et seulement si la page est encore là.
function lancer() {
  if (navigator.connection?.saveData) return; // économie de données demandée : les images fixes suffisent
  // sans WebGL, on ne télécharge rien de plus : les images fixes restent et suivent le parfum choisi
  const essai = document.createElement('canvas');
  if (!(essai.getContext('webgl2') || essai.getContext('webgl'))) return;
  import('./verre.js')
    .then(({ creerVerre }) => creerVerre({ toile: $('.toile'), parfum: etat.parfum, lire, reduit }))
    .then((v) => {
      verre = v;
      if (v.parfum !== etat.parfum) v.changer(etat.parfum);
      racine.classList.add('vivant');
    })
    .catch((erreur) => {
      console.warn('Pulpe : le verre en 3D ne démarre pas, les images fixes restent.', erreur);
    });
}
if (document.readyState === 'complete') setTimeout(lancer, 60);
else addEventListener('load', () => setTimeout(lancer, 60), { once: true });
