// « Monte ton bun » : le burger dessiné qu'on monte étage par étage. Chaque choix du formulaire fait tomber son
// ingrédient sur la pile (gravité, rebond, écrasement), ce qui est au-dessus saute pour lui faire de la place, la pile
// penche quand elle devient trop haute. Le prix et le nom se recalculent à chaque choix.
// Sans mouvement (« animations réduites ») : la pile est redessinée d'un coup, à sa place.
import { burgerFixe, euros, lireRecette, LIBELLES, nom, pile, prix, PRIX } from './bun.js';

const NS = 'http://www.w3.org/2000/svg';
const GRAVITE = 2800; // en unités du dessin par seconde carrée
const DEPART = 470; // au-dessus du cadre : ce qui tombe arrive par le haut
const SEUIL_PENCHE = 232; // au-delà de cette hauteur, la pile penche

export function monter({ reduit }) {
  const formulaire = document.getElementById('atelier');
  if (!formulaire) return;
  const planche = formulaire.querySelector('.planche');
  const groupe = formulaire.querySelector('[data-pile]');
  const sortieNom = formulaire.querySelector('[data-nom]');
  const sortiePrix = formulaire.querySelector('[data-prix]');
  const pastille = formulaire.querySelector('.planche__prix');
  const prixBouton = formulaire.querySelector('[data-prix-bouton]');
  const ticket = document.getElementById('ticket');

  let etages = []; // la pile, de bas en haut
  let sortants = []; // ce qui s'en va
  const penche = { x: 0, v: 0, cible: 0 }; // en degrés
  let hauteur = 0;
  let boucle = 0;
  let avant = 0;
  let aRejouer = !reduit; // la pile retombe en entier la première fois qu'on arrive dessus
  let enVue = false;

  const lire = () => {
    const d = new FormData(formulaire);
    return { steaks: Number(d.get('steaks')), fromage: d.get('fromage'), garnitures: d.getAll('garnitures'), sauce: d.get('sauce') };
  };

  function creer(e) {
    const el = document.createElementNS(NS, 'g');
    el.innerHTML = e.svg;
    return { cle: e.cle, ep: e.ep, el, h: 0, v: 0, cible: 0, attente: 0, s: 0, sv: 0 };
  }

  function placer(e) {
    const m = e.h + e.ep / 2;
    const f = hauteur ? Math.min(1.3, m / hauteur) : 0;
    const a = penche.x * f;
    const x = ((penche.x * Math.PI) / 180) * m * f * 0.5;
    const s = Math.max(-0.25, Math.min(0.4, e.s));
    e.el.setAttribute('transform', `translate(${x.toFixed(2)} ${(-e.h).toFixed(2)}) rotate(${a.toFixed(2)}) scale(${(1 + s * 0.4).toFixed(3)} ${(1 - s).toFixed(3)})`);
  }

  /** La recette change : on compare l'ancienne pile à la nouvelle. `tout` : on vide et tout retombe, étage par étage. */
  function maj(recette, { tout = false, anime = !reduit } = {}) {
    const nouvelle = pile(recette);
    const anciens = new Map(etages.map((e) => [e.cle, e]));
    const neufs = nouvelle.filter((e) => !anciens.has(e.cle)).length;
    if (neufs > 2) tout = true; // trop de choses d'un coup : on reconstruit, c'est plus lisible

    const suite = [];
    let h = 0;
    let rangNeuf = 0;
    let rangSaut = 0;
    let dessous = false; // vrai dès qu'un étage neuf est passé : ce qui suit doit sauter
    for (const n of nouvelle) {
      let e = tout ? null : anciens.get(n.cle);
      if (e) {
        anciens.delete(n.cle);
        e.cible = h;
        if (anime && dessous) {
          e.h = Math.max(e.h, h);
          e.v = Math.max(e.v, 540 + 70 * rangSaut++);
        }
      } else {
        e = creer(n);
        e.cible = h;
        if (anime) {
          e.h = DEPART;
          e.v = -700;
          e.attente = rangNeuf++ * (tout ? 0.07 : 0.09);
          dessous = true;
        }
      }
      if (!anime) Object.assign(e, { h, v: 0, attente: 0, s: 0, sv: 0 });
      suite.push(e);
      h += n.ep;
    }
    hauteur = h;
    penche.cible = h > SEUIL_PENCHE ? Math.min(7, (h - SEUIL_PENCHE) * 0.085) : 0;

    // ce qui n'est plus dans la recette s'en va sur le côté
    const partis = tout ? etages : [...anciens.values()];
    partis.forEach((e, i) => {
      if (!anime) return e.el.remove();
      sortants.push({ ...e, t: 0, x: 0, vx: (i % 2 ? -1 : 1) * (520 + Math.random() * 260), v: 380 + Math.random() * 200, tour: (Math.random() - 0.5) * 500, a: 0 });
    });

    etages = suite;
    groupe.append(...etages.map((e) => e.el), ...sortants.map((e) => e.el));
    if (anime) {
      aRejouer = false;
      etages.forEach(placer);
      reveiller();
    } else {
      penche.x = penche.cible;
      penche.v = 0;
      etages.forEach(placer);
    }

    // le nom, le prix
    const total = euros(prix(recette)).replace(',00', '');
    sortieNom.textContent = nom(recette).nom;
    if (sortiePrix.textContent !== total) {
      sortiePrix.textContent = total;
      prixBouton.textContent = total;
      if (anime) {
        pastille.classList.remove('saute');
        void pastille.offsetWidth;
        pastille.classList.add('saute');
      }
    }
  }

  function choc(i, force) {
    const e = etages[i];
    e.sv += force * 0.0024;
    for (let k = i - 1, part = 0.6; k >= 0 && part > 0.1; k--, part *= 0.6) etages[k].sv += force * 0.0018 * part;
    penche.v += (Math.random() < 0.5 ? -1 : 1) * force * 0.00005 * hauteur;
  }

  /** Un pas de physique. Rend vrai tant que quelque chose bouge encore. */
  function pas(dt) {
    let actif = false;

    etages.forEach((e, i) => {
      if (e.attente > 0) {
        e.attente -= dt;
        actif = true;
      } else if (e.h !== e.cible || e.v !== 0) {
        e.v -= GRAVITE * dt;
        e.h += e.v * dt;
        if (e.h <= e.cible) {
          const force = -e.v;
          e.h = e.cible;
          if (force > 170) {
            e.v = force * 0.3;
            choc(i, force);
          } else {
            e.v = 0;
          }
        }
        actif = true;
      }
      // l'écrasement : un ressort court
      e.sv += (-430 * e.s - 24 * e.sv) * dt;
      e.s += e.sv * dt;
      if (Math.abs(e.s) > 0.002 || Math.abs(e.sv) > 0.02) actif = true;
      else e.s = e.sv = 0;
    });

    // la pile penche, et se balance à chaque choc
    penche.v += (-55 * (penche.x - penche.cible) - 6.5 * penche.v) * dt;
    penche.x += penche.v * dt;
    if (Math.abs(penche.x - penche.cible) > 0.01 || Math.abs(penche.v) > 0.05) actif = true;

    sortants.forEach((e) => {
      e.t += dt;
      e.v -= GRAVITE * 0.6 * dt;
      e.h += e.v * dt;
      e.x += e.vx * dt;
      e.a += e.tour * dt;
    });
    return actif;
  }

  function image(t) {
    boucle = 0;
    // le temps vrai, découpé en petits pas : une image qui traîne ne met pas la chute au ralenti
    let reste = Math.min(0.12, (t - avant) / 1000 || 1 / 60);
    avant = t;
    let actif = false;
    while (reste > 0) {
      actif = pas(Math.min(1 / 120, reste));
      reste -= 1 / 120;
    }

    etages.forEach(placer);

    sortants = sortants.filter((e) => {
      const k = 1 - e.t / 0.34;
      if (k <= 0) {
        e.el.remove();
        return false;
      }
      e.el.setAttribute('transform', `translate(${e.x.toFixed(1)} ${(-e.h - e.ep / 2).toFixed(1)}) rotate(${e.a.toFixed(1)}) scale(${k.toFixed(3)}) translate(0 ${e.ep / 2})`);
      return true;
    });

    if (actif || sortants.length) reveiller();
  }

  function reveiller() {
    if (boucle) return;
    avant = performance.now();
    boucle = requestAnimationFrame(image);
  }

  // ——— le formulaire ———
  formulaire.addEventListener('change', (e) => {
    if (e.target.name === 'service' || e.target.name === 'prenom') return;
    maj(lire());
  });

  function imposer(recette) {
    formulaire.elements.steaks.value = String(recette.steaks);
    formulaire.elements.fromage.value = recette.fromage;
    formulaire.elements.sauce.value = recette.sauce;
    formulaire.querySelectorAll('[name="garnitures"]').forEach((c) => (c.checked = recette.garnitures.includes(c.value)));
  }

  formulaire.querySelector('.atelier__raz').addEventListener('click', () => {
    imposer({ steaks: 1, fromage: 'sans', garnitures: [], sauce: 'maison' });
    maj(lire());
  });

  // la pile retombe en entier quand on arrive dessus (une fois), et quand on vient de la carte avec un burger à modifier
  new IntersectionObserver(
    ([e]) => {
      enVue = e.isIntersecting;
      if (enVue && aRejouer) {
        aRejouer = false;
        maj(lire(), { tout: true });
      }
    },
    { threshold: 0.55 },
  ).observe(planche);

  document.querySelectorAll('a[data-recette]').forEach((lien) =>
    lien.addEventListener('click', () => {
      imposer(lireRecette(lien.dataset.recette));
      if (reduit || enVue) return maj(lire(), { tout: true });
      maj(lire(), { anime: false });
      aRejouer = true;
    }),
  );

  // ——— commander : un ticket, et rien ne part ———
  formulaire.addEventListener('submit', (e) => {
    e.preventDefault();
    const r = lire();
    const d = new FormData(formulaire);
    const titre = nom(r).nom;
    const offert = (n) => (n ? `+\u00a0${euros(n)}` : 'offert');
    const lignes = [
      [LIBELLES.steaks[r.steaks], euros(PRIX.steaks[r.steaks])],
      [LIBELLES.fromage[r.fromage], r.fromage === 'sans' ? '' : offert(PRIX.fromage[r.fromage])],
      ...r.garnitures.map((g) => [LIBELLES.garnitures[g], offert(PRIX.garnitures[g])]),
      [LIBELLES.sauce[r.sauce], 'offerte'],
    ];
    ticket.querySelector('[data-ticket-dessin]').innerHTML = burgerFixe(r);
    ticket.querySelector('[data-ticket-nom]').textContent = titre;
    ticket.querySelector('[data-ticket-lignes]').replaceChildren(
      ...lignes.map(([a, b]) => {
        const li = document.createElement('li');
        const g = document.createElement('span');
        const p = document.createElement('span');
        g.textContent = a;
        p.textContent = b;
        li.append(g, p);
        return li;
      }),
    );
    ticket.querySelector('[data-ticket-total]').textContent = euros(prix(r));
    const prenom = String(d.get('prenom') || '').trim();
    const service = d.get('service');
    ticket.querySelector('[data-ticket-pour]').textContent = prenom
      ? `Pour ${prenom}, ${service}. On aurait crié ton prénom très fort.`
      : `${service[0].toUpperCase()}${service.slice(1)}. Sans prénom, on aurait crié « le suivant ».`;
    if (ticket.showModal) ticket.showModal();
    else ticket.setAttribute('open', '');
  });
  // un clic à côté du papier ferme le ticket
  ticket.addEventListener('click', (e) => e.target === ticket && ticket.close());

  // au départ : la pile en place si rien ne doit bouger ; sinon le plateau attend, et tout tombe à l'arrivée
  if (reduit) maj(lire(), { anime: false });
}
