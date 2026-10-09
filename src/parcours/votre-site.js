// L'écran « Votre site ici » de la télé : une maquette vide, en pointillés, qui attend son commerce.
// Le même canvas sert à l'écran (DOM) et à la texture des carrés qui forment le bouton Réserver.
export const ECRAN_TELE = { l: 972, h: 816 }; // 2 × l'écran de la télé (486 × 408)

const POLICE = "'Mona Sans', 'Mona Sans repli', system-ui, sans-serif";

function arrondi(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export async function dessinerVotreSite() {
  try {
    await Promise.all([document.fonts.load(`800 120px 'Mona Sans'`), document.fonts.load(`600 20px 'Mona Sans'`)]);
  } catch {
    /* police de repli */
  }
  const { l: L, h: H } = ECRAN_TELE;
  const c = document.createElement('canvas');
  c.width = L;
  c.height = H;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#F5EFE3';
  ctx.fillRect(0, 0, L, H);

  // Maquette vide en pointillés : barre de navigation, image, trois blocs
  ctx.strokeStyle = 'rgba(60, 45, 30, 0.38)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]);
  arrondi(ctx, 70, 64, 150, 34, 8);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(L - 420 + i * 110, 81);
    ctx.lineTo(L - 350 + i * 110, 81);
    ctx.stroke();
  }
  arrondi(ctx, 70, 600, 250, 140, 16);
  ctx.stroke();
  arrondi(ctx, 361, 600, 250, 140, 16);
  ctx.stroke();
  arrondi(ctx, 652, 600, 250, 140, 16);
  ctx.stroke();
  ctx.setLineDash([]);

  // « Votre site ici. » : « ici » reprend le dégradé du mot « vu » de l'accueil
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `800 132px ${POLICE}`;
  ctx.fillStyle = '#0B0B12';
  ctx.fillText('Votre site', L / 2, 330);
  const ici = 'ici.';
  const largeur = ctx.measureText(ici).width;
  const g = ctx.createLinearGradient(L / 2 - largeur / 2, 0, L / 2 + largeur / 2, 0);
  g.addColorStop(0, '#3B5BFF');
  g.addColorStop(1, '#8B5CF6');
  ctx.fillStyle = g;
  ctx.fillText(ici, L / 2, 470);

  return c;
}
