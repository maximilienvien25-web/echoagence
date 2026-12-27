// Le burger du héros : un objet 3D sur une toile transparente. Il tourne avec le défilement, penche vers la souris
// ou le doigt, et s'écrase un peu quand on tape dessus. Chargé après le premier affichage (main.js) : en attendant,
// et si WebGL manque, c'est l'image fixe `img/burger.webp` (la même pose) qui tient la place.
import {
  Box3,
  DirectionalLight,
  Group,
  NeutralToneMapping,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const CAP = -0.5; // la pose de départ (celle de l'image fixe) : de trois quarts
const PLONGEE = 0.2; // on voit un peu le dessus du pain

/** Un ressort amorti. */
class Ressort {
  constructor(x = 0, raideur = 120, frein = 12) {
    this.x = x;
    this.v = 0;
    this.cible = x;
    this.raideur = raideur;
    this.frein = frein;
  }
  pas(dt) {
    for (let i = 0; i < 2; i++) {
      this.v += ((-this.raideur * (this.x - this.cible) - this.frein * this.v) * dt) / 2;
      this.x += (this.v * dt) / 2;
    }
    return this.x;
  }
  get calme() {
    return Math.abs(this.x - this.cible) < 0.0005 && Math.abs(this.v) < 0.0005;
  }
}

export async function creerBurger({ toile, url, reduit }) {
  const renderer = new WebGLRenderer({ canvas: toile, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environmentIntensity = 1;
  const soleil = new DirectionalLight(0xfff3e0, 1.7);
  soleil.position.set(-3, 6, 5);
  scene.add(soleil);

  const camera = new PerspectiveCamera(26, 1, 0.1, 50);

  // l'objet arrive à une échelle quelconque : on mesure, on centre, on le ramène à 2 de haut ou de large
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
  const objet = gltf.scene;
  const boite = new Box3().setFromObject(objet);
  const taille = boite.getSize(new Vector3());
  const centre = boite.getCenter(new Vector3());
  objet.position.sub(centre);
  const tourne = new Group(); // le cap : défilement et lente dérive
  tourne.add(objet);
  tourne.scale.setScalar(2 / Math.max(taille.x, taille.y, taille.z));
  const penche = new Group(); // l'inclinaison vers la souris, l'écrasement
  penche.add(tourne);
  scene.add(penche);

  // cadrage : le burger tient dans la toile avec de quoi pencher sans être coupé
  const distance = 1.26 / Math.tan((camera.fov * Math.PI) / 360);
  camera.position.set(0, Math.sin(PLONGEE) * distance, Math.cos(PLONGEE) * distance);
  camera.lookAt(0, 0, 0);

  const penX = new Ressort(0, 90, 11);
  const penZ = new Ressort(0, 90, 11);
  const ecrase = new Ressort(0, 260, 9); // un coup, et ça rebondit
  let cap = CAP;
  let capCible = CAP;
  let derive = 0;

  function mesurer() {
    const l = toile.clientWidth;
    const h = toile.clientHeight;
    if (!l || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(l, h, false);
    camera.aspect = l / h;
    camera.updateProjectionMatrix();
  }

  function dessiner() {
    tourne.rotation.y = cap + derive;
    penche.rotation.x = penX.x;
    penche.rotation.z = penZ.x;
    const e = ecrase.x;
    penche.scale.set(1 + e * 0.5, 1 - e, 1 + e * 0.5);
    penche.position.y = -e * 0.9; // il s'écrase vers le bas, pas autour de son milieu
    renderer.render(scene, camera);
  }

  // ——— les gestes ———
  const viser = (x, y) => {
    const r = toile.getBoundingClientRect();
    const nx = Math.max(-1, Math.min(1, (x - (r.left + r.width / 2)) / (window.innerWidth / 2)));
    const ny = Math.max(-1, Math.min(1, (y - (r.top + r.height / 2)) / (window.innerHeight / 2)));
    penZ.cible = -nx * 0.26;
    penX.cible = ny * 0.24;
    reveiller();
  };
  const lacher = () => {
    penZ.cible = 0;
    penX.cible = 0;
    reveiller();
  };
  const surSouris = (e) => e.pointerType === 'mouse' && viser(e.clientX, e.clientY);
  const surDoigt = (e) => e.touches[0] && viser(e.touches[0].clientX, e.touches[0].clientY);
  const surDefilement = () => {
    capCible = CAP + (window.scrollY / window.innerHeight) * 4.2;
    reveiller();
  };
  const taper = () => {
    ecrase.v += 2.6;
    reveiller();
  };

  // ——— la boucle : elle ne tourne que si le burger est à l'écran, l'onglet visible, et qu'il reste du mouvement ———
  let visible = true;
  let boucle = 0;
  let avant = 0;
  function image(t) {
    boucle = 0;
    const dt = Math.min(0.04, (t - avant) / 1000 || 0.016);
    avant = t;
    if (!reduit) derive += dt * 0.14;
    cap += (capCible - cap) * Math.min(1, dt * 7);
    penX.pas(dt);
    penZ.pas(dt);
    ecrase.pas(dt);
    dessiner();
    const fini = reduit && penX.calme && penZ.calme && ecrase.calme && Math.abs(capCible - cap) < 0.001;
    if (!fini) reveiller();
  }
  function reveiller() {
    if (boucle || !visible || document.hidden) return;
    avant = performance.now();
    boucle = requestAnimationFrame(image);
  }

  const taille0 = new ResizeObserver(() => {
    mesurer();
    dessiner();
  });
  taille0.observe(toile);
  const vue = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    reveiller();
  });
  vue.observe(toile);
  document.addEventListener('visibilitychange', reveiller);

  if (!reduit) {
    window.addEventListener('pointermove', surSouris, { passive: true });
    window.addEventListener('touchstart', surDoigt, { passive: true });
    window.addEventListener('touchmove', surDoigt, { passive: true });
    window.addEventListener('touchend', lacher, { passive: true });
    window.addEventListener('scroll', surDefilement, { passive: true });
    document.documentElement.addEventListener('pointerleave', lacher);
    surDefilement();
    cap = capCible;
  }

  mesurer();
  dessiner();
  return {
    taper,
    /** Le burger prend vie : un petit écrasement au moment où il remplace l'image fixe. */
    saluer() {
      if (!reduit) ecrase.v += 1.4;
      reveiller();
    },
  };
}
