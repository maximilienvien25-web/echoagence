// Le récit : le texte qui court d'un écran à l'autre. Chaque phrase est découpée lettre par lettre, et s'allume
// de gauche à droite, à allure constante, comme si on la lisait à voix basse.
import { borner } from './outils.js';

/**
 * Met chaque lettre dans sa boîte. Les mots restent entiers (pas de coupure au milieu), et le texte d'origine
 * reste lisible par un lecteur d'écran. Rend les boîtes, dans l'ordre.
 */
export function decouper(el, texte = el.textContent) {
  const mots = texte.trim().split(/\s+/);
  const lettres = [];
  el.setAttribute('aria-label', mots.join(' '));
  el.replaceChildren(
    ...mots.flatMap((mot, i) => {
      const m = document.createElement('span');
      m.className = 'mot';
      m.setAttribute('aria-hidden', 'true');
      for (const c of mot) {
        const s = document.createElement('span');
        s.textContent = c;
        m.append(s);
        lettres.push(s);
      }
      return i < mots.length - 1 ? [m, ' '] : [m];
    }),
  );
  return lettres;
}

/**
 * Une phrase qui s'allume. pale : l'opacité des lettres pas encore lues (0 : invisibles) ; vitesse : lettres
 * par seconde.
 */
export function recit(el, { pale = 0, vitesse = 46, fondu = 7 } = {}) {
  const lettres = decouper(el);
  const n = lettres.length;
  let k = 0;
  let faites = -1;
  for (const l of lettres) l.style.opacity = pale;

  /** Allume jusqu'à la lettre v (qui peut ne pas être entière). */
  function poser(v) {
    k = v;
    if (v === faites) return;
    // on ne retouche que les lettres autour de la limite
    const a = Math.max(0, Math.floor(Math.min(v, faites)) - fondu - 1);
    const b = Math.min(n - 1, Math.ceil(Math.max(v, faites)) + 1);
    for (let i = a; i <= b; i++) lettres[i].style.opacity = (pale + (1 - pale) * borner((v - i) / fondu)).toFixed(3);
    faites = v;
  }

  return {
    el,
    lettres,
    n,
    fin: n + fondu,
    poser,
    /** Toute la phrase est allumée. */
    finie: () => k >= n,
    /** À appeler à chaque image : la phrase s'allume tant que « vue » est vrai, s'éteint (plus vite) sinon. */
    maj(dt, vue) {
      const cible = vue ? n + fondu : 0;
      if (k === cible) return;
      const pas = dt * vitesse * (vue ? 1 : 4);
      poser(k < cible ? Math.min(cible, k + pas) : Math.max(cible, k - pas));
    },
  };
}

const toileMesure = document.createElement('canvas').getContext('2d');
/**
 * Où est l'encre d'un signe à l'écran (un point final, le rond d'un « o ») : son centre et ses demi-dimensions,
 * en pixels. La boîte que donne le navigateur est celle de la ligne entière ; on y replace le dessin du signe,
 * mesuré à part dans la même police.
 */
export function encre(el) {
  const style = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  toileMesure.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const m = toileMesure.measureText(el.textContent);
  // la boîte d'un texte en ligne va du haut des plus hautes lettres de la police au bas des plus basses
  const ligne = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent;
  const base = r.top + (r.height - ligne) / 2 + m.fontBoundingBoxAscent;
  return {
    x: r.left + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2,
    y: base - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
    rx: (m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / 2,
    ry: (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) / 2,
  };
}

/**
 * Le clavier : montre les n premières lettres d'une phrase découpée, et pose le curseur après la dernière. Sert
 * à effacer une phrase lettre par lettre, puis à en taper une autre.
 */
export function clavier(lettres, curseur) {
  let montrees = -1;
  return (n) => {
    n = Math.max(0, Math.min(lettres.length, Math.round(n)));
    if (n === montrees) return;
    const a = montrees < 0 ? 0 : Math.min(n, montrees);
    const b = montrees < 0 ? lettres.length : Math.max(n, montrees);
    for (let i = a; i < b; i++) lettres[i].classList.toggle('tue', i >= n);
    montrees = n;
    // le curseur suit la dernière lettre écrite
    if (n === 0) lettres[0].before(curseur);
    else lettres[n - 1].after(curseur);
  };
}
