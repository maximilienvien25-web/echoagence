// Shiosai : les nigiris en 3D. Un seul moteur de rendu pour toute la page ; chaque emplacement (`[data-nigiri]`)
// a sa propre petite toile 2D, posée dans la page, où l'image rendue est recopiée. Les toiles défilent donc avec le
// texte, sans décalage, et rien n'est calculé pour un emplacement hors de l'écran.
import {
  CanvasTexture,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  Box3,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const FORMAT = 3 / 2; // format de l'image fixe : la scène est cadrée pour tenir dans ce rectangle, quel que soit l'emplacement
const CHAMP = 22; // degrés, à la verticale, pour un emplacement au format 3:2 ou plus large
const LONGUEUR = 1.9; // longueur d'un nigiri une fois mis à l'échelle
const TOUR = 56; // secondes pour un tour complet : très lent
const ANGLE = -0.62; // l'angle de départ (celui de l'image fixe), en radians

/** Un ressort amorti : `v` rejoint `cible`. */
function ressort(v = 0, raideur = 60, frein = 13) {
  return {
    v,
    cible: v,
    vit: 0,
    avance(dt) {
      this.vit += ((this.cible - this.v) * raideur - this.vit * frein) * dt;
      this.v += this.vit * dt;
      return this.v;
    },
  };
}

/** L'ombre de contact : une tache douce sous la pièce. */
function ombre() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(3, 12, 19, 0.62)');
  g.addColorStop(0.55, 'rgba(3, 12, 19, 0.22)');
  g.addColorStop(1, 'rgba(3, 12, 19, 0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const m = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

/**
 * Lance les nigiris. `calme` : rien ne tourne tout seul (animations réduites, ou `?fixe` pour photographier).
 * Rend `false` si WebGL manque : les images fixes restent en place.
 */
export async function lancerNigiris({ calme = false } = {}) {
  const lieux = [...document.querySelectorAll('[data-nigiri]')];
  if (!lieux.length) return false;

  let rendu;
  try {
    rendu = new WebGLRenderer({ alpha: true, antialias: true });
  } catch {
    return false;
  }
  rendu.outputColorSpace = SRGBColorSpace;
  rendu.toneMapping = NeutralToneMapping;
  rendu.setClearColor(0x000000, 0);
  rendu.setScissorTest(true);
  const toile = rendu.domElement;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(rendu);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.82;
  pmrem.dispose();
  const cle = new DirectionalLight(0xfff1e2, 2.1); // la lampe du comptoir, au-dessus, un peu devant
  cle.position.set(-2.2, 4.5, 2.6);
  const contre = new DirectionalLight(0xcfe3f2, 0.7); // un filet froid, par l'arrière
  contre.position.set(3, 1.6, -3.5);
  scene.add(cle, contre);

  const camera = new PerspectiveCamera(CHAMP, FORMAT, 0.1, 50);
  const hauteur = 26 * (Math.PI / 180); // on regarde la pièce d'un peu au-dessus, comme assis au comptoir
  const recul = 5.5;
  camera.position.set(0, Math.sin(hauteur) * recul, Math.cos(hauteur) * recul);
  camera.lookAt(0, 0.04, 0);

  // Les objets : chacun dans un pivot, centré, posé à plat, ramené à la même longueur.
  const chargeur = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const pivots = new Map();
  const noms = [...new Set(lieux.map((l) => l.dataset.nigiri))];
  await Promise.all(
    noms.map(async (nom) => {
      const { scene: objet } = await chargeur.loadAsync(`/demos/shiosai/modeles/nigiri-${nom}.glb`);
      const boite = new Box3().setFromObject(objet);
      const taille = boite.getSize(new Vector3());
      const centre = boite.getCenter(new Vector3());
      const echelle = LONGUEUR / Math.max(taille.x, taille.z);
      objet.position.sub(centre).multiplyScalar(echelle);
      objet.scale.multiplyScalar(echelle);
      objet.traverse((o) => {
        if (o.isMesh && o.material.map) o.material.map.anisotropy = rendu.capabilities.getMaxAnisotropy();
      });
      const sol = ombre();
      sol.position.y = (-taille.y * echelle) / 2 + 0.004;
      sol.scale.set(taille.x * echelle * 1.5, taille.z * echelle * 2.1, 1);
      const pivot = new Group();
      pivot.add(objet, sol);
      pivot.visible = false;
      scene.add(pivot);
      pivots.set(nom, pivot);
    }),
  );

  const dpr = Math.min(devicePixelRatio || 1, 2);
  const emplacements = lieux.map((el) => {
    const dessin = el.querySelector('canvas');
    return {
      el,
      dessin,
      trait: dessin.getContext('2d'),
      pivot: pivots.get(el.dataset.nigiri),
      l: 0,
      h: 0,
      vu: false,
      angle: 0,
      penche: ressort(0, 34, 10), // la pièce se tourne un peu vers la souris ou le doigt
      leve: ressort(0, 34, 10),
      pose: ressort(el.hasAttribute('data-nigiri-pose') ? 1 : 0, 70, 12), // 0 : en l'air ; 1 : posée
    };
  });

  let largeur = 0;
  let haut = 0;
  function mesurer() {
    largeur = haut = 0;
    for (const e of emplacements) {
      e.l = Math.round(e.el.clientWidth);
      e.h = Math.round(e.el.clientHeight);
      e.dessin.width = Math.round(e.l * dpr);
      e.dessin.height = Math.round(e.h * dpr);
      largeur = Math.max(largeur, e.l);
      haut = Math.max(haut, e.h);
    }
    rendu.setPixelRatio(dpr);
    rendu.setSize(Math.max(1, largeur), Math.max(1, haut), false);
  }

  function dessiner(e, dt) {
    if (!e.l || !e.h) return;
    if (!calme) e.angle += (dt * Math.PI * 2) / TOUR;
    const pose = e.pose.avance(dt);
    const p = e.pivot;
    p.visible = true;
    p.rotation.set(e.leve.avance(dt) + (1 - pose) * 0.1, ANGLE + e.angle + e.penche.avance(dt), (1 - pose) * -0.07);
    p.position.y = (1 - pose) * 0.3;
    // Le rectangle 3:2 de l'image fixe tient en entier dans l'emplacement.
    const format = e.l / e.h;
    camera.aspect = format;
    camera.fov = format >= FORMAT ? CHAMP : 2 * Math.atan((Math.tan((CHAMP * Math.PI) / 360) * FORMAT) / format) * (180 / Math.PI);
    camera.updateProjectionMatrix();
    rendu.setViewport(0, 0, e.l, e.h);
    rendu.setScissor(0, 0, e.l, e.h);
    rendu.clear();
    rendu.render(scene, camera);
    p.visible = false;
    e.trait.clearRect(0, 0, e.dessin.width, e.dessin.height);
    e.trait.drawImage(toile, 0, toile.height - e.dessin.height, e.dessin.width, e.dessin.height, 0, 0, e.dessin.width, e.dessin.height);
    e.dessin.style.opacity = Math.min(1, Math.max(0, pose * 1.6)).toFixed(3);
  }

  let boucle = 0;
  let avant = 0;
  function image(t) {
    boucle = 0;
    const dt = Math.min(0.05, avant ? (t - avant) / 1000 : 0.016);
    avant = t;
    let reste = false;
    for (const e of emplacements) {
      if (!e.vu) continue;
      dessiner(e, dt);
      // Sans mouvement imposé, on s'arrête dès que les ressorts sont au repos.
      if (!calme || Math.abs(e.pose.vit) + Math.abs(e.penche.vit) + Math.abs(e.leve.vit) > 0.002 || Math.abs(e.pose.cible - e.pose.v) + Math.abs(e.penche.cible - e.penche.v) > 0.002) reste = true;
    }
    if (reste) relancer();
    else avant = 0;
  }
  function relancer() {
    if (!boucle && !document.hidden) boucle = requestAnimationFrame(image);
  }

  mesurer();
  new ResizeObserver(() => {
    mesurer();
    relancer();
  }).observe(document.documentElement);
  for (const e of emplacements) new ResizeObserver(() => (mesurer(), relancer())).observe(e.el);

  const veille = new IntersectionObserver(
    (entrees) => {
      for (const x of entrees) {
        const e = emplacements.find((k) => k.el === x.target);
        e.vu = x.isIntersecting;
        if (e.vu) e.pose.cible = 1; // la pièce se pose quand elle arrive à l'écran
        else if (!e.el.hasAttribute('data-nigiri-pose')) {
          e.pose.v = e.pose.cible = 0;
          e.pose.vit = 0;
        }
      }
      relancer();
    },
    { rootMargin: '40px' },
  );
  emplacements.forEach((e) => veille.observe(e.el));
  document.addEventListener('visibilitychange', () => {
    avant = 0;
    relancer();
  });

  // La souris ou le doigt : la pièce se tourne légèrement vers lui.
  function vers(x, y) {
    for (const e of emplacements) {
      if (!e.vu) continue;
      const r = e.el.getBoundingClientRect();
      const dx = Math.max(-1, Math.min(1, (x - (r.left + r.width / 2)) / (innerWidth / 2)));
      const dy = Math.max(-1, Math.min(1, (y - (r.top + r.height / 2)) / (innerHeight / 2)));
      e.penche.cible = dx * 0.42;
      e.leve.cible = dy * 0.1;
    }
    relancer();
  }
  addEventListener('pointermove', (ev) => ev.pointerType === 'mouse' && vers(ev.clientX, ev.clientY), { passive: true });
  addEventListener('touchmove', (ev) => vers(ev.touches[0].clientX, ev.touches[0].clientY), { passive: true });
  addEventListener(
    'touchend',
    () => {
      for (const e of emplacements) e.penche.cible = e.leve.cible = 0;
      relancer();
    },
    { passive: true },
  );

  // Première image dessinée : les toiles prennent la place des images fixes.
  for (const e of emplacements) {
    const r = e.el.getBoundingClientRect();
    e.vu = r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    if (e.vu) e.pose.cible = 1;
  }
  image(performance.now());
  for (const e of emplacements) e.el.classList.add('est-vivant');
  relancer();
  return true;
}
