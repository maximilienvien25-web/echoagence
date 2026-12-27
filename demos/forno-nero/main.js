// Forno Nero : tout le texte est dans la page ; ce fichier anime et enrichit.
// Les titres s'étirent comme une pâte : on ne touche jamais qu'à l'axe de largeur de la police (62 à 125).

const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
const etroit = matchMedia('(max-width: 760px)');
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const SERRE = 62;
const LARGE = 125;

/* ---------- Les titres de section : serrés à l'entrée, ouverts en montant dans l'écran ---------- */

function etirer() {
  const titres = [...document.querySelectorAll('[data-etire]')].map((el) => ({ el, w: SERRE, cible: LARGE }));
  if (reduit || !titres.length) return;
  const lireCibles = () => {
    for (const t of titres) t.cible = parseFloat(getComputedStyle(t.el).getPropertyValue('--cible')) || LARGE;
  };
  lireCibles();
  let demande = 0;
  const image = () => {
    demande = 0;
    const h = innerHeight;
    const bas = document.documentElement.scrollHeight - scrollY; // distance du haut de l'écran au bas de la page
    let encore = false;
    for (const t of titres) {
      const r = t.el.getBoundingClientRect();
      if (r.top > h + 200 && t.w === SERRE) continue;
      // de 0 (le titre entre par le bas) à 1 (il a monté de 60 % de l'écran, ou la page est au bout)
      const course = Math.max(80, Math.min(h * 0.6, bas - r.top - 12));
      const p = borne((h - r.top) / course);
      const voulu = SERRE + (t.cible - SERRE) * (1 - (1 - p) ** 2);
      const ecart = voulu - t.w;
      if (Math.abs(ecart) < 0.08) t.w = voulu;
      else {
        t.w += ecart * 0.15;
        encore = true;
      }
      t.el.style.setProperty('--w', t.w.toFixed(2));
    }
    if (encore) demander();
  };
  const demander = () => (demande ||= requestAnimationFrame(image));
  addEventListener('scroll', demander, { passive: true });
  addEventListener('resize', () => (lireCibles(), demander()));
  document.fonts?.ready.then(demander);
  image();
}

/* ---------- Le nom du héros : chaque lettre a sa largeur, on tire dessus avec le curseur ou le doigt ---------- */

function nom() {
  const titre = document.querySelector('[data-nom]');
  const heros = document.querySelector('[data-heros]');
  if (!titre || !heros) return;
  const mots = [...titre.querySelectorAll('.nom__mot')];
  titre.setAttribute('aria-label', titre.textContent.replace(/\s+/g, ' ').trim());
  const lettres = [];
  mots.forEach((mot, m) => {
    const texte = mot.textContent;
    mot.textContent = '';
    mot.setAttribute('aria-hidden', 'true');
    for (const signe of texte) {
      const el = document.createElement('span');
      el.className = 'nom__lettre';
      el.textContent = signe;
      mot.append(el);
      lettres.push({ el, mot: m, w: SERRE, v: 0, voulu: SERRE, depart: 0 });
    }
  });
  const poser = (l) => (l.el.style.fontVariationSettings = `"wdth" ${l.w.toFixed(2)}, "wght" 900`);

  // Largeur moyenne de chaque ligne : sur ordinateur une seule ligne à 100 ; au téléphone deux lignes de même
  // largeur (« Forno » à 85, « Nero » à 108,5 : cinq lettres serrées font la longueur de quatre lettres ouvertes).
  const moyenne = (l) => (etroit.matches ? (l.mot === 0 ? 85 : 108.5) : 100);
  const groupes = () => (etroit.matches ? mots.map((_, m) => lettres.filter((l) => l.mot === m)) : [lettres]);

  if (reduit) {
    for (const l of lettres) (l.w = moyenne(l)), poser(l);
    return;
  }

  let px = null; // où l'on tire (abscisse), ou rien
  let ouvert = false;
  let demande = 0;
  let visible = true;
  const image = (t) => {
    demande = 0;
    if (!visible) return;
    const centres = px === null ? null : lettres.map((l) => { const r = l.el.getBoundingClientRect(); return r.left + r.width / 2; });
    const portee = (etroit.matches ? 0.3 : 0.17) * heros.clientWidth;
    lettres.forEach((l) => (l.voulu = ouvert && t >= l.depart ? moyenne(l) : SERRE));
    if (centres && ouvert) {
      for (const g of groupes()) {
        const poids = g.map((l) => Math.exp(-(((centres[lettres.indexOf(l)] - px) / portee) ** 2)));
        const milieu = poids.reduce((a, b) => a + b, 0) / poids.length;
        g.forEach((l, i) => (l.voulu = borne(moyenne(l) + 78 * (poids[i] - milieu), SERRE, LARGE)));
      }
    }
    let encore = !ouvert;
    for (const l of lettres) {
      // un ressort : la lettre dépasse un peu, puis revient
      l.v = (l.v + (l.voulu - l.w) * 0.085) * 0.8;
      l.w = borne(l.w + l.v, SERRE - 4, LARGE);
      if (Math.abs(l.v) > 0.02 || Math.abs(l.voulu - l.w) > 0.05 || t < l.depart) encore = true;
      else l.w = l.voulu;
      poser(l);
    }
    if (encore || px !== null) demander();
  };
  const demander = () => (demande ||= requestAnimationFrame(image));

  for (const l of lettres) poser(l);
  // l'arrivée : le nom s'ouvre depuis son milieu, une fois la police là
  const ouvrir = () => {
    const t0 = performance.now() + 120;
    const milieu = (lettres.length - 1) / 2;
    lettres.forEach((l, i) => (l.depart = t0 + Math.abs(i - milieu) * 55));
    ouvert = true;
    demander();
  };
  (document.fonts?.ready ?? Promise.resolve()).then(ouvrir);

  heros.addEventListener('pointermove', (e) => ((px = e.clientX), demander()));
  heros.addEventListener('pointerdown', (e) => ((px = e.clientX), demander()));
  const lacher = () => ((px = null), demander());
  heros.addEventListener('pointerleave', lacher);
  heros.addEventListener('pointercancel', lacher);
  heros.addEventListener('pointerup', (e) => e.pointerType !== 'mouse' && lacher());
  etroit.addEventListener('change', demander);
  new IntersectionObserver(([e]) => ((visible = e.isIntersecting), visible && demander())).observe(heros);
}

/* ---------- Le film du four : chargé après le premier affichage, en pause hors de l'écran ---------- */

function film() {
  const video = document.querySelector('[data-film]');
  if (!video || reduit) return;
  let vu = true;
  const jouer = () => vu && !document.hidden && video.play().catch(() => {});
  video.addEventListener('playing', () => video.classList.add('joue'), { once: true });
  const lancer = () => {
    video.preload = 'auto';
    new IntersectionObserver(([e]) => ((vu = e.isIntersecting), vu ? jouer() : video.pause()), { threshold: 0.05 }).observe(video);
    document.addEventListener('visibilitychange', () => (document.hidden ? video.pause() : jouer()));
  };
  if (document.readyState === 'complete') lancer();
  else addEventListener('load', lancer, { once: true });
}

/* ---------- La pâte : le compteur d'heures suit la lecture, et s'élargit à mesure que la pâte lève ---------- */

function pate() {
  const corps = document.querySelector('[data-pate]');
  const chiffre = corps?.querySelector('[data-compteur]');
  if (!corps || !chiffre) return;
  const boite = chiffre.closest('.compteur__heure');
  const etapes = [...corps.querySelectorAll('.etape')].map((el) => ({ el, heure: Number(el.dataset.heure) }));
  const fin = etapes.at(-1).heure;
  const ecrire = (h) => {
    chiffre.textContent = String(Math.round(h));
    boite.style.setProperty('--w', (SERRE + (LARGE - SERRE) * (h / fin)).toFixed(2));
  };
  const lue = () => {
    const ligne = innerHeight * 0.56;
    const hauts = etapes.map((e) => e.el.getBoundingClientRect().top);
    if (ligne <= hauts[0]) return 0;
    for (let i = 0; i < etapes.length - 1; i++) {
      if (ligne < hauts[i + 1]) {
        // l'heure reste celle de l'étape qu'on lit, puis court vers la suivante sur la fin
        const t = borne(((ligne - hauts[i]) / (hauts[i + 1] - hauts[i]) - 0.5) / 0.5);
        return etapes[i].heure + (etapes[i + 1].heure - etapes[i].heure) * t * t * (3 - 2 * t);
      }
    }
    return fin;
  };
  if (reduit) {
    const maj = () => ecrire(lue());
    addEventListener('scroll', maj, { passive: true });
    return maj();
  }
  let h = lue();
  let demande = 0;
  const image = () => {
    demande = 0;
    const voulu = lue();
    if (Math.abs(voulu - h) < 0.05) h = voulu;
    else {
      h += (voulu - h) * 0.16;
      demander();
    }
    ecrire(h);
  };
  const demander = () => (demande ||= requestAnimationFrame(image));
  addEventListener('scroll', demander, { passive: true });
  addEventListener('resize', demander);
  ecrire(h);
}

/* ---------- La margherita : cinq repères, un seul ouvert ; la pizza 3D arrive après le premier affichage ---------- */

function margherita() {
  const section = document.querySelector('[data-margherita]');
  const liste = section?.querySelector('[data-reperes]');
  const scene = section?.querySelector('[data-scene]');
  if (!liste || !scene) return;
  const reperes = [...liste.querySelectorAll('.repere')];
  let actif = -1;
  let pizza = null;

  const puces = document.createElement('div');
  puces.className = 'puces';
  puces.setAttribute('role', 'group');
  puces.setAttribute('aria-label', 'Passer d’un ingrédient à l’autre');

  const boutons = reperes.map((li, i) => {
    const titre = li.querySelector('.repere__nom');
    const texte = li.querySelector('.repere__texte');
    texte.id = `repere-${i}`;
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.textContent = titre.textContent;
    bouton.setAttribute('aria-controls', texte.id);
    bouton.addEventListener('click', () => choisir(i));
    titre.textContent = '';
    titre.append(bouton);
    const puce = document.createElement('button');
    puce.type = 'button';
    puce.setAttribute('aria-label', bouton.textContent);
    puce.addEventListener('click', () => choisir(i));
    puces.append(puce);
    return { bouton, puce };
  });
  liste.after(puces);

  // allumer : le repère i s'ouvre (appelé aussi par la pizza quand un repère passe devant)
  const allumer = (i) => {
    if (i === actif) return;
    actif = i;
    reperes.forEach((li, k) => {
      li.classList.toggle('est-actif', k === i);
      boutons[k].bouton.setAttribute('aria-expanded', String(k === i));
      boutons[k].puce.setAttribute('aria-pressed', String(k === i));
    });
    pizza?.marquer(i);
  };
  // choisir : le visiteur demande un repère, la pizza tourne jusqu'à lui
  const choisir = (i) => {
    allumer(i);
    pizza?.viser(i);
  };
  allumer(0);

  // three.js et l'objet ne se chargent qu'une fois la page affichée ; sans WebGL, l'image fixe reste.
  const charger = async () => {
    try {
      const { monter } = await import('./pizza.js');
      pizza = await monter({
        hote: scene,
        reperes: reperes.map((li) => ({ x: Number(li.dataset.x), z: Number(li.dataset.z) })),
        surPassage: allumer,
        surChoix: choisir,
        reduit,
      });
      pizza.marquer(actif);
    } catch (erreur) {
      section.classList.add('sans-3d');
      const aide = section.querySelector('[data-aide]');
      if (aide) aide.hidden = true;
    }
  };
  const apres = () => ('requestIdleCallback' in window ? requestIdleCallback(charger, { timeout: 1500 }) : setTimeout(charger, 300));
  if (document.readyState === 'complete') apres();
  else addEventListener('load', apres, { once: true });
}

/* ---------- La carte : la photo de la pizza survolée suit le curseur ; au doigt, le nom s'étire ---------- */

function carte() {
  const liste = document.querySelector('[data-pizzas]');
  const suiveuse = document.querySelector('[data-suiveuse]');
  if (!liste || !suiveuse) return;
  const image = suiveuse.querySelector('img');
  const adresse = (plat) => `/demos/forno-nero/img/${plat.dataset.photo}.webp`;

  liste.addEventListener('pointerdown', (e) => {
    const plat = e.target.closest('.plat');
    if (!plat || e.pointerType === 'mouse') return;
    plat.classList.add('est-touche');
    setTimeout(() => plat.classList.remove('est-touche'), 900);
  });

  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  // les huit photos se chargent quand la carte approche
  new IntersectionObserver(
    ([e], guetteur) => {
      if (!e.isIntersecting) return;
      guetteur.disconnect();
      for (const plat of liste.querySelectorAll('.plat')) new Image().src = adresse(plat);
    },
    { rootMargin: '900px 0px' },
  ).observe(liste);

  let courant = null;
  let x = 0, y = 0, cx = 0, cy = 0, tourne = 0, demande = 0;
  const placer = () => {
    demande = 0;
    const l = suiveuse.offsetWidth, h = suiveuse.offsetHeight;
    // à droite du curseur, à gauche s'il n'y a plus la place
    const vx = cx + 30 + l > innerWidth - 12 ? cx - 30 - l : cx + 30;
    const vy = borne(cy - h * 0.55, 76, innerHeight - h - 12);
    const dx = vx - x;
    x += reduit ? dx : dx * 0.16;
    y += reduit ? vy - y : (vy - y) * 0.16;
    tourne += (borne(dx * 0.035, -7, 7) - tourne) * 0.2;
    suiveuse.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${reduit ? 0 : tourne.toFixed(2)}deg)`;
    if (courant && (Math.abs(dx) > 0.3 || Math.abs(vy - y) > 0.3 || Math.abs(tourne) > 0.05)) demander();
  };
  const demander = () => (demande ||= requestAnimationFrame(placer));
  const cacher = () => {
    courant = null;
    suiveuse.classList.remove('est-la');
  };
  liste.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    cx = e.clientX;
    cy = e.clientY;
    const plat = e.target.closest('.plat');
    if (plat && plat !== courant) {
      if (!courant) {
        // elle apparaît sur place, sans traverser l'écran
        x = cx + 30;
        y = cy - suiveuse.offsetHeight * 0.55;
      }
      courant = plat;
      image.src = adresse(plat);
      image.style.objectPosition = plat.dataset.cadre ?? '';
      suiveuse.classList.add('est-la');
    }
    demander();
  });
  liste.addEventListener('pointerleave', cacher);
  addEventListener('scroll', () => courant && cacher(), { passive: true });
}

/* ---------- Le bon de commande : il compte, il vérifie, il n'envoie rien (et il le dit) ---------- */

function bon() {
  const formulaire = document.querySelector('[data-bon]');
  if (!formulaire) return;
  const total = formulaire.querySelector('[data-total]');
  const retour = formulaire.querySelector('[data-retour]');
  const quantites = [...formulaire.querySelectorAll('.bon__pizzas input')];
  const euros = (n) => `${String(n).replace('.', ',')}\u00a0€`;
  const compte = () => quantites.reduce((a, q) => ({ n: a.n + (+q.value || 0), prix: a.prix + (+q.value || 0) * +q.dataset.prix }), { n: 0, prix: 0 });
  const maj = () => {
    for (const q of quantites) q.closest('li').classList.toggle('a-du-monde', +q.value > 0);
    total.textContent = euros(compte().prix);
  };
  const dire = (texte, fort = '') => {
    retour.textContent = '';
    if (fort) {
      const b = document.createElement('strong');
      b.textContent = fort;
      retour.append(b, ' ');
    }
    retour.append(texte);
    retour.classList.add('est-dit');
  };

  for (const q of quantites) {
    const nom = formulaire.querySelector(`label[for="${q.id}"]`).textContent;
    const pas = document.createElement('span');
    pas.className = 'pas';
    const bouton = (signe, d, mot) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = signe;
      b.setAttribute('aria-label', `${nom} : une de ${mot}`);
      b.addEventListener('click', () => {
        q.value = String(borne((+q.value || 0) + d, +q.min, +q.max));
        maj();
      });
      return b;
    };
    q.before(pas);
    pas.append(bouton('−', -1, 'moins'), q, bouton('+', 1, 'plus'));
    q.addEventListener('input', maj);
  }
  maj();

  formulaire.addEventListener('submit', (e) => {
    e.preventDefault();
    const { n, prix } = compte();
    const prenom = formulaire.elements.prenom;
    const tel = formulaire.elements.tel;
    prenom.setAttribute('aria-invalid', String(!prenom.value.trim()));
    tel.setAttribute('aria-invalid', String(tel.value.replace(/\D/g, '').length < 10));
    if (!n) {
      dire('Ajoutez au moins une pizza avec les boutons +.');
      return formulaire.querySelector('.pas button:last-child')?.focus();
    }
    if (prenom.getAttribute('aria-invalid') === 'true') {
      dire('Il manque votre prénom : c’est lui qu’on crie au comptoir.');
      return prenom.focus();
    }
    if (tel.getAttribute('aria-invalid') === 'true') {
      dire('Il manque un numéro de téléphone à dix chiffres, au cas où.');
      return tel.focus();
    }
    const heure = formulaire.elements.heure.value;
    const quand = heure ? `à ${heure}` : 'dans un quart d’heure';
    dire(
      `En vrai, ${prenom.value.trim()}, ${n === 1 ? 'votre pizza vous attendrait' : `vos ${n} pizzas vous attendraient`} au comptoir ${quand}, pour ${euros(prix)}.`,
      'Démonstration : rien n’a été envoyé.',
    );
  });
}

/* ---------- Les horaires : le four est-il allumé, là, maintenant (heure de Nice) ? ---------- */

function horaires() {
  const SOIR = [19 * 60, 22 * 60 + 30];
  const SOIR_TARD = [19 * 60, 23 * 60];
  const MIDI = [12 * 60, 14 * 60 + 30];
  // dimanche = 0
  const PLAGES = [[MIDI, SOIR], [], [SOIR], [SOIR], [SOIR], [SOIR_TARD], [MIDI, SOIR_TARD]];
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const dire = (m) => (m === 720 ? 'midi' : `${Math.floor(m / 60)}\u00a0h${m % 60 ? `\u00a0${String(m % 60).padStart(2, '0')}` : ''}`);

  let jour, minutes;
  try {
    const morceaux = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    const lu = Object.fromEntries(morceaux.map((m) => [m.type, m.value]));
    jour = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(lu.weekday);
    minutes = (Number(lu.hour) % 24) * 60 + Number(lu.minute);
  } catch {
    return;
  }
  if (jour < 0 || Number.isNaN(minutes)) return;

  let long, court, ouvert = false;
  const enCours = PLAGES[jour].find(([a, b]) => minutes >= a && minutes < b);
  const aVenir = PLAGES[jour].find(([a]) => minutes < a);
  if (enCours) {
    ouvert = true;
    long = `Le four est allumé. On enfourne jusqu’à ${dire(enCours[1])}.`;
    court = `Ouvert jusqu’à ${dire(enCours[1])}`;
  } else if (aVenir) {
    long = `Four éteint pour l’instant. On rallume ${aVenir[0] === 720 ? 'à midi' : `ce soir à ${dire(aVenir[0])}`}.`;
    court = `Ouvre à ${dire(aVenir[0])}`;
  } else {
    let k = 1;
    while (!PLAGES[(jour + k) % 7].length) k++;
    const debut = PLAGES[(jour + k) % 7][0][0];
    const quand = k === 1 ? 'demain' : JOURS[(jour + k) % 7];
    long = `Four éteint${jour === 1 ? ' le lundi' : ''}. On rallume ${quand} à ${dire(debut)}.`;
    court = `Ouvre ${quand} à ${dire(debut)}`;
  }
  for (const [selecteur, texte] of [['[data-etat]', long], ['[data-etat-court]', court]]) {
    const el = document.querySelector(selecteur);
    if (!el) continue;
    el.textContent = texte;
    el.classList.toggle('est-ouvert', ouvert);
  }
  document.querySelector(`.horaires tr[data-jours~="${jour}"]`)?.classList.add('est-aujourdhui');
}

/* ---------- Le menu : la section qu'on lit est marquée ---------- */

function menu() {
  const liens = [...document.querySelectorAll('.entete__nav a')];
  const sections = liens.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if (!sections.length) return;
  const guetteur = new IntersectionObserver(
    (entrees) => {
      for (const e of entrees) {
        if (!e.isIntersecting) continue;
        for (const a of liens) a.toggleAttribute('aria-current', false);
        liens.find((a) => a.getAttribute('href') === `#${e.target.id}`)?.setAttribute('aria-current', 'true');
      }
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  for (const s of sections) guetteur.observe(s);
}

for (const fonction of [etirer, nom, film, pate, margherita, carte, bon, horaires, menu]) {
  try {
    fonction();
  } catch (erreur) {
    console.error(erreur);
  }
}
