// Le légume de la saison, en 3D, posé au centre du cadran comme une nature morte : lumière de fenêtre venue de la
// gauche, ombre portée sur la table, rotation lente. Il tourne avec le cadran et se penche un peu vers le pointeur.
// Toile transparente ; un seul légume chargé au départ, les autres à la demande. Les objets ont été générés par echo.
import {
  Box3,
  Color,
  DirectionalLight,
  Group,
  Mesh,
  NeutralToneMapping,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const DOSSIER = '/demos/la-table-d-anselme/modeles/';
/**
 * La pose de chaque légume : `taille` (sa plus grande dimension, la toile en mesure 4,6), `cap` (le quart de tour
 * de départ), `penche` et `roule` (comment il est posé), `leve` (en taille : de combien on le remonte).
 */
const POSES = {
  asperges: { taille: 2.75, cap: 0.5, penche: 0, roule: 0, leve: 0 },
  tomate: { taille: 2.2, cap: 0.4, penche: 0, roule: 0, leve: 0 },
  potimarron: { taille: 2.25, cap: -0.5, penche: 0, roule: 0, leve: 0 },
  chou: { taille: 2.45, cap: 0.3, penche: 0, roule: 0, leve: 0 },
};

export function creerScene(toile, { encre = '#14211B', reduit = false, surPret } = {}) {
  const rendu = new WebGLRenderer({ canvas: toile, alpha: true, antialias: true, powerPreference: 'high-performance' });
  rendu.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  rendu.outputColorSpace = SRGBColorSpace;
  rendu.toneMapping = NeutralToneMapping;
  rendu.toneMappingExposure = 1.05;
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = PCFSoftShadowMap;
  rendu.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(rendu);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.62;
  pmrem.dispose();

  // La fenêtre : une lumière chaude, haute, venue de la gauche, qui porte l'ombre vers la droite.
  const fenetre = new DirectionalLight(0xfff1dc, 3.1);
  fenetre.position.set(-4.2, 5.2, 3.4);
  fenetre.castShadow = true;
  fenetre.shadow.mapSize.set(1024, 1024);
  fenetre.shadow.radius = 9;
  fenetre.shadow.blurSamples = 16;
  fenetre.shadow.bias = -0.0004;
  fenetre.shadow.normalBias = 0.03;
  Object.assign(fenetre.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 0.5, far: 16 });
  scene.add(fenetre);
  // Le ciel renvoyé par le mur d'en face : un contre-jour froid et faible.
  const mur = new DirectionalLight(0xd5e4ff, 0.75);
  mur.position.set(3.5, 2, -3);
  scene.add(mur);

  const table = new Mesh(new PlaneGeometry(14, 14), new ShadowMaterial({ color: new Color(encre), opacity: 0.2 }));
  table.rotation.x = -Math.PI / 2;
  table.receiveShadow = true;
  scene.add(table);

  const camera = new PerspectiveCamera(24, 1, 0.1, 50);
  const plateau = new Group(); // tourne (cadran + rotation lente)
  const berceau = new Group(); // se penche vers le pointeur
  berceau.add(plateau);
  scene.add(berceau);

  const charges = new Map(); // nom → promesse du légume prêt à poser
  const chargeur = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  function charger(nom) {
    if (!charges.has(nom)) {
      charges.set(
        nom,
        chargeur.loadAsync(`${DOSSIER}${nom}.glb`).then((g) => {
          const objet = g.scene;
          const pose = POSES[nom];
          objet.rotation.set(pose.penche, 0, pose.roule);
          objet.updateMatrixWorld(true);
          let boite = new Box3().setFromObject(objet);
          const t = boite.getSize(new Vector3());
          objet.scale.multiplyScalar(pose.taille / Math.max(t.x, t.y, t.z));
          objet.updateMatrixWorld(true);
          boite = new Box3().setFromObject(objet);
          const c = boite.getCenter(new Vector3());
          objet.position.set(-c.x, -boite.min.y + pose.leve * pose.taille, -c.z); // centré, posé sur la table
          objet.traverse((o) => {
            if (!o.isMesh) return;
            o.castShadow = true;
            o.receiveShadow = true;
            if (o.material.map) o.material.map.anisotropy = 8;
          });
          const socle = new Group();
          socle.add(objet);
          socle.userData = { hauteur: boite.max.y - boite.min.y, cap: pose.cap };
          rendu.compile(socle, camera, scene);
          return socle;
        }),
      );
    }
    return charges.get(nom);
  }

  let courant = null; // { nom, socle }
  let attendu = null;
  let arrivee = 1; // 0 → 1 : le légume se pose
  let tour = 0; // la rotation lente
  let cadran = 0; // la part de rotation donnée par le cadran (radians)
  let cadranVu = 0;
  const pointeur = { x: 0, y: 0, vx: 0, vy: 0 };
  let visible = true;
  let image = 0;
  let avant = 0;
  let sale = true;

  function cadrer() {
    const l = toile.clientWidth || 1;
    const h = toile.clientHeight || 1;
    rendu.setSize(l, h, false);
    camera.aspect = l / h;
    // la toile est carrée : on regarde le légume d'un peu au-dessus, à hauteur de table de cuisine
    const hauteur = courant ? courant.socle.userData.hauteur : 1.6;
    const elevation = 0.3;
    const distance = 11.2;
    const vise = hauteur * 0.46;
    camera.position.set(0, vise + Math.sin(elevation) * distance, Math.cos(elevation) * distance);
    camera.lookAt(0, vise, 0);
    camera.updateProjectionMatrix();
    sale = true;
  }

  function dessiner(t) {
    image = 0;
    const dt = Math.min(0.05, (t - (avant || t)) / 1000);
    avant = t;
    if (!reduit) tour += dt * 0.16;
    cadranVu += (cadran - cadranVu) * Math.min(1, dt * 9);
    pointeur.vx += (pointeur.x - pointeur.vx) * Math.min(1, dt * 4);
    pointeur.vy += (pointeur.y - pointeur.vy) * Math.min(1, dt * 4);
    if (arrivee < 1) arrivee = Math.min(1, arrivee + dt / 0.9);
    if (courant) {
      // posé avec un léger rebond
      const k = arrivee;
      const rebond = 1 - Math.pow(1 - k, 3) * Math.cos(k * 7.5);
      const s = reduit ? 1 : 0.72 + 0.28 * rebond;
      courant.socle.scale.setScalar(s);
      plateau.rotation.y = courant.socle.userData.cap + tour + cadranVu + (reduit ? 0 : (1 - k) * -1.1);
    }
    berceau.rotation.x = pointeur.vy * 0.09;
    berceau.rotation.z = -pointeur.vx * 0.07;
    berceau.rotation.y = pointeur.vx * 0.32;
    rendu.render(scene, camera);
    const bouge = !reduit || arrivee < 1 || Math.abs(cadran - cadranVu) > 0.001 || Math.abs(pointeur.x - pointeur.vx) > 0.002 || Math.abs(pointeur.y - pointeur.vy) > 0.002;
    sale = false;
    if (bouge) demander();
  }
  function demander() {
    if (!image && visible && !document.hidden) image = requestAnimationFrame(dessiner);
  }

  /** Montre le légume d'une saison (nom du fichier). Rend une promesse tenue quand il est à l'image. */
  async function montrer(nom) {
    attendu = nom;
    if (courant?.nom === nom) return;
    const socle = await charger(nom);
    if (attendu !== nom) return; // on a encore tourné entre-temps
    if (courant) plateau.remove(courant.socle);
    courant = { nom, socle };
    plateau.add(socle);
    arrivee = 0;
    cadrer();
    avant = 0;
    rendu.render(scene, camera);
    demander();
    surPret?.(nom);
  }

  const observateur = new ResizeObserver(cadrer);
  observateur.observe(toile);
  const vue = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    avant = 0;
    if (visible) demander();
  });
  vue.observe(toile);
  document.addEventListener('visibilitychange', () => {
    avant = 0;
    demander();
  });
  cadrer();

  return {
    montrer,
    /** Charge un légume sans le montrer. */
    preparer: (nom) => charger(nom).catch(() => {}),
    /** L'angle du cadran, en degrés : le légume tourne avec lui. */
    tourner(degres) {
      cadran = (-degres * Math.PI) / 180;
      demander();
    },
    /** Le pointeur, de -1 à 1 autour du centre du légume. */
    pencher(x, y) {
      pointeur.x = Math.max(-1, Math.min(1, x));
      pointeur.y = Math.max(-1, Math.min(1, y));
      demander();
    },
    /** La couleur de l'ombre suit l'encre de la saison. */
    teinter(couleur) {
      table.material.color.set(couleur);
      demander();
    },
    /** Une image fixe de la toile (PNG, fond transparent), pour fabriquer les images de secours. */
    image(cap = 0) {
      const garde = [tour, cadranVu, arrivee, pointeur.vx, pointeur.vy];
      tour = cap;
      cadranVu = 0;
      arrivee = 1;
      pointeur.vx = pointeur.vy = 0;
      if (courant) {
        courant.socle.scale.setScalar(1);
        plateau.rotation.y = courant.socle.userData.cap + tour;
      }
      berceau.rotation.set(0, 0, 0);
      rendu.render(scene, camera);
      const url = toile.toDataURL('image/png');
      [tour, cadranVu, arrivee, pointeur.vx, pointeur.vy] = garde;
      return url;
    },
  };
}
