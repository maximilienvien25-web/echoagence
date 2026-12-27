// Les fournées : le calcul, sans dépendance et sans page (il tourne aussi sous node, pour les essais).
// Toutes les heures sont des minutes depuis minuit, à l'heure d'Annecy (fuseau Europe/Paris).
// Les jours suivent Date.getDay() : 0 = dimanche, 1 = lundi (fermé), … 6 = samedi.

export const DEBUT = 4 * 60; // 4 h : le pétrin
export const FIN = 19 * 60 + 30; // 19 h 30 : la fermeture
export const LIMITE_COMMANDE = 17 * 60; // on commande avant 17 h pour le lendemain

export const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export const VOIES = [
  { id: 'fournil', nom: 'Le fournil' },
  { id: 'baguettes', nom: 'Baguettes' },
  { id: 'pains', nom: 'Miches et pains' },
  { id: 'viennoiseries', nom: 'Viennoiseries' },
  { id: 'boutique', nom: 'La boutique' },
];

const INSECABLE = '\u00a0';
const h = (heures, minutes = 0) => heures * 60 + minutes;

/** Ouverture et fermeture de la boutique, ou null le lundi. */
export function horaires(jour) {
  if (jour === 1) return null;
  return { ouvre: h(6, 30), ferme: jour === 0 ? h(13) : FIN };
}

// Le travail du fournil (pas de fournée : rien ne sort du four).
const PETRIN = {
  id: 'petrin', voie: 'fournil', type: 'fournil', heure: h(4), duree: 50,
  nom: 'Le pétrin', action: 'le pétrin tourne',
  detail: 'Farine, eau, sel, levain : la pâte de demain, huit minutes en première vitesse.',
};
const FACONNAGE = {
  id: 'faconnage', voie: 'fournil', type: 'fournil', heure: h(5), duree: 75,
  nom: 'Le façonnage', action: 'on façonne, le four monte à 250 °C',
  detail: 'Les pâtons d’hier sortent du froid. Tout est façonné à la main.',
};
const LEVAIN = {
  id: 'levain', voie: 'fournil', type: 'fournil', heure: h(14), duree: 20,
  nom: 'Le levain est nourri', action: 'on nourrit le levain',
  detail: 'Farine de seigle, eau tiède. Tous les jours, lundi compris.',
};

// Les fournées. `chaud` : combien de minutes ça reste chaud. `sujet` et ses accords servent aux phrases ;
// `annonce` remplace le sujet quand on annonce la fournée à l'avance (« Ensuite : la deuxième fournée de… »).
const SORTIE = 15; // pendant un quart d'heure, on dit que « ça sort du four »
const BAGUETTES_1 = {
  id: 'baguettes-1', voie: 'baguettes', type: 'fournee', heure: h(6, 40), chaud: 35,
  nom: 'Baguettes de tradition', sujet: 'les baguettes', pluriel: true, feminin: true,
  detail: 'Première fournée. Pas trop cuites ou bien cuites : on sort les deux.',
};
const VIENNOISERIES_1 = {
  id: 'viennoiseries-1', voie: 'viennoiseries', type: 'fournee', heure: h(6, 50), chaud: 40,
  nom: 'Viennoiseries', sujet: 'les croissants', pluriel: true, feminin: false,
  detail: 'Croissants, pains au chocolat, pains aux raisins.',
};
const MICHES = {
  id: 'miches', voie: 'pains', type: 'fournee', heure: h(7, 30), chaud: 75,
  nom: 'Miches au levain', sujet: 'les miches', pluriel: true, feminin: true,
  detail: 'Deux kilos pièce, vendues à la coupe, avec les pains de campagne.',
};
const BRIOCHE = {
  id: 'brioche', voie: 'viennoiseries', type: 'fournee', heure: h(8, 30), chaud: 40,
  nom: 'Brioche aux pralines roses', sujet: 'la brioche aux pralines', pluriel: false, feminin: true,
  detail: 'Le dimanche seulement, à la part.',
};
const VIENNOISERIES_2 = {
  id: 'viennoiseries-2', voie: 'viennoiseries', type: 'fournee', heure: h(9), chaud: 40,
  nom: 'Viennoiseries, deuxième fournée', sujet: 'les croissants', pluriel: true, feminin: false,
  annonce: 'la deuxième fournée de viennoiseries',
  detail: 'Avec les chaussons aux pommes et la brioche. Après, il n’y en a plus.',
};
const SPECIAUX = {
  id: 'speciaux', voie: 'pains', type: 'fournee', heure: h(11, 15), chaud: 45,
  nom: 'Pains spéciaux', sujet: 'les pains spéciaux', pluriel: true, feminin: false,
  detail: 'Tourte de seigle, petit épeautre, noix, graines, pain de mie.',
};
const BAGUETTES_2 = {
  id: 'baguettes-2', voie: 'baguettes', type: 'fournee', heure: h(16, 30), chaud: 35,
  nom: 'Baguettes de tradition, deuxième fournée', sujet: 'les baguettes', pluriel: true, feminin: true,
  annonce: 'la deuxième fournée de baguettes',
  detail: 'Pour le dîner. Encore tièdes à la sortie du bureau.',
};

/** La journée d'un jour donné, dans l'ordre des heures. */
export function programme(jour) {
  if (jour === 1) return [LEVAIN];
  if (jour === 0) return [PETRIN, FACONNAGE, BAGUETTES_1, VIENNOISERIES_1, MICHES, BRIOCHE, VIENNOISERIES_2, SPECIAUX, LEVAIN];
  return [PETRIN, FACONNAGE, BAGUETTES_1, VIENNOISERIES_1, MICHES, VIENNOISERIES_2, SPECIAUX, LEVAIN, BAGUETTES_2];
}

/* ---------- Écrire les heures ---------- */

const deuxChiffres = (n) => String(n).padStart(2, '0');

/** « 7 h 42 », « 9 h » (heure ronde), avec des espaces insécables. */
export function heure(minutes) {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  return mm ? `${hh}${INSECABLE}h${INSECABLE}${deuxChiffres(mm)}` : `${hh}${INSECABLE}h`;
}

/** Les deux moitiés de l'heure pour l'afficheur : { h: '7', m: '42' } (toujours deux chiffres aux minutes). */
export function cadran(minutes) {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  return { h: String(Math.floor(m / 60)), m: deuxChiffres(m % 60) };
}

/** « 12 min », « 1 h 18 », « 3 h ». */
export function duree(minutes) {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m}${INSECABLE}min`;
  const reste = m % 60;
  return reste ? `${Math.floor(m / 60)}${INSECABLE}h${INSECABLE}${deuxChiffres(reste)}` : `${m / 60}${INSECABLE}h`;
}

const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);
const sortent = (f) => (f.pluriel ? 'sortent' : 'sort');
const sont = (f) => (f.pluriel ? 'sont' : 'est');
const accord = (f, mot) => mot + (f.feminin ? 'e' : '') + (f.pluriel ? 's' : '');

/* ---------- L'heure d'Annecy ---------- */

const ABREGES = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
let horloge;

/** Le jour et la minute qu'il est à Annecy, où que soit le visiteur. */
export function heureParis(date = new Date()) {
  horloge ??= new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const morceaux = Object.fromEntries(horloge.formatToParts(date).map((p) => [p.type, p.value]));
  return { jour: ABREGES[morceaux.weekday], minutes: Number(morceaux.hour) * 60 + Number(morceaux.minute) };
}

/**
 * L'heure forcée pour les essais : `?heure=07:42&jour=2`. Rend null si l'adresse ne force rien.
 * `jour` seul garde l'heure réelle, `heure` seule garde le jour réel.
 */
export function heureForcee(recherche, reel = heureParis()) {
  const params = new URLSearchParams(recherche);
  const lu = /^(\d{1,2})[:h](\d{2})$/.exec(params.get('heure') ?? '');
  const jour = params.get('jour');
  if (!lu && jour === null) return null;
  const minutes = lu ? Math.min(23, Number(lu[1])) * 60 + Math.min(59, Number(lu[2])) : reel.minutes;
  const j = jour !== null && /^[0-6]$/.test(jour) ? Number(jour) : reel.jour;
  return { jour: j, minutes };
}

/* ---------- L'état de la boulangerie à une minute donnée ---------- */

/** La prochaine ouverture après (jour, minutes) : { jour, dans (minutes), demain (vrai si c'est le lendemain) }. */
export function prochaineOuverture(jour, minutes) {
  for (let k = 0; k < 8; k++) {
    const j = (jour + k) % 7;
    const hor = horaires(j);
    if (!hor) continue;
    if (k === 0 && minutes >= hor.ouvre) continue;
    return { jour: j, ouvre: hor.ouvre, dans: k * 1440 + hor.ouvre - minutes, ecart: k };
  }
  return null;
}

/** « demain », « mardi », ou rien si c'est aujourd'hui. */
const quand = (ecart, jour) => (ecart === 0 ? '' : ecart === 1 ? 'demain' : JOURS[jour]);

/** La lumière du moment, qui teinte la frise : nuit, aube, jour ou soir. */
export function lumiere(minutes) {
  if (minutes < h(5, 30) || minutes >= FIN) return 'nuit';
  if (minutes < h(8)) return 'aube';
  if (minutes < h(17, 30)) return 'jour';
  return 'soir';
}

/** Ce qu'on conseille de demander, selon l'heure (boutique ouverte). */
function conseil(minutes, jour) {
  const dimanche = jour === 0;
  if (minutes < h(6, 40)) return 'Les premières baguettes arrivent : gardez votre place, ça va vite.';
  if (minutes < h(7, 30)) return 'À demander : une tradition, pas trop cuite ou bien cuite. On a les deux.';
  if (minutes < h(9)) return 'À demander : la miche. Et patientez une heure avant de la couper, elle finit de cuire toute seule.';
  if (minutes < h(11, 15)) return 'À demander : un croissant de 9 h. Il y en a rarement après 11 h.';
  if (dimanche) return 'On ferme à 13 h le dimanche. À demander : la tourte de seigle, elle tiendra jusqu’à mardi sans effort.';
  if (minutes < h(14)) return 'À demander : le pain aux noix, sorti à 11 h 15, pour le fromage de ce soir.'.replace(/(\d) h (\d)/g, `$1${INSECABLE}h${INSECABLE}$2`);
  if (minutes < h(16, 30)) return 'L’heure creuse. La miche de ce matin n’a pas bougé : elle tient la semaine.';
  if (minutes < h(17, 30)) return 'À demander : la baguette de 16 h 30, pour ce soir.'.replace(/(\d) h (\d)/g, `$1${INSECABLE}h${INSECABLE}$2`);
  return 'Si vous passez tard : un quart de miche ou de tourte de seigle. Ce sont les pains qui se gardent, et il en reste.';
}

/** L'état d'une ligne de la journée à la minute `minutes` : { etat, texte }. */
function etatLigne(ligne, minutes, hor) {
  const ecart = minutes - ligne.heure;
  if (ligne.type === 'fournil') {
    if (ecart < 0) return { etat: 'avenir', texte: `dans ${duree(-ecart)}` };
    if (ecart < ligne.duree) return { etat: 'chaud', texte: 'en ce moment' };
    return { etat: 'passe', texte: 'c’est fait' };
  }
  if (ecart < 0) return { etat: 'avenir', texte: `dans ${duree(-ecart)}` };
  if (hor && minutes >= hor.ferme) return { etat: 'passe', texte: `${accord(ligne, 'sorti')} à ${heure(ligne.heure)}` };
  if (ecart < SORTIE) return { etat: 'chaud', texte: `${sortent(ligne)} du four` };
  if (ecart < ligne.chaud) return { etat: 'chaud', texte: `encore ${accord(ligne, 'chaud')}, ${accord(ligne, 'sorti')} il y a ${duree(ecart)}` };
  return { etat: 'passe', texte: `${accord(ligne, 'sorti')} il y a ${duree(ecart)}` };
}

/**
 * Tout ce que la page dit à une minute donnée d'un jour donné.
 * Rend : ouvert, phase, lumiere, titre (la phrase principale), heros (« Il est 7 h 42 : … »), statut (une ligne
 * courte : ouvert jusqu'à…, fermé…), details (phrases : encore chaud, ensuite), conseil, lignes (la journée avec
 * l'état de chaque ligne), prochain (la prochaine fournée et dans combien de minutes).
 */
export function etat(minutes, jour) {
  const t = Math.floor(minutes);
  const hor = horaires(jour);
  const journee = programme(jour);
  const lignes = journee.map((ligne) => ({ ...ligne, ...etatLigne(ligne, t, hor) }));
  const fournees = journee.filter((l) => l.type === 'fournee');
  const ouvert = Boolean(hor) && t >= hor.ouvre && t < hor.ferme;
  const suivante = prochaineOuverture(jour, t);
  const premiere = suivante ? programme(suivante.jour).find((l) => l.type === 'fournee') : null;
  const rendezVous = suivante ? `${quand(suivante.ecart, suivante.jour)} à ${heure(suivante.ouvre)}`.trim() : '';

  let phase;
  let titre;
  let statut;
  const details = [];
  let leConseil = '';
  let prochain = null;

  if (!hor) {
    // Lundi : fermé toute la journée.
    phase = 'ferme';
    titre = 'C’est lundi, le four se repose.';
    statut = `Fermé le lundi, ouvre ${rendezVous}`;
    details.push(`Retour ${quand(suivante.ecart, suivante.jour)} : la boutique ouvre à ${heure(suivante.ouvre)}, les baguettes sortent à ${heure(premiere.heure)}.`);
    const levain = lignes.find((l) => l.id === 'levain');
    details.push(levain.etat === 'passe' ? 'Le levain, lui, a déjà mangé.' : `Le levain, lui, ne connaît pas les lundis : on passe le nourrir à ${heure(levain.heure)}.`);
    leConseil = 'La miche de dimanche est encore bonne. C’est même fait pour.';
  } else if (t >= hor.ferme) {
    // Après la fermeture.
    phase = 'nuit';
    titre = jour === 0 ? `Fermé depuis ${heure(hor.ferme)}, c’est dimanche.` : 'La boutique est fermée, le levain travaille.';
    statut = `Fermé, ouvre ${rendezVous}`;
    details.push(`Prochaine fournée : les baguettes, ${quand(suivante.ecart, suivante.jour)} à ${heure(premiere.heure)}.`);
    if (suivante.ecart === 1 && t < 1440) details.push(`Le pétrin repart à ${heure(DEBUT)}, dans ${duree(1440 - t + DEBUT)}.`);
    leConseil = 'Pour ne pas rater la miche, commandez-la : on vous la met de côté.';
  } else if (t < DEBUT) {
    // Avant le pétrin.
    phase = 'nuit';
    titre = 'Tout le monde dort, sauf le levain.';
    statut = `Fermé, ouvre à ${heure(hor.ouvre)}`;
    prochain = { ligne: fournees[0], dans: fournees[0].heure - t };
    details.push(`Le pétrin démarre à ${heure(DEBUT)}, dans ${duree(DEBUT - t)}.`);
    details.push(`Première fournée : les baguettes à ${heure(fournees[0].heure)}.`);
    leConseil = 'Retournez vous coucher, on s’occupe du petit déjeuner.';
  } else {
    const aVenir = fournees.filter((f) => f.heure > t);
    const sorties = fournees.filter((f) => f.heure <= t);
    const derniere = sorties.at(-1);
    const chaudes = sorties.filter((f) => t - f.heure < f.chaud);
    if (aVenir.length) prochain = { ligne: aVenir[0], dans: aVenir[0].heure - t };

    if (t < hor.ouvre) {
      // Le fournil travaille, la boutique n'est pas ouverte.
      phase = 'fournil';
      const tache = lignes.find((l) => l.type === 'fournil' && l.etat === 'chaud');
      titre = tache ? `${majuscule(tache.action)}.` : 'Le four est chaud, les baguettes sont dedans.';
      statut = `Ouvre à ${heure(hor.ouvre)}, dans ${duree(hor.ouvre - t)}`;
      details.push(`La boutique ouvre à ${heure(hor.ouvre)}, dans ${duree(hor.ouvre - t)}.`);
      details.push(`Première fournée : les baguettes à ${heure(prochain.ligne.heure)}, dans ${duree(prochain.dans)}.`);
      leConseil = 'Si vous êtes déjà debout : la lumière est allumée, mais la porte est encore fermée.';
    } else {
      phase = 'ouvert';
      statut = `Ouvert jusqu’à ${heure(hor.ferme)}`;
      if (hor.ferme - t <= 30) statut = `Ferme dans ${duree(hor.ferme - t)}`;

      // La phrase principale : ce qui sort, ce qui va sortir, ce qui est encore chaud, sinon la suite.
      const sortante = derniere && t - derniere.heure < SORTIE ? derniere : null;
      let citee = sortante; // la fournée dont parle le titre (on ne la répète pas dessous)
      if (sortante) {
        titre = `${majuscule(sortante.sujet)} ${sortent(sortante)} du four.`;
      } else if (prochain && prochain.dans <= 20) {
        citee = prochain.ligne;
        titre = `${majuscule(prochain.ligne.sujet)} ${sortent(prochain.ligne)} dans ${duree(prochain.dans)}.`;
      } else if (chaudes.length) {
        citee = chaudes.at(-1);
        titre = `${majuscule(citee.sujet)} ${sont(citee)} encore ${accord(citee, 'chaud')}.`;
      } else if (prochain) {
        titre = `Tout est sur l’étal. Prochaine fournée à ${heure(prochain.ligne.heure)}.`;
      } else if (hor.ferme - t <= 30) {
        titre = `On ferme dans ${duree(hor.ferme - t)}.`;
      } else {
        titre = 'Plus de fournée aujourd’hui, mais il reste du pain.';
      }

      const autresChaudes = chaudes.filter((f) => f !== citee);
      if (autresChaudes.length) {
        details.push(`Encore chaud : ${autresChaudes.map((f) => `${f.sujet} (${heure(f.heure)})`).join(', ')}.`);
      }
      const ensuite = aVenir.find((f) => f !== citee);
      if (ensuite) details.push(`Ensuite : ${ensuite.annonce ?? ensuite.sujet} à ${heure(ensuite.heure)}, dans ${duree(ensuite.heure - t)}.`);
      else details.push(`La boutique ferme à ${heure(hor.ferme)}, dans ${duree(hor.ferme - t)}.`);
      leConseil = conseil(t, jour);
    }
  }

  const amorce = titre.charAt(0).toLowerCase() + titre.slice(1);
  return {
    jour, minutes: t, ouvert, phase, lumiere: lumiere(t), horaires: hor,
    titre, amorce, heros: `Il est ${heure(t)}${INSECABLE}: ${amorce}`, statut, details, conseil: leConseil, lignes, prochain,
  };
}

/* ---------- Commander pour le lendemain ---------- */

/**
 * Les jours de retrait proposés : les `nombre` prochains jours d'ouverture, en partant de demain
 * (ou d'après-demain s'il est 17 h passées). Rend aussi la phrase qui dit où on en est.
 */
export function retraits(minutes, jour, nombre = 4) {
  const aTemps = minutes < LIMITE_COMMANDE;
  const jours = [];
  for (let k = 1; jours.length < nombre && k < 12; k++) {
    const j = (jour + k) % 7;
    // il faut que le jour soit ouvert, et que la veille à 17 h ne soit pas déjà passée
    if (!horaires(j) || (k === 1 && !aTemps)) continue;
    jours.push({ jour: j, ecart: k, nom: k === 1 ? `demain, ${JOURS[j]}` : k === 2 ? `après-demain, ${JOURS[j]}` : JOURS[j] });
  }
  const premier = jours[0];
  const demainFerme = !horaires((jour + 1) % 7);
  const debut = `Il est ${heure(minutes)}${INSECABLE}:`;
  let phrase;
  if (demainFerme) phrase = `${debut} demain, c’est lundi. On note pour ${JOURS[premier.jour]}.`;
  else if (aTemps) phrase = `${debut} il vous reste ${duree(LIMITE_COMMANDE - minutes)} pour commander pour demain.`;
  else phrase = `${debut} trop tard pour demain, la pâte est déjà comptée. On note pour ${JOURS[premier.jour]}.`;
  return { aTemps, jours, phrase };
}
