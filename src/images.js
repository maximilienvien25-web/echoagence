// Les images des scènes 3D, préparées hors du fil principal.
//
// Sans cela, le navigateur décode et convertit une image au moment où la scène la montre pour la première fois, et
// la page se fige pendant ce temps : de 20 à 100 ms par image, mesuré le 29 décembre (c'étaient les secousses à
// l'arrivée des cartes de l'accueil et à l'entrée de chaque écran de l'expérience). Ici, un travailleur décode
// l'image et la trace dans une toile ; ce qu'il rend part ensuite vers la carte graphique sans bloquer la page.
//
// Seulement pour des images sans transparence : une toile mélange la couleur à l'opacité.
import { Texture } from 'three';

let travailleur = null;
let hors = typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined';
let numero = 0;
const attentes = new Map();

function abandonner() {
  hors = true;
  for (const rendre of attentes.values()) rendre(null);
  attentes.clear();
}

function demander(message, transfert = []) {
  if (hors) return Promise.resolve(null);
  if (!travailleur) {
    try {
      travailleur = new Worker(new URL('./images.travail.js', import.meta.url));
      travailleur.onmessage = ({ data }) => {
        attentes.get(data.id)?.(data.image ?? null);
        attentes.delete(data.id);
      };
      travailleur.onerror = abandonner;
    } catch {
      abandonner();
      return Promise.resolve(null);
    }
  }
  return new Promise((rendre) => {
    const id = ++numero;
    attentes.set(id, rendre);
    travailleur.postMessage({ id, ...message }, transfert);
  });
}

/**
 * Une image à plaquer sur un objet, prête pour la carte graphique. Rend null si le navigateur ne sait pas faire :
 * à l'appelant de la charger alors à l'ancienne.
 */
export async function texturePrete(url) {
  // tête en bas : c'est ainsi que three.js envoie une photo (et il ne peut pas retourner lui-même ce genre d'image)
  const image = await demander({ url: new URL(url, location.href).href, retournee: true });
  if (!image) return null;
  const t = new Texture(image);
  t.needsUpdate = true;
  return t;
}

/** Les images d'un objet .glb : déjà chargées, mais pas encore décodées. Elles sont remplacées sur place. */
export async function preparerObjet(objet) {
  if (hors || typeof ImageBitmap === 'undefined') return;
  const sources = new Set();
  objet.traverse((o) => {
    for (const m of [].concat(o.material ?? [])) for (const v of Object.values(m)) if (v?.isTexture && v.image instanceof ImageBitmap) sources.add(v.source);
  });
  await Promise.all(
    [...sources].map(async (source) => {
      try {
        const avant = source.data;
        // une copie part chez le travailleur : si quelque chose échoue, l'image d'origine est intacte
        const copie = await createImageBitmap(avant);
        const image = await demander({ bitmap: copie, retournee: false }, [copie]);
        if (!image) return;
        source.data = image;
        source.needsUpdate = true;
        avant.close?.();
      } catch {
        /* l'image d'origine reste en place */
      }
    }),
  );
}
