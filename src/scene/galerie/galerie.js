// La galerie 3D (§7) : un couloir dans le noir, la caméra fixe, les écrans qui avancent vers elle.
// Deux à la fois (un par mur, décalés d'un demi-pas), 4 projecteurs qui suivent le site actuel,
// sortie en désagrégation. Tout ce qui dépend du défilement est une fonction de S : réversible.
//
// Décor : sol réfléchissant (reflet flouté), flaque de lumière sous le site éclairé,
// poussière et quelques formes dans les faisceaux, « echo » en grand au fond.
// Écrans : la page défile dedans, numéro gravé dessous, s'incline vers le curseur, vient en grand au clic.
// Le 7e écran « Votre site ici » se désagrège en carrés qui forment le bouton « Réserver ».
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
  Matrix4,
  Mesh,
  OneFactor,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Raycaster,
  RawShaderMaterial,
  Scene,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three';
import { parPalier } from '../../config/reglages.js';
import { ecransGalerie } from '../../data/sites.js';
import { hexVersRgb } from '../../lib/couleur.js';
import { hasard } from '../../lib/hasard.js';
import { pointeur } from '../../lib/pointeur.js';
import { pointeurFin } from '../../lib/ecran.js';
import { LARGEUR, intensite, parametres, pose, poseFinale, progressions } from './geometrie.js';
import * as GLSL from './shaders.js';
import { textureEcran, textureLogo, textureNumero, texturePlaqueDoree } from './textures.js';

const DEG = Math.PI / 180;
const borner = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lisse = (a, b, v) => {
  const t = borner((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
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
const transparent = { transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, side: DoubleSide };
// Plaques et carrés : test de profondeur.
const surSolide = { ...transparent, depthTest: true };

/** La page défile dans l'écran comme si quelqu'un naviguait : descente, pause, descente…, retour en haut. */
function defilementPage(t) {
  const etapes = [0, 0.3, 0.55, 0.8, 1];
  const segment = 1.2;
  const pause = 1.7;
  const cycle = (etapes.length - 1) * (segment + pause) + 2.2 + pause;
  let u = ((t % cycle) + cycle) % cycle;
  for (let i = 1; i < etapes.length; i++) {
    if (u < pause) return etapes[i - 1];
    u -= pause;
    if (u < segment) {
      const e = u / segment;
      return etapes[i - 1] + (etapes[i] - etapes[i - 1]) * (e < 0.5 ? 4 * e * e * e : 1 - (-2 * e + 2) ** 3 / 2);
    }
    u -= segment;
  }
  if (u < pause) return 1;
  u -= pause;
  const e = Math.min(1, u / 2.2);
  return 1 - (e < 0.5 ? 4 * e * e * e : 1 - (-2 * e + 2) ** 3 / 2);
}

export function creerGalerie({ reglages, etat }) {
  const camera = new PerspectiveCamera(60, 1, 0.05, 100);
  const scene = new Scene(); // écrans, carrés, poussière
  const sceneDecor = new Scene(); // logo, flaque : derrière les faisceaux
  const sceneReflets = new Scene(); // reflets sur le sol, rendus à part puis floutés
  const plan = new PlaneGeometry(LARGEUR, 1);
  const planPlaque = new PlaneGeometry(0.42, 0.105);
  const planDoree = new PlaneGeometry(0.44, 0.11);
  const raycaster = new Raycaster();
  const miroirSol = new Matrix4();
  let W = 1;
  let Hc = 1;
  let P = null;
  let textures = null;
  let rendu = null;
  let coteLisse = 0; // côté du site regardé (−1 gauche, +1 droite), lissé
  let temps = 0;
  let partLogo = 1;

  // --- Uniformes partagés par tout ce qui est éclairé (même objet = même valeur) ------------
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
  const sol = { uSol: { value: -0.72 }, uForceReflet: { value: 0.34 } };

  const materiau = (fragmentShader, uniforms, options = transparent, vertexShader = GLSL.ecranVertex) =>
    new RawShaderMaterial({ glslVersion: GLSL3, vertexShader, fragmentShader, uniforms, ...options });

  const uniformesEcran = () => ({
    ...communs,
    ...sol,
    uOpacite: { value: 1 },
    uTexture: { value: null },
    uLumiere: { value: 0 },
    uReflet: { value: 0 },
    uDefil: { value: 0 },
    uFenetre: { value: 1 },
    uAttenuation: { value: 0.08 },
    uMiroir: { value: 0 },
    uFonduReflet: { value: 1 },
  });

  /** Reflet : même géométrie, même matériau (uniformes partagés), retourné sous le sol. */
  function reflet(source) {
    const m = new Mesh(
      source.geometry,
      materiau(source.material.fragmentShader, { ...source.material.uniforms, uMiroir: { value: 1 }, uFonduReflet: { value: 1 } }),
    );
    m.matrixAutoUpdate = false;
    m.frustumCulled = false;
    m.visible = false;
    sceneReflets.add(m);
    return m;
  }

  // --- Les écrans, avec leur halo, leur numéro gravé et leur reflet ------------------------------
  // Les écrans ne se cachent pas par la profondeur : ils se dessinent dans l'ordre d'arrivée, le plus récent
  // par-dessus les anciens (un site qui arrive passe toujours devant les tableaux déjà accrochés).
  const ordreEcran = (i) => 1 + i * 0.01;
  const ecrans = ecransGalerie.map((site, i) => {
    const mesh = new Mesh(plan, materiau(GLSL.ecranFragment, uniformesEcran(), transparent));
    mesh.renderOrder = ordreEcran(i);
    mesh.rotation.order = 'YXZ'; // la rotation du mur d'abord, puis l'inclinaison vers le curseur
    mesh.visible = false;
    const halo = new Mesh(
      plan,
      materiau(GLSL.haloFragment, { uForce: { value: 0 }, uCouleur: { value: new Vector3() }, uEchelle: { value: 1.5 } }, { ...additif, side: DoubleSide }),
    );
    halo.scale.set(1.5, 1.5, 1);
    halo.position.z = -0.04;
    halo.renderOrder = -1;
    const plaque = new Mesh(
      planPlaque,
      materiau(GLSL.plaqueFragment, { ...communs, uTexture: { value: null }, uLumiere: { value: 0 }, uDefil: { value: 0 }, uFenetre: { value: 1 }, uReflet: { value: 0 }, uAttenuation: { value: 0.08 } }, surSolide),
    );
    plaque.position.set(0, -0.5 - 0.1, 0.001);
    // Plaque dorée de musée, sous le tableau quand il est au mur
    const doree = new Mesh(
      planDoree,
      materiau(GLSL.plaqueFragment, { ...communs, uAmbiance: { value: 0.6 }, uTexture: { value: null }, uLumiere: { value: 0 }, uDefil: { value: 0 }, uFenetre: { value: 1 }, uReflet: { value: 0 }, uAttenuation: { value: 0.08 } }, surSolide),
    );
    doree.position.set(0, -0.5 - 0.13, 0.002);
    doree.visible = !site.final;
    plaque.renderOrder = doree.renderOrder = ordreEcran(i) + 0.005; // juste après son écran
    mesh.add(halo, plaque, doree);
    scene.add(mesh);
    return {
      site,
      mesh,
      halo,
      plaque,
      doree,
      reflet: reflet(mesh),
      carres: null,
      cote: i % 2 === 0 ? -1 : 1,
      p: -1,
      horloge: i * 3.1,
      teinte: [0.6, 0.55, 1],
      fenetre: 1,
      incline: new Vector2(),
      inclineVoulue: new Vector2(),
    };
  });

  // --- Logo « echo » au fond, et son reflet -------------------------------------------------------
  const logo = new Mesh(
    new PlaneGeometry(1, 640 / 2048),
    materiau(GLSL.logoFragment, { ...communs, ...sol, uLettres: { value: new Vector4(0.2, 0.4, 0.6, 0.8) }, uLettreFin: { value: 0.95 }, uTemps: { value: 0 }, uVitesseLettres: { value: 1.6 }, uBalayage: { value: 0 }, uTexture: { value: null }, uLumiere: { value: 0 }, uDefil: { value: 0 }, uFenetre: { value: 1 }, uReflet: { value: 0 }, uAttenuation: { value: 0.004 }, uMiroir: { value: 0 }, uFonduReflet: { value: 1 } }),
  );
  logo.renderOrder = -2;
  sceneDecor.add(logo);
  const logoReflet = reflet(logo);

  // --- Fin : départ des deux traits bleus (ui/lignes.js), visé par les carrés et les particules du logo ----
  const ligneMonde = { value: Array.from({ length: 64 }, () => new Vector3()) };
  const epaisseurLigne = { value: 0.02 };
  const descente = { value: 0.35 };
  const bouton = { el: null };
  const titre = { el: null };
  const couleurLigne0 = { value: new Vector3(0.21, 0.27, 0.95) };
  const couleurLigne1 = { value: new Vector3(0.24, 0.73, 0.94) };
  const teteAmorce = { value: new Vector2() };
  const arrivee = { value: new Vector4() };

  // Particules du logo « echo » : le logo se défait à la fin et rejoint les traits.
  const particulesLogo = new Mesh(
    new InstancedBufferGeometry(),
    new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: GLSL.logoParticulesVertex,
      fragmentShader: GLSL.logoParticulesFragment,
      uniforms: {
        uLigne: ligneMonde,
        uEpaisseurLigne: epaisseurLigne,
        uDescente: descente,
        uCouleurLigne0: couleurLigne0,
        uCouleurLigne1: couleurLigne1,
        uTeteAmorce: teteAmorce,
        uArrivee: arrivee,
        uApproche: { value: 0.14 },
        uLogo: { value: new Vector2(0.24, 0.14) },
        uSansTraits: { value: 0 },
        uTaille: { value: 0.006 },
        uF: { value: 0 },
        uCouleurLogo: { value: new Vector3(0.45, 0.36, 0.92) },
      },
      ...transparent,
    }),
  );
  particulesLogo.frustumCulled = false;
  particulesLogo.visible = false;
  particulesLogo.renderOrder = 3; // devant le nuage blanc : le nuage bleu se voit descendre
  scene.add(particulesLogo);

  /** Échantillonne les lettres du logo (pixels opaques) en petits carrés. */
  function construireParticulesLogo(image) {
    const pas = 12;
    const toile = document.createElement('canvas');
    toile.width = image.width;
    toile.height = image.height;
    const c = toile.getContext('2d', { willReadFrequently: true });
    c.drawImage(image, 0, 0);
    const { data } = c.getImageData(0, 0, toile.width, toile.height);
    const uvs = [];
    for (let y = pas / 2; y < toile.height; y += pas) {
      for (let x = pas / 2; x < toile.width; x += pas) {
        if (data[((y | 0) * toile.width + (x | 0)) * 4 + 3] > 128) uvs.push(x / toile.width, y / toile.height);
      }
    }
    const n = uvs.length / 2;
    const r = hasard(909);
    const g = particulesLogo.geometry;
    g.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aUv', new InstancedBufferAttribute(new Float32Array(uvs), 2));
    g.setAttribute('aHasard', new InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, () => r()), 4));
    g.instanceCount = n;
    particulesLogo.material.uniforms.uTaille.value = (pas / toile.width) * 0.92;
  }

  // --- Flaque de lumière au sol ---------------------------------------------------------------------
  const flaque = new Mesh(new PlaneGeometry(2.4, 1.6), materiau(GLSL.flaqueFragment, { uForce: { value: 0 }, uCouleur: { value: new Vector3() } }, { ...additif, side: DoubleSide }));
  flaque.rotation.x = -Math.PI / 2;
  sceneDecor.add(flaque);

  // --- Poussière dans les faisceaux + quelques formes de l'accueil ---------------------------------
  const poussiere = new Points(
    new BufferGeometry(),
    materiau(
      GLSL.poussiereFragment,
      {
        uTemps: { value: 0 },
        uEchellePx: { value: 1 },
        uBoiteMin: { value: new Vector3(-1.9, -0.72, -7.5) },
        uBoiteMax: { value: new Vector3(1.9, 0.72, -0.5) },
        uSpotPos: communs.uSpotPos,
        uSpotDir: communs.uSpotDir,
        uSpotI: communs.uSpotI,
        uSpotCone: communs.uSpotCone,
        uSpotCouleur: communs.uSpotCouleur,
        uPresence: { value: 0 },
        uOpaciteFormes: { value: 0.25 },
      },
      additif,
      GLSL.poussiereVertex,
    ),
  );
  poussiere.frustumCulled = false;
  poussiere.renderOrder = 10;
  scene.add(poussiere);
  let cleDecor = '';
  function construirePoussiere() {
    const d = reglages.decor;
    const nP = parPalier(d.poussiere, etat.palier);
    const nF = parPalier(d.formes, etat.palier);
    const cle = `${nP}/${nF}`;
    if (cle === cleDecor) return;
    cleDecor = cle;
    const n = nP + nF;
    const r = hasard(777);
    const pos = new Float32Array(n * 3);
    const graine = new Float32Array(n * 4);
    const type = new Float32Array(n);
    const couleur = new Float32Array(n * 3);
    const palette = reglages.couleurs.palette.map(hexVersRgb);
    for (let i = 0; i < n; i++) {
      pos.set([-1.9 + 3.8 * r(), -0.72 + 1.44 * r(), -7.5 + 7 * r()], i * 3);
      graine.set([r(), r(), r(), r()], i * 4);
      type[i] = i < nP ? 0 : 1 + Math.min(2, Math.floor(r() * 3));
      couleur.set(palette[Math.floor(r() * palette.length) % palette.length], i * 3);
    }
    const g = poussiere.geometry;
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('aGraine', new BufferAttribute(graine, 4));
    g.setAttribute('aType', new BufferAttribute(type, 1));
    g.setAttribute('aCouleur', new BufferAttribute(couleur, 3));
  }

  // --- Carrés de désagrégation : une grille par écran ------------------------------------------------
  let grilleCourante = '';
  function construireCarres() {
    const [cols, lignesGrille] = parPalier(reglages.desagregation.grille, etat.palier);
    const cle = `${cols}x${lignesGrille}`;
    if (cle === grilleCourante) return;
    grilleCourante = cle;
    const n = cols * lignesGrille;
    const r = hasard(4242);
    const aCase = new Float32Array(n * 2);
    const aHasard = new Float32Array(n * 4);
    const aHasard2 = new Float32Array(n * 4);
    for (let j = 0; j < lignesGrille; j++) {
      for (let i = 0; i < cols; i++) {
        const k = j * cols + i;
        aCase.set([i, j], k * 2);
        aHasard.set([r(), r(), r(), r()], k * 4);
        aHasard2.set([r(), r(), r(), r()], k * 4);
      }
    }
    const geo = new InstancedBufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.setAttribute('aCase', new InstancedBufferAttribute(aCase, 2));
    geo.setAttribute('aHasard', new InstancedBufferAttribute(aHasard, 4));
    geo.setAttribute('aHasard2', new InstancedBufferAttribute(aHasard2, 4));
    geo.instanceCount = n;
    ecrans.forEach((e, i) => {
      if (e.carres) {
        scene.remove(e.carres);
        e.carres.material.dispose();
      }
      const m = new Mesh(
        geo,
        materiau(
          GLSL.carresFragment,
          {
            ...communs,
            uTexture: { value: null },
            uOpacite: { value: 1 },
            uLumiere: { value: 1 },
            uReflet: { value: 0 },
            uDefil: { value: 0 },
            uFenetre: { value: 1 },
            uAttenuation: { value: 0.08 },
            uGrille: { value: new Vector2(cols, lignesGrille) },
            uK: { value: 0 },
            uCote: { value: e.cote },
            uGraine: { value: i + 1 },
            uEnvol: { value: [0, 0, 0, 0] },
            uForme: { value: new Vector3() },
            uMode: { value: e.site.final ? 1 : 0 },
            uP: { value: 0 },
            uDMilieu: { value: 2 },
            uVitesse: { value: 3 },
            uZone: { value: 1 },
            uPente: { value: 0 },
            uPoseX: { value: 0 },
            uLateral: { value: 0 },
            uRotY: { value: 0 },
            uReste: { value: 0 },
            uDureeReste: { value: 1 },
            uTemps: { value: 0 },
            uF: { value: 0 },
            uBouton: { value: [0, 0, 0.3, 0.1] },
            uBoutonZ: { value: -1.9 },
            uCouleurBouton: { value: new Vector3(0.96, 0.96, 0.97) },
            uMasque: { value: new Vector4(2, 2, 2, 2) },
            uDemiLargeur: { value: 1.76 },
            uCreux: { value: new Vector3(0.45, 1, 1) },
            uMasqueArrives: { value: 0 },
          },
          surSolide,
          GLSL.carresVertex,
        ),
      );
      m.frustumCulled = false;
      m.visible = false;
      m.renderOrder = 2; // par-dessus les écrans et les tableaux
      e.carres = m;
      scene.add(m);
    });
  }

  // --- Passes plein écran : faisceaux, bloom, reflet ------------------------------------------------
  const triangle = new BufferGeometry();
  triangle.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const passe = new Mesh(triangle);
  passe.frustumCulled = false;
  const scenePasse = new Scene().add(passe);
  const passeMat = (fragmentShader, uniforms, extra = {}) =>
    materiau(fragmentShader, uniforms, { depthTest: false, depthWrite: false, ...extra }, GLSL.pleinEcranVertex);

  const faisceaux = passeMat(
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
  const seuil = passeMat(GLSL.seuilFragment, { uSource: { value: null }, uSeuil: { value: 0.75 } });
  const flou = passeMat(GLSL.flouFragment, { uSource: { value: null }, uPas: { value: new Vector2() } });
  const composition = passeMat(GLSL.compositionFragment, { uSource: { value: null }, uForce: { value: 0.8 } }, additif);
  const compositionReflet = passeMat(GLSL.refletFragment, { uSource: { value: null } }, { transparent: true, premultipliedAlpha: true });
  let ciblesBloom = null;
  let ciblesReflet = null;

  // --- Projecteurs : 4 coins, cible lissée ------------------------------------------------------------
  const cibleLissee = { [-1]: new Vector3(0, 0, -10), 1: new Vector3(0, 0, -10) };
  const cibleVoulue = { [-1]: new Vector3(), 1: new Vector3() };
  const intensiteMur = { [-1]: 0, 1: 0 };
  const teinteLissee = [0.6, 0.55, 1];
  const projete = new Vector3();

  // Textures préparées une par image dès que l'assombrissement commence (avant l'allumage
  // des projecteurs), puis envoyées au GPU tout de suite : aucun à-coup à l'apparition.
  let rendererCourant = null;
  function preparerTexturesUneParUne() {
    const r = rendererCourant;
    if (!r || (textures && textures.length === ecrans.length)) return;
    const aniso = r.capabilities.getMaxAnisotropy();
    textures ??= [];
    const i = textures.length;
    // Image du site chargée : envoyée au GPU tout de suite, pas au moment où l'écran apparaît (à-coup sur téléphone).
    const t = textureEcran(ecransGalerie[i], { largeur: 1280, anisotropie: aniso, chargee: (tx) => r.initTexture(tx) });
    textures.push(t);
    ecrans[i].mesh.material.uniforms.uTexture.value = t.texture;
    ecrans[i].plaque.material.uniforms.uTexture.value = textureNumero(i + 1, aniso);
    r.initTexture(t.texture);
    if (i === 0) {
      poserLogo(
        textureLogo(aniso, (t) => {
          construireParticulesLogo(t.image);
          r.initTexture(t);
        }),
      );
      // Les textes dessinés attendent Mona Sans : on les redessine une fois la police prête.
      document.fonts?.ready.then(() => {
        ecrans.forEach((e, k) => {
          e.plaque.material.uniforms.uTexture.value = textureNumero(k + 1, aniso);
          if (!e.site.final) e.doree.material.uniforms.uTexture.value = texturePlaqueDoree(e.site.titre, aniso);
        });
      });
    }
  }
  function creerTextures() {
    while (!textures || textures.length < ecrans.length) preparerTexturesUneParUne();
  }

  function appliquerReglages() {
    const { galerie: g, lumieres: l, couleurs, decor } = reglages;
    communs.uAmbiance.value = l.ambiance;
    communs.uGain.value = l.gain;
    communs.uCoins.value = g.coins;
    communs.uCadre.value = g.cadre;
    communs.uSpotCone.value.set(Math.cos(l.coneDeg * DEG), Math.cos(l.coneInterieurDeg * DEG));
    communs.uSpotTeinte.value.fromArray(hexVersRgb(couleurs.spotTeinte));
    faisceaux.uniforms.uTeinte.value.fromArray(hexVersRgb(couleurs.spotTeinte));
    faisceaux.uniforms.uDemiAngle.value = Math.tan(l.faisceauDemiAngleDeg * DEG);
    for (const e of ecrans) e.halo.material.uniforms.uCouleur.value.fromArray(hexVersRgb(couleurs.spotTeinte));
    sol.uSol.value = g.sol;
    sol.uForceReflet.value = decor.reflet;
    poussiere.material.uniforms.uOpaciteFormes.value = decor.formesOpacite;
    P = parametres(reglages, etat.palier, W / Hc);
    camera.fov = P.fov;
    camera.aspect = W / Hc;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    miroirSol.makeScale(1, -1, 1).premultiply(new Matrix4().makeTranslation(0, 2 * g.sol, 0));
    construireCarres();
    construirePoussiere();
  }

  function poserLogo(t) {
    const u = logo.material.uniforms;
    u.uTexture.value = t;
    const b = t.userData.lettres;
    u.uLettres.value.set(b[0], b[1], b[2], b[3]);
    u.uLettreFin.value = b[4];
  }

  // --- Après le passage, sans désagrégation (galerie.apresPassage) ----------------------------------
  //   mur       : il recule et s'accroche au mur, éclairé doucement ; à la fin, toute la collection en enfilade ;
  //   miniature : il rapetisse et file se ranger dans la barre de miniatures en bas de l'écran ;
  //   orbite    : il rapetisse et part tourner lentement autour du grand « echo » du fond.
  const lisse01 = (u) => u * u * (3 - 2 * u);
  const sitesHorsFinal = () => ecrans.filter((e) => !e.site.final);

  function poseMur(e, i) {
    // Les tableaux d'un même mur sont accrochés sur un même plan, côte à côte : ils ne se chevauchent jamais.
    const g = reglages.galerie;
    const rang = ecrans.slice(0, i).filter((o) => o.cote === e.cote && !o.site.final).length;
    const r = g.murRotationDeg * DEG;
    const pasMur = LARGEUR * g.murEchelle + g.murEcart; // largeur d'un tableau + l'espace entre deux
    return {
      x: e.cote * (P.ecartMur + g.murRecul) - e.cote * Math.cos(r) * pasMur * rang,
      y: 0.08,
      z: -g.murProfondeur - Math.sin(r) * pasMur * rang,
      rotY: -e.cote * r,
      echelle: g.murEchelle,
      lumiere: 1,
      propre: 0.62,
      arc: 0,
    };
  }

  function poseMiniature(i) {
    const el = document.querySelector(`.miniature[data-i="${i}"]`);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const d = 1.4;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    return {
      x: ((cx / W) * 2 - 1) * P.tanH * d,
      y: (1 - (cy / Hc) * 2) * P.tanV * d,
      z: -d,
      rotY: 0,
      echelle: ((r.width / W) * 2 * P.tanH * d) / LARGEUR,
      lumiere: 1,
      propre: 0.95,
      arc: 0.25,
    };
  }

  function poseOrbite(i) {
    const { galerie: g, decor } = reglages;
    const autres = sitesHorsFinal();
    const k = autres.indexOf(ecrans[i]);
    const dLogo = P.dFond + decor.logoRecul;
    const R = Math.max(decor.logoLargeur, 0.3) * 2 * P.tanH * dLogo * g.orbiteRayon;
    const a = (k / autres.length) * Math.PI * 2 + temps * g.orbiteVitesse;
    return {
      x: R * Math.cos(a),
      y: 0.05 + R * 0.1 * Math.sin(a),
      z: -dLogo + R * 0.32 * Math.sin(a),
      rotY: -0.25 * Math.cos(a),
      echelle: g.orbiteEchelle,
      lumiere: 1,
      propre: 0.72,
      arc: 1.2,
    };
  }

  function apresPassage(e, i, p, defil, vus, presence) {
    const { galerie: g, decor, lumieres: l } = reglages;
    const mode = g.apresPassage;
    const cible = mode === 'mur' ? poseMur(e, i) : mode === 'miniature' ? poseMiniature(i) : poseOrbite(i);
    etat.galerie.arrivees ??= [];
    if (!cible) return;
    const duree = mode === 'orbite' ? 0.6 : mode === 'mur' ? 0.3 : 0.32;
    const u = Math.min(1, (p - 0.5) / duree);
    const k = lisse01(u);
    // L'écran est arrivé dans la barre : la miniature HTML prend le relais.
    etat.galerie.arrivees[i] = mode === 'miniature' && u >= 1;
    // À la fin de la galerie, tout s'éteint avec les lumières.
    // À la fin, les tableaux s'éteignent vite : dès que « Votre site ici » commence à se défaire.
    const sortie = Math.max(etat.galerie.sortie, lisse(0, 0.18, etat.galerie.F) * 0.6);
    if (etat.galerie.arrivees[i] || sortie > 0.599) return;
    if (P.centre && mode === 'mur' && u >= 0.56 && etat.galerie.zoom.index !== i) return; // écran étroit : parti
    const q0 = pose(P, 0.5, e.cote);
    let x = q0.x + (cible.x - q0.x) * k;
    let y = q0.y + (cible.y - q0.y) * k + cible.arc * Math.sin(Math.PI * k);
    let z = q0.z + (cible.z - q0.z) * k;
    let rotY = q0.rotY + (cible.rotY - q0.rotY) * k;
    let s = 1 + (cible.echelle - 1) * k;
    let lumiere = 1 + (cible.lumiere - 1) * k;
    // Ouvert au clic : il quitte le mur et vient en grand, puis y retourne.
    const zoom = etat.galerie.zoom;
    const ez = zoom.t * zoom.t * (3 - 2 * zoom.t);
    if (zoom.index === i && ez > 0) {
      const zp = poseZoom();
      x += (zp.x - x) * ez;
      y += (zp.y - y) * ez;
      z += (zp.z - z) * ez;
      rotY *= 1 - ez;
      s += (1 - s) * ez;
      lumiere += (1 - lumiere) * ez;
    } else if (zoom.index >= 0) {
      lumiere *= 1 - 0.75 * ez;
    }
    e.mesh.visible = true;
    e.mesh.position.set(x, y, z);
    e.mesh.rotation.set(0, rotY, 0);
    e.mesh.scale.set(s, s, 1);
    const um = e.mesh.material.uniforms;
    // Sa propre lumière douce (les projecteurs, eux, suivent le site actuel)
    if (um.uAmbiance === communs.uAmbiance) um.uAmbiance = { value: l.ambiance };
    um.uAmbiance.value = l.ambiance + (cible.propre - l.ambiance) * k;
    const ouvert = zoom.index === i ? ez : 0;
    um.uAmbiance.value += (0.9 - um.uAmbiance.value) * ouvert;
    um.uLumiere.value = lumiere;
    // Sur écran étroit, le couloir n'a pas la place pour des tableaux : le site part sur le côté en s'effaçant.
    const trajet = P.centre ? 1 - lisse(0, 0.55, k) * (1 - ouvert) : 1;
    um.uOpacite.value = (1 - lisse(0, 0.6, sortie)) * trajet;
    // Ouvert au clic depuis le mur : il passe devant tout.
    if (ouvert > 0) e.mesh.renderOrder = 1.9;
    um.uReflet.value = 0.5;
    um.uDefil.value = defil;
    um.uFenetre.value = e.fenetre;
    // Au mur : le numéro gravé laisse la place à la plaque dorée avec le nom du site.
    e.plaque.material.uniforms.uLumiere.value = lumiere * (1 - lisse(0, 0.35, k));
    e.doree.material.uniforms.uLumiere.value = mode === 'mur' && !P.centre ? lumiere * lisse(0.6, 1, k) * (1 - lisse(0, 0.6, sortie)) * (1 - ouvert) : 0;
    e.halo.material.uniforms.uForce.value = 0;
    e.reflet.visible = decor.reflet > 0 && mode !== 'miniature' && (mode === 'mur' || k < 0.6);
    e.reflet.material.uniforms.uFonduReflet.value = mode === 'mur' ? 1 : 1 - k;
    if (u < 0.6) {
      const I = intensite(reglages, p) * (1 - u);
      vus.push({ p, x, y, z, I, lumiere, cote: e.cote, teinte: e.teinte, poids: I ** l.nettete * lumiere });
    }
    void presence;
  }

  /** Pose « en grand » d'un écran ouvert au clic (#19). */
  function poseZoom() {
    if (etat.palier === 'mobile') {
      const d = 0.8 / (0.92 * P.tanH);
      return { x: 0, y: 0.42 * P.tanV * d, z: -d };
    }
    const d = 0.8 / (0.56 * P.tanH);
    return { x: -(0.5 - 0.35) * 2 * P.tanH * d, y: 0, z: -d };
  }

  /** Écran visé par le curseur (le site actuel seulement) : index ou −1, et le point touché (uv). */
  function viser(x, y) {
    // Tous les écrans visibles comptent (celui qui arrive, celui du milieu, les tableaux au mur) : le plus proche gagne.
    const zi = etat.galerie.zoom.index;
    const candidats = ecrans.filter((e, i) => e.mesh.visible && (zi < 0 || i === zi)).map((e) => e.mesh);
    if (!candidats.length) return { index: -1 };
    raycaster.setFromCamera({ x: (x / W) * 2 - 1, y: -(y / Hc) * 2 + 1 }, camera);
    const touche = raycaster.intersectObjects(candidats, false)[0];
    if (!touche) return { index: -1 };
    return { index: ecrans.findIndex((e) => e.mesh === touche.object), uv: touche.uv };
  }

  /**
   * Zone de désagrégation : un plan à distance fixe de la caméra (desagregation.zone).
   * Chaque carré se détache quand il le traverse ; renvoie le p où ça arrive pour un point de l'écran
   * situé à x (repère de l'écran), la pose après le virage étant fixe (même calcul que le shader).
   */
  function passage(xLocal, yLocal, rotY, zone, pente) {
    const D = zone - xLocal * Math.sin(rotY) + pente * yLocal;
    return D > 0.12 ? 0.5 + (P.dMilieu - D) / P.vitesse : 99;
  }

  /** Début (bord le plus proche sur la zone) et fin (bord éloigné + confettis qui restent) pour un côté. */
  function bornesDesagregation(cote) {
    const { desagregation: dz } = reglages;
    const zone = parPalier(dz.zone, etat.palier);
    const pente = parPalier(dz.pente, etat.palier);
    const apres = pose(P, 0.5, cote); // après le virage, avant la sortie latérale
    const coins = [-1, 1].flatMap((sx) => [-0.5, 0.5].map((y) => passage((sx * LARGEUR) / 2, y, apres.rotY, zone, pente)));
    const debut = Math.min(...coins);
    const fin = Math.max(...coins);
    return { zone, pente, apres, debut, fin: fin + Math.max(0.32, dz.reste > 0 ? dz.dureeReste : 0) + 0.02 };
  }

  /** Carrés d'un écran. Écran final : pose figée à p = sortieDebut (ils forment le bouton). Les autres : ils
   *  suivent l'écran et se détachent un à un en traversant la zone. */
  function preparerCarres(e, p, defil) {
    const { galerie: g, desagregation: dz } = reglages;
    const c = e.carres;
    const cu = c.material.uniforms;
    if (e.site.final) {
      const qf = poseFinale(P, g.sortieDebut);
      c.position.set(qf.x, qf.y, qf.z);
      c.rotation.set(0, qf.rotY, 0);
      cu.uLumiere.value = qf.lumiere;
      cu.uReflet.value = g.sortieDebut * 1.5 - 0.25;
    } else {
      const q = pose(P, Math.min(p, 1.2), e.cote);
      const bornes = bornesDesagregation(e.cote);
      c.position.set(q.x, q.y, q.z);
      c.rotation.set(0, q.rotY, 0);
      cu.uLumiere.value = q.lumiere;
      cu.uReflet.value = Math.min(p, 1) * 1.5 - 0.25;
      cu.uP.value = p;
      cu.uDMilieu.value = P.dMilieu;
      cu.uVitesse.value = P.vitesse;
      cu.uZone.value = bornes.zone;
      cu.uPente.value = bornes.pente;
      cu.uPoseX.value = bornes.apres.x;
      cu.uLateral.value = P.lateral;
      cu.uRotY.value = bornes.apres.rotY;
      cu.uReste.value = dz.reste;
      cu.uDureeReste.value = dz.dureeReste;
      cu.uTemps.value = temps;
    }
    c.visible = true;
    cu.uTemps.value = temps;
    cu.uTexture.value = e.mesh.material.uniforms.uTexture.value;
    cu.uDefil.value = defil;
    cu.uFenetre.value = e.fenetre;
    cu.uK.value = borner((p - g.sortieDebut) / (1 - g.sortieDebut));
    cu.uEnvol.value = [dz.sortieMin, dz.sortieMax, dz.versCamera, dz.montee];
    cu.uForme.value.set(dz.rotationDeg * DEG, dz.echelleFin, 0);
  }

  function mettreAJour(dt) {
    if (!P) return;
    if (etat.fond.progression > 0.01 || etat.galerie.S > 0) preparerTexturesUneParUne();
    appliquerReglages();
    temps += dt;
    const { galerie: g, lumieres: l, decor, interaction: it } = reglages;
    const presence = etat.fond.lumieres * (1 - etat.galerie.sortie);
    const ps = progressions(etat.galerie.S, ecrans.length, g.decalage);
    const zoom = etat.galerie.zoom;
    const ez = zoom.t * zoom.t * (3 - 2 * zoom.t);
    const vus = [];
    let formationVisible = false;

    // Survol (curseur fin) : écran visé, pour l'inclinaison et l'étiquette « Voir le projet »
    const vise = pointeurFin() && pointeur.actif && zoom.t < 0.01 ? viser(pointeur.x, pointeur.y) : { index: -1 };
    etat.galerie.survol = vise.index;

    ecrans.forEach((e, i) => {
      const p = ps[i];
      e.p = p;
      const tex = textures?.[i];
      e.fenetre = tex ? tex.fenetre : 1;
      // Zone de désagrégation : début (le bord proche la touche) et fin (confettis compris)
      // (sans désagrégation des sites — mur, miniature, orbite —, un site ne se défait jamais, même en arrivant)
      const bornes = e.site.final ? { debut: g.sortieDebut, fin: 1 } : g.apresPassage !== 'desagregation' ? { debut: 99, fin: 99 } : bornesDesagregation(e.cote);
      const pDeb = bornes.debut;
      // La page défile dans l'écran tant qu'il avance (figée avant la désagrégation : le raccord reste exact)
      if ((p > 0 && p < pDeb - 0.03) || zoom.index === i) e.horloge += dt;
      const defil = defilementPage(e.horloge) * (1 - e.fenetre);
      if (tex) e.teinte = tex.teinte;

      const visible = p > 0 && p < 1;
      e.mesh.visible = false;
      e.reflet.visible = false;
      e.carres.visible = false;
      e.halo.visible = false;
      e.mesh.scale.set(1, 1, 1);
      e.doree.material.uniforms.uLumiere.value = 0;
      e.mesh.material.uniforms.uOpacite.value = 1;
      e.mesh.renderOrder = zoom.index === i && ez > 0 ? 1.9 : ordreEcran(i);
      if (e.mesh.material.uniforms.uAmbiance !== communs.uAmbiance) e.mesh.material.uniforms.uAmbiance = communs.uAmbiance;
      // Après le milieu, au lieu de se désagréger (galerie.apresPassage) : mur, miniature ou orbite
      if (g.apresPassage !== 'desagregation' && !e.site.final && p > 0.5) {
        apresPassage(e, i, p, defil, vus, presence);
        return;
      }
      if (etat.galerie.arrivees) etat.galerie.arrivees[i] = false;
      // Après la zone : il ne reste que quelques confettis qui flottent
      if (!e.site.final && p >= 1 && p < bornes.fin) {
        preparerCarres(e, p, defil);
        return;
      }
      if (!visible) {
        // Après la fin de la galerie, l'écran final continue de former le bouton.
        const formation = e.site.final && p >= 1 && etat.galerie.F > 0 && etat.galerie.F < 1;
        if (formation) {
          preparerCarres(e, p, defil);
          formationVisible = true;
        }
        return;
      }
      const q = e.site.final ? poseFinale(P, p) : pose(P, p, e.cote);
      let { x, y, z, rotY } = q;
      let lumiere = q.lumiere;
      if (zoom.index === i && ez > 0) {
        const zp = poseZoom();
        x += (zp.x - x) * ez;
        y += (zp.y - y) * ez;
        z += (zp.z - z) * ez;
        rotY *= 1 - ez;
        lumiere += (1 - lumiere) * ez;
      } else if (zoom.index >= 0) {
        lumiere *= 1 - 0.75 * ez;
      }

      // Inclinaison vers le curseur au survol, qui s'efface avant la désagrégation
      if (vise.index === i && vise.uv) e.inclineVoulue.set(-(vise.uv.y - 0.5), vise.uv.x - 0.5).multiplyScalar(2 * it.inclinaisonDeg * DEG);
      else e.inclineVoulue.set(0, 0);
      e.incline.lerp(e.inclineVoulue, 1 - (1 - 0.14) ** (dt * 60));
      const fondu = lisse(pDeb - 0.02, pDeb - 0.1, p);
      e.mesh.position.set(x, y, z);
      e.mesh.rotation.set(e.incline.x * fondu, rotY + e.incline.y * fondu, 0);

      const u = e.mesh.material.uniforms;
      u.uLumiere.value = lumiere;
      u.uReflet.value = p * 1.5 - 0.25;
      u.uDefil.value = defil;
      u.uFenetre.value = e.fenetre;
      e.plaque.material.uniforms.uLumiere.value = lumiere * lisse(pDeb, pDeb - 0.08, p) * (1 - ez);

      const I = zoom.index === i ? 1 : intensite(reglages, p);
      vus.push({ p, x, y, z, I, lumiere, cote: e.cote, teinte: e.teinte, poids: zoom.index === i ? 1e6 * ez + I ** l.nettete * lumiere : I ** l.nettete * lumiere });

      // Halo : seulement l'écran bien éclairé
      // (il s'éteint avant la désagrégation : il est attaché à l'écran, qui laisse alors place aux carrés)
      const force = presence * Math.max(0, (I - 0.45) / 0.55) ** 2 * l.haloEcran * lumiere * lisse(pDeb, pDeb - 0.06, p);
      e.halo.material.uniforms.uForce.value = force;
      e.halo.visible = force > 0.002;

      const k = (p - pDeb) / (1 - pDeb);
      e.reflet.material.uniforms.uFonduReflet.value = 1 - lisse(0, 0.35, k);
      e.reflet.visible = decor.reflet > 0 && k < 0.35;
      if (p >= pDeb) {
        // Désagrégation : la grille prend la place exacte de l'écran, et le reflet de l'écran
        // s'estompe pendant que les carrés s'envolent.
        preparerCarres(e, p, defil);
        if (e.site.final) formationVisible = etat.galerie.F < 1;
      } else {
        e.mesh.visible = true;
      }
    });

    // Fin : les carrés de « Votre site ici » forment le bouton « Réserver » de la fin de page ;
    // les particules du logo vont se poser sur le départ des deux traits bleus (ui/lignes.js).
    const final = ecrans[ecrans.length - 1];
    const F = etat.galerie.F;
    const L = etat.galerie.lignes;
    if (final.carres.visible) {
      final.carres.visible = F < 1;
      const fu = final.carres.material.uniforms;
      bouton.el ??= document.querySelector('.fin .bouton--grand');
      if (bouton.el) {
        // Sa place définitive : là où il sera quand la formation s'achève (le bouton HTML y est tenu).
        const r = bouton.el.getBoundingClientRect();
        const d = 1.9;
        const fin = etat.galerie.plageF?.[1] ?? window.scrollY;
        const cx = r.left + r.width / 2;
        const cy = r.top - (etat.galerie.boutonDecalage ?? 0) + r.height / 2 - Math.max(0, fin - window.scrollY);
        fu.uF.value = F;
        fu.uBouton.value = [((cx / W) * 2 - 1) * P.tanH * d, (1 - (cy / Hc) * 2) * P.tanV * d, (r.width / W) * 2 * P.tanH * d, (r.height / Hc) * 2 * P.tanV * d];
        fu.uBoutonZ.value = -d;
        fu.uDemiLargeur.value = P.tanH * d;
      }
      // Téléphone : le départ et le bouton sont proches ; la traînée fait donc une grande arche par le haut de l'écran
      // (au lieu de plonger sous le bouton, derrière la barre de Safari) et traverse toute la largeur. La toile passe
      // devant le texte pendant la formation (galerie-ui.js) : le nuage en vol reste visible sur le titre qui monte ;
      // seuls les carrés déjà posés dans le bouton passent derrière lui.
      const telephone = etat.palier === 'mobile';
      if (telephone) fu.uCreux.value.set(-0.75, 0.6, 2.3);
      else fu.uCreux.value.set(0.45, 1, 1);
      fu.uMasqueArrives.value = telephone ? 1 : 0;
      // Le titre de la fin monte et passe devant le bouton en formation : les carrés s'effacent dessous.
      titre.el ??= document.querySelector('.fin__titre');
      if (titre.el) {
        const t = titre.el.getBoundingClientRect();
        fu.uMasque.value.set((t.left / W) * 2 - 1, 1 - (t.bottom / Hc) * 2, (t.right / W) * 2 - 1, 1 - (t.top / Hc) * 2);
      }
    }
    if (L?.pret && F > 0 && F < 1) {
      const d = 1.9;
      for (let k = 0; k < 64; k++) {
        const px = L.amorce[k * 2];
        const py = L.amorce[k * 2 + 1];
        ligneMonde.value[k].set(((px / W) * 2 - 1) * P.tanH * d, (1 - (py / Hc) * 2) * P.tanV * d, -d);
      }
      epaisseurLigne.value = ((L.epaisseur / Hc) * 2 * P.tanV * d) * 0.95;
      teteAmorce.value.set(L.tete[0], L.tete[1]);
      arrivee.value.fromArray(L.arrivee);
      particulesLogo.material.uniforms.uApproche.value = reglages.lignes.approche;
      particulesLogo.material.uniforms.uF.value = F;
    }
    // Sur téléphone, pas de traits : les particules du logo descendent et s'éteignent.
    const sansTraits = !!L?.sansTraits;
    particulesLogo.material.uniforms.uSansTraits.value = sansTraits ? 1 : 0;
    particulesLogo.material.uniforms.uF.value = F;
    particulesLogo.visible = (!!L?.pret || sansTraits) && F > 0 && F < 1 && logo.visible;
    if (particulesLogo.visible) formationVisible = true;

    // Projecteurs : les 4 suivent le site actuel (moyenne pondérée, le logo du fond quand il n'y a rien).
    const dLogo = P.dFond + decor.logoRecul;
    const poidsLogo = 0.5 ** l.nettete;
    vus.push({ x: 0, y: 0.05, z: -dLogo, I: decor.logoLumiere, cote: 0, teinte: [0.72, 0.64, 1], poids: poidsLogo });
    let actuel = -1;
    let meilleur = 0;
    ecrans.forEach((e, i) => {
      const v = vus.find((w) => w.p === e.p);
      if (v && v.poids > meilleur) {
        meilleur = v.poids;
        actuel = i;
      }
    });
    if (actuel < 0) {
      // Aucun écran éclairé (l'écran final se défait, par exemple) : celui qui est le plus près du milieu.
      let ecart = Infinity;
      ecrans.forEach((e, i) => {
        if (e.p > 0 && e.p < 1.05 && Math.abs(e.p - 0.5) < ecart) {
          ecart = Math.abs(e.p - 0.5);
          actuel = i;
        }
      });
    }
    etat.galerie.actuel = Math.max(0, actuel);
    etat.galerie.intensite = actuel >= 0 ? intensite(reglages, ecrans[actuel].p) : 0;

    const lissage = 1 - (1 - l.suivi) ** (dt * 60);
    let poids = 0;
    let I = 0;
    const centre = [0, 0, 0];
    const teinte = [0, 0, 0];
    let cote = 0;
    for (const v of vus) {
      poids += v.poids;
      cote += v.poids * v.cote;
      I += v.poids * v.I;
      for (let k = 0; k < 3; k++) teinte[k] += v.poids * v.teinte[k];
      centre[0] += v.poids * v.x;
      centre[1] += v.poids * v.y;
      centre[2] += v.poids * v.z;
    }
    if (l.cible === 'actuel' || P.centre || zoom.index >= 0) {
      for (const cote of [-1, 1]) {
        cibleVoulue[cote].set(centre[0] / poids, centre[1] / poids, centre[2] / poids);
        intensiteMur[cote] = presence * (I / poids);
      }
    } else {
      // Cible « murs » (brief §7.5) : chaque paire suit l'écran de son mur.
      for (const cote of [-1, 1]) {
        const a = ecrans.filter((e) => e.cote === cote && e.p > 0 && e.p < 1).sort((m, n) => Math.abs(m.p - 0.5) - Math.abs(n.p - 0.5))[0];
        if (a) cibleVoulue[cote].copy(a.mesh.position);
        else cibleVoulue[cote].set(0, 0.05, -dLogo);
        intensiteMur[cote] = presence * (a ? intensite(reglages, a.p) : decor.logoLumiere);
      }
    }
    for (const cote of [-1, 1]) cibleLissee[cote].lerp(cibleVoulue[cote], lissage);

    // La lumière prend la couleur du site éclairé (#11).
    const base = hexVersRgb(reglages.couleurs.spot);
    for (let k = 0; k < 3; k++) {
      const voulue = base[k] + (teinte[k] / poids - base[k]) * l.teinteSite;
      teinteLissee[k] += (voulue - teinteLissee[k]) * lissage;
    }
    communs.uSpotCouleur.value.fromArray(teinteLissee);

    // Le site regardé est sur un mur : les projecteurs de ce côté s'éteignent, ceux d'en face l'éclairent.
    const coteVoulu = P.centre || zoom.index >= 0 ? 0 : cote / poids;
    coteLisse += (coteVoulu - coteLisse) * lissage;
    const eteint = (sx) => Math.min(1, Math.max(0, 1 - sx * coteLisse * l.extinctionCote));
    faisceaux.uniforms.uCouleur.value.fromArray(teinteLissee);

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
      spotI[k] = intensiteMur[sx] * eteint(sx);
      fu.uCoin.value[k].set(sx < 0 ? 0 : W, sy > 0 ? 0 : Hc);
      projete.copy(cibleLissee[sx]).project(camera);
      fu.uCible.value[k].set((projete.x * 0.5 + 0.5) * W, (0.5 - projete.y * 0.5) * Hc);
      const norm = Math.max(0, (intensiteMur[sx] / Math.max(presence, 1e-4) - l.base) / (1 - l.base));
      fu.uOpacite.value[k] = presence * (l.opaciteMin + (l.opaciteMax - l.opaciteMin) * Math.min(norm, 1)) * eteint(sx);
    });
    fu.uHalo.value = presence * l.halo * 0.25;

    // Décor
    // sur un écran étroit, le logo prend presque toute la largeur (sinon il paraît tout petit au fond)
    const largeurLogo = (etat.palier === 'mobile' ? decor.logoLargeurMobile : decor.logoLargeur) * 2 * P.tanH * dLogo;
    logo.visible = decor.logoLargeur > 0;
    logo.position.set(0, 0.05, -dLogo);
    particulesLogo.position.copy(logo.position);
    logo.scale.set(largeurLogo, largeurLogo, 1);
    particulesLogo.scale.copy(logo.scale);
    // Le logo n'est vraiment éclairé que quand les projecteurs sont sur lui (avant le premier écran, après le dernier).
    partLogo += (poidsLogo / poids - partLogo) * lissage;
    // Fin : le nuage blanc découvre le logo, qui s'éclaire puis se défait de gauche à droite en particules.
    const { logoDebut, logoDuree } = reglages.lignes;
    const Fl = etat.galerie.F;
    logo.material.uniforms.uLumiere.value = Math.max(presence * (0.18 + 0.82 * partLogo), 0.95 * lisse(0, logoDebut, Fl) * (Fl < 1 ? 1 : 0));
    logo.material.uniforms.uBalayage.value = Fl > 0 ? borner((Fl - logoDebut) / logoDuree) : 0;
    particulesLogo.material.uniforms.uLogo.value.set(logoDebut, logoDuree);
    logo.material.uniforms.uTemps.value = temps;
    logo.material.uniforms.uVitesseLettres.value = decor.vitesseLettres;
    logoReflet.visible = logo.visible && decor.reflet > 0 && presence > 0.002 && etat.galerie.F < reglages.lignes.logoDebut;
    const cible = cibleLissee[-1];
    flaque.position.set(cible.x, g.sol + 0.002, Math.max(cible.z, -12));
    const pr = Math.max(0.6, -cible.z * 0.35);
    flaque.scale.set(pr, pr, 1);
    flaque.material.uniforms.uForce.value = presence * decor.flaque * (intensiteMur[-1] / Math.max(presence, 1e-4));
    flaque.material.uniforms.uCouleur.value.fromArray(teinteLissee);
    poussiere.material.uniforms.uTemps.value = temps;
    poussiere.material.uniforms.uPresence.value = presence * (1 - 0.75 * ez);
    poussiere.material.uniforms.uEchellePx.value = window.devicePixelRatio > 1 ? Math.min(window.devicePixelRatio, 2) : 1;

    // Reflets : la géométrie de l'écran, retournée sous le sol
    for (const e of ecrans) {
      if (!e.reflet.visible) continue;
      e.mesh.updateMatrixWorld();
      e.reflet.matrix.multiplyMatrices(miroirSol, e.mesh.matrixWorld);
      e.reflet.matrixWorldNeedsUpdate = true;
    }
    logo.updateMatrixWorld();
    logoReflet.matrix.multiplyMatrices(miroirSol, logo.matrixWorld);
    logoReflet.matrixWorldNeedsUpdate = true;

    rendu = { presence, visibles: ecrans.some((e) => e.mesh.visible || e.carres.visible), formationVisible };
  }

  function passePleinEcran(renderer, mat, cible) {
    passe.material = mat;
    renderer.setRenderTarget(cible);
    renderer.render(scenePasse, camera);
  }

  function flouter(renderer, [a, b], echelles) {
    for (const echelle of echelles) {
      flou.uniforms.uSource.value = a.texture;
      flou.uniforms.uPas.value.set(echelle / a.width, 0);
      passePleinEcran(renderer, flou, b);
      flou.uniforms.uSource.value = b.texture;
      flou.uniforms.uPas.value.set(0, echelle / a.height);
      passePleinEcran(renderer, flou, a);
    }
  }

  function dessiner(renderer) {
    if (!textures || textures.length < ecrans.length) creerTextures();
    const { lumieres: l, decor } = reglages;
    renderer.setClearColor(0x000000, 0);

    // Bloom à mi-résolution (desktop) : les parties les plus claires des écrans
    const bloom = etat.palier === 'desktop' && l.bloom > 0 && ciblesBloom && rendu.visibles;
    if (bloom) {
      const [a, b] = ciblesBloom;
      renderer.setRenderTarget(a);
      renderer.clear();
      renderer.render(scene, camera);
      seuil.uniforms.uSource.value = a.texture;
      seuil.uniforms.uSeuil.value = l.bloomSeuil;
      passePleinEcran(renderer, seuil, b);
      flouter(renderer, [b, a], [1, 2.2]);
    }

    // Reflets sur le sol : rendus à part, floutés, puis posés en premier
    const avecReflets = decor.reflet > 0 && ciblesReflet && rendu.presence > 0.002;
    if (avecReflets) {
      renderer.setRenderTarget(ciblesReflet[0]);
      renderer.clear();
      renderer.render(sceneReflets, camera);
      flouter(renderer, ciblesReflet, etat.palier === 'mobile' ? [1] : [1, 1.8]);
    }
    renderer.setRenderTarget(null);
    if (avecReflets) {
      compositionReflet.uniforms.uSource.value = ciblesReflet[0].texture;
      passePleinEcran(renderer, compositionReflet, null);
    }

    renderer.render(sceneDecor, camera);
    // Les faisceaux, dans l'air : les écrans passent devant (la lumière sur leur surface est déjà calculée)
    if (rendu.presence > 0.002) passePleinEcran(renderer, faisceaux, null);
    renderer.render(scene, camera);
    if (bloom) {
      composition.uniforms.uSource.value = ciblesBloom[1].texture;
      composition.uniforms.uForce.value = l.bloom;
      passePleinEcran(renderer, composition, null);
    }
  }

  return {
    camera,
    redimensionner(largeur, hauteur, renderer) {
      rendererCourant = renderer;
      W = largeur;
      Hc = hauteur;
      appliquerReglages();
      const dpr = renderer.getPixelRatio();
      const opts = { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false };
      ciblesBloom?.forEach((c) => c.dispose());
      ciblesReflet?.forEach((c) => c.dispose());
      ciblesBloom = etat.palier === 'desktop' ? [0, 1].map(() => new WebGLRenderTarget(Math.round((W * dpr) / 2), Math.round((Hc * dpr) / 2), opts)) : null;
      const div = etat.palier === 'mobile' ? 4 : 2;
      ciblesReflet = [0, 1].map(() => new WebGLRenderTarget(Math.round((W * dpr) / div), Math.round((Hc * dpr) / div), opts));
    },
    mettreAJour,
    actif: () => !!rendu && (rendu.presence > 0.002 || rendu.visibles || rendu.formationVisible),
    /** p où commence la désagrégation d'un écran (son bord proche touche la zone). */
    debutDesagregation: (i) => (P ? bornesDesagregation(ecrans[i].cote).debut : 0.8),
    dessiner,
    viser,
    /** Position de défilement (px) où le site i est au milieu (p = 0,5). */
    defilementPour(i) {
      const el = document.getElementById('realisations');
      const cases = (ecrans.length - 1) * reglages.galerie.decalage + 1;
      const t = 0.5 + reglages.galerie.decalage * i;
      return el.offsetTop + (t / cases) * (el.offsetHeight - window.innerHeight);
    },
    nombre: ecrans.length,
    /** Coins de l'écran à l'écran (px) pour une progression p : sert à vérifier les cibles du §7.3. */
    mesurer(p, cote = -1) {
      const q = pose(P, p, cote);
      const m = new Mesh(plan);
      m.position.set(q.x, q.y, q.z);
      m.rotation.set(0, q.rotY, 0);
      m.updateMatrixWorld();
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
