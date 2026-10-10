// Textures de la galerie : écrans des sites (page pleine qui défile, ou capture 16:10, ou provisoire),
// écran final, numéros gravés, logo du fond. Chargées à l'approche de la galerie.
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, TextureLoader } from 'three';
import {
  couleurMoyenne,
  dessinerEcranFinal,
  dessinerLogo,
  dessinerNumero,
  dessinerPageProvisoire,
  dessinerPlaqueDoree,
} from './provisoire.js';

const PAGES_PROVISOIRES = 3.2;

function preparer(texture, anisotropie) {
  texture.colorSpace = NoColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = anisotropie;
  return texture;
}

const chargeur = new TextureLoader();

/**
 * Texture d'un écran : { texture, fenetre, teinte } (préparés un par un, sans à-coup).
 * fenetre = part de la hauteur de la texture visible dans l'écran (1 = pas de défilement).
 */
export function textureEcran(site, { largeur = 1280, anisotropie = 4 } = {}) {
  if (site.final) {
    const toile = dessinerEcranFinal(largeur);
    return { texture: preparer(new CanvasTexture(toile), anisotropie), fenetre: 1, teinte: [0.95, 0.92, 0.86] };
  }
  const toile = dessinerPageProvisoire(site, largeur, PAGES_PROVISOIRES);
  const entree = {
    texture: preparer(new CanvasTexture(toile), anisotropie),
    fenetre: 1 / PAGES_PROVISOIRES,
    teinte: couleurMoyenne(toile),
  };
  const source = site.pagePleine ?? site.image;
  if (source) {
    chargeur.load(source, (t) => {
      const img = t.image;
      // Taille différente de l'écran provisoire : on libère la texture du GPU, elle sera recréée à la bonne taille.
      entree.texture.dispose();
      entree.texture.image = img;
      entree.texture.needsUpdate = true;
      entree.fenetre = site.pagePleine ? Math.min(1, img.width / 1.6 / img.height) : 1;
      entree.teinte = couleurMoyenne(img);
    });
  }
  return entree;
}

export function textureNumero(n, anisotropie = 4) {
  return preparer(new CanvasTexture(dessinerNumero(n)), anisotropie);
}

export function texturePlaqueDoree(titre, anisotropie = 4) {
  return preparer(new CanvasTexture(dessinerPlaqueDoree(titre)), anisotropie);
}

export function textureLogo(anisotropie = 4) {
  const { toile, lettres } = dessinerLogo();
  const t = preparer(new CanvasTexture(toile), anisotropie);
  t.userData.lettres = lettres;
  return t;
}
