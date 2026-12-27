// Les deux objets en 3D (la miche du héros, le croissant) : chargé après le premier affichage, par import() dynamique.
import { Box3, DirectionalLight, Group, NeutralToneMapping, PerspectiveCamera, PMREMGenerator, Scene, Sphere, Vector3, WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const chargeur = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const CHAMP = 24; // degrés : une focale longue, l'objet se déforme peu

/**
 * Pose un objet dans sa boîte (`.objet`, qui contient une image fixe et une toile).
 * - url : le fichier .glb ; cadrage : la part de la toile qu'occupe l'objet (0 à 1) ;
 * - plongee : l'angle de la caméra au-dessus de l'horizon (radians) ; depart : l'angle de l'objet à l'arrivée ;
 * - tour : la vitesse de rotation au repos (radians par seconde) ; suit : de combien il suit la souris ;
 * - reduit : MediaQueryList « animations réduites » ; fige : vrai pour une image immobile (captures).
 */
export async function vitrine(boite, { url, cadrage = 0.8, plongee = 0.3, depart = 0, bascule = 0, tour = 0.22, suit = 0.4, reduit, fige = false }) {
  const toile = boite.querySelector('canvas');
  const rendu = new WebGLRenderer({ canvas: toile, alpha: true, antialias: true, powerPreference: 'low-power' });
  rendu.setClearColor(0x000000, 0);
  rendu.toneMapping = NeutralToneMapping;
  rendu.toneMappingExposure = 1.08;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(rendu);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.82;
  pmrem.dispose();

  // La lumière de côté, chaude (la fenêtre du fournil), et un reflet froid en face (l'eau du canal).
  const fenetre = new DirectionalLight(0xfff0dc, 2.6);
  fenetre.position.set(-3.2, 3.4, 2.6);
  const canal = new DirectionalLight(0xa9c4dc, 0.7);
  canal.position.set(3.5, 0.6, -1.5);
  scene.add(fenetre, canal);

  const gltf = await chargeur.loadAsync(url);
  const objet = gltf.scene;
  // On mesure l'objet (il arrive à une échelle quelconque), on le centre et on le ramène à un rayon de 1.
  const boiteEnglobante = new Box3().setFromObject(objet);
  const sphere = boiteEnglobante.getBoundingSphere(new Sphere());
  const centre = boiteEnglobante.getCenter(new Vector3());
  objet.position.sub(centre);
  const mesure = new Group();
  mesure.scale.setScalar(1 / sphere.radius);
  mesure.add(objet);
  const tourne = new Group();
  tourne.add(mesure);
  const penche = new Group();
  penche.rotation.z = bascule;
  penche.add(tourne);
  scene.add(penche);

  const camera = new PerspectiveCamera(CHAMP, 1, 0.1, 100);
  const distance = 1 / (cadrage * Math.tan((CHAMP * Math.PI) / 360));
  camera.position.set(0, Math.sin(plongee) * distance, Math.cos(plongee) * distance);
  camera.lookAt(0, 0, 0);

  const tailler = () => {
    const largeur = boite.clientWidth;
    const hauteur = boite.clientHeight;
    if (!largeur || !hauteur) return;
    rendu.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    rendu.setSize(largeur, hauteur, false);
    camera.aspect = largeur / hauteur;
    camera.updateProjectionMatrix();
    aRendre = true;
  };

  // L'état du mouvement.
  let angle = depart;
  let vitesse = fige || reduit.matches ? 0 : tour;
  const visee = { x: 0, y: 0 }; // où regarde la souris, de -1 à 1
  const pose = { x: 0, y: 0 }; // ce que l'objet a déjà suivi
  let saisie = null;
  let visible = false;
  let boucle = 0;
  let avant = 0;
  let aRendre = true;

  const repos = () => (fige || reduit.matches ? 0 : tour);

  function image(instant) {
    boucle = 0;
    const dt = Math.min(0.05, (instant - avant) / 1000 || 0.016);
    avant = instant;
    if (!saisie) {
      // l'élan du geste retombe vers la vitesse de repos
      vitesse += (repos() - vitesse) * (1 - Math.exp(-dt * 2.2));
      angle += vitesse * dt;
    }
    const k = 1 - Math.exp(-dt * 5);
    pose.x += (visee.x - pose.x) * k;
    pose.y += (visee.y - pose.y) * k;
    const bouge = Math.abs(vitesse) > 0.002 || Math.abs(visee.x - pose.x) > 0.001 || Math.abs(visee.y - pose.y) > 0.001 || saisie;
    if (bouge || aRendre) {
      tourne.rotation.y = angle + pose.x * suit;
      penche.rotation.x = pose.y * suit * 0.45;
      rendu.render(scene, camera);
      aRendre = false;
    }
    if (visible && !document.hidden && (bouge || !fige)) boucle = requestAnimationFrame(image);
  }
  const relancer = () => {
    if (!boucle && visible && !document.hidden) {
      avant = performance.now();
      boucle = requestAnimationFrame(image);
    }
  };

  new ResizeObserver(() => {
    tailler();
    relancer();
  }).observe(boite);
  new IntersectionObserver(([entree]) => {
    visible = entree.isIntersecting;
    relancer();
  }).observe(boite);
  document.addEventListener('visibilitychange', relancer);
  reduit.addEventListener('change', relancer);

  if (!fige) {
    // La souris : l'objet se tourne un peu vers elle. Le doigt (et la souris enfoncée) : on le fait tourner.
    window.addEventListener(
      'pointermove',
      (evenement) => {
        if (evenement.pointerType !== 'mouse' || saisie || !visible) return;
        const cadre = boite.getBoundingClientRect();
        visee.x = Math.max(-1, Math.min(1, (evenement.clientX - (cadre.left + cadre.width / 2)) / (window.innerWidth / 2)));
        visee.y = Math.max(-1, Math.min(1, (evenement.clientY - (cadre.top + cadre.height / 2)) / (window.innerHeight / 2)));
        relancer();
      },
      { passive: true },
    );
    toile.addEventListener('pointerdown', (evenement) => {
      if (evenement.button > 0) return;
      saisie = { x: evenement.clientX, instant: performance.now() };
      toile.setPointerCapture(evenement.pointerId);
      boite.classList.add('objet--saisi');
      relancer();
    });
    toile.addEventListener('pointermove', (evenement) => {
      if (!saisie || !toile.hasPointerCapture(evenement.pointerId)) return;
      const instant = performance.now();
      const pas = ((evenement.clientX - saisie.x) / Math.max(120, boite.clientWidth)) * 3.4;
      angle += pas;
      vitesse = pas / Math.max(0.008, (instant - saisie.instant) / 1000);
      vitesse = Math.max(-9, Math.min(9, vitesse));
      saisie = { x: evenement.clientX, instant };
    });
    const lacher = (evenement) => {
      if (!saisie) return;
      if (performance.now() - saisie.instant > 120) vitesse = repos();
      if (reduit.matches) vitesse = 0;
      saisie = null;
      boite.classList.remove('objet--saisi');
      if (toile.hasPointerCapture(evenement.pointerId)) toile.releasePointerCapture(evenement.pointerId);
    };
    toile.addEventListener('pointerup', lacher);
    toile.addEventListener('pointercancel', lacher);
  }

  tailler();
  tourne.rotation.y = angle;
  rendu.render(scene, camera);
  boite.classList.add('objet--pret');
  relancer();
}
