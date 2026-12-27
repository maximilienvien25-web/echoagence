// La rangée de cartes en lévitation (three.js), sur le deuxième écran de la page.
//
// La toile reste fixe et plein écran : c'est le défilement de la page (0 en haut, 1 en bas) qui fait monter
// l'image. Le premier écran est la section d'accueil de la page (le film et le mot « echo », hors de la toile) ;
// les cartes sont un écran plus bas.
//
// Les cartes sont de vrais volumes (deux faces, une tranche biseautée), toutes tournées du même angle : vues en
// perspective, celles de gauche montrent leur face, celles de droite passent sur la tranche puis montrent leur dos.
//
// Elles glissent vers la droite sur un rail : un seul tracé, fixe dans l'espace, qui dessine une vague (voir RAIL).
// La hauteur, la profondeur et l'inclinaison d'une carte ne dépendent que de l'endroit du rail où elle se trouve :
// elle monte, descend et se penche comme un wagon suit sa voie, à écart et à vitesse réguliers. La carte qui sort à
// droite rentre à gauche, hors champ. Une tige sombre matérialise le rail sous les cartes ; un sol poli, dessous,
// renvoie leur reflet.
//
// Tout le reste passe par des ressorts amortis (ressort.js), sauf le défilement, que l'image suit sans retard :
// une carte a de l'élan quand on lance la rangée à la main, se tourne vers le visiteur au survol en écartant ses
// voisines, et quitte le rail pour venir se placer en grand quand on l'ouvre.
import {
  CanvasTexture,
  Color,
  DirectionalLight,
  Curve,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NoToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TextureLoader,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Ressort } from './ressort.js';

const DEG = Math.PI / 180;
const borner = (v, a, b) => Math.min(b, Math.max(a, v));

// Carte : format d'un site (16:10), hauteur 1
const LARGEUR = 1.6;
const HAUTEUR = 1;
const RAYON = 0.075;
const EPAISSEUR = 0.034; // tranche comprise
const BISEAU = 0.005; // arête adoucie : c'est elle qui accroche la lumière

const ANGLE = 72 * DEG; // lacet des cartes dans la rangée
const PAS = 0.44; // écart entre deux cartes
// Glissement de la rangée, unités par seconde. Positif : vers la droite, face en avant ; une allure calme et régulière.
const VITESSE = 0.095;
// Le rail : une vague fixe dans l'espace, que les cartes suivent. Hauteur y = HAUT · sin(2π x / ONDE + PHASE) ;
// la crête vient un peu vers le visiteur (z = AVANCE · sin, même phase). L'onde est donnée en part de la largeur
// visible, pour qu'on voie toujours un peu plus d'une vague à l'écran.
const RAIL = { haut: 0.19, avance: 0.3, onde: 0.86, phase: 0.55 };
const TIGE = 0.011; // rayon de la tige du rail
const SOUS = 0.06; // jour entre le bas des cartes et la tige
// Carte survolée : la rangée s'arrête, la carte vient au centre et se tourne face à la caméra
const SURVOL_DELAI = 0.22; // la souris doit rester ainsi sur la carte, pour qu'un simple passage ne déclenche rien (s)
const SURVOL_TOLERANCE = 70; // la carte s'écarte de la souris en venant au centre : elle reste choisie tant que la souris bouge moins que ça (px)
const REPRISE_DELAI = 0.4; // la souris est partie : la rangée attend avant de repartir (s)
const CENTRAGE = 1.6; // vivacité avec laquelle la carte survolée rejoint le centre (1/s)
const SURVOL_ECHELLE = 1.12; // taille de la carte survolée
const SURVOL_AVANCE = 0.7; // elle avance vers la caméra
const SURVOL_MARGE = 0.14; // jour minimal entre deux cartes voisines (les voisines s'écartent juste ce qu'il faut)
const SURVOL_ATTENUEE = 0.68; // éclat des autres cartes pendant ce temps : assombries, et non transparentes (sinon on voit à travers)
const SOL = -0.8; // hauteur du sol poli (le reflet des cartes s'y renverse) : juste sous le creux du rail
const REFLET = 0.2; // force du reflet au ras du sol ; il s'éteint en descendant
const FOV = 30;
const ECRANS = 4; // hauteur de <main>, en écrans (style.css) : le film, les cartes, le restaurant, l'expérience
const SEUIL_ARRIVEE = 0.3; // part du défilement à partir de laquelle les cartes font leur entrée

const DOUX = 26; // raideur des ressorts pendant le survol (plus bas : plus lent) ; sans rebond
const MOUVEMENTS = ['x', 'y', 'z', 'lacet', 'tangage', 'echelle', 'rail'];

/** Ressorts d'une carte : souples et sans dépassement pendant un survol, leur vivacité d'origine le reste du temps. */
function adoucir(carte, doux) {
  if (carte.doux === doux) return;
  carte.doux = doux;
  for (const nom of MOUVEMENTS) {
    const ressort = carte[nom];
    ressort.vif ??= { k: ressort.k, c: ressort.c };
    ressort.k = doux ? DOUX : ressort.vif.k;
    ressort.c = doux ? 2 * Math.sqrt(DOUX) : ressort.vif.c;
  }
}

/**
 * De combien il faut écarter deux cartes voisines pour qu'elles ne se croisent pas. Vue de dessus, une carte est un
 * segment : centre (x, z), lacet a, demi-largeur w. 0 si elles ont déjà la place.
 */
function manque(gauche, droite) {
  // Les deux bouts de la carte la plus de face doivent rester du bon côté du plan de l'autre. Le plan est prolongé
  // sans limite : le résultat varie ainsi sans à-coup pendant qu'une carte pivote.
  const plate = Math.abs(Math.sin(gauche.a)) < Math.abs(Math.sin(droite.a)) ? gauche : droite;
  const autre = plate === gauche ? droite : gauche;
  const sinus = Math.sin(autre.a);
  const pente = Math.cos(autre.a) / (Math.sign(sinus || 1) * Math.max(0.35, Math.abs(sinus)));
  const sens = plate === gauche ? 1 : -1;
  return Math.max(
    0,
    ...[-1, 1].map((bout) => {
      const x = plate.x + bout * plate.w * Math.cos(plate.a);
      const z = plate.z - bout * plate.w * Math.sin(plate.a);
      return sens * (x - (autre.x - (z - autre.z) * pente)) + SURVOL_MARGE;
    }),
  );
}

/** Écarte les cartes (dans l'ordre de la rangée) selon leur forme du moment : aucune n'en traverse une autre. */
function ecarter(rangee) {
  const poses = rangee.map((c) => ({ x: c.x.x, z: c.z.x, a: c.lacet.x, w: (LARGEUR / 2) * c.echelle.x }));
  const manques = poses.slice(1).map((v, i) => manque(poses[i], v));
  let cumul = -manques.reduce((a, b) => a + b, 0) / 2;
  rangee.forEach((c, i) => {
    cumul += manques[i - 1] ?? 0;
    c.ecart = cumul;
  });
  // la carte sortie de la rangée ne bouge pas : ce sont les autres qui lui font place
  let poids = 0;
  let somme = 0;
  for (const c of rangee) {
    const sortie = borner(1 - c.lacet.x / ANGLE, 0, 1);
    poids += sortie;
    somme += sortie * c.ecart;
  }
  if (poids > 0) for (const c of rangee) c.ecart -= (somme / poids) * Math.min(1, poids);
}

function formeCarte() {
  const w = LARGEUR / 2;
  const h = HAUTEUR / 2;
  const r = RAYON;
  const s = new Shape();
  s.moveTo(-w + r, -h);
  s.lineTo(w - r, -h);
  s.quadraticCurveTo(w, -h, w, -h + r);
  s.lineTo(w, h - r);
  s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + r, h);
  s.quadraticCurveTo(-w, h, -w, h - r);
  s.lineTo(-w, -h + r);
  s.quadraticCurveTo(-w, -h, -w + r, -h);
  return s;
}

function toile(l, h) {
  const c = document.createElement('canvas');
  c.width = l;
  c.height = h;
  return [c, c.getContext('2d')];
}

/** Face d'une carte d'exemple : un aplat de sa couleur, avec un dégradé, un reflet doux et un grain léger. */
function textureCouleur(hex) {
  const [c, x] = toile(640, 400);
  const base = new Color(hex);
  const clair = base.clone().offsetHSL(0.015, 0, 0.1).getStyle();
  const sombre = base.clone().offsetHSL(-0.02, 0.02, -0.16).getStyle();
  const g = x.createLinearGradient(0, 0, 640, 400);
  g.addColorStop(0, clair);
  g.addColorStop(0.55, base.getStyle());
  g.addColorStop(1, sombre);
  x.fillStyle = g;
  x.fillRect(0, 0, 640, 400);
  const r = x.createRadialGradient(150, 60, 0, 150, 60, 420);
  r.addColorStop(0, 'rgba(255,255,255,0.16)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = r;
  x.fillRect(0, 0, 640, 400);
  for (let i = 0; i < 5000; i++) {
    x.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
    x.fillRect(Math.random() * 640, Math.random() * 400, 1.5, 1.5);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Dos des cartes : sombre, avec le mot « echo ». */
function textureDos() {
  const [c, x] = toile(640, 400);
  const dessiner = () => {
    const g = x.createLinearGradient(0, 0, 640, 400);
    g.addColorStop(0, '#17171b');
    g.addColorStop(1, '#08080a');
    x.fillStyle = g;
    x.fillRect(0, 0, 640, 400);
    x.fillStyle = 'rgba(245,245,247,0.92)';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = "800 118px 'Mona Sans', system-ui, sans-serif";
    if ('letterSpacing' in x) x.letterSpacing = '-5px';
    x.fillText('echo', 320, 196);
  };
  dessiner();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  document.fonts?.ready.then(() => {
    dessiner();
    t.needsUpdate = true;
  });
  return t;
}

/** Le tracé du rail, pour en tirer la tige (TubeGeometry). */
class CourbeRail extends Curve {
  constructor(de, a, point) {
    super();
    Object.assign(this, { de, a, point });
  }
  getPoint(t, cible = new Vector3()) {
    return this.point(this.de + (this.a - this.de) * t, cible);
  }
}

// Le reflet : l'image des cartes renversées, posée plein écran, qui s'éteint en s'éloignant de la ligne du sol.
const REFLET_SOMMETS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const REFLET_FRAGMENTS = `
  uniform sampler2D uImage;
  uniform float uSol;    // ligne du sol à l'écran (0 en bas, 1 en haut)
  uniform float uPortee; // hauteur d'écran sur laquelle le reflet s'éteint
  uniform float uForce;
  varying vec2 vUv;
  void main() {
    float fond = clamp((uSol - vUv.y) / uPortee, 0.0, 1.0);
    float f = uForce * (1.0 - fond) * (1.0 - fond);
    gl_FragColor = texture2D(uImage, vUv); // couleurs déjà multipliées par l'opacité
    #include <colorspace_fragment>
    gl_FragColor *= f;
  }
`;

export function creerScene({ canvas, projets, reduit = false, surOuverture = () => {}, surFermeture = () => {} }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = NoToneMapping;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.autoClear = false; // l'image se dessine en plusieurs plans (voir la fin de avancer)

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  // Le décor qui se reflète : en plein sur le métal des tranches et du rail, à peine sur les faces (voir matFace)
  const reflets = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = reflets;
  scene.environmentIntensity = 0.9;
  // Lumière d'en haut et de l'arrière : elle accroche les tranches et le haut des cartes, sans jeter de reflet
  // gris sur une face tournée vers le visiteur (un site sombre doit rester sombre).
  const contre = new DirectionalLight(0xffffff, 2.4);
  contre.position.set(-1.5, 4, -3);
  contre.layers.enableAll();
  scene.add(contre);
  // Lumière principale, de la droite et d'un peu haut : elle éclaire les faces, qui regardent vers la droite. Quand
  // une carte se penche sur le rail, son éclairage change un peu : c'est ce qui lui donne du poids.
  const principale = new DirectionalLight(0xfff6ea, 3);
  principale.position.set(4.5, 2.6, 3.2);
  principale.layers.enableAll();
  scene.add(principale);

  const camera = new PerspectiveCamera(FOV, 1, 0.1, 60);
  const raycaster = new Raycaster();
  raycaster.layers.enableAll();
  const chargeur = new TextureLoader();
  const anisotropie = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  // --- Géométries partagées -----------------------------------------------------------------------------
  const forme = formeCarte();
  const geoFace = new ShapeGeometry(forme, 10);
  {
    const p = geoFace.attributes.position;
    const uv = geoFace.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / LARGEUR + 0.5, p.getY(i) / HAUTEUR + 0.5);
  }
  // la tranche : biseautée vers l'intérieur, pour que le contour reste celui de la carte
  const geoCorps = new ExtrudeGeometry(forme, {
    depth: EPAISSEUR - 2 * BISEAU,
    bevelEnabled: true,
    bevelThickness: BISEAU,
    bevelSize: BISEAU,
    bevelOffset: -BISEAU,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geoCorps.translate(0, 0, -(EPAISSEUR - 2 * BISEAU) / 2);
  const dos = textureDos();
  dos.anisotropy = anisotropie;
  // tout ce qui se reflète dans le sol : les cartes et la tige du rail
  const rangee = new Group();
  scene.add(rangee);

  // --- Les cartes -------------------------------------------------------------------------------------------
  const N = projets.length;
  const cibles = []; // maillages visés par le pointeur
  const cartes = projets.map((p, i) => {
    const couleur = new Color(p.couleur);
    const face = textureCouleur(p.couleur);
    face.anisotropy = anisotropie;
    const matFace = new MeshPhysicalMaterial({
      map: face,
      color: 0x9a9a9a,
      emissive: 0xffffff,
      emissiveMap: face,
      emissiveIntensity: 0.62, // un écran : il garde sa couleur dans le noir, le reste vient de la lumière
      roughness: 0.5,
      specularIntensity: 0.3,
      clearcoat: 0.7, // un verre fin sur l'écran
      clearcoatRoughness: 0.3,
      // son propre réglage du décor reflété (celui de la scène voilerait de gris un site sombre vu de face)
      envMap: reflets,
      envMapIntensity: 0.2,
    });
    const matDos = new MeshPhysicalMaterial({
      map: dos,
      emissive: 0xffffff,
      emissiveMap: dos,
      emissiveIntensity: 0.3,
      roughness: 0.5,
      clearcoat: 0.7,
      clearcoatRoughness: 0.25,
    });
    // la tranche : un métal sombre qui garde un peu de la couleur du site
    const matCorps = new MeshStandardMaterial({ color: couleur.clone().multiplyScalar(0.34).addScalar(0.1), metalness: 0.9, roughness: 0.3 });

    // Vraie réalisation : le haut de la capture pleine page (format 16:10) sur la face
    if (p.capture) {
      chargeur.load(p.capture, (t) => {
        t.colorSpace = SRGBColorSpace;
        t.anisotropy = anisotropie;
        const part = Math.min(1, t.image.width / LARGEUR / t.image.height);
        t.repeat.set(1, part);
        t.offset.set(0, 1 - part);
        matFace.map = matFace.emissiveMap = t;
        matFace.emissiveIntensity = matFace.userData.eclat = 0.7;
        matFace.needsUpdate = true;
        face.dispose();
      });
    }

    const g = new Group();
    // lacet, puis tangage, et en dernier l'inclinaison autour de l'axe qui vient vers le visiteur : la pente du rail
    g.rotation.order = 'ZYX';
    const corps = new Mesh(geoCorps, matCorps);
    // les faces tiennent dans le plat laissé par le biseau
    const avant = new Mesh(geoFace, matFace);
    avant.position.z = EPAISSEUR / 2 + 0.0006;
    avant.scale.set(1 - (2 * BISEAU) / LARGEUR, 1 - (2 * BISEAU) / HAUTEUR, 1);
    const arriere = new Mesh(geoFace, matDos);
    arriere.position.z = -(EPAISSEUR / 2 + 0.0006);
    arriere.rotation.y = Math.PI;
    arriere.scale.copy(avant.scale);
    g.add(corps, avant, arriere);
    rangee.add(g);

    // couleur et éclat d'origine, pour pouvoir assombrir la carte puis la rendre telle qu'elle était
    for (const m of [matFace, matDos, matCorps]) m.userData = { couleur: m.color.clone(), eclat: m.emissiveIntensity };

    const carte = {
      i,
      p,
      g,
      mats: [matFace, matDos, matCorps],
      volumes: [corps, avant, arriere],
      plan: 0, // 1 : ouverte (ou revenant de la fiche), dessinée par-dessus la rangée
      ecart: 0, // décalage en x qui l'empêche de traverser ses voisines
      clarte: new Ressort(1, 20, 9), // sans dépassement
      doux: false,
      fente: 0, // sa place dans la rangée (x), à cette image
      depart: 0,
      // x : sa place le long du rail. y et z : son écart au rail (0 : posée dessus), ou sa place dans l'espace
      // quand elle l'a quitté (rail : 1 sur le rail, 0 ouverte en grand).
      x: new Ressort(0, 70, 11.5),
      y: new Ressort(0, 60, 9.5),
      z: new Ressort(0, 70, 11),
      rail: new Ressort(1, 45, 13.5), // sans dépassement
      lacet: new Ressort(ANGLE, 55, 8.5),
      tangage: new Ressort(0, 60, 9),
      echelle: new Ressort(1, 120, 15),
      alpha: new Ressort(0, 45, 13.5), // sans dépassement
    };
    for (const m of [corps, avant, arriere]) {
      m.userData.carte = carte;
      cibles.push(m);
    }
    return carte;
  });

  // --- Cadrage -----------------------------------------------------------------------------------------------
  let W = 1;
  let Hh = 1;
  let aspect = 1;
  let demiL = 3; // demi-largeur visible au niveau des cartes
  let baisse = 1; // de combien l'image des cartes est descendue (part de la hauteur) : 1 en haut de page, 0 sur les cartes, −1 en bas
  let longueur = N * PAS; // longueur de la boucle
  let pas = PAS;

  // --- Le rail -------------------------------------------------------------------------------------------------
  // Une vague fixe dans l'espace. Tout part de x, la place le long du rail : la hauteur, l'avancée vers le
  // visiteur et la pente (l'angle dont une carte se penche pour rester d'aplomb sur sa voie).
  let onde = 4; // longueur d'onde (recalculée au cadrage)
  let creux = RAIL.haut; // hauteur de la vague
  const tour = (x) => (2 * Math.PI * x) / onde + RAIL.phase;
  const railY = (x) => creux * Math.sin(tour(x));
  const railZ = (x) => (RAIL.avance / RAIL.haut) * creux * Math.sin(tour(x));
  const railPente = (x) => Math.atan(((creux * 2 * Math.PI) / onde) * Math.cos(tour(x)));
  // La tige : elle passe sous le bas des cartes, à distance constante de leur centre (le long de leur aplomb)
  const matTige = new MeshStandardMaterial({ color: 0x8d8d92, metalness: 1, roughness: 0.32, transparent: true, opacity: 0 });
  const tige = new Mesh(undefined, matTige);
  tige.visible = false;
  rangee.add(tige);
  const tigeAlpha = new Ressort(0, 30, 11); // sans dépassement
  function tracerTige() {
    const bas = HAUTEUR / 2 + SOUS + TIGE;
    const courbe = new CourbeRail(-demiL - 1.2, demiL + 1.2, (x, v) => {
      const pente = railPente(x);
      return v.set(x + Math.sin(pente) * bas, railY(x) - Math.cos(pente) * bas, railZ(x));
    });
    tige.geometry?.dispose();
    tige.geometry = new TubeGeometry(courbe, 160, TIGE, 10, false);
  }

  // --- Le reflet dans le sol -------------------------------------------------------------------------------------
  // Les cartes sont dessinées une seconde fois, renversées sous le sol, dans une image à part ; cette image est
  // posée sur la toile avant les cartes, très atténuée, et s'éteint en s'éloignant du sol.
  const cibleReflet = new WebGLRenderTarget(2, 2, { samples: 4 });
  const matReflet = new ShaderMaterial({
    uniforms: { uImage: { value: cibleReflet.texture }, uSol: { value: 0 }, uPortee: { value: 0.2 }, uForce: { value: REFLET } },
    vertexShader: REFLET_SOMMETS,
    fragmentShader: REFLET_FRAGMENTS,
    transparent: true,
    premultipliedAlpha: true,
    depthTest: false,
    depthWrite: false,
  });
  const sceneReflet = new Scene();
  const plein = new Mesh(new PlaneGeometry(2, 2), matReflet);
  plein.frustumCulled = false;
  sceneReflet.add(plein);
  const auSol = new Vector3();
  const versAvant = new Vector3();
  const droite = new Vector3();
  const haut = new Vector3();

  function cadrer() {
    W = canvas.clientWidth || window.innerWidth;
    Hh = canvas.clientHeight || window.innerHeight;
    aspect = W / Hh;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, Hh, false);
    const tan = Math.tan((FOV * DEG) / 2);
    const dpr = renderer.getPixelRatio();
    cibleReflet.setSize(Math.max(2, Math.round(W * dpr * 0.75)), Math.max(2, Math.round(Hh * dpr * 0.75)));
    // Paysage : une carte fait ~36 % de la hauteur ; portrait : on recule pour garder plusieurs cartes à l'écran
    const hauteurVisible = Math.max(2.75, 2.3 / aspect);
    const d = hauteurVisible / (2 * tan);
    camera.aspect = aspect;
    camera.position.set(0, d * 0.07, d);
    camera.lookAt(0, -0.04, 0);
    camera.updateMatrixWorld();
    defiler(true);
    demiL = (hauteurVisible * aspect) / 2;
    // La boucle doit dépasser l'écran des deux côtés : le retour à gauche se fait hors champ
    pas = Math.max(PAS, (2 * demiL + 2.6) / N);
    longueur = N * pas;
    // le rail : un peu plus d'une vague dans la largeur ; sur un écran étroit la vague se tasse, sa pente reste la même
    onde = RAIL.onde * 2 * demiL;
    creux = Math.min(RAIL.haut, (RAIL.haut / 4.2) * onde);
    tracerTige();
    camera.getWorldDirection(versAvant);
    droite.crossVectors(versAvant, camera.up).normalize();
    haut.crossVectors(droite, versAvant).normalize();
  }

  /** Le défilement de la page fait glisser toute l'image, sans changer la perspective des cartes. */
  // 0 : haut de page (accueil), 1 : les cartes, 2 : l'écran suivant (les cartes sont sorties par le haut).
  // Suivi tel quel, sans ressort : le film et le bouton défilent avec la page, les cartes doivent bouger avec eux.
  let defile = 0;
  let pose0 = -1;
  const principal = document.querySelector('main');
  function lireDefilement() {
    // un écran = <main> divisé par son nombre d'écrans (la fenêtre, elle, change de hauteur sur téléphone quand la
    // barre du navigateur se replie). Au-delà du troisième écran les cartes sont sorties : on s'arrête à 2.
    const ecran = (principal?.offsetHeight ?? 0) / ECRANS;
    return ecran > 1 ? borner(window.scrollY / ecran, 0, 2) : 1;
  }
  function defiler(force = false) {
    if (!force && Math.abs(defile - pose0) < 1e-5) return;
    pose0 = defile;
    baisse = 1 - defile;
    camera.setViewOffset(W, Hh, 0, -baisse * Hh, W, Hh); // met aussi la projection à jour
  }

  /** Place d'une carte ouverte : face au visiteur, en grand, à gauche (ou en haut sur un écran étroit). */
  const pose = new Vector3();
  function poseDetail() {
    const portrait = aspect < 0.85;
    const partLargeur = portrait ? 0.84 : 0.43; // largeur de la carte / largeur de l'écran
    const part = Math.min(portrait ? 0.34 : 0.62, (partLargeur * aspect) / LARGEUR); // hauteur / hauteur d'écran
    const tan = Math.tan((FOV * DEG) / 2);
    const d = HAUTEUR / (2 * tan * part);
    const demiH = d * tan;
    const nx = portrait ? 0 : -0.47;
    const ny = (portrait ? 0.5 : 0) + 2 * baisse; // la place voulue à l'écran, malgré l'image descendue
    pose.copy(camera.position).addScaledVector(versAvant, d).addScaledVector(droite, nx * demiH * aspect).addScaledVector(haut, ny * demiH);
    return pose;
  }

  // --- État ---------------------------------------------------------------------------------------------------
  let decalage = 0; // avancée de la rangée
  let vitesse = reduit ? 0 : VITESSE;
  const penche = new Ressort(0, 40, 7); // les cartes s'inclinent quand on lance la rangée
  let survol = null;
  let candidat = null; // carte sous la souris, en attendant SURVOL_DELAI
  let depuis = 0;
  let reprise = 0; // instant où la rangée peut repartir
  let attire = 0; // vitesse ajoutée pour amener la carte survolée au centre
  const ancre = { x: 0, y: 0 }; // où était la souris sur la carte survolée
  let ouverte = null;
  let temps = 0;
  const pointeur = { x: 0, y: 0, dedans: false, fin: window.matchMedia('(hover: hover)').matches };
  const ndc = new Vector2();
  const glisse = { appui: false, actif: false, x0: 0, y0: 0, x: 0, t: 0, id: 0 };

  const placeDe = (i) => ((((i * pas + decalage) % longueur) + longueur) % longueur) - longueur / 2;

  // Arrivée : quand la page arrive jusqu'à elles, les cartes tombent une à une, de gauche à droite, et se posent
  // en rebondissant. D'ici là elles attendent, invisibles, au-dessus de leur place.
  let arrivees = false;
  let premiere = 0; // instant où la première carte tombe
  function preparerArrivee() {
    for (const c of cartes) {
      c.fente = placeDe(c.i);
      c.depart = Infinity;
      c.alpha.poser(0);
      c.rail.poser(1);
    }
  }
  function lancerArrivee(tout = false) {
    if (arrivees) return;
    arrivees = true;
    premiere = temps;
    const ordre = [...cartes].sort((a, b) => a.fente - b.fente);
    ordre.forEach((c, rang) => {
      c.depart = reduit || tout ? 0 : temps + 0.05 + rang * 0.055;
      c.x.poser(c.fente);
      c.y.poser(reduit ? 0 : 2.4);
      c.z.poser(reduit ? 0 : -0.8);
      c.lacet.poser(reduit ? ANGLE : ANGLE + 1.5);
    });
  }

  function viser() {
    ndc.set(pointeur.x, pointeur.y);
    raycaster.setFromCamera(ndc, camera);
    const touche = raycaster.intersectObjects(cibles, false).find((t) => t.object.userData.carte.alpha.x > 0.5);
    return touche ? touche.object.userData.carte : null;
  }

  function ouvrir(carte) {
    if (!carte || ouverte) return;
    lancerArrivee(true);
    ouverte = carte;
    survol = null;
    canvas.style.cursor = '';
    surOuverture(carte.p, carte.i);
  }

  function fermer() {
    if (!ouverte) return;
    ouverte = null;
    surFermeture();
  }

  // --- Pointeur ----------------------------------------------------------------------------------------------
  let rectangle = { left: 0, top: 0 };
  function lire(e) {
    const r = (rectangle = canvas.getBoundingClientRect());
    pointeur.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointeur.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
    pointeur.dedans = true;
  }
  canvas.addEventListener('pointerdown', (e) => {
    lire(e);
    glisse.appui = true;
    glisse.actif = false;
    glisse.x0 = glisse.x = e.clientX;
    glisse.y0 = e.clientY;
    glisse.t = performance.now();
    glisse.id = e.pointerId;
  });
  canvas.addEventListener('pointermove', (e) => {
    lire(e);
    if (!glisse.appui || ouverte) return;
    if (!glisse.actif && Math.abs(e.clientX - glisse.x0) > 6) {
      glisse.actif = true;
      canvas.setPointerCapture?.(glisse.id);
    }
    if (glisse.actif) {
      // la rangée suit le doigt, et garde son élan au lâcher
      const dx = ((e.clientX - glisse.x) / W) * 2 * demiL;
      const maintenant = performance.now();
      const dt = Math.max(1, maintenant - glisse.t) / 1000;
      decalage += dx;
      vitesse += (borner(dx / dt, -9, 9) - vitesse) * 0.5;
      glisse.x = e.clientX;
      glisse.t = maintenant;
    }
  });
  const lacher = (e) => {
    if (!glisse.appui) return;
    glisse.appui = false;
    if (!glisse.actif && e.type === 'pointerup') {
      lire(e);
      const c = viser();
      if (ouverte) {
        if (c !== ouverte) fermer();
      } else if (c) ouvrir(c);
    }
    glisse.actif = false;
  };
  canvas.addEventListener('pointerup', lacher);
  canvas.addEventListener('pointercancel', lacher);
  canvas.addEventListener('pointerleave', () => (pointeur.dedans = false));
  // La molette fait défiler la page ; seul un geste de côté (pavé tactile) lance la rangée
  window.addEventListener(
    'wheel',
    (e) => {
      if (ouverte || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      vitesse = borner(vitesse + e.deltaX * 0.004, -7, 7);
    },
    { passive: true },
  );

  // --- Une image -----------------------------------------------------------------------------------------------
  function avancer(dt) {
    temps += dt;

    // La page : où en est le défilement
    defile = lireDefilement();
    if (!arrivees && defile > SEUIL_ARRIVEE) lancerArrivee();

    // Carte survolée (souris seulement). Elle vient au centre : elle s'écarte donc de la souris, et reste la carte
    // choisie tant que la souris ne s'en éloigne pas franchement (sinon la voisine qui passe dessous la remplacerait).
    const quitter = () => {
      survol = null;
      reprise = temps + REPRISE_DELAI;
    };
    if (pointeur.fin && pointeur.dedans && !ouverte && !glisse.actif) {
      const c = viser();
      canvas.style.cursor = c ? 'pointer' : '';
      if (survol && c === survol) {
        ancre.x = pointeur.x;
        ancre.y = pointeur.y;
        candidat = null;
      } else if (!survol || Math.hypot(((pointeur.x - ancre.x) * W) / 2, ((pointeur.y - ancre.y) * Hh) / 2) > SURVOL_TOLERANCE) {
        if (c !== candidat) {
          candidat = c;
          depuis = temps;
        }
        if (!c) {
          if (survol) quitter();
        } else if (temps - depuis >= SURVOL_DELAI) {
          survol = c;
          candidat = null;
          ancre.x = pointeur.x;
          ancre.y = pointeur.y;
        }
      }
    } else {
      candidat = null;
      if (survol) {
        quitter();
        canvas.style.cursor = '';
      }
    }

    // La rangée : elle revient doucement à sa vitesse de croisière ; arrêtée quand une carte est ouverte ou survolée
    // (et un instant après le survol). La carte survolée est amenée au centre par une vitesse qui monte en douceur.
    const croisiere = ouverte || reduit || survol || temps < reprise ? 0 : VITESSE;
    if (!glisse.actif) {
      vitesse += (croisiere - vitesse) * (1 - Math.exp(-dt * (ouverte ? 6 : survol ? 2.8 : 1.2)));
      const voulue = survol ? borner(-placeDe(survol.i) * CENTRAGE, -3, 3) : 0;
      attire += (voulue - attire) * (1 - Math.exp(-dt * 6.5)); // au moins 4 × CENTRAGE : pas de dépassement
      decalage += (vitesse + attire) * dt;
    } else {
      attire = 0;
    }
    penche.cible = borner((vitesse - croisiere) * 0.11, -0.5, 0.5);

    const cible = ouverte ? poseDetail() : null;
    const xPointeur = pointeur.x * demiL;

    // Cibles de chaque carte
    const calmer = !ouverte && !glisse.actif && (survol !== null || temps < reprise + 1);
    for (const c of cartes) {
      adoucir(c, calmer);
      const place = placeDe(c.i);
      // retour à gauche : la carte change de bout sans traverser l'écran
      if (Math.abs(place - c.fente) > longueur / 2) c.x.x += place - c.fente;
      c.fente = place;
      if (temps < c.depart) continue;

      if (c === ouverte) {
        c.x.cible = cible.x;
        c.y.cible = cible.y;
        c.z.cible = cible.z;
        // face au visiteur, elle suit un peu la souris
        c.lacet.cible = (pointeur.dedans ? pointeur.x * 0.17 : 0) - 0.05;
        c.tangage.cible = camera.rotation.x - (pointeur.dedans ? pointeur.y * 0.1 : 0);
        c.echelle.cible = 1;
        c.alpha.cible = 1;
        c.rail.cible = 0; // elle quitte le rail
      } else if (ouverte) {
        // les autres s'effacent en reculant
        c.x.cible = place;
        c.y.cible = -0.3;
        c.z.cible = -1.4;
        c.lacet.cible = ANGLE;
        c.tangage.cible = 0;
        c.echelle.cible = 0.94;
        c.alpha.cible = 0;
        c.rail.cible = 1;
      } else {
        const survolee = c === survol;
        // près de la souris, les cartes se tournent un peu vers le visiteur et avancent, sans quitter leur hauteur
        // (éteint pendant un survol : des angles différents feraient se croiser les cartes)
        const proche = !survol && pointeur.fin && pointeur.dedans ? Math.exp(-(((place - xPointeur) / 0.8) ** 2)) : 0;
        c.x.cible = place;
        c.y.cible = survolee ? 0.07 : 0;
        c.z.cible = survolee ? SURVOL_AVANCE : 0.14 * proche;
        c.rail.cible = 1;
        // survolée : face à la caméra, où qu'elle soit en chemin vers le centre
        c.lacet.cible = survolee ? Math.atan2(camera.position.x - c.g.position.x, camera.position.z - c.g.position.z) : ANGLE - 13 * DEG * proche + penche.x;
        c.tangage.cible = survolee ? camera.rotation.x - pointeur.y * 0.05 : 0;
        c.echelle.cible = survolee ? SURVOL_ECHELLE : 1;
        c.alpha.cible = 1;
      }
    }

    for (const c of cartes) c.clarte.cible = !ouverte && survol && c !== survol ? SURVOL_ATTENUEE : 1;

    // Ressorts (pas fixes : même mouvement quel que soit le nombre d'images par seconde)
    const n = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / n;
    for (let k = 0; k < n; k++) {
      penche.pas(h);
      for (const c of cartes) {
        if (temps < c.depart) continue;
        c.x.pas(h);
        c.y.pas(h);
        c.z.pas(h);
        c.lacet.pas(h);
        c.tangage.pas(h);
        c.echelle.pas(h);
        c.alpha.pas(h);
        c.clarte.pas(h);
        c.rail.pas(h);
      }
      tigeAlpha.pas(h);
    }

    defiler();

    // Carte ouverte (ou revenant de la fiche) : elle traverse la rangée, on la dessine par-dessus
    for (const c of cartes) {
      c.plan = c === ouverte || (c.plan && (c.z.x > 0.2 || Math.abs(c.x.x - c.fente) > 0.2)) ? 1 : 0;
      for (const m of c.volumes) m.layers.set(c.plan);
      c.ecart = 0;
    }
    // Pendant un survol, les voisines font place à la carte qui pivote, à l'aller comme au retour
    if (calmer) ecarter(cartes.filter((c) => !c.plan && temps >= c.depart).sort((a, b) => a.fente - b.fente));

    // Poses : sur le rail, la hauteur, l'avancée et l'inclinaison d'une carte viennent de sa place le long du tracé
    for (const c of cartes) {
      const a = borner(c.alpha.x, 0, 1);
      const r = borner(c.rail.x, 0, 1);
      const x = c.x.x + c.ecart;
      // d'aplomb sur le rail tant qu'elle est dans la rangée ; droite dès qu'elle se tourne vers le visiteur
      const aplomb = r * borner(c.lacet.x / ANGLE, 0, 1);
      c.g.position.set(x, c.y.x + r * railY(x), c.z.x + r * railZ(x));
      c.g.rotation.set(c.tangage.x, c.lacet.x, aplomb * railPente(x));
      c.g.scale.setScalar(c.echelle.x);
      c.g.visible = a > 0.004;
      const transparent = a < 0.995;
      for (const m of c.mats) {
        m.opacity = a;
        m.color.copy(m.userData.couleur).multiplyScalar(c.clarte.x);
        m.emissiveIntensity = m.userData.eclat * c.clarte.x;
        if (m.transparent !== transparent) {
          m.transparent = transparent;
          m.needsUpdate = true;
        }
      }
    }
    // La tige du rail apparaît avec les cartes, et s'efface quand un site est ouvert
    tigeAlpha.cible = arrivees && !ouverte && temps > premiere + 0.25 ? 1 : 0;
    matTige.opacity = borner(tigeAlpha.x, 0, 1);
    tige.visible = matTige.opacity > 0.004;

    // 1. Le reflet : la rangée renversée sous le sol, dessinée à part
    const reflet = !ouverte || cartes.some((c) => !c.plan && c.g.visible);
    if (reflet) {
      rangee.scale.y = -1;
      rangee.position.y = 2 * SOL;
      rangee.updateMatrixWorld(true);
      camera.layers.set(0);
      renderer.setRenderTarget(cibleReflet);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      rangee.scale.y = 1;
      rangee.position.y = 0;
      rangee.updateMatrixWorld(true);
      // la ligne du sol à l'écran, sous le milieu de la rangée
      auSol.set(0, SOL, 0).project(camera);
      matReflet.uniforms.uSol.value = auSol.y * 0.5 + 0.5;
    }
    // 2. L'image : le reflet d'abord, puis la rangée, puis la carte ouverte par-dessus
    renderer.clear();
    if (reflet) renderer.render(sceneReflet, camera);
    for (let plan = 0; plan < 2; plan++) {
      if (plan && !cartes.some((c) => c.plan === plan && c.g.visible)) continue;
      if (plan) renderer.clearDepth();
      camera.layers.set(plan);
      renderer.render(scene, camera);
    }
  }

  // --- Boucle ---------------------------------------------------------------------------------------------------
  let dernier = 0;
  let enMarche = true;
  function image(t) {
    if (!enMarche) return;
    const dt = Math.min(0.05, (t - dernier) / 1000 || 0.016);
    dernier = t;
    avancer(dt);
    requestAnimationFrame(image);
  }
  document.addEventListener('visibilitychange', () => {
    enMarche = !document.hidden;
    if (enMarche) {
      dernier = performance.now();
      requestAnimationFrame(image);
    }
  });
  window.addEventListener('resize', cadrer);

  cadrer();
  preparerArrivee();
  requestAnimationFrame((t) => {
    dernier = t;
    requestAnimationFrame(image);
  });

  return {
    ouvrir: (i) => ouvrir(cartes[i]),
    fermer,
    /** Pour les captures de contrôle : avance le temps à la main. */
    avancer,
    arreter: () => (enMarche = false),
    etat: () => ({ ouverte: ouverte?.i ?? -1, survol: survol?.i ?? -1, decalage, vitesse, defile }),
  };
}
