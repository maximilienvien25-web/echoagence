// La page d'une marque de smoothies (inventée pour la démonstration) : un gobelet en 3D au milieu, le nom du
// parfum en très grand derrière lui, ses fruits qui flottent autour, et un fond de la couleur du parfum.
// Les flèches (ou le défilement) changent de parfum ; on peut faire tourner le gobelet à la main.
//
// Tout est fabriqué ici, sans modèle extérieur, sauf les bananes (scan Poly Haven, domaine public).
import {
  Box3,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { borner, hasard, lisse, melange, plage, sortieDouce, suivre } from '../outils.js';
import { LUMIERE, modele } from '../outils3d.js';

const PARFUMS = [
  { id: 'fraise', mot: 'FRAISE', nom: 'Fraise', fond: '#ff6f9c', ton: '#f24a80', liquide: '#e2376a', texte: 'Fraises gariguettes, lait d’avoine, une pointe de vanille.', prix: '5,20 €' },
  { id: 'banane', mot: 'BANANE', nom: 'Banane', fond: '#ffd02e', ton: '#f4b300', liquide: '#f8eab4', texte: 'Bananes bien mûres, beurre de cacahuète, lait entier.', prix: '4,90 €' },
  { id: 'myrtille', mot: 'MYRTILLE', nom: 'Myrtille', fond: '#8f7bff', ton: '#735cf0', liquide: '#5a2a8c', texte: 'Myrtilles sauvages, yaourt grec, miel de fleurs.', prix: '5,40 €' },
  { id: 'kiwi', mot: 'KIWI', nom: 'Kiwi', fond: '#b4e04a', ton: '#93c62a', liquide: '#6aa82a', texte: 'Kiwis, pomme verte, épinards, citron pressé.', prix: '5,20 €' },
];
const TAU = Math.PI * 2;

// --- Géométries --------------------------------------------------------------------------------------------
/** Peint toute une géométrie d'une couleur (et la prépare à être soudée à d'autres). */
function peindre(geo, couleur, variation = 0, alea = Math.random) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  const n = g.attributes.position.count;
  const c = new Float32Array(n * 3);
  const col = new Color(couleur);
  for (let i = 0; i < n; i++) {
    const v = 1 + (alea() - 0.5) * variation;
    c[i * 3] = col.r * v;
    c[i * 3 + 1] = col.g * v;
    c[i * 3 + 2] = col.b * v;
  }
  g.setAttribute('color', new Float32BufferAttribute(c, 3));
  return g;
}

function fraise(alea) {
  const profil = [
    [0, -0.5], [0.1, -0.45], [0.22, -0.31], [0.32, -0.12], [0.38, 0.08], [0.39, 0.24], [0.34, 0.38], [0.22, 0.46], [0, 0.47],
  ].map(([r, y]) => new Vector2(r, y));
  const corps = new LatheGeometry(profil, 28);
  corps.computeVertexNormals();
  const morceaux = [peindre(corps, '#d81e36')];
  // les akènes : de petites graines claires, un peu enfoncées
  const graine = new IcosahedronGeometry(0.019, 0);
  for (let i = 0; i < 80; i++) {
    const k = 1 + alea() * 5.6; // le long du profil
    const a = profil[Math.floor(k)];
    const b = profil[Math.min(profil.length - 1, Math.floor(k) + 1)];
    const f = k % 1;
    const r = melange(a.x, b.x, f) - 0.004;
    const y = melange(a.y, b.y, f);
    const ang = alea() * TAU;
    const g = graine.clone();
    g.scale(0.8, 1.5, 0.8);
    g.translate(Math.cos(ang) * r, y, Math.sin(ang) * r);
    morceaux.push(peindre(g, '#f2cf6a'));
  }
  // la collerette et la queue
  for (let i = 0; i < 7; i++) {
    const f = new ConeGeometry(0.075, 0.3, 4, 1);
    f.scale(1, 1, 0.25);
    f.rotateZ(-1.25 + (alea() - 0.5) * 0.3);
    f.translate(0.14, 0.47, 0);
    f.rotateY((i / 7) * TAU + alea() * 0.3);
    morceaux.push(peindre(f, '#3f8f2c', 0.15, alea));
  }
  const queue = new CylinderGeometry(0.014, 0.02, 0.16, 6);
  queue.translate(0, 0.55, 0);
  morceaux.push(peindre(queue, '#5a8f2c'));
  return mergeGeometries(morceaux);
}

function myrtille(alea) {
  const corps = new SphereGeometry(0.2, 28, 20);
  corps.scale(1, 0.9, 1);
  const morceaux = [peindre(corps, '#3a3f93')];
  const couronne = new TorusGeometry(0.058, 0.02, 6, 10);
  couronne.rotateX(Math.PI / 2);
  couronne.translate(0, 0.168, 0);
  morceaux.push(peindre(couronne, '#1c1e52'));
  const creux = new CylinderGeometry(0.05, 0.05, 0.012, 10);
  creux.translate(0, 0.166, 0);
  morceaux.push(peindre(creux, '#14153c'));
  return mergeGeometries(morceaux);
}

/** La tranche de kiwi et la rondelle de banane : un dessin plaqué sur les deux faces d'un petit cylindre. */
function dessinKiwi() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const d = g.createRadialGradient(256, 256, 20, 256, 256, 256);
  d.addColorStop(0, '#f4f6d8');
  d.addColorStop(0.16, '#e6f0a8');
  d.addColorStop(0.3, '#b6dd4f');
  d.addColorStop(0.78, '#7fc02c');
  d.addColorStop(0.95, '#5c9a1f');
  d.addColorStop(1, '#6b4a22');
  g.fillStyle = d;
  g.fillRect(0, 0, 512, 512);
  g.translate(256, 256);
  // les rayons clairs
  for (let i = 0; i < 56; i++) {
    g.rotate(TAU / 56);
    g.fillStyle = `rgb(240 250 190 / ${0.16 + 0.12 * (i % 3)})`;
    g.beginPath();
    g.moveTo(40, 0);
    g.lineTo(215, -3);
    g.lineTo(215, 3);
    g.fill();
  }
  // les pépins
  for (let i = 0; i < 42; i++) {
    g.rotate(TAU / 42);
    g.fillStyle = '#16130c';
    g.beginPath();
    g.ellipse(74 + (i % 3) * 13, 0, 8, 3.6, 0, 0, TAU);
    g.fill();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function dessinBanane() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const d = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  d.addColorStop(0, '#f3e3b0');
  d.addColorStop(0.7, '#f8ecc4');
  d.addColorStop(0.93, '#f3e2a4');
  d.addColorStop(1, '#e7c95a');
  g.fillStyle = d;
  g.fillRect(0, 0, 256, 256);
  g.translate(128, 128);
  g.strokeStyle = 'rgb(160 120 50 / 0.35)';
  g.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    g.rotate(TAU / 3);
    g.beginPath();
    g.moveTo(6, 0);
    g.quadraticCurveTo(26, 8, 44, 0);
    g.stroke();
    g.fillStyle = 'rgb(90 60 20 / 0.5)';
    g.beginPath();
    g.arc(22, 5, 3, 0, TAU);
    g.fill();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** L'inscription sur le gobelet. */
function dessinMarque() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 420;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.font = "800 250px 'Bricolage Grotesque', sans-serif";
  g.letterSpacing = '-10px';
  g.fillText('pulpe', 512, 250);
  g.font = "600 44px 'Bricolage Grotesque', sans-serif";
  g.letterSpacing = '3px';
  g.fillText('fruits pressés du matin', 512, 345);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function ombre() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const d = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  d.addColorStop(0, 'rgb(0 0 0 / 0.42)');
  d.addColorStop(0.5, 'rgb(0 0 0 / 0.16)');
  d.addColorStop(1, 'rgb(0 0 0 / 0)');
  g.fillStyle = d;
  g.fillRect(0, 0, 256, 256);
  return new CanvasTexture(c);
}

export function smoothies(ctx) {
  const fond = ctx.el('.smoothies-fond');
  const couleur = ctx.el('.smoothies__couleur');
  const couleurNeuve = ctx.el('.smoothies__couleur--neuve');
  const boiteMot = ctx.el('.smoothies__mot');
  const page = ctx.el('.smoothies');
  const fiche = ctx.el('.smoothies__fiche');
  const elNom = ctx.el('.smoothies__nom');
  const elTexte = ctx.el('.smoothies__desc');
  const elPrix = ctx.el('.smoothies__prix');
  const elNum = ctx.el('.smoothies__num');
  const elPanier = ctx.el('.smoothies__panier b');
  const alea = hasard(5);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 60);
  const soleil = new DirectionalLight(0xffffff, 2.6);
  soleil.position.set(3, 5, 6);
  const contre = new DirectionalLight(0xffffff, 1.2);
  contre.position.set(-5, 2, -4);
  scene.add(soleil, contre);

  // --- Le gobelet ---------------------------------------------------------------------------------------------
  const gobelet = new Group();
  const pivot = new Group(); // tourne sur lui-même
  gobelet.add(pivot);
  scene.add(gobelet);
  const BAS = -1.25;
  const HAUT = 1.05;
  const rayon = (y) => melange(0.6, 0.86, (y - BAS) / (HAUT - BAS));
  const liquide = new MeshPhysicalMaterial({ color: PARFUMS[0].liquide, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4, vertexColors: true });
  const blanc = new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.28, clearcoat: 0.6 });
  // le plastique transparent : on n'ajoute que ses reflets par-dessus ce qu'il y a derrière
  const verre = new MeshPhysicalMaterial({ color: 0x000000, roughness: 0.05, envMapIntensity: 1.15, clearcoat: 1, clearcoatRoughness: 0.03, side: DoubleSide, ...LUMIERE });
  const voile = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, depthWrite: false });
  let marque = null;
  let gouttes = null;
  const groupes = []; // les fruits de chaque parfum

  function construire() {
    scene.environment = ctx.environnement();
    // le smoothie : un peu plus clair en haut, avec une mousse bombée
    const NIVEAU = 0.78;
    const pl = [new Vector2(0, BAS + 0.05), new Vector2(rayon(BAS) - 0.07, BAS + 0.05), new Vector2(rayon(BAS + 0.05) - 0.035, BAS + 0.09)];
    for (let i = 1; i <= 8; i++) {
      const y = melange(BAS + 0.09, NIVEAU, i / 8);
      pl.push(new Vector2(rayon(y) - 0.035, y));
    }
    pl.push(new Vector2(rayon(NIVEAU) - 0.1, NIVEAU + 0.05), new Vector2(rayon(NIVEAU) * 0.5, NIVEAU + 0.085), new Vector2(0, NIVEAU + 0.095));
    const gl = new LatheGeometry(pl, 64);
    gl.computeVertexNormals();
    const pos = gl.attributes.position;
    const teinte = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const v = melange(0.82, 1.12, plage(pos.getY(i), BAS, NIVEAU)) + (pos.getY(i) > NIVEAU ? 0.14 : 0);
      teinte.set([v, v, v], i * 3);
    }
    gl.setAttribute('color', new Float32BufferAttribute(teinte, 3));
    pivot.add(new Mesh(gl, liquide));

    // la paroi
    const pv = [new Vector2(0, BAS), new Vector2(rayon(BAS) - 0.04, BAS), new Vector2(rayon(BAS), BAS + 0.04), new Vector2(rayon(HAUT), HAUT), new Vector2(rayon(HAUT) + 0.03, HAUT + 0.02), new Vector2(rayon(HAUT) + 0.03, HAUT + 0.06)];
    const gv = new LatheGeometry(pv, 72);
    gv.computeVertexNormals();
    const paroi = new Mesh(gv, verre);
    paroi.renderOrder = 3;
    pivot.add(paroi);
    const paroiVoile = new Mesh(gv, voile);
    paroiVoile.renderOrder = 2;
    pivot.add(paroiVoile);

    // le couvercle bombé, son bord, la paille
    const dome = new SphereGeometry(rayon(HAUT) + 0.02, 56, 20, 0, TAU, 0, Math.PI / 2);
    dome.scale(1, 0.6, 1);
    dome.translate(0, HAUT + 0.05, 0);
    const d1 = new Mesh(dome, verre);
    d1.renderOrder = 3;
    const d2 = new Mesh(dome, voile);
    d2.renderOrder = 2;
    const bord = new Mesh(new TorusGeometry(rayon(HAUT) + 0.03, 0.035, 12, 72), blanc);
    bord.rotation.x = Math.PI / 2;
    bord.position.y = HAUT + 0.05;
    const paille = new Mesh(new CylinderGeometry(0.07, 0.07, 3, 20), blanc);
    paille.position.set(0.16, 0.72, 0.05);
    paille.rotation.z = -0.13;
    pivot.add(d1, d2, bord, paille);

    // l'inscription, sur le devant
    const y0 = -0.62;
    const y1 = 0.3;
    const gm = new CylinderGeometry(rayon(y1) + 0.006, rayon(y0) + 0.006, y1 - y0, 48, 1, true, -1.05, 2.1);
    marque = new Mesh(gm, new MeshBasicMaterial({ map: dessinMarque(), transparent: true, depthWrite: false, toneMapped: false }));
    marque.position.y = (y0 + y1) / 2;
    marque.renderOrder = 1;
    const dos = marque.clone();
    dos.rotation.y = Math.PI;
    pivot.add(marque, dos);

    // la buée : de petites gouttes sur la paroi
    const NB = 150;
    gouttes = new InstancedMesh(new SphereGeometry(1, 10, 8), new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.34, envMapIntensity: 2, depthWrite: false }), NB);
    const o = new Object3D();
    for (let i = 0; i < NB; i++) {
      const y = melange(BAS + 0.15, 0.72, alea());
      const a = alea() * TAU;
      const r = rayon(y) + 0.002;
      const s = 0.008 + 0.022 * alea() ** 2.2;
      o.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      o.scale.set(s, s * (1 + alea() * 0.8), s * 0.55);
      o.rotation.set(0, a, 0);
      o.updateMatrix();
      gouttes.setMatrixAt(i, o.matrix);
    }
    gouttes.renderOrder = 4;
    pivot.add(gouttes);

    // l'ombre, au sol
    const sol = new Mesh(new PlaneGeometry(3.4, 3.4), new MeshBasicMaterial({ map: ombre(), transparent: true, depthWrite: false, toneMapped: false }));
    sol.rotation.x = -Math.PI / 2;
    sol.position.y = BAS - 0.42;
    sol.scale.set(1, 0.55, 1);
    gobelet.add(sol);
  }

  // --- Les fruits ----------------------------------------------------------------------------------------------
  /** Répartit les morceaux d'un parfum autour du gobelet, jamais devant lui. */
  function semer(maillages, nombre, tailles) {
    const g = new Group();
    g.userData = { morceaux: [], presence: 0, cible: 0 };
    for (let i = 0; i < nombre; i++) {
      const m = maillages[i % maillages.length].clone();
      const a = ((i + alea() * 0.7) / nombre) * TAU;
      const r = 1.75 + alea() * 1.9;
      let x = Math.cos(a) * r;
      const z = Math.sin(a) * r * 0.75;
      if (Math.abs(x) < 1.35) x = Math.sign(x || 1) * (1.35 + alea() * 0.5);
      let y = (alea() - 0.5) * 3.5;
      if (x < 0 && y < -0.2) y = -0.2 + alea() * 1.9; // le bas à gauche est pris par la fiche du parfum
      const but = new Vector3(x, y, z);
      const taille = melange(tailles[0], tailles[1], alea()) * (1 + z * 0.04);
      const axe = new Vector3(alea() - 0.5, alea() - 0.5, alea() - 0.5).normalize();
      m.quaternion.setFromAxisAngle(axe, alea() * TAU);
      g.userData.morceaux.push({ m, but, taille, axe, depart: m.quaternion.clone(), retard: alea() * 0.45, phase: alea() * TAU, allure: 0.25 + alea() * 0.5 });
      m.scale.setScalar(0);
      g.add(m);
    }
    g.visible = false;
    scene.add(g);
    return g;
  }

  async function charger() {
    await document.fonts.load("800 100px 'Bricolage Grotesque'");
    construire();
    const peau = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 });
    const mate = new MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
    groupes[0] = semer([new Mesh(fraise(alea), peau), new Mesh(fraise(alea), peau)], 13, [0.55, 1.15]);
    groupes[2] = semer([new Mesh(myrtille(alea), mate)], 24, [0.6, 1.5]);
    const kiwi = new CylinderGeometry(0.42, 0.42, 0.085, 44);
    const faceKiwi = new MeshStandardMaterial({ map: dessinKiwi(), roughness: 0.45 });
    const peauKiwi = new MeshStandardMaterial({ color: '#6f5427', roughness: 0.9 });
    groupes[3] = semer([new Mesh(kiwi, [peauKiwi, faceKiwi, faceKiwi])], 12, [0.55, 1.3]);
    // bananes : les quatre bananes du scan, et des rondelles
    const rondelle = new CylinderGeometry(0.21, 0.2, 0.075, 28);
    const faceBanane = new MeshStandardMaterial({ map: dessinBanane(), roughness: 0.6 });
    const bordBanane = new MeshStandardMaterial({ color: '#f1dc9a', roughness: 0.7 });
    const pieces = [new Mesh(rondelle, [bordBanane, faceBanane, faceBanane])];
    try {
      const scan = await modele('/experience/modeles/bananes.glb');
      scan.updateMatrixWorld(true);
      scan.traverse((o) => {
        if (o.isMesh && /bananas_[abcd]$/.test(o.name)) {
          // la banane garde sa place d'origine dans le scan : on la ramène au centre d'une boîte, agrandie
          const centre = new Box3().setFromObject(o).getCenter(new Vector3());
          const b = new Mesh(o.geometry, o.material);
          b.matrixAutoUpdate = false;
          b.matrix.makeScale(7.5, 7.5, 7.5).multiply(m4.makeTranslation(-centre.x, -centre.y, -centre.z)).multiply(o.matrixWorld);
          pieces.push(new Group().add(b));
        }
      });
    } catch (e) {
      console.warn('bananes', e);
    }
    groupes[1] = semer(pieces.length > 1 ? [pieces[1], pieces[0], pieces[2] ?? pieces[0], pieces[0], pieces[3] ?? pieces[0], pieces[0], pieces[4] ?? pieces[0]] : pieces, 12, [0.75, 1.15]);
    ecrire(0, 0, true);
  }

  // --- Changement de parfum ------------------------------------------------------------------------------------
  let parfum = 0;
  let decalage = 0; // ce que les flèches ajoutent au parfum donné par le défilement
  let parDefilement = 0;
  let lacet = 0;
  let lacetCible = 0;
  const teinte = new Color(PARFUMS[0].liquide);
  const teinteCible = new Color(PARFUMS[0].liquide);
  let mots = [...boiteMot.children];
  let horloge = 0;

  function ajusterMot(el) {
    // le mot occupe presque toute la largeur, sans dépasser la moitié de la hauteur
    el.style.fontSize = '100px';
    const l = el.scrollWidth || 1;
    const { l: L, h: H } = ctx.taille;
    el.style.fontSize = `${Math.min((L * 0.94 * 100) / l, H * 0.56).toFixed(1)}px`;
  }

  function ecrire(i, sens, direct = false) {
    const p = PARFUMS[i];
    // le mot : l'ancien sort par le haut (ou le bas), le nouveau arrive en face
    const [ancien, neuf] = mots;
    neuf.replaceChildren(
      ...[...p.mot].map((lettre, k) => {
        const s = document.createElement('span');
        s.className = 'l';
        s.style.setProperty('--i', k);
        const b = document.createElement('b');
        b.textContent = lettre;
        s.append(b);
        return s;
      }),
    );
    neuf.style.color = p.ton;
    ajusterMot(neuf);
    neuf.classList.add('sans-transition');
    neuf.dataset.etat = sens >= 0 ? 'dessous' : 'dessus';
    void neuf.offsetWidth;
    neuf.classList.remove('sans-transition');
    neuf.dataset.etat = visible ? 'dedans' : 'dessous';
    ancien.dataset.etat = sens >= 0 ? 'dessus' : 'dessous';
    mots = [neuf, ancien];

    // la couleur : un disque qui s'ouvre depuis la flèche cliquée
    if (direct) {
      couleur.style.background = p.fond;
    } else {
      clearTimeout(horloge);
      couleur.style.background = couleurNeuve.style.background || couleur.style.background;
      couleurNeuve.classList.add('sans-transition');
      couleurNeuve.style.clipPath = `circle(0% at ${sens >= 0 ? 92 : 8}% 50%)`;
      couleurNeuve.style.background = p.fond;
      void couleurNeuve.offsetWidth;
      couleurNeuve.classList.remove('sans-transition');
      couleurNeuve.style.clipPath = `circle(150% at ${sens >= 0 ? 92 : 8}% 50%)`;
      horloge = setTimeout(() => (couleur.style.background = p.fond), 1000);
    }

    // la fiche
    fiche.classList.add('change');
    setTimeout(
      () => {
        elNom.textContent = p.nom;
        elTexte.textContent = p.texte;
        elPrix.textContent = p.prix;
        elNum.textContent = `${i + 1} / ${PARFUMS.length}`;
        fiche.classList.remove('change');
      },
      direct ? 0 : 260,
    );

    teinteCible.set(p.liquide);
    if (!direct) lacetCible += TAU * (sens >= 0 ? 1 : -1);
    groupes.forEach((g, k) => g && (g.userData.cible = k === i ? 1 : 0));
    parfum = i;
  }

  function changer(sens) {
    decalage += sens;
    viser();
  }
  function viser() {
    const n = PARFUMS.length;
    const i = (((parDefilement + decalage) % n) + n) % n;
    if (i !== parfum) {
      const d = (i - parfum + n) % n;
      ecrire(i, d <= n / 2 ? 1 : -1);
    }
  }
  ctx.el('.smoothies__fleche--g').addEventListener('click', () => changer(-1));
  ctx.el('.smoothies__fleche--d').addEventListener('click', () => changer(1));
  ctx.el('.smoothies__ajout').addEventListener('click', () => {
    elPanier.textContent = String(+elPanier.textContent + 1);
    elPanier.parentElement.classList.remove('saute');
    void elPanier.offsetWidth;
    elPanier.parentElement.classList.add('saute');
  });

  // faire tourner le gobelet à la main
  let prise = null;
  window.addEventListener('pointerdown', (e) => {
    if (!actif || e.target.closest('button, a')) return;
    prise = { x: e.clientX, lacet: lacetCible };
    ctx.racine.classList.add('prise');
  });
  window.addEventListener('pointermove', (e) => {
    if (prise) lacetCible = prise.lacet + (e.clientX - prise.x) * 0.012;
  });
  const lacher = () => {
    prise = null;
    ctx.racine.classList.remove('prise');
  };
  window.addEventListener('pointerup', lacher);
  window.addEventListener('pointercancel', lacher);

  // --- Image par image ---------------------------------------------------------------------------------------
  let actif = false;
  let visible = false;
  let recul = 8;
  let etale = 1;
  const q = new Quaternion();
  const m4 = new Matrix4();

  function redim() {
    const { aspect } = ctx.taille;
    camera.aspect = aspect;
    // écran étroit : on recule pour garder le gobelet et ses fruits dans le cadre
    recul = aspect < 0.8 ? 8.6 / Math.max(0.45, aspect * 1.25) : 8;
    etale = borner(aspect * 0.72, 0.42, 1.45);
    camera.position.set(0, 0.1, recul);
    camera.lookAt(0, aspect < 0.8 ? 0.35 : 0, 0);
    camera.updateProjectionMatrix();
    mots.forEach(ajusterMot);
  }

  function maj(t) {
    const dt = ctx.dt;
    const s = ctx.souris;
    // arrivée : le rose s'ouvre en disque depuis le centre, le gobelet monte
    const ouverture = lisse(t, 0, 0.1);
    fond.style.clipPath = ouverture >= 1 ? '' : `circle(${(ouverture * 130).toFixed(2)}vmax at 50% 55%)`;
    const dedans = t > 0.055 && t < 0.93;
    if (dedans !== visible) {
      visible = dedans;
      mots[0].dataset.etat = visible ? 'dedans' : 'dessus';
      page.classList.toggle('visible', visible);
    }
    // le défilement fait avancer les parfums
    const pd = Math.min(PARFUMS.length - 1, Math.floor(plage(t, 0.2, 0.9) * PARFUMS.length));
    if (pd !== parDefilement) {
      parDefilement = pd;
      viser();
    }

    const entree = sortieDouce(plage(t, 0.03, 0.15));
    const sortie = lisse(t, 0.9, 1);
    gobelet.position.y = (1 - entree) * -5.2 + sortie * 5.6 + 0.05 * Math.sin(ctx.temps * 1.1);
    gobelet.rotation.z = (1 - entree) * 0.5 - sortie * 0.3 + 0.02 * Math.sin(ctx.temps * 0.8);
    gobelet.rotation.x = 0.1 + (s.la || s.auto ? -s.ny * 0.08 : 0);
    lacet = suivre(lacet, lacetCible + 0.42 * Math.sin(ctx.temps * 0.45) + (1 - entree) * -3, 4.5, dt);
    pivot.rotation.y = lacet;
    teinte.lerp(teinteCible, 1 - Math.exp(-dt * 4));
    liquide.color.copy(teinte);

    // les fruits : ils arrivent de derrière le gobelet, flottent, et repartent
    const penche = (s.la || s.auto ? s.nx : 0) * 0.12;
    for (const g of groupes) {
      if (!g) continue;
      const u = g.userData;
      const cible = u.cible * (t > 0.08 && t < 0.92 ? 1 : 0);
      u.presence = borner(u.presence + (cible > u.presence ? dt / 1.15 : -dt / 0.7));
      g.visible = u.presence > 0.001;
      if (!g.visible) continue;
      g.rotation.y = suivre(g.rotation.y, penche, 3, dt);
      for (const f of u.morceaux) {
        const k = plage(u.presence, f.retard * 0.55, f.retard * 0.55 + 0.45);
        const e = sortieDouce(k);
        const flotte = Math.sin(ctx.temps * f.allure + f.phase);
        f.m.position.set(f.but.x * etale * melange(0.2, 1, e), f.but.y * melange(0.3, 1, e) + flotte * 0.12, f.but.z * e);
        f.m.scale.setScalar(f.taille * e * (1 + 0.12 * Math.sin(Math.min(1, k * 1.4) * Math.PI)));
        q.setFromAxisAngle(f.axe, ctx.temps * f.allure * 0.6 + (1 - e) * 3);
        f.m.quaternion.copy(f.depart).multiply(q);
      }
    }
  }

  return {
    id: 'smoothies',
    nom: 'Démonstration : boutique en 3D',
    duree: 4.6,
    avance: 0.4,
    theme: 'clair',
    souris: true,
    charger,
    redim,
    maj,
    entrer: () => (actif = true),
    sortir: () => ((actif = false), lacher()),
    rendre: (renderer) => renderer.render(scene, camera),
  };
}
