// Visuels dessinés (sans three.js) : écrans provisoires des sites, page pleine provisoire qui défile,
// écran final « Votre site ici », numéros gravés, logo « echo » du fond du couloir.
// Aucun texte n'est inventé : les écrans provisoires ne contiennent que de faux blocs d'interface.

const POLICE = "'Mona Sans', 'Mona Sans repli', system-ui, sans-serif";

function arrondi(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function toile(L, H) {
  const c = document.createElement('canvas');
  c.width = L;
  c.height = H;
  return [c, c.getContext('2d')];
}

/** En-tête d'un faux site : dégradé, lueur, barre de navigation, bloc titre, lignes, bouton. */
function enTete(ctx, site, L, H, k) {
  const [c1, c2] = site.couleurs;
  const fond = ctx.createLinearGradient(0, 0, L, H);
  fond.addColorStop(0, c1);
  fond.addColorStop(1, c2);
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, L, H);
  const lueur = ctx.createRadialGradient(L * 0.62, H * 0.38, 0, L * 0.62, H * 0.38, L * 0.55);
  lueur.addColorStop(0, 'rgba(255,255,255,0.22)');
  lueur.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = lueur;
  ctx.fillRect(0, 0, L, H);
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
}

/** Écran provisoire 16:10. */
export function dessinerProvisoire(site, largeur) {
  const L = largeur;
  const H = Math.round(largeur / 1.6);
  const [c, ctx] = toile(L, H);
  enTete(ctx, site, L, H, L / 1600);
  return c;
}

/** Page pleine provisoire (≈ 3,2 écrans de haut) : elle défile dans l'écran comme si on naviguait. */
export function dessinerPageProvisoire(site, largeur, pages = 3.2) {
  const L = largeur;
  const He = Math.round(largeur / 1.6);
  const H = Math.round(He * pages);
  const k = L / 1600;
  const [c, ctx] = toile(L, H);
  const [c1, c2] = site.couleurs;

  ctx.fillStyle = '#F4F3F8';
  ctx.fillRect(0, 0, L, H);
  enTete(ctx, site, L, He, k);

  let y = He + 110 * k;
  // Trois cartes
  const larg = (L - 70 * k * 2 - 40 * k * 2) / 3;
  for (let i = 0; i < 3; i++) {
    const x = 70 * k + i * (larg + 40 * k);
    const g = ctx.createLinearGradient(x, y, x + larg, y + 300 * k);
    g.addColorStop(0, i % 2 ? c2 : c1);
    g.addColorStop(1, i % 2 ? c1 : c2);
    ctx.fillStyle = g;
    ctx.globalAlpha = 0.85;
    arrondi(ctx, x, y, larg, 300 * k, 22 * k);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(11,11,18,0.75)';
    arrondi(ctx, x, y + 330 * k, larg * 0.7, 22 * k, 11 * k);
    ctx.fillStyle = 'rgba(11,11,18,0.25)';
    arrondi(ctx, x, y + 372 * k, larg * 0.9, 16 * k, 8 * k);
    arrondi(ctx, x, y + 402 * k, larg * 0.6, 16 * k, 8 * k);
  }
  y += 520 * k;

  // Bandeau image
  const bande = ctx.createLinearGradient(0, y, L, y + 420 * k);
  bande.addColorStop(0, c2);
  bande.addColorStop(1, c1);
  ctx.fillStyle = bande;
  ctx.fillRect(0, y, L, 420 * k);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  arrondi(ctx, 70 * k, y + 150 * k, 0.4 * L, 40 * k, 20 * k);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  arrondi(ctx, 70 * k, y + 214 * k, 0.3 * L, 22 * k, 11 * k);
  y += 520 * k;

  // Deux colonnes : texte + image
  ctx.fillStyle = 'rgba(11,11,18,0.8)';
  arrondi(ctx, 70 * k, y, 0.36 * L, 34 * k, 17 * k);
  ctx.fillStyle = 'rgba(11,11,18,0.22)';
  for (let i = 0; i < 6; i++) arrondi(ctx, 70 * k, y + 70 * k + i * 36 * k, (0.4 - (i % 3) * 0.05) * L, 16 * k, 8 * k);
  const img = ctx.createLinearGradient(L * 0.52, y, L - 70 * k, y + 330 * k);
  img.addColorStop(0, c1);
  img.addColorStop(1, c2);
  ctx.fillStyle = img;
  arrondi(ctx, L * 0.52, y - 10 * k, L * 0.48 - 70 * k, 340 * k, 22 * k);
  y += 430 * k;

  // Pied de page sombre
  ctx.fillStyle = '#0E0E16';
  ctx.fillRect(0, y, L, H - y);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  arrondi(ctx, 70 * k, y + 70 * k, 0.16 * L, 22 * k, 11 * k);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  for (let i = 0; i < 3; i++) arrondi(ctx, L * (0.45 + i * 0.16), y + 74 * k, 0.1 * L, 14 * k, 7 * k);
  return c;
}

/** 7e écran : vide, éclairé, « Votre site ici ». */
export function dessinerEcranFinal(largeur) {
  const L = largeur;
  const H = Math.round(largeur / 1.6);
  const k = L / 1600;
  const [c, ctx] = toile(L, H);
  const police = (graisse, taille) => {
    ctx.font = `${graisse} ${taille * k}px ${POLICE}`;
    if ('fontStretch' in ctx) ctx.fontStretch = 'semi-expanded';
  };
  // Une page claire qui n'attend plus que son contenu : papier chaud, reflets bleu et violet d'echo.
  ctx.fillStyle = '#F6F4F0';
  ctx.fillRect(0, 0, L, H);
  for (const [x, y, r, couleur] of [
    [0.12, 0.2, 0.6, 'rgba(59, 91, 255, 0.16)'],
    [0.92, 0.85, 0.65, 'rgba(139, 92, 246, 0.16)'],
  ]) {
    const g = ctx.createRadialGradient(L * x, H * y, 0, L * x, H * y, L * r);
    g.addColorStop(0, couleur);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, L, H);
  }
  // Barre de navigateur : trois points et l'adresse à venir
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(0, 0, L, 64 * k);
  ctx.fillStyle = 'rgba(11,11,18,0.08)';
  ctx.fillRect(0, 64 * k, L, 1.5 * k);
  ['#FF6159', '#FFBD2E', '#28C941'].forEach((teinte, i) => {
    ctx.fillStyle = teinte;
    ctx.beginPath();
    ctx.arc((40 + i * 30) * k, 32 * k, 8 * k, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = 'rgba(11,11,18,0.06)';
  arrondi(ctx, L / 2 - 230 * k, 16 * k, 460 * k, 32 * k, 16 * k);
  ctx.fillStyle = 'rgba(11,11,18,0.5)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  police(500, 19);
  ctx.fillText('votre-site.fr', L / 2, 33 * k);
  // Menu esquissé
  ctx.fillStyle = '#0B0B12';
  arrondi(ctx, 90 * k, 110 * k, 120 * k, 30 * k, 15 * k);
  ctx.fillStyle = 'rgba(11,11,18,0.16)';
  for (let i = 0; i < 3; i++) arrondi(ctx, (1110 + i * 140) * k, 118 * k, 100 * k, 14 * k, 7 * k);
  // Le titre : « ici » dans le dégradé du « vu » de l'accueil
  police(800, 156);
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${-0.045 * 156 * k}px`;
  const debut = 'Votre site ';
  const lDebut = ctx.measureText(debut).width;
  const lIci = ctx.measureText('ici').width;
  const x0 = L / 2 - (lDebut + lIci) / 2;
  const yTitre = H * 0.44;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0B0B12';
  ctx.fillText(debut, x0, yTitre);
  const vu = ctx.createLinearGradient(x0 + lDebut, 0, x0 + lDebut + lIci, 0);
  vu.addColorStop(0, '#3B5BFF');
  vu.addColorStop(1, '#8B5CF6');
  ctx.fillStyle = vu;
  ctx.fillText('ici', x0 + lDebut, yTitre);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  // Bouton
  ctx.fillStyle = '#0B0B12';
  arrondi(ctx, L / 2 - 170 * k, H * 0.44 + 110 * k, 340 * k, 76 * k, 38 * k);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  police(650, 26);
  ctx.fillText('Réserver un appel  →', L / 2, H * 0.44 + 149 * k);
  // Trois cartes vides, en verre clair
  for (let i = 0; i < 3; i++) {
    const x = (90 + i * 485) * k;
    const y = 800 * k;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    arrondi(ctx, x, y, 450 * k, 160 * k, 20 * k);
    ctx.strokeStyle = 'rgba(11,11,18,0.08)';
    ctx.lineWidth = 1.5 * k;
    ctx.beginPath();
    ctx.roundRect(x, y, 450 * k, 160 * k, 20 * k);
    ctx.stroke();
    const g = ctx.createLinearGradient(x, y, x + 120 * k, y + 120 * k);
    g.addColorStop(0, 'rgba(59, 91, 255, 0.22)');
    g.addColorStop(1, 'rgba(139, 92, 246, 0.22)');
    ctx.fillStyle = g;
    arrondi(ctx, x + 22 * k, y + 22 * k, 116 * k, 116 * k, 14 * k);
    ctx.fillStyle = 'rgba(11,11,18,0.18)';
    arrondi(ctx, x + 162 * k, y + 44 * k, 220 * k, 16 * k, 8 * k);
    ctx.fillStyle = 'rgba(11,11,18,0.09)';
    arrondi(ctx, x + 162 * k, y + 80 * k, 250 * k, 12 * k, 6 * k);
    arrondi(ctx, x + 162 * k, y + 104 * k, 180 * k, 12 * k, 6 * k);
  }
  return c;
}

/** Numéro gravé sous un écran (« 01 »). */
export function dessinerNumero(n) {
  const [c, ctx] = toile(512, 128);
  const texte = String(n).padStart(2, '0');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 92px ${POLICE}`;
  if ('fontStretch' in ctx) ctx.fontStretch = 'semi-expanded';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '-2px';
  // gravure : ombre portée sombre en haut, reflet clair en bas
  ctx.fillStyle = 'rgba(0,0,0,0.85)';
  ctx.fillText(texte, 256, 62);
  ctx.fillStyle = 'rgba(255,248,236,0.5)';
  ctx.fillText(texte, 256, 67);
  ctx.fillStyle = 'rgba(176,168,156,0.9)';
  ctx.fillText(texte, 256, 64);
  return c;
}

/** Petite plaque dorée de musée, avec le nom du site gravé. */
export function dessinerPlaqueDoree(titre) {
  const [c, ctx] = toile(640, 160);
  const g = ctx.createLinearGradient(0, 0, 640, 160);
  g.addColorStop(0, '#8A6A2E');
  g.addColorStop(0.35, '#E6C874');
  g.addColorStop(0.55, '#B98F3E');
  g.addColorStop(0.8, '#F1D98E');
  g.addColorStop(1, '#9C7733');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(4, 4, 632, 152, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(70, 48, 14, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(14, 14, 612, 132, 6);
  ctx.stroke();
  const texte = String(titre ?? '').toUpperCase();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let taille = 54;
  ctx.font = `700 ${taille}px ${POLICE}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '6px';
  while (ctx.measureText(texte).width > 560 && taille > 24) {
    taille -= 2;
    ctx.font = `700 ${taille}px ${POLICE}`;
  }
  // gravure : reflet clair en bas, creux sombre au-dessus
  ctx.fillStyle = 'rgba(255, 244, 205, 0.6)';
  ctx.fillText(texte, 320, 83);
  ctx.fillStyle = 'rgba(52, 34, 8, 0.88)';
  ctx.fillText(texte, 320, 80);
  return c;
}

/** Logo « echo » en grand, pour le fond du couloir. */
// Sert seulement à scripts/logo-texture.mjs, qui en fait public/textures/logo-echo.png (voir textures.js).
export function dessinerLogo() {
  const [c, ctx] = toile(2048, 640);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 560px ${POLICE}`;
  if ('fontStretch' in ctx) ctx.fontStretch = 'expanded';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${-0.045 * 560}px`;
  ctx.fillText('echo', 1024, 300);
  // Bornes des 4 lettres (0 → 1 sur la largeur de la texture) : la couleur les traverse une à une.
  const mot = 'echo';
  const total = ctx.measureText(mot).width;
  const x0 = 1024 - total / 2;
  const lettres = [0, 1, 2, 3, 4].map((i) => (x0 + (i ? ctx.measureText(mot.slice(0, i)).width : 0)) / 2048);
  lettres[4] = (x0 + total) / 2048;
  return { toile: c, lettres };
}

/** Couleur moyenne d'une image ou d'une toile, un peu plus saturée (teinte des projecteurs). */
export function couleurMoyenne(source) {
  const [c, ctx] = toile(16, 16);
  ctx.drawImage(source, 0, 0, 16, 16);
  const d = ctx.getImageData(0, 0, 16, 16).data;
  let r = 0;
  let g = 0;
  let b = 0;
  for (let i = 0; i < d.length; i += 4) {
    r += d[i];
    g += d[i + 1];
    b += d[i + 2];
  }
  const n = d.length / 4;
  const moy = [r / n / 255, g / n / 255, b / n / 255];
  const gris = (moy[0] + moy[1] + moy[2]) / 3;
  return moy.map((v) => Math.min(1, Math.max(0, gris + (v - gris) * 1.4)));
}
