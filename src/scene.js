// La rangée de cartes en lévitation (three.js), juste sous le film d'accueil.
//
// La toile est posée dans la page (là où le dit --y-cartes, dans style.css), et défile avec elle : c'est le navigateur qui la déplace,
// en même temps que le film et le reste, sans attendre le script (une toile fixe dont l'image suivait le défilement
// arrivait toujours une image en retard, et tremblait par rapport à la page). Elle ne devient fixe que le temps
// d'une fiche ouverte : la carte sort alors de sa rangée pour se placer dans la fenêtre.
// Tant qu'elle n'est pas à l'écran, rien n'est calculé ni dessiné.
//
// Les cartes sont de vrais volumes (deux faces, une tranche biseautée), tournées de trois quarts vers le visiteur.
// La perspective couche les cartes de droite et redresse celles de gauche : l'angle est corrigé d'un bout à l'autre
// de la rangée (voir lacetRail), si bien qu'aucune ne se présente par la tranche ni ne montre son dos.
//
// Elles glissent vers la gauche sur un rail : un seul tracé, fixe dans l'espace, qui dessine une vague (voir RAIL).
// La hauteur, la profondeur et l'inclinaison d'une carte ne dépendent que de l'endroit du rail où elle se trouve :
// elle monte, descend et se penche comme un wagon suit sa voie, à écart et à vitesse réguliers. La carte qui sort à
// gauche rentre à droite, hors champ. Le rail lui-même ne se voit pas ; un sol poli, dessous, renvoie le reflet
// des cartes.
//
// Tout le reste passe par des ressorts amortis (ressort.js), sauf le défilement, que l'image suit sans retard :
// une carte se tourne vers le visiteur au survol en écartant ses voisines, et quitte le rail pour venir se placer en
// grand quand on l'ouvre. La rangée, elle, emporte toutes ses cartes d'un bloc, aussi vite qu'on la lance. Deux cartes ne
// se traversent jamais : voir ecarter et TIROIR, et le contrôle scripts/carrousel-controle.mjs.
import {
  CanvasTexture,
  Color,
  CustomBlending,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NoToneMapping,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SrcAlphaFactor,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { Ressort } from './ressort.js';
import { chargerDecor } from './decor.js';
import { apresImage, chauffer, premierDessin } from './chauffe.js';
import { texturePrete } from './images.js';

const DEG = Math.PI / 180;
const LEGER = window.matchMedia('(hover: none), (pointer: coarse)').matches; // téléphone, tablette : la mémoire est comptée
const borner = (v, a, b) => Math.min(b, Math.max(a, v));

// Carte : format d'un site (16:10), hauteur 1
const LARGEUR = 1.6;
const HAUTEUR = 1;
const RAYON = 0.075;
const EPAISSEUR = 0.034; // tranche comprise
const BISEAU = 0.005; // arête adoucie : c'est elle qui accroche la lumière

const ANGLE = 62 * DEG; // lacet d'une carte au milieu de l'écran (0 : de face, 90 : par la tranche)
// Part de la perspective qui est corrigée : 0, toutes les cartes ont le même lacet (celles de droite sont vues par la
// tranche) ; 1, toutes se présentent sous le même angle. Entre les deux, la rangée garde un peu de fuite.
const COMPENSE = 0.8;
const PAS = 0.68; // écart entre deux cartes
const PENCHE = [-0.2, 0.2]; // ce dont les cartes s'inclinent quand on lance la rangée (rad) : jamais jusqu'à la tranche
// Glissement de la rangée, unités par seconde. Positif : les cartes vont de la gauche vers la droite (Maximilien,
// 2 janvier : « dans le sens gauche à droite » ; vers la gauche du 30 décembre au 2 janvier, Emile) ; une allure calme
// et régulière.
const VITESSE = 0.14; // (0,095 jusqu'au 29 décembre : « un peu plus vite », Maximilien)
// Le rail : une vague fixe dans l'espace, que les cartes suivent. Hauteur y = HAUT · sin(2π x / ONDE + PHASE) ;
// la crête vient un peu vers le visiteur (z = AVANCE · sin, même phase). L'onde est donnée en part de la largeur
// visible, pour qu'on voie toujours un peu plus d'une vague à l'écran.
const RAIL = { haut: 0.19, avance: 0.3, onde: 0.86, phase: 0.55 };
// Carte survolée : la rangée s'arrête, la carte vient au centre et se tourne face à la caméra
const SURVOL_DELAI = 0.22; // la souris doit rester ainsi sur la carte, pour qu'un simple passage ne déclenche rien (s)
const SURVOL_TOLERANCE = 70; // la carte s'écarte de la souris en venant au centre : elle reste choisie tant que la souris bouge moins que ça (px)
const SURVOL_ALLURE = 1.5; // au-delà de cette vitesse de la rangée, pas de survol (unités par seconde)
const REPRISE_DELAI = 0.4; // la souris est partie : la rangée attend avant de repartir (s)
const CALME = 1.4; // après un survol, les cartes gardent ce temps des ressorts doux (s)
const CENTRAGE = 1.6; // vivacité avec laquelle la carte survolée rejoint le centre (1/s)
const SURVOL_ECHELLE = 1.12; // taille de la carte survolée
const SURVOL_AVANCE = 0.7; // elle avance vers la caméra
const SURVOL_MARGE = 0.14; // jour minimal entre deux cartes voisines (les voisines s'écartent juste ce qu'il faut)
// Une carte sort de la rangée, et y revient, en coulissant dans son propre plan, comme une fiche qu'on tire d'un
// classeur : elle reste parallèle à ses voisines et n'en touche aucune. Au bout de cette distance (un peu plus que sa
// largeur) elle est libre de se tourner.
const TIROIR = 1.75;
const DEVANT = 1.2; // avancée à partir de laquelle une carte de face passe devant toutes les autres
// La manette (la ligne sous les cartes) : la rangée rejoint l'endroit demandé sans dépasser, et jamais plus vite que
// MANETTE_MAX : au-delà, les cartes avanceraient de plus d'un tiers d'écart par image et l'œil ne les suivrait plus.
const MANETTE_VIF = 16; // vivacité quand on tient la manette (1/s) ; un clic sur la ligne, une flèche du clavier : MANETTE_DOUX
const MANETTE_DOUX = 7;
const MANETTE_MAX = 15; // (unités par seconde ; la boucle entière en fait une dizaine)
const MANETTE_REPRISE = 0.35; // la manette est lâchée : la rangée repart après ce temps (s)
const SURVOL_ATTENUEE = 0.68; // éclat des autres cartes pendant ce temps : assombries, et non transparentes (sinon on voit à travers)
const SOL = -0.8; // hauteur du sol poli (le reflet des cartes s'y renverse) : juste sous le creux du rail
const REFLET = 0.2; // force du reflet au ras du sol ; il s'éteint en descendant
const FOV = 30;
const SEUIL_ARRIVEE = 0.42; // les cartes font leur entrée quand le haut de leur toile a passé cette part de la fenêtre, depuis le bas
const BANDE = 0.16; // les cartes n'occupent pas le haut de leur toile : au-dessus de cette part, rien à dessiner
const HAUT_FICHE = 84; // écran étroit : la carte ouverte se place à cette distance du haut de la fenêtre (px), sous les boutons
const ETROIT = '(max-width: 760px), (max-aspect-ratio: 85 / 100)'; // la même condition que dans style.css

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

/** Passe de 0 à 1 en douceur quand v va de a à b. */
const lisse = (v, a, b) => {
  const t = borner((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const entre = (a, b, t) => a + (b - a) * t;

/**
 * De combien il faut écarter deux cartes voisines pour qu'elles ne se croisent pas, à la hauteur y. À cette hauteur, une
 * carte est un segment vu de dessus : centre (x, z), lacet a, demi-largeur w. Sa pente sur le rail (p) décale ce segment
 * d'autant plus qu'on regarde loin de son milieu, vers le haut ou vers le bas.
 */
function manqueA(y, gauche, droite) {
  // Les deux bouts de la carte la plus de face doivent rester du bon côté du plan de l'autre. Le plan est prolongé
  // sans limite : le résultat varie ainsi sans à-coup pendant qu'une carte pivote.
  const plate = Math.abs(Math.sin(gauche.a)) < Math.abs(Math.sin(droite.a)) ? gauche : droite;
  const autre = plate === gauche ? droite : gauche;
  const milieu = (c) => c.x - Math.tan(c.p) * (y - c.y);
  const sinus = Math.sin(autre.a);
  const pente = Math.cos(autre.a) / Math.cos(autre.p) / (Math.sign(sinus || 1) * Math.max(0.35, Math.abs(sinus)));
  const sens = plate === gauche ? 1 : -1;
  let pire = 0;
  for (const bout of [-1, 1]) {
    const x = milieu(plate) + (bout * plate.w * Math.cos(plate.a)) / Math.cos(plate.p);
    const z = plate.z - bout * plate.w * Math.sin(plate.a);
    pire = Math.max(pire, sens * (x - (milieu(autre) - (z - autre.z) * pente)) + SURVOL_MARGE);
  }
  return pire;
}
/** La même chose sur toute la hauteur que les deux cartes ont en commun : le pire est en haut ou en bas. */
function manque(gauche, droite) {
  const bas = Math.max(gauche.y - gauche.h, droite.y - droite.h);
  const sommet = Math.min(gauche.y + gauche.h, droite.y + droite.h);
  return Math.max(manqueA(bas, gauche, droite), manqueA(sommet, gauche, droite));
}

/**
 * Écarte les cartes (dans l'ordre de la rangée) selon leur forme du moment : aucune n'en traverse une autre. À chaque
 * image, et pas seulement pendant un survol : l'écart suit alors les cartes sans jamais sauter.
 * poseDe(carte) : sa forme dans la rangée, et sa présence (0 : elle en est sortie, on ne lui garde pas de place).
 */
function ecarter(rangee, poseDe) {
  const poses = rangee.map(poseDe);
  const manques = poses.slice(1).map((v, i) => manque(poses[i], v) * poses[i].presence * v.presence);
  let cumul = -manques.reduce((a, b) => a + b, 0) / 2;
  rangee.forEach((c, i) => {
    cumul += manques[i - 1] ?? 0;
    c.ecart = cumul;
  });
  // la carte qui se tourne vers le visiteur ne bouge pas : ce sont les autres qui lui font place
  let poids = 0;
  let somme = 0;
  rangee.forEach((c, i) => {
    const sortie = borner(1 - poses[i].a / c.angle, 0, 1) * poses[i].presence;
    poids += sortie;
    somme += sortie * c.ecart;
  });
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

/** Un grain léger, le même pour toutes les cartes (le semer point par point sur chacune prenait du temps au démarrage). */
let grain = null;
function toileGrain() {
  if (grain) return grain;
  const [c, x] = toile(640, 400);
  for (let i = 0; i < 5000; i++) {
    x.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
    x.fillRect(Math.random() * 640, Math.random() * 400, 1.5, 1.5);
  }
  return (grain = c);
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
  x.drawImage(toileGrain(), 0, 0);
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

// Ce qui fait briller une carte dans la rangée. Choisie (survolée ou ouverte), elle devient mate : tout cela s'éteint,
// et la face montre l'image du site telle quelle, sans voile (Emile, 2 janvier).
const FACE = {
  specularIntensity: 0.3,
  clearcoat: 0.7, // un verre fin sur l'écran
  envMapIntensity: 0.2, // son propre réglage du décor reflété : celui de la scène voilerait de gris un site sombre vu de face
};
// Le métal de la tranche : poli dans la rangée ; choisie, brossé et plus sombre (brossé seulement, il s'éclaircissait).
const TRANCHE = { roughness: 0.3, mate: 0.75, sombre: 0.45 };

// Une carte est tantôt transparente (elle arrive, elle s'efface), tantôt opaque. three.js en fait deux matières
// différentes : au changement, la carte graphique devait assembler la seconde, et la page se figeait (44 à 66 ms, mesuré
// le 30 décembre). Le mélange ordinaire, écrit en toutes lettres, donne une seule matière pour les deux.
const MELANGE = {
  blending: CustomBlending,
  blendSrc: SrcAlphaFactor,
  blendDst: OneMinusSrcAlphaFactor,
  blendSrcAlpha: OneFactor,
  blendDstAlpha: OneMinusSrcAlphaFactor,
};

export function creerScene({ canvas, projets, reduit = false, surOuverture = () => {}, surFermeture = () => {}, surProgression = null, surPrete = () => {} }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = NoToneMapping;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.autoClear = false; // l'image se dessine en plusieurs plans (voir la fin de avancer)
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // en ligne, pas de contrôle des matières à leur premier dessin (il bloque la page)

  const scene = new Scene();
  scene.environmentIntensity = 0.9; // le décor qui se reflète arrive un peu plus tard (voir preparer)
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
  const rangee = new Group();
  scene.add(rangee);
  // Le reflet dans le sol : un double de chaque carte, renversé sous le sol, avec des matières toutes simples (il
  // n'est vu qu'à 20 %, flou et fondu). Redessiner les vraies cartes à l'envers coûtait deux fois leur prix, et
  // obligeait three.js à changer de matière à chaque image entre le reflet et l'écran.
  const miroir = new Group();
  miroir.scale.y = -1;
  miroir.position.y = 2 * SOL;
  scene.add(miroir);
  const PLAN_REFLET = 2;

  // --- Les cartes -------------------------------------------------------------------------------------------
  const N = projets.length;
  const cibles = []; // maillages visés par le pointeur
  const cartes = projets.map((p, i) => {
    const couleur = new Color(p.couleur);
    const face = textureCouleur(p.couleur);
    face.anisotropy = anisotropie;
    const matFace = new MeshPhysicalMaterial({
      ...MELANGE,
      map: face,
      color: 0x9a9a9a,
      emissive: 0xffffff,
      emissiveMap: face,
      emissiveIntensity: 0.62, // un écran : il garde sa couleur dans le noir, le reste vient de la lumière
      roughness: 0.5,
      clearcoatRoughness: 0.3,
      ...FACE, // (le décor lui-même, envMap, est posé par preparer)
    });
    const matDos = new MeshPhysicalMaterial({
      ...MELANGE,
      map: dos,
      emissive: 0xffffff,
      emissiveMap: dos,
      emissiveIntensity: 0.3,
      roughness: 0.5,
      clearcoat: 0.7,
      clearcoatRoughness: 0.25,
    });
    // la tranche : un métal sombre qui garde un peu de la couleur du site
    const matCorps = new MeshStandardMaterial({ ...MELANGE, color: couleur.clone().multiplyScalar(0.34).addScalar(0.1), metalness: 0.9, roughness: TRANCHE.roughness });

    // le double pour le reflet : la même image, sans éclairage
    const refFace = new MeshBasicMaterial({ ...MELANGE, map: face, color: 0xd0d0d0 });
    const refDos = new MeshBasicMaterial({ ...MELANGE, map: dos, color: 0x808080 });
    const refCorps = new MeshBasicMaterial({ ...MELANGE, color: couleur.clone().multiplyScalar(0.3).addScalar(0.12) });

    // Vraie réalisation : le haut de la capture pleine page (format 16:10) sur la face. L'image est décodée hors du
    // fil principal, puis envoyée à la carte graphique avant d'être posée sur la carte (voir images.js).
    if (p.capture) {
      const poser = async (t) => {
        t.colorSpace = SRGBColorSpace;
        t.anisotropy = anisotropie;
        const part = Math.min(1, t.image.width / LARGEUR / t.image.height);
        t.repeat.set(1, part);
        t.offset.set(0, 1 - part);
        await apresImage();
        renderer.initTexture(t);
        matFace.map = matFace.emissiveMap = refFace.map = t;
        matFace.emissiveIntensity = matFace.userData.eclat = 0.7;
        face.dispose();
      };
      // seul le haut d'une capture pleine page sert (le format de la carte) ; sur téléphone, 1024 points de large suffisent
      texturePrete(p.capture, { format: LARGEUR / HAUTEUR, max: LEGER ? 1024 : 0 })
        .catch(() => null)
        .then((t) => (t ? poser(t) : chargeur.load(p.capture, poser)))
        .catch(() => {});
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

    const reflet = new Group();
    reflet.rotation.order = 'ZYX';
    const rCorps = new Mesh(geoCorps, refCorps);
    const rAvant = new Mesh(geoFace, refFace);
    rAvant.position.copy(avant.position);
    rAvant.scale.copy(avant.scale);
    const rArriere = new Mesh(geoFace, refDos);
    rArriere.position.copy(arriere.position);
    rArriere.rotation.copy(arriere.rotation);
    rArriere.scale.copy(arriere.scale);
    for (const m of [rCorps, rAvant, rArriere]) m.layers.set(PLAN_REFLET);
    reflet.add(rCorps, rAvant, rArriere);
    miroir.add(reflet);

    // couleur et éclat d'origine, pour pouvoir assombrir la carte puis la rendre telle qu'elle était
    for (const m of [matFace, matDos, matCorps, refFace, refDos, refCorps]) m.userData = { couleur: m.color.clone(), eclat: m.emissiveIntensity ?? 0 };

    const carte = {
      i,
      p,
      g,
      mats: [matFace, matDos, matCorps, refFace, refDos, refCorps],
      reflet,
      angle: ANGLE, // son lacet dans la rangée, là où elle se trouve (voir lacetRail)
      // Sortie de la rangée : ouverte en fiche, ou en train d'y revenir.
      sortie: false,
      alignee: true, // (au retour) au bout de son tiroir et tournée comme ses voisines : elle peut rentrer
      tiroir: new Ressort(0, 80, 2 * Math.sqrt(80)), // (au retour) 1 : tirée de toute sa longueur, 0 : à sa place
      presence: new Ressort(1, 60, 2 * Math.sqrt(60)), // 1 : les autres lui font place ; 0 : elles se resserrent
      tour: 0, // quand elle a été ouverte (voir tours)
      parti: null, // d'où elle est partie quand on l'a ouverte, et par où
      suit: 1, // (sortie) sa part dans l'écart de ses voisines
      forme: { lacet: ANGLE, x: 0, z: 0 }, // (sortie) la forme pour laquelle on lui garde sa place
      ecartVu: 0, // le même, avant que « suit » ne le réduise
      ecart: 0, // décalage en x qui l'empêche de traverser ses voisines
      clarte: new Ressort(1, 20, 9), // sans dépassement
      mate: new Ressort(0, 40, 2 * Math.sqrt(40)), // 1 : choisie (survolée ou ouverte), elle ne brille plus (voir FACE)
      doux: false,
      fente: 0, // sa place dans la rangée (x), à cette image
      depart: 0,
      // x : sa place le long du rail. La rangée l'emporte avec elle ; le ressort ne sert qu'à en sortir et à y revenir. y et z : son écart au rail (0 : posée dessus), ou sa place dans l'espace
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
  let recul = 5; // distance de la caméra à la rangée
  // pixels dessinés par pixel de page (baisse tout seul sur un appareil qui peine, voir « Boucle »). Sur un téléphone,
  // on part tout de suite de 1,5 pixel par point : c'est net pour des cartes qui bougent, et cela évite les paliers de
  // netteté pris en plein défilement, qui se voyaient comme un à-coup et un léger « zoom » (Maximilien, 2 janvier).
  let ratio = LEGER ? Math.min(1, 1.5 / Math.min(window.devicePixelRatio || 1, 2)) : 1;
  let baisse = 0; // toile fixe (fiche ouverte) : de combien l'image est descendue pour rester à sa place dans la page (part de la hauteur)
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
  /** Le lacet d'une carte à cet endroit de la rangée : plus tournée vers le visiteur à droite, où la perspective la couche. */
  const lacetRail = (x) => ANGLE - COMPENSE * Math.atan2(x, recul);

  // --- Le reflet dans le sol -------------------------------------------------------------------------------------
  // Les doubles renversés des cartes sont dessinés dans une image à part, deux fois plus petite que l'écran ; cette
  // image est posée sur la toile avant les cartes, très atténuée, et s'éteint en s'éloignant du sol.
  const cibleReflet = new WebGLRenderTarget(2, 2);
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
  plein.layers.enableAll(); // dessiné quel que soit le plan que la caméra regarde à ce moment-là
  sceneReflet.add(plein);
  const auSol = new Vector3();
  const versAvant = new Vector3();
  const droite = new Vector3();
  const haut3 = new Vector3();

  const etroit = window.matchMedia(ETROIT);
  const racine = document.documentElement;
  let sommet = 0; // où commence la toile dans la page (px)
  let haut = 0; // où est le haut de la zone des cartes dans la fenêtre (px) : 0 quand on est pile sur elles
  let fixe = false; // la toile est fixée à la fenêtre (une fiche est ouverte, ou sa carte revient)
  let visible = false;

  function cadrer() {
    const l = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * ratio;
    // (sur téléphone, « resize » arrive chaque fois que la barre du navigateur se replie : rien à refaire alors, ni
    // mesure de la page ni nouveau cadrage, qui coûtaient une image en plein défilement)
    if (l === W && h === Hh && dpr === renderer.getPixelRatio()) {
      mesurerFiche();
      return;
    }
    {
      W = l;
      Hh = h;
      aspect = W / Hh;
      renderer.setPixelRatio(dpr);
      renderer.setSize(W, Hh, false);
      cibleReflet.setSize(Math.max(2, Math.round(W * dpr * 0.5)), Math.max(2, Math.round(Hh * dpr * 0.5)));
    }
    mesurerSommet();
    const tan = Math.tan((FOV * DEG) / 2);
    // Paysage : une carte fait ~36 % de la hauteur ; portrait : on recule pour garder plusieurs cartes à l'écran
    const hauteurVisible = Math.max(2.75, 2.3 / aspect);
    const d = hauteurVisible / (2 * tan);
    recul = d;
    camera.aspect = aspect;
    camera.position.set(0, d * 0.07, d);
    camera.lookAt(0, -0.04, 0);
    camera.updateMatrixWorld();
    situer(true);
    demiL = (hauteurVisible * aspect) / 2;
    // La boucle doit dépasser l'écran des deux côtés : une carte change de bout hors champ
    pas = Math.max(PAS, (2 * demiL + 2.6) / N);
    longueur = N * pas;
    // le rail : un peu plus d'une vague dans la largeur ; sur un écran étroit la vague se tasse, sa pente reste la même
    onde = RAIL.onde * 2 * demiL;
    creux = Math.min(RAIL.haut, (RAIL.haut / 4.2) * onde);
    camera.getWorldDirection(versAvant);
    droite.crossVectors(versAvant, camera.up).normalize();
    haut3.crossVectors(droite, versAvant).normalize();
    mesurerFiche();
  }

  /**
   * Où en est la page. La toile défile avec elle : rien à faire, sauf savoir si on la voit. Fixée à la fenêtre (fiche
   * ouverte), c'est l'image qui est décalée d'autant, pour que la rangée reste à sa place dans la page.
   */
  // defile — 0 : le haut de la toile est au bas de la fenêtre, 1 : la toile remplit la fenêtre.
  let defile = 0;
  let decalage0 = null;
  /** Où la toile commence dans la page. (Fixée à la fenêtre, elle ne le sait plus : on garde la dernière mesure.) */
  function mesurerSommet() {
    if (!fixe) sommet = canvas.getBoundingClientRect().top + window.scrollY;
  }
  function situer(force = false) {
    haut = sommet - window.scrollY;
    defile = 1 - haut / (Hh || 1);
    // (les cartes n'occupent pas le haut de la toile, qui passe sur le bas du film : tant qu'on ne voit que lui,
    // rien n'est dessiné)
    visible = fixe || (haut + BANDE * Hh < window.innerHeight + 40 && haut + Hh > -40);
    baisse = fixe ? haut / Hh : 0;
    const voulu = fixe ? haut : null;
    if (!force && voulu === decalage0) return;
    decalage0 = voulu;
    if (fixe) camera.setViewOffset(W, Hh, 0, -haut, W, Hh);
    else camera.clearViewOffset(); // (les deux mettent la projection à jour)
  }
  function fixer(oui) {
    if (oui === fixe) return;
    fixe = oui;
    racine.classList.toggle('scene-fixe', oui);
    mesurerSommet();
    situer(true);
  }

  /**
   * Écran étroit : la carte ouverte se place en haut de la fenêtre, à des distances comptées en pixels, et la
   * description commence juste dessous (--fiche-haut, lu par style.css). Compter en parts d'écran faisait se
   * chevaucher la carte et le bouton Retour sur un téléphone dont la barre du navigateur est dépliée.
   */
  const fiche = { largeur: 0, hauteur: 0, ecrit: '' };
  function mesurerFiche() {
    if (!etroit.matches) {
      if (fiche.ecrit) racine.style.removeProperty('--fiche-haut');
      fiche.ecrit = '';
      return;
    }
    const fenetre = window.innerHeight;
    fiche.hauteur = Math.min((0.86 * W) / LARGEUR, 0.34 * fenetre);
    fiche.largeur = fiche.hauteur * LARGEUR;
    // (écrite seulement si elle change : posée sur la racine, elle fait recalculer le style de toute la page)
    const hautFiche = `${Math.round(HAUT_FICHE + fiche.hauteur + 18)}px`;
    if (hautFiche !== fiche.ecrit) racine.style.setProperty('--fiche-haut', (fiche.ecrit = hautFiche));
  }

  /** Place d'une carte ouverte : face au visiteur, en grand, à gauche (ou en haut sur un écran étroit). */
  const pose = new Vector3();
  function poseDetail() {
    const portrait = etroit.matches;
    const tan = Math.tan((FOV * DEG) / 2);
    // part : hauteur de la carte / hauteur de la toile ; nx, ny : son centre, de −1 à 1 dans la toile
    const part = portrait ? fiche.hauteur / Hh : Math.min(0.62, (0.43 * aspect) / LARGEUR);
    const d = HAUTEUR / (2 * tan * part);
    const demiH = d * tan;
    const nx = portrait ? 0 : -0.47;
    const ny = (portrait ? 1 - (2 * (HAUT_FICHE + fiche.hauteur / 2)) / Hh : 0) + 2 * baisse; // la place voulue dans la fenêtre, malgré l'image décalée
    pose.copy(camera.position).addScaledVector(versAvant, d).addScaledVector(droite, nx * demiH * aspect).addScaledVector(haut3, ny * demiH);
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
  let calme = 0; // jusqu'à quand les cartes gardent les ressorts doux du survol
  let attire = 0; // vitesse ajoutée pour amener la carte survolée au centre
  const ancre = { x: 0, y: 0 }; // où était la souris sur la carte survolée
  let ouverte = null;
  let tours = 0; // combien de cartes ont été ouvertes (deux cartes qui rentrent le font dans cet ordre)
  let temps = 0;
  // cx, cy : sa place dans la fenêtre (px) ; x, y : dans la toile, de −1 à 1, recalculés à chaque image (la toile défile)
  const pointeur = { cx: 0, cy: 0, x: 0, y: 0, dedans: false, fin: window.matchMedia('(hover: hover)').matches };
  const ndc = new Vector2();
  const glisse = { appui: false, actif: false, x0: 0, y0: 0, x: 0, t: 0, id: 0 };

  /** Un écart le long de la boucle, par le plus court. */
  const court = (x) => x - longueur * Math.round(x / longueur);
  const placeDe = (i) => ((((i * pas + decalage) % longueur) + longueur) % longueur) - longueur / 2;

  // Arrivée : quand la page arrive jusqu'à elles, les cartes se posent une à une sur le rail, de gauche à droite, en
  // venant d'un peu plus haut et d'un peu plus loin, et finissent de se tourner. D'ici là elles attendent, invisibles.
  // (Tout se passe dans la zone des cartes : la toile ne dépasse pas sur le film du premier écran.)
  let arrivees = false;
  let prete = false; // les matières sont assemblées (voir preparer) : les cartes n'arrivent pas avant, la page se figerait
  let premiere = 0; // instant où la première carte arrive
  function preparerArrivee() {
    for (const c of cartes) {
      c.fente = placeDe(c.i);
      c.angle = lacetRail(c.fente);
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
      c.depart = reduit || tout ? 0 : temps + 0.05 + rang * 0.06;
      c.x.poser(c.fente);
      c.y.poser(reduit || tout ? 0 : 0.42);
      c.z.poser(reduit || tout ? 0 : -0.7);
      c.lacet.poser(reduit || tout ? c.angle : c.angle - 0.5);
    });
  }

  function viser() {
    ndc.set(pointeur.x, pointeur.y);
    raycaster.setFromCamera(ndc, camera);
    const touche = raycaster.intersectObjects(cibles, false).find((t) => t.object.userData.carte.alpha.x > 0.5);
    return touche ? touche.object.userData.carte : null;
  }
  /** La carte à survoler : pas une carte qui regagne sa place, elle finit d'abord. */
  const viserSurvol = () => {
    const c = viser();
    return c?.sortie ? null : c;
  };

  function ouvrir(carte) {
    if (!carte || ouverte) return;
    lancerArrivee(true);
    ouverte = carte;
    survol = null;
    // la rangée s'arrête, même si elle filait vers l'endroit demandé par la manette
    vitesse = borner(voulu === null ? vitesse : elan, -2, 2);
    attire = 0;
    voulu = null;
    if (!carte.sortie) carte.forme = { lacet: carte.lacet.x, x: 0, z: carte.z.x };
    carte.sortie = true;
    carte.alignee = false;
    carte.tour = ++tours;
    // Dans l'alignement de ses voisines (un doigt, un clic de loin), elle coulisse dans son plan (voir TIROIR). Déjà
    // tournée vers le visiteur (la souris était dessus), elle finit de se tourner en venant tout droit, et ses voisines
    // s'écartent à mesure.
    const coulisse = carte.lacet.x > 0.85 * carte.angle;
    const sens = carte.lacet.x - 4 * DEG; // (un rien vers la gauche : elle s'éloigne de celle de droite au lieu de la longer)
    carte.parti = {
      x: carte.x.x,
      y: carte.y.x,
      z: carte.z.x,
      lacet: carte.lacet.x,
      coulisse,
      dx: coulisse ? -Math.cos(sens) : 0,
      dz: coulisse ? Math.sin(sens) : 1,
      libre: coulisse ? 1.5 : Math.max(0.4, DEVANT - carte.z.x), // la distance au bout de laquelle elle ne touche plus personne
      tourne: 0,
      va: 0,
    };
    canvas.style.cursor = '';
    surOuverture(carte.p, carte.i);
  }

  function fermer() {
    if (!ouverte) return;
    // refermée alors qu'elle sortait à peine : elle rentre par où elle est venue
    const c = ouverte;
    const a = c.angle;
    const recule = court(c.x.x - c.fente);
    const tire = -recule * Math.cos(a) + c.z.x * Math.sin(a);
    const decale = recule * Math.sin(a) + c.z.x * Math.cos(a);
    c.alignee = Math.abs(c.lacet.x - a) < 0.3 && Math.abs(decale) < 0.15 && tire > -0.05;
    c.tiroir.poser(c.alignee ? borner(tire / TIROIR, 0, 1) : 1);
    ouverte = null;
    surFermeture();
  }

  // --- Pointeur ----------------------------------------------------------------------------------------------
  function placer() {
    const sommet = fixe ? 0 : haut; // le haut de la toile dans la fenêtre
    pointeur.x = (pointeur.cx / W) * 2 - 1;
    pointeur.y = -(((pointeur.cy - sommet) / Hh) * 2 - 1);
  }
  function lire(e) {
    pointeur.cx = e.clientX;
    pointeur.cy = e.clientY;
    pointeur.dedans = true;
    situer();
    placer();
  }
  canvas.addEventListener('pointerdown', (e) => {
    lire(e);
    glisse.appui = true;
    glisse.actif = false;
    glisse.x0 = glisse.x = e.clientX;
    glisse.y0 = e.clientY;
    glisse.t = performance.now();
    glisse.id = e.pointerId;
    glisse.avant = vitesse;
  });
  canvas.addEventListener('pointermove', (e) => {
    lire(e);
    if (!glisse.appui || ouverte) return;
    // Il faut un geste franchement de côté. (Avant : 6 px de travers suffisaient ; en faisant défiler la page le doigt
    // sur les cartes, on donnait à la rangée un petit coup de côté, qu'elle rattrapait ensuite : les « petits
    // rollbacks au scroll », Maximilien, 2 janvier.)
    const ex = Math.abs(e.clientX - glisse.x0);
    const ey = Math.abs(e.clientY - glisse.y0);
    if (!glisse.actif && ex > (e.pointerType === 'mouse' ? 6 : 12) && ex > ey * 1.6) {
      glisse.actif = true;
      glisse.x = e.clientX; // (la rangée part d'ici, sans sauter du chemin déjà fait)
      glisse.t = performance.now();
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
    if (glisse.actif) {
      // le navigateur a repris le geste pour faire défiler la page : la rangée reprend l'allure qu'elle avait
      if (e.type === 'pointercancel') vitesse = glisse.avant;
      // lancée à contresens : elle ralentit, s'arrête, attend un peu, puis repart dans son sens, sans demi-tour brusque
      else if (vitesse * VITESSE < 0) reprise = Math.max(reprise === Infinity ? 0 : reprise, temps + 2.4);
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

  // --- Où en est la rangée -----------------------------------------------------------------------------------
  // La ligne sous les cartes (main.js) : u, de 0 à 1, dit où en est la boucle ; i, quelle carte est au milieu.
  // Le curseur va dans le même sens que les cartes : vers la droite quand la rangée glisse vers la droite.
  const milieuDe = (d) => (((Math.round((longueur / 2 - d) / pas) % N) + N) % N);
  const partDe = (d) => (((d / longueur) % 1) + 1) % 1;
  let annonce = '';
  function annoncer() {
    if (!surProgression) return;
    const u = partDe(tenue && voulu !== null ? voulu : decalage); // (la manette tenue reste sous le doigt)
    const cle = `${u.toFixed(4)}|${milieuDe(decalage)}`;
    if (cle === annonce) return;
    annonce = cle;
    surProgression(u, milieuDe(decalage));
  }
  /**
   * Amène la rangée là où le visiteur met le curseur de la ligne (u de 0 à 1), sans faire le tour par l'autre bout.
   * doux : un clic sur la ligne, les flèches du clavier ; sinon la rangée suit la manette de près.
   */
  let voulu = null; // où la rangée doit glisser, en avancée
  let elan = 0; // sa vitesse pendant ce temps
  let vivacite = MANETTE_DOUX;
  let tenue = false; // le visiteur tient la manette
  function glisser(u, doux = false) {
    const tour = Math.floor((voulu ?? decalage) / longueur);
    if (voulu === null) elan = vitesse + attire;
    voulu = (tour + borner(u, 0.002, 0.998)) * longueur; // (jamais tout au bout : on changerait de tour)
    vivacite = doux ? MANETTE_DOUX : MANETTE_VIF;
    vitesse = 0;
    attire = 0;
  }
  /** La manette est prise, ou lâchée. Tant qu'on la tient sans bouger, la rangée attend. */
  function tenir(oui) {
    tenue = oui;
    if (oui) reprise = Infinity;
    else reprise = temps + MANETTE_REPRISE;
  }

  // --- Une image -----------------------------------------------------------------------------------------------
  function avancer(dt) {
    // La page : où en est le défilement. Hors de l'écran, tout s'arrête : rien n'est calculé ni dessiné.
    // (fixée tant qu'une carte est ouverte ou n'est pas revenue devant sa place)
    fixer(!!ouverte || cartes.some((c) => c.sortie && !c.alignee));
    situer();
    if (!visible) return;
    temps += dt;
    placer();
    if (!arrivees && prete && defile > SEUIL_ARRIVEE) lancerArrivee();

    // Carte survolée (souris seulement). Elle vient au centre : elle s'écarte donc de la souris, et reste la carte
    // choisie tant que la souris ne s'en éloigne pas franchement (sinon la voisine qui passe dessous la remplacerait).
    const quitter = () => {
      survol = null;
      reprise = temps + REPRISE_DELAI;
    };
    // (pas quand la rangée file : elle s'arrêterait net sur une carte prise au hasard)
    const file = tenue || voulu !== null || Math.abs(vitesse) > SURVOL_ALLURE;
    if (pointeur.fin && pointeur.dedans && !ouverte && !glisse.actif && !file) {
      const c = viserSurvol();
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
      if (voulu === null) decalage += (vitesse + attire) * dt;
      else {
        // la ligne sous les cartes a demandé un endroit : la rangée y glisse, sans dépasser et sans à-coup
        const n = Math.max(1, Math.ceil(dt * 240));
        for (let k = 0; k < n; k++) {
          elan += (vivacite * vivacite * (voulu - decalage) - 2 * vivacite * elan) * (dt / n);
          elan = borner(elan, -MANETTE_MAX, MANETTE_MAX);
          decalage += elan * (dt / n);
        }
        vitesse = 0;
        if (!tenue) reprise = Math.max(reprise, temps + MANETTE_REPRISE);
        if (!tenue && Math.abs(voulu - decalage) < 0.004 && Math.abs(elan) < 0.05) voulu = null;
      }
    } else {
      attire = 0;
      voulu = null;
    }
    penche.cible = borner((vitesse - croisiere) * 0.11, PENCHE[0], PENCHE[1]);
    annoncer();

    const cible = ouverte ? poseDetail() : null;
    const xPointeur = pointeur.x * demiL;

    // Cibles de chaque carte
    // (la carte survolée se retourne en douceur quoi que fasse le visiteur ensuite : lancer la rangée, prendre la manette,
    // ouvrir une autre carte ; sinon ses voisines, qui lui faisaient place, se resserraient d'un coup)
    if (survol) calme = temps + CALME;
    const calmer = temps < calme;
    const recul = cartes.find((c) => !c.sortie && temps >= c.depart)?.z.x ?? 0; // où en est le reste de la rangée (z)
    for (const c of cartes) {
      adoucir(c, calmer && !c.sortie);
      const place = placeDe(c.i);
      // La rangée emporte ses cartes : toutes avancent ensemble, à la vitesse exacte de la rangée. (Chacune rattrapait
      // sa place avec son ressort : à grande vitesse elles prenaient plusieurs cartes de retard, et l'écran se vidait.)
      // Une carte sortie d'un côté rentre de l'autre du même coup, hors champ.
      // Celle qu'on ouvre suit encore la rangée, qui s'arrête, le temps d'en sortir.
      // (loin de sa place, une carte sortie ne change pas de bout : elle traverserait l'écran d'un coup)
      const pris = c.sortie && !c.alignee ? court(place - c.fente) : place - c.fente;
      if (c === ouverte) {
        c.x.x += pris * (1 - c.parti.va);
        c.parti.x += pris * (1 - c.parti.va);
      } else c.x.x += pris;
      c.fente = place;
      // (de même pour l'angle, qui change d'un bout à l'autre de la rangée)
      const angle = lacetRail(place);
      if (c !== ouverte) c.lacet.x += (angle - c.angle) * borner(c.lacet.x / c.angle, 0, 1);
      c.angle = angle;
      if (temps < c.depart) continue;

      if (c === ouverte) {
        // Elle sort d'abord de la rangée (voir TIROIR) ; une fois libre, elle se tourne et gagne sa place. Partir tout de
        // suite vers sa place la faisait passer à travers ses voisines.
        const { parti } = c;
        const fait = ((c.x.x - parti.x) * parti.dx + (c.z.x - parti.z) * parti.dz) / parti.libre;
        parti.tourne = Math.max(parti.tourne, parti.coulisse ? lisse(fait, 0.45, 1) : lisse(fait, 0, 0.6));
        parti.va = Math.max(parti.va, parti.coulisse ? lisse(fait, 0.6, 1.05) : lisse(fait, 0.8, 1.2));
        const t = parti.va;
        c.presence.cible = 1 - t; // (on lui garde sa place tant qu'elle n'en est pas sortie)
        c.x.cible = entre(parti.x + parti.dx * TIROIR, cible.x, t);
        c.y.cible = entre(parti.y, cible.y, t);
        c.z.cible = entre(parti.z + parti.dz * TIROIR, cible.z, t);
        // face au visiteur, elle suit un peu la souris (pas un doigt : elle resterait penchée vers le dernier endroit touché)
        const suivie = pointeur.fin && pointeur.dedans;
        c.lacet.cible = entre(parti.lacet, (suivie ? pointeur.x * 0.17 : 0) - 0.05, parti.tourne);
        c.tangage.cible = parti.tourne * (camera.rotation.x - (suivie ? pointeur.y * 0.1 : 0));
        c.echelle.cible = 1;
        c.alpha.cible = 1;
        c.rail.cible = 1 - t; // elle quitte le rail
      } else if (ouverte) {
        // les autres s'effacent, et reculent une fois qu'elle est sortie
        c.x.cible = place;
        c.y.cible = -0.3 * ouverte.parti.va;
        c.z.cible = -1.4 * ouverte.parti.va;
        c.lacet.cible = c.angle;
        c.tangage.cible = 0;
        c.echelle.cible = 0.94;
        c.alpha.cible = 0;
        if (c.sortie) c.alpha.x *= Math.exp(-dt * 12); // (elle revenait tout juste : elle laisse la place à la nouvelle)
        c.rail.cible = 1;
      } else {
        const survolee = c === survol;
        // près de la souris, les cartes se tournent un peu vers le visiteur et avancent, sans quitter leur hauteur
        // (éteint pendant un survol : des angles différents feraient se croiser les cartes)
        const proche = !survol && !c.sortie && pointeur.fin && pointeur.dedans ? Math.exp(-(((place - xPointeur) / 0.8) ** 2)) : 0;
        c.x.cible = place;
        c.y.cible = survolee ? 0.07 : 0;
        c.z.cible = survolee ? SURVOL_AVANCE : 0.14 * proche;
        c.rail.cible = 1;
        // survolée : face à la caméra, où qu'elle soit en chemin vers le centre
        const face = Math.atan2(camera.position.x - c.g.position.x, camera.position.z - c.g.position.z);
        c.lacet.cible = survolee ? face : c.angle - 13 * DEG * proche + penche.x;
        c.tangage.cible = survolee ? camera.rotation.x - pointeur.y * 0.05 : 0;
        c.echelle.cible = survolee ? SURVOL_ECHELLE : 1;
        c.alpha.cible = 1;
      }
      if (c.sortie && c !== ouverte) {
        // Elle revient de sa fiche par le même chemin : devant les autres jusqu'au bout de son tiroir, où elle se
        // tourne comme elles, puis elle rentre.
        const attend = !c.alignee && cartes.some((o) => o.sortie && o !== ouverte && o.tour < c.tour); // une autre rentre : chacune son tour
        // Sa place a pu passer d'un bout à l'autre de la rangée pendant ce temps : elle sort alors de l'écran par le plus
        // court, et change de bout une fois dehors.
        const but = c.alignee ? place : c.x.x + court(place - c.x.x);
        const angleLa = lacetRail(but);
        const t = c.tiroir.x * TIROIR;
        c.x.cible = but - t * Math.cos(angleLa);
        const cote = Math.abs(c.x.x - c.x.cible);
        c.z.cible += t * Math.sin(angleLa) + 0.4 * lisse(cote, 0.3, 1) + (attend ? 1 : 0); // (en chemin, bien devant les autres)
        const loin = Math.hypot(cote, c.z.x - c.z.cible);
        if (!c.alignee) {
          c.lacet.cible = attend ? 0 : entre(angleLa, 0, lisse(loin, 0.15, 0.6));
          if (!attend && loin < 0.12 && Math.abs(c.lacet.x - angleLa) < 0.15) {
            c.alignee = true;
            c.x.x += place - but;
            c.x.cible += place - but;
            c.lacet.x += c.angle - angleLa;
            c.lacet.cible = c.angle;
          }
        }
        // (elle attend que la rangée, qui avait reculé, soit revenue elle aussi)
        c.tiroir.cible = !c.alignee ? 1 : recul > -0.12 ? 0 : c.tiroir.x;
        c.presence.cible = c.alignee ? 1 : 0;
        if (c.alignee && c.tiroir.x < 0.004 && c.presence.x > 0.99 && loin < 0.02) c.sortie = false;
      }
    }

    for (const c of cartes) {
      c.clarte.cible = !ouverte && survol && c !== survol ? SURVOL_ATTENUEE : 1;
      c.mate.cible = c === ouverte || c === survol ? 1 : 0;
    }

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
        c.mate.pas(h);
        c.rail.pas(h);
        c.presence.pas(h);
        c.tiroir.pas(h);
      }
    }

    // Chaque carte garde sa place : ses voisines s'écartent quand elle pivote, à l'aller comme au retour
    ecarter(cartes.filter((c) => temps >= c.depart).sort((a, b) => a.fente - b.fente), (c) => {
      if (c.sortie) {
        // Une carte qui sort ou qui rentre compte pour la forme qu'elle a vraiment ; une fois devant les autres, pour
        // celle qu'elle aura à sa place (et sa présence est nulle).
        const f = c.forme;
        const dedans = c === ouverte || c.alignee;
        const vers = c === ouverte ? 1 : 1 - Math.exp(-dt * 20);
        f.x += ((dedans ? court(c.x.x - c.fente) : 0) - f.x) * vers;
        f.z += ((dedans ? Math.min(c.z.x, c === ouverte && !c.parti.coulisse ? 0.9 : Infinity) : 0) - f.z) * vers;
        f.lacet += ((dedans ? Math.max(0, c.lacet.x) : c.angle) - f.lacet) * vers;
      }
      const { lacet, z } = c.sortie ? c.forme : { lacet: c.lacet.x, z: c.z.x };
      const x = c.sortie ? c.fente + c.forme.x : c.x.x;
      const surRail = x + c.ecart;
      const r = c.sortie ? 1 : borner(c.rail.x, 0, 1);
      return {
        x,
        y: (c.sortie ? 0 : c.y.x) + r * railY(surRail),
        z: z + r * railZ(surRail),
        a: lacet,
        p: borner(lacet / c.angle, 0, 1) * railPente(surRail),
        w: (LARGEUR / 2) * c.echelle.x,
        h: (HAUTEUR / 2) * c.echelle.x,
        presence: borner(c.presence.x, 0, 1),
      };
    });
    // une carte qu'on ouvre suit l'écart de ses voisines le temps de sortir, puis s'en détache ; elle le reprend en revenant
    for (const c of cartes) {
      // (quoi qu'il arrive, l'écart change vite mais ne saute pas)
      c.ecart = c.ecartVu = c.ecartVu + borner(c.ecart - c.ecartVu, -8 * dt, 8 * dt);
      if (!c.sortie) continue;
      const suit = c === ouverte ? Math.min(c.suit, 1 - c.parti.va) : c.suit + (1 - c.suit) * (1 - Math.exp(-dt * 12));
      c.x.x += c.ecart * (c.suit - suit); // (sans que cela la déplace)
      c.suit = suit;
      c.ecart *= suit;
    }

    // Poses : sur le rail, la hauteur, l'avancée et l'inclinaison d'une carte viennent de sa place le long du tracé
    for (const c of cartes) {
      const a = borner(c.alpha.x, 0, 1);
      const r = borner(c.rail.x, 0, 1);
      const x = c.x.x + c.ecart;
      // d'aplomb sur le rail tant qu'elle est dans la rangée ; droite dès qu'elle se tourne vers le visiteur
      const aplomb = r * borner(c.lacet.x / c.angle, 0, 1);
      c.g.position.set(x, c.y.x + r * railY(x), c.z.x + r * railZ(x));
      c.g.rotation.set(c.tangage.x, c.lacet.x, aplomb * railPente(x));
      c.g.scale.setScalar(c.echelle.x);
      c.g.visible = a > 0.004;
      // son double dans le sol la suit, et s'efface quand elle sort de la rangée : elle n'est plus au-dessus du sol
      const ar = a * borner(c.presence.x, 0, 1);
      c.reflet.visible = ar > 0.004;
      if (c.reflet.visible) {
        c.reflet.position.copy(c.g.position);
        c.reflet.rotation.copy(c.g.rotation);
        c.reflet.scale.copy(c.g.scale);
      }
      for (const [k, m] of c.mats.entries()) {
        const opacite = k < 3 ? a : ar; // (les trois dernières sont celles du reflet)
        m.opacity = opacite;
        m.color.copy(m.userData.couleur).multiplyScalar(c.clarte.x);
        m.emissiveIntensity = m.userData.eclat * c.clarte.x;
        m.transparent = opacite < 0.995; // (la matière reste la même : voir MELANGE)
      }
      // choisie : plus de vernis, plus de reflet, plus de lumière qui s'ajoute à l'image ; il reste les couleurs du site
      const [face, , corps] = c.mats;
      const mate = borner(c.mate.x, 0, 1);
      face.color.multiplyScalar(1 - mate);
      face.emissiveIntensity = entre(face.userData.eclat, 1, mate) * c.clarte.x;
      face.specularIntensity = FACE.specularIntensity * (1 - mate);
      face.envMapIntensity = FACE.envMapIntensity * (1 - mate);
      face.clearcoat = Math.max(0.001, FACE.clearcoat * (1 - mate)); // (jamais 0 : three.js assemblerait une autre matière)
      corps.roughness = entre(TRANCHE.roughness, TRANCHE.mate, mate);
      corps.color.multiplyScalar(entre(1, TRANCHE.sombre, mate));
    }
    // 1. Le reflet : les doubles renversés sous le sol, dessinés à part
    const reflet = cartes.some((c) => c.reflet.visible);
    if (reflet) {
      camera.layers.set(PLAN_REFLET);
      renderer.setRenderTarget(cibleReflet);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      // la ligne du sol à l'écran, sous le milieu de la rangée
      auSol.set(0, SOL, 0).project(camera);
      matReflet.uniforms.uSol.value = auSol.y * 0.5 + 0.5;
    }
    // 2. L'image : le reflet d'abord, puis les cartes
    renderer.clear();
    if (reflet) renderer.render(sceneReflet, camera);
    camera.layers.set(0);
    renderer.render(scene, camera);
  }

  // --- Préparation ------------------------------------------------------------------------------------------------
  // Tant que le visiteur regarde le film du premier écran, tout ce que la carte graphique devra dessiner est préparé,
  // à petits pas et sans bloquer la page : les matières des cartes (pour l'écran et pour le reflet) et celle qui pose le
  // reflet sur la toile. Chacune est dessinée une première fois, sur un seul point : le premier dessin coûte autant que
  // l'assemblage. Sans cela la page se figeait à l'arrivée des cartes, puis quand elles devenaient opaques (mesuré le
  // 30 décembre, puce Qualcomm sous Windows).
  async function preparer() {
    // Le décor qui se reflète : en plein sur le métal des tranches, à peine sur les faces (voir matFace). S'il ne vient
    // pas, les cartes se passent de reflet.
    const decor = await chargerDecor('/accueil/decor-cartes.bin').catch(() => null);
    if (decor) {
      renderer.initTexture(decor);
      scene.environment = decor;
      for (const c of cartes) c.mats[0].envMap = decor;
    }
    const essais = [new Group(), new Group()]; // pour l'écran, pour le reflet
    cartes[0].mats.forEach((m, k) => {
      const copie = m.clone(); // gardée : c'est elle qui retient la matière assemblée jusqu'à ce qu'une carte s'en serve
      essais[k < 3 ? 0 : 1].add(new Mesh(k % 3 === 2 ? geoCorps : geoFace, copie));
    });
    await chauffer(renderer, essais[0], camera, { dans: scene });
    await chauffer(renderer, essais[1], camera, { dans: scene, cibles: [cibleReflet] });
    await chauffer(renderer, sceneReflet, camera);
    const tantQue = () => !arrivees; // (une fiche ouverte entre-temps fait venir les cartes tout de suite)
    await premierDessin(renderer, essais[1], camera, { dans: scene, cible: cibleReflet, tantQue });
    await premierDessin(renderer, essais[0], camera, { dans: scene, tantQue });
    await premierDessin(renderer, plein, camera, { dans: sceneReflet, tantQue });
  }

  // --- Boucle ---------------------------------------------------------------------------------------------------
  let dernier = 0;
  let enMarche = true;
  // Un appareil qui peine (moins de 45 images par seconde sur soixante images de suite) : la scène est dessinée avec
  // moins de pixels, par paliers, jusqu'à 1,2 pixel par point d'écran. Si un palier n'apporte rien (un téléphone en
  // économie d'énergie plafonne à 30 images par seconde quoi qu'on fasse), on revient en arrière et on n'y touche plus.
  const mesure = { active: true, n: 0, somme: 0, avant: 0, ratioAvant: 1 };
  function ajuster(duree) {
    // (pas avant l'arrivée des cartes : les images lentes du chargement feraient baisser la netteté pour rien)
    if (!mesure.active || !visible || !arrivees || duree > 0.1) return;
    mesure.somme += duree;
    if (++mesure.n < 60) return;
    const moyenne = mesure.somme / mesure.n;
    mesure.n = mesure.somme = 0;
    const plancher = Math.min(1, (LEGER ? 1.25 : 1.2) / Math.min(window.devicePixelRatio || 1, 2));
    if (mesure.avant) {
      if (moyenne > mesure.avant * 0.9) {
        ratio = mesure.ratioAvant;
        mesure.active = false;
        cadrer();
      }
      mesure.avant = 0;
    } else if (moyenne > 1 / 45 && ratio > plancher + 0.01) {
      mesure.avant = moyenne;
      mesure.ratioAvant = ratio;
      ratio = Math.max(plancher, ratio * 0.8);
      cadrer();
    }
  }
  function image(t) {
    if (!enMarche) return;
    const duree = (t - dernier) / 1000 || 0.016;
    dernier = t;
    avancer(Math.min(0.05, duree));
    ajuster(duree);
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
  const pretes = () => {
    if (prete) return;
    prete = true;
    surPrete();
  };
  preparer().then(pretes, pretes);
  setTimeout(pretes, 6000); // quoi qu'il arrive, les cartes finissent par venir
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
    glisser,
    tenir,
    /** u (de 0 à 1) où la carte i est au milieu : la place de son cran sur la ligne. */
    cran: (i) => partDe(longueur / 2 - i * pas),
    nombre: N,
    /** Pour les contrôles (scripts/carrousel-controle.mjs) : où est chaque carte, et la demi-largeur visible. */
    poses: () => ({ demiL, pas, cartes: cartes.map((c) => ({ i: c.i, sortie: c.sortie, ecart: c.ecart, lacet: c.lacet.x / DEG, angle: c.angle / DEG, alpha: c.g.visible ? c.alpha.x : 0, m: c.g.updateMatrixWorld() ?? [...c.g.matrixWorld.elements], ecran: c.g.position.clone().project(camera).toArray() })) }),
    etat: () => ({ ouverte: ouverte?.i ?? -1, survol: survol?.i ?? -1, decalage, vitesse, defile, fixe, visible, ratio, prete, programmes: renderer.info.programs.length }),
  };
}
