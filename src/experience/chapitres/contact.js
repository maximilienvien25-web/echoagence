// Dernier écran : la phrase de fin et le moyen d'écrire à l'agence.
//
// Il est dessous depuis le début : la pince du robot, arrivée au milieu de l'écran, s'y referme, et l'écran se
// déchire à cet endroit. Une fente irrégulière court d'abord du milieu vers le haut et le bas ; puis les deux moitiés sont
// tirées chacune de son côté (le chapitre du robot dessine sa scène décalée d'autant), et la page paraît entre
// elles. Le bord du papier arraché reste clair, comme l'âme d'une feuille imprimée.
import { borner, hasard, lisse, plage } from '../outils.js';

const FENTE = [0.075, 0.2]; // la fente court du milieu vers les bords (la pince vient de se refermer)
const ECART = [0.19, 0.31]; // les deux moitiés s'écartent (tout est fini avant que le robot ne quitte l'écran)
const N = 84; // points du tracé, de haut en bas

/** Une courbe douce passant par quelques valeurs tirées au hasard. */
function ondule(alea, noeuds) {
  const v = Array.from({ length: noeuds + 2 }, () => alea() * 2 - 1);
  return (x) => {
    const p = borner(x) * noeuds;
    const i = Math.floor(p);
    const f = p - i;
    const k = f * f * (3 - 2 * f);
    return v[i] + (v[i + 1] - v[i]) * k;
  };
}

export function contact(ctx) {
  const page = ctx.el('.contact');
  const papier = ctx.el('.dechirure');
  const alea = hasard(23);
  // le tracé de la fente : une grande ondulation, des dents plus serrées, et de petits accrocs
  const large = ondule(alea, 3);
  const moyen = ondule(alea, 11);
  const fin = ondule(alea, 34);
  const trace = Array.from({ length: N + 1 }, (_, i) => {
    const x = i / N;
    return { x, grand: large(x), dent: moyen(x) * 0.65 + fin(x) * 0.35 + (alea() - 0.5) * 0.3, gauche: 0.25 + alea() ** 2, droite: 0.25 + alea() ** 2 };
  });
  let pose = false;
  let etat = '';

  function maj(t) {
    const { l, h } = ctx.taille;
    const f = plage(t, FENTE[0], FENTE[1]);
    const e = plage(t, ECART[0], ECART[1]);
    const la = t > ECART[1] + 0.03;
    if (la !== pose) {
      pose = la;
      page.classList.toggle('visible', la);
    }
    const nouvel = f <= 0 ? 'avant' : e >= 1 ? 'apres' : 'pendant';
    if (nouvel !== 'pendant') {
      ctx.partage.ecart = 0;
      if (nouvel !== etat) {
        etat = nouvel;
        page.style.clipPath = nouvel === 'avant' ? 'inset(50%)' : '';
        papier.style.display = 'none';
      }
      return;
    }
    etat = nouvel;

    // de combien chaque moitié est tirée : lentement d'abord (le papier résiste), puis franchement, et la fin en douceur
    const tire = e * e * (3 - 2 * e) * (0.3 + 0.7 * e);
    const s = tire * (l / 2 + 90);
    ctx.partage.ecart = s;
    const demi = lisse(f, 0, 1) * (h / 2 + 40); // la fente a atteint cette distance du milieu
    const ample = Math.min(l * 0.035, 46);
    const dents = Math.min(l * 0.012, 13);
    const fibre = Math.min(l * 0.016, 17);
    const droite = [];
    const gauche = [];
    const droiteP = [];
    const gaucheP = [];
    for (const p of trace) {
      const y = -30 + (h + 60) * p.x;
      const d = demi - Math.abs(y - h / 2);
      if (d < 0) continue;
      const pointe = Math.min(1, d / 70); // la fente est fine à ses deux bouts
      const x = l / 2 + p.grand * ample + p.dent * dents;
      const o = s + 0.8 * pointe;
      droite.push(`${(x + o).toFixed(1)}px ${y.toFixed(1)}px`);
      gauche.push(`${(x - o).toFixed(1)}px ${y.toFixed(1)}px`);
      droiteP.push(`${(x + o + fibre * p.droite * pointe + 1).toFixed(1)}px ${y.toFixed(1)}px`);
      gaucheP.push(`${(x - o - fibre * p.gauche * pointe - 1).toFixed(1)}px ${y.toFixed(1)}px`);
    }
    if (droite.length < 2) {
      page.style.clipPath = 'inset(50%)';
      papier.style.display = 'none';
      return;
    }
    page.style.clipPath = `polygon(${[...droite, ...gauche.reverse()].join(',')})`;
    papier.style.display = 'block';
    papier.style.clipPath = `polygon(${[...droiteP, ...gaucheP.reverse()].join(',')})`;
  }

  // la page finit ici : c'est son dernier arrêt
  // (quitté en remontant : plus de papier ni de scène coupée en deux)
  function sortir() {
    ctx.partage.ecart = 0;
    papier.style.display = 'none';
    etat = '';
  }

  return { id: 'contact', nom: 'Contact', duree: 1.6, avance: 0.5, theme: 'sombre', arrets: [{ t: 0.5, attente: 0 }], maj, sortir };
}
