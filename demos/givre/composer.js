// « Compose ton cornet » : l'état (la pile de boules, la garniture), le prix, le nom, et les trois façons de le
// montrer : le cornet en 3D (cornet.js), le cornet dessiné en SVG (sans WebGL) et la liste des boules (clavier,
// lecteurs d'écran). Les douze parfums viennent des boutons du HTML.

const PRIX = [0, 3.2, 5.4, 7.2];
const PRIX_DESSUS = 0.8;
const MAXI = 3;
const EXEMPLE = ['pistache', 'fraise', 'citron'];

const SURNOMS_TROIS = ['la Grande Plage', 'le Rocher', 'la Marée haute', 'le Vent d’ouest', 'le Coup de soleil', 'la Serviette oubliée', 'le Dernier bain', 'l’Embrun', 'le Phare', 'la Côte des Basques', 'le Sable chaud', 'la Vague de trop', 'le Parasol', 'la Sieste'];
const SURNOMS_DEUX = ['le Tandem', 'l’Aller-retour', 'la Marée basse', 'le Front de mer', 'le Maillot mouillé', 'la Digue', 'le Ricochet'];
const SURNOMS_UN = ['le Petit creux', 'le Sage', 'l’Aller simple', 'le Pied dans l’eau'];

const euros = (x) => `${x.toFixed(2).replace('.', ',')}\u00a0€`;
const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const hacher = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

function surnom(ids) {
  if (ids.length === 3 && [...ids].sort().join() === [...EXEMPLE].sort().join()) return 'le Port-Vieux';
  if (ids.length === 3 && new Set(ids).size === 1) return 'le Têtu';
  if (ids.length === 2 && ids[0] === ids[1]) return 'le Doublé';
  const liste = [SURNOMS_UN, SURNOMS_DEUX, SURNOMS_TROIS][ids.length - 1];
  return liste[hacher([...ids].sort().join('+')) % liste.length];
}

/**
 * @param {HTMLElement} section la section #composer
 * @param {{ calme: boolean }} options
 */
export function monterComposer(section, { calme }) {
  const formulaire = section.querySelector('[data-composer]');
  const pastilles = [...section.querySelectorAll('[data-parfum]')];
  const parfums = new Map(pastilles.map((b) => [b.dataset.parfum, { nom: b.querySelector('.pastille__nom').textContent.trim(), couleur: b.dataset.couleur, bouton: b }]));
  const elNom = section.querySelector('[data-nom]');
  const elPrix = section.querySelector('[data-prix]');
  const elRetour = section.querySelector('[data-retour]');
  const elPile = section.querySelector('[data-pile]');
  const elRetirer = section.querySelector('[data-retirer]');
  const elCommander = section.querySelector('[data-commander]');
  const elTicket = section.querySelector('.ticket');
  const dessinBoules = [...section.querySelectorAll('[data-dessin-boule]')];
  const coches = [...section.querySelectorAll('[data-dessus]')];

  let numero = 0;
  const neuve = (id) => ({ cle: `b${++numero}`, id });
  /** La pile, de bas en haut. On part de l'exemple : pistache, fraise, citron. */
  let pile = EXEMPLE.map(neuve);
  const dessus = { chantilly: false, coulis: false };
  let cornet = null; // la scène 3D, quand elle est prête
  let vue = false; // la section est passée à l'écran : les boules peuvent tomber
  let dernieres = new Set();

  const nomCourt = (id) => parfums.get(id).nom.toLowerCase();

  function montrer() {
    const ids = pile.map((b) => b.id);
    // le nom et le prix
    const nb = (dessus.chantilly ? 1 : 0) + (dessus.coulis ? 1 : 0);
    const total = PRIX[pile.length] + (pile.length ? nb * PRIX_DESSUS : 0);
    elNom.textContent = pile.length ? `${majuscule(ids.map(nomCourt).join(', '))}\u00a0: ${surnom(ids)}` : 'Un cornet vide, c’est juste une gaufrette. Choisis un parfum.';
    const prix = euros(total);
    if (elPrix.textContent !== prix) {
      elPrix.textContent = prix;
      elTicket.classList.remove('ticket--change');
      void elTicket.offsetWidth;
      elTicket.classList.add('ticket--change');
    }
    elRetirer.disabled = !pile.length;
    elCommander.disabled = !pile.length;

    // les pastilles : celles qui sont sur le cornet sont cerclées
    for (const [id, p] of parfums) {
      const combien = ids.filter((x) => x === id).length;
      if (combien) {
        p.bouton.dataset.prises = Math.min(combien, 2);
        p.bouton.dataset.combien = combien;
      } else {
        delete p.bouton.dataset.prises;
        delete p.bouton.dataset.combien;
      }
      p.bouton.setAttribute('aria-pressed', combien ? 'true' : 'false');
    }

    // le cornet dessiné (visible tant que la 3D n'a pas pris le relais)
    dessinBoules.forEach((u, i) => {
      u.style.display = pile[i] ? '' : 'none';
      if (pile[i]) u.style.color = parfums.get(pile[i].id).couleur;
    });

    // la liste des boules, de haut en bas : chacune est un bouton qui la fait monter
    elPile.textContent = '';
    for (let i = pile.length - 1; i >= 0; i--) {
      const b = pile[i];
      const p = parfums.get(b.id);
      const li = document.createElement('li');
      const bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.className = 'pile__boule';
      if (dernieres.has(b.cle)) bouton.style.animation = 'none';
      bouton.style.setProperty('--c', p.couleur);
      bouton.textContent = p.nom;
      const haut = i === pile.length - 1;
      bouton.setAttribute('aria-label', pile.length < 2 ? `${p.nom}, seule sur le cornet` : `${p.nom}, boule ${i + 1} sur ${pile.length} en partant du cornet. ${haut ? 'La glisser tout en bas' : 'La faire monter d’un étage'}`);
      bouton.disabled = pile.length < 2;
      bouton.addEventListener('click', () => monter(b.cle));
      li.append(bouton);
      elPile.append(li);
    }
    if (pile.length > 1) {
      const aide = document.createElement('li');
      aide.className = 'pile__aide';
      aide.textContent = 'Touche une boule pour la faire monter.';
      elPile.append(aide);
    }
    dernieres = new Set(pile.map((b) => b.cle));

    if (cornet && vue) {
      cornet.poser(pile.map((b) => ({ cle: b.cle, couleur: parfums.get(b.id).couleur })));
      cornet.garnir(dessus);
    }
  }

  function ajouter(id) {
    const p = parfums.get(id);
    if (pile.length >= MAXI) {
      const partie = pile.pop();
      pile.push(neuve(id));
      elRetour.textContent = partie.id === id ? `Trois boules au plus\u00a0: une ${nomCourt(id)} chasse l’autre.` : `Trois boules au plus\u00a0: ${nomCourt(id)} prend la place de ${nomCourt(partie.id)}.`;
    } else {
      pile.push(neuve(id));
      elRetour.textContent = '';
    }
    void p;
    montrer();
  }

  function retirer() {
    if (!pile.length) return;
    pile.pop();
    elRetour.textContent = '';
    montrer();
  }

  /** Touchée, une boule monte d'un étage ; celle du haut redescend tout en bas. */
  function monter(cle) {
    const i = pile.findIndex((b) => b.cle === cle);
    if (i < 0 || pile.length < 2) return;
    if (i === pile.length - 1) pile.unshift(pile.pop());
    else [pile[i], pile[i + 1]] = [pile[i + 1], pile[i]];
    elRetour.textContent = '';
    montrer();
    // le bouton a été redessiné : on rend le focus à la même boule
    const rang = pile.length - 1 - pile.findIndex((b) => b.cle === cle);
    if (document.activeElement === document.body || elPile.contains(document.activeElement)) elPile.querySelectorAll('.pile__boule')[rang]?.focus();
  }

  for (const b of pastilles) b.addEventListener('click', () => ajouter(b.dataset.parfum));
  elRetirer.addEventListener('click', retirer);
  for (const c of coches) {
    c.addEventListener('change', () => {
      dessus[c.dataset.dessus] = c.checked;
      montrer();
    });
  }
  formulaire.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!pile.length) return;
    const quoi = surnom(pile.map((b) => b.id)).replace(/^(le |la |l’)/, '');
    elRetour.textContent = `Démonstration\u00a0: rien n’a été envoyé. Dans la vraie vie, ton cornet «\u00a0${majuscule(quoi)}\u00a0» t’attendrait au comptoir dans dix minutes.`;
    cornet?.secouer(1);
  });

  montrer();

  return {
    /** La 3D est prête : elle prend le relais du dessin. */
    brancher(scene3d) {
      cornet = scene3d;
      if (vue) montrer();
    },
    /** La section arrive à l'écran : les boules tombent. */
    entrer() {
      if (vue) return;
      vue = true;
      if (cornet) montrer();
    },
    monter,
    calme,
  };
}
