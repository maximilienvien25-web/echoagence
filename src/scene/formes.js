// La pile de formes (§3 à §5) : une seule passe instanciée, formes dessinées en SDF.
// Toute la physique est faite ici, en JS, puis envoyée au GPU à chaque image.
//
// Chaque forme a son propre état :
//   posée   → elle flotte, le curseur l'attire (de loin : la pile s'étire vers lui) ;
//   tombe   → la zone noire l'a touchée (ou le curseur l'y a tirée) : la gravité la prend, jusqu'au bout ;
//   sortie  → passée sous l'écran, plus dessinée ;
//   revient → la zone noire est redescendue sous sa place : elle retombe du haut et s'y repose ;
//   pluie   → à l'arrivée, une partie de la pile (la couche du dessus) tombe du haut de l'écran, touche la
//             pente de la pile (en bas ou sur les côtés), rebondit selon cette pente, puis se pose à sa place.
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
import { genererPile, profils } from './pile.js';

const vertexShader = /* glsl */ `
  precision highp float;
  in vec3 position;
  in vec4 aEtat;    // x, y (px CSS), rotation (rad), opacité
  in vec2 aVitesse; // px/s : la forme s'étire dans le sens de son mouvement
  in vec4 aForme;   // taille (px), type (0 rond, 1 carré, 2 triangle), contour (0 / 1)
  in vec3 aCouleur;
  uniform vec2 uResolution;
  uniform float uEtirement;
  uniform float uEtirementVitesse;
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
    vec2 r = vec2(c * local.x - s * local.y, s * local.x + c * local.y);
    float v = length(aVitesse);
    if (v > 1.0) {
      vec2 d = aVitesse / v;
      float a = 1.0 + uEtirement * min(v / uEtirementVitesse, 1.0);
      float le = dot(r, d);
      r = d * le * a + (r - d * le) / sqrt(a); // étirée dans le sens du mouvement, surface conservée
    }
    vec2 px = aEtat.xy + r;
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
const POSEE = 0;
const TOMBE = 1;
const SORTIE = 2;
const REVIENT = 3;
const PLUIE = 4;

/**
 * zoneNoire() : position (px, dans la fenêtre) du haut de la section sombre qui monte par le bas.
 */
export function creerFormes({ reglages, etat, bus, zoneNoire }) {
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
      uEtirement: { value: 0 },
      uEtirementVitesse: { value: 900 },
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
  let vitX, vitY; // vitesse affichée (étirement)
  let attX, attY, attVX, attVY; // ressort de l'attraction
  let chX, chY, chVX, chVY, chR, chW, depart, hauteurChute; // chute / retour
  let flotte, tPose, rebondi; // flottement (0 → 1 après un retour)
  let excT0, excDuree, excPart, excCourbe, excTour; // allers-retours vers le curseur
  let enExcursion; // 1 pendant un aller-retour
  let statut; // POSEE | TOMBE | SORTIE | REVIENT | PLUIE
  let plX, plY, plVX, plVY, plR, plW, plDepart, plImpact, plPose, plSX, plSY, plDecal; // pluie d'arrivée
  let profil = null;
  let pluieFaite = false; // une seule pluie, à la première arrivée

  let premiere = true; // première image : ce que la zone noire couvre déjà est simplement absent
  let tPret = -1;
  let temps = 0;
  let actives = 0;

  function allouer() {
    const f32 = () => new Float32Array(n);
    [affX, affY, affR, affA, vitX, vitY, attX, attY, attVX, attVY] = Array.from({ length: 10 }, f32);
    [chX, chY, chVX, chVY, chR, chW, depart, hauteurChute, flotte, tPose, rebondi] = Array.from({ length: 11 }, f32);
    [excT0, excDuree, excPart, excCourbe, excTour] = Array.from({ length: 5 }, f32);
    [plX, plY, plVX, plVY, plR, plW, plDepart, plImpact, plPose, plSX, plSY, plDecal] = Array.from({ length: 12 }, f32);
    enExcursion = new Uint8Array(n);
    statut = new Uint8Array(n);
    flotte.fill(1);
  }

  // --- Allers-retours vers le curseur -----------------------------------------------------
  // La pile reste collée aux bords ; en continu, des formes partent vers le curseur, en arc,
  // puis reviennent à leur place. Surtout les proches, mais aussi quelques-unes de loin.
  const sortieCubique = (u) => 1 - (1 - u) ** 3;
  const douceCubique = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);

  function lancerExcursions(dt) {
    const ex = reglages.excursions;
    const frequence = parPalier(ex.frequence, etat.palier);
    const attendu = frequence * dt;
    let nombre = Math.floor(attendu) + (Math.random() < attendu % 1 ? 1 : 0);
    const portee = ex.portee * Math.max(W, H);
    while (nombre-- > 0) {
      for (let essai = 0; essai < 24; essai++) {
        const i = (Math.random() * n) | 0;
        if (statut[i] !== POSEE || enExcursion[i] || flotte[i] < 1) continue;
        const d = Math.hypot(pointeur.x - formes[i].x, pointeur.y - formes[i].y);
        if (Math.random() > Math.max(Math.exp(-((d / portee) ** 2)), ex.plancher)) continue;
        enExcursion[i] = 1;
        excT0[i] = temps;
        excDuree[i] = ex.dureeMin + (ex.dureeMax - ex.dureeMin) * Math.random();
        excPart[i] = ex.distanceMin + (ex.distanceMax - ex.distanceMin) * Math.random();
        excCourbe[i] = (Math.random() * 2 - 1) * ex.courbe;
        excTour[i] = (Math.random() * 2 - 1) * ex.rotationDeg * DEG;
        break;
      }
    }
  }

  /** Décalage d'une forme en aller-retour : départ rapide, retour plus doux, trajet en arc. */
  function excursion(i, f) {
    const u = (temps - excT0[i]) / excDuree[i];
    if (u >= 1) {
      enExcursion[i] = 0;
      return null;
    }
    const b = u < 0.42 ? sortieCubique(u / 0.42) : 1 - douceCubique((u - 0.42) / 0.58);
    const dx = pointeur.x - f.x;
    const dy = pointeur.y - f.y;
    const d = Math.max(Math.hypot(dx, dy), 1);
    const loin = Math.min(d * excPart[i], reglages.excursions.distanceMaxEcran * Math.max(W, H)) * b;
    const arc = excCourbe[i] * Math.sin(Math.PI * u);
    return [(dx / d) * loin - (dy / d) * arc, (dy / d) * loin + (dx / d) * arc, excTour[i] * b];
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
      affX[i] = f.x;
      affY[i] = f.y;
      affR[i] = f.rotation;
      affA[i] = 1;
    });
    geometrie.setAttribute('aForme', new InstancedBufferAttribute(aForme, 4));
    geometrie.setAttribute('aCouleur', new InstancedBufferAttribute(aCouleur, 3));
    for (const [nom, taille] of [
      ['aEtat', 4],
      ['aVitesse', 2],
    ]) {
      const attr = new InstancedBufferAttribute(new Float32Array(n * taille), taille);
      attr.setUsage(DynamicDrawUsage);
      geometrie.setAttribute(nom, attr);
    }
    geometrie.instanceCount = n;

    if (mesh) {
      mesh.geometry.dispose();
      scene.remove(mesh);
    }
    mesh = new Mesh(geometrie, materiau);
    mesh.frustumCulled = false;
    scene.add(mesh);
    premiere = true; // après un redimensionnement, pas de chute en masse : on repart propre
    profil = profils({ W, H, Hh, pile: reglages.pile });
    if (!pluieFaite && !etat.reduit && !etat.immobile && reglages.pluie.part > 0) preparerPluie();
    pluieFaite = true;
  }

  // --- Pluie d'arrivée -----------------------------------------------------------------------
  // Seules 60 % des formes sont là à l'arrivée ; les autres (la couche du dessus de chaque pile)
  // tombent en pluie. Chacune a sa propre « colline » : la surface de la pile de départ, décalée pour
  // passer par sa place ; elle y tombe, rebondit selon la pente, puis se pose.
  function preparerPluie() {
    const pl = reglages.pluie;
    for (const zone of [0, 1, 2]) {
      const ids = [];
      for (let i = 0; i < n; i++) if (formes[i].zone === zone) ids.push(i);
      ids.sort((a, b) => formes[a].couche - formes[b].couche);
      const seuilIndex = Math.floor(ids.length * (1 - pl.part));
      const seuil = ids.length ? formes[ids[Math.min(seuilIndex, ids.length - 1)]].couche : 1;
      for (let k = seuilIndex; k < ids.length; k++) {
        const i = ids[k];
        const f = formes[i];
        statut[i] = PLUIE;
        affA[i] = 0;
        // Décalage de la colline propre à cette forme (≥ 0) : elle tombe pile sur sa place.
        if (zone === 2) plDecal[i] = H - profil.hmax(f.x) * seuil - f.y;
        else plDecal[i] = (zone === 0 ? f.x : W - f.x) - profil.dmax(f.y) * seuil;
        plDecal[i] = Math.max(0, plDecal[i]);
        plX[i] = zone === 2 ? f.x + (Math.random() * 2 - 1) * 6 : f.x + (zone === 0 ? 1 : -1) * Math.random() * 4;
        plY[i] = -f.taille - Math.random() * H * 0.12;
        plVX[i] = 0;
        plVY[i] = Math.random() * 60;
        plR[i] = f.rotation;
        plW[i] = (Math.random() * 2 - 1) * 2;
        // Départs étalés : une petite pluie, plus dense au début.
        plDepart[i] = pl.delai + pl.duree * Math.random() ** 1.35;
        plImpact[i] = -1;
        plPose[i] = -1;
      }
      formes.seuils ??= [];
      formes.seuils[zone] = seuil;
    }
  }

  /** Distance signée à la colline de la forme i (> 0 : en l'air) et normale sortante. */
  function colline(i, x, y) {
    const f = formes[i];
    const seuil = formes.seuils[f.zone];
    const h = 2;
    if (f.zone === 2) {
      const s = (xx) => H - profil.hmax(xx) * seuil - plDecal[i];
      const pente = (s(x + h) - s(x - h)) / (2 * h);
      const g = Math.hypot(pente, 1);
      return [(s(x) - y) / g, pente / g, -1 / g];
    }
    const sens = f.zone === 0 ? 1 : -1;
    const s = (yy) => profil.dmax(yy) * seuil + plDecal[i];
    const pente = (s(y + h) - s(y - h)) / (2 * h);
    const g = Math.hypot(1, pente);
    const dx = f.zone === 0 ? x - s(y) : W - s(y) - x;
    return [dx / g, sens / g, -pente / g];
  }

  function pleuvoir(i, dt) {
    const pl = reglages.pluie;
    const f = formes[i];
    const t = temps - (tPret < 0 ? temps : tPret);
    if (t < plDepart[i]) {
      affA[i] = 0;
      return;
    }
    // Posée : elle glisse en douceur à sa place exacte, puis reprend la vie de la pile.
    if (plPose[i] >= 0) {
      const u = Math.min(1, (temps - plPose[i]) / pl.stabilisation);
      const e = u * u * (3 - 2 * u);
      affX[i] = plSX[i] + (f.x - plSX[i]) * e;
      affY[i] = plSY[i] + (f.y - plSY[i]) * e;
      affR[i] = plR[i] + (f.rotation - plR[i]) * e;
      affA[i] = 1;
      if (u >= 1) {
        statut[i] = POSEE;
        flotte[i] = 0;
        tPose[i] = temps;
      }
      return;
    }
    const g = pl.gravite * H;
    const vMax = pl.vitesseMax * (H / 900);
    const pas = Math.max(1, Math.ceil(dt / (1 / 120)));
    const hdt = dt / pas;
    for (let s = 0; s < pas; s++) {
      plVY[i] = Math.min(plVY[i] + g * hdt, vMax);
      plX[i] += plVX[i] * hdt;
      plY[i] += plVY[i] * hdt;
      plR[i] += plW[i] * hdt;
      const [d, nx, ny] = colline(i, plX[i], plY[i]);
      if (d < 0) {
        // Contact : on la ressort de la colline, rebond selon la pente, frottement le long de la pente.
        plX[i] -= nx * d;
        plY[i] -= ny * d;
        const vn = plVX[i] * nx + plVY[i] * ny;
        if (vn < 0) {
          const tx = plVX[i] - vn * nx;
          const ty = plVY[i] - vn * ny;
          plVX[i] = tx * pl.frottement - vn * pl.restitution * nx;
          plVY[i] = ty * pl.frottement - vn * pl.restitution * ny;
          plW[i] = plW[i] * 0.5 + ((tx * -ny + ty * nx) / Math.max(f.taille, 1)) * 0.6;
          if (plImpact[i] < 0) plImpact[i] = temps;
        }
      }
    }
    affX[i] = plX[i];
    affY[i] = plY[i];
    affR[i] = plR[i];
    affA[i] = 1;
    // Elle ne rebondit presque plus (ou c'est assez long) : elle se pose.
    if (plImpact[i] >= 0) {
      const lent = Math.hypot(plVX[i], plVY[i]) < pl.vitesseRepos * (H / 900);
      if ((lent && temps - plImpact[i] > 0.15) || temps - plImpact[i] > pl.dureeMaxSol) {
        plPose[i] = temps;
        plSX[i] = plX[i];
        plSY[i] = plY[i];
      }
    }
  }

  // --- Posée : flottement + attraction + tirage par la zone noire --------------------------
  function poser(i, dt, haut, attire, cible) {
    const { flottement: fl, attraction: at, chute: c } = reglages;
    const f = formes[i];
    const immobile = etat.reduit || etat.immobile;
    let fx = 0;
    let fy = 0;
    let fr = 0;
    if (!immobile) {
      const amp = (fl.amplitudeMin + (fl.amplitudeMax - fl.amplitudeMin) * f.flottement.amplitude) * flotte[i];
      const periode = fl.periodeMin + (fl.periodeMax - fl.periodeMin) * f.flottement.periode;
      const t = temps / periode;
      fx = amp * bruit2(t + f.flottement.px, f.flottement.py);
      fy = amp * bruit2(t + f.flottement.py, f.flottement.px);
      fr = fl.rotationDeg * DEG * flotte[i] * bruit2(t + f.flottement.pr, 7.3);
    }

    // Attraction de loin : déplacement en cloche autour du curseur (les plus proches bougent le plus,
    // la pile s'étire vers lui), sans jamais l'atteindre.
    let cx = 0;
    let cy = 0;
    if (attire) {
      const dx = pointeur.x - f.x;
      const dy = pointeur.y - f.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.5 && d < cible.limite) {
        const m = Math.min(at.deplacementMax * Math.exp(-((d / cible.portee) ** 2)), d * at.plafond);
        cx = (dx / d) * m;
        cy = (dy / d) * m;
      }
    }
    if (cx !== 0 || cy !== 0 || attX[i] !== 0 || attY[i] !== 0 || attVX[i] !== 0 || attVY[i] !== 0) {
      const k = at.raideur;
      const amort = 2 * Math.sqrt(k); // amortissement critique, sans rebond
      const pas = Math.max(1, Math.ceil(dt / (1 / 120)));
      const h = dt / pas;
      for (let s = 0; s < pas; s++) {
        attVX[i] += (k * (cx - attX[i]) - amort * attVX[i]) * h;
        attVY[i] += (k * (cy - attY[i]) - amort * attVY[i]) * h;
        attX[i] += attVX[i] * h;
        attY[i] += attVY[i] * h;
      }
      if (cx === 0 && cy === 0 && Math.abs(attX[i]) + Math.abs(attY[i]) + Math.abs(attVX[i]) + Math.abs(attVY[i]) < 1e-3) {
        attX[i] = attY[i] = attVX[i] = attVY[i] = 0;
      }
    }

    let x = f.x + fx + attX[i];
    let y = f.y + fy + attY[i];
    let r = f.rotation + fr;
    if (enExcursion[i]) {
      const e = excursion(i, f);
      if (e) {
        x += e[0];
        y += e[1];
        r += e[2];
      }
    }
    // La zone noire qui approche (seulement si elle est déjà dans l'écran) tire la forme vers elle.
    const ecart = haut - (y + f.taille / 2);
    if (!immobile && haut < H && ecart > 0 && ecart < c.tirageZone) y += c.tirageMax * (1 - ecart / c.tirageZone) ** 2;

    affX[i] = x;
    affY[i] = y;
    affR[i] = r;
    affA[i] = 1;
  }

  // --- Tombe : la gravité la prend et la mène jusqu'au bout ---------------------------------
  function lancerChute(i, delai = 0, depuisRetour = false, sursaut = false) {
    const c = reglages.chute;
    statut[i] = TOMBE;
    chX[i] = affX[i];
    chY[i] = affY[i];
    chR[i] = affR[i];
    if (!depuisRetour) {
      chVX[i] = (Math.random() * 2 - 1) * c.vitesseXMax;
      chVY[i] = sursaut
        ? c.vitesseYMin + (c.vitesseYMax - c.vitesseYMin) * Math.random()
        : c.vitesseZoneMin + (c.vitesseZoneMax - c.vitesseZoneMin) * Math.random();
    }
    chW[i] = (Math.random() < 0.5 ? -1 : 1) * (c.rotationMin + (c.rotationMax - c.rotationMin) * Math.random());
    depart[i] = temps + delai;
    enExcursion[i] = 0;
    attX[i] = attY[i] = attVX[i] = attVY[i] = 0;
  }

  function tomber(i, dt) {
    const c = reglages.chute;
    if (temps >= depart[i]) {
      const air = (1 - c.frottement) ** (dt * 60);
      chVY[i] += c.gravite * H * dt;
      chVX[i] *= air;
      chVY[i] *= air;
      chX[i] += chVX[i] * dt;
      chY[i] += chVY[i] * dt;
      chR[i] += chW[i] * dt;
    }
    affX[i] = chX[i];
    affY[i] = chY[i];
    affR[i] = chR[i];
    affA[i] = 1;
    if (chY[i] > H + c.margeSortie + formes[i].taille) {
      statut[i] = SORTIE;
      affA[i] = 0;
    }
  }

  // --- Revient : elle retombe du haut de l'écran et se repose dans sa pile ---------------------
  function lancerRetour(i) {
    const c = reglages.chute;
    const f = formes[i];
    statut[i] = REVIENT;
    chX[i] = f.x;
    chY[i] = -f.taille - 10 - Math.random() * H * 0.35;
    chVX[i] = 0;
    chVY[i] = 0;
    chW[i] = (Math.random() * 2 - 1) * Math.PI; // écart de rotation, résorbé à l'atterrissage
    hauteurChute[i] = f.y - chY[i];
    depart[i] = temps + (c.retourDelaiMaxMs / 1000) * Math.random();
    rebondi[i] = 0;
    flotte[i] = 0;
  }

  function revenir(i, dt) {
    const c = reglages.chute;
    const f = formes[i];
    const g = c.gravite * H;
    if (temps >= depart[i]) {
      chVY[i] += g * dt;
      chY[i] += chVY[i] * dt;
      if (chY[i] >= f.y && chVY[i] > 0) {
        chY[i] = f.y;
        // Petit rebond amorti, plafonné à quelques pixels.
        const vRebond = Math.min(chVY[i] * c.retourRebond, Math.sqrt(2 * g * (rebondi[i] ? 2 : 10)));
        rebondi[i] += 1;
        if (vRebond < Math.sqrt(2 * g * 0.6)) {
          statut[i] = POSEE;
          tPose[i] = temps;
          chVY[i] = 0;
        } else {
          chVY[i] = -vRebond;
        }
      }
    }
    const reste = Math.min(1, Math.max(0, (f.y - chY[i]) / Math.max(1, hauteurChute[i])));
    affX[i] = f.x;
    affY[i] = chY[i];
    affR[i] = f.rotation + chW[i] * reste;
    affA[i] = temps >= depart[i] ? 1 : 0;
  }

  // --- Boucle -------------------------------------------------------------------------------
  function mettreAJour(dt, t) {
    temps = t;
    if (!mesh || n === 0) return;
    if (tPret < 0) tPret = temps;
    const c = reglages.chute;
    const at = reglages.attraction;
    const haut = zoneNoire();
    const attire = pointeur.actif && !etat.reduit && !etat.immobile;
    const portee = at.portee * Math.max(W, H);
    const cible = { portee, limite: portee * 2.6 };
    const fige = etat.reduit || etat.immobile;
    // La zone noire n'agit que si elle est réellement dans l'écran (au repos, son haut est pile au bas
    // de l'écran : elle ne doit pas manger les formes du bas). Sortie par le bas : tout revient.
    const zoneVisible = haut < H - 0.5;
    if (attire) lancerExcursions(dt);
    actives = 0;

    for (let i = 0; i < n; i++) {
      const f = formes[i];
      const ancienX = affX[i];
      const ancienY = affY[i];
      const st = statut[i];

      if (st === POSEE) {
        poser(i, dt, haut, attire, cible);
        // Flottement qui revient en douceur après un retour (1 s)
        if (flotte[i] < 1) {
          const u = Math.min(1, (temps - tPose[i]) / 1);
          flotte[i] = u * u * (3 - 2 * u);
        }
        // Touchée par la zone noire (ou tirée dedans par le curseur) : elle tombe.
        if (zoneVisible && affY[i] + f.taille / 2 >= haut && (c.zone || haut < 0)) {
          if (premiere) {
            statut[i] = SORTIE;
            affA[i] = 0;
          } else if (!fige) lancerChute(i);
        }
      } else if (st === TOMBE) {
        tomber(i, dt);
      } else if (st === SORTIE) {
        affA[i] = 0;
        // La zone noire est redescendue sous sa place : elle revient.
        const zoneRedescendue = !zoneVisible || haut > f.y + f.taille / 2 + c.margeRetour;
        if (zoneRedescendue && (c.zone || haut >= H * c.seuilRetour)) {
          if (premiere || fige) {
            statut[i] = POSEE;
            flotte[i] = 1;
            affA[i] = 1;
          } else lancerRetour(i);
        }
      } else if (st === PLUIE) {
        pleuvoir(i, dt);
        // La zone noire arrive pendant la pluie : la forme tombe avec les autres (ou ne tombe jamais).
        if (zoneVisible && haut < H * 0.9 && affA[i] === 0) statut[i] = SORTIE;
        else if (zoneVisible && affA[i] > 0 && affY[i] + f.taille / 2 >= haut) {
          chVX[i] = plVX[i];
          chVY[i] = plVY[i];
          lancerChute(i, 0, true);
        }
      } else if (st === REVIENT) {
        revenir(i, dt);
        // La zone noire remonte et la rattrape en plein vol : elle continue sa chute dedans.
        if (zoneVisible && affY[i] + f.taille / 2 >= haut && temps >= depart[i]) lancerChute(i, 0, true);
      }

      if (statut[i] !== SORTIE) actives++;
      // Vitesse affichée (lissée) : sert à l'étirement dans le sens du mouvement
      if (dt > 0 && affA[i] > 0 && st !== SORTIE) {
        vitX[i] += ((affX[i] - ancienX) / dt - vitX[i]) * 0.5;
        vitY[i] += ((affY[i] - ancienY) / dt - vitY[i]) * 0.5;
      } else {
        vitX[i] = 0;
        vitY[i] = 0;
      }
    }
    premiere = false;

    const etatGPU = mesh.geometry.getAttribute('aEtat');
    const vitGPU = mesh.geometry.getAttribute('aVitesse');
    const e = etatGPU.array;
    const v = vitGPU.array;
    for (let i = 0; i < n; i++) {
      e[i * 4] = affX[i];
      e[i * 4 + 1] = affY[i];
      e[i * 4 + 2] = affR[i];
      e[i * 4 + 3] = affA[i];
      v[i * 2] = vitX[i];
      v[i * 2 + 1] = vitY[i];
    }
    etatGPU.needsUpdate = true;
    vitGPU.needsUpdate = true;

    const u = materiau.uniforms;
    u.uOpacite.value = Math.min(1, (temps - tPret) / (reglages.formes.apparitionMs / 1000));
    u.uEpaisseur.value = reglages.formes.epaisseurContour;
    u.uCoin.value = reglages.formes.coinCarre;
    u.uEtirement.value = fige ? 0 : at.etirement;
    u.uEtirementVitesse.value = at.etirementVitesse;
  }

  // Option du brief d'origine (§5) : au seuil, tout ce qui reste tombe d'un coup (éboulement).
  bus.on('chute', ({ immediat }) => {
    if (immediat || !reglages.chute.toutAuSeuil || etat.reduit || etat.immobile) return;
    const c = reglages.chute;
    const r = hasard(reglages.formes.graine + 101);
    for (let i = 0; i < n; i++) {
      if (statut[i] !== POSEE && statut[i] !== REVIENT) continue;
      lancerChute(i, (c.delaiMaxMs / 1000) * (0.75 * (1 - formes[i].hauteur) + 0.25 * r()), statut[i] === REVIENT, true);
    }
  });

  return {
    scene,
    get mode() {
      return actives === 0 ? 'vide' : 'pile';
    },
    actif: () => actives > 0 || premiere,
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
