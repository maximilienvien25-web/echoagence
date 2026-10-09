// Bouton « Réserver » → <dialog> « Réserver un appel » (§2).
// La cible du bouton reste [À CONFIRMER] (voir TODO.md).
// <dialog> modal : focus piégé et Échap natifs ; le focus revient au bouton à la fermeture.

export function initReserver({ defilement }) {
  const dialogue = document.getElementById('reserver');
  const formulaire = dialogue.querySelector('form');
  const statut = dialogue.querySelector('.statut');
  let declencheur = null;

  document.querySelectorAll('[data-reserver]').forEach((bouton) =>
    bouton.addEventListener('click', () => {
      declencheur = bouton;
      dialogue.showModal();
      defilement.bloquer();
    }),
  );

  dialogue.addEventListener('close', () => {
    defilement.liberer();
    declencheur?.focus({ preventScroll: true });
  });

  // Clic sur le fond assombri → fermeture.
  dialogue.addEventListener('click', (e) => {
    if (e.target === dialogue) dialogue.close();
  });
  dialogue.querySelector('[data-fermer]').addEventListener('click', () => dialogue.close());

  // Netlify Forms : envoi en arrière-plan, message dans la zone role="status".
  formulaire.addEventListener('submit', async (e) => {
    e.preventDefault();
    const envoyer = formulaire.querySelector('[type="submit"]');
    envoyer.disabled = true;
    afficher('Envoi…');
    try {
      const reponse = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(formulaire)).toString(),
      });
      if (!reponse.ok) throw new Error(String(reponse.status));
      formulaire.reset();
      afficher('Merci, votre demande est bien envoyée.');
    } catch {
      afficher('L’envoi n’a pas abouti. Appelez-nous au 07 71 27 58 59.', true);
    } finally {
      envoyer.disabled = false;
    }
  });

  function afficher(texte, erreur = false) {
    statut.textContent = texte;
    statut.classList.toggle('statut--erreur', erreur);
  }
}
