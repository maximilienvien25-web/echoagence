// Une table ronde en noyer occupe la moitié de l'écran, et tourne comme un plateau. On la découvre par la fente
// du chapitre précédent : elle est déjà dressée. À chaque cran du défilement un plat arrive devant, se soulève et
// tourne sur lui-même ; son nom s'écrit à gauche.
//
// Pour finir, la lumière baisse et la caméra monte à la verticale : il ne reste de la table qu'un cercle de
// lumière. Le chapitre suivant reprend ce cercle, exactement au même endroit, autour du pied de son robot.
//
// Les plats sont de vrais plats scannés en 3D (voir experience/SOURCES.md) ; le bois vient de Poly Haven.
import { Box3, Color, CylinderGeometry, DirectionalLight, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera, RepeatWrapping, Scene, SpotLight, TorusGeometry, Vector2, Vector3 } from 'three';
import { borner, entreeSortie, lisse, melange, suivre } from '../outils.js';
import { recit } from '../recit.js';
import { modele, texture } from '../outils3d.js';

// largeur : la place que le plat prend sur la table ; assiette : il n'a pas la sienne, on lui en donne une
const PLATS = [
  { fichier: 'pizza', nom: 'Pizza au feu de bois', largeur: 2.25 },
  { fichier: 'bistecca', nom: 'Bistecca alla fiorentina', largeur: 2.15 },
  { fichier: 'burger', nom: 'Burger et frites', largeur: 2.2 },
  { fichier: 'tarte', nom: 'Tarte aux fruits', largeur: 1.4, assiette: true },
];
const RAYON_TABLE = 3.3;
const RAYON_PLATS = 2.05;
const QUART = Math.PI / 2;
const ARRETS = [0.3, 0.43, 0.56, 0.69];
const FIN = [0.74, 0.96]; // la lumière baisse, la caméra monte
export const CERCLE = '#ffc98f'; // la couleur du cercle qui reste (le chapitre suivant la reprend)
/** La part de la demi-hauteur de l'écran que prend le cercle, vu d'en haut : la même dans les deux chapitres. */
export const partCercle = (aspect) => Math.min(0.62, 0.8 * aspect);

export function restaurant(ctx) {
  const fond = ctx.el('.restaurant-fond');
  const page = ctx.el('.restaurant');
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
  let devant = 0; // angle (autour de la table) de la place du plat servi
  let courant = -1;

  async function charger() {
    ctx.renderer.shadowMap.enabled = true;
    ctx.renderer.shadowMap.type = PCFSoftShadowMap;
    scene.environment = ctx.environnement();
    const [bois, rugosite, relief, ...objets] = await Promise.all([
      texture('/experience/bois/bois.webp'),
      texture('/experience/bois/bois-rugosite.webp', false),
      texture('/experience/bois/bois-relief.webp', false),
      ...PLATS.map((p) => modele(`/experience/modeles/${p.fichier}.glb`).catch((e) => (console.warn(p.fichier, e), null))),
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
      oeil0.set(-0.7, 4.9, 6.3);
      vise0.set(0.55, 0, 0.5);
    }
    // d'en haut, la table doit prendre la même place à l'écran que le cercle du chapitre suivant
    haut = RAYON_TABLE / (partCercle(aspect) * Math.tan((camera.fov * Math.PI) / 360));
    camera.updateProjectionMatrix();
  }

  let angle = null;
  function maj(t) {
    const fin = lisse(t, FIN[0], FIN[1]);
    fond.style.opacity = (1 - lisse(fin, 0.3, 0.9)).toFixed(3);
    const dedans = t > 0.25 && t < FIN[0] + 0.02;
    page.classList.toggle('visible', dedans);
    phrase.maj(ctx.dt, t > 0.27 && t < FIN[0] + 0.01);
    // le défilement fait tourner la table d'un quart de tour par plat
    let pos = 0;
    for (let i = 1; i < ARRETS.length; i++) pos += lisse(t, ARRETS[i - 1] + 0.015, ARRETS[i] - 0.01);
    const servi = Math.round(pos);
    if (servi !== courant) ecrire(servi);
    // pendant qu'on la découvre, la table finit de tourner vers le premier plat
    const cible = devant - pos * QUART - (1 - lisse(t, 0, ARRETS[0])) * 0.9 - fin * 0.5;
    angle = angle == null ? cible : suivre(angle, cible, 7, ctx.dt);
    table.rotation.y = -angle;

    // la caméra : de trois quarts, puis à la verticale au-dessus du milieu de la table
    const monte = entreeSortie(fin);
    const sx = socle.position.x;
    const sz = socle.position.z;
    oeil.set(sx, haut, sz + 0.02).sub(oeil0).multiplyScalar(monte).add(oeil0);
    oeil.y += Math.sin(monte * Math.PI) * 2; // elle passe un peu au large, en arc
    vise.set(sx, 0, sz).sub(vise0).multiplyScalar(monte).add(vise0);
    oeil.z += (1 - lisse(t, 0, ARRETS[0])) * 0.9; // et s'approche un peu pendant qu'on découvre la table
    camera.position.copy(oeil);
    camera.lookAt(vise);

    // la lumière baisse ; il ne reste que le bord de la table, en cercle de lumière
    const nuit = lisse(fin, 0.2, 0.85);
    lampe.intensity = 150 * (1 - nuit);
    contre.intensity = 0.9 * (1 - nuit);
    scene.environmentIntensity = 0.42 * (1 - nuit);
    const lueur = lisse(fin, 0.3, 0.92);
    cercle.visible = lueur > 0;
    cercle.material.color.copy(teinte).multiplyScalar(lueur);

    // la place « devant », dans le repère de la scène, pour y braquer la lampe
    const fx = sx + Math.cos(devant) * RAYON_PLATS;
    const fz = sz + Math.sin(devant) * RAYON_PLATS;
    lampe.position.set(fx - 2.2, 6.2, fz + 2.6);
    lampe.target.position.set(fx, 0, fz);
    plats.forEach((p, k) => {
      const proche = borner(1 - Math.abs(pos - k) * 1.6) * (t > 0.16 ? 1 : 0) * (1 - lisse(fin, 0, 0.3));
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
    duree: 5.4,
    avance: 1.5, // la table est là dès que le trait s'ouvre
    theme: 'sombre',
    // un arrêt par plat ; sans geste du visiteur, la table passe au suivant au bout d'un moment
    arrets: ARRETS.map((t, i) => ({ t, attente: i ? 1.1 : 2, pause: i < ARRETS.length - 1 ? 3 : Infinity })),
    allure: (t) => (t > ARRETS[3] + 0.01 ? { main: 0.42, auto: 0.42 } : t > ARRETS[0] ? { main: 0.8, auto: 0.5 } : null),
    charger,
    redim,
    maj,
    sortir: () => (angle = null),
    rendre: (renderer) => plats.length && renderer.render(scene, camera),
  };
}
