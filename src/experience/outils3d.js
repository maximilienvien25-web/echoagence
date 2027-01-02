// Chargement des objets et des images pour les scènes 3D de l'expérience.
import { AddEquation, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, SRGBColorSpace, TextureLoader } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { preparerObjet, texturePrete } from '../images.js';

const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const textures = new TextureLoader();

// Les images (celles des objets comme les photos) sont décodées hors du fil principal : voir ../images.js.

/**
 * Téléphone ou tablette : la mémoire est comptée (Safari ferme une page qui en prend trop), et l'écran est petit.
 * Les images des objets y sont réduites : 1024 points au plus pour la couleur, 512 pour le relief et la rugosité.
 */
export const LEGER = typeof matchMedia === 'function' && matchMedia('(hover: none), (pointer: coarse)').matches;
const TAILLES = LEGER ? { max: 1024, maxAutres: 512 } : {};

/**
 * Un objet animé : rend l'objet (scene) et ses animations (animations).
 * petit : un objet qui prend peu de place à l'écran ; sur téléphone, ses images sont encore réduites de moitié.
 * max : sur téléphone, la taille gardée pour son image de couleur, quand 1024 points ne suffisent pas (un objet vu en
 * grand et de près).
 */
export const modeleAnime = async (url, { petit = false, max } = {}) => {
  const g = await gltf.loadAsync(url);
  await preparerObjet(g.scene, !LEGER ? TAILLES : petit ? { max: 512, maxAutres: 256 } : max ? { ...TAILLES, max } : TAILLES);
  return g;
};
/** Un objet .glb (compressé meshopt). */
export const modele = (url, options) => modeleAnime(url, options).then((g) => g.scene);

/**
 * Une image sans transparence à plaquer sur un objet ; couleur : vrai pour une photo, faux pour un relief ou une
 * rugosité.
 */
export const texture = async (url, couleur = true) => {
  const t = (await texturePrete(url).catch(() => null)) ?? (await textures.loadAsync(url));
  if (couleur) t.colorSpace = SRGBColorSpace;
  return t;
};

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
