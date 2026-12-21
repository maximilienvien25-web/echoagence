// La rangée de cartes en lévitation (three.js), sur le deuxième écran de la page.
//
// La toile reste fixe et plein écran : c'est le défilement de la page (0 en haut, 1 en bas) qui fait monter
// l'image. Le premier écran est la section d'accueil de la page (le film et le mot « echo », hors de la toile) ;
// les cartes sont un écran plus bas.
//
// Les cartes sont de vrais volumes (deux faces, une tranche), toutes tournées du même angle : vues en perspective,
// celles de gauche montrent leur face, celles de droite passent sur la tranche puis montrent leur dos. La rangée
// glisse de gauche à droite ; la carte qui sort à droite rentre à gauche.
//
// Tout mouvement passe par des ressorts amortis (ressort.js) : une carte a de l'élan, dépasse un peu sa cible,
// se pose. Elle flotte (léger tangage, roulis), suit la rangée avec un temps de retard quand on la lance à la main,
// se tourne vers le visiteur au survol en écartant ses voisines, et vient se placer en grand quand on l'ouvre.
import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NoToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  Shape,
  ShapeGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Ressort } from './ressort.js';

const DEG = Math.PI / 180;
const borner = (v, a, b) => Math.min(b, Math.max(a, v));

// Carte : format d'un site (16:10), hauteur 1
const LARGEUR = 1.6;
const HAUTEUR = 1;
const RAYON = 0.075;
const EPAISSEUR = 0.026;

const ANGLE = 72 * DEG; // lacet des cartes dans la rangée
const PAS = 0.44; // écart entre deux cartes
// Glissement de la rangée, unités par seconde. Négatif : vers la gauche ; une dérive calme.
const VITESSE = -0.0875;
// Carte survolée : la rangée s'arrête, la carte vient au centre et se tourne face à la caméra
const SURVOL_DELAI = 0.22; // la souris doit rester ainsi sur la carte, pour qu'un simple passage ne déclenche rien (s)
const SURVOL_TOLERANCE = 70; // la carte s'écarte de la souris en venant au centre : elle reste choisie tant que la souris bouge moins que ça (px)
const REPRISE_DELAI = 0.4; // la souris est partie : la rangée attend avant de repartir (s)
const CENTRAGE = 1.6; // vivacité avec laquelle la carte survolée rejoint le centre (1/s)
const SURVOL_ECHELLE = 1.12; // taille de la carte survolée
const SURVOL_AVANCE = 0.7; // elle avance vers la caméra
const SURVOL_MARGE = 0.14; // jour minimal entre deux cartes voisines (les voisines s'écartent juste ce qu'il faut)
const SURVOL_ATTENUEE = 0.68; // éclat des autres cartes pendant ce temps : assombries, et non transparentes (sinon on voit à travers)
const SOL = -0.88; // hauteur des flaques de lumière sous les cartes
const FOV = 30;
const SEUIL_ARRIVEE = 0.3; // part du défilement à partir de laquelle les cartes font leur entrée

const DOUX = 26; // raideur des ressorts pendant le survol (plus bas : plus lent) ; sans rebond
const MOUVEMENTS = ['x', 'y', 'z', 'lacet', 'tangage', 'echelle'];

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

/** Tache de lumière ronde, pour les halos et les flaques. */
function textureLueur() {
  const [c, x] = toile(128, 128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.42)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

export function creerScene({ canvas, projets, reduit = false, surOuverture = () => {}, surFermeture = () => {} }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = NoToneMapping;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.autoClear = false; // l'image se dessine en plusieurs plans (voir la fin de avancer)

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; // reflets sur le vernis des cartes
  scene.environmentIntensity = 0.6;
  // Lumière d'en haut et de l'arrière : elle accroche les tranches et le haut des cartes, sans jeter de reflet
  // gris sur une face tournée vers le visiteur (un site sombre doit rester sombre).
  const contre = new DirectionalLight(0xffffff, 2.2);
  contre.position.set(-1.5, 4, -3);
  contre.layers.enableAll();
  scene.add(contre);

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
  const geoCorps = new ExtrudeGeometry(forme, { depth: EPAISSEUR, bevelEnabled: false, curveSegments: 10 });
  geoCorps.translate(0, 0, -EPAISSEUR / 2);
  const geoFlaque = new PlaneGeometry(1, 1);
  const dos = textureDos();
  dos.anisotropy = anisotropie;
  const lueur = textureLueur();

  // --- Les cartes -------------------------------------------------------------------------------------------
  const N = projets.length;
  const cibles = []; // maillages visés par le pointeur
  const cartes = projets.map((p, i) => {
    const couleur = new Color(p.couleur);
    const face = textureCouleur(p.couleur);
    face.anisotropy = anisotropie;
    const matFace = new MeshPhysicalMaterial({
      map: face,
      color: 0x707070,
      emissive: 0xffffff,
      emissiveMap: face,
      emissiveIntensity: 0.82, // un écran : il garde sa couleur dans le noir
      roughness: 0.55,
      specularIntensity: 0.3,
      clearcoat: 0.55, // un vernis discret : assez pour accrocher la lumière, pas assez pour voiler un site sombre
      clearcoatRoughness: 0.38,
      envMapIntensity: 0.12,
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
    const matCorps = new MeshStandardMaterial({ color: couleur.clone().multiplyScalar(0.55), metalness: 0.75, roughness: 0.28 });

    // Vraie réalisation : le haut de la capture pleine page (format 16:10) sur la face
    if (p.capture) {
      chargeur.load(p.capture, (t) => {
        t.colorSpace = SRGBColorSpace;
        t.anisotropy = anisotropie;
        const part = Math.min(1, t.image.width / LARGEUR / t.image.height);
        t.repeat.set(1, part);
        t.offset.set(0, 1 - part);
        matFace.map = matFace.emissiveMap = t;
        matFace.emissiveIntensity = matFace.userData.eclat = 0.88;
        matFace.needsUpdate = true;
        face.dispose();
      });
    }

    const g = new Group();
    g.rotation.order = 'YXZ';
    const corps = new Mesh(geoCorps, matCorps);
    const avant = new Mesh(geoFace, matFace);
    avant.position.z = EPAISSEUR / 2 + 0.0006;
    const arriere = new Mesh(geoFace, matDos);
    arriere.position.z = -(EPAISSEUR / 2 + 0.0006);
    arriere.rotation.y = Math.PI;
    g.add(corps, avant, arriere);
    scene.add(g);

    // Halo derrière la carte et flaque de lumière sous elle : elle éclaire, donc elle flotte
    const halo = new Sprite(new SpriteMaterial({ map: lueur, color: couleur, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    halo.scale.set(2.0, 1.6, 1);
    halo.renderOrder = -2;
    const flaque = new Mesh(geoFlaque, new MeshBasicMaterial({ map: lueur, color: couleur, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    flaque.rotation.x = -Math.PI / 2;
    flaque.renderOrder = -1;
    scene.add(halo, flaque);

    // couleur et éclat d'origine, pour pouvoir assombrir la carte puis la rendre telle qu'elle était
    for (const m of [matFace, matDos, matCorps]) m.userData = { couleur: m.color.clone(), eclat: m.emissiveIntensity };

    const carte = {
      i,
      p,
      g,
      halo,
      flaque,
      mats: [matFace, matDos, matCorps],
      volumes: [corps, avant, arriere],
      plan: 0, // 1 : ouverte (ou revenant de la fiche), dessinée par-dessus la rangée
      ecart: 0, // décalage en x qui l'empêche de traverser ses voisines
      clarte: new Ressort(1, 20, 9), // sans dépassement
      doux: false,
      fente: 0, // sa place dans la rangée (x), à cette image
      depart: 0,
      phase: Math.random() * 6.283,
      phase2: Math.random() * 6.283,
      x: new Ressort(0, 70, 11.5),
      y: new Ressort(0, 60, 9.5),
      z: new Ressort(0, 70, 11),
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
    // Paysage : une carte fait ~30 % de la hauteur ; portrait : on recule pour garder plusieurs cartes à l'écran
    const hauteurVisible = Math.max(3.3, 2.7 / aspect);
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
    camera.getWorldDirection(versAvant);
    droite.crossVectors(versAvant, camera.up).normalize();
    haut.crossVectors(droite, versAvant).normalize();
  }

  /** Le défilement de la page fait glisser toute l'image, sans changer la perspective des cartes. */
  // 0 : haut de page (accueil), 1 : les cartes, 2 : l'écran suivant (les cartes sont sorties par le haut) ; adouci, sans dépassement
  const defile = new Ressort(0, 260, 32.3);
  let pose0 = -1;
  function lireDefilement() {
    // deux écrans à parcourir : la hauteur de <main>, pas celle de la page (le pied de page vient en plus, dessous)
    const portee = (document.querySelector('main')?.offsetHeight ?? 0) - window.innerHeight;
    return portee > 1 ? borner((2 * window.scrollY) / portee, 0, 2) : 1;
  }
  function defiler(force = false) {
    const d = borner(defile.x, 0, 2);
    if (!force && Math.abs(d - pose0) < 1e-5) return;
    pose0 = d;
    baisse = 1 - d;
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
  function preparerArrivee() {
    for (const c of cartes) {
      c.fente = placeDe(c.i);
      c.depart = Infinity;
      c.alpha.poser(0);
    }
  }
  function lancerArrivee(tout = false) {
    if (arrivees) return;
    arrivees = true;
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
    defile.cible = lireDefilement();
    if (reduit || temps < 0.1) defile.poser(defile.cible);
    if (!arrivees && defile.cible > SEUIL_ARRIVEE) lancerArrivee();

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
      } else if (ouverte) {
        // les autres s'effacent en reculant
        c.x.cible = place;
        c.y.cible = -0.3;
        c.z.cible = -1.4;
        c.lacet.cible = ANGLE;
        c.tangage.cible = 0;
        c.echelle.cible = 0.94;
        c.alpha.cible = 0;
      } else {
        const survolee = c === survol;
        // une vague suit la souris : les cartes proches se tournent un peu et avancent
        // (éteinte pendant un survol : des angles différents feraient se croiser les cartes)
        const vague = !survol && pointeur.fin && pointeur.dedans ? Math.exp(-(((place - xPointeur) / 0.8) ** 2)) : 0;
        c.x.cible = place;
        c.y.cible = survolee ? 0.07 : 0.03 * vague;
        c.z.cible = survolee ? SURVOL_AVANCE : 0.16 * vague;
        // survolée : face à la caméra, où qu'elle soit en chemin vers le centre
        c.lacet.cible = survolee ? Math.atan2(camera.position.x - c.x.x, camera.position.z - c.z.x) : ANGLE - 15 * DEG * vague + penche.x;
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
      defile.pas(h);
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
      }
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

    // Poses
    for (const c of cartes) {
      const a = borner(c.alpha.x, 0, 1);
      const calme = c === ouverte ? 0.45 : 1;
      // lévitation : chacune flotte à son rythme
      const flotte = reduit ? 0 : (0.034 * Math.sin(temps * 0.9 + c.phase) + 0.012 * Math.sin(temps * 2.1 + c.phase2)) * calme;
      const roulis = reduit ? 0 : 0.014 * Math.sin(temps * 0.7 + c.phase2) * calme;
      const y = c.y.x + flotte;
      const x = c.x.x + c.ecart;
      c.g.position.set(x, y, c.z.x);
      c.g.rotation.set(c.tangage.x + (reduit ? 0 : 0.018 * Math.sin(temps * 0.8 + c.phase) * calme), c.lacet.x, roulis);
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
      // halo et flaque : plus la carte est basse, plus la lumière au sol est nette
      const ouverture = c === ouverte ? 0 : 1;
      c.halo.position.set(x, y, c.z.x - 0.4);
      const mise = borner((c.echelle.x - 1) / (SURVOL_ECHELLE - 1), 0, 1); // 1 : carte mise en valeur
      c.halo.material.opacity = (0.09 + 0.1 * mise) * a * ouverture;
      c.halo.visible = c.halo.material.opacity > 0.004;
      const hauteur = y - SOL;
      const etale = 0.9 + hauteur * 0.55;
      c.flaque.position.set(x, SOL, c.z.x);
      c.flaque.scale.set(0.9 * etale, 1.5 * etale, 1);
      c.flaque.material.opacity = borner(0.36 - (hauteur - 0.85) * 0.5, 0.05, 0.5) * a * ouverture;
      c.flaque.visible = c.flaque.material.opacity > 0.004;
    }
    renderer.clear();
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
    etat: () => ({ ouverte: ouverte?.i ?? -1, survol: survol?.i ?? -1, decalage, vitesse, defile: defile.x }),
  };
}
