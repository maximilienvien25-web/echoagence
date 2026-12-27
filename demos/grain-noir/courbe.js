// Le moment signature : un curseur glisse le long de la courbe de torréfaction (souris, doigt, flèches).
// Ce fichier tient la page à jour (mesures, étape, jauges, points) ; le grain 3D lit `etat.t` de son côté.
import { CAFES, DUREE, T_MAX, T_MIN, couleurCss, duree, etape, montee, nomCouleur, pertePoids, tasse, temperature, trace } from './donnees.js';

const AIMANT = 4; // secondes : en glissant, le curseur s'accroche à la sortie d'un café

export function creerCourbe(racine, calme) {
  const q = (s) => racine.querySelector(s);
  const graphe = q('[data-graphe]');
  const curseur = q('[data-curseur]');
  const poignee = q('[data-poignee]');
  const fil = q('[data-fil]');
  const parcouru = q('[data-parcouru]');
  const sortieEtape = q('[data-etape]');
  const sortieTemp = q('[data-temp]');
  const sortieMin = q('[data-min]');
  const sortieSec = q('[data-sec]');
  const sortieGrain = q('[data-grain]');
  const sortieTasse = q('[data-tasse]');
  const sortieMontee = q('[data-montee]');
  const sortieCouleur = q('[data-couleur]');
  const sortiePoids = q('[data-poids]');
  const jauges = [...racine.querySelectorAll('.jauge')];
  const boutons = [...document.querySelectorAll('[data-sortie]')];
  const points = [...racine.querySelectorAll('[data-point]')];
  const phases = [...racine.querySelectorAll('.phases li')];

  /** t : là où en est le curseur (secondes). */
  const etat = { t: 0 };
  let dernier = {};
  let trajet = 0;

  // Le tracé est recalculé ici à partir des mêmes points que les mesures : la courbe et les chiffres ne peuvent pas diverger.
  racine.querySelectorAll('[data-trace]').forEach((p) => p.setAttribute('d', trace()));

  const ecrire = (el, cle, texte) => {
    if (dernier[cle] === texte) return;
    dernier[cle] = texte;
    el.textContent = texte;
  };

  function afficher() {
    const t = etat.t;
    const temp = temperature(t);
    const [min, sec] = duree(t);
    const cafe = CAFES.find((c) => c.sortie === Math.round(t));
    const e = etape(t);
    const nom = cafe ? `Sortie ${cafe.article}` : e.nom;

    ecrire(sortieTemp, 'temp', String(Math.round(temp)));
    ecrire(sortieMin, 'min', String(min));
    ecrire(sortieSec, 'sec', sec);
    ecrire(sortieEtape, 'etape', nom);
    ecrire(sortieGrain, 'grain', e.grain.replaceAll(' °C', '\u00a0°C').replaceAll(' %', '\u00a0%').replaceAll(' :', '\u00a0:'));
    ecrire(sortieTasse, 'tasse', e.tasse.replaceAll(' :', '\u00a0:'));
    const m = Math.round(montee(t));
    ecrire(sortieMontee, 'montee', `${m < 0 ? '−' : '+'}${Math.abs(m)}\u00a0°C/min`);
    ecrire(sortieCouleur, 'couleur', nomCouleur(t));
    ecrire(sortiePoids, 'poids', `${Math.round(pertePoids(t))}\u00a0%`);

    const x = `${(t / DUREE) * 100}%`;
    const y = `${((T_MAX - temp) / (T_MAX - T_MIN)) * 100}%`;
    poignee.style.setProperty('--x', x);
    poignee.style.setProperty('--y', y);
    fil.setAttribute('x1', t);
    fil.setAttribute('x2', t);
    fil.setAttribute('y1', T_MAX - temp);
    parcouru.setAttribute('width', t + 10);
    racine.style.setProperty('--teinte-grain', couleurCss(t));

    tasse(t).forEach((v, i) => jauges[i].style.setProperty('--v', v.toFixed(3)));

    if (Number(curseur.value) !== Math.round(t / 5) * 5) curseur.value = String(Math.round(t));
    curseur.setAttribute('aria-valuetext', `${min} min ${sec}, ${Math.round(temp)} °C, ${nom.toLowerCase()}`);

    for (const b of boutons) if (b.classList.contains('sortie')) b.setAttribute('aria-pressed', String(Number(b.dataset.sortie) === Math.round(t)));
    for (const p of points) p.classList.toggle('est-atteint', Number(p.dataset.point) === Math.round(t));
    phases.forEach((li) => {
      const de = Number(li.style.getPropertyValue('--de'));
      const a = Number(li.style.getPropertyValue('--a'));
      li.classList.toggle('est-en-cours', t >= de && (t < a || a === DUREE));
    });
  }

  function regler(t) {
    racine.classList.add('a-servi');
    cancelAnimationFrame(trajet);
    etat.t = Math.min(DUREE, Math.max(0, t));
    afficher();
  }

  /** Emmène le curseur jusqu'à t en suivant la courbe : le grain cuit (ou décuit) en chemin. */
  function aller(t) {
    racine.classList.add('a-servi');
    cancelAnimationFrame(trajet);
    const depart = etat.t;
    const ecart = t - depart;
    if (calme.matches || Math.abs(ecart) < 1) return regler(t);
    const dureeTrajet = 500 + Math.min(900, Math.abs(ecart) * 1.6);
    const debut = performance.now();
    const pas = (maintenant) => {
      const k = Math.min(1, (maintenant - debut) / dureeTrajet);
      const doux = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      etat.t = depart + ecart * doux;
      if (k === 1) etat.t = t;
      afficher();
      if (k < 1) trajet = requestAnimationFrame(pas);
    };
    trajet = requestAnimationFrame(pas);
  }

  // Le glissé sur le graphique : seule la position horizontale compte (c'est l'axe du temps).
  const tempsSous = (e) => {
    const r = graphe.getBoundingClientRect();
    let t = Math.round(((e.clientX - r.left) / r.width) * DUREE);
    for (const c of CAFES) if (Math.abs(t - c.sortie) <= AIMANT) t = c.sortie;
    return t;
  };
  let tenu = false;
  let bouge = false;
  graphe.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    tenu = true;
    bouge = false;
    graphe.classList.add('est-tenu');
    try {
      graphe.setPointerCapture(e.pointerId);
    } catch {
      /* certains navigateurs refusent la capture : le glissé marche quand même tant qu'on reste sur le graphique */
    }
    // Au doigt, on attend le premier mouvement : poser le pouce pour faire défiler la page ne doit rien déplacer.
    if (e.pointerType !== 'touch') regler(tempsSous(e));
  });
  graphe.addEventListener('pointermove', (e) => {
    if (!tenu) return;
    bouge = true;
    regler(tempsSous(e));
  });
  const lacher = (e) => {
    if (tenu && !bouge && e.type === 'pointerup') aller(tempsSous(e));
    tenu = false;
    graphe.classList.remove('est-tenu');
  };
  graphe.addEventListener('pointerup', lacher);
  graphe.addEventListener('pointercancel', lacher);

  // Le curseur natif : clavier (flèches, début, fin) et pouce.
  curseur.addEventListener('input', () => regler(Number(curseur.value)));

  // Les phases et les cafés envoient le curseur à leur place.
  racine.querySelectorAll('[data-aller]').forEach((b) => b.addEventListener('click', () => aller(Number(b.dataset.aller))));
  for (const b of boutons) {
    b.addEventListener('click', () => {
      if ('versCourbe' in b.dataset) racine.scrollIntoView({ behavior: calme.matches ? 'auto' : 'smooth', block: 'start' });
      aller(Number(b.dataset.sortie));
    });
  }

  afficher();
  return etat;
}
