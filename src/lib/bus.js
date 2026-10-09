// Petit bus d'évènements entre modules (défilement, scènes, panneau ?debug).
const cible = new EventTarget();

export const bus = {
  on(type, fn) {
    const relais = (e) => fn(e.detail);
    cible.addEventListener(type, relais);
    return () => cible.removeEventListener(type, relais);
  },
  emit(type, detail) {
    cible.dispatchEvent(new CustomEvent(type, { detail }));
  },
};
