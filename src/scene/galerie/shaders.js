// Shaders de la galerie. L'écran et ses carrés de désagrégation partagent exactement le même calcul
// d'apparence (ECRAN_GLSL) : au moment du remplacement, rien ne change à l'image (§7.6).

export const ECRAN_GLSL = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uLumiere;   // apparition (sortie de l'ombre), 0 → 1
  uniform float uOpacite;   // effacement (tableaux du mur à la fin de la galerie)
  uniform float uAmbiance;
  uniform float uGain;
  uniform float uReflet;    // position du reflet qui glisse
  uniform float uCoins;     // × largeur
  uniform float uCadre;     // × largeur
  uniform float uDefil;     // page pleine : position dans la page (0 = en haut)
  uniform float uFenetre;   // page pleine : part de la hauteur visible dans l'écran (1 = pas de défilement)
  uniform float uAttenuation;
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
      float att = 1.0 / (1.0 + uAttenuation * dist * dist);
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
    // Page pleine : on ne voit qu'une fenêtre de la page, qui défile (la texture a le haut en v = 1).
    vec2 uvt = vec2(uvc.x, 1.0 - uDefil - uFenetre + clamp(uvc.y, 0.0, 1.0) * uFenetre);
    vec3 contenu = texture(uTexture, uvt).rgb;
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
    alpha *= uOpacite;
    base *= alpha;
    return vec4(c * alpha, alpha);
  }
`;

// Reflet sur le sol : la même géométrie, retournée sous le sol. L'éclairage est calculé
// à la position d'origine, puis le reflet s'éteint en s'éloignant du sol.
const MIROIR_GLSL = /* glsl */ `
  uniform float uMiroir;
  uniform float uSol;
  uniform float uForceReflet;
  uniform float uFonduReflet; // propre à chaque reflet : s'estompe quand l'écran se désagrège
  float miroir(inout vec3 pos, inout vec3 n) {
    if (uMiroir < 0.5) return 1.0;
    float f = uForceReflet * uFonduReflet * exp(-(uSol - pos.y) * 2.6);
    pos.y = 2.0 * uSol - pos.y;
    n.y = -n.y;
    return f;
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
  ${MIROIR_GLSL}
  in vec2 vUv;
  in vec3 vMonde;
  in vec3 vNormale;
  out vec4 fragColor;
  void main() {
    float eclat;
    vec3 base;
    vec3 pos = vMonde;
    vec3 n = normalize(vNormale);
    float f = miroir(pos, n);
    vec4 c = ecran(vUv, pos, n, eclat, base) * f;
    if (c.a < 0.002) discard;
    fragColor = c;
  }
`;

// Numéro gravé sous l'écran, éclairé par les mêmes projecteurs.
export const plaqueFragment = /* glsl */ `
  precision highp float;
  ${ECRAN_GLSL}
  in vec2 vUv;
  in vec3 vMonde;
  in vec3 vNormale;
  out vec4 fragColor;
  void main() {
    vec4 t = texture(uTexture, vUv);
    vec3 l = eclairage(vMonde, normalize(vNormale));
    vec3 c = t.rgb * (0.35 + 1.1 * (l - uAmbiance) + uAmbiance);
    float a = t.a * uLumiere;
    if (a < 0.003) discard;
    fragColor = vec4(c * a, a);
  }
`;

// Logo « echo » au fond du couloir : invisible dans le noir, révélé par les projecteurs.
export const logoFragment = /* glsl */ `
  precision highp float;
  ${ECRAN_GLSL}
  ${MIROIR_GLSL}
  uniform vec4 uLettres;     // début des lettres 1 à 4 (0 → 1)
  uniform float uLettreFin;  // fin de la dernière lettre
  uniform float uTemps;
  uniform float uVitesseLettres;
  uniform float uBalayage;   // fin : le logo se défait de gauche à droite (0 → 1), ses morceaux deviennent des particules
  in vec2 vUv;
  in vec3 vMonde;
  in vec3 vNormale;
  out vec4 fragColor;
  void main() {
    float a = texture(uTexture, vUv).a * uLumiere;
    a *= smoothstep(uBalayage * 1.04 - 0.02, uBalayage * 1.04, vUv.x);
    vec3 pos = vMonde;
    vec3 n = normalize(vNormale);
    a *= miroir(pos, n);
    vec3 l = eclairage(pos, n);
    // Violet comme au début : le logo est lavande, éclairé par les projecteurs.
    vec3 c = vec3(0.5, 0.4, 0.95) * min(l - uAmbiance * 0.6, vec3(0.9)) + vec3(0.12, 0.08, 0.3) * uLumiere;
    // Une couleur (le dégradé du « vu » de l'accueil) traverse le mot lettre par lettre, puis une pause.
    float u = vUv.x;
    float lettre = u < uLettres.y ? 0.0 : u < uLettres.z ? 1.0 : u < uLettres.w ? 2.0 : 3.0;
    float phase = mod(uTemps * uVitesseLettres, 6.0);
    float passe = exp(-pow((phase - lettre - 0.5) * 1.5, 2.0));
    float g = clamp((u - uLettres.x) / max(uLettreFin - uLettres.x, 1e-3), 0.0, 1.0);
    vec3 vu = mix(vec3(0.231, 0.357, 1.0), vec3(0.545, 0.361, 0.965), g);
    c = mix(c, vu * (0.75 + 0.5 * uLumiere), passe * 0.92);
    if (a < 0.003) discard;
    fragColor = vec4(c * a, a);
  }
`;

// Carrés de désagrégation : une grille instanciée posée exactement sur l'écran (pose figée à p = 0,8).
// Mode 0 : le front part du côté proche ; chaque carré se détache et s'envole vers l'extérieur et vers nous,
//          en montant doucement comme une braise, en tournant, puis s'éteint dans la lumière.
// Mode 1 (écran final) : les carrés quittent l'écran en nuage, qui va se poser sur la place du bouton « Réserver »
// avant de se serrer en bouton.
export const carresVertex = /* glsl */ `
  precision highp float;
  in vec3 position;   // quad 0 → 1
  in vec2 aCase;      // colonne, ligne
  in vec4 aHasard;
  in vec4 aHasard2;
  uniform mat4 modelMatrix;
  uniform mat4 viewMatrix;
  uniform mat4 projectionMatrix;
  uniform vec2 uGrille;
  uniform float uK;       // avancement de la désagrégation, 0 → 1
  uniform float uCote;    // −1 mur gauche, +1 mur droit
  uniform float uGraine;  // propre à chaque site
  uniform vec4 uEnvol;    // vers l'extérieur min, max, vers la caméra, montée (unités du monde)
  uniform vec3 uForme;    // rotation max (rad), échelle finale
  uniform float uP;       // progression actuelle de l'écran
  uniform float uDMilieu; // distance à p = 0,5, puis l'écran avance de uVitesse par unité de p
  uniform float uVitesse;
  uniform float uZone;    // distance de la zone de désagrégation (plan z = −uZone)
  uniform float uPente;   // inclinaison de la zone (le haut de l'écran la traverse plus tôt)
  uniform float uPoseX;   // pose de l'écran après le virage (à p = 0,5) : x du centre et rotation autour de y
  uniform float uLateral; // après le milieu, l'écran part aussi sur le côté : + uLateral·(p − 0,5)²
  uniform float uRotY;
  uniform float uReste;   // part des carrés qui restent à flotter
  uniform float uDureeReste; // leur durée de vie, en unités de p
  uniform float uTemps;
  uniform float uMode;
  uniform float uF;       // mode 1 : avancement de la formation du bouton
  uniform vec4 uBouton;   // mode 1 : centre (x, y) et taille (l, h) du bouton, dans le plan z = uBoutonZ
  uniform float uBoutonZ;
  uniform float uDemiLargeur; // mode 1 : demi-largeur de la vue dans ce plan (la traînée reste dans l'écran)
  uniform vec3 uCreux;    // mode 1 : creux de la vague sous le bouton (< 0 : arche au-dessus), hauteur des boucles, largeur de la vague
  uniform float uMasqueArrives; // 1 sur téléphone (voir le fragment)
  out vec2 vUv;
  out vec2 vNdc;
  out vec3 vMonde;
  out vec3 vNormale;
  out vec2 vLocal;
  out float vT;
  out float vScint;
  out float vGraine;
  out vec2 vBouton;

  mat3 rotation(vec3 a, float t) {
    float c = cos(t), s = sin(t), k = 1.0 - c;
    return mat3(
      c + a.x * a.x * k, a.y * a.x * k + a.z * s, a.z * a.x * k - a.y * s,
      a.x * a.y * k - a.z * s, c + a.y * a.y * k, a.z * a.y * k + a.x * s,
      a.x * a.z * k + a.y * s, a.y * a.z * k - a.x * s, c + a.z * a.z * k
    );
  }

  void main() {
    vec4 r = fract(aHasard + uGraine * vec4(0.137, 0.719, 0.379, 0.523));
    vec4 r2 = fract(aHasard2 + uGraine * vec4(0.291, 0.613, 0.457, 0.883));
    vec2 uvCase = (aCase + position.xy) / uGrille;
    vec2 uvCentre = (aCase + 0.5) / uGrille;
    vec3 local = vec3((uvCase - 0.5) * vec2(1.6, 1.0), 0.0);
    vec3 centre = vec3((uvCentre - 0.5) * vec2(1.6, 1.0), 0.0);
    float uProche = uCote < 0.0 ? uvCentre.x : 1.0 - uvCentre.x;
    vUv = uvCase;
    vLocal = position.xy;
    vGraine = r.y;
    vBouton = vec2(0.0);
    vec3 monde;

    if (uMode < 0.5) {
      // Désagrégation au passage d'une zone : chaque carré se détache quand il traverse le plan
      // z = −uZone (l'écran, lui, continue d'avancer à vitesse constante après le milieu).
      float cR = cos(uRotY), sR = sin(uRotY);
      float zOff = -centre.x * sR;               // décalage en z du carré par rapport au centre de l'écran
      float D = uZone + zOff + uPente * centre.y; // distance du centre de l'écran quand le carré est sur la zone (zone inclinée : le haut d'abord)
      float pd = D > 0.12 ? 0.5 + (uDMilieu - D) / uVitesse : 99.0;
      float reste = step(r2.z, uReste);         // quelques-uns restent à flotter dans l'air
      float duree = reste > 0.5 ? uDureeReste : 0.15;
      float t = clamp((uP - pd - r.x * 0.012) / duree, 0.0, 1.0);
      vT = t;
      vScint = reste;
      if (t <= 0.0) {
        // encore accroché à l'écran, qui avance
        monde = (modelMatrix * vec4(local, 1.0)).xyz;
        vNormale = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0));
      } else {
        mat3 Ry = mat3(cR, 0.0, -sR, 0.0, 1.0, 0.0, sR, 0.0, cR);
        float ecartEnPlus = uLateral * pow(max(pd - 0.5, 0.0), 2.0); // il glissait aussi vers son mur
        vec3 depart = vec3(uPoseX + uCote * ecartEnPlus, 0.0, -D) + Ry * centre;
        vec3 axe = normalize(r2.xyz * 2.0 - 1.0 + vec3(1e-3));
        float e = t * t;
        float monte = 1.0 - (1.0 - t) * (1.0 - t);
        vec3 vol;
        float angle;
        float ech;
        if (reste > 0.5) {
          // Confetti qui reste : il s'éloigne à peine, monte lentement et se balance (temps réel).
          float ph = r.y * 6.2832;
          vol = vec3(
            uCote * (0.04 + 0.16 * r.z) * monte + sin(uTemps * (0.35 + 0.3 * r.x) + ph) * 0.03,
            (0.06 + 0.2 * r2.w) * monte + sin(uTemps * (0.5 + 0.3 * r2.w) + ph * 1.7) * 0.02,
            (0.05 + 0.12 * r2.y) * monte
          );
          angle = (r.y * 2.0 - 1.0) * uForme.x * monte + uTemps * (r.w - 0.5) * 0.9;
          ech = mix(1.0, 0.6, monte);
        } else {
          float boucle = sin(t * 3.1416 * (1.0 + r2.w)) * 0.06 * r.z;
          vol = vec3(
            uCote * mix(uEnvol.x, uEnvol.y, r.z) * e + boucle,
            uEnvol.w * (0.3 + 0.7 * r2.w) * monte,
            uEnvol.z * (0.2 + 0.8 * fract(r2.w * 7.31 + r.z * 3.7)) * e
          );
          angle = (r.y * 2.0 - 1.0) * uForme.x * t;
          ech = mix(1.0, uForme.y, t);
        }
        mat3 R = rotation(axe, angle);
        monde = depart + Ry * (R * ((local - centre) * ech)) + vol;
        vNormale = normalize(Ry * (R * vec3(0.0, 0.0, 1.0)));
      }
    } else {
      // Formation du bouton : une longue traînée qui descend en faisant des boucles. Les carrés quittent l'écran un à un
      // (le centre d'abord) et suivent tous une même spirale jusqu'à la place définitive du bouton. La traînée garde sa
      // longueur pendant la descente ; à la fin, la tête arrive sur le bouton et la traînée s'y déverse : chaque carré
      // prend sa case en arrivant, et le bouton se remplit.
      float bord = 1.0 - abs(uvCentre.x - 0.5) * 2.0;
      float rang = (1.0 - bord) * 0.55 + r.x * 0.45;              // 0 : tête de la traînée, 1 : queue
      float longueur = mix(0.55, 0.18, smoothstep(mix(0.6, 0.8, uMasqueArrives), 0.92, uF)); // la queue rattrape la tête à la fin (téléphone : plus tard)
      float eb = uF * 1.45 - rang * longueur;                      // avancée le long de la spirale (> 1 : au bouton)
      float e = clamp(eb, 0.0, 1.0);
      float f1 = smoothstep(0.0, 0.06, eb);                        // détaché de l'écran
      float f3 = smoothstep(1.0, 1.14, eb);                        // arrivé : il prend sa case dans le bouton
      f3 = max(f3, smoothstep(0.9, 0.95, uF));
      vec3 depart = (modelMatrix * vec4(centre, 1.0)).xyz;
      vec3 Bc = vec3(uBouton.x + (uvCentre.x - 0.5) * uBouton.z, uBouton.y + (uvCentre.y - 0.5) * uBouton.w, uBoutonZ);
      // le chemin, commun à tous (un ruban de faible largeur) : une grande vague en S qui descend jusqu'au bouton,
      // avec des boucles tout du long
      vec3 ecart = vec3((r2.x - 0.5) * 0.05, (r.w - 0.5) * 0.04, (r2.y - 0.5) * 0.05);
      vec3 milieu = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      float kL = clamp(uDemiLargeur / 1.76, 0.3, 1.0);           // écran étroit : vague et boucles moins larges
      vec3 ligne = vec3(
        uBouton.x - 0.55 * kL * uCreux.z * sin(6.2832 * e) * (1.0 - 0.3 * e),
        mix(milieu.y, uBouton.y, e) - uCreux.x * sin(3.1416 * e),
        mix(milieu.z, uBoutonZ, e)
      );
      float ang = 6.2832 * 3.5 * e;
      float ampleur = 0.16 * smoothstep(0.0, 0.1, e) * (1.0 - smoothstep(0.85, 1.0, e));
      vec3 ruban = ligne + vec3(-sin(ang) * kL, (cos(ang) - 1.0) * uCreux.y, cos(ang) * 0.6) * ampleur + ecart * vec3(kL, 1.0, 1.0) * (0.6 + 4.0 * ampleur);
      vec3 vol = mix(depart, ruban, smoothstep(0.0, 0.12, e));     // il quitte sa place sur l'écran et rejoint le ruban
      // chaque carré tournoie un peu (en temps réel) jusqu'à l'assemblage
      float ph = r.w * 6.2832;
      float amp = (0.008 + 0.018 * r2.w) * f1 * (1.0 - f3);
      vol += vec3(sin(uTemps * (0.9 + 0.8 * r.x) + ph), cos(uTemps * (0.7 + 0.9 * r2.x) + ph * 1.3), 0.0) * amp;
      vec3 centreMonde = mix(vol, Bc, f3);
      vec3 coin = mat3(modelMatrix) * (local - centre) * (1.0 - 0.25 * f1);
      vec3 coinBouton = vec3((position.xy - 0.5) * uBouton.zw / uGrille, 0.0);
      monde = centreMonde + mix(coin, coinBouton, f3);
      vNormale = normalize(mix(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0), vec3(0.0, 0.0, 1.0), f1));
      vT = f3;
      vScint = f1;
      vBouton = (uvCentre - 0.5) * uBouton.zw;
    }
    vMonde = monde;
    gl_Position = projectionMatrix * viewMatrix * vec4(monde, 1.0);
    // carré éteint : hors du champ, rien à dessiner
    vNdc = gl_Position.xy / gl_Position.w;
    if (uMode < 0.5 && vT >= 1.0 && vScint < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

export const carresFragment = /* glsl */ `
  precision highp float;
  ${ECRAN_GLSL}
  uniform float uMode;
  uniform float uF;
  uniform vec4 uBouton;
  uniform vec3 uCouleurBouton;
  uniform vec4 uMasque;   // mode 1 : rectangle du titre de la fin (NDC) : les carrés y passent en retrait
  uniform float uMasqueArrives; // téléphone (toile devant le texte) : seuls les carrés arrivés au bouton passent derrière le titre
  in vec2 vUv;
  in vec2 vNdc;
  in vec3 vMonde;
  in vec3 vNormale;
  in vec2 vLocal;
  in float vT;
  in float vScint;
  in float vGraine;
  in vec2 vBouton;
  out vec4 fragColor;
  void main() {
    float eclat;
    vec3 base;
    vec3 n = normalize(vNormale);
    if (!gl_FrontFacing) n = -n;
    vec4 c = ecran(vUv, vMonde, n, eclat, base);
    float detache = smoothstep(0.0, 0.25, vT);
    float opacite = 1.0;
    if (uMode < 0.5) {
      // En s'envolant, le carré garde sa couleur (mate, sans lueur) et s'efface.
      c.rgb = mix(c.rgb, base * c.a * uLumiere, detache) * (1.0 - 0.5 * smoothstep(0.0, 0.6, vT) * (1.0 - vScint));
      opacite = vScint > 0.5 ? 0.9 * (1.0 - smoothstep(0.75, 1.0, vT)) : 1.0 - smoothstep(0.4, 1.0, vT);
    } else {
      // Formation : couleur du bouton, forme de pilule, puis le vrai bouton HTML prend le relais.
      vec3 propre = (base * 1.1 + uSpotTeinte * 0.12 * c.a) * uLumiere;
      c.rgb = mix(c.rgb, propre, smoothstep(0.0, 1.0, vScint));
      c.rgb = mix(c.rgb, uCouleurBouton * c.a, vT);
      float d = boite(vBouton, uBouton.zw * 0.5, uBouton.w * 0.5);
      opacite *= mix(1.0, 1.0 - smoothstep(-0.002, 0.004, d), vT);
      vec2 m = smoothstep(uMasque.xy - 0.02, uMasque.xy, vNdc) * (1.0 - smoothstep(uMasque.zw, uMasque.zw + 0.02, vNdc));
      opacite *= 1.0 - mix(0.85, vT, uMasqueArrives) * m.x * m.y;
      opacite *= 1.0 - smoothstep(0.96, 1.0, uF);
    }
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

// Flaque de lumière au sol, sous le site éclairé.
export const flaqueFragment = /* glsl */ `
  precision highp float;
  in vec2 vUv;
  in vec3 vMonde;
  in vec3 vNormale;
  uniform float uForce;
  uniform vec3 uCouleur;
  out vec4 fragColor;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float a = exp(-dot(p, p) * 3.2) * uForce;
    fragColor = vec4(uCouleur * a, a * 0.5);
  }
`;

// Poussière dans les faisceaux + quelques formes de l'accueil qui flottent (une seule passe de points).
export const poussiereVertex = /* glsl */ `
  precision highp float;
  in vec3 position;
  in vec4 aGraine;
  in float aType;     // 0 poussière, 1 rond, 2 carré, 3 triangle
  in vec3 aCouleur;
  uniform mat4 viewMatrix;
  uniform mat4 projectionMatrix;
  uniform float uTemps;
  uniform float uEchellePx;
  uniform vec3 uBoiteMin;
  uniform vec3 uBoiteMax;
  uniform vec3 uSpotPos[4];
  uniform vec3 uSpotDir[4];
  uniform float uSpotI[4];
  uniform vec2 uSpotCone;
  out float vEclat;
  out float vType;
  out vec3 vCouleur;
  out float vAngle;
  void main() {
    vec3 p = position;
    float t = uTemps;
    float lent = aType < 0.5 ? 1.0 : 0.6;
    p += vec3(sin(t * 0.13 * lent + aGraine.x * 6.2832) * 0.18,
              t * 0.025 * lent * (0.4 + aGraine.y),
              cos(t * 0.11 * lent + aGraine.z * 6.2832) * 0.18);
    vec3 taille = uBoiteMax - uBoiteMin;
    p = uBoiteMin + mod(p - uBoiteMin, taille);
    float e = 0.0;
    for (int i = 0; i < 4; i++) {
      vec3 v = p - uSpotPos[i];
      float d = length(v);
      e += uSpotI[i] * smoothstep(uSpotCone.x, uSpotCone.y, dot(v / d, uSpotDir[i])) / (1.0 + 0.05 * d * d);
    }
    vEclat = e;
    vType = aType;
    vCouleur = aCouleur;
    vAngle = aGraine.w * 6.2832 + t * (aGraine.x - 0.5) * 0.8;
    vec4 vue = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * vue;
    float px = aType < 0.5 ? mix(2.5, 6.0, aGraine.w) : mix(14.0, 22.0, aGraine.w);
    gl_PointSize = px * uEchellePx / max(-vue.z, 0.4);
  }
`;

export const poussiereFragment = /* glsl */ `
  precision highp float;
  in float vEclat;
  in float vType;
  in vec3 vCouleur;
  in float vAngle;
  uniform vec3 uSpotCouleur;
  uniform float uPresence;
  uniform float uOpaciteFormes;
  out vec4 fragColor;
  float triangle(vec2 p, float r) {
    const float k = 1.7320508;
    p.x = abs(p.x) - r;
    p.y = p.y + r / k;
    if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
    p.x -= clamp(p.x, -2.0 * r, 0.0);
    return -length(p) * sign(p.y);
  }
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    float a;
    vec3 c;
    if (vType < 0.5) {
      a = smoothstep(1.0, 0.0, length(q)) * min(vEclat, 1.2) * 0.9;
      c = uSpotCouleur;
    } else {
      float cs = cos(vAngle), sn = sin(vAngle);
      q = vec2(cs * q.x - sn * q.y, sn * q.x + cs * q.y);
      float d;
      if (vType < 1.5) d = length(q) - 0.62;
      else if (vType < 2.5) { vec2 b = abs(q) - vec2(0.52); d = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0); }
      else d = triangle(q, 0.62);
      a = clamp(0.5 - d / max(fwidth(d), 1e-3), 0.0, 1.0) * uOpaciteFormes * (0.35 + 0.65 * min(vEclat, 1.0));
      c = vCouleur;
    }
    a *= uPresence;
    if (a < 0.003) discard;
    fragColor = vec4(c * a, a);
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

// Flou séparable (couleur et alpha : sert au bloom et au reflet du sol).
export const flouFragment = /* glsl */ `
  precision highp float;
  in vec2 vUv;
  uniform sampler2D uSource;
  uniform vec2 uPas;
  out vec4 fragColor;
  void main() {
    vec4 c = texture(uSource, vUv) * 0.227027;
    c += texture(uSource, vUv + uPas * 1.3846153) * 0.3162162;
    c += texture(uSource, vUv - uPas * 1.3846153) * 0.3162162;
    c += texture(uSource, vUv + uPas * 3.2307692) * 0.0702703;
    c += texture(uSource, vUv - uPas * 3.2307692) * 0.0702703;
    fragColor = c;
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

// Composition du reflet flouté (alpha prémultiplié).
export const refletFragment = /* glsl */ `
  precision highp float;
  in vec2 vUv;
  uniform sampler2D uSource;
  out vec4 fragColor;
  void main() {
    fragColor = texture(uSource, vUv);
  }
`;

// Particules du logo « echo » : à la fin, le logo se défait en petits carrés violets qui descendent en nuage,
// puis chacun vole se poser sur le départ d'un des deux traits bleus, à sa place, juste au moment où la tête
// du trait y arrive (ui/lignes.js donne ces instants) : le nuage nourrit le trait qui se dessine.
export const logoParticulesVertex = /* glsl */ `
  precision highp float;
  in vec3 position;
  in vec2 aUv;        // place dans le logo (0 → 1)
  in vec4 aHasard;
  uniform mat4 modelMatrix;
  uniform mat4 viewMatrix;
  uniform mat4 projectionMatrix;
  uniform vec3 uLigne[64];
  uniform float uEpaisseurLigne;
  uniform float uTaille;      // côté d'un carré dans le logo (monde, avant l'échelle du logo)
  uniform float uDescente;
  uniform float uF;
  uniform vec4 uArrivee;      // par trait : F où la tête du trait part, durée (F) pour parcourir le départ
  uniform float uApproche;    // durée du vol d'une particule (F)
  uniform vec2 uLogo;         // F où le logo commence à se défaire, et durée du balayage gauche → droite
  uniform float uSansTraits;  // 1 : pas de traits (téléphone) — les particules descendent et s'éteignent
  out float vT;
  out float vTrait;
  out float vPlace;
  out float vApparition;

  vec3 pointLigne(float trait, float u) {
    float f = clamp(u, 0.0, 1.0) * 31.0;
    int i = int(min(floor(f), 30.0));
    int base = int(trait) * 32;
    return mix(uLigne[base + i], uLigne[base + i + 1], f - float(i));
  }

  void main() {
    vec4 r = aHasard;
    float trait = aUv.x < 0.5 ? 0.0 : 1.0;
    float place = r.z;
    // le logo se défait de gauche à droite, le nuage descend doucement
    float tDep = uLogo.x + aUv.x * uLogo.y;                   // le balayage du logo passe ici
    float e1 = smoothstep(tDep, tDep + 0.2, uF);
    // puis chaque particule part à temps pour se poser à sa place quand la tête du trait y passe
    vec2 arr = trait < 0.5 ? uArrivee.xy : uArrivee.zw;
    float tArr = arr.x + place * arr.y - 0.004;
    float tVol = tArr - uApproche * (0.7 + 0.6 * r.y);
    float fi = clamp((uF - tVol) / (tArr - tVol), 0.0, 1.0);
    float e2 = fi * fi * fi * (fi * (fi * 6.0 - 15.0) + 10.0) * (1.0 - uSansTraits);
    vec3 depart = (modelMatrix * vec4((aUv.x - 0.5), (0.5 - aUv.y) * 0.3125, 0.0, 1.0)).xyz;
    vec3 nuage = depart + vec3((r.y - 0.5) * 0.9, -uDescente * 6.5 * (0.65 + 0.35 * r.w), (r.x - 0.5) * 0.8) * e1;
    vec3 cible = pointLigne(trait, place);
    vec3 centre = mix(nuage, cible, e2) + vec3(0.0, sin(3.1416 * e2) * 0.08 * (r.z - 0.5), 0.0);
    float echelleLogo = length(modelMatrix[0].xyz);
    float taille = mix(uTaille * echelleLogo, uEpaisseurLigne * 0.55, smoothstep(0.0, 0.5, e2)) * (1.0 - 0.35 * sin(3.1416 * e2));
    float a = (r.w - 0.5) * 3.0 * e1 * (1.0 - e2);
    vec2 q = position.xy * taille;
    q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
    vec3 monde = centre + vec3(q, 0.0);
    vT = max(e1 * 0.35, e2);
    vTrait = trait;
    vPlace = place;
    // elle apparaît à l'instant où le balayage efface ce morceau du logo
    vApparition = smoothstep(tDep - 0.004, tDep + 0.004, uF) * (1.0 - uSansTraits * smoothstep(tDep + 0.1, tDep + 0.34, uF));
    gl_Position = projectionMatrix * viewMatrix * vec4(monde, 1.0);
  }
`;

export const logoParticulesFragment = /* glsl */ `
  precision highp float;
  in float vT;
  in float vTrait;
  in float vPlace;
  in float vApparition;
  uniform vec3 uCouleurLogo;
  uniform vec3 uCouleurLigne0;
  uniform vec3 uCouleurLigne1;
  uniform vec2 uTeteAmorce;
  uniform float uF;
  out vec4 fragColor;
  void main() {
    vec3 bleu = vTrait < 0.5 ? uCouleurLigne0 : uCouleurLigne1;
    vec3 c = mix(uCouleurLogo, bleu, smoothstep(0.1, 0.7, vT));
    float a = vApparition;
    // le trait la recouvre en passant : elle s'y fond
    float tete = vTrait < 0.5 ? uTeteAmorce.x : uTeteAmorce.y;
    a *= 1.0 - smoothstep(vPlace - 0.015, vPlace + 0.01, tete);
    a *= 1.0 - smoothstep(0.96, 1.0, uF);
    if (a < 0.003) discard;
    fragColor = vec4(c * a, a);
  }
`;
