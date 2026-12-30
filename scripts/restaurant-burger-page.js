// Chargé par scripts/restaurant-burger.mjs dans une page servie par Vite (npm run dev) : dessine le burger de Gros Bun
// sur un fond uni, à un angle donné. Même lumière et même cadrage que demos/gros-bun/burger3d.js.
import {
  Box3, Color, DirectionalLight, Group, NeutralToneMapping, PerspectiveCamera, PMREMGenerator, Scene, SRGBColorSpace,
  Vector3, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export async function preparer({ largeur, hauteur, fond }) {
  const toile = document.createElement('canvas');
  const rendu = new WebGLRenderer({ canvas: toile, antialias: true, preserveDrawingBuffer: true });
  rendu.setSize(largeur, hauteur, false);
  rendu.outputColorSpace = SRGBColorSpace;
  rendu.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(rendu);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const soleil = new DirectionalLight(0xfff3e0, 1.7);
  soleil.position.set(-3, 6, 5);
  scene.add(soleil);
  // fond transparent, puis aplat posé dessous en 2D : le ton exact, que le rendu 3D ne modifie pas
  rendu.setClearColor(new Color(0x000000), 0);

  const { scene: objet } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/demos/gros-bun/modeles/burger.glb');
  const boite = new Box3().setFromObject(objet);
  const taille = boite.getSize(new Vector3());
  objet.position.sub(boite.getCenter(new Vector3()));
  const tourne = new Group();
  tourne.add(objet);
  tourne.scale.setScalar(2 / Math.max(taille.x, taille.y, taille.z));
  scene.add(tourne);

  const camera = new PerspectiveCamera(26, largeur / hauteur, 0.1, 50);
  const distance = 1.32 / Math.tan((camera.fov * Math.PI) / 360);
  camera.position.set(0, Math.sin(0.2) * distance, Math.cos(0.2) * distance);
  camera.lookAt(0, -0.11, 0); // le burger au milieu de l'image

  const image = document.createElement('canvas');
  image.width = largeur;
  image.height = hauteur;
  const pinceau = image.getContext('2d');
  return (part) => {
    tourne.rotation.y = -0.5 + part * Math.PI * 2;
    rendu.render(scene, camera);
    pinceau.fillStyle = fond;
    pinceau.fillRect(0, 0, largeur, hauteur);
    pinceau.drawImage(toile, 0, 0);
    return image.toDataURL('image/png').split(',')[1];
  };
}
