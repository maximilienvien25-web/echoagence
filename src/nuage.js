// Le nuage de points : un large trait de points blancs sur le noir, seul sur le premier écran.
//
// Le trait traverse l'écran en remontant un peu de gauche à droite, à peine plus épais à gauche. Chaque point
// flotte à son rythme. La souris est une boule transparente : elle écarte les points tout autour d'elle (côtés,
// dessus, dessous). Un clic lance une onde de choc qui les soulève en s'éloignant, suivie d'un léger reflux.
// Quand on fait défiler la page, le nuage part vers le haut (les points proches un peu plus vite que les lointains).
//
// Tout est calculé par la carte graphique, dans le repère de l'écran (pixels, origine en haut à gauche) :
// la place de chaque point est une fonction du temps, de la souris et des ondes en cours.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three';
import { Ressort } from './ressort.js';

const MAX = 22000; // points créés ; on n'en dessine qu'une partie sur un petit écran
const ONDES = 5; // ondes de choc en même temps
const DUREE_ONDE = 3.4; // secondes
const borner = (v, a, b) => Math.min(b, Math.max(a, v));

const SOMMET = /* glsl */ `
  uniform vec2 uEcran;      // largeur, hauteur (pixels CSS)
  uniform float uDpr;
  uniform float uTemps;
  uniform float uMouv;      // 0 : immobile (mouvement réduit)
  uniform float uEtale;     // arrivée : le nuage, épars, se resserre en trait
  uniform float uEchelle;   // les distances suivent la taille de l'écran
  uniform vec4 uTrait;      // centre (part de la hauteur), demi-épaisseur à gauche, à droite, montée de gauche à droite
  uniform float uDefile;    // défilement de la page, en pixels
  uniform float uBoule;     // rayon de la boule autour de la souris, en pixels
  uniform vec3 uSouris;     // x, y, présence
  uniform vec3 uOndes[${ONDES}]; // x, y, âge en secondes (négatif : éteinte)
  uniform float uVitesse;   // vitesse du front d'onde, pixels par seconde
  attribute vec3 aGraine;
  varying float vLum;

  void main() {
    float u = position.x;
    float v = position.y;
    float z = position.z; // profondeur : 1 = tout près (gros, lumineux, plus mobile)
    float W = uEcran.x;
    float H = uEcran.y;
    float t = uTemps * uMouv;

    // Sa place dans le trait, qui dépasse l'écran des deux côtés, remonte vers la droite et serpente à peine
    float demi = H * mix(uTrait.y, uTrait.z, u);
    float centre = H * (uTrait.x - uTrait.w * (u - 0.5) + 0.012 * sin(u * 5.0 + 0.6 + t * 0.12));
    vec2 p = vec2((u * 1.16 - 0.08) * W, centre + v * demi * (1.0 + 1.7 * uEtale));

    // Il flotte : deux lentes oscillations, propres à chaque point
    float a = aGraine.x * 6.2832;
    float b = aGraine.y * 6.2832;
    float ampli = (4.0 + 10.0 * z) * uEchelle * uMouv;
    p += ampli * vec2(
      sin(t * (0.32 + 0.40 * aGraine.y) + a) + 0.5 * sin(t * (0.81 + 0.3 * aGraine.x) + b),
      cos(t * (0.28 + 0.36 * aGraine.x) + b) + 0.5 * sin(t * (0.67 + 0.3 * aGraine.y) + a)
    );

    // La page défile : le nuage part vers le haut, les points proches un peu plus vite
    p.y -= uDefile * (0.84 + 0.3 * z);

    // La souris : une boule transparente. Aucun point ne reste dedans : chacun est repoussé sur son bord, dans
    // sa direction (côtés, dessus, dessous), et ceux d'un peu plus loin se serrent à peine.
    vec2 d = p - uSouris.xy;
    float dist = length(d) + 0.001;
    float R = uBoule * (0.88 + 0.24 * z) * uSouris.z;
    p += (d / dist) * (pow(dist * dist * dist + R * R * R, 1.0 / 3.0) - dist);

    // Les ondes de choc : un front qui pousse vers l'extérieur, suivi d'un reflux
    float eclat = 0.0;
    for (int i = 0; i < ${ONDES}; i++) {
      float age = uOndes[i].z;
      if (age < 0.0) continue;
      vec2 e = p - uOndes[i].xy;
      float de = length(e) + 0.001;
      float x = de - uVitesse * age;
      float w = (40.0 + 22.0 * age) * uEchelle;
      float force = exp(-age * 0.6) * smoothstep(${DUREE_ONDE.toFixed(1)}, ${(DUREE_ONDE - 0.8).toFixed(1)}, age);
      float front = exp(-(x * x) / (w * w));
      float reflux = exp(-pow((x + 1.8 * w) / (1.4 * w), 2.0));
      p += (e / de) * (front - 0.42 * reflux) * (36.0 + 34.0 * z) * uEchelle * force;
      eclat += front * force;
    }

    gl_Position = vec4(p.x / W * 2.0 - 1.0, 1.0 - p.y / H * 2.0, 0.999, 1.0);

    // Taille et lumière : beaucoup de petits points discrets, quelques gros ; l'onde les allume au passage
    float taille = mix(1.1, 3.3, pow(aGraine.z, 3.5)) * (0.65 + 0.6 * z) * (1.0 + 0.9 * eclat);
    float px = taille * uDpr;
    gl_PointSize = max(px, 1.0);
    float scintille = 0.86 + 0.14 * sin(uTemps * uMouv * (0.6 + aGraine.x) + b);
    vLum = (0.22 + 0.78 * z) * scintille * min(px, 1.0) * (1.0 + 1.4 * eclat) * (1.0 - 0.75 * uEtale);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uAlpha;
  varying float vLum;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.22, d);
    gl_FragColor = vec4(0.96, 0.96, 0.97, a * min(vLum, 1.0) * uAlpha);
  }
`;

/** @param {object} o @param {boolean} o.reduit mouvement réduit */
export function creerNuage({ reduit = false }) {
  // Les points, tirés au hasard une fois pour toutes (dans le désordre : on peut n'en dessiner que le début)
  const place = new Float32Array(MAX * 3);
  const graine = new Float32Array(MAX * 3);
  const h = Math.random;
  for (let i = 0; i < MAX; i++) {
    const u = h();
    // travers du trait : un cœur dense aux bords doux, et quelques points égarés autour
    const egare = h() < 0.09;
    let v = egare ? (h() * 2 - 1) * 1.6 : (h() * 2 - 1) * (0.8 + 0.34 * h());
    // bord irrégulier, comme un trait de pinceau
    v *= 1 + 0.11 * Math.sin(u * 11 + 1.3) + 0.07 * Math.sin(u * 23 + 4) + 0.04 * Math.sin(u * 47);
    place[i * 3] = u;
    place[i * 3 + 1] = v;
    place[i * 3 + 2] = egare ? h() * 0.55 : h();
    graine[i * 3] = h();
    graine[i * 3 + 1] = h();
    graine[i * 3 + 2] = h();
  }
  const geometrie = new BufferGeometry();
  geometrie.setAttribute('position', new BufferAttribute(place, 3));
  geometrie.setAttribute('aGraine', new BufferAttribute(graine, 3));

  const uniforms = {
    uEcran: { value: new Vector2(1, 1) },
    uDpr: { value: 1 },
    uTemps: { value: 0 },
    uMouv: { value: reduit ? 0 : 1 },
    uEtale: { value: reduit ? 0 : 1 },
    uEchelle: { value: 1 },
    uTrait: { value: new Vector4(0.5, 0.1, 0.072, 0.15) },
    uDefile: { value: 0 },
    uBoule: { value: 50 },
    uSouris: { value: new Vector3(-1e4, -1e4, 0) },
    uOndes: { value: Array.from({ length: ONDES }, () => new Vector3(0, 0, -1)) },
    uVitesse: { value: 700 },
    uAlpha: { value: 0 },
  };
  const points = new Points(
    geometrie,
    new ShaderMaterial({
      uniforms,
      vertexShader: SOMMET,
      fragmentShader: FRAGMENT,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false, // posé tout au fond : les cartes passent devant
    }),
  );
  points.frustumCulled = false;
  points.renderOrder = -5;

  const alpha = new Ressort(0, 45, 13.5);
  const etale = new Ressort(reduit ? 0 : 1, 9, 5.2); // lent : le nuage se resserre en deux secondes
  const presence = new Ressort(0, 60, 14);
  const sx = new Ressort(0, 320, 36); // la souris, avec un rien de retard, sans dépassement
  const sy = new Ressort(0, 320, 36);
  let defile = 0;
  let temps = 0;
  let prochaine = 0;
  let W = 1;
  let H = 1;

  return {
    points,
    /** À chaque changement de taille de la fenêtre. */
    cadrer(largeur, hauteur, dpr) {
      W = largeur;
      H = hauteur;
      const portrait = W / H < 0.85;
      uniforms.uEcran.value.set(W, H);
      uniforms.uDpr.value = dpr;
      uniforms.uEchelle.value = borner(Math.min(H, W * 1.1) / 810, 0.7, 1.5);
      uniforms.uBoule.value = 50 * uniforms.uEchelle.value;
      if (portrait) uniforms.uTrait.value.set(0.47, 0.072, 0.052, 0.06);
      else uniforms.uTrait.value.set(0.5, 0.1, 0.072, 0.15);
      uniforms.uVitesse.value = Math.max(340, 0.3 * W);
      // autant de points que le trait a de surface
      const surface = W * 1.16 * H * (uniforms.uTrait.value.y + uniforms.uTrait.value.z);
      geometrie.setDrawRange(0, Math.round(borner(surface / 11.5, 2600, MAX)));
    },
    /** Un clic : une onde de choc part de ce point (pixels). */
    onde(x, y) {
      if (reduit) return;
      uniforms.uOndes.value[prochaine].set(x, y, 0);
      prochaine = (prochaine + 1) % ONDES;
    },
    /** @param {number} dt @param {{ x: number, y: number, dedans: boolean, ouvert: boolean, defile: number }} e souris et défilement en pixels */
    avancer(dt, e) {
      temps += dt;
      alpha.cible = e.ouvert ? 0 : 1; // un site ouvert : le nuage s'efface
      if (temps > 0.15) etale.cible = 0;
      presence.cible = e.dedans && !e.ouvert && !reduit ? 1 : 0;
      if (e.dedans) {
        if (presence.x < 0.02) {
          sx.poser(e.x);
          sy.poser(e.y);
        }
        sx.cible = e.x;
        sy.cible = e.y;
      }
      const n = Math.max(1, Math.ceil(dt / (1 / 120)));
      const pas = dt / n;
      for (let k = 0; k < n; k++) {
        alpha.pas(pas);
        etale.pas(pas);
        presence.pas(pas);
        sx.pas(pas);
        sy.pas(pas);
      }
      const glisse = e.defile - defile; // une onde en cours suit la page
      defile = e.defile;
      for (const o of uniforms.uOndes.value) {
        if (o.z < 0) continue;
        o.y -= glisse;
        o.z += dt;
        if (o.z > DUREE_ONDE) o.z = -1;
      }
      uniforms.uTemps.value = temps;
      uniforms.uAlpha.value = borner(alpha.x, 0, 1);
      uniforms.uEtale.value = borner(etale.x, 0, 1);
      uniforms.uSouris.value.set(sx.x, sy.x, borner(presence.x, 0, 1));
      uniforms.uDefile.value = defile;
      points.visible = alpha.x > 0.004 && defile < H * 0.98;
    },
    /** Pour les captures de contrôle. */
    etat: () => ({ points: geometrie.drawRange.count, ondes: uniforms.uOndes.value.filter((o) => o.z >= 0).length, presence: presence.x }),
  };
}
