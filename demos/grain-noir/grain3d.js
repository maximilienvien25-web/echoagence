// Le grain en 3D. Une seule petite toile carrée, posée dans la page (elle défile avec elle, sans retard), qui
// passe d'une ancre à l'autre : le « o » du nom dans le héros, la scène de la courbe, le « o » du pied.
// Sa couleur suit la cuisson : du vert pâle au presque noir, mat puis luisant.
import { Color, DirectionalLight, Euler, Group, PMREMGenerator, PerspectiveCamera, Quaternion, SRGBColorSpace, Scene, Box3, Vector3, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DUREE, couleur, gonflement, rugosite } from './donnees.js';

const CADRE = 0.76; // part de la toile qu'occupe le grain cuit, dans sa longueur
const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lisse = (k) => k * k * (3 - 2 * k);
const melange = (a, b, k) => a + (b - a) * k;

/** Luminance moyenne de la texture du grain (en linéaire), pour pouvoir la ramener autour de 1. */
function luminanceMoyenne(image) {
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(image, 0, 0, 64, 64);
    const d = x.getImageData(0, 0, 64, 64).data;
    const lin = (v) => Math.pow(v / 255, 2.2);
    let somme = 0;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) {
      const l = 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
      if (l > 0.004) {
        somme += l;
        n++;
      }
    }
    return n ? somme / n : 0.1;
  } catch {
    return 0.1;
  }
}

export async function creerGrain({ toile, ancres, cuisson, calme }) {
  const rendu = new WebGLRenderer({ canvas: toile, alpha: true, antialias: true, powerPreference: 'high-performance' });
  rendu.setClearColor(0x000000, 0);
  rendu.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(rendu);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.5;
  pmrem.dispose();
  const soleil = new DirectionalLight(0xffffff, 1.5);
  soleil.position.set(-2.2, 3.2, 4);
  scene.add(soleil);
  const contre = new DirectionalLight(0xffffff, 0.3);
  contre.position.set(3, -1, 2);
  scene.add(contre);

  const camera = new PerspectiveCamera(20, 1, 0.1, 30);
  camera.position.set(0, 0, 4);
  const hauteurVue = 2 * 4 * Math.tan((20 * Math.PI) / 360);

  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/demos/grain-noir/modeles/grain.glb');
  const objet = gltf.scene;

  // Cadrage : le grain est centré et ramené à une longueur de 1.
  const boite = new Box3().setFromObject(objet);
  const taille = boite.getSize(new Vector3());
  const centre = boite.getCenter(new Vector3());
  objet.position.sub(centre);
  const echelle0 = (hauteurVue * CADRE) / Math.max(taille.x, taille.y, taille.z);
  const grain = new Group();
  grain.add(objet);
  scene.add(grain);

  // La matière : la texture brune ne garde que son relief (clair, sombre), la teinte vient de la cuisson.
  const teinte = { value: new Color() };
  const relief = { value: 1 };
  const moyenne = { value: 0.1 };
  const rugueux = { value: 0.9 };
  objet.traverse((m) => {
    if (!m.isMesh) return;
    const mat = m.material;
    if (mat.map?.image) moyenne.value = luminanceMoyenne(mat.map.image);
    mat.metalness = 0;
    mat.color.set(0xffffff);
    mat.onBeforeCompile = (programme) => {
      Object.assign(programme.uniforms, { uTeinte: teinte, uRelief: relief, uMoyenne: moyenne, uRugueux: rugueux });
      programme.fragmentShader = programme.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uTeinte;\nuniform float uRelief;\nuniform float uMoyenne;\nuniform float uRugueux;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          float clarte = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) / uMoyenne;
          clarte = mix(1.0, clamp(clarte, 0.0, 1.9), uRelief);
          diffuseColor.rgb = uTeinte * clarte;`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor = clamp(uRugueux + (roughnessFactor - 0.5) * 0.18, 0.05, 1.0);`,
        );
    };
    mat.needsUpdate = true;
  });

  /* ---------- Les poses ---------- */

  const q = (x, y, z) => new Quaternion().setFromEuler(new Euler(x, y, z, 'ZYX'));
  const faceCamera = q(Math.PI / 2, 0, 0); // le sillon (vers le haut dans le fichier) tourné vers nous
  const poseNom = q(0, 0, -0.26).multiply(faceCamera); // à la place du « o », un peu penché
  const qTour = new Quaternion();
  const qPose = new Quaternion();
  const qVu = new Quaternion();
  const axeY = new Vector3(0, 1, 0);
  const axeZ = new Vector3(0, 0, 1);
  const inclinaison = q(0.98, 0, -0.2);

  /* ---------- L'état ---------- */

  let base = 512; // côté de la toile, en pixels CSS
  let cuit = 0; // cuisson affichée dans la scène de la courbe (suit cuisson.t avec un peu de retard)
  let arrivee = calme.matches || window.scrollY > 40 ? 1 : 0; // 0 → 1 : le grain du héros cuit à l'arrivée
  let saut = 0; // petit sursaut au premier crac
  let vSaut = 0;
  let px = 0;
  let py = 0;
  let viseX = 0;
  let viseY = 0;
  let avant = performance.now();
  let tourne = 0;
  let signature = '';

  function mesurer() {
    const cotes = Object.values(ancres).map((el) => Math.max(el.offsetWidth, el.offsetHeight));
    base = Math.round(borne(Math.max(...cotes) * 1.25, 220, 760));
    rendu.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    rendu.setSize(base, base, false);
    toile.style.width = toile.style.height = `${base}px`;
    signature = '';
  }
  mesurer();
  let attente = 0;
  window.addEventListener('resize', () => {
    clearTimeout(attente);
    attente = setTimeout(mesurer, 120);
  });

  if (window.matchMedia('(hover: hover)').matches) {
    window.addEventListener(
      'pointermove',
      (e) => {
        viseX = (e.clientX / window.innerWidth) * 2 - 1;
        viseY = (e.clientY / window.innerHeight) * 2 - 1;
      },
      { passive: true },
    );
  }

  /** Centre et côté d'une ancre, dans le repère de la page. */
  function place(el, facteur) {
    const r = el.getBoundingClientRect();
    return { x: r.left + window.scrollX + r.width / 2, y: r.top + window.scrollY + r.height / 2, cote: Math.max(r.width, r.height) * facteur };
  }

  function image(maintenant) {
    requestAnimationFrame(image);
    const dt = Math.min(0.05, (maintenant - avant) / 1000);
    avant = maintenant;
    if (document.hidden) return;

    const sy = window.scrollY;
    const vh = window.innerHeight;
    const nom = place(ancres.heros, 1 / CADRE);
    const scn = place(ancres.courbe, 1.3);
    const pied = place(ancres.pied, 1 / CADRE);

    // Le vol du héros vers la courbe, mené par le défilement.
    const depart = vh * 0.06;
    const fin = Math.max(depart + 240, scn.y - vh * 0.56);
    const vol = lisse(borne((sy - depart) / (fin - depart)));
    const milieu = sy + vh / 2;
    const auPied = Math.abs(pied.y - milieu) < Math.abs(scn.y - milieu);

    let x;
    let y;
    let cote;
    if (auPied) ({ x, y, cote } = pied);
    else {
      x = melange(nom.x, scn.x, vol);
      y = melange(nom.y, scn.y, vol);
      cote = melange(nom.cote, scn.cote, vol);
    }

    // Hors de l'écran : on ne dessine rien.
    const haut = y - cote / 2 - sy;
    if (haut > vh || haut + cote < 0) return;

    // La cuisson montrée.
    const amorti = calme.matches ? 1 : 1 - Math.exp(-dt * 12);
    const precedent = cuit;
    cuit += (cuisson.t - cuit) * amorti;
    if (!calme.matches && precedent < 510 && cuit >= 510) vSaut = 2.6; // premier crac
    vSaut += (-190 * saut - 13 * vSaut) * dt;
    saut += vSaut * dt;
    if (arrivee < 1) arrivee = Math.min(1, arrivee + dt / 2.9);
    const doux = arrivee < 0.5 ? 2 * arrivee * arrivee : 1 - Math.pow(-2 * arrivee + 2, 2) / 2;
    const cuitNom = DUREE * doux;
    const t = auPied ? 0 : melange(cuitNom, cuit, vol);

    const [r, v, b] = couleur(t);
    teinte.value.setRGB(r / 255, v / 255, b / 255, SRGBColorSpace);
    rugueux.value = rugosite(t);
    relief.value = melange(0.5, 1, borne(t / 600));

    // La pose : à plat dans le nom, de trois quarts et qui tourne avec la cuisson dans la scène.
    if (!calme.matches) tourne += dt * 0.16;
    px += (viseX - px) * (1 - Math.exp(-dt * 4));
    py += (viseY - py) * (1 - Math.exp(-dt * 4));
    qTour.setFromAxisAngle(axeY, tourne + (cuit / DUREE) * Math.PI * 3);
    qPose.copy(inclinaison).multiply(qTour);
    qVu.setFromAxisAngle(axeZ, (1 - doux) * -Math.PI * 2).multiply(poseNom);
    if (auPied) grain.quaternion.copy(poseNom);
    else grain.quaternion.copy(qVu).slerp(qPose, vol);
    if (!calme.matches) {
      qTour.setFromEuler(new Euler(py * 0.16, px * 0.22, 0));
      grain.quaternion.premultiply(qTour);
    }
    const entree = auPied ? 1 : melange(0.72 + 0.28 * Math.min(1, arrivee * 3), 1, vol);
    grain.scale.setScalar(echelle0 * gonflement(t) * (1 + saut * 0.5) * entree);

    // La toile suit son ancre : une simple transformation, sans toucher à la mise en page.
    const s = cote / base;
    const sig = `${(x - cote / 2).toFixed(1)},${(y - cote / 2).toFixed(1)},${s.toFixed(4)}`;
    if (sig !== signature) {
      signature = sig;
      toile.style.transform = `translate(${(x - cote / 2).toFixed(1)}px, ${(y - cote / 2).toFixed(1)}px) scale(${s.toFixed(4)})`;
    }
    rendu.render(scene, camera);
  }
  requestAnimationFrame(image);

  // Première image prête avant d'annoncer le grain à la page.
  await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
}
