// Une photo plein écran, et la souris devenue une grosse goutte d'eau : là où elle passe, on voit sous la photo
// le plan de la maison, tracé à partir de la photo elle-même. La goutte laisse une traîne qui se referme.
//
// La photo naît du point final du texte précédent : un disque noir de sa taille, posé dessus, qui enfle jusqu'à
// remplir l'écran pendant que la photo y monte.
//
// Deux passes : une petite image en mémoire garde la trace de la goutte (elle s'étale et s'efface peu à peu),
// puis l'écran mélange la photo et son plan selon cette trace, avec un reflet sur le bord de l'eau.
import { HalfFloatType, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RGBAFormat, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget } from 'three';
import { lisse, plage, suivre } from '../outils.js';
import { recit } from '../recit.js';
import { texture } from '../outils3d.js';

const OUVRE = 0.185; // la part du chapitre que prend l'ouverture
const ARRET = 0.34;

const SOMMET = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// La trace : ce qu'il y avait, un peu étalé, un peu effacé, plus la goutte là où est la souris.
const TRACE = /* glsl */ `
  precision highp float;
  uniform sampler2D uAvant;
  uniform vec2 uGrain;     // taille d'un point de la trace
  uniform vec4 uGeste;     // la souris : d'où (xy) à où (zw), de 0 à 1
  uniform float uAspect;
  uniform float uRayon;
  uniform float uForce;
  uniform float uOubli;
  varying vec2 vUv;
  float segment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
  }
  void main() {
    float m = texture2D(uAvant, vUv).r * 0.36
      + (texture2D(uAvant, vUv + vec2(uGrain.x, 0.0)).r + texture2D(uAvant, vUv - vec2(uGrain.x, 0.0)).r
      + texture2D(uAvant, vUv + vec2(0.0, uGrain.y * 1.6)).r + texture2D(uAvant, vUv - vec2(0.0, uGrain.y)).r) * 0.16;
    m = max(0.0, m * uOubli - 0.0022);
    vec2 e = vec2(uAspect, 1.0);
    float d = segment(vUv * e, uGeste.xy * e, uGeste.zw * e);
    m = max(m, smoothstep(uRayon, uRayon * 0.45, d) * uForce);
    gl_FragColor = vec4(m, 0.0, 0.0, 1.0);
  }
`;

const ECRAN = /* glsl */ `
  precision highp float;
  uniform sampler2D uPhoto;
  uniform sampler2D uTrace;
  uniform vec2 uEcran;      // pixels
  uniform float uFormat;    // largeur / hauteur de la photo
  uniform float uOuverture; // arrivée : le disque enfle depuis le point
  uniform vec3 uPoint;      // le point d'où tout part : son centre (pixels, depuis le bas) et son rayon
  uniform float uJour;      // la photo monte dans le disque, d'abord noir comme l'encre
  uniform float uSortie;
  uniform float uTemps;
  varying vec2 vUv;

  float gris(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
  vec2 cadre(vec2 uv) {
    float a = uEcran.x / uEcran.y;
    vec2 e = a > uFormat ? vec2(1.0, uFormat / a) : vec2(a / uFormat, 1.0);
    return (uv - 0.5) * e / mix(1.14, 1.0, uJour) + 0.5;
  }
  // le plan : les arêtes de la photo, en traits clairs sur un bleu de plan, avec sa grille
  vec3 plan(vec2 uv) {
    vec2 p = 1.6 / uEcran;
    float g[9];
    for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++)
      g[j * 3 + i] = gris(texture2D(uPhoto, cadre(uv + vec2(float(i - 1), float(j - 1)) * p)).rgb);
    float gx = g[2] + 2.0 * g[5] + g[8] - g[0] - 2.0 * g[3] - g[6];
    float gy = g[6] + 2.0 * g[7] + g[8] - g[0] - 2.0 * g[1] - g[2];
    float arete = smoothstep(0.1, 0.42, length(vec2(gx, gy)));
    vec2 px = uv * uEcran;
    vec2 fin = abs(fract(px / 36.0) - 0.5);
    vec2 gros = abs(fract(px / 180.0) - 0.5);
    float grille = (1.0 - smoothstep(0.0, 0.03, min(fin.x, fin.y))) * 0.1 + (1.0 - smoothstep(0.0, 0.008, min(gros.x, gros.y))) * 0.16;
    vec3 bleu = mix(vec3(0.02, 0.13, 0.4), vec3(0.04, 0.22, 0.58), g[4]);
    return bleu + grille * vec3(0.6, 0.8, 1.0) + arete * vec3(0.86, 0.95, 1.0);
  }

  void main() {
    // le disque d'arrivée : il part de la taille du point, et finit au coin le plus éloigné de l'écran
    vec2 c = uPoint.xy;
    float loin = max(max(length(c), length(c - uEcran)), max(length(c - vec2(uEcran.x, 0.0)), length(c - vec2(0.0, uEcran.y))));
    float rayon = mix(uPoint.z, loin + 2.0, uOuverture);
    float fenetre = 1.0 - smoothstep(-0.8, 0.8, length(vUv * uEcran - c) - rayon);
    if (fenetre <= 0.0) discard;

    // la goutte : le bord ondule un peu, comme de l'eau
    vec2 onde = 0.004 * vec2(sin(vUv.y * 38.0 + uTemps * 2.3), cos(vUv.x * 31.0 - uTemps * 1.9));
    float m = texture2D(uTrace, vUv + onde).r;
    vec2 e = vec2(2.0) / uEcran * 4.0;
    vec2 pente = vec2(texture2D(uTrace, vUv + onde + vec2(e.x, 0.0)).r - texture2D(uTrace, vUv + onde - vec2(e.x, 0.0)).r,
                      texture2D(uTrace, vUv + onde + vec2(0.0, e.y)).r - texture2D(uTrace, vUv + onde - vec2(0.0, e.y)).r);
    float dedans = smoothstep(0.44, 0.5, m);
    float bord = smoothstep(0.3, 0.5, m) * (1.0 - smoothstep(0.5, 0.78, m));

    vec3 dessus = texture2D(uPhoto, cadre(vUv - pente * 0.05 * (1.0 - dedans))).rgb; // la photo se tord au bord de l'eau
    vec3 dessous = plan(vUv + pente * 0.07);
    vec3 coul = mix(dessus, dessous, dedans);
    // un reflet clair d'un côté de la goutte, une ombre de l'autre
    float lumiere = dot(normalize(pente + 1e-5), normalize(vec2(-0.6, 0.8)));
    coul += bord * max(lumiere, 0.0) * 0.55;
    coul *= 1.0 - bord * max(-lumiere, 0.0) * 0.35;
    coul *= (1.0 - 0.25 * uSortie) * uJour;
    gl_FragColor = vec4(coul * fenetre, fenetre);
    #include <colorspace_fragment>
  }
`;

export function liquide(ctx) {
  const phrase = recit(ctx.el('.liquide__recit'));
  const scene = new Scene();
  const sceneTrace = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const carre = new PlaneGeometry(2, 2);
  let cibles = null;
  const uTrace = { uAvant: { value: null }, uGrain: { value: new Vector2() }, uGeste: { value: new Vector4(0.5, 0.5, 0.5, 0.5) }, uAspect: { value: 1 }, uRayon: { value: 0.19 }, uForce: { value: 0 }, uOubli: { value: 0.985 } };
  const uEcran = { uPhoto: { value: null }, uTrace: { value: null }, uEcran: { value: new Vector2(1, 1) }, uFormat: { value: 1.28 }, uOuverture: { value: 0 }, uPoint: { value: new Vector3(0, 0, 4) }, uJour: { value: 0 }, uSortie: { value: 0 }, uTemps: { value: 0 } };
  sceneTrace.add(new Mesh(carre, new ShaderMaterial({ uniforms: uTrace, vertexShader: SOMMET, fragmentShader: TRACE, depthTest: false })));
  scene.add(new Mesh(carre, new ShaderMaterial({ uniforms: uEcran, vertexShader: SOMMET, fragmentShader: ECRAN, depthTest: false, transparent: true, premultipliedAlpha: true })));
  // la goutte suit la souris avec un peu de retard, comme si elle pesait
  const goutte = { x: 0.5, y: 0.5, ax: 0.5, ay: 0.5, force: 0 };

  async function charger() {
    const t = await texture(ctx.taille.l < 760 ? '/experience/maison-1200.webp' : '/experience/maison.webp');
    t.minFilter = LinearFilter;
    t.generateMipmaps = false;
    uEcran.uPhoto.value = t;
    uEcran.uFormat.value = t.image.width / t.image.height;
  }

  function redim() {
    const { l, h, aspect, dpr } = ctx.taille;
    uEcran.uEcran.value.set(l * dpr, h * dpr);
    uTrace.uAspect.value = aspect;
    const H = 200;
    const L = Math.max(64, Math.round(H * aspect));
    cibles?.forEach((c) => c.dispose());
    cibles = [0, 1].map(() => new WebGLRenderTarget(L, H, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false }));
    uTrace.uGrain.value.set(1 / L, 1 / H);
  }

  let passe = 0;
  function maj(t) {
    const s = ctx.souris;
    uEcran.uTemps.value = ctx.temps;
    // le point : là où le texte précédent l'a laissé (au milieu de l'écran si on arrive sans lui)
    const { l, h, dpr } = ctx.taille;
    const pt = ctx.partage.point ?? { x: l / 2, y: h / 2, rx: 4 };
    uEcran.uPoint.value.set(pt.x * dpr, (h - pt.y) * dpr, pt.rx * dpr);
    const k = plage(t, 0, OUVRE);
    uEcran.uOuverture.value = k * k * k; // il enfle d'abord à peine, puis de plus en plus vite
    uEcran.uJour.value = lisse(k, 0.3, 0.8);
    uEcran.uSortie.value = lisse(t, 0.85, 1);
    ctx.partage.disque = k < 1 && !!uEcran.uPhoto.value;
    phrase.maj(ctx.dt, t > OUVRE + 0.04 && t < 0.8);
    const actif = t > OUVRE && t < 0.92 && (s.la || s.auto);
    goutte.ax = goutte.x;
    goutte.ay = goutte.y;
    goutte.x = suivre(goutte.x, s.x / ctx.taille.l, 9, ctx.dt);
    goutte.y = suivre(goutte.y, 1 - s.y / ctx.taille.h, 9, ctx.dt);
    goutte.force = suivre(goutte.force, actif ? 1 : 0, 5, ctx.dt);
    uTrace.uGeste.value.set(goutte.ax, goutte.ay, goutte.x, goutte.y);
    uTrace.uForce.value = goutte.force;
    uTrace.uRayon.value = ctx.taille.aspect < 0.8 ? 0.15 : 0.25;
  }

  function rendre(renderer) {
    if (!cibles || !uEcran.uPhoto.value) return;
    const [a, b] = passe ? [cibles[1], cibles[0]] : cibles;
    passe = 1 - passe;
    uTrace.uAvant.value = a.texture;
    renderer.setRenderTarget(b);
    renderer.render(sceneTrace, camera);
    renderer.setRenderTarget(null);
    uEcran.uTrace.value = b.texture;
    renderer.render(scene, camera);
  }

  return {
    id: 'liquide',
    nom: 'Curseur liquide',
    duree: 2.6,
    avance: 0.5,
    theme: (t) => (t > OUVRE * 0.8 ? 'sombre' : 'clair'),
    souris: true,
    arrets: [{ t: ARRET, souris: true }],
    // le point enfle sans hâte
    allure: (t) => (t < OUVRE + 0.02 ? { main: 0.3, auto: 0.3 } : null),
    geste: (t) => (Math.abs(t - ARRET) < 0.06 ? { type: 'souris', mot: 'Passez la main sur la maison', motDoigt: 'Touchez la maison' } : null),
    // (sur un écran étroit, la phrase est en haut : la goutte se promène dessous)
    fantome: (t) => (ctx.taille.aspect < 0.9 ? [0.6 * Math.sin(t * 0.9), -0.2 + 0.38 * Math.sin(t * 1.4 + 0.5)] : [0.6 * Math.sin(t * 0.9), 0.45 * Math.sin(t * 1.4 + 0.5)]),
    charger,
    redim,
    maj,
    rendre,
    entrer: () => ctx.racine.classList.add('sans-curseur'),
    sortir: () => {
      ctx.racine.classList.remove('sans-curseur');
      ctx.partage.disque = false;
    },
  };
}
