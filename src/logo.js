// Le logo « echo » en verre liquide : centré et en grand au-dessus des cartes, il ondule comme de l'eau.
//
// Un simple rectangle accroché à la caméra, dessiné par un shader. La forme des lettres vient d'une carte de relief
// (public/textures/logo-verre.png, voir scripts/logo-verre.mjs) : contour arrondi et normale du volume bombé. Le
// shader éclaire ce volume comme du verre (reflets d'un studio imaginaire, liseré clair, teinte d'eau, éclats).
// Ce qui bouge : la matière ondule, les reflets tournent lentement, et la goutte suit la souris.
// Quand un site est ouvert, le logo part en petit dans le coin en haut à gauche (ressorts, comme les cartes).
import { LinearFilter, Mesh, NoColorSpace, PlaneGeometry, ShaderMaterial, TextureLoader, Vector2 } from 'three';
import { Ressort } from './ressort.js';

const DEG = Math.PI / 180;
const borner = (v, a, b) => Math.min(b, Math.max(a, v));

// Carte de relief : ses proportions, et la place qu'y prend le mot (chiffres donnés par scripts/logo-verre.mjs)
const CARTE = { l: 1280, h: 512, motL: 0.74, motH: 0.6027 };

const SOMMET = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uCarte;
  uniform float uTemps;
  uniform float uMouv;     // 0 : immobile (mouvement réduit)
  uniform float uAlpha;
  uniform float uGonfle;   // arrivée : les lettres gonflent à partir de gouttes
  uniform vec2 uPointeur;  // en coordonnées de la carte
  uniform float uPresence; // la souris est sur le logo
  uniform float uLumiere;  // angle des reflets
  varying vec2 vUv;

  const float ASPECT = ${(CARTE.l / CARTE.h).toFixed(4)};

  // La matière ondule : deux trains de vagues lentes, et une loupe sous la souris
  vec2 onde(vec2 uv) {
    float t = uTemps;
    vec2 d = vec2(
      sin(uv.y * 7.0 + t * 0.9) + 0.6 * sin(uv.x * 9.0 - t * 0.7 + 1.3),
      sin(uv.x * 5.0 + t * 0.8) + 0.6 * sin(uv.y * 11.0 + t * 0.6 + 4.0)
    );
    vec2 v = uv - uPointeur;
    v.x *= ASPECT;
    float goutte = exp(-dot(v, v) / 0.09) * uPresence;
    v.x /= ASPECT;
    return uv + d * vec2(0.0042, 0.0075) * uMouv - v * goutte * 0.22;
  }

  // Le studio qui se reflète dans le verre : une grande boîte à lumière en haut, des bandes, un rebond bleu en bas
  vec3 studio(vec3 r) {
    float a = uLumiere;
    vec2 q = vec2(r.x * cos(a) - r.y * sin(a), r.x * sin(a) + r.y * cos(a));
    float haut = smoothstep(0.30, 0.62, q.y) * smoothstep(1.0, 0.82, q.y);
    float bande = smoothstep(0.62, 0.70, sin(q.y * 8.0 + q.x * 2.5)) * smoothstep(-0.15, 0.3, q.y) * 0.55;
    float cote = smoothstep(0.55, 0.72, -q.x) * smoothstep(0.95, 0.8, -q.x) * 0.7;
    float bas = smoothstep(-0.25, -0.8, q.y);
    return vec3(1.0) * (haut + bande + cote) + vec3(0.25, 0.62, 1.0) * bas * 0.55;
  }

  void main() {
    vec2 uv = onde(vUv);
    vec3 c = texture2D(uCarte, uv).rgb;

    // Contour : le flou court coupé à mi-hauteur arrondit les angles ; à l'arrivée le seuil descend, la goutte gonfle
    float g = clamp(uGonfle, 0.0, 1.3);
    float seuil = mix(0.985, 0.5, g);
    float bord = smoothstep(-1.0, 1.0, (c.b - seuil) / max(fwidth(c.b), 1e-4));

    // Normale du volume bombé (calculée d'avance dans la carte)
    vec2 nxy = c.rg * 2.0 - 1.0;
    nxy *= step(0.012, length(nxy));
    vec3 n = vec3(nxy, sqrt(max(1.0 - dot(nxy, nxy), 0.0)));
    float face = n.z;
    float rasant = 1.0 - face;

    // Reflets du studio
    vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
    float fresnel = 0.06 + 0.94 * pow(rasant, 1.6);
    vec3 reflets = studio(r) * fresnel * 1.5;

    // Éclats : deux sources, en haut à gauche et à droite
    vec3 l1 = normalize(vec3(-0.55 + 0.25 * sin(uLumiere * 2.0), 0.75, 0.62));
    vec3 l2 = normalize(vec3(0.7, 0.25, 0.55));
    float e1 = pow(max(dot(n, normalize(l1 + vec3(0.0, 0.0, 1.0))), 0.0), 120.0);
    float e2 = pow(max(dot(n, normalize(l2 + vec3(0.0, 0.0, 1.0))), 0.0), 200.0);
    reflets += vec3(1.0) * e1 * 1.7 + vec3(0.85, 0.95, 1.0) * e2 * 1.0;

    // Liseré clair au bord, là où le verre est vu de côté
    reflets += vec3(0.86, 0.96, 1.0) * pow(rasant, 3.6) * 1.05;

    // La lumière qui traverse ressort en bas des lettres : une lueur d'eau
    float sortie = pow(max(dot(n, normalize(vec3(0.15, -0.82, 0.5))), 0.0), 3.2);
    reflets += vec3(0.50, 0.86, 1.0) * sortie * 0.95;

    // Corps : une eau claire et bleutée, plus dense sur les bords, avec le filet sombre de la réfraction
    // juste à l'intérieur du contour
    float filet = smoothstep(0.90, 0.70, face) * smoothstep(0.34, 0.60, face);
    float bas = clamp(1.25 - 1.5 * vUv.y, 0.0, 1.0); // le bas du mot est plus lumineux
    vec3 eau = mix(vec3(0.10, 0.46, 0.95), vec3(0.66, 0.93, 1.0), clamp(0.28 + 0.6 * bas + 0.4 * sortie, 0.0, 1.0));
    float dense = mix(0.34, 0.72, pow(rasant, 0.7)) * (1.0 - 0.5 * filet);

    vec3 couleur = eau * dense + reflets * (1.0 - 0.3 * filet);
    float alpha = clamp(dense + dot(reflets, vec3(0.3333)), 0.0, 1.0);

    // Halo d'eau autour des lettres, pour les détacher du noir
    float halo = smoothstep(0.0, 0.5, c.b) * (1.0 - bord) * 0.2 * clamp(g, 0.0, 1.0);

    couleur = couleur * bord + vec3(0.16, 0.50, 1.0) * halo;
    alpha = alpha * bord + halo * 0.5;
    gl_FragColor = vec4(couleur, alpha) * uAlpha;
  }
`;

/**
 * @param {object} o
 * @param {import('three').PerspectiveCamera} o.camera le logo lui est accroché : il garde sa place à l'écran
 * @param {HTMLElement | null} o.lien le lien « echo » de la page : il suit le logo (clic, clavier, lecteurs d'écran)
 * @param {boolean} o.reduit mouvement réduit
 */
export function creerLogo({ camera, lien, reduit = false }) {
  const carte = new TextureLoader().load('/textures/logo-verre.png', () => (pret = true));
  carte.colorSpace = NoColorSpace;
  carte.minFilter = LinearFilter;
  carte.generateMipmaps = false;
  let pret = false;

  const uniforms = {
    uCarte: { value: carte },
    uTemps: { value: 0 },
    uMouv: { value: reduit ? 0 : 1 },
    uAlpha: { value: 0 },
    uGonfle: { value: reduit ? 1 : 0 },
    uPointeur: { value: new Vector2(0.5, 0.5) },
    uPresence: { value: 0 },
    uLumiere: { value: 0 },
  };
  const maille = new Mesh(
    new PlaneGeometry(1, 1),
    new ShaderMaterial({
      uniforms,
      vertexShader: SOMMET,
      fragmentShader: FRAGMENT,
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  maille.renderOrder = 10;
  maille.frustumCulled = false;
  camera.add(maille);

  // Place à l'écran, en pixels : centre du mot et largeur du mot
  const cx = new Ressort(0, 55, 10.5);
  const cy = new Ressort(0, 55, 10.5);
  const largeur = new Ressort(100, 60, 11);
  const alpha = new Ressort(0, 45, 13.5);
  const gonfle = new Ressort(reduit ? 1 : 0, 24, 5); // dépasse un peu : la goutte tremble en se posant
  const presence = new Ressort(0, 30, 9);
  const px = new Ressort(0.5, 40, 9);
  const py = new Ressort(0.5, 40, 9);
  const lumiere = new Ressort(0, 18, 8); // les reflets glissent avec la souris
  let W = 1;
  let H = 1;
  let tan = 1;
  let temps = 0;
  let ouvert = false;
  let pose = false;
  const souris = { x: -1e4, y: -1e4, fine: window.matchMedia('(hover: hover)').matches };
  window.addEventListener('pointermove', (e) => {
    souris.x = e.clientX;
    souris.y = e.clientY;
  });
  document.documentElement.addEventListener('pointerleave', () => (souris.x = souris.y = -1e4));

  /** Où va le logo : en grand au-dessus des cartes, ou en petit dans le coin quand un site est ouvert. */
  function cible() {
    const portrait = W / H < 0.85;
    if (ouvert) {
      const mot = portrait ? 78 : 92;
      const marge = borner(0.034 * W, 20, 48);
      const hautEntete = borner(0.026 * W, 18, 32);
      return { x: marge + mot / 2, y: hautEntete + 21, mot };
    }
    return portrait ? { x: W / 2, y: 0.25 * H, mot: Math.min(0.68 * W, 0.6 * H) } : { x: W / 2, y: 0.17 * H, mot: Math.min(0.32 * W, 0.56 * H) };
  }

  function viser() {
    const c = cible();
    cx.cible = c.x;
    cy.cible = c.y;
    largeur.cible = c.mot;
    if (!pose) {
      cx.poser(c.x);
      cy.poser(c.y);
      largeur.poser(c.mot);
      pose = true;
    }
    if (lien) {
      // le lien de la page couvre le mot : même place, même taille
      const h = (c.mot * CARTE.motH * CARTE.h) / (CARTE.motL * CARTE.l);
      lien.style.setProperty('--logo-x', `${(c.x - c.mot / 2).toFixed(1)}px`);
      lien.style.setProperty('--logo-y', `${(c.y - h / 2).toFixed(1)}px`);
      lien.style.setProperty('--logo-l', `${c.mot.toFixed(1)}px`);
      lien.style.setProperty('--logo-h', `${h.toFixed(1)}px`);
    }
  }

  return {
    /** Pour les captures de contrôle. */
    etat: () => ({ pret, alpha: alpha.x, gonfle: gonfle.x, x: cx.x, y: cy.x, mot: largeur.x, visible: maille.visible, u: Object.fromEntries(Object.entries(uniforms).filter(([k]) => k !== 'uCarte').map(([k, v]) => [k, v.value.isVector2 ? v.value.toArray() : v.value])), position: maille.position.toArray(), echelle: maille.scale.toArray() }),
    /** À chaque changement de taille de la fenêtre. */
    cadrer(largeurEcran, hauteurEcran, fov) {
      const change = largeurEcran !== W || hauteurEcran !== H;
      W = largeurEcran;
      H = hauteurEcran;
      tan = Math.tan((fov * DEG) / 2);
      if (change) pose = false; // on se replace sans animation
      viser();
    },
    /** Un site est ouvert ou refermé. */
    ouvrir(etat) {
      if (etat === ouvert) return;
      ouvert = etat;
      viser();
    },
    avancer(dt) {
      temps += dt;
      alpha.cible = pret ? 1 : 0;
      if (pret && temps > 0.35) gonfle.cible = 1;

      // La souris, dans le repère de la carte
      const l = largeur.x / CARTE.motL;
      const h = (l * CARTE.h) / CARTE.l;
      const u = (souris.x - (cx.x - l / 2)) / l;
      const v = 1 - (souris.y - (cy.x - h / 2)) / h;
      const dessus = souris.fine && !reduit && u > 0.06 && u < 0.94 && v > 0.1 && v < 0.9;
      presence.cible = dessus ? 1 : 0;
      lumiere.cible = souris.fine && souris.x > -1e3 ? (souris.x / W - 0.5) * 0.5 : 0;
      if (dessus || presence.x < 0.02) {
        px.cible = borner(u, 0, 1);
        py.cible = borner(v, 0, 1);
      }

      const n = Math.max(1, Math.ceil(dt / (1 / 120)));
      const pas = dt / n;
      for (let k = 0; k < n; k++) {
        cx.pas(pas);
        cy.pas(pas);
        largeur.pas(pas);
        alpha.pas(pas);
        gonfle.pas(pas);
        presence.pas(pas);
        px.pas(pas);
        py.pas(pas);
        lumiere.pas(pas);
      }

      // Pose : à une unité devant la caméra, à la place voulue à l'écran
      const demiH = tan;
      const demiL = tan * (W / H);
      const echelle = (l / W) * 2 * demiL;
      maille.position.set(((cx.x / W) * 2 - 1) * demiL, (1 - (cy.x / H) * 2) * demiH, -1);
      maille.scale.set(echelle, (echelle * CARTE.h) / CARTE.l, 1);
      maille.visible = alpha.x > 0.004;

      uniforms.uTemps.value = temps;
      uniforms.uAlpha.value = borner(alpha.x, 0, 1);
      uniforms.uGonfle.value = gonfle.x;
      uniforms.uPresence.value = borner(presence.x, 0, 1);
      uniforms.uPointeur.value.set(px.x, py.x);
      // les reflets tournent lentement, et suivent un peu la souris
      uniforms.uLumiere.value = reduit ? 0 : 0.22 * Math.sin(temps * 0.35) + lumiere.x;
    },
  };
}
