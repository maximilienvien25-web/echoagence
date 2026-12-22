// Un bras robotisé sur fond noir. On arrive par le cercle de lumière que la table a laissé : vu d'en haut, c'est
// l'anneau posé au sol autour de son pied. La caméra redescend, le bras se déplie ; puis on s'approche de sa pince,
// il s'ouvre pièce par pièce, se referme, et se laisse tourner à la main.
//
// Le modèle (« Black Honey », de re1monsen, licence CC BY : voir experience/SOURCES.md) est fait de 64 pièces
// détachées, avec un mouvement enregistré : le défilement fait avancer ce mouvement, et l'ouverture écarte chaque
// pièce du milieu du bras.
import { AnimationMixer, Box3, CanvasTexture, CircleGeometry, Color, DirectionalLight, Group, Matrix3, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene, Spherical, SpotLight, TorusGeometry, Vector3 } from 'three';
import { borner, entreeSortie, lisse, melange, suivre } from '../outils.js';
import { recit } from '../recit.js';
import { modeleAnime } from '../outils3d.js';
import { CERCLE, partCercle } from './restaurant.js';

const HAUTEUR = 4.1; // la taille du bras dans la scène, replié
const ARRETS = [0.27, 0.46, 0.66, 0.86];
const CYAN = '#5fe9ff';

function halo() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const d = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  d.addColorStop(0, 'rgb(90 200 255 / 0.22)');
  d.addColorStop(0.35, 'rgb(50 110 190 / 0.1)');
  d.addColorStop(1, 'rgb(0 0 0 / 0)');
  g.fillStyle = d;
  g.fillRect(0, 0, 256, 256);
  return new CanvasTexture(c);
}

export function bras(ctx) {
  const page = ctx.el('.bras');
  const fond = ctx.el('.bras-fond');
  const phrases = ctx.tous('.bras__recit').map((el) => recit(el));
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 80);
  const tourne = new Group(); // ce que la main du visiteur fait tourner
  scene.add(tourne);
  const cle = new SpotLight(0xfff1df, 150, 40, 0.5, 0.8, 1.5);
  cle.position.set(-4, 8, 7);
  cle.target.position.set(0, 1.8, 0);
  const lisere = new DirectionalLight(0x58d8ff, 3);
  lisere.position.set(5, 3, -6);
  const dessous = new DirectionalLight(0xffffff, 0.5);
  dessous.position.set(-3, -2, 4);
  scene.add(cle, cle.target, lisere, dessous);
  // l'anneau au sol : assez large pour que le bras, vu d'en haut, tienne dedans (sa taille est mesurée au chargement)
  const anneau = new Mesh(new TorusGeometry(1, 0.0061, 8, 220), new MeshBasicMaterial({ color: CERCLE, toneMapped: false }));
  anneau.rotation.x = Math.PI / 2;
  anneau.position.y = 0.012;
  scene.add(anneau);
  let rayon = 4;
  let face = 0; // de combien tourner le bras pour que sa pince vienne vers la droite et vers nous
  const chaud = new Color(CERCLE);
  const froid = new Color(CYAN);
  const lueur = new Mesh(new CircleGeometry(5.5, 48), new MeshBasicMaterial({ map: halo(), transparent: true, depthWrite: false, toneMapped: false }));
  lueur.rotation.x = -Math.PI / 2;
  lueur.position.y = 0.004;
  scene.add(lueur);

  const pieces = []; // { m (le maillage), repos (sa place), centre (le milieu de sa forme), retard }
  let mouvement = null;
  let duree = 1;
  let pince = null; // la pièce du bout : c'est elle que la caméra va voir de près
  let pret = false;

  async function charger() {
    scene.environment = ctx.environnement();
    const { scene: objet, animations } = await modeleAnime('/experience/modeles/bras.glb');
    objet.updateMatrixWorld(true);
    const boite = new Box3().setFromObject(objet);
    objet.scale.setScalar(HAUTEUR / (boite.max.y - boite.min.y));
    tourne.add(objet);
    mouvement = new AnimationMixer(objet);
    mouvement.clipAction(animations[0]).play();
    duree = animations[0].duration;
    objet.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.computeBoundingBox();
      pieces.push({ m: o, repos: o.position.clone(), centre: o.geometry.boundingBox.getCenter(new Vector3()), retard: 0 });
      o.material.emissiveIntensity = 2.2; // ses anneaux lumineux
    });
    // jusqu'où le bras s'étend autour de son pied, du début du mouvement jusqu'à la pose tendue
    const v = new Vector3();
    let portee = 0;
    for (const k of [0, 0.1, 0.2, 0.3, 0.4, 0.52]) {
      mouvement.setTime(duree * k);
      tourne.updateMatrixWorld(true);
      boite.setFromObject(objet);
      for (const x of [boite.min.x, boite.max.x]) for (const z of [boite.min.z, boite.max.z]) portee = Math.max(portee, Math.hypot(x, z));
    }
    rayon = portee * 1.04;
    anneau.scale.setScalar(rayon);
    lueur.scale.setScalar(rayon / 3);
    // la pince : au milieu du mouvement, bras tendu, c'est la pièce la plus loin de l'axe du pied
    mouvement.setTime(duree * 0.45);
    tourne.updateMatrixWorld(true);
    let loin = -1;
    for (const p of pieces) {
      milieu(p, v);
      const d = Math.hypot(v.x, v.z);
      if (d > loin) [loin, pince] = [d, p];
      p.retard = borner(v.y / HAUTEUR); // les pièces du haut partent un peu après celles du bas
    }
    milieu(pince, v);
    face = 0.3 - Math.atan2(v.x, v.z);
    redim();
    pret = true;
  }

  /** Le milieu d'une pièce, dans la scène, là où le mouvement l'a mise (sans l'écart de l'ouverture). */
  function milieu(p, v) {
    return v.copy(p.centre).multiply(p.m.scale).applyQuaternion(p.m.quaternion).add(p.repos).applyMatrix4(p.m.parent.matrixWorld);
  }

  // --- La main du visiteur --------------------------------------------------------------------------------
  let actif = false;
  let prise = null;
  let lacet = 0;
  let lacetCible = 0;
  window.addEventListener('pointerdown', (e) => {
    if (!actif || e.target.closest('button, a')) return;
    prise = { x: e.clientX, lacet: lacetCible };
    ctx.racine.classList.add('prise');
  });
  window.addEventListener('pointermove', (e) => {
    if (prise) lacetCible = prise.lacet + (e.clientX - prise.x) * 0.01;
  });
  const lacher = () => {
    prise = null;
    ctx.racine.classList.remove('prise');
  };
  window.addEventListener('pointerup', lacher);
  window.addEventListener('pointercancel', lacher);

  // --- Image par image ---------------------------------------------------------------------------------------
  const main = new Vector3();
  const coeur = new Vector3();
  const oeil = new Vector3();
  const vise = new Vector3();
  const o2 = new Vector3();
  const v2 = new Vector3();
  const v = new Vector3();
  const m3 = new Matrix3();
  let etroit = false;
  let haut = 9;
  const arc = new Spherical();
  let libre = 0; // le temps que le mouvement a pris de lui-même, à la fin

  function redim() {
    const { aspect } = ctx.taille;
    etroit = aspect < 0.9;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    // vu d'en haut, l'anneau prend la même place à l'écran que la table du chapitre précédent
    haut = rayon / (partCercle(aspect) * Math.tan((camera.fov * Math.PI) / 360));
  }

  function maj(t) {
    if (!pret) return;
    const temps = ctx.temps;
    const k0 = entreeSortie(lisse(t, 0.045, 0.24)); // la caméra redescend
    const k1 = lisse(t, 0.06, 0.27); // il se déplie
    const k2 = lisse(t, 0.3, 0.44); // on s'approche de la pince
    const k3 = lisse(t, 0.5, 0.64); // il s'ouvre
    const k4 = lisse(t, 0.72, 0.84); // il se referme
    const ouvert = k3 * (1 - k4);
    const n = t < 0.3 ? 0 : t < 0.5 ? 1 : t < 0.72 ? 2 : 3;
    const lisible = t > 0.14 && t < 0.97;
    phrases.forEach((p, i) => p.maj(ctx.dt, lisible && i === n));
    page.classList.toggle('visible', lisible);

    // la lumière : d'abord l'anneau seul, encore de la couleur de la table, puis le bras sort du noir
    const jour = lisse(t, 0.04, 0.2);
    cle.intensity = 150 * jour;
    lisere.intensity = 3 * jour;
    dessous.intensity = 0.5 * jour;
    scene.environmentIntensity = 0.75 * jour;
    fond.style.opacity = jour.toFixed(3);
    anneau.material.color.copy(chaud).lerp(froid, lisse(t, 0.03, 0.14)).multiplyScalar(melange(1, 0.75, jour));
    lueur.material.opacity = jour;
    for (const p of pieces) p.m.material.emissiveIntensity = 2.2 * jour;

    // le mouvement : le défilement le fait avancer ; à la fin, il continue seul, en aller-retour
    if (k4 > 0.99) libre += ctx.dt * 0.55;
    else if (k4 <= 0) libre = 0;
    let instant = duree * (0.45 * k1 + 0.07 * k2 + 0.012 * Math.sin(temps * 0.8) * (1 - ouvert)) + libre;
    instant = Math.abs(instant) % (duree * 2);
    mouvement.setTime(instant > duree ? duree * 2 - instant : instant);

    // à la fin on peut le faire tourner ; avant, il pivote doucement tout seul
    if (!prise) lacetCible += ctx.dt * 0.1 * k4;
    lacet = suivre(lacet, lacetCible, 5, ctx.dt);
    tourne.rotation.y = lacet + face;
    tourne.updateMatrixWorld(true);

    // l'ouverture : chaque pièce s'écarte du cœur du bras
    coeur.set(0, HAUTEUR * 0.42, 0);
    for (const p of pieces) {
      p.m.position.copy(p.repos);
      const e = ouvert <= 0 ? 0 : entreeSortie(borner(ouvert * 1.35 - p.retard * 0.35));
      if (e <= 0) continue;
      milieu(p, v).sub(coeur).multiplyScalar(0.5 * e);
      p.m.position.add(v.applyMatrix3(m3.setFromMatrix4(p.m.parent.matrixWorld).invert()));
    }
    milieu(pince, main);

    // caméra : à la verticale de l'anneau → vue d'ensemble → la pince → plus large pour le bras ouvert → ensemble
    oeil.set(etroit ? 0 : -2.6, 3.4, etroit ? 23 : 17.5);
    vise.set(etroit ? 0 : -3.1, etroit ? 1.2 : 2.55, 0);
    if (k2 > 0) {
      o2.set(main.x - (etroit ? 1 : 5.3), main.y + 0.9, main.z + (etroit ? 7.5 : 6));
      v2.set(main.x - (etroit ? 0 : 3.2), main.y - (etroit ? 1.3 : 0.25), main.z - 0.6);
      oeil.lerp(o2, k2 * (1 - k3));
      vise.lerp(v2, k2 * (1 - k3));
    }
    if (k3 > 0) {
      o2.set(etroit ? 0 : -3.4, 4, etroit ? 34 : 25.5);
      v2.set(etroit ? 0 : -4.2, etroit ? 1.6 : 3.1, 0);
      oeil.lerp(o2, ouvert);
      vise.lerp(v2, ouvert);
    }
    if (k0 < 1) {
      // l'arrivée : droit au-dessus de l'anneau, puis un grand arc autour du bras jusqu'à la vue d'ensemble,
      // sans jamais s'en approcher plus que la vue d'ensemble
      arc.setFromVector3(oeil.sub(vise));
      arc.phi = melange(0.0012, arc.phi, k0);
      arc.radius = melange(haut, arc.radius, k0);
      vise.multiplyScalar(k0);
      oeil.setFromSpherical(arc).add(vise);
    }
    oeil.x += (ctx.souris.la ? ctx.souris.nx : 0) * 0.25 * k0;
    camera.position.copy(oeil);
    camera.lookAt(vise);
  }

  return {
    id: 'bras',
    nom: 'Objet 3D à explorer',
    duree: 5.6,
    avance: 0.22, // juste le temps que les deux cercles se superposent
    theme: 'sombre',
    arrets: ARRETS.map((t, i) => ({ t, attente: i ? 1.1 : 2, pause: i < ARRETS.length - 1 ? 3.2 : Infinity, souris: i === ARRETS.length - 1 })),
    allure: (t) => (t < ARRETS[0] ? { main: 0.45, auto: 0.45 } : { main: 0.7, auto: 0.5 }),
    geste: (t) => (t > ARRETS[3] - 0.02 ? { type: 'prise', mot: 'Faites-le tourner', motDoigt: 'Faites-le tourner' } : null),
    charger,
    redim,
    maj,
    entrer: () => (actif = true),
    sortir: () => ((actif = false), lacher()),
    rendre: (renderer) => pret && renderer.render(scene, camera),
  };
}
