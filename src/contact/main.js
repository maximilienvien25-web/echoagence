// Page contact : l'adresse à copier, et un message préparé ici puis ouvert dans la messagerie du visiteur.
// Aucun envoi depuis le site (pas de serveur) : Gmail, Outlook ou l'application mail s'ouvre avec le message rempli.
import './style.css';
import { ADRESSE, composer, lienMessagerie } from './message.js';

const formulaire = document.querySelector('.message');
const champ = formulaire.elements.message;
const erreur = document.querySelector('#message-erreur');
const etatAdresse = document.querySelector('.adresse__etat');
const etatMessage = document.querySelector('.message__etat');
const NOMS = { gmail: 'Gmail', outlook: 'Outlook', appli: 'votre application mail' };

const lire = () => composer(Object.fromEntries(new FormData(formulaire)));

/** Vrai si le message est écrit ; sinon l'erreur s'affiche sous le champ, qui reprend le focus. */
function verifier() {
  const vide = !champ.value.trim();
  erreur.hidden = !vide;
  champ.setAttribute('aria-invalid', String(vide));
  if (vide) champ.focus();
  return !vide;
}
champ.addEventListener('input', () => {
  if (!erreur.hidden && champ.value.trim()) verifier();
});

async function copier(texte) {
  try {
    await navigator.clipboard.writeText(texte);
    return true;
  } catch {
    // presse-papiers refusé (vieux navigateur, page non sécurisée) : l'ancienne méthode
    const zone = Object.assign(document.createElement('textarea'), { value: texte });
    zone.setAttribute('readonly', '');
    zone.style.cssText = 'position:fixed;opacity:0';
    document.body.append(zone);
    zone.select();
    let fait = false;
    try {
      fait = document.execCommand('copy');
    } catch {}
    zone.remove();
    return fait;
  }
}

for (const bouton of document.querySelectorAll('[data-copier]')) {
  bouton.addEventListener('click', async () => {
    if (bouton.dataset.copier === 'adresse') {
      etatAdresse.textContent = (await copier(ADRESSE)) ? 'Adresse copiée.' : 'La copie n’a pas marché : sélectionnez l’adresse à la main.';
      return;
    }
    if (!verifier()) return;
    const { objet, corps } = lire();
    etatMessage.textContent = (await copier(`${objet}\n\n${corps}`))
      ? `Message copié. Collez-le dans un mail à ${ADRESSE}.`
      : 'La copie n’a pas marché : sélectionnez votre message à la main.';
  });
}

formulaire.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!verifier()) return;
  const via = e.submitter?.value ?? 'appli';
  const lien = lienMessagerie(via, lire());
  if (via === 'appli') window.location.href = lien;
  else window.open(lien, '_blank', 'noopener');
  etatMessage.textContent = `Votre message s’ouvre dans ${NOMS[via]} : il vous reste à l’envoyer.`;
});
