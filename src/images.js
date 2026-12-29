// Les images des scènes 3D, préparées hors du fil principal.
//
// Sans cela, le navigateur décode et convertit une image au moment où la scène la montre pour la première fois, et
// la page se fige pendant ce temps : de 20 à 100 ms par image, mesuré le 29 décembre (c'étaient les secousses à
// l'arrivée des cartes de l'accueil et à l'entrée de chaque écran de l'expérience). Ici, un travailleur décode
// l'image et la trace dans une toile ; ce qu'il rend part ensuite vers la carte graphique sans bloquer la page.
//
// Seulement pour des images sans transparence : une toile mélange la couleur à l'opacité.
//
// C'est aussi ici que les images sont réduites pour les téléphones (« max », le plus grand côté permis). Une image de
// 2048 points de côté occupe 21 Mo dans la carte graphique, et autant dans la mémoire de la page : les quatre verres
// de l'expérience en demandaient 256 à eux seuls, et Safari sur iPhone fermait la page (écran noir, puis la page
// rechargée, le 29 décembre).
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
/** max : le plus grand côté permis ; format : largeur / hauteur, pour ne garder que le haut d'une image plus haute. */
export async function texturePrete(url, { max = 0, format = 0 } = {}) {
  // tête en bas : c'est ainsi que three.js envoie une photo (et il ne peut pas retourner lui-même ce genre d'image)
  const image = await demander({ url: new URL(url, location.href).href, retournee: true, max, format });
  if (!image) return null;
  const t = new Texture(image);
  t.needsUpdate = true;
  return t;
}

const estBitmap = (x) => typeof ImageBitmap !== 'undefined' && x instanceof ImageBitmap;
const COULEURS = ['map', 'emissiveMap']; // ce qu'on voit tel quel ; le reste (relief, rugosité…) supporte d'être plus petit

/** Réduit une image sur place, dans le fil de la page (navigateur sans travailleur, ou image d'un autre genre). */
function reduire(source, limite) {
  const avant = source.data;
  const k = limite / Math.max(avant.width, avant.height);
  if (!(k < 1) || typeof document === 'undefined') return;
  const toile = document.createElement('canvas');
  toile.width = Math.max(1, Math.round(avant.width * k));
  toile.height = Math.max(1, Math.round(avant.height * k));
  const x = toile.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(avant, 0, 0, toile.width, toile.height);
  source.data = toile;
  source.needsUpdate = true;
  avant.close?.();
}

/**
 * Les images d'un objet .glb : déjà chargées, mais pas encore décodées. Elles sont remplacées sur place.
 * max : le plus grand côté permis pour une image de couleur ; maxAutres : pour les autres (relief, rugosité, métal).
 */
export async function preparerObjet(objet, { max = Infinity, maxAutres = max } = {}) {
  const sources = new Map(); // une image → le plus grand côté qu'on lui laisse
  objet.traverse((o) => {
    for (const m of [].concat(o.material ?? [])) {
      for (const [nom, v] of Object.entries(m)) {
        if (!v?.isTexture || !v.image?.width) continue;
        const limite = COULEURS.includes(nom) ? max : maxAutres;
        sources.set(v.source, Math.max(sources.get(v.source) ?? 0, limite));
      }
    }
  });
  await Promise.all(
    [...sources].map(async ([source, limite]) => {
      try {
        const avant = source.data;
        if (!estBitmap(avant) || hors) return reduire(source, limite);
        // une copie part chez le travailleur : si quelque chose échoue, l'image d'origine est intacte
        const copie = await createImageBitmap(avant);
        const image = await demander({ bitmap: copie, retournee: false, max: Number.isFinite(limite) ? limite : 0 }, [copie]);
        if (!image) return reduire(source, limite);
        source.data = image;
        source.needsUpdate = true;
        avant.close?.();
      } catch {
        /* l'image d'origine reste en place */
      }
    }),
  );
}
