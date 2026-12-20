// Un bras robotisé sur fond noir : il se déplie, la caméra s'approche de sa pince, puis il s'ouvre pièce par
// pièce, se referme, et se laisse tourner à la main.
//
// Le modèle est le Franka Emika Panda de MuJoCo Menagerie (licence Apache 2.0) : sept axes et une pince, chaque
// corps est un nœud du fichier, ce qui permet de plier les articulations et d'écarter les pièces.
import { CircleGeometry, CanvasTexture, DirectionalLight, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, CylinderGeometry, PerspectiveCamera, Quaternion, Scene, SpotLight, Vector3, Box3 } from 'three';
import { lisse, melange, plage, sortieDouce, suivre } from '../outils.js';
import { modele } from '../outils3d.js';

const ECHELLE = 3;
// poses : les sept angles (radians), puis l'ouverture de la pince (mètres)
const REPLIE = [0, -1.55, 0, -3.0, 0, 1.6, 0.785, 0.0];
const DEBOUT = [0.35, -0.55, 0.1, -2.15, 0.1, 1.75, 0.9, 0.03];
const TENDU = [-1.9, 0.3, -0.2, -1.6, 0.1, 1.95, 0.6, 0.04];
const DROIT = [0, -0.25, 0, -1.75, 0, 1.55, 0.785, 0.04];
const FINAL = [-0.55, -0.45, 0.25, -2.3, 0.15, 2.0, 0.35, 0.02];
// de combien chaque corps s'écarte du précédent quand le bras s'ouvre (mètres, dans le repère de son parent)
const ECARTS = { link1: [0, 0, 0.1], link2: [0, 0, 0.07], link3: [0, -0.11, 0], link4: [0.07, 0, 0.03], link5: [-0.03, 0.11, 0], link6: [0, 0, 0.09], link7: [0.08, 0, 0], hand: [0, 0, 0.09], left_finger: [0, 0.02, 0.05], right_finger: [0, 0.02, 0.05] };
const AXES = ['link1', 'link2', 'link3', 'link4', 'link5', 'link6', 'link7'];
const AXE_Z = new Vector3(0, 0, 1);

function halo() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const d = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  d.addColorStop(0, 'rgb(120 150 255 / 0.3)');
  d.addColorStop(0.35, 'rgb(70 90 190 / 0.12)');
  d.addColorStop(1, 'rgb(0 0 0 / 0)');
  g.fillStyle = d;
  g.fillRect(0, 0, 256, 256);
  return new CanvasTexture(c);
}

export function bras(ctx) {
  const fond = ctx.el('.bras-fond');
  const page = ctx.el('.bras');
  const etapes = ctx.tous('.bras__etape');
  const reperes = ctx.tous('.bras__repere').map((el) => ({ el, corps: el.dataset.corps }));
  const scene = new Scene();
  scene.environmentIntensity = 0.34;
  const camera = new PerspectiveCamera(30, 1, 0.1, 80);
  const pose = new Group(); // la place du bras dans la scène
  const tourne = new Group(); // ce que la main du visiteur fait tourner
  pose.add(tourne);
  scene.add(pose);
  const cle = new SpotLight(0xfff1df, 120, 30, 0.5, 0.8, 1.5);
  cle.position.set(-4, 7, 7);
  const liseré = new DirectionalLight(0x6f95ff, 3.2);
  liseré.position.set(5, 3, -6);
  const dessous = new DirectionalLight(0xffffff, 0.5);
  dessous.position.set(-3, -2, 4);
  scene.add(cle, cle.target, liseré, dessous);

  const corps = {}; // nom → { noeud, repos (position), base (rotation), pieces }
  let pret = false;

  async function charger() {
    scene.environment = ctx.environnement();
    const objet = await modele('/experience/modeles/bras.glb');
    objet.scale.setScalar(ECHELLE);
    tourne.add(objet);
    objet.updateMatrixWorld(true);
    const boite = new Box3();
    const milieu = new Vector3();
    const c = new Vector3();
    objet.traverse((o) => {
      if (o.isMesh) {
        if (o.material.name === 'green' || o.material.name === 'light_blue') {
          o.material.emissive = o.material.color.clone();
          o.material.emissiveIntensity = 1.4;
        }
        return;
      }
      if (!/^(link\d|hand|left_finger|right_finger)$/.test(o.name)) return;
      const pieces = o.children.filter((e) => e.isMesh);
      // chaque pièce s'écartera du milieu de son corps
      boite.makeEmpty();
      for (const p of pieces) {
        p.geometry.computeBoundingBox();
        boite.union(p.geometry.boundingBox.clone().applyMatrix4(p.matrix));
      }
      boite.getCenter(milieu);
      corps[o.name] = {
        noeud: o,
        repos: o.position.clone(),
        base: o.quaternion.clone(),
        pieces: pieces.map((p) => {
          p.geometry.boundingBox.clone().applyMatrix4(p.matrix).getCenter(c);
          const dir = c.clone().sub(milieu);
          return { p, repos: p.position.clone(), dir: dir.length() > 0.004 ? dir.normalize() : new Vector3() };
        }),
      };
    });
    const nombre = Object.values(corps).reduce((s, k) => s + k.pieces.length, 0);
    ctx.el('.bras__nombre').textContent = String(nombre);
    // le socle et la lueur au sol
    const pied = new Mesh(new CylinderGeometry(0.62, 0.7, 0.16, 64), new MeshStandardMaterial({ color: 0x16171b, roughness: 0.4, metalness: 0.7 }));
    pied.position.y = -0.08;
    tourne.add(pied);
    const lueur = new Mesh(new CircleGeometry(5.5, 48), new MeshBasicMaterial({ map: halo(), transparent: true, depthWrite: false, toneMapped: false }));
    lueur.rotation.x = -Math.PI / 2;
    lueur.position.y = -0.16;
    pose.add(lueur);
    pret = true;
  }

  // --- La main du visiteur --------------------------------------------------------------------------------
  let actif = false;
  let prise = null;
  let lacet = 0;
  let lacetCible = 0;
  window.addEventListener('pointerdown', (e) => {
    if (!actif || e.target.closest('button, a')) return;
    prise = { x: e.clientX, lacet: lacetCible };
    ctx.racine.classList.add('prise');
  });
  window.addEventListener('pointermove', (e) => {
    if (prise) lacetCible = prise.lacet + (e.clientX - prise.x) * 0.01;
  });
  const lacher = () => {
    prise = null;
    ctx.racine.classList.remove('prise');
  };
  window.addEventListener('pointerup', lacher);
  window.addEventListener('pointercancel', lacher);

  // --- Image par image ---------------------------------------------------------------------------------------
  const q = new Quaternion();
  const angles = new Float32Array(8);
  const main = new Vector3();
  const oeil = new Vector3();
  const vise = new Vector3();
  const o2 = new Vector3();
  const v2 = new Vector3();
  const ecran = new Vector3();
  let etroit = false;
  let etape = -1;

  function redim() {
    const { aspect } = ctx.taille;
    etroit = aspect < 0.9;
    camera.aspect = aspect;
    camera.fov = etroit ? 40 : 30;
    camera.updateProjectionMatrix();
    pose.position.set(etroit ? 0 : 1.7, etroit ? 0.6 : -1.55, 0);
  }

  const melanger = (a, b, k) => {
    for (let i = 0; i < 8; i++) angles[i] = melange(a[i], b[i], k);
  };

  function maj(t) {
    if (!pret) return;
    const temps = ctx.temps;
    fond.style.opacity = lisse(t, 0, 0.06).toFixed(3);
    // les quatre temps : debout, la pince de près, ouvert, à vous
    const k1 = lisse(t, 0.02, 0.14); // il se déplie
    const k2 = lisse(t, 0.3, 0.4); // on s'approche de la pince
    const k3 = lisse(t, 0.52, 0.62); // il s'ouvre
    const k4 = lisse(t, 0.8, 0.88); // il se referme
    const n = t < 0.3 ? 0 : t < 0.52 ? 1 : t < 0.8 ? 2 : 3;
    if (n !== etape) {
      etape = n;
      etapes.forEach((e, i) => e.classList.toggle('visible', i === n));
    }
    page.classList.toggle('visible', t > 0.08 && t < 0.97);

    melanger(REPLIE, DEBOUT, k1);
    if (k2 > 0) melanger(angles.slice(), TENDU, k2);
    if (k3 > 0) melanger(angles.slice(), DROIT, k3);
    if (k4 > 0) melanger(angles.slice(), FINAL, k4);
    // il ne reste jamais tout à fait immobile
    const vie = 1 - 0.85 * k3 * (1 - k4);
    angles[0] += 0.12 * Math.sin(temps * 0.5) * vie;
    angles[3] += 0.07 * Math.sin(temps * 0.7 + 1) * vie;
    angles[5] += 0.09 * Math.sin(temps * 0.9 + 2) * vie;
    angles[6] += 0.3 * Math.sin(temps * 0.6) * vie * k2;
    // la pince s'ouvre et se ferme quand on la regarde de près
    angles[7] = melange(angles[7], 0.02 + 0.02 * Math.sin(temps * 2.2), k2 * (1 - k3));
    const ouvert = k3 * (1 - k4);

    AXES.forEach((nom, i) => {
      const c = corps[nom];
      c.noeud.quaternion.copy(c.base).multiply(q.setFromAxisAngle(AXE_Z, angles[i]));
    });
    for (const [nom, c] of Object.entries(corps)) {
      const e = ECARTS[nom];
      c.noeud.position.copy(c.repos);
      if (e) c.noeud.position.x += e[0] * ouvert, (c.noeud.position.y += e[1] * ouvert), (c.noeud.position.z += e[2] * ouvert);
      if (nom.endsWith('finger')) c.noeud.position.y += angles[7];
      for (const p of c.pieces) p.p.position.copy(p.repos).addScaledVector(p.dir, 0.055 * ouvert);
    }

    // à la fin on peut le faire tourner ; avant, il pivote doucement tout seul
    if (!prise) lacetCible += ctx.dt * 0.12 * k4;
    lacet = suivre(lacet, lacetCible, 5, ctx.dt);
    tourne.rotation.y = lacet - 0.5;
    const sortie = lisse(t, 0.95, 1);
    pose.position.y = (etroit ? 0.6 : -1.55) - (1 - k1) * 0.4 - sortie * 1.2;

    // caméra : vue d'ensemble → la pince → plus large pour le bras ouvert → vue d'ensemble
    tourne.updateMatrixWorld(true);
    corps.hand.noeud.getWorldPosition(main);
    const cx = pose.position.x;
    const cy = pose.position.y;
    oeil.set(etroit ? 0 : -0.3, cy + 2.4, etroit ? 11.5 : 7.8);
    vise.set(etroit ? 0.5 : 0, cy + (etroit ? 0.7 : 1.6), 0);
    if (k2 > 0) {
      o2.set(main.x - (etroit ? 0.2 : 0.5), main.y + 0.5, main.z + (etroit ? 4.6 : 3.9));
      v2.set(main.x - (etroit ? 0 : 0.6), main.y - (etroit ? 0.7 : 0.05), main.z);
      oeil.lerp(o2, k2 * (1 - k3));
      vise.lerp(v2, k2 * (1 - k3));
    }
    if (k3 > 0) {
      o2.set(etroit ? 0 : -0.4, cy + 3, etroit ? 14.5 : 9.8);
      v2.set(etroit ? 0.9 : 0.75, cy + (etroit ? 1.1 : 2.15), 0);
      oeil.lerp(o2, ouvert);
      vise.lerp(v2, ouvert);
    }
    oeil.x += (ctx.souris.la ? ctx.souris.nx : 0) * 0.25;
    camera.position.copy(oeil);
    camera.lookAt(vise);
    cle.target.position.set(cx, cy + 1.6, 0);

    // les repères suivent leur pièce à l'écran
    const { l, h } = ctx.taille;
    const montre = ouvert > 0.6 ? 1 : 0;
    for (const r of reperes) {
      corps[r.corps].noeud.getWorldPosition(ecran).project(camera);
      r.el.style.transform = `translate3d(${((ecran.x * 0.5 + 0.5) * l).toFixed(1)}px, ${((0.5 - ecran.y * 0.5) * h).toFixed(1)}px, 0)`;
      r.el.style.opacity = montre;
    }
  }

  return {
    id: 'bras',
    nom: 'Objet 3D à explorer',
    duree: 5.4,
    avance: 0.3,
    theme: 'sombre',
    charger,
    redim,
    maj,
    entrer: () => (actif = true),
    sortir: () => ((actif = false), lacher()),
    rendre: (renderer) => pret && renderer.render(scene, camera),
  };
}
