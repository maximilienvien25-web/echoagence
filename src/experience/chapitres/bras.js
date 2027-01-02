// Un bras robotisé sur fond noir. On arrive par le cercle de lumière que la table a laissé : vu d'en haut, c'est
// l'anneau posé au sol autour de son pied. La caméra redescend, le bras se déplie ; puis on s'approche de sa pince,
// il s'ouvre pièce par pièce, se referme, et se laisse tourner à la main.
//
// Le final, sans hâte : il fait un tour entier sur lui-même, tend sa pince vers nous jusqu'au milieu de l'écran et
// la referme sur ce point, comme on pince une feuille. Le chapitre suivant déchire alors l'écran à cet endroit
// (voir contact.js) : les deux moitiés de cette scène sont tirées chacune de son côté, un doigt de la pince avec
// chacune, comme si c'était elle qui ouvrait la page.
//
// Le modèle (« Black Honey », de re1monsen, licence CC BY : voir experience/SOURCES.md) est fait de 64 pièces
// détachées, avec un mouvement enregistré : le défilement fait avancer ce mouvement, et l'ouverture écarte chaque
// pièce du milieu du bras.
import { AnimationMixer, Box3, CanvasTexture, CircleGeometry, Color, DirectionalLight, Group, Matrix3, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Quaternion, Scene, Spherical, SpotLight, TorusGeometry, Vector3 } from 'three';
import { borner, entreeSortie, lisse, melange, suivre } from '../outils.js';
import { recit } from '../recit.js';
import { modeleAnime } from '../outils3d.js';
import { CERCLE, partCercle } from './restaurant.js';

const HAUTEUR = 4.1; // la taille du bras dans la scène, replié
const AVANT = 0.72; // la part du chapitre d'avant le final
const ARRETS = [0.27, 0.46, 0.66, 0.86].map((a) => a * AVANT);
const TOUR = [ARRETS[3] + 0.02, 0.885]; // le tour entier
const APPROCHE = [0.85, 0.95]; // la pince vient au milieu de l'écran
const PINCE = [0.905, 0.946]; // elle se referme sur le milieu de l'écran (la déchirure part juste après)
const VISE = 0.03; // où regarde la caméra à la fin, le long de la pince (0 : son milieu)
const SERRE = 0.46; // de combien les doigts se rapprochent (1 : ils se toucheraient)
// « De près, jusqu'au geste. » : vue de près, la pince se ferme et se rouvre, sans fin (avant, elle ne faisait rien :
// « il n'y a pas de geste », Maximilien, 2 janvier)
const GESTE = { serre: 0.62, cadence: 2.3 }; // de combien elle se ferme ; un aller-retour toutes les ~2,7 s
const TAU = Math.PI * 2;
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
  let tendu = 0; // l'instant du mouvement où le bras est tendu : la pose du final
  let finale = 0; // de combien le tourner, dans cette pose, pour que la pince pointe vers nous
  const chaud = new Color(CERCLE);
  const froid = new Color(CYAN);
  const lueur = new Mesh(new CircleGeometry(5.5, 48), new MeshBasicMaterial({ map: halo(), transparent: true, depthWrite: false, toneMapped: false }));
  lueur.rotation.x = -Math.PI / 2;
  lueur.position.y = 0.004;
  scene.add(lueur);

  const pieces = []; // { m (le maillage), repos (sa place), centre (le milieu de sa forme), retard }
  const main = new Vector3(); // le milieu de la pince, dans la scène
  const doigts = [];
  const travers = new Vector3();
  const axeDoigts = new Vector3(1, 0, 0);
  const qInv = new Quaternion();
  const cote = new Vector3();
  const etire = new Matrix4();
  const monde = new Matrix4();
  const envers = new Matrix4();
  const pres = new Vector3();
  const arriere = new Vector3();
  const tmp = new Vector3();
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
    tendu = duree * 0.45;
    mouvement.setTime(tendu);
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
    milieu(pince, main);
    pointer(v);
    finale = -Math.atan2(v.x, v.z);
    // l'axe qui va d'un doigt à l'autre, noté dans le repère de la pince : il la suit dans toutes ses poses
    axeDoigts.set(v.z, 0, -v.x).normalize().transformDirection(envers.copy(pince.m.parent.matrixWorld).invert()).applyQuaternion(qInv.copy(pince.m.quaternion).invert());
    // ses doigts : les pièces du bout (une même pièce porte les deux doigts, de part et d'autre de l'axe)
    for (const p of pieces) if (milieu(p, tmp).distanceTo(main) < 0.9) doigts.push(p);
    redim();
    pret = true;
  }

  /** Vers où pointe la pince, dans la scène : de l'avant-bras (les pièces un peu plus loin) vers elle. */
  function pointer(sortie) {
    pres.set(0, 0, 0);
    arriere.set(0, 0, 0);
    let n1 = 0;
    let n2 = 0;
    for (const p of pieces) {
      const d = milieu(p, tmp).distanceTo(main);
      if (d < 0.9) {
        pres.add(tmp);
        n1++;
      } else if (d < 2.7) {
        arriere.add(tmp);
        n2++;
      }
    }
    return sortie.copy(pres.divideScalar(n1 || 1)).sub(arriere.divideScalar(n2 || 1)).normalize();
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
    if (!actif || final || e.target.closest('button, a')) return;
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
  let final = false;
  const dehors = new Vector3();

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
    const te = t / AVANT; // les étapes d'avant le final gardent leurs repères
    const k0 = entreeSortie(lisse(te, 0.045, 0.24)); // la caméra redescend
    const k1 = lisse(te, 0.06, 0.27); // il se déplie
    const k2 = lisse(te, 0.3, 0.44); // on s'approche de la pince
    const k3 = lisse(te, 0.5, 0.64); // il s'ouvre
    const k4 = lisse(te, 0.72, 0.84); // il se referme
    const kt = lisse(t, TOUR[0], TOUR[1]); // le final : un tour entier
    const ka = entreeSortie(lisse(t, APPROCHE[0], APPROCHE[1])); // la pince vient à nous
    const ko = lisse(t, PINCE[0], PINCE[1]); // elle se referme
    final = kt > 0;
    if (final && prise) lacher();
    const ouvert = k3 * (1 - k4);
    const n = te < 0.3 ? 0 : te < 0.5 ? 1 : te < 0.72 ? 2 : 3;
    const lisible = te > 0.14 && t < TOUR[0] + 0.03;
    phrases.forEach((p, i) => p.maj(ctx.dt, lisible && i === n));
    page.classList.toggle('visible', lisible);

    // la lumière : d'abord l'anneau seul, encore de la couleur de la table, puis le bras sort du noir
    const jour = lisse(te, 0.04, 0.2);
    cle.intensity = 150 * jour;
    lisere.intensity = 3 * jour;
    dessous.intensity = 0.5 * jour;
    scene.environmentIntensity = 0.75 * jour;
    fond.style.opacity = jour.toFixed(3);
    anneau.material.color.copy(chaud).lerp(froid, lisse(te, 0.03, 0.14)).multiplyScalar(melange(1, 0.75, jour));
    lueur.material.opacity = jour;
    for (const p of pieces) p.m.material.emissiveIntensity = 2.2 * jour * (1 + 1.6 * ko);

    // le mouvement : le défilement le fait avancer ; au dernier arrêt, il continue seul, en aller-retour.
    // Pendant le tour du final, il parcourt tout ce qu'il sait faire et finit bras tendu.
    if (final) {
      // (le final reprend le mouvement là où il était)
    } else if (k4 > 0.99) libre += ctx.dt * 0.55;
    else if (k4 <= 0) libre = 0;
    let instant = duree * (0.45 * k1 + 0.07 * k2 + 0.012 * Math.sin(temps * 0.8) * (1 - ouvert) * (1 - kt)) + libre;
    instant = Math.abs(instant) % (duree * 2);
    if (instant > duree) instant = duree * 2 - instant;
    // (un seul aller-retour, de peu d'ampleur : à remuer davantage il « bougeait partout », Maximilien, 29 décembre)
    if (final) instant = melange(instant, tendu, kt) + duree * 0.14 * Math.sin(kt * Math.PI) * Math.sin(kt * TAU);
    instant = Math.abs(instant) % (duree * 2);
    mouvement.setTime(instant > duree ? duree * 2 - instant : instant);

    // sans rien faire, il se balance un peu sur son pied ; au dernier arrêt, il pivote lentement et se laisse
    // tourner à la main ; au final, un tour entier, qui s'achève la pince tournée vers nous
    if (!prise && !final) lacetCible += ctx.dt * 0.1 * k4;
    lacet = suivre(lacet, lacetCible, 5, ctx.dt);
    const balance = 0.2 * Math.sin(temps * 0.42) * jour * (1 - 0.6 * k2 * (1 - k3)) * (1 - kt);
    const reste = ((((finale - face - lacet) % TAU) + TAU + Math.PI) % TAU) - Math.PI; // ce qu'il manque pour que la pince pointe vers nous
    tourne.rotation.y = lacet + face + balance + kt * (TAU + reste);
    tourne.updateMatrixWorld(true);

    // l'ouverture : chaque pièce s'écarte du cœur du bras
    coeur.set(0, HAUTEUR * 0.42, 0);
    for (const p of pieces) p.m.position.copy(p.repos);
    milieu(pince, main);
    for (const p of pieces) {
      const e = ouvert <= 0 ? 0 : entreeSortie(borner(ouvert * 1.35 - p.retard * 0.35));
      if (e > 0) {
        milieu(p, v).sub(coeur).multiplyScalar(0.5 * e);
        p.m.position.add(v.applyMatrix3(m3.setFromMatrix4(p.m.parent.matrixWorld).invert()));
      }
    }

    // la pince se referme : ses deux doigts se rapprochent de son axe (on resserre leurs pièces en travers, dans la scène)
    for (const p of doigts) p.m.matrixAutoUpdate = true;
    // le geste, vu de près : elle pince, elle lâche, tant qu'on est sur cet écran
    const geste = ko > 0 ? 0 : lisse(te, 0.36, 0.44) * (1 - lisse(te, 0.47, 0.52)) * (0.5 - 0.5 * Math.cos(temps * GESTE.cadence));
    if (ko > 0 || geste > 0.001) {
      if (ko > 0) {
        pointer(dehors);
        travers.set(dehors.z, 0, -dehors.x).normalize();
      } else travers.copy(axeDoigts).applyQuaternion(pince.m.quaternion).transformDirection(pince.m.parent.matrixWorld);
      const k = ko > 0 ? -SERRE * entreeSortie(ko) : -GESTE.serre * entreeSortie(geste);
      const { x: ax, y: ay, z: az } = travers;
      const d = -k * travers.dot(main);
      etire.set(1 + k * ax * ax, k * ax * ay, k * ax * az, d * ax, k * ay * ax, 1 + k * ay * ay, k * ay * az, d * ay, k * az * ax, k * az * ay, 1 + k * az * az, d * az, 0, 0, 0, 1);
      for (const p of doigts) {
        p.m.updateMatrix();
        monde.multiplyMatrices(p.m.parent.matrixWorld, p.m.matrix).premultiply(etire);
        p.m.matrix.copy(envers.copy(p.m.parent.matrixWorld).invert()).multiply(monde);
        p.m.matrixAutoUpdate = false;
        p.m.matrixWorldNeedsUpdate = true;
      }
    }

    // caméra : à la verticale de l'anneau → vue d'ensemble → la pince → plus large pour le bras ouvert → ensemble
    oeil.set(etroit ? 0 : -2.6, 3.4, etroit ? 23 : 17.5);
    vise.set(etroit ? 0 : -3.1, etroit ? 1.2 : 2.55, 0);
    if (k2 > 0) {
      // De près : on vient devant la pince, de trois quarts et d'un peu haut, là où l'on voit ses deux doigts s'écarter
      // et se rejoindre. (Avant, on la voyait de profil, un doigt cachant l'autre : aucun geste n'était visible.)
      pointer(dehors);
      dehors.y = 0;
      dehors.normalize();
      cote.set(dehors.z, 0, -dehors.x);
      o2.copy(main).addScaledVector(dehors, etroit ? 3.1 : 3).addScaledVector(cote, etroit ? 0.5 : 0.7);
      o2.y += etroit ? 4.6 : 3.9;
      // la pince dans la moitié haute d'un écran étroit, à droite de la phrase sur un écran large
      v2.copy(main).sub(o2).normalize();
      cote.crossVectors(v2, camera.up).normalize();
      v2.copy(main).addScaledVector(cote, etroit ? 0 : -0.95).addScaledVector(dehors, etroit ? -0.9 : -0.25);
      oeil.lerp(o2, k2 * (1 - k3));
      vise.lerp(v2, k2 * (1 - k3));
    }
    if (k3 > 0) {
      o2.set(etroit ? 0 : -3.4, 4, etroit ? 34 : 25.5);
      v2.set(etroit ? 0 : -4.2, etroit ? 1.6 : 3.1, 0);
      oeil.lerp(o2, ouvert);
      vise.lerp(v2, ouvert);
    }
    if (kt > 0) {
      // le tour : le bras au milieu de l'écran, vu de face, d'un peu plus loin pour qu'il tienne tout entier
      o2.set(0, 3.6, etroit ? 30 : 21);
      v2.set(0, etroit ? 1.9 : 2.3, 0);
      oeil.lerp(o2, lisse(kt, 0, 0.35));
      vise.lerp(v2, lisse(kt, 0, 0.35));
    }
    if (ka > 0) {
      // la pince : on vient au-dessus d'elle, par-devant, jusqu'à ce qu'elle tienne le milieu de l'écran,
      // ses deux doigts pointés vers nous
      pointer(dehors);
      dehors.y = 0;
      dehors.normalize();
      o2.copy(main).addScaledVector(dehors, etroit ? 2.4 : 1.7);
      o2.y += etroit ? 4.6 : 3.1;
      v2.copy(main).addScaledVector(dehors, VISE); // le bout de ses doigts au milieu de l'écran : la déchirure part de là
      oeil.lerp(o2, ka);
      vise.lerp(v2, ka);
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
    oeil.x += (ctx.souris.la ? ctx.souris.nx : 0) * 0.25 * k0 * (1 - ka);
    camera.position.copy(oeil);
    camera.lookAt(vise);
  }

  /** La scène ; pendant la déchirure, ses deux moitiés sont dessinées décalées, chacune de son côté. */
  function rendre(renderer) {
    if (!pret) return;
    const ecart = ctx.partage.ecart ?? 0;
    if (ecart <= 0) {
      renderer.render(scene, camera);
      return;
    }
    const { l, h } = ctx.taille;
    const milieuEcran = Math.round(l / 2);
    renderer.setScissorTest(true);
    camera.setViewOffset(l, h, ecart, 0, l, h);
    renderer.setScissor(0, 0, milieuEcran, h);
    renderer.render(scene, camera);
    camera.setViewOffset(l, h, -ecart, 0, l, h);
    renderer.setScissor(milieuEcran, 0, l - milieuEcran, h);
    renderer.render(scene, camera);
    camera.clearViewOffset();
    renderer.setScissorTest(false);
  }

  return {
    id: 'bras',
    nom: 'Objet 3D à explorer',
    duree: 7.8,
    avance: 0.22, // juste le temps que les deux cercles se superposent
    theme: 'sombre',
    // au dernier arrêt on peut le faire tourner ; sans geste, la page enchaîne seule sur le final
    arrets: ARRETS.map((t, i) => ({ t, attente: i ? 1.1 : 2, pause: i < ARRETS.length - 1 ? 3.2 : 6, souris: i === ARRETS.length - 1 })),
    // le final va lentement : le tour en huit secondes environ, puis la pince qui vient, se referme et ouvre la page
    allure: (t) => (t < ARRETS[0] ? { main: 0.45, auto: 0.45 } : t > PINCE[0] - 0.01 ? { main: 0.19, auto: 0.19 } : t > TOUR[0] ? { main: 0.24, auto: 0.24 } : { main: 0.7, auto: 0.5 }),
    geste: (t) => (t > ARRETS[3] - 0.02 && t < TOUR[0] ? { type: 'prise', mot: 'Faites-le tourner', motDoigt: 'Faites-le tourner' } : null),
    charger,
    redim,
    maj,
    entrer: () => (actif = true),
    sortir: () => ((actif = false), lacher()),
    rendre,
    scenes: () => [[scene, camera]],
  };
}
