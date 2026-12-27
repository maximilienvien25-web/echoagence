// Le cornet en 3D : un cornet gaufré, pointe en bas, et les boules qu'on empile dessus.
// Chaque boule tombe, rebondit, s'écrase un peu ; la pile se balance ; le cornet tourne doucement et suit le doigt.
// Toile transparente : la page (ses aplats, ses ronds) reste visible derrière.
// Les deux objets (cornet.glb, boule.glb) ont été générés par echo ; la boule, presque blanche, prend la couleur du parfum.
import {
  Box3,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PMREMGenerator,
  Raycaster,
  Scene,
  SplineCurve,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const TAU = Math.PI * 2;
const H_CORNET = 1.9; // hauteur du cornet ; son bord supérieur est à y = 0
const L_BOULE = 1.2; // largeur d'une boule, collerette comprise
const ENFONCE = 0.17; // la première boule s'enfonce un peu dans le cornet
const PAS = 0.56; // d'une boule à la suivante, en hauteur de boule
const PESANTEUR = 30;
const CHAMP = 24; // angle de vue, en degrés
const PLONGEE = 0.13; // la vue plonge un peu : on voit le dessus des boules

const BLANC = new Color(0xffffff);
const borner = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lisse = (t) => t * t * (3 - 2 * t);

let modeles; // les deux objets, chargés une seule fois pour toutes les scènes
function charger() {
  modeles ??= (async () => {
    const lecteur = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const [cornet, boule] = await Promise.all([
      lecteur.loadAsync('/demos/givre/modeles/cornet.glb'),
      lecteur.loadAsync('/demos/givre/modeles/boule.glb'),
    ]);
    return { cornet: cornet.scene, boule: boule.scene };
  })();
  return modeles;
}

/** Ramène un objet à une taille connue, posé sur y = 0 et centré : les modèles arrivent à des échelles quelconques. */
function normaliser(objet, { hauteur, largeur }) {
  const boite = new Box3().setFromObject(objet);
  const taille = boite.getSize(new Vector3());
  const centre = boite.getCenter(new Vector3());
  const k = hauteur ? hauteur / taille.y : largeur / Math.max(taille.x, taille.z);
  objet.position.x -= centre.x;
  objet.position.y -= boite.min.y;
  objet.position.z -= centre.z;
  const enveloppe = new Group();
  enveloppe.add(objet);
  enveloppe.scale.setScalar(k);
  return { objet: enveloppe, taille: taille.multiplyScalar(k) };
}

/** La chantilly : une rosace tournée, striée comme à la douille. */
function fabriquerChantilly() {
  const profil = [
    [0.002, 0],
    [0.3, 0],
    [0.37, 0.06],
    [0.34, 0.14],
    [0.26, 0.2],
    [0.25, 0.26],
    [0.2, 0.33],
    [0.12, 0.41],
    [0.05, 0.48],
    [0.002, 0.54],
  ].map(([r, y]) => new Vector2(r, y));
  const geo = new LatheGeometry(new SplineCurve(profil).getPoints(44), 72);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const k = 1 + 0.085 * Math.cos(7 * (Math.atan2(z, x) + y * 4.5));
    p.setXYZ(i, x * k, y, z * k);
  }
  geo.computeVertexNormals();
  return new Mesh(geo, new MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.6 }));
}

/**
 * Le coulis : une calotte qui épouse la boule et descend en gouttes inégales. On relève la forme réelle de la boule
 * (son rayon dans chaque direction, lu dans ses sommets) pour que le coulis la suive sans la traverser.
 */
function fabriquerCoulis(boule, hauteurBoule) {
  boule.updateMatrixWorld(true);
  const centre = new Vector3(0, hauteurBoule * 0.4, 0);
  const NA = 40;
  const NT = 22; // de 0 (le sommet) à un peu sous l'équateur
  const T_MAX = 1.9;
  const rayons = new Float32Array(NA * NT);
  const v = new Vector3();
  boule.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).sub(centre);
      const r = v.length();
      const t = Math.acos(borner(v.y / r, -1, 1));
      if (t >= T_MAX) continue;
      const ia = Math.floor(((Math.atan2(v.z, v.x) + TAU) % TAU) / TAU * NA) % NA;
      const it = Math.min(NT - 1, Math.floor((t / T_MAX) * NT));
      if (r > rayons[it * NA + ia]) rayons[it * NA + ia] = r;
    }
  });
  // les cases restées vides prennent la valeur de leurs voisines
  for (let tour = 0; tour < 6; tour++) {
    for (let it = 0; it < NT; it++) {
      for (let ia = 0; ia < NA; ia++) {
        if (rayons[it * NA + ia] > 0) continue;
        const voisins = [rayons[it * NA + ((ia + 1) % NA)], rayons[it * NA + ((ia + NA - 1) % NA)], it > 0 ? rayons[(it - 1) * NA + ia] : 0, it < NT - 1 ? rayons[(it + 1) * NA + ia] : 0].filter((x) => x > 0);
        if (voisins.length) rayons[it * NA + ia] = Math.max(...voisins);
      }
    }
  }
  const rayon = (t, a) => {
    // lecture adoucie entre quatre cases
    const fa = (((a % TAU) + TAU) % TAU) / TAU * NA - 0.5;
    const ft = borner((t / T_MAX) * NT - 0.5, 0, NT - 1);
    const a0 = Math.floor(fa);
    const t0 = Math.floor(ft);
    const ua = fa - a0;
    const ut = ft - t0;
    const lire = (it, ia) => rayons[Math.min(NT - 1, it) * NA + (((ia % NA) + NA) % NA)];
    return (lire(t0, a0) * (1 - ua) + lire(t0, a0 + 1) * ua) * (1 - ut) + (lire(t0 + 1, a0) * (1 - ua) + lire(t0 + 1, a0 + 1) * ua) * ut;
  };
  const goutte = (a) => Math.max(0, Math.sin(3 * a + 0.6)) ** 3 * 0.75 + Math.max(0, Math.sin(5 * a + 2.1)) ** 4 * 0.55 + Math.max(0, Math.sin(2 * a + 4)) ** 6 * 0.4;
  const SEG = 96;
  const ANN = 22;
  const positions = [];
  const indices = [];
  for (let j = 0; j <= ANN; j++) {
    const u = j / ANN;
    for (let i = 0; i <= SEG; i++) {
      const a = (i / SEG) * TAU;
      const t = u * (0.7 + 0.62 * goutte(a));
      const r = rayon(t, a) + 0.02 + 0.022 * Math.sin(Math.PI * Math.min(1, u * 1.15)) + (u > 0.82 ? 0.012 : 0);
      positions.push(centre.x + r * Math.sin(t) * Math.cos(a), centre.y + r * Math.cos(t), centre.z + r * Math.sin(t) * Math.sin(a));
    }
  }
  for (let j = 0; j < ANN; j++) {
    for (let i = 0; i < SEG; i++) {
      const k = j * (SEG + 1) + i;
      indices.push(k, k + 1, k + SEG + 1, k + 1, k + SEG + 2, k + SEG + 1);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new Mesh(geo, new MeshPhysicalMaterial({ color: 0xc8163f, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.12, side: DoubleSide }));
}

/**
 * Monte une scène sur une toile. Lève une erreur si WebGL manque : l'appelant garde alors le cornet dessiné.
 * @param {HTMLCanvasElement} toile
 * @param {{ calme?: boolean, cadreMini?: number, surTouche?: (cle: string) => void }} options
 */
export async function creerCornet(toile, { calme = false, cadreMini = 1, surTouche = null } = {}) {
  const rendu = new WebGLRenderer({ canvas: toile, alpha: true, antialias: true, powerPreference: 'high-performance' });
  rendu.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  rendu.toneMapping = NeutralToneMapping;
  rendu.toneMappingExposure = 1.04;

  const source = await charger();
  const scene = new Scene();
  const pmrem = new PMREMGenerator(rendu);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.82;
  pmrem.dispose();
  const soleil = new DirectionalLight(0xfff0dc, 2.3);
  soleil.position.set(-2.6, 4.2, 3.6);
  scene.add(soleil);
  const contre = new DirectionalLight(0xdff4ff, 0.7);
  contre.position.set(3, 1.5, -2.5);
  scene.add(contre);
  const camera = new PerspectiveCamera(CHAMP, 1, 0.1, 80);

  // racine : suit le doigt ; le cornet et les boules tournent dedans
  const racine = new Group();
  scene.add(racine);
  const cornet = normaliser(source.cornet.clone(true), { hauteur: H_CORNET });
  cornet.objet.traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone();
    o.material.metalness = 0;
  });
  const tourCornet = new Group();
  cornet.objet.position.y = -H_CORNET;
  tourCornet.add(cornet.objet);
  racine.add(tourCornet);

  const patron = normaliser(source.boule.clone(true), { largeur: L_BOULE });
  const H_BOULE = patron.taille.y;
  const cible = (rang) => -ENFONCE + rang * PAS * H_BOULE;

  /** @type {Array<any>} */
  const boules = [];
  function creerBoule({ cle, couleur }) {
    const modele = patron.objet.clone(true);
    modele.traverse((o) => {
      if (!o.isMesh) return;
      o.material = o.material.clone();
      // un peu de blanc dans la teinte : la texture de la boule l'assombrit, et une glace est laiteuse
      o.material.color = new Color(couleur).lerp(BLANC, 0.14);
      o.material.metalness = 0;
    });
    const tour = new Group();
    tour.add(modele);
    const g = new Group();
    g.add(tour);
    racine.add(g);
    const b = { cle, g, tour, cap: Math.random() * TAU, rang: 0, y: 0, vy: 0, pose: false, attente: 0, e: 0, ve: 0, saut: null, sortie: null, arc: 0 };
    g.userData.boule = b;
    boules.push(b);
    return b;
  }
  function jeter(b) {
    racine.remove(b.g);
    if (porteur === b) {
      porteur = null;
      racine.add(garniture);
      taille.chantilly = taille.coulis = 0;
    }
    b.g.traverse((o) => o.isMesh && o.material.dispose());
    boules.splice(boules.indexOf(b), 1);
  }
  const vivantes = () => boules.filter((b) => !b.sortie);

  // La garniture (chantilly, coulis) se pose sur la boule du haut
  const garniture = new Group();
  const voulu = { chantilly: false, coulis: false };
  const dessus = { chantilly: null, coulis: null };
  const taille = { chantilly: 0, coulis: 0 };
  const elan = { chantilly: 0, coulis: 0 };
  let porteur = null;
  function garnir({ chantilly = false, coulis = false }) {
    voulu.chantilly = chantilly;
    voulu.coulis = coulis;
    if (chantilly && !dessus.chantilly) {
      dessus.chantilly = fabriquerChantilly();
      dessus.chantilly.position.y = H_BOULE - 0.09;
      dessus.chantilly.scale.setScalar(0);
      garniture.add(dessus.chantilly);
    }
    if (coulis && !dessus.coulis) {
      dessus.coulis = fabriquerCoulis(patron.objet, H_BOULE);
      dessus.coulis.scale.setScalar(0);
      garniture.add(dessus.coulis);
    }
  }

  // Les ressorts : balancement de la pile, penché du cornet, creux à chaque choc
  const balance = { x: 0, z: 0, vx: 0, vz: 0 };
  const penche = { x: 0, y: 0, vx: 0, vy: 0 };
  const pointeur = { x: 0, y: 0 };
  const creux = { y: 0, v: 0 };
  let angle = 0.6;
  let vAngle = 0;
  let temps = 0;

  function frapper(b, choc) {
    b.ve -= choc * 0.1;
    for (const autre of boules) if (autre !== b && autre.rang < b.rang) autre.ve -= choc * 0.035;
    creux.v -= choc * 0.05;
    const cote = Math.random() < 0.5 ? -1 : 1;
    balance.vx += cote * choc * (0.035 + 0.02 * b.rang);
    balance.vz += (Math.random() - 0.5) * choc * 0.03;
    for (const nom of ['chantilly', 'coulis']) elan[nom] -= choc * 0.04;
  }

  /** Dit quelles boules sont sur le cornet, de bas en haut. Les nouvelles tombent, les autres changent de place. */
  function poser(liste, { direct = calme } = {}) {
    const cles = new Set(liste.map((x) => x.cle));
    for (const b of [...boules]) {
      if (cles.has(b.cle) || b.sortie) continue;
      if (direct) jeter(b);
      else b.sortie = { t: 0 };
    }
    let retard = 0;
    liste.forEach((x, rang) => {
      let b = boules.find((k) => k.cle === x.cle && !k.sortie);
      if (!b) {
        b = creerBoule(x);
        b.rang = rang;
        if (direct) {
          b.y = cible(rang);
          b.pose = true;
        } else {
          b.y = cadre.haut + 0.5;
          b.attente = retard;
          b.g.visible = false;
          retard += 0.27;
        }
      } else if (b.rang !== rang) {
        const monte = rang > b.rang || b.rang - rang > 1;
        if (!direct && monte) b.saut = { t: 0, de: b.y, cote: b.rang % 2 ? -1 : 1 };
        b.rang = rang;
        if (direct) b.y = cible(rang);
      }
    });
  }

  /** Un petit coup dans la pile (commande passée, cornet plein). */
  function secouer(force = 1) {
    balance.vx += 0.9 * force * (Math.random() < 0.5 ? -1 : 1);
    creux.v -= 0.6 * force;
  }

  // Cadrage : le cornet et sa pile tiennent dans la toile, la vue recule quand la pile monte
  const cadre = { centre: 0, recul: 10, haut: 2, pret: false };
  let aTailler = true;
  function cadrer(dt) {
    if (aTailler) {
      aTailler = false;
      const l = toile.clientWidth || 300;
      const h = toile.clientHeight || 300;
      rendu.setSize(l, h, false);
      camera.aspect = l / h;
    }
    const n = Math.max(cadreMini, vivantes().length);
    const haut = cible(n - 1) + H_BOULE + (voulu.chantilly ? 0.42 : 0.12) + 0.2;
    const bas = -H_CORNET - 0.16;
    const demi = (haut - bas) / 2;
    const tangente = Math.tan((CHAMP * Math.PI) / 360);
    const recul = Math.max(demi / tangente, 0.98 / (tangente * camera.aspect));
    const centre = (haut + bas) / 2;
    const k = cadre.pret ? 1 - Math.exp(-dt * 4.5) : 1;
    cadre.pret = true;
    cadre.centre += (centre - cadre.centre) * k;
    cadre.recul += (recul - cadre.recul) * k;
    cadre.haut = cadre.centre + cadre.recul * tangente;
    camera.position.set(0, cadre.centre + cadre.recul * Math.sin(PLONGEE), cadre.recul * Math.cos(PLONGEE));
    camera.lookAt(0, cadre.centre, 0);
    camera.updateProjectionMatrix();
  }

  function avancer(dt) {
    temps += dt;
    // le cornet tourne, penche vers le doigt
    if (!prise) {
      vAngle += ((calme ? 0 : 0.32) - vAngle) * (1 - Math.exp(-dt * 2.2));
      angle += vAngle * dt;
    }
    const cibleX = pointeur.x * 0.17;
    const cibleY = pointeur.y * 0.1;
    penche.vx += ((cibleX - penche.x) * 60 - penche.vx * 11) * dt;
    penche.vy += ((cibleY - penche.y) * 60 - penche.vy * 11) * dt;
    penche.x += penche.vx * dt;
    penche.y += penche.vy * dt;
    racine.rotation.z = -penche.x;
    racine.rotation.x = penche.y;
    tourCornet.rotation.y = angle;

    // la pile se balance : elle traîne derrière le cornet quand il penche, et oscille après chaque choc
    const houle = calme ? 0 : Math.sin(temps * 1.25) * 0.012;
    balance.vx += ((-penche.vx * 0.09 + houle - balance.x) * 82 - balance.vx * 2.3) * dt;
    balance.vz += ((penche.vy * 0.06 - balance.z) * 82 - balance.vz * 2.3) * dt;
    balance.x = borner(balance.x + balance.vx * dt, -0.16, 0.16);
    balance.z = borner(balance.z + balance.vz * dt, -0.12, 0.12);
    creux.v += (-creux.y * 170 - creux.v * 9) * dt;
    creux.y += creux.v * dt;
    racine.position.y = creux.y + (calme ? 0 : Math.sin(temps * 0.9) * 0.022);

    for (const b of [...boules]) {
      let taille3d = 1;
      if (b.sortie) {
        b.sortie.t += dt / 0.3;
        b.y += dt * 3.4;
        b.arc += dt * 1.2 * (b.rang % 2 ? -1 : 1);
        taille3d = 1 - lisse(borner(b.sortie.t));
        if (b.sortie.t >= 1) {
          jeter(b);
          continue;
        }
      } else if (b.attente > 0) {
        b.attente -= dt;
        continue;
      } else if (b.saut) {
        const s = b.saut;
        s.t += dt / 0.58;
        const u = borner(s.t);
        b.y = s.de + (cible(b.rang) - s.de) * lisse(u) + Math.sin(Math.PI * u) * 0.5;
        b.arc = Math.sin(Math.PI * u) * s.cote * 1.02;
        if (s.t >= 1) {
          b.saut = null;
          b.arc = 0;
          b.y = cible(b.rang);
          b.vy = 0;
          b.pose = true;
          frapper(b, 7);
        }
      } else if (!b.pose) {
        b.g.visible = true;
        b.vy -= PESANTEUR * dt;
        b.y += b.vy * dt;
        const c = cible(b.rang);
        if (b.y <= c) {
          const choc = -b.vy;
          b.y = c;
          if (choc > 3) {
            b.vy = choc * 0.3;
            frapper(b, choc);
          } else {
            b.vy = 0;
            b.pose = true;
          }
        }
      } else {
        const c = cible(b.rang);
        if (b.y > c + 0.02) {
          b.pose = false; // sa place s'est libérée dessous : elle tombe
          b.vy = 0;
        } else b.y += (c - b.y) * (1 - Math.exp(-dt * 16));
      }
      // l'écrasement à l'arrivée
      b.ve += (-b.e * 250 - b.ve * 9.5) * dt;
      b.e = borner(b.e + b.ve * dt, -0.3, 0.3);
      const etage = b.rang + 1;
      b.g.position.set(balance.x * etage * 0.55 + b.arc, b.y, balance.z * etage * 0.55);
      b.g.rotation.z = -balance.x * etage * 0.5;
      b.g.rotation.x = balance.z * etage * 0.5;
      b.g.scale.set((1 - b.e * 0.55) * taille3d, (1 + b.e) * taille3d, (1 - b.e * 0.55) * taille3d);
      b.tour.rotation.y = angle + b.cap;
    }

    // la garniture change de boule quand celle du haut change
    const haute = vivantes().sort((a, b) => b.rang - a.rang)[0] ?? null;
    const stable = haute && haute.pose && !haute.saut;
    for (const nom of ['chantilly', 'coulis']) {
      const objet = dessus[nom];
      if (!objet) continue;
      const but = voulu[nom] && stable && porteur === haute ? 1 : 0;
      if (calme) taille[nom] = but;
      else {
        elan[nom] += ((but - taille[nom]) * 210 - elan[nom] * (but ? 15 : 30)) * dt;
        taille[nom] = Math.max(0, taille[nom] + elan[nom] * dt);
      }
      objet.scale.setScalar(taille[nom]);
      objet.visible = taille[nom] > 0.01;
    }
    if (porteur !== haute && taille.chantilly < 0.03 && taille.coulis < 0.03) {
      porteur = haute;
      if (haute) haute.tour.add(garniture);
      else racine.add(garniture);
    }
  }

  // Le doigt, la souris : le cornet penche vers eux, on le fait tourner en le tirant, on touche une boule
  let prise = null;
  const rayon = new Raycaster();
  const surToile = (e) => {
    const r = toile.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 };
  };
  const bouger = (e) => {
    const p = surToile(e);
    if (prise && e.pointerId === prise.id) {
      const dx = e.clientX - prise.x;
      prise.chemin += Math.abs(dx) + Math.abs(e.clientY - prise.y);
      prise.x = e.clientX;
      prise.y = e.clientY;
      angle += dx * 0.011;
      vAngle = borner(dx * 0.6, -7, 7);
    }
    if (e.pointerType === 'mouse' || prise) {
      const dedans = Math.abs(p.x) < 1.6 && Math.abs(p.y) < 1.3;
      pointeur.x = dedans ? borner(p.x, -1, 1) : 0;
      pointeur.y = dedans ? borner(p.y, -1, 1) : 0;
    }
  };
  const prendre = (e) => {
    prise = { id: e.pointerId, x: e.clientX, y: e.clientY, chemin: 0 };
    const p = surToile(e);
    pointeur.x = borner(p.x, -1, 1);
    pointeur.y = borner(p.y, -1, 1);
  };
  const lacher = (e) => {
    if (!prise || e.pointerId !== prise.id) return;
    const immobile = prise.chemin < 8;
    prise = null;
    if (e.pointerType !== 'mouse') pointeur.x = pointeur.y = 0;
    if (!immobile || e.type === 'pointercancel' || !surTouche) return;
    const p = surToile(e);
    rayon.setFromCamera(new Vector2(p.x, -p.y), camera);
    const touche = rayon.intersectObjects(vivantes().map((b) => b.g), true)[0];
    if (!touche) return;
    let o = touche.object;
    while (o && !o.userData.boule) o = o.parent;
    if (o) surTouche(o.userData.boule.cle);
  };
  toile.addEventListener('pointerdown', prendre);
  window.addEventListener('pointermove', bouger, { passive: true });
  window.addEventListener('pointerup', lacher);
  window.addEventListener('pointercancel', lacher);

  // Le rendu s'arrête hors de l'écran et quand l'onglet est caché
  let image = 0;
  let avant = 0;
  let aLEcran = false;
  function boucle(maintenant) {
    image = requestAnimationFrame(boucle);
    const dt = Math.min(0.034, (maintenant - avant) / 1000 || 0.016);
    avant = maintenant;
    cadrer(dt);
    avancer(dt);
    rendu.render(scene, camera);
  }
  function relancer() {
    const doit = aLEcran && !document.hidden;
    if (doit && !image) {
      avant = performance.now();
      image = requestAnimationFrame(boucle);
    } else if (!doit && image) {
      cancelAnimationFrame(image);
      image = 0;
    }
  }
  const veille = new IntersectionObserver(([e]) => {
    aLEcran = e.isIntersecting;
    relancer();
  });
  veille.observe(toile);
  document.addEventListener('visibilitychange', relancer);
  new ResizeObserver(() => (aTailler = true)).observe(toile);

  // une première image tout de suite, pour que la toile ne remplace pas le dessin par du vide
  cadrer(0);
  avancer(0);
  rendu.render(scene, camera);

  return { poser, garnir, secouer, hauteurBoule: H_BOULE };
}
