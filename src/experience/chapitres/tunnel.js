// Un couloir à huit côtés, tapissé de photos. Le défilement fait avancer dedans ; le couloir tourne sur
// lui-même à mesure qu'on s'enfonce, et chaque anneau est un peu décalé du précédent, en hélice.
// On y entre par un « o » du chapitre précédent : le couloir est donc là, et avance déjà, avant d'être vu en entier.
// Au bout, la salle du restaurant : le chapitre suivant pose son image derrière la toile, et on la voit par l'ouverture
// du couloir, d'abord petite et lointaine, puis de plus en plus grande, jusqu'à ce qu'on y débouche (Maximilien,
// 2 janvier : « une meilleure transition entre les images autour et les plats » ; avant, on sortait dans le noir).
import { Fog, Group, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, Vector3 } from 'three';
import { melange, plage, suivre } from '../outils.js';
import { recit } from '../recit.js';
import { texture } from '../outils3d.js';

const COTES = 8;
const ANNEAUX = 15;
const RAYON = 2.3;
const LARGEUR = 2 * RAYON * Math.tan(Math.PI / COTES) * 0.9;
const PROFONDEUR = LARGEUR * 1.3;
const PAS = PROFONDEUR + 0.22;
const LONGUEUR = ANNEAUX * PAS;
export const SORTI = 0.86; // la part du chapitre où l'on est sorti du couloir
export const DUREE_TUNNEL = 4.2;

export function tunnel(ctx) {
  const phrase = recit(ctx.el('.tunnel__recit'));
  const scene = new Scene();
  scene.fog = new Fog(0x000000, 3, 20);
  const camera = new PerspectiveCamera(74, 1, 0.05, 60);
  const tube = new Group();
  scene.add(tube);
  const panneau = new PlaneGeometry(LARGEUR, PROFONDEUR);
  const panneaux = [];
  const X = new Vector3();
  const Y = new Vector3(0, 0, -1);
  const Z = new Vector3();
  const m = new Matrix4();
  for (let k = 0; k < ANNEAUX; k++) {
    for (let j = 0; j < COTES; j++) {
      const a = (j / COTES) * Math.PI * 2 + k * 0.13;
      const p = new Mesh(panneau, new MeshBasicMaterial({ color: 0x15151a, toneMapped: false }));
      p.position.set(Math.cos(a) * RAYON, Math.sin(a) * RAYON, -k * PAS);
      // à plat contre la paroi, face tournée vers l'axe, le haut de la photo vers le fond du couloir
      X.set(-Math.sin(a), Math.cos(a), 0);
      Z.set(-Math.cos(a), -Math.sin(a), 0);
      p.quaternion.setFromRotationMatrix(m.makeBasis(X, Y, Z));
      tube.add(p);
      panneaux.push(p);
    }
  }
  /** Plaque une photo sur un panneau, recadrée pour le remplir sans se déformer. */
  function habiller(p, t) {
    const fi = t.image.width / t.image.height;
    const fp = LARGEUR / PROFONDEUR;
    if (fi > fp) {
      t.repeat.set(fp / fi, 1);
      t.offset.set((1 - fp / fi) / 2, 0);
    } else {
      t.repeat.set(1, fi / fp);
      t.offset.set(0, (1 - fi / fp) / 2);
    }
    p.material.map = t;
    p.material.color.set(0xffffff);
    p.material.needsUpdate = true;
  }
  const adresse = (i) => `/experience/images/${String((i * 7) % 110 + 1).padStart(3, '0')}.webp`;
  async function charger() {
    // les trois premiers anneaux d'abord ; le reste arrive pendant qu'on avance
    const poser = (i) => texture(adresse(i)).then((t) => habiller(panneaux[i], t), () => {});
    await Promise.all(panneaux.slice(0, COTES * 3).map((_, i) => poser(i)));
    (async () => {
      for (let i = COTES * 3; i < panneaux.length; i += COTES) await Promise.all(panneaux.slice(i, i + COTES).map((_, k) => poser(i + k)));
    })();
  }

  let regardX = 0;
  let regardY = 0;
  function redim() {
    camera.aspect = ctx.taille.aspect;
    camera.fov = ctx.taille.aspect < 0.8 ? 96 : 74;
    camera.updateProjectionMatrix();
  }
  function maj(t) {
    const s = ctx.souris;
    phrase.maj(ctx.dt, t > 0.22 && t < 0.55);
    // on avance : lentement d'abord, puis de plus en plus franchement
    const k = plage(t, 0, SORTI);
    // (jusqu'après le dernier anneau : il ne reste alors que le noir)
    camera.position.z = melange(2.2, -LONGUEUR - PAS * 0.6, k * k * 0.55 + k * 0.45);
    tube.rotation.z = k * Math.PI * 1.35 + ctx.temps * 0.025;
    regardX = suivre(regardX, s.la ? s.nx * 0.16 : 0, 3, ctx.dt);
    regardY = suivre(regardY, s.la ? s.ny * 0.12 : 0, 3, ctx.dt);
    camera.rotation.set(regardY, -regardX, 0);
    scene.fog.far = melange(14, 22, k);
  }

  return { id: 'tunnel', nom: 'Tunnel d’images', duree: DUREE_TUNNEL, avance: 1, theme: 'sombre', allure: () => ({ auto: 0.55 }), charger, redim, maj, rendre: (renderer) => renderer.render(scene, camera), scenes: () => [[scene, camera]] };
}
