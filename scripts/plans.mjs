// Ce que montre chaque étape (captures fixes, vidéos, planches comparées aux références).
const REF = '/Users/maximilien/Desktop/motion-rs-montre/prompts/echo-v3/references';

const lisse = (t) => t * t * (3 - 2 * t);
/** Valeur interpolée (en douceur) dans une suite d'images clés [temps, valeur]. */
export function cles(liste, t) {
  if (t <= liste[0][0]) return liste[0][1];
  for (let i = 1; i < liste.length; i++) {
    const [t1, v1] = liste[i];
    const [t0, v0] = liste[i - 1];
    if (t <= t1) return v0 + (v1 - v0) * lisse((t - t0) / (t1 - t0));
  }
  return liste[liste.length - 1][1];
}

const arrivee = async (o) => {
  await o.defiler(0);
  await o.avancer(90, 1 / 60); // fondu d'apparition + flottement installé
};

export const PLANS = {
  1: [
    {
      vues: [
        ['01-accueil', async (o) => o.defiler(0)],
        ['02-assombrissement-40', async (o) => (await o.defiler((await o.vh()) * (0.2 + 0.6 * 0.4)), o.attendreTransitions())],
        ['03-assombrissement-60', async (o) => (await o.defiler((await o.vh()) * (0.2 + 0.6 * 0.6)), o.attendreTransitions())],
        ['05-fin', async (o) => (await o.defiler(null), o.attendreTransitions())],
        ['06-reserver', async (o) => {
          await o.defiler(0);
          await o.attendreTransitions();
          await o.page.click('.entete [data-reserver]');
          await o.attendreTransitions();
        }],
      ],
    },
  ],
  2: [{ vues: [['01-accueil', arrivee]] }],
  3: [
    {
      ecrans: ['desktop'],
      vues: [
        ['01-attraction', async (o) => {
          await arrivee(o);
          await o.souris(150, 640);
          await o.avancer(60, 1 / 60);
        }],
      ],
    },
  ],
};

export const VIDEOS = {
  2: [
    {
      nom: 'flottement',
      duree: 10,
      preparer: arrivee,
      image: async () => {},
    },
    {
      nom: 'flottement-zoom-x2',
      ecran: 'desktop',
      duree: 10,
      requete: '',
      zoom: { x: 0, y: 450, width: 720, height: 450 },
      preparer: arrivee,
      image: async () => {},
    },
  ],
  3: [
    {
      nom: 'attraction-souris',
      duree: 16,
      preparer: arrivee,
      image: async (o, t) => {
        // Le curseur longe la pile de gauche, traverse le bas, remonte à droite, puis sort de la fenêtre.
        const x = cles([[0, 720], [1.5, 260], [4, 120], [6, 200], [9, 720], [11.5, 1280], [13, 1330], [14, 1500]], t);
        const y = cles([[0, 450], [1.5, 520], [4, 700], [6, 840], [9, 850], [11.5, 760], [13, 520], [14, 520]], t);
        await o.souris(Math.min(x, 1439), y);
        if (t > 13.9) await o.page.mouse.move(1439, 520).then(() => o.page.evaluate(() => document.documentElement.dispatchEvent(new PointerEvent('pointerleave'))));
      },
    },
  ],
  4: [
    {
      nom: 'sequence-aller-retour',
      duree: 20,
      preparer: arrivee,
      image: async (o, t) => {
        const vh = await o.vh();
        // Arrivée → défilement lent → seuil (chute) → arrêt pendant la chute → assombrissement → remontée → retour.
        const y = cles(
          [[0, 0], [1.2, 0], [3.2, 0.24 * vh], [5, 0.24 * vh], [7, 0.9 * vh], [9, 0.9 * vh], [12, 0], [20, 0]],
          t,
        );
        await o.defiler(Math.round(y));
      },
    },
  ],
};

export const PLANCHES = {
  1: [],
  2: [
    [
      'comparaison-accueil.png',
      [[`${REF}/01-accueil.png`, 'Référence 01-accueil.png'], ['01-accueil-desktop.png', 'Étape 2 — 1440 × 900']],
      'Arrivée : la pile de formes',
    ],
  ],
};
