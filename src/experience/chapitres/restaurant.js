// La carte d'un restaurant (inventé pour la démonstration) : une table ronde en noyer occupe la moitié de
// l'écran, et tourne comme un plateau. À chaque cran du défilement un plat arrive devant, se soulève et tourne
// sur lui-même ; sa description s'écrit à gauche.
// Les plats sont des scans 3D de Poly Haven (domaine public), le bois de la table aussi.
import { Box3, CylinderGeometry, DirectionalLight, Group, LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera, RepeatWrapping, Scene, SpotLight, Vector2, Vector3 } from 'three';
import { borner, lisse, melange, plage, sortieDouce, suivre } from '../outils.js';
import { modele, texture } from '../outils3d.js';

const PLATS = [
  { fichier: 'croissant', nom: 'Croissant pur beurre', texte: 'Feuilletage de trois jours, beurre de baratte, sorti du four ce matin.', prix: '2,40 €', echelle: 6.4 },
  { fichier: 'gateau-carotte', nom: 'Carrot cake', texte: 'Carottes râpées, noix, cannelle, et un glaçage au fromage frais.', prix: '6,50 €', echelle: 5.6 },
  { fichier: 'gateau-fraise', nom: 'Fondant chocolat-fraise', texte: 'Chocolat noir, fraises fraîches coupées, éclats de cacao.', prix: '7,00 €', echelle: 5.4 },
  { fichier: 'poires', nom: 'Poires du verger', texte: 'Des poires nashi, croquantes et juteuses, servies entières.', prix: '4,00 €', echelle: 7 },
];
const RAYON_TABLE = 3.3;
const RAYON_PLATS = 2.05;
const QUART = Math.PI / 2;

export function restaurant(ctx) {
  const fond = ctx.el('.restaurant-fond');
  const page = ctx.el('.restaurant');
  const fiche = ctx.el('.restaurant__plat');
  const elNum = ctx.el('.restaurant__num');
  const elNom = ctx.el('.restaurant__nom');
  const elTexte = ctx.el('.restaurant__desc');
  const elPrix = ctx.el('.restaurant__prix');

  const scene = new Scene();
  scene.environmentIntensity = 0.42;
  const camera = new PerspectiveCamera(32, 1, 0.1, 60);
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
      ...PLATS.map((p) => modele(`/experience/modeles/${p.fichier}.glb`)),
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
    const centre = new Vector3();
    PLATS.forEach((p, i) => {
      const place = new Group(); // fixe sur la table
      const a = i * QUART;
      place.position.set(Math.cos(a) * RAYON_PLATS, 0, Math.sin(a) * RAYON_PLATS);
      const leve = new Group(); // se soulève et tourne quand le plat est servi
      const as = new Mesh(assiette, porcelaine);
      as.castShadow = as.receiveShadow = true;
      const objet = objets[i];
      objet.scale.setScalar(p.echelle);
      objet.updateMatrixWorld(true);
      boite.setFromObject(objet).getCenter(centre);
      objet.position.set(-centre.x, 0.04 - boite.min.y, -centre.z);
      objet.traverse((o) => o.isMesh && ((o.castShadow = true), (o.receiveShadow = true)));
      leve.add(as, objet);
      place.add(leve);
      table.add(place);
      plats.push({ place, leve, hauteur: 0 });
    });
  }

  function ecrire(i) {
    courant = i;
    fiche.classList.add('change');
    setTimeout(() => {
      const p = PLATS[i];
      elNum.textContent = `${i + 1} / ${PLATS.length}`;
      elNom.textContent = p.nom;
      elTexte.textContent = p.texte;
      elPrix.textContent = p.prix;
      fiche.classList.remove('change');
    }, 240);
  }

  let etroit = false;
  function redim() {
    const { aspect } = ctx.taille;
    etroit = aspect < 0.9;
    camera.aspect = aspect;
    if (etroit) {
      // écran étroit : la table en haut, le texte en bas
      socle.position.set(0.9, 0, -0.6);
      devant = Math.PI * 0.72;
      camera.position.set(-0.4, 8.6, 8.4);
      camera.lookAt(-0.5, 0, 2.2);
    } else {
      // la table déborde à droite : on n'en voit que la moitié
      socle.position.set(2.55, 0, 0.2);
      devant = Math.PI * 0.86;
      camera.position.set(-0.7, 4.9, 6.3);
      camera.lookAt(0.55, 0, 0.5);
    }
    camera.updateProjectionMatrix();
  }

  let angle = 0;
  function maj(t) {
    fond.style.opacity = lisse(t, 0, 0.07).toFixed(3);
    const dedans = t > 0.1 && t < 0.93;
    page.classList.toggle('visible', dedans);
    // le défilement fait tourner la table d'un quart de tour par plat, avec un temps d'arrêt sur chacun
    const u = plage(t, 0.14, 0.9) * PLATS.length;
    const i = Math.min(PLATS.length - 1, Math.floor(u));
    const pos = Math.min(PLATS.length - 1, i + lisse(u - i, 0.6, 0.96));
    const servi = Math.round(pos);
    if (servi !== courant) ecrire(servi);
    const arrivee = sortieDouce(plage(t, 0.02, 0.16));
    const depart = lisse(t, 0.92, 1);
    angle = suivre(angle, devant - pos * QUART - (1 - arrivee) * 2.2, 7, ctx.dt);
    table.rotation.y = -angle;
    socle.position.y = (1 - arrivee) * -3.2 - depart * 3.6;
    socle.rotation.z = (1 - arrivee) * 0.18;

    // la place « devant », dans le repère de la scène, pour y braquer la lampe
    const fx = socle.position.x + Math.cos(devant) * RAYON_PLATS;
    const fz = socle.position.z + Math.sin(devant) * RAYON_PLATS;
    lampe.position.set(fx - 2.2, 6.2 + socle.position.y, fz + 2.6);
    lampe.target.position.set(fx, socle.position.y, fz);
    plats.forEach((p, k) => {
      const proche = borner(1 - Math.abs(pos - k) * 1.6);
      p.hauteur = suivre(p.hauteur, proche, 5, ctx.dt);
      const e = p.hauteur;
      p.leve.position.y = e * 0.34 + e * 0.03 * Math.sin(ctx.temps * 1.3);
      p.leve.scale.setScalar(melange(0.86, 1.12, e));
      p.leve.rotation.y += ctx.dt * (0.1 + 0.55 * e);
      p.leve.rotation.x = e * -0.1;
    });
  }

  return { id: 'restaurant', nom: 'Démonstration : carte de restaurant', duree: 4.6, avance: 0.3, theme: 'sombre', charger, redim, maj, rendre: (renderer) => plats.length && renderer.render(scene, camera) };
}
