// La réservation : un formulaire de démonstration. Rien ne part, rien n’est gardé, et la réponse le dit.
const OUVERT = [2, 3, 4, 5, 6]; // du mardi au samedi
const PIECES = {
  cote: 'une côte de bœuf de 45 jours',
  'cote-60': 'une côte de bœuf de 60 jours',
  entrecote: 'une entrecôte',
  'faux-filet': 'un faux-filet',
  filet: 'un filet en cœur',
  onglet: 'un onglet',
  bavette: 'une bavette d’aloyau',
  paleron: 'un paleron sous la cendre',
};

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const jourDe = (valeur) => (valeur ? new Date(`${valeur}T12:00:00`) : null);

function enToutesLettres(date) {
  const texte = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
  return date.getDate() === 1 ? texte.replace(' 1 ', ' 1er ') : texte;
}

export function lancerReservation(formulaire) {
  if (!formulaire) return;
  const champ = (nom) => formulaire.elements[nom];
  const retour = formulaire.querySelector('[data-retour]');

  // Le jour proposé : le prochain soir d’ouverture.
  const aujourdhui = new Date();
  const prochain = new Date(aujourdhui);
  while (!OUVERT.includes(prochain.getDay())) prochain.setDate(prochain.getDate() + 1);
  champ('jour').min = iso(aujourdhui);
  champ('jour').value = iso(prochain);

  // Les couverts : moins, plus, entre 1 et 10.
  const couverts = champ('couverts');
  formulaire.querySelectorAll('[data-pas]').forEach((b) =>
    b.addEventListener('click', () => {
      couverts.value = String(Math.min(10, Math.max(1, (Number(couverts.value) || 1) + Number(b.dataset.pas))));
    }),
  );

  const signaler = (nom, message) => {
    const zone = formulaire.querySelector(`[data-erreur="${nom}"]`);
    const el = champ(nom);
    el.setAttribute('aria-invalid', String(Boolean(message)));
    if (!zone) return;
    zone.textContent = message || '';
    zone.hidden = !message;
    if (message) el.setAttribute('aria-describedby', zone.id);
    else el.removeAttribute('aria-describedby');
  };

  function verifier() {
    const erreurs = {};
    const jour = jourDe(champ('jour').value);
    if (!jour || Number.isNaN(jour.getTime())) erreurs.jour = 'Choisissez un jour.';
    else if (iso(jour) < iso(aujourdhui)) erreurs.jour = 'Ce jour est passé.';
    else if (!OUVERT.includes(jour.getDay())) erreurs.jour = 'Nous sommes fermés le dimanche et le lundi.';
    const n = Number(couverts.value);
    if (!Number.isInteger(n) || n < 1 || n > 10) erreurs.couverts = 'De 1 à 10 couverts. Au-delà, appelez-nous.';
    if (champ('piece').value === 'cote-60' && jour && !erreurs.jour && ![5, 6].includes(jour.getDay())) erreurs.piece = 'La côte de 60 jours ne sort que le vendredi et le samedi.';
    if (!champ('nom').value.trim()) erreurs.nom = 'Il nous faut un nom pour la table.';
    if (champ('tel').value.replace(/\D/g, '').length < 9) erreurs.tel = 'Un numéro où vous joindre, avec ses dix chiffres.';
    return erreurs;
  }

  formulaire.addEventListener('submit', (e) => {
    e.preventDefault();
    const erreurs = verifier();
    ['jour', 'couverts', 'piece', 'nom', 'tel'].forEach((nom) => signaler(nom, erreurs[nom]));
    const premier = Object.keys(erreurs)[0];
    if (premier) {
      retour.replaceChildren();
      champ(premier).focus();
      return;
    }
    const n = Number(couverts.value);
    const piece = PIECES[champ('piece').value];
    const titre = document.createElement('strong');
    titre.textContent = 'Démonstration : rien n’a été envoyé.';
    const suite = document.createTextNode(
      `Sur le vrai site, la demande partirait au restaurant : une table pour ${n === 1 ? 'une personne' : `${n} personnes`}, ${enToutesLettres(jourDe(champ('jour').value))} à ${champ('heure').value.replace(/ /g, '\u00a0')}, au nom de ${champ('nom').value.trim()}${piece ? `, et ${piece} à mettre de côté` : ''}.`,
    );
    retour.replaceChildren(titre, suite);
  });

  // Une erreur s’efface dès qu’on corrige le champ.
  formulaire.addEventListener('input', (e) => e.target.name && signaler(e.target.name, ''));
}
