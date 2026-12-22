// Chargement des objets et des images pour les scènes 3D de l'expérience.
import { AddEquation, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, SRGBColorSpace, TextureLoader } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const textures = new TextureLoader();

/** Un objet .glb (compressé meshopt). */
export const modele = (url) => gltf.loadAsync(url).then((g) => g.scene);
/** Un objet animé : rend l'objet (scene) et ses animations (animations). */
export const modeleAnime = (url) => gltf.loadAsync(url);

/** Une image à plaquer sur un objet ; couleur : vrai pour une photo, faux pour un relief ou une rugosité. */
export const texture = (url, couleur = true) =>
  textures.loadAsync(url).then((t) => {
    if (couleur) t.colorSpace = SRGBColorSpace;
    return t;
  });

/**
 * Mélange « lumière ajoutée » : la matière ajoute sa lumière à ce qu'il y a derrière elle, y compris la page
 * elle-même (la toile est transparente). Le mélange additif ordinaire de three.js rendrait la toile opaque.
 *
 * L'opacité écrite doit valoir l'intensité de la lumière : une couleur posée sur une opacité nulle est jetée par
 * le navigateur à l'affichage (Chrome, sur un vrai écran), alors qu'elle passe dans une capture sans interface.
 * Une matière faite à la main écrit donc vec4(lumiere, intensite) ; une matière de three.js passe par lumiere().
 */
export const LUMIERE = {
  transparent: true,
  depthWrite: false,
  blending: CustomBlending,
  blendEquation: AddEquation,
  blendSrc: OneFactor,
  blendDst: OneFactor,
  blendSrcAlpha: OneFactor,
  blendDstAlpha: OneMinusSrcAlphaFactor,
};

/** Fait d'une matière de three.js une matière « lumière » : son opacité devient l'intensité de ce qu'elle renvoie. */
export function lumiere(matiere) {
  Object.assign(matiere, LUMIERE);
  matiere.onBeforeCompile = (programme) => {
    programme.fragmentShader = programme.fragmentShader.replace(
      '#include <dithering_fragment>',
      '#include <dithering_fragment>\n  gl_FragColor.a = clamp(max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)), 0.0, 1.0);',
    );
  };
  return matiere;
}
