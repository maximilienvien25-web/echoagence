// Premier écran : le bouton « Commencer » se défait en milliers de points, qui s'envolent puis viennent dessiner
// une statue à gauche. Elle respire, elle tourne un peu, et la souris y laisse des remous. Si le visiteur ne fait
// rien, tout cela se joue seul, sans hâte ; puis les points s'en vont doucement, et la couleur suivante monte.
//
// Chaque point connaît trois places : dans le bouton, en vol, dans la statue. La carte graphique glisse de l'une
// à l'autre selon l'avancée du défilement ; rien n'est calculé point par point en JavaScript.
import { BufferAttribute, BufferGeometry, PerspectiveCamera, Points, Scene, ShaderMaterial, Vector3, Vector4 } from 'three';
import { hasard, image, lisse, plage, suivre } from '../outils.js';
import { recit } from '../recit.js';
import { LUMIERE } from '../outils3d.js';

const REMOUS = 8; // traces de souris gardées en mémoire
const ARRET = 0.62; // là où la statue est finie, et où la page se pose
const SORTIE = 0.68;
const RECUL = 3.1716; // distance de la caméra : à cette distance, l'écran fait 2 unités de haut

const SOMMET = /* glsl */ `
  uniform float uTemps;
  uniform float uDpr;
  uniform float uHauteur;   // hauteur de l'écran en pixels
  uniform float uEclat;     // 0 : dans le bouton, 1 : en vol
  uniform float uForme;     // 0 : en vol, 1 : dans la statue
  uniform float uSortie;    // 1 : tout s'éparpille
  uniform vec4 uBouton;     // centre (x, y), largeur, hauteur
  uniform vec4 uStatue;     // centre (x, y), taille, pivot (radians)
  uniform vec3 uSouris;     // x, y, présence
  uniform vec3 uRemous[${REMOUS}]; // x, y, âge (négatif : éteint)
  attribute vec3 aStatue;
  attribute vec3 aVol;
  attribute vec4 aGraine;
  attribute float aLum;
  varying float vLum;

  mat2 tourne(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

  void main() {
    // --- dans le bouton
    vec3 pB = vec3(uBouton.xy + position.xy * uBouton.zw, 0.0);

    // --- en vol : un grand tourbillon lent, chaque point à son allure
    vec3 pV = aVol;
    float allure = 0.35 + aGraine.y;
    pV.xz = tourne(uTemps * 0.07 * allure + uEclat * 1.3 + uForme * 0.9) * pV.xz;
    pV.y += 0.07 * sin(uTemps * 0.5 * allure + aGraine.w * 6.283);

    // --- dans la statue
    vec3 q = aStatue;
    float poussiere = step(0.9, aGraine.z); // un point sur dix reste libre, autour
    q.xy += 0.004 * vec2(sin(uTemps * 0.9 + aGraine.w * 40.0), cos(uTemps * 0.7 + aGraine.x * 40.0)); // elle respire
    q.xz = tourne(uStatue.w) * q.xz;
    vec3 pS = vec3(uStatue.xy, 0.0) + q * uStatue.z;
    pS = mix(pS, vec3(uStatue.xy, 0.0) + vec3(tourne(uTemps * 0.05 * allure) * aVol.xy * 0.55, aVol.z * 0.4), poussiere);

    // la souris : elle écarte et soulève les points proches…
    vec2 ecart = pS.xy - uSouris.xy;
    float d = length(ecart);
    float f = uSouris.z * exp(-d * d / 0.022);
    pS.xy += normalize(ecart + 1e-4) * f * (0.012 + 0.05 * aGraine.x * aGraine.x);
    pS.z += f * (0.2 + 0.45 * aGraine.y);
    // … et laisse derrière elle des ronds dans l'eau
    float onde = 0.0;
    for (int i = 0; i < ${REMOUS}; i++) {
      float age = uRemous[i].z;
      if (age < 0.0) continue;
      float r = length(pS.xy - uRemous[i].xy);
      onde += sin(r * 26.0 - age * 9.0) * exp(-r * 4.5) * exp(-age * 1.5) * smoothstep(0.0, 0.25, age);
    }
    pS.z += onde * 0.11;
    pS.xy += normalize(ecart + 1e-4) * onde * 0.012;

    // --- d'une place à l'autre, chacun son tour
    float e1 = smoothstep(0.0, 1.0, clamp((uEclat * 1.7 - mix(aGraine.x, position.x + 0.5, 0.45) * 0.7), 0.0, 1.0));
    float e2 = smoothstep(0.0, 1.0, clamp((uForme * 1.6 - aGraine.x * 0.6), 0.0, 1.0));
    vec3 p = mix(pB, pV, e1);
    p = mix(p, pS, e2);
    // sortie : les points se détachent un à un et montent sans hâte, comme une poussière qu'on souffle
    float s = smoothstep(0.0, 1.0, clamp(uSortie * 1.5 - aGraine.y * 0.5, 0.0, 1.0));
    p += vec3((aGraine.x - 0.5) * 1.1, 0.5 + aGraine.z * 0.9, (aGraine.w - 0.3) * 1.2) * s * s;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float pres = ${RECUL.toFixed(4)} / max(0.2, -mv.z);
    float lum = mix(1.0, mix(0.55 + 0.45 * aGraine.z, mix(aLum, 0.22, poussiere), e2), e1);
    float taille = mix(1.5, mix(1.7 + 1.6 * aGraine.z, 1.0 + 2.2 * lum, e2), e1);
    gl_PointSize = taille * pres * uDpr * uHauteur / 900.0;
    vLum = lum * (1.0 - s) * (1.0 + 2.5 * f + 1.5 * abs(onde));
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uOpacite;
  varying float vLum;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.18, r) * vLum * uOpacite;
    gl_FragColor = vec4(vec3(a), a);
  }
`;

export function particules(ctx) {
  const N = ctx.tactile ? 38000 : 72000;
  const bouton = ctx.el('.entree__bouton');
  const entree = ctx.el('.entree');
  const phrase = recit(ctx.el('.particules__recit'));

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 30);
  camera.position.set(0, 0, RECUL);
  const uniformes = {
    uTemps: { value: 0 },
    uDpr: { value: 1 },
    uHauteur: { value: 900 },
    uEclat: { value: 0 },
    uForme: { value: 0 },
    uSortie: { value: 0 },
    uOpacite: { value: 0 },
    uBouton: { value: new Vector4(0, 0, 0.6, 0.12) },
    uStatue: { value: new Vector4(-0.8, 0, 1.5, 0) },
    uSouris: { value: new Vector3(0, 0, 0) },
    uRemous: { value: Array.from({ length: REMOUS }, () => new Vector3(0, 0, -1)) },
  };
  let points = null;
  let presence = 0;
  let pivot = 0;
  let dernierRemous = 0;
  let iRemous = 0;
  let format = 1; // largeur / hauteur de l'image de la statue
  let lue = false; // la phrase a été écrite en entier une fois : les boutons peuvent paraître
  let allume = 0; // (départ direct) l'instant où le grain de lumière s'est allumé

  /** Le bouton, dessiné à part : un point ne peut naître que là où il est blanc. */
  function masqueBouton() {
    const r = bouton.getBoundingClientRect();
    const l = Math.max(40, Math.round(r.width));
    const h = Math.max(20, Math.round(r.height));
    const c = document.createElement('canvas');
    c.width = l;
    c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.beginPath();
    g.roundRect(0, 0, l, h, h / 2);
    g.fill();
    const mot = bouton.querySelector('span');
    const rm = mot.getBoundingClientRect();
    const style = getComputedStyle(mot);
    g.globalCompositeOperation = 'destination-out';
    g.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    g.letterSpacing = style.letterSpacing;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(mot.textContent, rm.left - r.left + rm.width / 2, rm.top - r.top + rm.height / 2 + 1);
    const px = g.getImageData(0, 0, l, h).data;
    const pleins = [];
    for (let i = 0; i < l * h; i++) if (px[i * 4 + 3] > 128) pleins.push(i);
    return { l, h, pleins };
  }

  async function charger() {
    await document.fonts.ready;
    const img = await image('/experience/statue.jpg');
    const l = img.naturalWidth;
    const h = img.naturalHeight;
    format = l / h;
    const c = document.createElement('canvas');
    c.width = l;
    c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, l, h).data;
    // plus un endroit de la photo est clair, plus il reçoit de points ; les bords s'effacent
    const cumul = new Float32Array(l * h);
    let somme = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < l; x++) {
        const lum = px[(y * l + x) * 4] / 255;
        const bord = lisse(x / l, 1, 0.8) * lisse(y / h, 1, 0.82) * lisse(x / l, 0, 0.04);
        somme += Math.max(0, lum - 0.07) ** 1.25 * bord;
        cumul[y * l + x] = somme;
      }
    }
    const alea = hasard(11);
    const mb = masqueBouton();
    const pos = new Float32Array(N * 3); // place dans le bouton (de -0,5 à 0,5)
    const statue = new Float32Array(N * 3);
    const vol = new Float32Array(N * 3);
    const graine = new Float32Array(N * 4);
    const lums = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const b = mb.pleins[(alea() * mb.pleins.length) | 0];
      pos[i * 3] = ((b % mb.l) + alea()) / mb.l - 0.5;
      pos[i * 3 + 1] = 0.5 - (((b / mb.l) | 0) + alea()) / mb.h;
      // tirage dans la photo
      const v = alea() * somme;
      let a = 0;
      let z = l * h - 1;
      while (a < z) {
        const m = (a + z) >> 1;
        if (cumul[m] < v) a = m + 1;
        else z = m;
      }
      const x = a % l;
      const y = (a / l) | 0;
      const lum = px[a * 4] / 255;
      statue[i * 3] = ((x + alea()) / l - 0.5) * format;
      statue[i * 3 + 1] = 0.5 - (y + alea()) / h;
      statue[i * 3 + 2] = (lum - 0.4) * 0.16 + (alea() - 0.5) * 0.012;
      lums[i] = 0.25 + 0.75 * lum;
      const ang = alea() * Math.PI * 2;
      const ray = 0.5 + 2.6 * Math.sqrt(alea());
      vol[i * 3] = Math.cos(ang) * ray;
      vol[i * 3 + 1] = (alea() - 0.5) * 2.6;
      vol[i * 3 + 2] = Math.sin(ang) * ray * 0.75;
      for (let k = 0; k < 4; k++) graine[i * 4 + k] = alea();
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(pos, 3));
    geo.setAttribute('aStatue', new BufferAttribute(statue, 3));
    geo.setAttribute('aVol', new BufferAttribute(vol, 3));
    geo.setAttribute('aGraine', new BufferAttribute(graine, 4));
    geo.setAttribute('aLum', new BufferAttribute(lums, 1));
    points = new Points(
      geo,
      new ShaderMaterial({ uniforms: uniformes, vertexShader: SOMMET, fragmentShader: FRAGMENT, depthTest: false, ...LUMIERE }),
    );
    points.frustumCulled = false;
    scene.add(points);
  }

  /** Où est le bouton à l'écran : c'est là que naissent les points. */
  function mesurerBouton() {
    const { l, h } = ctx.taille;
    const r = bouton.getBoundingClientRect();
    const u = 2 / h; // un pixel, en unités de la scène
    uniformes.uBouton.value.set((r.left + r.width / 2 - l / 2) * u, (h / 2 - (r.top + r.height / 2)) * u, r.width * u, r.height * u);
    // venu de l'accueil (voir « direct » dans main.js) : pas de bouton ici, les points naissent d'un seul grain de
    // lumière, au milieu de l'écran
    if (ctx.direct) uniformes.uBouton.value.set(0, 0, 0.012, 0.012);
  }

  function redim() {
    const { h, aspect, dpr } = ctx.taille;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    uniformes.uDpr.value = dpr;
    uniformes.uHauteur.value = h;
    mesurerBouton();
    // la statue : à gauche sur un écran large, en haut sur un écran étroit. Plus petite qu'avant, pour que l'écran
    // respire : de l'air autour d'elle, entre elle et la phrase, et au-dessus du bouton (Maximilien, 2 janvier).
    const etroit = aspect < 0.9;
    const taille = etroit ? Math.min(0.8, (aspect * 2 * 0.8) / format) : Math.min(1.4, (aspect * 0.8) / format);
    uniformes.uStatue.value.x = etroit ? 0.02 : -aspect * 0.5;
    uniformes.uStatue.value.y = etroit ? 0.46 : 0.02;
    uniformes.uStatue.value.z = taille;
  }

  function maj(t) {
    const u = uniformes;
    const s = ctx.souris;
    u.uTemps.value = ctx.temps;
    // le bouton laisse la place aux points dès qu'on défile
    let fondu = plage(t, 0.002, 0.018);
    // (venu de l'accueil : le grain de lumière s'allume en une demi-seconde, puis éclate)
    if (ctx.direct) {
      if (!allume) allume = ctx.temps;
      fondu = Math.min(plage(ctx.temps - allume, 0, 0.45), 1);
    }
    if (fondu < 1) mesurerBouton();
    entree.style.opacity = (1 - fondu).toFixed(3);
    entree.style.pointerEvents = fondu > 0.5 ? 'none' : '';
    bouton.style.visibility = fondu >= 1 ? 'hidden' : '';
    u.uOpacite.value = fondu;
    u.uEclat.value = plage(t, 0.012, 0.27);
    u.uForme.value = plage(t, 0.27, 0.55);
    u.uSortie.value = plage(t, SORTIE, 1);

    const pose = lisse(t, 0.46, 0.56) * (1 - lisse(t, SORTIE, SORTIE + 0.08));
    phrase.maj(ctx.dt, t > 0.48 && t < SORTIE + 0.02);
    lue ||= phrase.finie();

    // souris, dans le repère de la scène
    const x = s.nx * ctx.taille.aspect;
    const y = s.ny;
    const surStatue = pose > 0.2 && (s.la || s.auto);
    presence = suivre(presence, surStatue ? 1 : 0, 6, ctx.dt);
    u.uSouris.value.set(x, y, presence);
    pivot = suivre(pivot, 0.1 * Math.sin(ctx.temps * 0.35) + (surStatue ? s.nx * 0.22 : 0), 3, ctx.dt);
    u.uStatue.value.w = pivot;
    const remous = u.uRemous.value;
    for (const r of remous) if (r.z >= 0) r.z = r.z > 4 ? -1 : r.z + ctx.dt;
    const vite = Math.hypot(s.vx, s.vy);
    if (surStatue && vite > 60 && ctx.temps - dernierRemous > 0.13) {
      remous[iRemous].set(x, y, 0);
      iRemous = (iRemous + 1) % REMOUS;
      dernierRemous = ctx.temps;
    }
  }

  return {
    id: 'particules',
    nom: 'Particules',
    duree: 3.6,
    theme: 'sombre',
    souris: true,
    direct: 0, // (départ direct depuis l'accueil) où commence l'écran : au grain de lumière
    lu: () => lue,
    arrets: [{ t: ARRET }],
    // la statue se forme à une allure tranquille ; le départ des points, lui, prend tout son temps
    allure: (t) => (t > ARRET + 0.01 ? { main: 0.36, auto: 0.36 } : { auto: 0.42 }),
    geste: (t) => (Math.abs(t - ARRET) < 0.03 ? { type: 'souris', mot: 'Passez sur la statue', motDoigt: 'Touchez la statue' } : null),
    // sans souris : un doigt invisible passe et repasse sur la statue
    fantome: (t) => {
      const st = uniformes.uStatue.value;
      const a = ctx.taille.aspect;
      return [(st.x + 0.3 * st.z * Math.sin(t * 0.8)) / a, st.y + 0.32 * st.z * Math.sin(t * 1.13 + 0.7)];
    },
    charger,
    redim,
    maj,
    rendre: (renderer) => points && renderer.render(scene, camera),
    scenes: () => [[scene, camera]],
  };
}
