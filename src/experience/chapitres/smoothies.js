// Quatre parfums, et rien d'autre à l'écran : un verre de smoothie au milieu, ses fruits qui flottent autour, le
// nom du parfum en très grand derrière, sur un fond de sa couleur. Le défilement passe d'un parfum au suivant
// (et la page le fait seule si le visiteur ne bouge pas) ; on peut faire tourner le verre à la main.
//
// Les fruits et les quatre verres sont des modèles 3D faits pour cette page (une image de référence, puis Meshy :
// voir experience/SOURCES.md). Un verre fabriqué ici, en formes simples, reste en secours si un modèle manque.
import { recit } from '../recit.js';
import {
  Box3,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { borner, hasard, lisse, melange, plage, sortieDouce, suivre } from '../outils.js';
import { lumiere, modele } from '../outils3d.js';

const PARFUMS = [
  { id: 'fraise', mot: 'FRAISE', fond: '#ff6f9c', ton: '#f24a80', liquide: '#ee5d84' },
  { id: 'banane', mot: 'BANANE', fond: '#ffd02e', ton: '#f4b300', liquide: '#f6e2a0' },
  { id: 'myrtille', mot: 'MYRTILLE', fond: '#8f7bff', ton: '#735cf0', liquide: '#7a3f9a' },
  { id: 'kiwi', mot: 'KIWI', fond: '#b4e04a', ton: '#93c62a', liquide: '#9bbf45' },
];
const TAU = Math.PI * 2;
// Le chapitre, de 0 à 1 : l'arrivée, puis un arrêt par parfum, puis le départ.
const ARRETS = [0.2, 0.39, 0.58, 0.77];
const SEUILS = ARRETS.slice(0, -1).map((a) => a + 0.02); // on change de parfum juste après avoir quitté un arrêt
const DEPART = 0.81;

/** Le grain du smoothie : de petits éclats de fruit plus sombres et des bulles plus claires. */
function grain(alea) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f4f4';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1500; i++) {
    const sombre = alea() < 0.62;
    const r = sombre ? 0.5 + alea() * 1.3 : 0.6 + alea() * 1.5;
    g.fillStyle = sombre ? `rgb(60 30 30 / ${0.1 + alea() * 0.28})` : `rgb(255 255 255 / ${0.12 + alea() * 0.25})`;
    g.beginPath();
    g.ellipse(alea() * 512, alea() * 512, r, r * (0.6 + alea() * 0.6), alea() * 3, 0, TAU);
    g.fill();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(3, 1.6);
  t.anisotropy = 4;
  return t;
}

function ombre() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const d = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  d.addColorStop(0, 'rgb(0 0 0 / 0.4)');
  d.addColorStop(0.5, 'rgb(0 0 0 / 0.15)');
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
  const alea = hasard(5);

  const scene = new Scene();
  scene.environmentIntensity = 0.9;
  const camera = new PerspectiveCamera(30, 1, 0.1, 60);
  const soleil = new DirectionalLight(0xfff4e6, 2.4);
  soleil.position.set(3, 5, 6);
  const contre = new DirectionalLight(0xffffff, 1.1);
  contre.position.set(-5, 2, -4);
  scene.add(soleil, contre);

  // --- Le verre -----------------------------------------------------------------------------------------------
  const verre = new Group();
  const pivot = new Group(); // tourne sur lui-même
  const secours = new Group(); // le verre fabriqué ici : montré seulement si le modèle du parfum manque
  const verres = []; // le verre de chaque parfum
  pivot.add(secours);
  verre.add(pivot);
  scene.add(verre);
  const BAS = -1.2;
  const HAUT = 1.12;
  const FOND = BAS + 0.2; // le dessus du fond épais
  const NIVEAU = 0.74;
  const rayon = (y) => melange(0.6, 0.8, (y - BAS) / (HAUT - BAS));
  const liquide = new MeshPhysicalMaterial({ color: PARFUMS[0].liquide, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.5, vertexColors: true });
  // le verre : on n'ajoute que ses reflets par-dessus ce qu'il y a derrière (la toile est transparente)
  const reflets = lumiere(new MeshPhysicalMaterial({ color: 0x000000, roughness: 0.03, envMapIntensity: 1.25, clearcoat: 1, clearcoatRoughness: 0.02, side: DoubleSide }));
  const voile = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, depthWrite: false, side: DoubleSide });
  const groupes = []; // les fruits de chaque parfum

  function construire() {
    scene.environment = ctx.environnement();
    liquide.map = grain(alea);

    // le smoothie : épais, un peu plus clair en haut, coiffé d'une mousse bombée
    const pl = [new Vector2(0, FOND), new Vector2(rayon(FOND) - 0.075, FOND), new Vector2(rayon(FOND + 0.04) - 0.05, FOND + 0.04)];
    for (let i = 1; i <= 10; i++) {
      const y = melange(FOND + 0.04, NIVEAU, i / 10);
      pl.push(new Vector2(rayon(y) - 0.05, y));
    }
    pl.push(new Vector2(rayon(NIVEAU) - 0.11, NIVEAU + 0.045), new Vector2(rayon(NIVEAU) * 0.5, NIVEAU + 0.075), new Vector2(0, NIVEAU + 0.082));
    const gl = new LatheGeometry(pl, 72);
    gl.computeVertexNormals();
    const pos = gl.attributes.position;
    const teinte = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const v = melange(0.78, 1.06, plage(pos.getY(i), FOND, NIVEAU)) + (pos.getY(i) > NIVEAU ? 0.2 : 0);
      teinte.set([v, v, v], i * 3);
    }
    gl.setAttribute('color', new Float32BufferAttribute(teinte, 3));
    secours.add(new Mesh(gl, liquide));

    // la mousse : de petites bulles serrées contre le bord
    const NB = 90;
    const bulles = new InstancedMesh(new SphereGeometry(1, 10, 8), new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, transparent: true, opacity: 0.55, depthWrite: false }), NB);
    const o = new Object3D();
    for (let i = 0; i < NB; i++) {
      const a = alea() * TAU;
      const r = (rayon(NIVEAU) - 0.07) * (0.72 + 0.28 * Math.sqrt(alea()));
      const s = 0.012 + 0.03 * alea() ** 2;
      o.position.set(Math.sin(a) * r, NIVEAU + 0.045 + 0.03 * (1 - r / rayon(NIVEAU)) + s * 0.3, Math.cos(a) * r);
      o.scale.set(s, s * 0.7, s);
      o.updateMatrix();
      bulles.setMatrixAt(i, o.matrix);
    }
    bulles.renderOrder = 1;
    secours.add(bulles);

    // la paroi : l'extérieur, l'intérieur au-dessus du smoothie, le fond épais et le buvant
    const dehors = new LatheGeometry([new Vector2(0, BAS), new Vector2(rayon(BAS) - 0.05, BAS), new Vector2(rayon(BAS), BAS + 0.05), new Vector2(rayon(HAUT), HAUT)], 96);
    const dedans = new LatheGeometry([new Vector2(rayon(NIVEAU) - 0.045, NIVEAU), new Vector2(rayon(HAUT) - 0.035, HAUT)], 96);
    const culot = new LatheGeometry([new Vector2(0, FOND - 0.02), new Vector2(rayon(FOND) - 0.06, FOND - 0.02), new Vector2(rayon(BAS + 0.03) - 0.03, BAS + 0.03), new Vector2(0, BAS + 0.03)], 96);
    for (const g of [dehors, dedans, culot]) g.computeVertexNormals();
    const pieces = [
      [dehors, reflets, 4],
      [dehors, voile, 3],
      [dedans, reflets, 2],
      [culot, reflets, 2],
      [culot, new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, depthWrite: false }), 2],
    ];
    for (const [g, m, ordre] of pieces) {
      const mesh = new Mesh(g, m);
      mesh.renderOrder = ordre;
      secours.add(mesh);
    }
    const buvant = new Mesh(new TorusGeometry(rayon(HAUT) - 0.017, 0.018, 12, 96), reflets);
    buvant.rotation.x = Math.PI / 2;
    buvant.position.y = HAUT;
    buvant.renderOrder = 4;
    const lisere = new Mesh(buvant.geometry, new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }));
    lisere.rotation.x = Math.PI / 2;
    lisere.position.y = HAUT;
    lisere.renderOrder = 3;
    secours.add(buvant, lisere);

    // la paille, en inox
    const paille = new Mesh(new CylinderGeometry(0.052, 0.052, 2.9, 24, 1, true), new MeshStandardMaterial({ color: 0xdfe3e8, metalness: 1, roughness: 0.22, side: DoubleSide }));
    paille.position.set(0.2, 0.86, 0.04);
    paille.rotation.z = -0.15;
    secours.add(paille);

    // la buée : de petites gouttes sur la paroi, plus serrées là où le smoothie est froid
    const NG = 260;
    const gouttes = new InstancedMesh(new SphereGeometry(1, 10, 8), new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transparent: true, opacity: 0.3, envMapIntensity: 2.2, depthWrite: false }), NG);
    for (let i = 0; i < NG; i++) {
      const y = melange(FOND - 0.05, NIVEAU + 0.02, alea() ** 0.8);
      const a = alea() * TAU;
      const r = rayon(y) + 0.002;
      const s = 0.006 + 0.02 * alea() ** 2.6;
      o.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      o.scale.set(s, s * (1 + alea() * 0.9), s * 0.5);
      o.rotation.set(0, a, 0);
      o.updateMatrix();
      gouttes.setMatrixAt(i, o.matrix);
    }
    gouttes.renderOrder = 5;
    secours.add(gouttes);

    // l'ombre, au sol
    const sol = new Mesh(new PlaneGeometry(3.4, 3.4), new MeshBasicMaterial({ map: ombre(), transparent: true, depthWrite: false, toneMapped: false }));
    sol.rotation.x = -Math.PI / 2;
    sol.position.y = BAS - 0.42;
    sol.scale.set(1, 0.55, 1);
    verre.add(sol);
  }

  // --- Les fruits ----------------------------------------------------------------------------------------------
  const boite = new Box3();
  const v3 = new Vector3();
  /** Ramène un objet au centre, sa plus grande dimension valant 1 : tous les fruits se règlent alors pareil. */
  function normer(objet) {
    objet.updateMatrixWorld(true);
    boite.setFromObject(objet);
    const t = boite.getSize(new Vector3());
    boite.getCenter(v3);
    const dedans = new Group().add(objet);
    objet.position.sub(v3);
    dedans.scale.setScalar(1 / Math.max(t.x, t.y, t.z));
    return new Group().add(dedans);
  }

  /** Répartit les morceaux d'un parfum autour du verre, jamais devant lui. */
  function semer(modeles, nombre, tailles) {
    const g = new Group();
    g.userData = { morceaux: [], presence: 0, cible: 0 };
    for (let i = 0; i < nombre; i++) {
      const m = modeles[i % modeles.length].clone();
      const a = ((i + alea() * 0.7) / nombre) * TAU;
      const r = 1.7 + alea() * 1.55;
      let x = Math.cos(a) * r;
      const z = Math.sin(a) * r * 0.75;
      if (Math.abs(x) < 1.4) x = Math.sign(x || 1) * (1.4 + alea() * 0.5);
      const y = (alea() - 0.5) * 3.5;
      const but = new Vector3(x, y, z);
      const taille = melange(tailles[0], tailles[1], alea()) * (1 + z * 0.04);
      const axe = new Vector3(alea() - 0.5, alea() - 0.5, alea() - 0.5).normalize();
      m.quaternion.setFromAxisAngle(axe, alea() * TAU);
      g.userData.morceaux.push({ m, but, taille, axe, depart: m.quaternion.clone(), retard: alea() * 0.45, phase: alea() * TAU, allure: 0.2 + alea() * 0.4 });
      m.scale.setScalar(0);
      g.add(m);
    }
    g.visible = false;
    scene.add(g);
    return g;
  }

  // (les fruits sont petits à l'écran : sur téléphone, leurs images sont réduites d'autant, voir outils3d.js)
  const fichier = (nom) => modele(`/experience/modeles/${nom}.glb`, { petit: !nom.startsWith('verre-') }).catch((e) => (console.warn(nom, e), null));
  /** Un fruit frais brille un peu : un vernis léger par-dessus la matière du modèle. */
  const peau = (objet, rugosite, vernis = 0) =>
    objet?.traverse((o) => {
      if (!o.isMesh) return;
      const m = o.material;
      o.material = new MeshPhysicalMaterial({ map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap, roughness: rugosite, metalness: 0, clearcoat: vernis, clearcoatRoughness: 0.3 });
    });

  /** Pose un verre : debout sur le pied de l'ancien, à la taille qui remplit le milieu de l'écran. */
  function poser(objet, i) {
    peau(objet, 0.9, 0.25);
    const g = normer(objet);
    boite.setFromObject(g);
    g.userData = { taille: 2.95, presence: i ? 0 : 1 };
    g.position.y = BAS - 0.38 - boite.min.y * g.userData.taille;
    g.scale.setScalar(i ? 0 : g.userData.taille);
    g.visible = !i;
    verres[i] = g;
    pivot.add(g);
  }

  async function charger() {
    await document.fonts.load("800 100px 'Bricolage Grotesque'");
    construire();
    const [fraise, banane, myrtille, kiwi, ...coupes] = await Promise.all(['fraise', 'banane', 'myrtille', 'kiwi-moitie', ...PARFUMS.map((p) => `verre-${p.id}`)].map(fichier));

    if (fraise) {
      peau(fraise, 0.62, 0.5);
      groupes[0] = semer([normer(fraise)], 13, [0.6, 1.05]);
    }
    if (banane) {
      peau(banane, 0.75, 0.2);
      groupes[1] = semer([normer(banane)], 10, [1.5, 2.1]);
    }
    if (myrtille) {
      // sa pruine : un voile mat, bleu clair, qui accroche la lumière de biais
      myrtille.traverse((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        o.material = new MeshPhysicalMaterial({ map: m.map, normalMap: m.normalMap, roughness: 0.7, metalness: 0, sheen: 0.6, sheenColor: new Color(0x9fb0ff), sheenRoughness: 0.5 });
      });
      groupes[2] = semer([normer(myrtille)], 26, [0.3, 0.62]);
    }
    if (kiwi) {
      peau(kiwi, 0.72, 0.12);
      groupes[3] = semer([normer(kiwi)], 11, [0.8, 1.25]);
    }
    coupes.forEach((c, i) => c && poser(c, i));
    ecrire(0, 0, true);
  }

  // --- Changement de parfum ------------------------------------------------------------------------------------
  let parfum = 0;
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

    // la couleur : un disque qui s'ouvre depuis le pied du verre
    if (direct) {
      couleur.style.background = p.fond;
    } else {
      clearTimeout(horloge);
      couleur.style.background = couleurNeuve.style.background || couleur.style.background;
      couleurNeuve.classList.add('sans-transition');
      couleurNeuve.style.clipPath = 'circle(0% at 50% 78%)';
      couleurNeuve.style.background = p.fond;
      void couleurNeuve.offsetWidth;
      couleurNeuve.classList.remove('sans-transition');
      couleurNeuve.style.clipPath = 'circle(150% at 50% 78%)';
      horloge = setTimeout(() => (couleur.style.background = p.fond), 1200);
    }

    teinteCible.set(p.liquide);
    if (!direct) lacetCible += TAU * (sens >= 0 ? 1 : -1);
    groupes.forEach((g, k) => g && (g.userData.cible = k === i ? 1 : 0));
    parfum = i;
  }

  // faire tourner le verre à la main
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
  let etroit = false;
  const q = new Quaternion();

  function redim() {
    const { aspect } = ctx.taille;
    camera.aspect = aspect;
    // écran étroit : on recule pour garder le verre et ses fruits dans le cadre
    recul = aspect < 0.8 ? 8.6 / Math.max(0.45, aspect * 1.25) : 8;
    etale = borner(aspect * 0.72, 0.42, 1.45);
    etroit = aspect < 0.8;
    camera.position.set(0, 0.1, recul);
    // grand écran : on vise plus bas, le verre monte et laisse sa place à la phrase, dessous
    camera.lookAt(0, aspect < 0.8 ? 0.35 : -0.5, 0);
    camera.updateProjectionMatrix();
    mots.forEach(ajusterMot);
  }

  const phrase = recit(ctx.el('.smoothies__recit'));

  function maj(t) {
    const dt = ctx.dt;
    const s = ctx.souris;
    phrase.maj(dt, t > ARRETS[0] - 0.03 && t < DEPART);
    // arrivée : la couleur monte comme une lueur, sans bord franc, pendant que les points s'en vont
    const lueur = lisse(t, 0, 0.15);
    fond.style.setProperty('--lueur', `${(lueur * 480).toFixed(2)}vmax`);
    fond.classList.toggle('pleine', lueur >= 1);
    const dedans = t > 0.1 && t < DEPART + 0.1;
    if (dedans !== visible) {
      visible = dedans;
      mots[0].dataset.etat = visible ? 'dedans' : 'dessus';
    }
    // le défilement fait avancer les parfums
    const i = SEUILS.filter((x) => t > x).length;
    if (i !== parfum) ecrire(i, i > parfum ? 1 : -1);

    const entree = sortieDouce(plage(t, 0.05, 0.19));
    const sortie = lisse(t, DEPART, 0.99);
    verre.position.y = (1 - entree) * -4.4 + sortie * 5.2 + 0.05 * Math.sin(ctx.temps * 1.1);
    verre.rotation.z = (1 - entree) * 0.16 - sortie * 0.2 + 0.02 * Math.sin(ctx.temps * 0.8);
    verre.rotation.x = 0.1 + (s.la || s.auto ? -s.ny * 0.08 : 0);
    lacet = suivre(lacet, lacetCible + 0.42 * Math.sin(ctx.temps * 0.45) + (1 - entree) * -1.2, 4.5, dt);
    pivot.rotation.y = lacet;
    teinte.lerp(teinteCible, 1 - Math.exp(-dt * 4));
    liquide.color.copy(teinte);
    // le verre du parfum : l'ancien rentre, le nouveau sort, pendant que tout tourne
    secours.visible = !verres[parfum];
    const libre = verres.every((g, k) => !g || k === parfum || g.userData.presence < 0.12);
    verres.forEach((g, k) => {
      if (!g) return;
      const u = g.userData;
      u.presence = borner(u.presence + (k === parfum && libre ? dt / 0.42 : k === parfum ? 0 : -dt / 0.26));
      g.visible = u.presence > 0.001;
      g.scale.setScalar(u.taille * sortieDouce(u.presence));
    });

    // les fruits : ils arrivent de derrière le verre, flottent, et repartent
    const penche = (s.la || s.auto ? s.nx : 0) * 0.12;
    for (const g of groupes) {
      if (!g) continue;
      const u = g.userData;
      const cible = u.cible * (t > 0.13 && t < DEPART + 0.03 ? 1 : 0);
      u.presence = borner(u.presence + (cible > u.presence ? dt / 1.25 : -dt / 0.7));
      g.visible = u.presence > 0.001;
      if (!g.visible) continue;
      g.rotation.y = suivre(g.rotation.y, penche, 3, dt);
      for (const f of u.morceaux) {
        const k = plage(u.presence, f.retard * 0.55, f.retard * 0.55 + 0.45);
        const e = sortieDouce(k);
        const flotte = Math.sin(ctx.temps * f.allure + f.phase);
        let x = f.but.x * etale;
        let y = f.but.y;
        if (etroit) {
          // écran étroit : les fruits se rangent au-dessus et au-dessous du verre, ou tout contre les bords
          y *= 1.9;
          if (y < -1.7) y = -y * 0.92; // rien en bas : c'est la place de la phrase
          if (Math.abs(y) < 1.9) x = Math.sign(x) * Math.max(Math.abs(x), 1.25);
        }
        f.m.position.set(x * melange(0.2, 1, e), y * melange(0.3, 1, e) + flotte * 0.1, f.but.z * e);
        f.m.scale.setScalar(f.taille * (etroit ? 0.8 : 1) * e * (1 + 0.1 * Math.sin(Math.min(1, k * 1.4) * Math.PI)));
        q.setFromAxisAngle(f.axe, ctx.temps * f.allure * 0.5 + (1 - e) * 2.4);
        f.m.quaternion.copy(f.depart).multiply(q);
      }
    }
  }

  return {
    id: 'smoothies',
    nom: 'Quatre parfums',
    duree: 4.2,
    avance: 0.9,
    theme: 'clair',
    souris: true,
    // un arrêt par parfum ; sans geste du visiteur, la page passe au suivant au bout d'un moment
    arrets: ARRETS.map((t, i) => ({ t, attente: i ? 1.1 : 2, pause: i < ARRETS.length - 1 ? 2.8 : Infinity })),
    // au premier parfum seulement : le verre se prend et se tourne
    geste: (t) => (Math.abs(t - ARRETS[0]) < 0.05 ? { type: 'prise', cle: 'verre', mot: 'Faites tourner le verre', motDoigt: 'Faites tourner le verre' } : null),
    allure: (t) => (t < ARRETS[0] ? { main: 0.36, auto: 0.36 } : t > DEPART ? { main: 0.4, auto: 0.4 } : { main: 0.9, auto: 0.6 }),
    charger,
    redim,
    maj,
    entrer: () => (actif = true),
    sortir: () => ((actif = false), lacher()),
    rendre: (renderer) => renderer.render(scene, camera),
    scenes: () => [[scene, camera]],
  };
}
