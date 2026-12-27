// La frise des fournées : l'afficheur, les cinq voies, le repère qu'on fait glisser et la journée en liste.
// Tout le calcul vient de fournees.js ; ici, on ne fait que dessiner et écouter les gestes.
import { DEBUT, FIN, JOURS, VOIES, cadran, etat, heure, horaires } from './fournees.js';

const ETENDUE = FIN - DEBUT;
const borne = (x, a, b) => Math.min(b, Math.max(a, x));
const part = (minutes) => ((minutes - DEBUT) / ETENDUE) * 100;
const SEMAINE = [1, 2, 3, 4, 5, 6, 0]; // la semaine commence le lundi
const COURTS = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];

function balise(nom, classe, texte) {
  const el = document.createElement(nom);
  if (classe) el.className = classe;
  if (texte !== undefined) el.textContent = texte;
  return el;
}

/**
 * Monte la frise dans la section des fournées.
 * `maintenant()` rend { jour, minutes } à l'heure d'Annecy ; `reduit` : pas de mouvement imposé.
 * Rend { battre } : à appeler quand l'heure réelle a pu changer.
 */
export function monterFrise(racine, { maintenant, reduit }) {
  const $ = (nom) => racine.querySelector(`[data-${nom}]`);
  const el = {
    reglage: $('reglage'), jours: $('jours'), direct: $('direct'), retour: $('retour'), cadran: $('cadran'),
    jour: $('jour'), titre: $('titre'), details: $('details'), conseil: $('conseil'), frise: $('frise'),
    aide: $('aide'), journee: $('journee'),
  };

  let reel = maintenant();
  const vue = { ...reel };
  let direct = true;
  let jourDessine = -1;
  let pains = []; // les pastilles de la frise : { el, heure, ligne }
  let lignes = []; // les lignes de la liste : { el, etat }
  let boutique = null;
  let piste = null;
  let repere = null;
  let bulle = null;
  let elan = 0; // l'animation en cours (retour à maintenant, saut vers une fournée)

  /* ----- Les jours ----- */
  const boutonsJours = SEMAINE.map((j) => {
    const b = balise('button', '', COURTS[j]);
    b.type = 'button';
    b.setAttribute('aria-label', horaires(j) ? JOURS[j] : `${JOURS[j]}, fermé`);
    if (!horaires(j)) b.dataset.ferme = '';
    b.addEventListener('click', () => {
      arreter();
      vue.jour = j;
      if (direct && j === reel.jour) return dessiner();
      if (direct) vue.minutes = borne(vue.minutes, DEBUT, FIN);
      direct = false;
      dessiner();
    });
    el.jours.append(b);
    return { j, b };
  });

  /* ----- La frise d'un jour ----- */
  function construire(jour) {
    jourDessine = jour;
    const hor = horaires(jour);
    const journee = etat(DEBUT, jour).lignes;
    el.frise.textContent = '';
    pains = [];

    for (const voie of VOIES) {
      const rangee = balise('div', 'voie');
      rangee.dataset.voie = voie.id;
      const rail = balise('div', 'voie__rail');
      rangee.append(balise('span', 'voie__nom', voie.nom), rail);
      if (voie.id === 'boutique') {
        if (hor) {
          boutique = balise('i', 'pain-frise');
          boutique.style.setProperty('--d', part(hor.ouvre));
          boutique.style.setProperty('--l', ((hor.ferme - hor.ouvre) / ETENDUE) * 100);
          rail.append(boutique);
        } else {
          boutique = null;
        }
      }
      for (const ligne of journee.filter((l) => l.voie === voie.id)) {
        const pain = balise('i', 'pain-frise');
        const longueur = ((ligne.type === 'fournee' ? ligne.chaud : ligne.duree) / ETENDUE) * 100;
        pain.style.setProperty('--d', part(ligne.heure));
        pain.style.setProperty('--l', longueur);
        const quand = balise('span', 'pain-frise__heure', heure(ligne.heure));
        quand.style.setProperty('--d', part(ligne.heure));
        quand.style.setProperty('--l', longueur);
        rail.append(pain, quand);
        pains.push({ id: ligne.id, el: pain, quand });
      }
      el.frise.append(rangee);
    }

    // L'échelle des heures : toutes les heures sur grand écran, une sur trois sur téléphone.
    const echelle = balise('div', 'frise__heures');
    echelle.setAttribute('aria-hidden', 'true');
    for (let hh = 4; hh <= 18; hh++) {
      const repereHeure = balise('span', '', heure(hh * 60));
      repereHeure.style.setProperty('--d', part(hh * 60));
      if ((hh - 4) % 3 === 0) repereHeure.dataset.fort = '';
      echelle.append(repereHeure);
    }
    const fin = balise('span', '', heure(FIN));
    fin.style.setProperty('--d', 100);
    fin.dataset.fin = '';
    echelle.append(fin);
    el.frise.append(echelle);

    // La piste : c'est elle qui reçoit le doigt, la souris et le clavier.
    piste = balise('div', 'frise__piste');
    piste.tabIndex = 0;
    piste.setAttribute('role', 'slider');
    piste.setAttribute('aria-label', 'Heure de la journée');
    piste.setAttribute('aria-valuemin', DEBUT);
    piste.setAttribute('aria-valuemax', FIN);
    repere = balise('div', 'frise__repere');
    bulle = balise('span', 'frise__bulle');
    repere.append(bulle);
    piste.append(repere);
    el.frise.append(piste);
    ecouter(piste);

    // La liste : une ligne par moment de la journée, qu'on peut toucher pour y aller.
    el.journee.textContent = '';
    lignes = journee.map((ligne) => {
      const li = balise('li', 'ligne');
      li.dataset.type = ligne.type;
      const b = balise('button', 'ligne__corps');
      b.type = 'button';
      const sonEtat = balise('span', 'ligne__etat');
      b.append(balise('span', 'ligne__heure', heure(ligne.heure)), balise('span', 'ligne__nom', ligne.nom), balise('span', 'ligne__detail', ligne.detail), sonEtat);
      b.addEventListener('click', () => {
        direct = false;
        aller(ligne.heure + (ligne.type === 'fournee' ? 2 : 5));
      });
      li.append(b);
      el.journee.append(li);
      return { id: ligne.id, li, etat: sonEtat };
    });
  }

  /* ----- Dessiner l'état ----- */
  function dessiner() {
    if (vue.jour !== jourDessine) construire(vue.jour);
    const e = etat(vue.minutes, vue.jour);
    racine.dataset.lumiere = e.lumiere;

    const c = cadran(vue.minutes);
    const [boiteH, , boiteM] = el.cadran.children;
    if (boiteH.textContent !== c.h) boiteH.replaceChildren(...[...c.h].map((chiffre) => balise('i', '', chiffre)));
    if (boiteM.textContent !== c.m) boiteM.replaceChildren(...[...c.m].map((chiffre) => balise('i', '', chiffre)));

    const aujourdhui = vue.jour === reel.jour;
    let quelJour = JOURS[vue.jour];
    if (direct) quelJour = `Aujourd’hui, ${JOURS[vue.jour]}`;
    else if (aujourdhui) quelJour = `Aujourd’hui, ${JOURS[vue.jour]}, ${vue.minutes > reel.minutes ? 'plus tard' : 'plus tôt'}`;
    el.jour.textContent = quelJour;
    el.titre.textContent = e.titre;
    el.details.replaceChildren(...e.details.map((d) => balise('span', '', d)));
    el.conseil.textContent = e.conseil;

    for (const pain of pains) {
      const ligne = e.lignes.find((l) => l.id === pain.id);
      pain.el.dataset.etat = ligne.etat;
      pain.quand.dataset.etat = ligne.etat;
    }
    if (boutique) boutique.dataset.etat = e.ouvert ? 'chaud' : e.horaires && vue.minutes >= e.horaires.ferme ? 'passe' : 'avenir';
    for (const ligne of lignes) {
      const l = e.lignes.find((x) => x.id === ligne.id);
      ligne.li.dataset.etat = l.etat;
      ligne.etat.textContent = l.texte;
    }

    const p = borne(part(vue.minutes), 0, 100);
    repere.style.setProperty('--p', p);
    bulle.textContent = heure(vue.minutes);
    piste.setAttribute('aria-valuenow', Math.round(borne(vue.minutes, DEBUT, FIN)));
    piste.setAttribute('aria-valuetext', `${heure(vue.minutes)}, ${JOURS[vue.jour]} : ${e.titre}`);

    el.retour.hidden = direct;
    el.direct.hidden = !direct;
    for (const { j, b } of boutonsJours) {
      b.setAttribute('aria-pressed', String(j === vue.jour));
      if (j === reel.jour) b.dataset.aujourdhui = '';
      else delete b.dataset.aujourdhui;
    }
  }

  /* ----- Les mouvements ----- */
  function arreter() {
    cancelAnimationFrame(elan);
    elan = 0;
  }

  /** Emmène le repère jusqu'à une minute, en glissant (ou d'un coup avec « animations réduites »). */
  function aller(cible, puis) {
    arreter();
    const depart = borne(vue.minutes, DEBUT, FIN);
    const arrivee = borne(cible, DEBUT, FIN);
    if (reduit.matches || Math.abs(arrivee - depart) < 2) {
      vue.minutes = cible;
      puis?.();
      return dessiner();
    }
    const debut = performance.now();
    const duree = borne(Math.abs(arrivee - depart) * 2.2, 380, 900);
    const pas = (instant) => {
      const k = borne((instant - debut) / duree, 0, 1);
      const doux = 1 - (1 - k) ** 3;
      vue.minutes = Math.round(depart + (arrivee - depart) * doux);
      if (k < 1) {
        elan = requestAnimationFrame(pas);
      } else {
        elan = 0;
        vue.minutes = cible;
        puis?.();
      }
      dessiner();
    };
    elan = requestAnimationFrame(pas);
  }

  function ecouter(zone) {
    const viser = (evenement) => {
      const cadre = zone.getBoundingClientRect();
      const fin = cadre.width < 640 ? 5 : 1; // au doigt, cinq minutes par cinq minutes
      const brut = DEBUT + borne((evenement.clientX - cadre.left) / cadre.width, 0, 1) * ETENDUE;
      vue.minutes = borne(Math.round(brut / fin) * fin, DEBUT, FIN);
      direct = false;
      dessiner();
    };
    zone.addEventListener('pointerdown', (evenement) => {
      if (evenement.button > 0) return;
      arreter();
      zone.setPointerCapture(evenement.pointerId);
      zone.dataset.saisi = '';
      viser(evenement);
    });
    zone.addEventListener('pointermove', (evenement) => {
      if (zone.hasPointerCapture(evenement.pointerId)) viser(evenement);
    });
    const lacher = (evenement) => {
      delete zone.dataset.saisi;
      if (zone.hasPointerCapture(evenement.pointerId)) zone.releasePointerCapture(evenement.pointerId);
    };
    zone.addEventListener('pointerup', lacher);
    zone.addEventListener('pointercancel', lacher);

    zone.addEventListener('keydown', (evenement) => {
      const pas = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 60, PageDown: -60 }[evenement.key];
      let cible;
      if (pas) cible = borne(vue.minutes, DEBUT, FIN) + (evenement.shiftKey ? Math.sign(pas) : pas);
      else if (evenement.key === 'Home') cible = DEBUT;
      else if (evenement.key === 'End') cible = FIN;
      else return;
      evenement.preventDefault();
      arreter();
      vue.minutes = borne(cible, DEBUT, FIN);
      direct = false;
      dessiner();
    });
  }

  el.retour.addEventListener('click', () => {
    reel = maintenant();
    const revenu = () => {
      direct = true;
      vue.minutes = reel.minutes;
      vue.jour = reel.jour;
      piste?.focus({ preventScroll: true });
    };
    if (vue.jour !== reel.jour) {
      arreter();
      vue.jour = reel.jour;
      vue.minutes = reel.minutes;
      revenu();
      return dessiner();
    }
    aller(reel.minutes, revenu);
  });

  el.reglage.hidden = false;
  el.frise.hidden = false;
  el.aide.hidden = false;
  dessiner();

  return {
    /** L'heure réelle a pu changer : en direct, le repère avance. */
    battre() {
      reel = maintenant();
      if (direct && !elan) {
        vue.jour = reel.jour;
        vue.minutes = reel.minutes;
      }
      if (!elan) dessiner();
    },
  };
}
