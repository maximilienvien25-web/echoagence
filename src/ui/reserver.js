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

  // Supabase : la demande est ajoutée à la table « demandes » (supabase/migrations), en arrière-plan,
  // avec la clé publique (elle ne permet que l'ajout). Message dans la zone role="status".
  const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
  const SUPABASE_CLE = import.meta.env.VITE_SUPABASE_ANON_KEY;
  formulaire.addEventListener('submit', async (e) => {
    e.preventDefault();
    const donnees = new FormData(formulaire);
    if (donnees.get('bot-field')) return; // piège à robots rempli : on ne fait rien
    const envoyer = formulaire.querySelector('[type="submit"]');
    envoyer.disabled = true;
    afficher('Envoi…');
    try {
      if (!SUPABASE_URL || !SUPABASE_CLE) throw new Error('Supabase non configuré');
      const reponse = await fetch(`${SUPABASE_URL}/rest/v1/demandes`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_CLE,
          Authorization: `Bearer ${SUPABASE_CLE}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          prenom: String(donnees.get('prenom') ?? '').trim(),
          telephone: String(donnees.get('telephone') ?? '').trim(),
          commerce: String(donnees.get('commerce') ?? '').trim(),
        }),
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
