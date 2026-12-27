// Le verre de Pulpe : une toile 3D transparente par-dessus la page. Le verre se pose là où la page lui garde une
// place (main.js lui dit où, image par image), ses fruits tombent à son pied, puis sautent dedans à « Pressé minute ».
// Vue sans perspective, légèrement plongeante, ombres en aplat : le verre reste un objet posé sur la couleur.
// Les objets sont ceux d'echo (/experience/modeles/), chargés à la demande : un seul parfum à la fois.
import {
  Box3,
  CircleGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  NotEqualStencilFunc,
  OrthographicCamera,
  PMREMGenerator,
  ReplaceStencilOp,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const TAU = Math.PI * 2;
const PLONGEE = 0.21; // l'angle de la vue, en radians : on voit un peu le dessus du verre et le sol
const borner = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lisse = (a, b, x) => {
  const t = borner((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const melange = (a, b, t) => a + (b - a) * t;

/**
 * Les fruits au pied du verre, en hauteurs de verre : [x, z (vers nous), taille, cap, bascule, roulis, étage].
 * Composés à la main, comme une nature morte : rien ne passe devant le verre.
 */
const FRUITS = {
  fraise: {
    fichier: 'fraise',
    pose: [
      [-0.37, 0.12, 0.23, 0.5, 0, 1.42],
      [-0.2, 0.36, 0.19, -0.9, 0, 1.5],
      [0.33, 0.2, 0.22, 2.6, 0, 1.38],
      [0.44, -0.06, 0.2, 0.3, 0.12, 3.14],
      [0.14, 0.42, 0.16, 1.9, 0, 1.5],
      [-0.46, -0.14, 0.2, -2.2, 0.1, 0.25],
    ],
  },
  banane: {
    fichier: 'banane',
    pose: [
      [-0.31, 0.2, 0.47, 0.8, -1.5, 0],
      [0.3, 0.3, 0.44, 2.3, -1.5, 0],
      [-0.3, 0.27, 0.42, -0.15, -1.42, 0, 0.092],
    ],
  },
  myrtille: {
    fichier: 'myrtille',
    pose: [
      [-0.3, 0.14, 0.12, 0.3, -1.1, 0],
      [-0.4, 0.3, 0.1, 1.2, -0.6, 0.5],
      [-0.22, 0.34, 0.11, 2.2, -1.3, 0],
      [-0.44, 0.06, 0.09, 0.8, 0.4, 1],
      [-0.12, 0.44, 0.09, 4, -0.9, 0.2],
      [0.3, 0.16, 0.12, 5, -1.2, 0],
      [0.42, 0.3, 0.1, 3.1, -0.4, 0.7],
      [0.24, 0.38, 0.105, 1.7, -1, 0.3],
      [0.47, 0.04, 0.09, 0.2, -1.4, 0],
      [0.1, 0.48, 0.085, 2.8, -0.7, 0.9],
      [-0.33, 0.21, 0.1, 1, -1.2, 0.4, 0.085],
    ],
  },
  kiwi: {
    fichier: 'kiwi-moitie',
    pose: [
      [-0.33, 0.2, 0.25, 0.35, -0.8, 0.4],
      [0.36, 0.14, 0.26, -0.3, -0.42, 0],
      [0.13, 0.42, 0.2, -0.2, -1.05, 1.2],
      [-0.44, -0.12, 0.22, 0.5, -0.35, 2],
    ],
  },
};

/** Un ressort amorti : pour ce qui doit rebondir (la taille du verre, sa chute, son penché). */
class Ressort {
  constructor(x = 0, raideur = 170, frein = 16) {
    this.x = x;
    this.v = 0;
    this.cible = x;
    this.raideur = raideur;
    this.frein = frein;
  }
  pas(dt) {
    // deux demi-pas : stable même quand une image traîne
    for (let i = 0; i < 2; i++) {
      const a = -this.raideur * (this.x - this.cible) - this.frein * this.v;
      this.v += (a * dt) / 2;
      this.x += (this.v * dt) / 2;
    }
    return this.x;
  }
}

/** Un rebond qui retombe : de 0 (en l'air) à 1 (posé), avec deux petits sauts. */
/** 0 → 1 en dépassant un peu : le verre qui ressort. */
function depasse(t) {
  const u = t - 1;
  return 1 + 2.4 * u * u * u + 1.4 * u * u;
}

function rebond(t) {
  const n = 7.5625;
  const d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
}

export async function creerVerre({ toile, parfum: premier, lire, reduit }) {
  const renderer = new WebGLRenderer({ canvas: toile, antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping; // les couleurs des objets restent franches
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environmentIntensity = 0.95;
  const soleil = new DirectionalLight(0xfff6ea, 1.9);
  soleil.position.set(-3, 5, 6);
  scene.add(soleil);

  // une unité = un pixel : la scène se règle directement sur les emplacements de la page
  const camera = new OrthographicCamera(0, 1, 0, -1, 1, 8000);
  camera.position.z = 4000;

  const plateau = new Group(); // le verre et son sol : placé et mis à l'échelle en pixels
  const pivot = new Group(); // le verre tourne sur lui-même
  const sol = new Group(); // les fruits et les ombres
  plateau.rotation.order = 'ZXY';
  plateau.add(sol, pivot);
  scene.add(plateau);

  // les ombres : des aplats, une seule épaisseur même quand elles se recouvrent
  const disque = new CircleGeometry(1, 40).rotateX(-Math.PI / 2);
  const encre = new MeshBasicMaterial({
    color: 0x1b1230,
    transparent: true,
    opacity: 0.17,
    depthWrite: false,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: NotEqualStencilFunc,
    stencilZPass: ReplaceStencilOp,
  });
  const ombre = (rayon) => {
    const m = new Mesh(disque, encre);
    m.userData.rayon = rayon;
    m.renderOrder = -1;
    return m;
  };
  const ombreVerre = ombre(0.235);
  ombreVerre.position.set(0.05, 0.002, -0.015);
  sol.add(ombreVerre);

  // --- Les objets ------------------------------------------------------------------------------------------------
  const chargeur = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const boite = new Box3();
  const v3 = new Vector3();
  const anisotropie = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const objet = (fichier) =>
    chargeur.loadAsync(`/experience/modeles/${fichier}.glb`).then(({ scene: s }) => {
      s.traverse((o) => {
        if (o.isMesh && o.material.map) o.material.map.anisotropy = anisotropie;
      });
      return s;
    });

  /** Ramène un objet à l'origine, sa plus grande dimension valant 1 (les modèles arrivent à des échelles quelconques). */
  function normer(o) {
    o.updateMatrixWorld(true);
    boite.setFromObject(o);
    const t = boite.getSize(new Vector3());
    boite.getCenter(v3);
    o.position.sub(v3);
    const dedans = new Group().add(o);
    dedans.scale.setScalar(1 / Math.max(t.x, t.y, t.z));
    return new Group().add(dedans);
  }

  const parfums = {}; // id → { verre, fruits, presence, chute, visible… }
  const attentes = {};

  function monter(id, modeleVerre, modeleFruit) {
    // le verre : debout, pied à l'origine, haut de 1
    const verre = normer(modeleVerre);
    boite.setFromObject(verre);
    // son axe : le milieu de son pied (la paille et la garniture décentrent sa boîte), pour qu'il tourne rond
    const axe = new Vector3();
    let compte = 0;
    verre.updateMatrixWorld(true);
    verre.traverse((o) => {
      if (!o.isMesh) return;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 3) {
        v3.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        if (v3.y < boite.min.y + 0.1) {
          axe.x += v3.x;
          axe.z += v3.z;
          compte++;
        }
      }
    });
    if (compte) axe.divideScalar(compte);
    verre.children[0].position.set(-axe.x, -boite.min.y, -axe.z);
    verre.visible = false;
    pivot.add(verre);

    // ses fruits, chacun couché comme sa pose le demande, avec son ombre
    const fruits = new Group();
    const unite = normer(modeleFruit);
    const morceaux = FRUITS[id].pose.map(([x, z, taille, cap, bascule, roulis, etage = 0], i) => {
      const m = unite.clone();
      m.rotation.order = 'YXZ';
      m.rotation.set(bascule, cap, roulis);
      m.updateMatrixWorld(true);
      boite.setFromObject(m, true);
      const porte = new Group().add(m);
      m.position.y = -boite.min.y; // posé sur le sol
      const o = ombre(1);
      const forme = [taille * (boite.max.x - boite.min.x) * 0.5, taille * (boite.max.z - boite.min.z) * 0.5];
      fruits.add(porte, o);
      return { porte, m, o, forme, x, z, taille, sol: etage, hauteur: (boite.max.y - boite.min.y) * taille, retard: i / FRUITS[id].pose.length, tour: (i % 2 ? 1 : -1) * (2 + (i % 3)) };
    });
    // l'ordre du saut : du plus proche du verre au plus lointain, ceux du dessus d'abord
    [...morceaux].sort((a, b) => b.sol - a.sol || Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).forEach((f, i) => (f.rang = i));
    fruits.visible = false;
    sol.add(fruits);
    parfums[id] = { id, verre, fruits, morceaux, presence: 0, tombe: 1, fruitsLa: 0 };
    return parfums[id];
  }

  /** Va chercher un parfum (son verre et son fruit), une seule fois. */
  function charger(id) {
    attentes[id] ??= Promise.all([objet(`verre-${id}`), objet(FRUITS[id].fichier)]).then(([a, b]) => monter(id, a, b));
    return attentes[id];
  }

  // --- L'état ------------------------------------------------------------------------------------------------------
  let courant = premier;
  let L = 1;
  let H = 1;
  const place = { cle: '', x: 0, y: 0, h: 0, sorti: 1, pret: false };
  const taille = new Ressort(1, 210, 13);
  const penche = new Ressort(0, 120, 11);
  const regard = { x: 0, y: 0, cx: 0, cy: 0 };
  let lacet = -0.35; // l'angle du verre
  let elan = 0; // ce que la main lui a donné
  let tours = 0; // un tour complet à chaque changement de parfum
  let toursFaits = 0;
  let bond = 1; // 0 → 1 : un petit saut quand on touche le verre ou qu'on change la commande
  let dernierDefile = null;
  let vitesse = 0;
  let temps = 0;

  function redim() {
    L = toile.clientWidth || innerWidth;
    H = toile.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(L, H, false);
    camera.right = L;
    camera.bottom = -H;
    camera.updateProjectionMatrix();
  }

  function image(dt) {
    const c = lire();
    const calme = reduit.matches;
    temps += dt;

    // Où le verre se tient : collé à sa place. Quand la place change, il ne traverse pas la page :
    // il rentre sur lui-même, change de place, puis ressort.
    if (!place.pret || calme) {
      Object.assign(place, { cle: c.cle, x: c.x, y: c.y, h: c.h, sorti: 1, pret: true });
    } else if (c.cle !== place.cle) {
      place.sorti = Math.max(0, place.sorti - dt / 0.13);
      if (place.sorti === 0) {
        Object.assign(place, { cle: c.cle, x: c.x, y: c.y, h: c.h });
        for (const p of Object.values(parfums)) p.fruitsLa = 0; // les fruits retombent à la nouvelle place
      }
    } else {
      const k = 1 - Math.exp(-dt * 45);
      place.x += (c.x - place.x) * k;
      place.y += (c.y - place.y) * k;
      place.h += (c.h - place.h) * k;
      place.sorti = Math.min(1, place.sorti + dt / 0.36);
    }
    const sorti = c.cle === place.cle ? depasse(place.sorti) : place.sorti;

    // le défilement le fait tourner et pencher
    if (dernierDefile === null) dernierDefile = c.defile;
    const pas = c.defile - dernierDefile;
    dernierDefile = c.defile;
    vitesse = melange(vitesse, dt > 0 ? pas / dt : 0, 0.25);
    penche.cible = calme ? 0 : borner(-vitesse * 0.00011, -0.2, 0.2);
    penche.pas(dt);
    if (!calme) lacet += pas * 0.0024;
    lacet += elan * dt;
    elan *= Math.exp(-dt * 3.2);
    toursFaits += (tours - toursFaits) * (calme ? 1 : 1 - Math.exp(-dt * 4.2));
    regard.x += (regard.cx - regard.x) * (1 - Math.exp(-dt * 5));
    regard.y += (regard.cy - regard.y) * (1 - Math.exp(-dt * 5));

    taille.cible = c.echelle;
    if (calme) taille.x = c.echelle;
    else taille.pas(dt);
    bond = Math.min(1, bond + dt / 0.5);
    const saut = Math.sin(bond * Math.PI) * 0.09 * (1 - bond * 0.3);

    plateau.position.set(place.x, -place.y, 0);
    plateau.scale.setScalar(Math.max(0.01, place.h * taille.x * sorti));
    plateau.rotation.set(PLONGEE + regard.y * 0.07, 0, penche.x + regard.x * -0.03);
    const flotte = calme ? 0 : Math.sin(temps * 0.55) * 0.16;
    pivot.rotation.y = lacet + toursFaits + flotte + regard.x * 0.5;
    sol.rotation.y = calme ? 0 : regard.x * 0.14 + Math.sin(lacet * 0.5) * 0.1;

    // les verres : celui du parfum arrive en tombant, les autres rentrent
    let hauteurVerre = 0;
    for (const p of Object.values(parfums)) {
      const la = p.id === courant;
      const libre = Object.values(parfums).every((q) => q === p || q.presence < 0.2);
      p.presence = calme ? Number(la) : borner(p.presence + (la ? (libre ? dt / 0.7 : 0) : -dt / 0.2));
      p.verre.visible = p.presence > 0.001;
      if (p.verre.visible) {
        const e = la ? rebond(p.presence) : p.presence;
        const grossit = la ? lisse(0, 0.25, p.presence) : p.presence;
        p.verre.scale.setScalar(Math.max(0.001, grossit));
        p.verre.position.y = (la ? (1 - e) * 0.55 : 0) + saut;
        if (la) hauteurVerre = p.verre.position.y;
      }

      // ses fruits : ils tombent à leur place, puis sautent dans le verre à « Pressé minute »
      const veut = la && c.fruits > 0.5 && c.cle === place.cle && p.presence > 0.45 ? 1 : 0;
      p.fruitsLa = calme ? veut : borner(p.fruitsLa + (veut ? dt / 1.1 : -dt / 0.28));
      p.fruits.visible = p.fruitsLa > 0.001;
      if (!p.fruits.visible) continue;
      const n = p.morceaux.length;
      for (const f of p.morceaux) {
        const arrive = veut ? borner((p.fruitsLa - f.retard * 0.5) / 0.5) : p.fruitsLa;
        const pose = veut ? rebond(arrive) : 1;
        const dedans = lisse(0, 1, borner(c.saut * (n * 0.55 + 1.45) - f.rang * 0.55));
        const envol = Math.sin(dedans * Math.PI);
        const x = melange(f.x, 0, dedans);
        const z = melange(f.z, 0, dedans);
        const y = f.sol + (1 - pose) * 1.1 + melange(0, 0.86, dedans) + envol * 0.42;
        f.porte.position.set(x, y, z);
        const grandeur = f.taille * (veut ? lisse(0, 0.3, arrive) : arrive) * (1 - lisse(0.72, 1, dedans));
        f.porte.scale.setScalar(Math.max(0.0001, grandeur));
        f.porte.rotation.set(dedans * f.tour, 0, (1 - pose) * f.tour * 0.4 + dedans * f.tour * 0.6);
        // l'ombre rétrécit quand le fruit s'élève
        const haut = y - f.sol;
        const r = Math.max(0.0001, (veut ? lisse(0, 0.3, arrive) : arrive) * (1 - lisse(0, 0.9, haut)) * (1 - lisse(0.1, 0.6, dedans)));
        f.o.scale.set(f.forme[0] * r, 1, f.forme[1] * r);
        f.o.position.set(x + 0.03, 0.001 + f.sol * 0.0001, z - 0.01);
      }
    }
    const pose = parfums[courant]?.presence ?? 0;
    ombreVerre.scale.setScalar(Math.max(0.0001, ombreVerre.userData.rayon * lisse(0.1, 0.9, pose) * (1 - lisse(0, 0.7, hauteurVerre))));

    renderer.render(scene, camera);
  }

  // --- La boucle : en pause quand l'onglet est caché -------------------------------------------------------------
  let avant = 0;
  let boucle = 0;
  function tic(t) {
    boucle = requestAnimationFrame(tic);
    const dt = Math.min(0.05, (t - avant) / 1000 || 0.016);
    avant = t;
    image(dt);
  }
  const marcher = () => {
    cancelAnimationFrame(boucle);
    if (!document.hidden) {
      avant = performance.now();
      boucle = requestAnimationFrame(tic);
    }
  };
  document.addEventListener('visibilitychange', marcher);
  new ResizeObserver(redim).observe(toile);
  addEventListener('resize', redim);

  redim();
  await charger(premier);
  marcher();

  return {
    get parfum() {
      return courant;
    },
    /** Change de parfum : l'ancien verre rentre tout de suite, le nouveau tombe dès qu'il est chargé. */
    changer(id) {
      if (id === courant || !FRUITS[id]) return;
      courant = id;
      tours += TAU;
      charger(id).catch((e) => console.warn('Pulpe : objet introuvable', id, e));
    },
    precharger(id) {
      if (FRUITS[id]) charger(id).catch(() => {});
    },
    /** La main fait tourner le verre. */
    tourner(angle) {
      lacet += angle;
      elan = melange(elan, angle * 60, 0.5);
    },
    sauter() {
      if (!reduit.matches) bond = 0;
    },
    /** La souris : le verre se tourne un peu vers elle. */
    regarder(x, y) {
      regard.cx = reduit.matches ? 0 : x;
      regard.cy = reduit.matches ? 0 : y;
    },
  };
}
