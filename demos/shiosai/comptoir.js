// Shiosai : le comptoir, moment signature. On choisit le soir, le service, puis ses places sur le plan ; le
// récapitulatif suit en direct. Rien n'est envoyé : les places déjà prises sont un état de démonstration, tiré de
// la date (toujours le même pour un soir et un service donnés).

const INSECABLE = '\u00a0';
const PRIX = { 12: 95, 16: 135, sakes: 45 };
const NOMS = { 12: 'douze pièces', 16: 'seize pièces' };
const PLACES = 8;
const SOIRS = 10;

/** Un tirage reproductible à partir d'un texte. */
function tirage(texte) {
  let g = 2166136261;
  for (const c of texte) g = Math.imul(g ^ c.charCodeAt(0), 16777619);
  return () => {
    g = (g + 0x6d2b79f5) | 0;
    let t = Math.imul(g ^ (g >>> 15), 1 | g);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Les soirs d'ouverture à venir (du mardi au samedi), à partir de demain. */
function soirsAVenir() {
  const liste = [];
  const jour = new Date();
  jour.setHours(12, 0, 0, 0);
  const dire = (options) => new Intl.DateTimeFormat('fr-FR', options).format(jour);
  while (liste.length < SOIRS) {
    jour.setDate(jour.getDate() + 1);
    if (jour.getDay() < 2) continue; // dimanche, lundi : fermé
    liste.push({
      cle: `${jour.getFullYear()}-${String(jour.getMonth() + 1).padStart(2, '0')}-${String(jour.getDate()).padStart(2, '0')}`,
      court: dire({ weekday: 'short' }),
      date: jour.getDate(),
      mois: dire({ month: 'short' }),
      long: dire({ weekday: 'long', day: 'numeric', month: 'long' }).replace(/^(\S+ )1 /, '$11er '),
      samedi: jour.getDay() === 6,
      rang: liste.length,
    });
  }
  return liste;
}

/** Les places déjà prises (démonstration) : par deux le plus souvent, plus nombreuses pour les soirs proches. */
function placesPrises(soir, service) {
  const hasard = tirage(`${soir.cle} ${service}`);
  if (soir.samedi && soir.rang < 5 && service === '19 h') return new Set([1, 2, 3, 4, 5, 6, 7, 8]); // un service complet
  const combien = Math.max(1, Math.min(7, Math.round(4.2 - soir.rang * 0.35 + (soir.samedi ? 1.5 : 0) + (hasard() - 0.5) * 2.6)));
  const prises = new Set();
  let garde = 0;
  while (prises.size < combien && garde++ < 40) {
    const depart = 1 + Math.floor(hasard() * PLACES);
    prises.add(depart);
    if (hasard() < 0.75 && depart < PLACES && prises.size < combien) prises.add(depart + 1);
  }
  return prises;
}

/** « 3 », « 3 et 4 », « 3, 4 et 5 ». */
const enumerer = (mots) => (mots.length < 2 ? mots.join('') : `${mots.slice(0, -1).join(', ')} et ${mots.at(-1)}`);
const euros = (n) => `${n}${INSECABLE}€`;
const heure = (service) => service.replaceAll(' ', INSECABLE);
const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);

export function lancerComptoir() {
  const formulaire = document.querySelector('[data-reserver]');
  if (!formulaire) return;
  const boiteSoirs = formulaire.querySelector('[data-soirs]');
  const boutons = [...formulaire.querySelectorAll('[data-place]')];
  const legende = formulaire.querySelector('[data-legende]');
  const titre = formulaire.querySelector('[data-recap-titre]');
  const detail = formulaire.querySelector('[data-recap-detail]');
  const total = formulaire.querySelector('[data-recap-total]');
  const envoi = formulaire.querySelector('[data-envoi]');
  const message = formulaire.querySelector('[data-message]');
  const mots = new Map(boutons.map((b) => [Number(b.dataset.place), b.dataset.mot]));

  const soirs = soirsAVenir();
  boiteSoirs.innerHTML = soirs
    .map(
      (s, i) =>
        `<label class="soir"><input class="cache" type="radio" name="soir" value="${s.cle}"${i === 0 ? ' checked' : ''} aria-label="${s.long}" />` +
        `<span class="soir__jour" aria-hidden="true">${s.court}</span><span class="soir__date" aria-hidden="true">${s.date}</span><span class="soir__mois" aria-hidden="true">${s.mois}</span></label>`,
    )
    .join('');

  const choisies = new Set();
  const etat = () => {
    const donnees = new FormData(formulaire);
    const soir = soirs.find((s) => s.cle === donnees.get('soir')) ?? soirs[0];
    const service = donnees.get('service');
    return { soir, service, menu: Number(donnees.get('menu')), sakes: donnees.has('sakes'), prises: placesPrises(soir, service) };
  };

  /** Les places choisies, dites avec leur mot : « Places 3 et 4, face à la découpe. » */
  function direPlaces(numeros) {
    const groupes = new Map();
    for (const n of numeros) groupes.set(mots.get(n), [...(groupes.get(mots.get(n)) ?? []), n]);
    const morceaux = [...groupes].map(([mot, ns]) => `${ns.length > 1 ? 'places' : 'place'}${INSECABLE}${enumerer(ns.map(String))}, ${mot}`);
    return `${majuscule(morceaux.join(' ; '))}.`;
  }

  function legendeAuRepos(e) {
    if (choisies.size) return direPlaces([...choisies].sort((a, b) => a - b));
    const libres = PLACES - e.prises.size;
    if (!libres) return `Ce service est complet. Essayez l’autre service, ou un autre soir.`;
    return `Touchez un tabouret pour le choisir. ${libres > 1 ? `${libres} places sont libres` : 'Une place est libre'} à ce service.`;
  }

  function peindre() {
    const e = etat();
    for (const n of [...choisies]) if (e.prises.has(n)) choisies.delete(n); // le soir a changé : une place choisie est prise
    const numeros = [...choisies].sort((a, b) => a - b);

    for (const b of boutons) {
      const n = Number(b.dataset.place);
      const prise = e.prises.has(n);
      b.disabled = prise;
      b.setAttribute('aria-pressed', String(choisies.has(n)));
      b.setAttribute('aria-label', `Place ${n}, ${b.dataset.mot}, ${prise ? 'déjà prise' : choisies.has(n) ? 'choisie' : 'libre'}`);
      formulaire.querySelector(`[data-couvert="${n}"]`).classList.toggle('est-mis', choisies.has(n));
    }

    // L'état de chaque service, pour le soir choisi.
    for (const el of formulaire.querySelectorAll('[data-etat]')) {
      const libres = PLACES - placesPrises(e.soir, el.dataset.etat).size;
      el.textContent = libres ? `${libres} place${libres > 1 ? 's' : ''} libre${libres > 1 ? 's' : ''}` : 'Complet';
      el.classList.toggle('est-libre', libres > 0);
    }

    legende.textContent = legendeAuRepos(e);
    const n = numeros.length;
    if (!n) {
      titre.textContent = 'Aucune place choisie.';
      detail.textContent = `${majuscule(e.soir.long)}, ${heure(e.service)}. Touchez un tabouret sur le plan.`;
      total.hidden = true;
    } else {
      titre.textContent = `${n} place${n > 1 ? 's' : ''}, ${e.soir.long}, ${heure(e.service)}.`;
      detail.textContent = direPlaces(numeros);
      const lignes = [`Omakase ${NOMS[e.menu]}, ${n}${INSECABLE}×${INSECABLE}${euros(PRIX[e.menu])}`];
      if (e.sakes) lignes.push(`accord sakés, ${n}${INSECABLE}×${INSECABLE}${euros(PRIX.sakes)}`);
      total.hidden = false;
      total.innerHTML = `<span>${lignes.join(' ; ')}</span><b>${euros(n * (PRIX[e.menu] + (e.sakes ? PRIX.sakes : 0)))}</b>`;
    }
    message.textContent = '';
    message.classList.remove('est-dit');
  }

  // Toucher un tabouret : la place s'allume, un couvert se pose devant.
  for (const b of boutons) {
    const n = Number(b.dataset.place);
    b.addEventListener('click', () => {
      if (choisies.has(n)) choisies.delete(n);
      else choisies.add(n);
      peindre();
    });
    const montrer = () => (legende.textContent = `Place${INSECABLE}${n}, ${b.dataset.mot}${b.disabled ? ' : déjà prise à ce service' : ''}.`);
    const cacher = () => (legende.textContent = legendeAuRepos(etat()));
    b.addEventListener('pointerenter', (ev) => ev.pointerType === 'mouse' && montrer());
    b.addEventListener('pointerleave', (ev) => ev.pointerType === 'mouse' && cacher());
    b.addEventListener('focus', () => b.matches(':focus-visible') && montrer());
    b.addEventListener('blur', cacher);
  }
  formulaire.addEventListener('change', (ev) => ev.target.matches('[name=soir], [name=service], [name=menu], [name=sakes]') && peindre());

  // « Demander ces places » : rien ne part, et on le dit.
  envoi.disabled = false;
  formulaire.addEventListener('submit', (ev) => {
    ev.preventDefault();
    message.classList.remove('est-dit');
    if (!choisies.size) {
      message.textContent = 'Choisissez d’abord une place sur le plan.';
      boutons.find((b) => !b.disabled)?.focus();
      return;
    }
    if (!formulaire.reportValidity()) return;
    message.textContent = `Démonstration${INSECABLE}: rien n’a été envoyé.`;
    message.classList.add('est-dit');
  });

  // Au départ : le premier soir, et le premier service où il reste de la place.
  const premier = etat();
  if (premier.prises.size === PLACES) formulaire.querySelector('[name=service][value="21 h 15"]').checked = true;
  peindre();
}
