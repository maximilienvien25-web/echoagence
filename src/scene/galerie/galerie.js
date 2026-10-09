// La galerie 3D (§7) : un couloir dans le noir, la caméra fixe, les écrans qui avancent vers elle.
// Deux à la fois (un par mur, décalés d'un demi-pas), 4 projecteurs qui suivent l'écran du milieu,
// sortie en désagrégation (grille instanciée). Tout est une fonction de S : réversible.
import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  DoubleSide,
  GLSL3,
  HalfFloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Mesh,
  OneFactor,
  PerspectiveCamera,
  PlaneGeometry,
  RawShaderMaterial,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three';
import { parPalier } from '../../config/reglages.js';
import { sites } from '../../data/sites.js';
import { hexVersRgb } from '../../lib/couleur.js';
import { hasard } from '../../lib/hasard.js';
import { LARGEUR, intensite, parametres, pose, progressions } from './geometrie.js';
import * as GLSL from './shaders.js';
import { texturesSites } from './textures.js';

const DEG = Math.PI / 180;
const additif = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  blending: CustomBlending,
  blendSrc: OneFactor,
  blendDst: OneFactor,
  blendSrcAlpha: OneFactor,
  blendDstAlpha: OneFactor,
};

export function creerGalerie({ reglages, etat }) {
  const camera = new PerspectiveCamera(60, 1, 0.05, 100);
  const scene = new Scene();
  const plan = new PlaneGeometry(LARGEUR, 1);
  let W = 1;
  let Hc = 1;
  let P = null;
  let textures = null;
  let rendu = null;

  // --- Uniformes partagés par tous les écrans et carrés (même objet = même valeur) ---------
  const spotPos = Array.from({ length: 4 }, () => new Vector3());
  const spotDir = Array.from({ length: 4 }, () => new Vector3(0, 0, -1));
  const spotI = [0, 0, 0, 0];
  const communs = {
    uAmbiance: { value: 0.12 },
    uGain: { value: 1 },
    uCoins: { value: 0.012 },
    uCadre: { value: 0.016 },
    uSpotPos: { value: spotPos },
    uSpotDir: { value: spotDir },
    uSpotI: { value: spotI },
    uSpotCone: { value: new Vector2() },
    uSpotCouleur: { value: new Vector3() },
    uSpotTeinte: { value: new Vector3() },
  };

  const materiauEcran = () =>
    new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: GLSL.ecranVertex,
      fragmentShader: GLSL.ecranFragment,
      uniforms: { ...communs, uTexture: { value: null }, uLumiere: { value: 0 }, uReflet: { value: 0 } },
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
      side: DoubleSide,
    });

  // --- Les écrans (un par site) et leur halo ------------------------------------------------
  const ecrans = sites.map((site, i) => {
    const mesh = new Mesh(plan, materiauEcran());
    mesh.visible = false;
    const halo = new Mesh(
      plan,
      new RawShaderMaterial({
        glslVersion: GLSL3,
        vertexShader: GLSL.ecranVertex,
        fragmentShader: GLSL.haloFragment,
        uniforms: { uForce: { value: 0 }, uCouleur: { value: new Vector3() }, uEchelle: { value: 1.5 } },
        ...additif,
        side: DoubleSide,
      }),
    );
    halo.scale.set(1.5, 1.5, 1);
    halo.visible = false;
    scene.add(halo, mesh);
    return { site, mesh, halo, cote: i % 2 === 0 ? -1 : 1, p: -1 };
  });

  // --- Carrés de désagrégation : une grille par mur (un seul écran se désagrège par mur) ------
  const carres = { [-1]: null, 1: null };
  let grilleCourante = '';

  function construireCarres() {
    const [cols, lignes] = parPalier(reglages.desagregation.grille, etat.palier);
    const cle = `${cols}x${lignes}`;
    if (cle === grilleCourante) return;
    grilleCourante = cle;
    const n = cols * lignes;
    const r = hasard(4242);
    const aCase = new Float32Array(n * 2);
    const aHasard = new Float32Array(n * 4);
    const aHasard2 = new Float32Array(n * 4);
    for (let j = 0; j < lignes; j++) {
      for (let i = 0; i < cols; i++) {
        const k = j * cols + i;
        aCase.set([i, j], k * 2);
        aHasard.set([r(), r(), r(), r()], k * 4);
        aHasard2.set([r(), r(), r(), r()], k * 4);
      }
    }
    for (const cote of [-1, 1]) {
      if (carres[cote]) {
        scene.remove(carres[cote]);
        carres[cote].geometry.dispose();
      }
      const geo = new InstancedBufferGeometry();
      geo.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
      geo.setIndex([0, 1, 2, 0, 2, 3]);
      geo.setAttribute('aCase', new InstancedBufferAttribute(aCase, 2));
      geo.setAttribute('aHasard', new InstancedBufferAttribute(aHasard, 4));
      geo.setAttribute('aHasard2', new InstancedBufferAttribute(aHasard2, 4));
      geo.instanceCount = n;
      const mesh = new Mesh(
        geo,
        new RawShaderMaterial({
          glslVersion: GLSL3,
          vertexShader: GLSL.carresVertex,
          fragmentShader: GLSL.carresFragment,
          uniforms: {
            ...communs,
            uTexture: { value: null },
            uLumiere: { value: 1 },
            uReflet: { value: 0 },
            uGrille: { value: new Vector2(cols, lignes) },
            uK: { value: 0 },
            uCote: { value: cote },
            uPx: { value: 0.001 },
            uDepl: { value: [0, 0, 0, 0] },
            uForme: { value: new Vector3() },
          },
          transparent: true,
          premultipliedAlpha: true,
          depthTest: false,
          depthWrite: false,
          side: DoubleSide,
        }),
      );
      mesh.frustumCulled = false;
      mesh.visible = false;
      carres[cote] = mesh;
      scene.add(mesh);
    }
  }

  // --- Passes plein écran : faisceaux, bloom ----------------------------------------------------
  const triangle = new BufferGeometry();
  triangle.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const passe = new Mesh(triangle);
  passe.frustumCulled = false;
  const scenePasse = new Scene().add(passe);
  const materiauPasse = (fragmentShader, uniforms, extra = {}) =>
    new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: GLSL.pleinEcranVertex,
      fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
      ...extra,
    });

  const faisceaux = materiauPasse(
    GLSL.faisceauxFragment,
    {
      uResolution: { value: new Vector2() },
      uCoin: { value: Array.from({ length: 4 }, () => new Vector2()) },
      uCible: { value: Array.from({ length: 4 }, () => new Vector2()) },
      uOpacite: { value: [0, 0, 0, 0] },
      uDemiAngle: { value: Math.tan(9 * DEG) },
      uCouleur: { value: new Vector3() },
      uTeinte: { value: new Vector3() },
      uHalo: { value: 0 },
    },
    additif,
  );
  const seuil = materiauPasse(GLSL.seuilFragment, { uSource: { value: null }, uSeuil: { value: 0.75 } });
  const flou = materiauPasse(GLSL.flouFragment, { uSource: { value: null }, uPas: { value: new Vector2() } });
  const composition = materiauPasse(GLSL.compositionFragment, { uSource: { value: null }, uForce: { value: 0.8 } }, additif);
  let cibles = null; // rendus à mi-résolution du bloom

  // --- Projecteurs : 4 coins, cible lissée par mur ----------------------------------------------
  const cibleLissee = { [-1]: new Vector3(-0.3, 0, -8), 1: new Vector3(0.3, 0, -8) };
  const cibleVoulue = { [-1]: new Vector3(), 1: new Vector3() };
  const intensiteMur = { [-1]: 0, 1: 0 };
  const projete = new Vector3();

  function creerTextures(renderer) {
    textures = texturesSites(sites, {
      largeurProvisoire: etat.palier === 'mobile' ? 800 : 1280,
      anisotropie: renderer.capabilities.getMaxAnisotropy(),
    });
    textures.forEach((t, i) => {
      ecrans[i].mesh.material.uniforms.uTexture.value = t;
      renderer.initTexture(t); // envoi au GPU tout de suite : pas d'à-coup à l'apparition
    });
  }

  function appliquerReglages() {
    const { galerie: g, lumieres: l, couleurs } = reglages;
    communs.uAmbiance.value = l.ambiance;
    communs.uGain.value = l.gain;
    communs.uCoins.value = g.coins;
    communs.uCadre.value = g.cadre;
    communs.uSpotCone.value.set(Math.cos(l.coneDeg * DEG), Math.cos(l.coneInterieurDeg * DEG));
    communs.uSpotCouleur.value.fromArray(hexVersRgb(couleurs.spot));
    communs.uSpotTeinte.value.fromArray(hexVersRgb(couleurs.spotTeinte));
    faisceaux.uniforms.uCouleur.value.fromArray(hexVersRgb(couleurs.spot));
    faisceaux.uniforms.uTeinte.value.fromArray(hexVersRgb(couleurs.spotTeinte));
    faisceaux.uniforms.uDemiAngle.value = Math.tan(l.faisceauDemiAngleDeg * DEG);
    for (const e of ecrans) e.halo.material.uniforms.uCouleur.value.fromArray(hexVersRgb(couleurs.spotTeinte));
    P = parametres(reglages, etat.palier, W / Hc);
    camera.fov = P.fov;
    camera.aspect = W / Hc;
    camera.updateProjectionMatrix();
    construireCarres();
  }

  function mettreAJour(dt) {
    if (!P) return;
    appliquerReglages();
    const { galerie: g, lumieres: l, desagregation: dz } = reglages;
    const presence = etat.fond.lumieres * (1 - etat.galerie.sortie);
    const ps = progressions(etat.galerie.S, ecrans.length, g.decalage);
    const actif = { [-1]: null, 1: null };
    const vus = [];
    carres[-1].visible = false;
    carres[1].visible = false;

    ecrans.forEach((e, i) => {
      const p = ps[i];
      e.p = p;
      const visible = p > 0 && p < 1;
      e.mesh.visible = false;
      e.halo.visible = false;
      if (!visible) return;
      const q = pose(P, p, e.cote);
      for (const m of [e.mesh, e.halo]) {
        m.position.set(q.x, q.y, q.z);
        m.rotation.set(0, q.rotY, 0);
      }
      e.halo.translateZ(-0.04);
      const u = e.mesh.material.uniforms;
      u.uLumiere.value = q.lumiere;
      u.uReflet.value = p * 1.5 - 0.25;

      const I = intensite(reglages, p);
      vus.push({ p, q, I });
      if (!actif[e.cote] || Math.abs(p - 0.5) < Math.abs(actif[e.cote].p - 0.5)) actif[e.cote] = { p, q, I };

      // Halo : seulement l'écran bien éclairé
      const force = presence * Math.max(0, (I - 0.45) / 0.55) ** 2 * l.haloEcran * q.lumiere;
      e.halo.visible = force > 0.002 && p < g.sortieDebut;
      e.halo.material.uniforms.uForce.value = force;

      if (p >= g.sortieDebut) {
        // Désagrégation : la grille prend la place exacte de l'écran.
        const c = carres[e.cote];
        c.visible = true;
        c.position.copy(e.mesh.position);
        c.rotation.copy(e.mesh.rotation);
        const cu = c.material.uniforms;
        cu.uTexture.value = e.mesh.material.uniforms.uTexture.value;
        cu.uLumiere.value = q.lumiere;
        cu.uReflet.value = u.uReflet.value;
        cu.uK.value = (p - g.sortieDebut) / (1 - g.sortieDebut);
        cu.uPx.value = (2 * -q.z * P.tanV) / Hc;
        cu.uDepl.value = [dz.exterieurMin, dz.exterieurMax, dz.vertical, dz.versCamera];
        cu.uForme.value.set(dz.rotationDeg * DEG, dz.echelleFin, dz.partScintille);
      } else {
        e.mesh.visible = true;
      }
    });

    // Projecteurs. Par défaut (cible « actuel »), les 4 suivent le site actuel, celui du milieu :
    // leur cible est la moyenne des écrans visibles pondérée par leur intensité à une forte puissance,
    // si bien qu'au passage d'un site au suivant, la lumière balaie le couloir avec le défilement.
    // Cible « murs » (brief §7.5) : haut-gauche et bas-gauche → mur gauche ; haut-droite et bas-droite → mur droit.
    const lissage = 1 - (1 - l.suivi) ** (dt * 60);
    const repos = (cote) => [P.centre || l.cible === 'actuel' ? 0 : cote * P.ecartMur * 0.6, 0, -P.dFond];
    if (l.cible === 'actuel' || P.centre) {
      let poids = 0;
      let I = 0;
      const centre = [0, 0, 0];
      for (const v of vus) {
        const w = v.I ** l.nettete * v.q.lumiere;
        poids += w;
        I += w * v.I;
        centre[0] += w * v.q.x;
        centre[1] += w * v.q.y;
        centre[2] += w * v.q.z;
      }
      for (const cote of [-1, 1]) {
        if (poids > 1e-6) cibleVoulue[cote].set(centre[0] / poids, centre[1] / poids, centre[2] / poids);
        else cibleVoulue[cote].set(...repos(cote));
        intensiteMur[cote] = presence * (poids > 1e-6 ? I / poids : l.base);
      }
    } else {
      for (const cote of [-1, 1]) {
        const a = actif[cote];
        if (a) cibleVoulue[cote].set(a.q.x, a.q.y, a.q.z);
        else cibleVoulue[cote].set(...repos(cote));
        intensiteMur[cote] = presence * (a ? a.I : l.base);
      }
    }
    for (const cote of [-1, 1]) cibleLissee[cote].lerp(cibleVoulue[cote], lissage);
    const dl = 0.4;
    const coins = [
      [-1, 1],
      [-1, -1],
      [1, 1],
      [1, -1],
    ];
    const fu = faisceaux.uniforms;
    fu.uResolution.value.set(W, Hc);
    coins.forEach(([sx, sy], k) => {
      spotPos[k].set(sx * P.tanH * dl * 0.92, sy * P.tanV * dl * 0.92, -dl);
      spotDir[k].copy(cibleLissee[sx]).sub(spotPos[k]).normalize();
      spotI[k] = intensiteMur[sx];
      fu.uCoin.value[k].set(sx < 0 ? 0 : W, sy > 0 ? 0 : Hc);
      projete.copy(cibleLissee[sx]).project(camera);
      fu.uCible.value[k].set((projete.x * 0.5 + 0.5) * W, (0.5 - projete.y * 0.5) * Hc);
      const norm = Math.max(0, (intensiteMur[sx] / Math.max(presence, 1e-4) - l.base) / (1 - l.base));
      fu.uOpacite.value[k] = presence * (l.opaciteMin + (l.opaciteMax - l.opaciteMin) * norm);
    });
    fu.uHalo.value = presence * l.halo * 0.25;
    rendu = { presence, visibles: ecrans.some((e) => e.p > 0 && e.p < 1) };
  }

  function passePleinEcran(renderer, materiau, cible) {
    passe.material = materiau;
    renderer.setRenderTarget(cible);
    renderer.render(scenePasse, camera);
  }

  function dessiner(renderer) {
    if (!textures) creerTextures(renderer);
    const bloom = etat.palier === 'desktop' && reglages.lumieres.bloom > 0 && cibles;
    if (bloom && rendu.visibles) {
      const [a, b] = cibles;
      renderer.setRenderTarget(a);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scene, camera);
      seuil.uniforms.uSource.value = a.texture;
      seuil.uniforms.uSeuil.value = reglages.lumieres.bloomSeuil;
      passePleinEcran(renderer, seuil, b);
      for (const echelle of [1, 2.2]) {
        flou.uniforms.uSource.value = b.texture;
        flou.uniforms.uPas.value.set(echelle / a.width, 0);
        passePleinEcran(renderer, flou, a);
        flou.uniforms.uSource.value = a.texture;
        flou.uniforms.uPas.value.set(0, echelle / a.height);
        passePleinEcran(renderer, flou, b);
      }
      renderer.setRenderTarget(null);
    }
    // Les faisceaux d'abord, dans l'air : les écrans passent devant (la lumière sur leur surface
    // est déjà calculée par leur éclairage), puis le bloom par-dessus.
    if (rendu.presence > 0.002) passePleinEcran(renderer, faisceaux, null);
    renderer.render(scene, camera);
    if (bloom && rendu.visibles) {
      composition.uniforms.uSource.value = cibles[1].texture;
      composition.uniforms.uForce.value = reglages.lumieres.bloom;
      passePleinEcran(renderer, composition, null);
    }
  }

  return {
    camera,
    redimensionner(largeur, hauteur, renderer) {
      W = largeur;
      Hc = hauteur;
      appliquerReglages();
      cibles?.forEach((c) => c.dispose());
      cibles = null;
      if (etat.palier === 'desktop') {
        const dpr = renderer.getPixelRatio();
        const opts = { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false };
        cibles = [0, 1].map(() => new WebGLRenderTarget(Math.round((W * dpr) / 2), Math.round((Hc * dpr) / 2), opts));
      }
    },
    mettreAJour,
    actif: () => !!rendu && (rendu.presence > 0.002 || rendu.visibles),
    dessiner,
    /** Coins de l'écran à l'écran (px) pour une progression p : sert à vérifier les cibles du §7.3. */
    mesurer(p, cote = -1) {
      const q = pose(P, p, cote);
      const m = new Mesh(plan);
      m.position.set(q.x, q.y, q.z);
      m.rotation.set(0, q.rotY, 0);
      m.updateMatrixWorld();
      camera.updateMatrixWorld();
      return [
        [-0.8, 0.5],
        [-0.8, -0.5],
        [0.8, 0.5],
        [0.8, -0.5],
      ].map(([x, y]) => {
        const v = new Vector3(x, y, 0).applyMatrix4(m.matrixWorld).project(camera);
        return [Math.round((v.x * 0.5 + 0.5) * W), Math.round((0.5 - v.y * 0.5) * Hc)];
      });
    },
  };
}
