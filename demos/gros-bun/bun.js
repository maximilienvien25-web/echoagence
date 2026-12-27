// Les dessins du burger à plat, façon autocollant : un contour épais à l'encre, des aplats, un reflet.
// Chaque étage est dessiné autour de x = 0, posé sur y = 0 (ce qui pend descend sous zéro : le fromage coule
// sur le steak d'en dessous). `ep` est l'épaisseur que l'étage ajoute à la pile.
// Ce fichier ne touche pas à la page : il rend du texte SVG, la carte et « Monte ton bun » s'en servent tous les deux.

export const ENCRE = '#16120E';
const PAIN = '#E9A03B';
const PAIN_CLAIR = '#F7C873';
const TRAIT = `stroke="${ENCRE}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;

/** Une ligne qui ondule de x0 à x1 autour de y, pour le bacon et les oignons. */
function onde(x0, x1, y, creux, n, sens = 1) {
  const pas = (x1 - x0) / n;
  let d = '';
  for (let i = 0; i < n; i++) {
    const s = (i % 2 ? 1 : -1) * sens;
    d += ` Q${(x0 + pas * (i + 0.5)).toFixed(1)},${(y + s * creux).toFixed(1)} ${(x0 + pas * (i + 1)).toFixed(1)},${y}`;
  }
  return d;
}

const SAUCES = {
  maison: { nom: 'maison', couleur: '#F49A6C' },
  'moutarde-miel': { nom: 'moutarde-miel', couleur: '#F6CF3A' },
  piquante: { nom: 'piquante', couleur: '#D7261E' },
};

const ETAGES = {
  'pain-bas': () => ({
    ep: 40,
    svg:
      `<path d="M-117,-40 H117 Q126,-40 126,-31 V-20 Q126,0 104,0 H-104 Q-126,0 -126,-20 V-31 Q-126,-40 -117,-40 Z" fill="${PAIN}" ${TRAIT}/>` +
      `<path d="M-100,-13 H-64" stroke="${PAIN_CLAIR}" stroke-width="7" stroke-linecap="round" fill="none"/>`,
  }),
  steak: () => ({
    ep: 26,
    svg:
      // les bords en dentelle : plus large que le pain, déchiqueté aux deux bouts
      `<path d="M-140,-9 L-130,-19 L-119,-24 Q-60,-30 0,-27 Q68,-30 120,-24 L132,-18 L141,-8 L133,-3 L124,0 Q60,3 0,1 Q-70,3 -122,0 L-135,-3 Z" fill="#5C2E17" ${TRAIT}/>` +
      `<path d="M-84,-15 h22 M-22,-12 h30 M46,-16 h24 M92,-10 h12" stroke="#8D4D29" stroke-width="5" stroke-linecap="round" fill="none"/>`,
  }),
  cheddar: () => ({
    ep: 8,
    svg: `<path d="M-128,-9 H128 L133,-3 L113,17 L96,0 H42 L25,15 L7,0 H-70 L-92,23 L-111,0 L-133,-3 Z" fill="#FF9A1F" ${TRAIT}/>`,
  }),
  maroilles: () => ({
    ep: 13,
    svg:
      `<path d="M-120,-13 H120 Q131,-13 131,-4 Q131,6 120,6 H113 V14 Q113,25 103,25 Q93,25 93,13 V6 H9 V12 Q9,21 -1,21 Q-11,21 -11,11 V6 H-82 V15 Q-82,32 -95,32 Q-108,32 -108,15 V6 H-120 Q-131,6 -131,-4 Q-131,-13 -120,-13 Z" fill="#F9E3A2" ${TRAIT}/>` +
      `<path d="M-116,-6 H116" stroke="#E8771E" stroke-width="5" stroke-linecap="round" fill="none"/>` +
      // ça sent, et ça se voit
      `<path d="M150,-2 q10,-10 0,-20 q-10,-10 0,-20 M168,-8 q9,-9 0,-18 q-9,-9 0,-18" stroke="${ENCRE}" stroke-width="4" stroke-linecap="round" fill="none"/>`,
  }),
  bacon: () => ({
    ep: 13,
    svg:
      `<path d="M-136,-9${onde(-136, 136, -9, 11, 8)} V3${onde(136, -136, 3, 11, 8, -1)} Z" fill="#C2371F" ${TRAIT}/>` +
      `<path d="M-128,-3${onde(-128, 128, -3, 11, 8)}" stroke="#F8D2AE" stroke-width="3.5" stroke-linecap="round" fill="none"/>`,
  }),
  oignons: () => ({
    ep: 12,
    svg:
      `<path d="M-112,-5${onde(-112, 112, -5, 15, 9)} M-96,-8${onde(-96, 100, -8, 13, 7, -1)}" stroke="${ENCRE}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` +
      `<path d="M-112,-5${onde(-112, 112, -5, 15, 9)} M-96,-8${onde(-96, 100, -8, 13, 7, -1)}" stroke="#D48E3C" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  }),
  cornichons: () => ({
    ep: 13,
    svg: [-81, -27, 27, 81]
      .map(
        (x) =>
          `<ellipse cx="${x}" cy="-7" rx="27" ry="9.5" fill="#4E8F3E" ${TRAIT}/><ellipse cx="${x}" cy="-7.5" rx="15" ry="3.6" fill="#B9D76D"/>`,
      )
      .join(''),
  }),
  tomate: () => ({
    ep: 15,
    svg:
      `<rect x="-124" y="-15" width="132" height="15" rx="7.5" fill="#E2362B" ${TRAIT}/>` +
      `<rect x="-10" y="-15" width="134" height="15" rx="7.5" fill="#E2362B" ${TRAIT}/>` +
      `<path d="M-108,-8 h60 M8,-8 h70" stroke="#F58B72" stroke-width="4" stroke-linecap="round" fill="none"/>`,
  }),
  salade: () => ({
    ep: 12,
    svg: `<path d="M-138,-6 Q-130,-16 -112,-12 Q-90,-18 -66,-12 Q-40,-18 -14,-12 Q12,-18 40,-12 Q66,-18 92,-12 Q116,-18 136,-8 Q147,0 132,6 Q122,13 110,2 Q98,13 84,2 Q70,15 56,2 Q42,13 28,2 Q14,15 0,2 Q-14,13 -28,2 Q-42,15 -56,2 Q-70,13 -84,2 Q-98,15 -112,2 Q-126,13 -136,4 Q-147,-2 -138,-6 Z" fill="#7DBB42" ${TRAIT}/>`,
  }),
  sauce: (sorte) => ({
    ep: 7,
    svg:
      `<path d="M-116,-8 H116 Q127,-8 127,0 Q127,8 116,8 H101 V16 Q101,27 92,27 Q83,27 83,16 V8 H-28 V13 Q-28,21 -36,21 Q-44,21 -44,13 V8 H-98 V18 Q-98,35 -108,35 Q-118,35 -118,18 V8 Q-127,7 -127,0 Q-127,-8 -116,-8 Z" fill="${SAUCES[sorte].couleur}" ${TRAIT}/>` +
      (sorte === 'piquante'
        ? `<path d="M-70,0 h.1 M-20,-1 h.1 M34,1 h.1 M70,-1 h.1 M-108,20 h.1" stroke="${ENCRE}" stroke-width="5" stroke-linecap="round"/>`
        : ''),
  }),
  'pain-haut': () => ({
    ep: 82,
    svg:
      `<path d="M-127,-7 C-127,-64 -70,-84 0,-84 C70,-84 127,-64 127,-7 Q127,0 119,0 H-119 Q-127,0 -127,-7 Z" fill="${PAIN}" ${TRAIT}/>` +
      `<path d="M-96,-36 Q-78,-62 -36,-70" stroke="${PAIN_CLAIR}" stroke-width="8" stroke-linecap="round" fill="none"/>` +
      [
        [-8, -66, -18],
        [34, -60, 24],
        [70, -42, 40],
        [10, -44, 8],
        [-44, -46, -30],
        [48, -24, 12],
        [-12, -22, -8],
        [-74, -18, -24],
        [92, -16, 30],
      ]
        .map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="3.6" transform="rotate(${a} ${x} ${y})" fill="#FFF4DC" stroke="${ENCRE}" stroke-width="2.5"/>`)
        .join(''),
  }),
};

/** Le dessin d'un étage : `{ svg, ep }`. */
export function etage(type, sorte) {
  return ETAGES[type](sorte);
}

/**
 * Une recette devient une pile, de bas en haut. Chaque étage a une clé stable : c'est elle qui dit, d'une recette
 * à la suivante, ce qui reste, ce qui tombe et ce qui s'en va.
 * recette : { steaks: 1 | 2 | 3, fromage: 'cheddar' | 'maroilles' | 'sans', garnitures: [...], sauce }
 */
export function pile(recette) {
  const p = [{ cle: 'pain-bas', type: 'pain-bas' }];
  for (let i = 1; i <= recette.steaks; i++) {
    p.push({ cle: `steak-${i}`, type: 'steak' });
    if (recette.fromage !== 'sans') p.push({ cle: `fromage-${i}-${recette.fromage}`, type: recette.fromage });
  }
  for (const g of ['bacon', 'oignons', 'cornichons', 'tomate', 'salade']) {
    if (recette.garnitures.includes(g)) p.push({ cle: g, type: g });
  }
  p.push({ cle: `sauce-${recette.sauce}`, type: 'sauce', sorte: recette.sauce });
  p.push({ cle: 'pain-haut', type: 'pain-haut' });
  return p.map((e) => ({ ...e, ...etage(e.type, e.sorte) }));
}

/** Un burger entier, immobile, cadré au plus juste : pour la carte et le ticket. */
export function burgerFixe(recette, titre = '') {
  let h = 0;
  let corps = '';
  for (const e of pile(recette)) {
    corps += `<g transform="translate(0 ${-h})">${e.svg}</g>`;
    h += e.ep;
  }
  const haut = h + 10;
  return `<svg viewBox="-150 ${-haut} 340 ${haut + 16}" role="img" aria-label="${titre}" xmlns="http://www.w3.org/2000/svg">${corps}</svg>`;
}

/** Lit une recette écrite « 2|cheddar|cornichons,oignons|maison » (attribut data-recette de la carte). */
export function lireRecette(texte) {
  const [steaks, fromage, garnitures, sauce] = texte.split('|');
  return { steaks: Number(steaks), fromage, garnitures: garnitures ? garnitures.split(',') : [], sauce };
}

// ——— prix et nom ———

export const PRIX = {
  steaks: { 1: 8.5, 2: 11, 3: 13 },
  fromage: { cheddar: 1, maroilles: 1.5, sans: 0 },
  garnitures: { cornichons: 0, oignons: 0.5, salade: 0, tomate: 0.5, bacon: 1.5 },
};

export function prix(recette) {
  return PRIX.steaks[recette.steaks] + PRIX.fromage[recette.fromage] + recette.garnitures.reduce((s, g) => s + PRIX.garnitures[g], 0);
}

/** « 12,50 € », avec l'espace insécable. */
export function euros(n) {
  return `${n.toFixed(2).replace('.', ',')}\u00a0€`;
}

/** Les burgers de la carte : si la recette en retrouve un, c'est son nom qui sort. */
export const CARTE = [
  { nom: 'Le Simple d’esprit', recette: '1|cheddar|cornichons|maison' },
  { nom: 'Le Double qui tache', recette: '2|cheddar|cornichons|maison' },
  { nom: 'Le Ch’ti Maroilles', recette: '2|maroilles|oignons|moutarde-miel' },
  { nom: 'Le Bacon de compétition', recette: '2|cheddar|bacon,cornichons|maison' },
  { nom: 'Le Piquant pas méchant', recette: '2|cheddar|salade,tomate|piquante' },
  { nom: 'Le Gros Gros Bun', recette: '3|cheddar|cornichons,oignons|maison' },
];

const signature = (r) => `${r.steaks}|${r.fromage}|${[...r.garnitures].sort().join(',')}|${r.sauce}`;
const CONNUS = new Map(CARTE.map((b) => [signature(lireRecette(b.recette)), b.nom]));

/** Le nom se compose tout seul : la taille, le fromage, ce qu'il y a dedans, puis ce que fait la sauce. */
export function nom(recette) {
  const connu = CONNUS.get(signature(recette));
  if (connu) return { nom: connu, connu: true };
  const mots = ['Le', { 1: 'Simple', 2: 'Double', 3: 'Triple' }[recette.steaks]];
  mots.push({ cheddar: 'Cheddar', maroilles: 'Maroilles', sans: 'Nature' }[recette.fromage]);
  const n = recette.garnitures.length;
  if (n >= 4) mots.push('blindé');
  else if (recette.garnitures.includes('bacon')) mots.push('bacon');
  else if (n === 0) mots.push('tout nu');
  mots.push({ maison: 'maison', 'moutarde-miel': 'qui colle', piquante: 'qui pique' }[recette.sauce]);
  return { nom: mots.join(' '), connu: false };
}

export const LIBELLES = {
  steaks: { 1: 'Un steak smashé', 2: 'Deux steaks smashés', 3: 'Trois steaks smashés' },
  fromage: { cheddar: 'Cheddar', maroilles: 'Maroilles', sans: 'Sans fromage' },
  garnitures: { cornichons: 'Cornichons', oignons: 'Oignons grillés', salade: 'Salade', tomate: 'Tomate', bacon: 'Bacon' },
  sauce: { maison: 'Sauce maison', 'moutarde-miel': 'Sauce moutarde-miel', piquante: 'Sauce piquante' },
};
