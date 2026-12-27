// La margherita qu'on fait tourner (three.js, chargé après le premier affichage).
// Vue de trois quarts ; on l'attrape (souris, doigt), elle garde son élan ; au clavier, les flèches.
// Sans geste, elle tourne très lentement. Le repère qui passe devant s'allume (surPassage).
import { ACESFilmicToneMapping, Box3, DirectionalLight, Group, PerspectiveCamera, PMREMGenerator, Raycaster, Scene, Vector3, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const OBJET = '/demos/forno-nero/modeles/pizza.glb';
const TOUR = Math.PI * 2;
const HAUTEUR = (44 * Math.PI) / 180; // la caméra regarde la pizza de trois quarts, 44° au-dessus de la table
const CHAMP = 26;
const LENTEUR = TOUR / 80; // sans geste : un tour en 80 secondes
const borne = (x, a, b) => Math.min(b, Math.max(a, x));

export async function monter({ hote, reperes, surPassage, surChoix, reduit }) {
  const toile = document.createElement('canvas');
  toile.className = 'pizza__toile';
  toile.setAttribute('aria-hidden', 'true');
  const rendu = new WebGLRenderer({ canvas: toile, antialias: true, alpha: true }); // lève une erreur sans WebGL
  rendu.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  rendu.toneMapping = ACESFilmicToneMapping;

  const monde = new Scene();
  const pmrem = new PMREMGenerator(rendu);
  monde.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  monde.environmentIntensity = 0.82;
  pmrem.dispose();
  // la lumière vient du feu : une clé claire devant, et la flamme, basse, derrière
  const cle = new DirectionalLight(0xfff0dc, 1.5);
  cle.position.set(-2.4, 4, 2.6);
  const feu = new DirectionalLight(0xff7426, 2.6);
  feu.position.set(1.6, 1.3, -3.4);
  monde.add(cle, feu);

  const { scene: objet } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(OBJET);
  objet.updateMatrixWorld(true);
  const boite = new Box3().setFromObject(objet);
  const centre = boite.getCenter(new Vector3());
  const taille = boite.getSize(new Vector3());
  const rayon = Math.max(taille.x, taille.z) / 2;

  // chaque repère : son point sur la surface (un rayon tombe du ciel), et son angle autour du centre
  const rayons = new Raycaster();
  const points = reperes.map(({ x, z }, i) => {
    rayons.set(new Vector3(x, boite.max.y + 1, z), new Vector3(0, -1, 0));
    const touche = rayons.intersectObject(objet, true)[0];
    const lieu = new Vector3(x, touche ? touche.point.y + 0.012 : boite.max.y, z).sub(centre);
    const el = document.createElement('span');
    el.className = 'pizza__point';
    el.dataset.i = String(i);
    hote.append(el);
    return { lieu, angle: Math.atan2(lieu.z, lieu.x), el };
  });
  // un repère est « devant » quand la pizza a tourné de son angle moins un quart de tour
  const face = (i) => points[i].angle - Math.PI / 2;

  objet.position.sub(centre);
  const plateau = new Group(); // tourne sur lui-même
  const bascule = new Group(); // penche un peu quand on le lance
  plateau.add(objet);
  bascule.add(plateau);
  monde.add(bascule);

  const camera = new PerspectiveCamera(CHAMP, 1, 0.1, 50);
  let largeur = 0, hauteur = 0, sale = true;
  const cadrer = () => {
    largeur = hote.clientWidth;
    hauteur = hote.clientHeight;
    if (!largeur || !hauteur) return;
    rendu.setSize(largeur, hauteur, false);
    camera.aspect = largeur / hauteur;
    const demi = (CHAMP * Math.PI) / 360;
    const demiLarge = Math.atan(Math.tan(demi) * camera.aspect);
    // assez loin pour que la pizza tienne en largeur (le bord de devant, plus près, paraît plus grand) et en hauteur
    const recul = Math.max((rayon * 1.13) / Math.tan(demiLarge), ((rayon * Math.sin(HAUTEUR) + taille.y * 0.6) * 1.1) / Math.tan(demi));
    camera.position.set(0, Math.sin(HAUTEUR) * recul, Math.cos(HAUTEUR) * recul);
    camera.lookAt(0, -0.05, 0);
    camera.updateProjectionMatrix();
    sale = true;
  };

  // ---- le mouvement
  let phi = face(0); // l'angle de la pizza : le premier repère devant
  let elan = 0; // radians par seconde
  let cible = null; // l'angle où l'on va quand un repère est demandé
  let glisse = false;
  let penche = 0;
  let grossit = 1;
  let dernierGeste = -1e9;
  let devant = 0;
  let visible = false;
  let arrivee = false;
  let avant = 0;
  let demande = 0;
  const projete = new Vector3();

  const image = (t) => {
    demande = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(0.05, (t - avant) / 1000 || 0.016);
    avant = t;
    const phiAvant = phi;
    if (glisse) {
      // phi suit le doigt (voir « pointermove »)
    } else if (cible !== null) {
      // un ressort sans rebond jusqu'au repère demandé
      const raideur = 34;
      elan += (-raideur * (phi - cible) - 2 * Math.sqrt(raideur) * elan) * dt;
      phi += elan * dt;
      if (Math.abs(phi - cible) < 0.003 && Math.abs(elan) < 0.02) {
        phi = cible;
        cible = null;
        elan = 0;
        dernierGeste = t + 1800; // on laisse lire avant de repartir
      }
    } else {
      const fond = !reduit && t - dernierGeste > 2600 ? LENTEUR : 0;
      elan += (fond - elan) * (1 - Math.exp(-dt * 2.3));
      if (Math.abs(elan) < 1e-4) elan = 0;
      phi += elan * dt;
    }
    penche += ((glisse ? borne(-elan * 0.028, -0.085, 0.085) : 0) - penche) * (1 - Math.exp(-dt * 7));
    grossit += ((glisse ? 1.035 : 1) - grossit) * (1 - Math.exp(-dt * 10));
    const bouge = phi !== phiAvant || Math.abs(penche) > 1e-4 || Math.abs(grossit - (glisse ? 1.035 : 1)) > 1e-4;

    if (bouge || sale) {
      sale = false;
      plateau.rotation.y = phi;
      bascule.rotation.z = penche;
      bascule.scale.setScalar(grossit);
      rendu.render(monde, camera);
      let meilleur = 0, score = -2;
      points.forEach((p, i) => {
        projete.copy(p.lieu);
        plateau.localToWorld(projete).project(camera);
        const pres = Math.cos(p.angle - phi - Math.PI / 2); // 1 devant, -1 derrière
        const x = (projete.x * 0.5 + 0.5) * largeur;
        const y = (-projete.y * 0.5 + 0.5) * hauteur;
        p.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${(0.82 + 0.18 * (pres * 0.5 + 0.5)).toFixed(3)})`;
        if (pres > score) (score = pres), (meilleur = i);
      });
      if (cible === null && meilleur !== devant) {
        devant = meilleur;
        surPassage(devant);
      }
    }
    // avec « animations réduites », la boucle s'arrête dès que plus rien ne bouge
    if (!reduit || bouge || glisse || cible !== null || elan !== 0) demander();
  };
  const demander = () => (demande ||= requestAnimationFrame(image));

  // ---- les gestes
  let doigt = null, xAvant = 0, tAvant = 0, parcouru = 0, pointVise = null;
  hote.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    doigt = e.pointerId;
    glisse = true;
    cible = null;
    elan = 0;
    parcouru = 0;
    xAvant = e.clientX;
    tAvant = e.timeStamp;
    pointVise = e.target.closest?.('.pizza__point') ?? null;
    hote.setPointerCapture?.(doigt);
    hote.classList.add('glisse');
    demander();
  });
  hote.addEventListener('pointermove', (e) => {
    if (!glisse || e.pointerId !== doigt) return;
    const dx = e.clientX - xAvant;
    const dt = Math.max(1, e.timeStamp - tAvant) / 1000;
    // le bord de devant suit le doigt : un écran de large fait à peu près un demi-tour
    const tourne = (dx * 2.3) / Math.max(1, largeur);
    phi += tourne;
    elan += (borne(tourne / dt, -9, 9) - elan) * 0.5;
    parcouru += Math.abs(dx);
    xAvant = e.clientX;
    tAvant = e.timeStamp;
    sale = true;
    demander();
  });
  const lacher = (e) => {
    if (!glisse || e.pointerId !== doigt) return;
    glisse = false;
    hote.classList.remove('glisse');
    dernierGeste = performance.now();
    if (e.type === 'pointerup' && parcouru < 6 && pointVise) surChoix(Number(pointVise.dataset.i));
    if (e.timeStamp - tAvant > 90) elan = 0; // le doigt s'était arrêté avant de lâcher
    demander();
  };
  hote.addEventListener('pointerup', lacher);
  hote.addEventListener('pointercancel', lacher);
  hote.addEventListener('dragstart', (e) => e.preventDefault());

  hote.tabIndex = 0;
  hote.setAttribute('role', 'group');
  hote.setAttribute('aria-label', 'Margherita en trois dimensions. Flèches gauche et droite pour la faire tourner.');
  hote.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    cible = null;
    elan = borne(elan + (e.key === 'ArrowRight' ? 1.5 : -1.5), -4.5, 4.5);
    dernierGeste = performance.now();
    demander();
  });

  // ---- en pause hors de l'écran et quand l'onglet est caché
  new ResizeObserver(() => (cadrer(), demander())).observe(hote);
  new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      if (visible && !arrivee && e.intersectionRatio >= 0.3) {
        // la première fois : elle arrive en tournant et se pose sur le premier repère
        arrivee = true;
        if (!reduit && hote.dataset.vue !== 'oui') {
          phi = face(0) - 1.5;
          cible = face(0);
        }
      }
      if (visible) (avant = performance.now()), demander();
    },
    { threshold: [0, 0.3] },
  ).observe(hote);
  document.addEventListener('visibilitychange', () => !document.hidden && ((avant = performance.now()), demander()));

  cadrer();
  hote.append(toile);
  rendu.render(monde, camera);
  // si la pizza est déjà sous les yeux quand elle arrive, pas d'entrée en tournant : l'image fixe laisse place sur place
  const r = hote.getBoundingClientRect();
  if (r.top < innerHeight * 0.7 && r.bottom > innerHeight * 0.3) hote.dataset.vue = 'oui';
  hote.closest('.pizza').classList.add('pizza--vivante');
  sale = true;

  return {
    /** Tourne jusqu'à mettre le repère i devant, par le plus court chemin. */
    viser(i) {
      const but = face(i);
      cible = but + TOUR * Math.round((phi - but) / TOUR);
      devant = i;
      if (reduit) (phi = cible), (cible = null), (sale = true);
      demander();
    },
    /** Allume le point du repère i. */
    marquer(i) {
      points.forEach((p, k) => p.el.classList.toggle('est-actif', k === i));
    },
  };
}
