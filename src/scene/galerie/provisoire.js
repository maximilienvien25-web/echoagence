// Écran provisoire d'un site (sans three.js) : dégradé de 2 couleurs de la palette + faux blocs d'interface.
// Sert de texture à la galerie WebGL et d'image à la galerie de repli.
function arrondi(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

export function dessinerProvisoire(site, largeur) {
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

  return toile;
}
