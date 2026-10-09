// Shaders de la galerie. L'écran et ses carrés de désagrégation partagent exactement le même calcul
// d'apparence (ECRAN_GLSL) : au moment du remplacement, rien ne change à l'image (§7.6).

export const ECRAN_GLSL = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uLumiere;   // apparition (sortie de l'ombre), 0 → 1
  uniform float uAmbiance;
  uniform float uGain;
  uniform float uReflet;    // position du reflet qui glisse
  uniform float uCoins;     // × largeur
  uniform float uCadre;     // × largeur
  uniform vec3 uSpotPos[4];
  uniform vec3 uSpotDir[4];
  uniform float uSpotI[4];
  uniform vec2 uSpotCone;   // cosinus extérieur, intérieur
  uniform vec3 uSpotCouleur;
  uniform vec3 uSpotTeinte;

  float boite(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  // Ambiance + 4 projecteurs (atténuation de cône), avec une saturation douce :
  // la lumière sculpte l'écran sans jamais le brûler, même quand les 4 visent le même.
  vec3 eclairage(vec3 pos, vec3 n) {
    float somme = 0.0;
    for (int i = 0; i < 4; i++) {
      vec3 v = pos - uSpotPos[i];
      float dist = length(v);
      vec3 dir = v / dist;
      float cone = smoothstep(uSpotCone.x, uSpotCone.y, dot(dir, uSpotDir[i]));
      float lambert = max(dot(n, -dir), 0.0);
      float att = 1.0 / (1.0 + 0.08 * dist * dist);
      somme += uSpotI[i] * cone * lambert * att;
    }
    float recu = 1.0 - exp(-1.4 * somme * uGain);
    return vec3(uAmbiance) + (1.08 - uAmbiance) * recu * uSpotCouleur;
  }

  // Couleur prémultipliée de l'écran au point uv (0 → 1 sur la face), position et normale dans le monde.
  vec4 ecran(vec2 uv, vec3 pos, vec3 n, out float eclat, out vec3 base) {
    vec2 p = (uv - 0.5) * vec2(1.6, 1.0);
    vec2 demi = vec2(0.8, 0.5);
    float coin = uCoins * 1.6;
    float cadre = uCadre * 1.6;
    float dExt = boite(p, demi, coin);
    float dInt = boite(p, demi - cadre, max(coin - cadre * 0.5, 0.002));
    float alpha = clamp(0.5 - dExt / max(fwidth(dExt), 1e-5), 0.0, 1.0);
    float dedans = clamp(0.5 - dInt / max(fwidth(dInt), 1e-5), 0.0, 1.0);
    vec2 uvc = (p + demi - cadre) / (2.0 * (demi - cadre));
    vec3 contenu = texture(uTexture, uvc).rgb;
    base = mix(vec3(0.043, 0.043, 0.071), contenu, dedans); // cadre #0B0B12

    vec3 l = eclairage(pos, n);
    eclat = max(max(l.r, l.g), l.b) - uAmbiance;
    vec3 c = base * l;

    // Reflet discret qui glisse sur la surface pendant le déplacement
    float bande = exp(-pow((uv.x * 0.8 + (1.0 - uv.y) * 0.45 - uReflet) / 0.07, 2.0));
    c += vec3(0.95, 0.93, 1.0) * bande * 0.06 * dedans * (0.35 + eclat);

    // Liseré de lumière très fin sur le bord du cadre
    float lisere = 1.0 - smoothstep(0.0, 0.0055, -dExt);
    c += uSpotTeinte * lisere * (0.12 + 0.7 * eclat);

    c *= uLumiere;
    base *= alpha;
    return vec4(c * alpha, alpha);
  }
`;

export const ecranVertex = /* glsl */ `
  precision highp float;
  in vec3 position;
  in vec2 uv;
  uniform mat4 modelMatrix;
  uniform mat4 viewMatrix;
  uniform mat4 projectionMatrix;
  out vec2 vUv;
  out vec3 vMonde;
  out vec3 vNormale;
  void main() {
    vec4 m = modelMatrix * vec4(position, 1.0);
    vMonde = m.xyz;
    vNormale = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0));
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * m;
  }
`;

export const ecranFragment = /* glsl */ `
  precision highp float;
  ${ECRAN_GLSL}
  in vec2 vUv;
  in vec3 vMonde;
  in vec3 vNormale;
  out vec4 fragColor;
  void main() {
    float eclat;
    vec3 base;
    vec4 c = ecran(vUv, vMonde, normalize(vNormale), eclat, base);
    if (c.a < 0.002) discard;
    fragColor = c;
  }
`;

// Carrés de désagrégation : une grille instanciée posée exactement sur l'écran.
export const carresVertex = /* glsl */ `
  precision highp float;
  in vec3 position;   // quad 0 → 1
  in vec2 aCase;      // colonne, ligne
  in vec4 aHasard;    // x : décalage du front, y : rotation, z : sortie, w : scintillement
  in vec4 aHasard2;   // xyz : axe de rotation, w : vertical / caméra
  uniform mat4 modelMatrix;
  uniform mat4 viewMatrix;
  uniform mat4 projectionMatrix;
  uniform vec2 uGrille;
  uniform float uK;       // avancement de la désagrégation, 0 → 1
  uniform float uCote;    // −1 mur gauche, +1 mur droit
  uniform float uPx;      // unités du monde par « px équivalent »
  uniform vec4 uDepl;     // sortie min, sortie max, vertical, vers la caméra (px)
  uniform vec3 uForme;    // rotation max (rad), échelle finale, part qui scintille
  out vec2 vUv;
  out vec3 vMonde;
  out vec3 vNormale;
  out vec2 vLocal;
  out float vT;
  out float vScint;
  out float vGraine;

  mat3 rotation(vec3 a, float t) {
    float c = cos(t), s = sin(t), k = 1.0 - c;
    return mat3(
      c + a.x * a.x * k, a.y * a.x * k + a.z * s, a.z * a.x * k - a.y * s,
      a.x * a.y * k - a.z * s, c + a.y * a.y * k, a.z * a.y * k + a.x * s,
      a.x * a.z * k + a.y * s, a.y * a.z * k - a.x * s, c + a.z * a.z * k
    );
  }

  void main() {
    vec2 uvCase = (aCase + position.xy) / uGrille;
    vec2 uvCentre = (aCase + 0.5) / uGrille;
    vec3 local = vec3((uvCase - 0.5) * vec2(1.6, 1.0), 0.0);
    vec3 centre = vec3((uvCentre - 0.5) * vec2(1.6, 1.0), 0.0);

    // Le front part du côté proche de nous et traverse l'écran vers le fond.
    float uProche = uCote < 0.0 ? uvCentre.x : 1.0 - uvCentre.x;
    float scint = step(aHasard.w, uForme.z);
    float duree = scint > 0.5 ? 0.18 : 0.35;
    float kd = uProche * 0.6 + aHasard.x * 0.05;
    float t = clamp((uK - kd) / duree, 0.0, 1.0);
    float e = t * t;

    vec3 axe = normalize(aHasard2.xyz * 2.0 - 1.0 + vec3(1e-3));
    mat3 r = rotation(axe, (aHasard.y * 2.0 - 1.0) * uForme.x * t);
    float ech = mix(1.0, uForme.y, t);
    vec4 monde = modelMatrix * vec4(centre + r * ((local - centre) * ech), 1.0);

    float sortie = mix(uDepl.x, uDepl.y, aHasard.z) * e;
    float vertical = (aHasard2.w * 2.0 - 1.0) * uDepl.z * e;
    float camera = fract(aHasard2.w * 7.31 + aHasard.z * 3.7) * uDepl.w * e;
    monde.xyz += vec3(uCote * sortie, vertical, camera) * uPx;

    vMonde = monde.xyz;
    vNormale = normalize(mat3(modelMatrix) * (r * vec3(0.0, 0.0, 1.0)));
    vUv = uvCase;
    vLocal = position.xy;
    vT = t;
    vScint = scint;
    vGraine = aHasard.y;
    gl_Position = projectionMatrix * viewMatrix * monde;
  }
`;

export const carresFragment = /* glsl */ `
  precision highp float;
  ${ECRAN_GLSL}
  in vec2 vUv;
  in vec3 vMonde;
  in vec3 vNormale;
  in vec2 vLocal;
  in float vT;
  in float vScint;
  in float vGraine;
  out vec4 fragColor;
  void main() {
    float eclat;
    vec3 base;
    vec3 n = normalize(vNormale);
    if (!gl_FrontFacing) n = -n;
    vec4 c = ecran(vUv, vMonde, n, eclat, base);
    if (vT > 0.0) {
      // En se détachant, le carré s'allume de sa propre couleur (il ne dépend plus des projecteurs).
      vec3 propre = (base * 1.1 + uSpotTeinte * 0.12 * c.a) * uLumiere;
      c.rgb = mix(c.rgb, propre, smoothstep(0.0, 0.3, vT));
      // Liseré de lumière sur les carrés qui se détachent
      vec2 b = min(vLocal, 1.0 - vLocal);
      float bord = 1.0 - smoothstep(0.0, 0.14, min(b.x, b.y));
      c.rgb += uSpotTeinte * bord * 0.6 * smoothstep(0.0, 0.12, vT) * c.a * uLumiere * (0.4 + eclat);
    }
    float opacite = 1.0 - vT;
    // ~25 % s'éteignent plus vite, en scintillant (seulement une fois détachés)
    if (vScint > 0.5 && vT > 0.0) opacite *= mix(1.0, step(0.35, fract(vT * 9.0 + vGraine * 5.0)), smoothstep(0.0, 0.08, vT)) * (1.0 - vT);
    c *= opacite;
    if (c.a < 0.002) discard;
    fragColor = c;
  }
`;

// Halo autour de l'écran le plus éclairé (faux halo ; le vrai bloom s'ajoute sur desktop).
export const haloFragment = /* glsl */ `
  precision highp float;
  in vec2 vUv;
  in vec3 vMonde;
  in vec3 vNormale;
  uniform float uForce;
  uniform vec3 uCouleur;
  uniform float uEchelle;
  out vec4 fragColor;
  float boite(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
  void main() {
    vec2 p = (vUv - 0.5) * vec2(1.6, 1.0) * uEchelle;
    float d = max(boite(p, vec2(0.8, 0.5), 0.02), 0.0);
    vec2 bord = min(vUv, 1.0 - vUv);
    float a = exp(-d * 12.0) * smoothstep(0.0, 0.18, min(bord.x, bord.y)) * uForce;
    fragColor = vec4(uCouleur * a, a * 0.6);
  }
`;

// Plein écran : un triangle qui couvre la vue.
export const pleinEcranVertex = /* glsl */ `
  precision highp float;
  in vec3 position;
  out vec2 vUv;
  void main() {
    vUv = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Les 4 faisceaux (cônes doux, additifs) + un halo violet dans chaque coin (§7.5).
export const faisceauxFragment = /* glsl */ `
  precision highp float;
  in vec2 vUv;
  uniform vec2 uResolution;   // px
  uniform vec2 uCoin[4];      // source (px, y vers le bas)
  uniform vec2 uCible[4];     // cible projetée (px)
  uniform float uOpacite[4];
  uniform float uDemiAngle;   // tangente
  uniform vec3 uCouleur;
  uniform vec3 uTeinte;
  uniform float uHalo;
  out vec4 fragColor;
  void main() {
    vec2 P = vec2(vUv.x, 1.0 - vUv.y) * uResolution;
    float m = min(uResolution.x, uResolution.y);
    vec3 c = vec3(0.0);
    float a = 0.0;
    for (int i = 0; i < 4; i++) {
      vec2 axe = uCible[i] - uCoin[i];
      float L = length(axe);
      vec2 dir = axe / L;
      vec2 v = P - uCoin[i];
      float le = dot(v, dir);
      float tr = abs(v.x * dir.y - v.y * dir.x);
      float largeur = max(le, 0.0) * uDemiAngle + 0.03 * m;
      float bord = 1.0 - smoothstep(0.25, 1.0, tr / largeur);
      float lg = smoothstep(0.0, 0.18 * L, le) * (1.0 - smoothstep(0.75 * L, 1.45 * L, le));
      float degrade = mix(1.0, 0.45, clamp(le / (1.45 * L), 0.0, 1.0));
      float f = uOpacite[i] * bord * lg * degrade;
      c += mix(uCouleur, uTeinte, 0.45) * f;
      a += f;
      // halo violet dans le coin
      float h = exp(-pow(length(v) / (0.42 * m), 2.0)) * uHalo;
      c += uTeinte * h;
      a += h;
    }
    // Tramage léger : pas de bandes dans les dégradés sombres
    float bruit = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    c += bruit / 255.0;
    fragColor = vec4(max(c, 0.0), min(a, 1.0));
  }
`;

// Bloom à mi-résolution : seuil, flou séparable, composition additive.
export const seuilFragment = /* glsl */ `
  precision highp float;
  in vec2 vUv;
  uniform sampler2D uSource;
  uniform float uSeuil;
  out vec4 fragColor;
  void main() {
    vec4 s = texture(uSource, vUv);
    vec3 c = max(s.rgb - uSeuil, 0.0);
    fragColor = vec4(c, 1.0);
  }
`;

export const flouFragment = /* glsl */ `
  precision highp float;
  in vec2 vUv;
  uniform sampler2D uSource;
  uniform vec2 uPas;
  out vec4 fragColor;
  void main() {
    vec3 c = texture(uSource, vUv).rgb * 0.227027;
    c += texture(uSource, vUv + uPas * 1.3846153).rgb * 0.3162162;
    c += texture(uSource, vUv - uPas * 1.3846153).rgb * 0.3162162;
    c += texture(uSource, vUv + uPas * 3.2307692).rgb * 0.0702703;
    c += texture(uSource, vUv - uPas * 3.2307692).rgb * 0.0702703;
    fragColor = vec4(c, 1.0);
  }
`;

export const compositionFragment = /* glsl */ `
  precision highp float;
  in vec2 vUv;
  uniform sampler2D uSource;
  uniform float uForce;
  out vec4 fragColor;
  void main() {
    vec3 c = texture(uSource, vUv).rgb * uForce;
    fragColor = vec4(c, max(max(c.r, c.g), c.b));
  }
`;
