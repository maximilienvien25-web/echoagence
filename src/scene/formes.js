// La pile de formes (§3 à §5) : une seule passe instanciée, formes dessinées en SDF.
// Toute la physique est faite ici, en JS, puis envoyée au GPU (x, y, rotation, opacité) à chaque image.
import {
  BufferAttribute,
  DoubleSide,
  DynamicDrawUsage,
  GLSL3,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  RawShaderMaterial,
  Scene,
} from 'three';
import { parPalier } from '../config/reglages.js';
import { bruit2 } from '../lib/bruit.js';
import { hasard } from '../lib/hasard.js';
import { pointeur } from '../lib/pointeur.js';
import { genererPile } from './pile.js';

const vertexShader = /* glsl */ `
  precision highp float;
  in vec3 position;
  in vec4 aEtat;    // x, y (px CSS), rotation (rad), opacité
  in vec4 aForme;   // taille (px), type (0 rond, 1 carré, 2 triangle), contour (0 / 1)
  in vec3 aCouleur;
  uniform vec2 uResolution;
  out vec2 vLocal;
  out float vTaille;
  out float vType;
  out float vContour;
  out vec3 vCouleur;
  out float vAlpha;

  void main() {
    float cote = aForme.x + 4.0; // marge pour l'anticrénelage
    vec2 local = position.xy * cote;
    float c = cos(aEtat.z), s = sin(aEtat.z);
    vec2 px = aEtat.xy + vec2(c * local.x - s * local.y, s * local.x + c * local.y);
    gl_Position = vec4(px.x / uResolution.x * 2.0 - 1.0, 1.0 - px.y / uResolution.y * 2.0, 0.0, 1.0);
    vLocal = local;
    vTaille = aForme.x;
    vType = aForme.y;
    vContour = aForme.z;
    vCouleur = aCouleur;
    vAlpha = aEtat.w;
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;
  in vec2 vLocal;
  in float vTaille;
  in float vType;
  in float vContour;
  in vec3 vCouleur;
  in float vAlpha;
  uniform float uOpacite;
  uniform float uEpaisseur;
  uniform float uCoin;
  out vec4 fragColor;

  // Triangle équilatéral de côté 2r, centré sur son centre de gravité (I. Quilez).
  float triangle(vec2 p, float r) {
    const float k = 1.7320508;
    p.x = abs(p.x) - r;
    p.y = p.y + r / k;
    if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
    p.x -= clamp(p.x, -2.0 * r, 0.0);
    return -length(p) * sign(p.y);
  }

  void main() {
    vec2 p = vLocal;
    float r = vTaille * 0.5;
    float d;
    if (vType < 0.5) {
      d = length(p) - r;
    } else if (vType < 1.5) {
      float c = min(uCoin, r);
      vec2 q = abs(p) - vec2(r - c);
      d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - c;
    } else {
      d = triangle(vec2(p.x, -p.y), r);
    }
    if (vContour > 0.5) d = abs(d + uEpaisseur * 0.5) - uEpaisseur * 0.5;
    float aa = max(fwidth(d), 1e-4);
    float a = clamp(0.5 - d / aa, 0.0, 1.0) * vAlpha * uOpacite;
    if (a <= 0.002) discard;
    fragColor = vec4(vCouleur * a, a); // alpha prémultiplié
  }
`;

const DEG = Math.PI / 180;

export function creerFormes({ reglages, etat, bus }) {
  const scene = new Scene();
  const materiau = new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader,
    fragmentShader,
    uniforms: {
      uResolution: { value: [1, 1] },
      uOpacite: { value: 0 },
      uEpaisseur: { value: reglages.formes.epaisseurContour },
      uCoin: { value: reglages.formes.coinCarre },
    },
    transparent: true,
    premultipliedAlpha: true,
    side: DoubleSide, // l'axe y est inversé (px CSS vers le bas) : le quad est vu de dos
    depthTest: false,
    depthWrite: false,
  });

  let mesh = null;
  let formes = [];
  let n = 0;
  let W = 1;
  let H = 1;

  // Tableaux de travail (une case par forme)
  let affX, affY, affR, affA; // ce qui est affiché
  let attX, attY, attVX, attVY; // ressort de l'attraction
  let chX, chY, chVX, chVY, chR, chW, chDelai; // chute / retour
  let flotte; // facteur d'amplitude du flottement (0 → 1 après un retour)
  let pose; // retour : la forme s'est posée (1) ou pas (0)
  let tPose;
  let rebondi;

  let mode = 'pile'; // pile | chute | vide | retour
  let debutMode = 0;
  let retourEnAttente = false;
  let tPret = -1;
  let temps = 0;

  function allouer() {
    const f32 = () => new Float32Array(n);
    [affX, affY, affR, affA, attX, attY, attVX, attVY] = Array.from({ length: 8 }, f32);
    [chX, chY, chVX, chVY, chR, chW, chDelai, flotte, tPose, rebondi] = Array.from({ length: 10 }, f32);
    pose = new Uint8Array(n);
    flotte.fill(1);
  }

  function construire() {
    const { formes: rf } = reglages;
    const Hh = parPalier(rf.bandeEntete, etat.palier);
    const nombre = parPalier(rf.nombre, etat.palier);
    formes = genererPile({ W, H, Hh, nombre, ...reglages });
    n = formes.length;
    allouer();

    const geometrie = new InstancedBufferGeometry();
    geometrie.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3),
    );
    geometrie.setIndex([0, 1, 2, 0, 2, 3]);
    const aForme = new Float32Array(n * 4);
    const aCouleur = new Float32Array(n * 3);
    formes.forEach((f, i) => {
      aForme.set([f.taille, f.type, f.contour ? 1 : 0, 0], i * 4);
      aCouleur.set(f.couleur, i * 3);
    });
    geometrie.setAttribute('aForme', new InstancedBufferAttribute(aForme, 4));
    geometrie.setAttribute('aCouleur', new InstancedBufferAttribute(aCouleur, 3));
    const aEtat = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
    aEtat.setUsage(DynamicDrawUsage);
    geometrie.setAttribute('aEtat', aEtat);
    geometrie.instanceCount = n;

    if (mesh) {
      mesh.geometry.dispose();
      scene.remove(mesh);
    }
    mesh = new Mesh(geometrie, materiau);
    mesh.frustumCulled = false;
    scene.add(mesh);

    // Une chute ou un retour en cours se termine net.
    if (mode === 'chute') mode = 'vide';
    if (mode === 'retour') mode = 'pile';
    poserTout();
  }

  function poserTout() {
    for (let i = 0; i < n; i++) {
      affX[i] = formes[i].x;
      affY[i] = formes[i].y;
      affR[i] = formes[i].rotation;
      affA[i] = mode === 'vide' ? 0 : 1;
    }
  }

  // --- Temps 1 : flottement + attraction ------------------------------------
  function flotter(dt) {
    const { flottement: fl, attraction: at } = reglages;
    const reduit = etat.reduit || etat.immobile;
    const k = at.raideur;
    const amort = 2 * Math.sqrt(k); // amortissement critique, sans rebond
    const R = at.rayon;
    const attire = pointeur.actif && !reduit && mode === 'pile';
    const pas = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / pas;

    for (let i = 0; i < n; i++) {
      const f = formes[i];
      let fx = 0;
      let fy = 0;
      let fr = 0;
      if (!reduit) {
        const amp = (fl.amplitudeMin + (fl.amplitudeMax - fl.amplitudeMin) * f.flottement.amplitude) * flotte[i];
        const periode = fl.periodeMin + (fl.periodeMax - fl.periodeMin) * f.flottement.periode;
        const t = temps / periode;
        fx = amp * bruit2(t + f.flottement.px, f.flottement.py);
        fy = amp * bruit2(t + f.flottement.py, f.flottement.px);
        fr = fl.rotationDeg * DEG * flotte[i] * bruit2(t + f.flottement.pr, 7.3);
      }

      // Cible de l'attraction : vers le curseur, au plus 28 px, nulle au bord du rayon.
      let cx = 0;
      let cy = 0;
      if (attire) {
        const dx = pointeur.x - f.x;
        const dy = pointeur.y - f.y;
        const d = Math.hypot(dx, dy);
        if (d < R && d > 0.001) {
          const m = Math.min(d, at.deplacementMax) * (1 - d / R) ** 2;
          cx = (dx / d) * m;
          cy = (dy / d) * m;
        }
      }
      if (cx !== 0 || cy !== 0 || attX[i] !== 0 || attY[i] !== 0 || attVX[i] !== 0 || attVY[i] !== 0) {
        for (let s = 0; s < pas; s++) {
          attVX[i] += (k * (cx - attX[i]) - amort * attVX[i]) * h;
          attVY[i] += (k * (cy - attY[i]) - amort * attVY[i]) * h;
          attX[i] += attVX[i] * h;
          attY[i] += attVY[i] * h;
        }
        if (Math.abs(attX[i]) + Math.abs(attY[i]) + Math.abs(attVX[i]) + Math.abs(attVY[i]) < 1e-3 && cx === 0 && cy === 0) {
          attX[i] = attY[i] = attVX[i] = attVY[i] = 0;
        }
      }

      affX[i] = f.x + fx + attX[i];
      affY[i] = f.y + fy + attY[i];
      affR[i] = f.rotation + fr;
      affA[i] = 1;
    }
  }

  // --- Temps 3 : la chute ------------------------------------------------------
  function lancerChute() {
    const c = reglages.chute;
    const r = hasard(reglages.formes.graine + 101);
    for (let i = 0; i < n; i++) {
      chX[i] = affX[i];
      chY[i] = affY[i];
      chR[i] = affR[i];
      chVX[i] = (r() * 2 - 1) * c.vitesseXMax;
      chVY[i] = c.vitesseYMin + (c.vitesseYMax - c.vitesseYMin) * r();
      const sens = r() < 0.5 ? -1 : 1;
      chW[i] = sens * (c.rotationMin + (c.rotationMax - c.rotationMin) * r());
      // Éboulement : le haut des piles part après le bas.
      chDelai[i] = (c.delaiMaxMs / 1000) * (0.75 * (1 - formes[i].hauteur) + 0.25 * r());
      attX[i] = attY[i] = attVX[i] = attVY[i] = 0;
    }
    mode = 'chute';
    debutMode = temps;
  }

  function tomber(dt) {
    const c = reglages.chute;
    const g = c.gravite * H;
    const air = (1 - c.frottement) ** (dt * 60);
    const ecoule = temps - debutMode;
    let restantes = 0;
    for (let i = 0; i < n; i++) {
      if (affA[i] === 0) continue;
      if (ecoule >= chDelai[i]) {
        chVY[i] += g * dt;
        chVX[i] *= air;
        chVY[i] *= air;
        chX[i] += chVX[i] * dt;
        chY[i] += chVY[i] * dt;
        chR[i] += chW[i] * dt;
      }
      affX[i] = chX[i];
      affY[i] = chY[i];
      affR[i] = chR[i];
      if (chY[i] > H + c.margeSortie + formes[i].taille) affA[i] = 0;
      else restantes++;
    }
    if (restantes === 0) {
      mode = 'vide';
      bus.emit('formes:vides');
      if (retourEnAttente && !etat.chute.tombe) lancerRetour();
      retourEnAttente = false;
    }
  }

  // --- Retour en haut : les formes retombent du haut et se reposent -------------
  function lancerRetour() {
    const c = reglages.chute;
    const r = hasard(reglages.formes.graine + 202);
    for (let i = 0; i < n; i++) {
      const f = formes[i];
      chX[i] = f.x;
      chY[i] = -f.taille - 10 - r() * H * 0.35;
      chVX[i] = 0;
      chVY[i] = 0;
      chW[i] = (r() * 2 - 1) * Math.PI; // écart de rotation, résorbé à l'atterrissage
      chR[i] = f.y - chY[i]; // hauteur de chute initiale
      chDelai[i] = (c.retourDelaiMaxMs / 1000) * r();
      pose[i] = 0;
      rebondi[i] = 0;
      flotte[i] = 0;
      affA[i] = 1;
    }
    mode = 'retour';
    debutMode = temps;
  }

  function revenir(dt) {
    const c = reglages.chute;
    const g = c.gravite * H;
    const ecoule = temps - debutMode;
    let enVol = 0;
    for (let i = 0; i < n; i++) {
      const f = formes[i];
      if (!pose[i]) {
        enVol++;
        if (ecoule >= chDelai[i]) {
          chVY[i] += g * dt;
          chY[i] += chVY[i] * dt;
          if (chY[i] >= f.y && chVY[i] > 0) {
            chY[i] = f.y;
            // Petit rebond amorti, plafonné à quelques pixels.
            const vRebond = Math.min(chVY[i] * c.retourRebond, Math.sqrt(2 * g * (rebondi[i] ? 2 : 10)));
            rebondi[i] += 1;
            if (vRebond < Math.sqrt(2 * g * 0.6)) {
              pose[i] = 1;
              tPose[i] = temps;
              chVY[i] = 0;
            } else {
              chVY[i] = -vRebond;
            }
          }
        }
        const reste = Math.min(1, Math.max(0, (f.y - chY[i]) / Math.max(1, chR[i])));
        affX[i] = f.x;
        affY[i] = chY[i];
        affR[i] = f.rotation + chW[i] * reste;
      } else {
        // Posée : le flottement revient en douceur (1 s).
        const u = Math.min(1, (temps - tPose[i]) / 1);
        flotte[i] = u * u * (3 - 2 * u);
      }
    }
    if (enVol > 0) return false;
    return true;
  }

  // --- Boucle -------------------------------------------------------------------
  function mettreAJour(dt, t) {
    temps = t;
    if (!mesh || n === 0) return;
    if (tPret < 0) tPret = temps;

    if (mode === 'pile') flotter(dt);
    else if (mode === 'chute') tomber(dt);
    else if (mode === 'retour') {
      // Les formes posées flottent ; revenir() écrase la position de celles encore en vol.
      flotter(dt);
      const fini = revenir(dt);
      if (fini && flotte.every((v) => v >= 1)) mode = 'pile';
    }

    const attr = mesh.geometry.getAttribute('aEtat');
    const tab = attr.array;
    for (let i = 0; i < n; i++) {
      tab[i * 4] = affX[i];
      tab[i * 4 + 1] = affY[i];
      tab[i * 4 + 2] = affR[i];
      tab[i * 4 + 3] = affA[i];
    }
    attr.needsUpdate = true;

    const u = materiau.uniforms;
    u.uOpacite.value = Math.min(1, (temps - tPret) / (reglages.formes.apparitionMs / 1000));
    u.uEpaisseur.value = reglages.formes.epaisseurContour;
    u.uCoin.value = reglages.formes.coinCarre;
  }

  bus.on('chute', ({ immediat }) => {
    retourEnAttente = false;
    if (immediat) {
      mode = 'vide';
      poserTout();
      return;
    }
    if (mode === 'pile' || mode === 'retour') lancerChute();
  });

  bus.on('retour', () => {
    if (mode === 'vide') lancerRetour();
    else if (mode === 'chute') retourEnAttente = true; // la chute va d'abord jusqu'au bout
  });

  return {
    scene,
    get mode() {
      return mode;
    },
    actif: () => mode !== 'vide',
    /** largeur × hauteur : zone de la pile (fenêtre visible) ; hauteurToile : hauteur CSS de la toile. */
    redimensionner(largeur, hauteur, hauteurToile = hauteur) {
      W = largeur;
      H = hauteur;
      materiau.uniforms.uResolution.value = [W, hauteurToile];
      construire();
    },
    reconstruire: construire,
    mettreAJour,
  };
}
