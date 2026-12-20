// Chargement des objets et des images pour les scènes 3D de l'expérience.
import { AddEquation, CustomBlending, OneFactor, SRGBColorSpace, TextureLoader, ZeroFactor } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const textures = new TextureLoader();

/** Un objet .glb (compressé meshopt). */
export const modele = (url) => gltf.loadAsync(url).then((g) => g.scene);

/** Une image à plaquer sur un objet ; couleur : vrai pour une photo, faux pour un relief ou une rugosité. */
export const texture = (url, couleur = true) =>
  textures.loadAsync(url).then((t) => {
    if (couleur) t.colorSpace = SRGBColorSpace;
    return t;
  });

/**
 * Mélange « lumière ajoutée » : la matière n'ajoute que sa lumière à ce qu'il y a derrière elle, y compris la
 * page elle-même (la toile est transparente). Le mélange additif ordinaire de three.js rendrait la toile opaque.
 */
export const LUMIERE = {
  transparent: true,
  depthWrite: false,
  blending: CustomBlending,
  blendEquation: AddEquation,
  blendSrc: OneFactor,
  blendDst: OneFactor,
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
};
