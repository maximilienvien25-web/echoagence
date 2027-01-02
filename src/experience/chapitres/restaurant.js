// Une table ronde en noyer occupe la moitié de l'écran, et tourne comme un plateau. On y arrive par le couloir du
// chapitre précédent : la salle se voit d'abord au bout du couloir, par son ouverture, et grandit à mesure qu'on avance ;
// quand on y débouche, la table monte dans l'image, déjà dressée, et sa lampe s'allume. À chaque cran du défilement un plat arrive devant, se soulève et
// tourne sur lui-même ; son nom s'écrit à gauche.
//
// Pour finir, la lumière baisse et la caméra monte à la verticale : il ne reste de la table qu'un cercle de
// lumière. Le chapitre suivant reprend ce cercle, exactement au même endroit, autour du pied de son robot.
//
// Les plats sont de vrais plats scannés en 3D (voir experience/SOURCES.md) ; le bois vient de Poly Haven.
// Autour, la salle : une image floue de restaurant, le soir, posée derrière la toile (faite pour la page). Sur la
// table, entre les plats : des bougies au milieu, et à chaque place un verre de vin, une serviette et ses couverts,
// fabriqués ici en formes simples.
import { BoxGeometry, Box3, Color, CylinderGeometry, DirectionalLight, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PerspectiveCamera, PointLight, RepeatWrapping, Scene, SphereGeometry, SpotLight, TorusGeometry, Vector2, Vector3 } from 'three';
import { borner, entreeSortie, lisse, melange, suivre } from '../outils.js';
import { recit } from '../recit.js';
import { LEGER, lumiere, modele, texture } from '../outils3d.js';
import { DUREE_TUNNEL, SORTI } from './tunnel.js';

// largeur : la place que le plat prend sur la table ; assiette : il n'a pas la sienne, on lui en donne une
// Quatre plats photographiés en 3D par des professionnels, pris dans leur définition d'origine sur Sketchfab (voir
// experience/SOURCES.md) : image de couleur en 4096 points sur ordinateur (`<fichier>.glb`), en 2048 dans le fichier
// du téléphone (`<fichier>-leger.glb`), où l'on en garde 1536. Jusqu'au 2 janvier, c'étaient des copies réduites à
// 1024 points : « ils sont les 4 moches », Maximilien.
const PLATS = [
  { fichier: 'pizza', nom: 'Pizza au feu de bois', largeur: 2.25 },
  { fichier: 'bistecca', nom: 'Bistecca alla fiorentina', largeur: 2.15 },
  { fichier: 'pates', nom: 'Penne, tomate et basilic', largeur: 1.85 },
  { fichier: 'tarte', nom: 'Tarte au citron meringuée', largeur: 1.24, assiette: true },
];
const RAYON_TABLE = 3.3;
const RAYON_PLATS = 2.05;
const QUART = Math.PI / 2;
// Le chapitre commence dans le couloir, AVANCE écrans avant sa fin : la salle est alors au bout. Le reste se compte
// depuis le moment où l'on débouche (SALLE) : r() place un instant de la table, de 0 à 1, dans le chapitre entier.
const AVANCE = 1.7;
const TABLE = 4.4; // la durée de ce qui se passe à table, en écrans
const SALLE = AVANCE - (1 - SORTI) * DUREE_TUNNEL; // de l'entrée du chapitre à la sortie du couloir, en écrans
const DUREE = SALLE + 0.1 + TABLE;
const r = (x) => (SALLE + 0.1 + x * TABLE) / DUREE;
const DEBOUCHE = SALLE / DUREE; // on sort du couloir
const MONTE = [DEBOUCHE - 0.02, r(0.12)]; // la table monte dans l'image, sa lampe s'allume
const ARRETS = [0.14, 0.3, 0.46, 0.62].map(r);
const FIN = [0.68, 0.95].map(r); // la lumière baisse, la caméra monte
export const CERCLE = '#ffc98f'; // la couleur du cercle qui reste (le chapitre suivant la reprend)
/** La part de la demi-hauteur de l'écran que prend le cercle, vu d'en haut : la même dans les deux chapitres. */
export const partCercle = (aspect) => Math.min(0.62, 0.8 * aspect);

export function restaurant(ctx) {
  const fond = ctx.el('.restaurant-fond');
  const page = ctx.el('.restaurant');
  const voile = ctx.el('.restaurant__voile');
  const elNom = ctx.el('.restaurant__nom');
  const phrase = recit(ctx.el('.restaurant__recit'));

  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 80);
  const table = new Group(); // tout ce qui est posé dessus tourne avec elle
  const socle = new Group();
  socle.add(table);
  scene.add(socle);
  // une lampe chaude au-dessus du plat servi, une lueur froide en face pour décoller les bords
  const lampe = new SpotLight(0xffe2bd, 150, 22, 0.52, 0.7, 1.6);
  lampe.castShadow = true;
  lampe.shadow.mapSize.set(1536, 1536);
  lampe.shadow.bias = -0.0004;
  lampe.shadow.radius = 5;
  const contre = new DirectionalLight(0x9db8ff, 0.9);
  contre.position.set(4, 3, -6);
  scene.add(lampe, lampe.target, contre);
  const cercle = new Mesh(new TorusGeometry(RAYON_TABLE, 0.02, 8, 200), new MeshBasicMaterial({ color: 0x000000, toneMapped: false }));
  cercle.rotation.x = Math.PI / 2;
  cercle.visible = false;
  socle.add(cercle);
  const teinte = new Color(CERCLE);
  const plats = [];
  const flammes = [];
  const verrerie = []; // les matières des verres : elles s'éteignent avec la salle
  const lueurBougies = new PointLight(0xffb066, 0, 9, 1.6);
  let devant = 0; // angle (autour de la table) de la place du plat servi
  let courant = -1;

  async function charger() {
    scene.environment = ctx.environnement();
    const [bois, rugosite, relief, ...objets] = await Promise.all([
      texture('/experience/bois/bois.webp'),
      texture('/experience/bois/bois-rugosite.webp', false),
      texture('/experience/bois/bois-relief.webp', false),
      ...PLATS.map((p) => modele(`/experience/modeles/${p.fichier}${LEGER ? '-leger' : ''}.glb`, { max: 1536 }).catch((e) => (console.warn(p.fichier, e), null))),
    ]);
    for (const t of [bois, rugosite, relief]) {
      t.wrapS = t.wrapT = RepeatWrapping;
      t.repeat.set(2.2, 2.2);
      t.anisotropy = 8;
    }
    const plateau = new Mesh(new CylinderGeometry(RAYON_TABLE, RAYON_TABLE - 0.05, 0.14, 128), new MeshStandardMaterial({ map: bois, roughnessMap: rugosite, normalMap: relief, normalScale: new Vector2(0.6, 0.6), color: 0xb9a48f }));
    plateau.position.y = -0.07;
    plateau.receiveShadow = true;
    table.add(plateau);
    dresser();

    // l'assiette : un creux plat et une aile relevée, en porcelaine
    const profil = [[0, 0.02], [0.62, 0.02], [0.72, 0.035], [0.98, 0.1], [1.0, 0.112], [0.985, 0.12], [0.7, 0.05], [0.6, 0.04], [0, 0.04]].map(([r, y]) => new Vector2(r, y));
    const assiette = new LatheGeometry(profil, 72);
    assiette.computeVertexNormals();
    const porcelaine = new MeshPhysicalMaterial({ color: 0xe9e4dc, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.12 });
    const boite = new Box3();
    const mesure = new Vector3();
    PLATS.forEach((p, i) => {
      const place = new Group(); // fixe sur la table
      const a = i * QUART;
      place.position.set(Math.cos(a) * RAYON_PLATS, 0, Math.sin(a) * RAYON_PLATS);
      const leve = new Group(); // se soulève et tourne quand le plat est servi
      if (p.assiette) {
        const as = new Mesh(assiette, porcelaine);
        as.castShadow = as.receiveShadow = true;
        leve.add(as);
      }
      const objet = objets[i];
      if (objet) {
        // chaque scan a sa taille : on le ramène à la place prévue, posé sur la table, centré
        boite.setFromObject(objet).getSize(mesure);
        objet.scale.multiplyScalar(p.largeur / Math.max(mesure.x, mesure.z));
        objet.updateMatrixWorld(true);
        boite.setFromObject(objet).getCenter(mesure);
        objet.position.x -= mesure.x;
        objet.position.z -= mesure.z;
        objet.position.y += (p.assiette ? 0.035 : 0) - boite.min.y;
        objet.traverse((o) => {
          if (!o.isMesh) return;
          // certains scans sont livrés « sans éclairage » (leur photo telle quelle) : on leur rend une vraie matière,
          // pour qu'ils prennent la lumière de la lampe, ses ombres, et s'éteignent avec elle
          if (o.material.isMeshBasicMaterial) o.material = new MeshStandardMaterial({ map: o.material.map, roughness: 0.6 });
          else if (o.material.emissiveMap) Object.assign(o.material, { map: o.material.map ?? o.material.emissiveMap, emissiveMap: null, emissiveIntensity: 0, roughness: 0.6, metalness: 0 });
          o.material.color?.set(0xffffff);
          o.castShadow = o.receiveShadow = true;
        });
        leve.add(objet);
      }
      place.add(leve);
      table.add(place);
      plats.push({ place, leve, hauteur: 0 });
    });
  }

  /** Ce qu'on trouve sur une table de restaurant, entre les plats : bougies, verres, serviettes, couverts. */
  function dresser() {
    const ombres = (m) => ((m.castShadow = m.receiveShadow = true), m);
    const inox = new MeshStandardMaterial({ color: 0xd9dde2, metalness: 1, roughness: 0.24 });
    const lin = new MeshStandardMaterial({ color: 0x23302b, roughness: 0.96 });
    const cire = new MeshPhysicalMaterial({ color: 0xf1e6cf, roughness: 0.55, sheen: 0.4, sheenColor: new Color(0xffd9a8) });
    const laiton = new MeshStandardMaterial({ color: 0x9a7a45, metalness: 1, roughness: 0.32 });
    const vin = new MeshPhysicalMaterial({ color: 0x4a0612, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
    // le verre : seuls ses reflets s'ajoutent à ce qu'il y a derrière, plus un voile très léger
    const reflets = lumiere(new MeshPhysicalMaterial({ color: 0x000000, roughness: 0.03, envMapIntensity: 2.4, clearcoat: 1, clearcoatRoughness: 0.02, side: DoubleSide }));
    const voile = new MeshBasicMaterial({ color: 0xfff3e2, transparent: true, opacity: 0.05, depthWrite: false, side: DoubleSide });
    verrerie.push([reflets, 1], [voile, 0.05]);

    // au milieu : trois bougies sur un plateau de laiton
    const milieu = new Group();
    const dessous = ombres(new Mesh(new CylinderGeometry(0.62, 0.6, 0.035, 64), laiton));
    dessous.position.y = 0.018;
    milieu.add(dessous);
    const flamme = new SphereGeometry(0.045, 16, 12);
    [
      [0.2, 0.08, 0.95, 0.13],
      [-0.24, 0.12, 0.62, 0.15],
      [0.02, -0.26, 0.38, 0.17],
    ].forEach(([x, z, h, r]) => {
      const bougie = ombres(new Mesh(new CylinderGeometry(r, r, h, 32), cire));
      bougie.position.set(x, 0.035 + h / 2, z);
      const meche = new Mesh(new CylinderGeometry(0.008, 0.008, 0.06, 6), new MeshBasicMaterial({ color: 0x1a1410 }));
      meche.position.set(x, 0.035 + h + 0.03, z);
      const f = new Mesh(flamme, new MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
      const feu = new Group().add(f);
      feu.position.set(x, 0.035 + h + 0.1, z);
      feu.scale.set(0.75, 2.1, 0.75);
      // (une flamme : blanche au cœur, orangée par la lueur qui l'entoure)
      const halo = new Mesh(new SphereGeometry(0.12, 20, 14), lumiere(new MeshBasicMaterial({ color: 0xff8a2c, opacity: 0.13, toneMapped: false })));
      halo.position.copy(feu.position);
      halo.userData.halo = true;
      flammes.push(f, halo);
      milieu.add(bougie, meche, feu, halo);
    });
    lueurBougies.position.set(0, 1.25, 0);
    milieu.add(lueurBougies);
    table.add(milieu);

    // les formes d'un verre à vin, d'un couteau et d'une fourchette
    const profilVerre = [[0.001, 0.004], [0.17, 0.004], [0.175, 0.012], [0.03, 0.03], [0.014, 0.06], [0.012, 0.36], [0.03, 0.4], [0.13, 0.5], [0.165, 0.62], [0.16, 0.76], [0.135, 0.9]].map(([r, y]) => new Vector2(r, y));
    const verre = new LatheGeometry(profilVerre, 48);
    const profilVin = [[0.001, 0.41], [0.03, 0.412], [0.125, 0.505], [0.158, 0.62], [0.001, 0.62]].map(([r, y]) => new Vector2(r, y));
    const dansLeVerre = new LatheGeometry(profilVin, 48);
    for (const g of [verre, dansLeVerre]) g.computeVertexNormals();
    const piece = (l, h, p, x, y, z, m = inox) => {
      const b = ombres(new Mesh(new BoxGeometry(l, h, p), m));
      b.position.set(x, y, z);
      return b;
    };
    const couteau = () => new Group().add(piece(0.04, 0.018, 0.4, 0, 0.009, 0.26), piece(0.052, 0.008, 0.5, 0.004, 0.005, -0.19));
    const fourchette = () => {
      const g = new Group().add(piece(0.04, 0.018, 0.5, 0, 0.009, 0.24), piece(0.022, 0.012, 0.16, 0, 0.008, -0.08), piece(0.072, 0.01, 0.07, 0, 0.007, -0.19));
      for (let k = 0; k < 4; k++) g.add(piece(0.009, 0.008, 0.2, -0.0315 + k * 0.021, 0.007, -0.32));
      return g;
    };

    // quatre places, entre les plats : le verre vers le bord, la serviette et ses couverts vers le milieu
    for (let i = 0; i < 4; i++) {
      const a = i * QUART + QUART / 2;
      const place = new Group();
      place.position.set(Math.cos(a) * 2.02, 0, Math.sin(a) * 2.02);
      place.rotation.y = -a + Math.PI / 2; // son axe long pointe vers le milieu de la table
      const serviette = piece(0.4, 0.028, 0.98, 0, 0.015, 0, lin);
      const pli = piece(0.4, 0.014, 0.26, 0, 0.036, 0.32, lin);
      const c = couteau();
      c.position.set(0.085, 0.03, -0.06);
      const f = fourchette();
      f.position.set(-0.085, 0.03, -0.06);
      place.add(serviette, pli, c, f);
      const pied = new Group();
      const paroi = new Mesh(verre, reflets);
      paroi.renderOrder = 3;
      const buee = new Mesh(verre, voile);
      buee.renderOrder = 2;
      pied.add(paroi, buee, ombres(new Mesh(dansLeVerre, vin)));
      pied.position.set(i % 2 ? 0.34 : -0.34, 0, -0.78);
      pied.scale.setScalar(1.12);
      place.add(pied);
      table.add(place);
    }
  }

  function ecrire(i) {
    courant = i;
    elNom.classList.add('change');
    setTimeout(() => {
      elNom.textContent = PLATS[courant].nom;
      elNom.classList.remove('change');
    }, 240);
  }

  let etroit = false;
  const oeil = new Vector3();
  const vise = new Vector3();
  const oeil0 = new Vector3();
  const vise0 = new Vector3();
  let haut = 18;
  function redim() {
    const { aspect } = ctx.taille;
    etroit = aspect < 0.9;
    camera.aspect = aspect;
    if (etroit) {
      // écran étroit : la table en haut, le texte en bas
      socle.position.set(0.9, 0, -0.6);
      devant = Math.PI * 0.72;
      oeil0.set(-0.4, 8.6, 8.4);
      vise0.set(-0.5, 0, 2.2);
    } else {
      // la table déborde à droite : on n'en voit que la moitié
      socle.position.set(2.55, 0, 0.2);
      devant = Math.PI * 0.86;
      oeil0.set(-0.7, 4.0, 7.1);
      vise0.set(0.55, 0.55, 0.3);
    }
    // d'en haut, la table doit prendre la même place à l'écran que le cercle du chapitre suivant
    haut = RAYON_TABLE / (partCercle(aspect) * Math.tan((camera.fov * Math.PI) / 360));
    camera.updateProjectionMatrix();
  }

  let angle = null;
  let tc = 0; // où en est le chapitre
  function maj(t) {
    const fin = lisse(t, FIN[0], FIN[1]);
    tc = t;
    // l'arrivée : la salle s'allume au bout du couloir (derrière la toile : on la voit par son ouverture)
    const arrive = entreeSortie(lisse(t, MONTE[0], MONTE[1]));
    voile.style.opacity = '0';
    fond.style.opacity = (lisse(t, 0, 0.05) * (1 - lisse(fin, 0.3, 0.9))).toFixed(3);
    const dedans = t > ARRETS[0] - 0.05 && t < FIN[0] + 0.02;
    page.classList.toggle('visible', dedans);
    phrase.maj(ctx.dt, t > ARRETS[0] - 0.03 && t < FIN[0] + 0.01);
    // le défilement fait tourner la table d'un quart de tour par plat
    let pos = 0;
    for (let i = 1; i < ARRETS.length; i++) pos += lisse(t, ARRETS[i - 1] + 0.015, ARRETS[i] - 0.01);
    const servi = Math.round(pos);
    if (servi !== courant) ecrire(servi);
    // pendant qu'on la découvre, la table finit de tourner vers le premier plat
    const cible = devant - pos * QUART - (1 - lisse(t, DEBOUCHE, ARRETS[0])) * 0.9 - fin * 0.5;
    angle = angle == null ? cible : suivre(angle, cible, 7, ctx.dt);
    table.rotation.y = -angle;

    // la caméra : de trois quarts, puis à la verticale au-dessus du milieu de la table
    const monte = entreeSortie(fin);
    const sx = socle.position.x;
    const sz = socle.position.z;
    oeil.set(sx, haut, sz + 0.02).sub(oeil0).multiplyScalar(monte).add(oeil0);
    oeil.y += Math.sin(monte * Math.PI) * 2; // elle passe un peu au large, en arc
    vise.set(sx, 0, sz).sub(vise0).multiplyScalar(monte).add(vise0);
    // on débouche du couloir : la caméra finit sa course vers la table, qui monte dans l'image
    oeil.z += (1 - entreeSortie(lisse(t, DEBOUCHE - 0.02, ARRETS[0]))) * 2.6;
    socle.position.y = -(1 - arrive) * 9; // (d'assez bas pour entrer dans l'image par son bord, sans y surgir)
    camera.position.copy(oeil);
    camera.lookAt(vise);

    // la lumière baisse ; il ne reste que le bord de la table, en cercle de lumière
    const nuit = lisse(fin, 0.2, 0.85);
    const jour = lisse(arrive, 0.25, 1);
    lampe.intensity = 150 * (1 - nuit) * jour;
    contre.intensity = 0.9 * (1 - nuit) * jour;
    scene.environmentIntensity = 0.42 * (1 - nuit) * (0.04 + 0.96 * lisse(arrive, 0.03, 0.7));
    // les bougies : la flamme tremble un peu, et s'éteint avec le reste
    const tremble = 1 + 0.08 * Math.sin(ctx.temps * 11) + 0.06 * Math.sin(ctx.temps * 17.3 + 1);
    lueurBougies.intensity = 5.5 * tremble * (1 - nuit);
    for (const [m, o] of verrerie) m.opacity = o * (1 - nuit);
    flammes.forEach((f, k) => {
      f.scale.set(1, 1 + 0.12 * Math.sin(ctx.temps * 9 + k * 2.1), 1);
      if (f.userData.halo) f.material.opacity = 0.13 * tremble * (1 - nuit);
      else f.material.color.set(0xfff1cf).multiplyScalar(1 - nuit);
      f.visible = nuit < 0.98;
    });
    const lueur = lisse(fin, 0.3, 0.92);
    cercle.visible = lueur > 0;
    cercle.material.color.copy(teinte).multiplyScalar(lueur);

    // la place « devant », dans le repère de la scène, pour y braquer la lampe
    const fx = sx + Math.cos(devant) * RAYON_PLATS;
    const fz = sz + Math.sin(devant) * RAYON_PLATS;
    lampe.position.set(fx - 2.2, 6.2, fz + 2.6);
    lampe.target.position.set(fx, 0, fz);
    plats.forEach((p, k) => {
      const proche = borner(1 - Math.abs(pos - k) * 1.6) * (t > ARRETS[0] - 0.1 ? 1 : 0) * (1 - lisse(fin, 0, 0.3));
      p.hauteur = suivre(p.hauteur, proche, 5, ctx.dt);
      const e = p.hauteur;
      p.leve.position.y = e * 0.34 + e * 0.03 * Math.sin(ctx.temps * 1.3);
      p.leve.scale.setScalar(melange(0.86, 1.12, e));
      p.leve.rotation.y += ctx.dt * (0.1 + 0.55 * e) * (1 - nuit);
      p.leve.rotation.x = e * -0.1;
    });
  }

  return {
    id: 'restaurant',
    nom: 'La table',
    duree: DUREE,
    avance: AVANCE, // juste la fin du couloir, déjà noire
    theme: 'sombre',
    // un arrêt par plat ; sans geste du visiteur, la table passe au suivant au bout d'un moment
    arrets: ARRETS.map((t, i) => ({ t, attente: i ? 1.1 : 2, pause: i < ARRETS.length - 1 ? 3 : Infinity })),
    allure: (t) => (t > ARRETS[3] + 0.01 ? { main: 0.42, auto: 0.42 } : t > ARRETS[0] ? { main: 0.8, auto: 0.5 } : t > DEBOUCHE - 0.03 ? { main: 0.7, auto: 0.5 } : null),
    charger,
    redim,
    maj,
    sortir: () => (angle = null),
    // (dans le couloir, la table n'est pas dessinée : elle passerait devant ses parois)
    rendre: (renderer) => plats.length && tc > MONTE[0] && renderer.render(scene, camera),
    scenes: () => [[scene, camera]],
  };
}
