// « Votre site ici » se désagrège : l'écran de la télé se découpe en carrés qui s'envolent,
// puis se posent sur le bouton « Réserver » de la fin de page et en prennent la couleur.
// Fonction pure de l'horloge F (0 → 1, liée au défilement) : on peut remonter, tout se recompose.
// Tout se calcule en px CSS de la fenêtre (rectangles lus dans le DOM à chaque image).
import {
  BufferAttribute,
  Camera,
  CanvasTexture,
  DoubleSide,
  GLSL3,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Mesh,
  NoColorSpace,
  RawShaderMaterial,
  Scene,
  Sphere,
  Vector2,
  Vector3,
  Vector4,
} from 'three';
import { parPalier } from '../config/reglages.js';
import { hexVersRgb } from '../lib/couleur.js';

const SOMMET = /* glsl */ `
in vec2 position;
in vec2 aCase;   // centre de la case, 0 → 1 (y vers le bas)
in vec4 aAlea;

uniform vec2 uRes;
uniform vec4 uEcran;   // x, y, largeur, hauteur (px CSS, origine en haut à gauche)
uniform vec4 uBouton;
uniform vec2 uGrille;
uniform float uF;
uniform float uDelai;
uniform float uEnvol;
uniform float uRotation;
uniform float uArrivee;
uniform float uTemps;

out vec2 vUv;
out float vEncre;
out float vAlpha;

float lisse(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }

void main() {
  // 1. détachement : chaque carré quitte l'écran (en haut d'abord) et rejoint un nuage qui flotte
  //    au milieu de la fenêtre ;
  // 2. atterrissage : le nuage se pose sur le bouton Réserver pendant qu'il monte.
  float d1 = uDelai * (0.65 * aAlea.x + 0.35 * aCase.y);
  float e1 = 1.0 - pow(1.0 - clamp((uF - d1) / 0.32, 0.0, 1.0), 2.4);
  float d2 = uArrivee + 0.12 * aAlea.w;
  float t2 = clamp((uF - d2) / (0.97 - 0.12 - uArrivee), 0.0, 1.0);
  float e2 = t2 * t2 * (3.0 - 2.0 * t2);

  vec2 p0 = uEcran.xy + aCase * uEcran.zw;
  vec2 p3 = uBouton.xy + aCase * uBouton.zw;
  vec2 nuage = vec2(0.5, 0.42) * uRes + (aAlea.yz * 2.0 - 1.0) * vec2(0.34, 0.24) * uRes * uEnvol
    + vec2(sin(uTemps * 0.7 + aAlea.x * 6.283), cos(uTemps * 0.9 + aAlea.w * 6.283)) * vec2(16.0, 12.0);
  vec2 p = mix(mix(p0, nuage, e1), p3, e2);

  vec2 taille = mix(mix(uEcran.zw / uGrille, uEcran.zw / uGrille * 0.55, e1), uBouton.zw / uGrille, e2);
  float a = (aAlea.z - 0.5) * uRotation * e1 * (1.0 - e2);
  vec2 q = position * taille * 1.04;
  q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
  vec2 px = p + q;
  gl_Position = vec4(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0, 0.0, 1.0);

  vec2 uv = aCase + position / uGrille;
  vUv = vec2(uv.x, 1.0 - uv.y);
  vEncre = lisse(0.08, 0.7, e2);

  // à l'arrivée, les carrés hors de la pilule du bouton s'effacent
  vec2 h = 0.5 * uBouton.zw;
  vec2 rel = abs(p3 - (uBouton.xy + h)) - (h - vec2(h.y));
  float sd = length(max(rel, 0.0)) + min(max(rel.x, rel.y), 0.0) - h.y;
  float hors = lisse(-1.0, 4.0, sd) * lisse(0.5, 0.95, e2);
  vAlpha = (1.0 - hors) * (1.0 - lisse(0.96, 1.0, uF)) * step(0.0002, uF);
}`;

const FRAGMENT = /* glsl */ `
precision highp float;
in vec2 vUv;
in float vEncre;
in float vAlpha;
uniform sampler2D uTexture;
uniform vec3 uCouleur;
out vec4 sortie;
void main() {
  vec3 c = mix(texture(uTexture, vUv).rgb, uCouleur, vEncre);
  sortie = vec4(c * vAlpha, vAlpha);
}`;

export function creerDesintegration({ reglages, etat, parcours }) {
  const scene = new Scene();
  const camera = new Camera();
  const uniforms = {
    uRes: { value: new Vector2(1, 1) },
    uEcran: { value: new Vector4() },
    uBouton: { value: new Vector4() },
    uGrille: { value: new Vector2(1, 1) },
    uF: { value: 0 },
    uDelai: { value: 0.4 },
    uEnvol: { value: 0.5 },
    uRotation: { value: 2 },
    uArrivee: { value: 0.55 },
    uTemps: { value: 0 },
    uTexture: { value: null },
    uCouleur: { value: new Vector3(...hexVersRgb(reglages.couleurs.encre)) },
  };
  const materiau = new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: SOMMET,
    fragmentShader: FRAGMENT,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    premultipliedAlpha: true,
    side: DoubleSide, // l'axe y est retourné (px CSS vers le bas)
  });

  let mesh = null;
  let grille = '';
  function construire() {
    const [cols, lignes] = parPalier(reglages.desintegration.grille, etat.palier);
    if (`${cols}x${lignes}` === grille) return;
    grille = `${cols}x${lignes}`;
    if (mesh) {
      scene.remove(mesh);
      mesh.geometry.dispose();
    }
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5]), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const n = cols * lignes;
    const cases = new Float32Array(n * 2);
    const alea = new Float32Array(n * 4);
    for (let j = 0, i = 0; j < lignes; j++) {
      for (let c = 0; c < cols; c++, i++) {
        cases[i * 2] = (c + 0.5) / cols;
        cases[i * 2 + 1] = (j + 0.5) / lignes;
        for (let a = 0; a < 4; a++) alea[i * 4 + a] = Math.random();
      }
    }
    g.setAttribute('aCase', new InstancedBufferAttribute(cases, 2));
    g.setAttribute('aAlea', new InstancedBufferAttribute(alea, 4));
    g.instanceCount = n;
    g.boundingSphere = new Sphere(new Vector3(), Infinity); // positions en 2D, calculées dans le shader
    uniforms.uGrille.value.set(cols, lignes);
    mesh = new Mesh(g, materiau);
    mesh.frustumCulled = false;
    scene.add(mesh);
  }

  parcours.canvasPret.then((canvas) => {
    const t = new CanvasTexture(canvas);
    t.colorSpace = NoColorSpace;
    t.minFilter = LinearFilter;
    t.magFilter = LinearFilter;
    t.generateMipmaps = false;
    uniforms.uTexture.value = t;
    parcours.activerCarres();
  });

  const lire = (el, v) => {
    const r = el.getBoundingClientRect();
    v.set(r.left, r.top, r.width, r.height);
  };

  return {
    redimensionner(largeur, hauteur) {
      uniforms.uRes.value.set(largeur, hauteur);
      construire();
    },
    actif() {
      const F = etat.parcours.F;
      return uniforms.uTexture.value !== null && F > 0 && F < 1;
    },
    mettreAJour(temps) {
      const d = reglages.desintegration;
      uniforms.uTemps.value = temps;
      uniforms.uArrivee.value = d.arrivee;
      uniforms.uF.value = etat.parcours.F;
      uniforms.uDelai.value = d.delai;
      uniforms.uEnvol.value = d.envol;
      uniforms.uRotation.value = (d.rotationDeg * Math.PI) / 180;
      if (!this.actif()) return;
      lire(parcours.ecran, uniforms.uEcran.value);
      lire(parcours.bouton, uniforms.uBouton.value);
    },
    dessiner(renderer) {
      renderer.render(scene, camera);
    },
  };
}
