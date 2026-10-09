// Textures des écrans : la capture du site (webp 1600 × 1000) ou, en attendant,
// un dégradé de 2 couleurs de la palette + de faux blocs d'interface (§7.3).
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, TextureLoader } from 'three';

function arrondi(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function provisoire(site, largeur) {
  const L = largeur;
  const H = Math.round(largeur / 1.6);
  const k = L / 1600;
  const toile = document.createElement('canvas');
  toile.width = L;
  toile.height = H;
  const ctx = toile.getContext('2d');
  const [c1, c2] = site.couleurs;

  const fond = ctx.createLinearGradient(0, 0, L, H);
  fond.addColorStop(0, c1);
  fond.addColorStop(1, c2);
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, L, H);

  // Lueur douce, comme une photo d'en-tête
  const lueur = ctx.createRadialGradient(L * 0.62, H * 0.38, 0, L * 0.62, H * 0.38, L * 0.55);
  lueur.addColorStop(0, 'rgba(255,255,255,0.22)');
  lueur.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = lueur;
  ctx.fillRect(0, 0, L, H);

  // Barre de navigation, bloc titre, ligne de texte, bouton
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  arrondi(ctx, 70 * k, 62 * k, 0.32 * L, 20 * k, 10 * k);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 3; i++) arrondi(ctx, L - (420 - i * 120) * k, 62 * k, 84 * k, 20 * k, 10 * k);
  ctx.fillStyle = 'rgba(255,255,255,0.24)';
  arrondi(ctx, 70 * k, 190 * k, 0.6 * L, 110 * k, 18 * k);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  arrondi(ctx, 70 * k, 330 * k, 0.42 * L, 26 * k, 13 * k);
  arrondi(ctx, 70 * k, 376 * k, 0.34 * L, 26 * k, 13 * k);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  arrondi(ctx, 70 * k, H - 150 * k, 0.26 * L, 64 * k, 32 * k);

  const texture = new CanvasTexture(toile);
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

