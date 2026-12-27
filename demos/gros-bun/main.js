// Gros Bun : tout le texte est dans la page ; ce fichier dessine les burgers de la carte, dit si c'est ouvert,
// fait vivre les bandes, la plaque du smash et « Monte ton bun », puis charge le burger 3D une fois la page affichée.
import { burgerFixe, lireRecette } from './bun.js';
import { monter } from './monte.js';

const racine = document.documentElement;
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
const borner = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const entre = (a, b, x) => borner((x - a) / (b - a));

// ——— la carte : chaque burger est dessiné d'après sa recette, avec les mêmes étages que « Monte ton bun » ———
document.querySelectorAll('[data-dessin]').forEach((el) => {
  el.innerHTML = burgerFixe(lireRecette(el.dataset.dessin));
});

// ——— les horaires du jour (heure de Lille, où que soit le visiteur) ———
const HORAIRES = {
  0: [[12, 15], [19, 22]],
  1: null,
  2: [[12, 14.5], [19, 22.5]],
  3: [[12, 14.5], [19, 22.5]],
  4: [[12, 14.5], [19, 22.5]],
  5: [[12, 14.5], [19, 23.5]],
  6: [[12, 15], [19, 23.5]],
};
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const heure = (h) => `${Math.floor(h)}\u00a0h${h % 1 ? '\u00a030' : ''}`;

function horairesDuJour() {
  const sortie = document.querySelector('[data-horaires-jour]');
  if (!sortie) return;
  let jour;
  let maintenant;
  try {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
        .formatToParts(new Date())
        .map((x) => [x.type, x.value]),
    );
    jour = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
    maintenant = Number(p.hour) + Number(p.minute) / 60;
  } catch {
    const d = new Date();
    jour = d.getDay();
    maintenant = d.getHours() + d.getMinutes() / 60;
  }
  const services = HORAIRES[jour];
  const nomJour = JOURS[jour][0].toUpperCase() + JOURS[jour].slice(1);
  let etat;
  if (!services) etat = 'Fermé. On dort.';
  else if (services.some(([a, b]) => maintenant >= a && maintenant < b)) etat = 'C’est ouvert, là, maintenant.';
  else if (maintenant < services[0][0]) etat = `Ça ouvre à ${heure(services[0][0])}.`;
  else if (maintenant < services[1][0]) etat = `Ça rouvre à ${heure(services[1][0])}.`;
  else etat = 'Fermé pour ce soir.';
  const plages = services ? services.map(([a, b]) => `${heure(a)} – ${heure(b)}`).join(', ') : '';
  sortie.textContent = services ? `${nomJour}\u00a0: ${plages}` : `${nomJour}\u00a0:`;
  const b = document.createElement('b');
  b.textContent = etat;
  sortie.append(' ', b);

  const ligne = document.querySelector(`.horaires [data-jour="${jour}"]`);
  if (ligne) {
    ligne.classList.add('est-aujourdhui');
    const marque = document.createElement('span');
    marque.className = 'horaires__auj';
    marque.textContent = 'aujourd’hui';
    ligne.querySelector('th').append(marque);
  }
}
horairesDuJour();

// ——— l'en-tête prend son fond une fois le héros passé ; la barre du pouce s'efface pendant qu'on monte son bun ———
const heros = document.querySelector('.heros');
new IntersectionObserver(([e]) => racine.classList.toggle('apres-heros', !e.isIntersecting), { rootMargin: '-90px 0px 0px' }).observe(heros);
const atelier = document.getElementById('atelier');
new IntersectionObserver(([e]) => racine.classList.toggle('dans-monte', e.isIntersecting), { rootMargin: '-45% 0px -45%' }).observe(atelier);

monter({ reduit });

// ——— les bandes accélèrent quand on défile ———
if (!reduit) {
  const pistes = [...document.querySelectorAll('.bande__piste')].map((p) => p.getAnimations()[0]).filter(Boolean);
  let dernier = window.scrollY;
  let elan = 0;
  let enCours = 0;
  const freiner = () => {
    enCours = 0;
    elan *= 0.9;
    pistes.forEach((a) => (a.playbackRate = 1 + elan));
    if (elan > 0.02) enCours = requestAnimationFrame(freiner);
    else pistes.forEach((a) => (a.playbackRate = 1));
  };
  if (pistes.length) {
    window.addEventListener(
      'scroll',
      () => {
        const y = window.scrollY;
        elan = Math.min(7, elan + Math.abs(y - dernier) * 0.02);
        dernier = y;
        if (!enCours) enCours = requestAnimationFrame(freiner);
      },
      { passive: true },
    );
  }
}

// ——— le smash : la presse descend et la boule s'écrase à mesure qu'on lit les quatre temps ———
{
  const corps = document.querySelector('[data-smash]');
  const liste = corps.querySelector('.temps');
  const temps = [...liste.children];
  const viande = corps.querySelector('[data-viande]');
  const presse = corps.querySelector('[data-presse]');
  const vapeur = corps.querySelector('[data-vapeur]');
  const croute = corps.querySelector('[data-croute]');
  const melange = (a, b, t) => a + (b - a) * t;
  const teinte = (t) => {
    // du cru (rouge) au cuit (brun)
    const cru = [201, 71, 59];
    const cuit = [92, 46, 23];
    return `rgb(${cru.map((c, i) => Math.round(melange(c, cuit[i], t))).join(' ')})`;
  };
  let attendu = 0;

  function dessiner() {
    attendu = 0;
    const r = liste.getBoundingClientRect();
    const repere = window.innerHeight * 0.62;
    const p = borner((repere - r.top) / r.height);
    // quel temps est en train d'être lu
    let ici = 0;
    temps.forEach((li, i) => {
      if (li.getBoundingClientRect().top < repere) ici = i;
    });
    temps.forEach((li, i) => li.classList.toggle('est-la', i === ici));

    const pose = entre(0, 0.16, p); // la boule arrive sur la plaque
    const descend = entre(0.3, 0.5, p); // la presse descend jusqu'à elle
    const ecrase = entre(0.5, 0.72, p); // elle l'écrase
    const leve = entre(0.78, 0.95, p); // elle remonte, la croûte se fait
    const rx = melange(42, 128, ecrase);
    const ry = melange(42, 11, ecrase);
    const bas = melange(150, 200, pose);
    viande.setAttribute('rx', rx.toFixed(1));
    viande.setAttribute('ry', ry.toFixed(1));
    viande.setAttribute('cy', (bas - ry).toFixed(1));
    viande.setAttribute('fill', teinte(leve));
    const haut = bas - ry * 2; // le dessus de la viande : la presse s'y pose
    const y = melange(melange(-130, haut - 44, descend), -130, leve);
    presse.setAttribute('transform', `translate(0 ${y.toFixed(1)})`);
    vapeur.style.opacity = p > 0.2 ? 1 : 0;
    croute.style.opacity = leve > 0.6 ? 1 : 0;
  }
  const demander = () => {
    if (!attendu) attendu = requestAnimationFrame(dessiner);
  };
  window.addEventListener('scroll', demander, { passive: true });
  window.addEventListener('resize', demander);
  dessiner();
}

// ——— le burger 3D : après le premier affichage, et seulement si WebGL répond ———
function webgl() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

async function eveillerBurger() {
  const cadre = document.querySelector('[data-burger]');
  const toile = cadre.querySelector('canvas');
  if (!webgl()) return;
  try {
    const { creerBurger } = await import('./burger3d.js');
    const burger = await creerBurger({ toile, url: '/demos/gros-bun/modeles/burger.glb', reduit });
    cadre.classList.add('est-vivant');
    burger.saluer();
    if (!reduit) {
      const touche = document.createElement('div');
      touche.className = 'heros__touche';
      touche.addEventListener('pointerdown', burger.taper);
      cadre.append(touche);
    }
    window.__burger = burger;
  } catch (erreur) {
    console.warn('Burger 3D indisponible, l’image fixe reste en place.', erreur);
  }
}

const lancer = () => (window.requestIdleCallback ? requestIdleCallback(eveillerBurger, { timeout: 1500 }) : setTimeout(eveillerBurger, 300));
if (document.readyState === 'complete') lancer();
else window.addEventListener('load', lancer, { once: true });
