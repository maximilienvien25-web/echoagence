// Textures des écrans : la capture du site (webp 1600 × 1000) ou, en attendant,
// un dégradé de 2 couleurs de la palette + de faux blocs d'interface (§7.3).
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, TextureLoader } from 'three';
import { dessinerProvisoire } from './provisoire.js';

function provisoire(site, largeur) {
  const texture = new CanvasTexture(dessinerProvisoire(site, largeur));
  texture.colorSpace = NoColorSpace;
  return texture;
}

/** Une texture par site ; les vraies captures sont chargées à la demande (à l'approche de la galerie). */
export function texturesSites(sites, { largeurProvisoire = 1280, anisotropie = 4 } = {}) {
  const chargeur = new TextureLoader();
  return sites.map((site) => {
    const texture = provisoire(site, largeurProvisoire);
    if (site.image) {
      chargeur.load(site.image, (img) => {
        texture.image = img.image;
        texture.colorSpace = NoColorSpace;
        texture.needsUpdate = true;
      });
    }
    texture.generateMipmaps = true;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = LinearFilter;
    texture.anisotropy = anisotropie;
    return texture;
  });
}

