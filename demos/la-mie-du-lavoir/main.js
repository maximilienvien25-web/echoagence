// La Mie du Lavoir : l'heure qu'il est au fournil, partout sur la page. Tout le texte est déjà dans le HTML.
import { JOURS, duree, etat, heure, heureForcee, heureParis, horaires, retraits } from './fournees.js';
import { monterFrise } from './frise.js';

const reduit = window.matchMedia('(prefers-reduced-motion: reduce)');
const adresse = new URLSearchParams(window.location.search);
const force = heureForcee(window.location.search); // ?heure=07:42&jour=2 : réservé aux essais
const fige = adresse.has('fixe'); // ?fixe : objets 3D immobiles, pour les captures
/** Le jour et la minute qu'il est à Annecy. */
const maintenant = () => force ?? heureParis();
const INSECABLE = '\u00a0';

/* ---------- Le héros : « Il est 7 h 42 : les miches sortent du four. » ---------- */

const ligneHeros = document.querySelector('[data-heros]');
const heureHeros = document.createElement('b');
const suiteHeros = document.createTextNode('');
ligneHeros.replaceChildren('Il est ', heureHeros, suiteHeros);

function ecrireHeros(e, minutes = e.minutes) {
  heureHeros.textContent = heure(minutes);
  suiteHeros.textContent = `${INSECABLE}: ${e.amorce}`;
}

/** À l'arrivée, l'heure défile depuis le petit matin jusqu'à maintenant. */
function deroulerHeros(e) {
  if (reduit.matches) return ecrireHeros(e);
  const depart = e.minutes - 222;
  const debut = performance.now() + 500;
  const pas = (instant) => {
    const k = Math.min(1, Math.max(0, (instant - debut) / 1300));
    const doux = 1 - (1 - k) ** 4;
    ecrireHeros(e, Math.round(depart + (e.minutes - depart) * doux));
    if (k < 1) requestAnimationFrame(pas);
  };
  ecrireHeros(e, depart);
  requestAnimationFrame(pas);
}

/* ---------- La barre du bas ---------- */

const barre = document.querySelector('[data-barre]');
const barrePhrase = barre.querySelector('[data-barre-phrase]');
const barreStatut = barre.querySelector('[data-barre-statut]');
barre.hidden = false;
{
  // Elle arrive quand le héros est passé, et s'efface devant le formulaire et le pied de page.
  const vus = new Map();
  const heros = document.querySelector('.heros');
  const gardes = [heros, document.querySelector('[data-commande]'), document.querySelector('.pied__bas')];
  const observateur = new IntersectionObserver(
    (entrees) => {
      for (const entree of entrees) vus.set(entree.target, entree.isIntersecting);
      if (gardes.some((garde) => vus.get(garde))) delete barre.dataset.visible;
      else barre.dataset.visible = '';
    },
    { rootMargin: '-25% 0px -10% 0px' },
  );
  gardes.forEach((garde) => observateur.observe(garde));
  const mesurer = () => document.documentElement.style.setProperty('--barre', `${barre.offsetHeight}px`);
  new ResizeObserver(mesurer).observe(barre);
}

/* ---------- Les pains : où en est leur fournée ---------- */

const fours = [...document.querySelectorAll('.pain')].map((pain) => {
  const note = pain.querySelector('[data-four]');
  return { voie: pain.dataset.voie, id: pain.dataset.id, note, fixe: note.textContent };
});

function ecrireFours(e) {
  for (const four of fours) {
    const siennes = e.lignes.filter((l) => l.type === 'fournee' && l.voie === four.voie && (!four.id || l.id === four.id));
    const chaude = e.ouvert ? siennes.find((l) => l.etat === 'chaud') : null;
    const prochaine = e.horaires ? siennes.find((l) => l.etat === 'avenir') : null;
    let direct = '';
    if (chaude) direct = ` Fournée sortie il y a ${duree(e.minutes - chaude.heure)}, encore chaude.`;
    else if (prochaine) direct = ` Prochaine fournée dans ${duree(prochaine.heure - e.minutes)}.`;
    four.note.textContent = four.fixe + direct;
  }
}

/* ---------- Venir : ouvert ou fermé, là, maintenant ---------- */

const statutVenir = document.querySelector('[data-statut]');

/* ---------- Commander pour demain ---------- */

const formulaire = document.querySelector('[data-commande]');
const limite = document.querySelector('[data-limite]');
const choixJour = formulaire.querySelector('[data-jour-retrait]');
const total = formulaire.querySelector('[data-total]');
const erreur = formulaire.querySelector('[data-erreur]');
const reponse = formulaire.querySelector('[data-reponse]');
const compteurs = [...formulaire.querySelectorAll('.compteur')].map((boite) => ({
  boite,
  champ: boite.querySelector('input'),
  prix: Number(boite.dataset.prix),
  un: boite.dataset.un,
  des: boite.dataset.des,
}));
const euros = (somme) => `${somme.toFixed(2).replace('.', ',')}${INSECABLE}€`;
const quantite = (c) => Math.min(Number(c.champ.max), Math.max(0, Math.floor(Number(c.champ.value) || 0)));
let joursProposes = '';

function ecrireRetraits(moment) {
  const r = retraits(moment.minutes, moment.jour);
  limite.textContent = r.phrase;
  limite.hidden = false;
  const cle = r.jours.map((j) => j.jour).join();
  if (cle === joursProposes) return;
  joursProposes = cle;
  const garde = choixJour.value;
  choixJour.replaceChildren(
    ...r.jours.map((j) => {
      const option = new Option(j.nom.charAt(0).toUpperCase() + j.nom.slice(1), String(j.jour));
      option.dataset.nom = JOURS[j.jour];
      return option;
    }),
  );
  if ([...choixJour.options].some((o) => o.value === garde)) choixJour.value = garde;
}

function compter() {
  let somme = 0;
  let pieces = 0;
  for (const c of compteurs) {
    const n = quantite(c);
    somme += n * c.prix;
    pieces += n;
    if (n) c.boite.dataset.plein = '';
    else delete c.boite.dataset.plein;
  }
  total.replaceChildren(pieces ? `Total${INSECABLE}: ${euros(somme)}` : 'Rien pour l’instant.');
  if (pieces) {
    const precision = document.createElement('small');
    precision.textContent = 'À régler sur place, en retirant la commande.';
    total.append(precision);
  }
  return { somme, pieces };
}

for (const c of compteurs) {
  c.boite.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('button[data-pas]');
    if (!bouton) return;
    c.champ.value = Math.min(Number(c.champ.max), Math.max(0, quantite(c) + Number(bouton.dataset.pas)));
    compter();
  });
  c.champ.addEventListener('input', compter);
  c.champ.addEventListener('change', () => {
    c.champ.value = quantite(c);
    compter();
  });
}

formulaire.addEventListener('submit', (evenement) => {
  evenement.preventDefault();
  const prenom = formulaire.elements.prenom;
  const autre = formulaire.elements.autre.value.trim();
  const { somme, pieces } = compter();
  const jour = Number(choixJour.value);
  const quelleHeure = formulaire.elements.heure.value;
  reponse.hidden = true;
  prenom.removeAttribute('aria-invalid');

  let souci = '';
  let fautif = null;
  if (!pieces && !autre) {
    souci = 'Il manque l’essentiel : dites-nous quoi mettre de côté.';
    fautif = compteurs[0].champ;
  } else if (jour === 0 && quelleHeure.startsWith('après')) {
    souci = 'Le dimanche, on ferme à 13 h : choisissez une heure du matin.'.replace('13 h', `13${INSECABLE}h`);
    fautif = formulaire.elements.heure;
  } else if (!prenom.value.trim()) {
    souci = 'Il nous faut un prénom à écrire sur le sac.';
    fautif = prenom;
    prenom.setAttribute('aria-invalid', 'true');
  }
  if (souci) {
    erreur.textContent = souci.replace(' :', `${INSECABLE}:`);
    erreur.hidden = false;
    fautif.focus();
    return;
  }
  erreur.hidden = true;

  const choses = compteurs.filter((c) => quantite(c)).map((c) => `${quantite(c)}${INSECABLE}${quantite(c) > 1 ? c.des : c.un}`);
  if (autre) choses.push(`« ${autre} »`.replace('« ', `«${INSECABLE}`).replace(' »', `${INSECABLE}»`));
  const liste = choses.length > 1 ? `${choses.slice(0, -1).join(', ')} et ${choses.at(-1)}` : choses[0];
  const quelJour = choixJour.selectedOptions[0]?.dataset.nom ?? 'demain';
  const attendrait = choses.length > 1 || pieces > 1 ? 'vous attendraient' : 'vous attendrait';
  const entete = document.createElement('strong');
  entete.textContent = `Démonstration${INSECABLE}: rien n’a été envoyé.`;
  const prix = pieces ? ` ${euros(somme)}${autre ? ' au moins' : ''}, à régler sur place.` : ' On fait le compte sur place.';
  reponse.replaceChildren(entete, `Dans la vraie vie, ${liste} ${attendrait} ${quelJour}, ${quelleHeure.replace(/ /g, INSECABLE)}, au nom de ${prenom.value.trim()}.${prix}`);
  reponse.hidden = false;
  reponse.focus();
});

/* ---------- Le film de la farine ---------- */

{
  const cadre = document.querySelector('[data-film]');
  const video = cadre.querySelector('video');
  const pause = cadre.querySelector('[data-film-pause]');
  let charge = false;
  let voulu = true; // le visiteur n'a pas demandé la pause
  let aLecran = false;

  const jouer = () => {
    if (reduit.matches || !voulu || !aLecran) return video.pause();
    if (!charge) {
      // les fichiers ne sont demandés qu'ici, quand le film approche de l'écran
      charge = true;
      for (const source of video.querySelectorAll('source[data-src]')) source.src = source.dataset.src;
      video.load();
    }
    video.play().catch(() => {}); // lecture refusée ou fichier absent : l'affiche reste, c'est le secours prévu
  };
  video.addEventListener('playing', () => {
    pause.hidden = false;
  });
  pause.addEventListener('click', () => {
    voulu = !voulu;
    pause.setAttribute('aria-pressed', String(!voulu));
    pause.textContent = voulu ? 'Mettre le film en pause' : 'Relancer le film';
    jouer();
  });
  new IntersectionObserver(
    ([entree]) => {
      aLecran = entree.isIntersecting;
      jouer();
    },
    { rootMargin: '200px 0px' },
  ).observe(cadre);
  reduit.addEventListener('change', jouer);
}

/* ---------- L'horloge : tout ce qui dépend de l'heure ---------- */

const frise = monterFrise(document.querySelector('.fournees'), { maintenant, reduit });
let derniere = '';

function battre(premier = false) {
  const moment = maintenant();
  const cle = `${moment.jour}:${moment.minutes}`;
  if (cle === derniere) return;
  derniere = cle;
  const e = etat(moment.minutes, moment.jour);
  if (premier) deroulerHeros(e);
  else ecrireHeros(e);
  barrePhrase.textContent = e.titre;
  barreStatut.textContent = `${heure(moment.minutes)}, ${e.statut.charAt(0).toLowerCase()}${e.statut.slice(1)}`;
  statutVenir.textContent = horaires(moment.jour) ? `En ce moment${INSECABLE}: ${e.statut.charAt(0).toLowerCase()}${e.statut.slice(1)}.` : 'C’est aujourd’hui.';
  ecrireFours(e);
  ecrireRetraits(moment);
  frise.battre();
}
battre(true);
compter();
setInterval(battre, 5000);
document.addEventListener('visibilitychange', () => !document.hidden && battre());

/* ---------- Les objets 3D : après le premier affichage, et seulement si WebGL répond ---------- */

function webgl() {
  try {
    const essai = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (essai.getContext('webgl2') || essai.getContext('webgl')));
  } catch {
    return false;
  }
}

const OBJETS = {
  miche: { url: '/demos/la-mie-du-lavoir/modeles/miche.glb', cadrage: 0.8, plongee: 0.36, depart: 0.5, tour: 0.16, suit: 0.45 },
  croissant: { url: '/demos/la-mie-du-lavoir/modeles/croissant.glb', cadrage: 0.86, plongee: 0.62, depart: -0.45, bascule: -0.08, tour: 0.2, suit: 0.35 },
};

function poserObjets() {
  if (!webgl()) return; // l'image fixe reste
  for (const boite of document.querySelectorAll('[data-objet]')) {
    const reglages = OBJETS[boite.dataset.objet];
    const guetteur = new IntersectionObserver(
      async ([entree]) => {
        if (!entree.isIntersecting) return;
        guetteur.disconnect();
        try {
          const { vitrine } = await import('./objets3d.js');
          await vitrine(boite, { ...reglages, reduit, fige });
          if (boite.dataset.objet === 'croissant' && !fige) document.querySelector('[data-geste]').hidden = false;
        } catch (e) {
          console.warn('Objet 3D indisponible, l’image fixe reste.', e);
        }
      },
      { rootMargin: '600px 0px' },
    );
    guetteur.observe(boite);
  }
}
if (document.readyState === 'complete') setTimeout(poserObjets, 200);
else window.addEventListener('load', () => setTimeout(poserObjets, 200), { once: true });
