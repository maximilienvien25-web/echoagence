// Préparer une scène 3D avant qu'on la voie.
//
// La première fois qu'une scène est dessinée, le navigateur envoie ses images à la carte graphique et assemble
// ses matières : la page se fige, de 50 à plus de 300 ms selon la scène (mesuré le 29 décembre). Ici, ce travail
// est fait à l'avance et à petits pas, une image ou une matière à la fois, entre deux images de la page.

/** Laisse passer une image de la page : la suite s'exécute juste après son dessin, là où il reste le plus de temps. */
export const apresImage = () => new Promise((suite) => requestAnimationFrame(() => setTimeout(suite, 0)));

/**
 * @param renderer  le WebGLRenderer de la page
 * @param scene     la scène (ou un objet) à préparer
 * @param camera    la caméra qui la filmera
 * @param options   dans : la scène dont viennent les lumières, si « scene » n'est qu'un objet ;
 *                  cibles : les images dans lesquelles elle sera dessinée (null : l'écran). Une matière n'est pas
 *                  assemblée de la même façon pour l'écran et pour une image intermédiaire.
 */
export async function chauffer(renderer, scene, camera, { dans = scene, cibles = [null] } = {}) {
  const images = new Set();
  const matieres = new Map(); // une matière → un objet qui la porte
  scene.traverse((o) => {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return;
    for (const m of [].concat(o.material ?? [])) {
      if (!matieres.has(m)) matieres.set(m, o);
      for (const v of Object.values(m)) if (v?.isTexture) images.add(v);
      for (const u of Object.values(m.uniforms ?? {})) if (u?.value?.isTexture) images.add(u.value);
    }
  });
  // plusieurs petites choses peuvent se faire entre deux images, tant qu'elles tiennent en quelques millisecondes
  let depuis = performance.now();
  const souffler = async () => {
    if (performance.now() - depuis < 4) return;
    await apresImage();
    depuis = performance.now();
  };
  await apresImage();
  depuis = performance.now();
  for (const t of images) {
    if (t.isRenderTargetTexture || !t.image) continue;
    await souffler();
    renderer.initTexture(t);
  }
  for (const cible of cibles) {
    for (const o of matieres.values()) {
      await souffler();
      const avant = renderer.getRenderTarget();
      renderer.setRenderTarget(cible);
      renderer.compile(o, camera, dans);
      renderer.setRenderTarget(avant);
    }
    // attendre que tout soit vraiment prêt (le navigateur assemble les matières de son côté, sans bloquer la page)
    await apresImage();
    depuis = performance.now();
    const avant = renderer.getRenderTarget();
    renderer.setRenderTarget(cible);
    const pret = renderer.compileAsync(scene, camera, dans);
    renderer.setRenderTarget(avant);
    await pret;
    // la première fois qu'une matière sert, three.js interroge la carte graphique à son sujet : autant que ce soit fait
    for (const m of matieres.keys()) {
      await souffler();
      try {
        renderer.properties.get(m).currentProgram?.getUniforms();
      } catch {
        /* la matière sera interrogée à son premier dessin */
      }
    }
  }
}

/**
 * Dessine une première fois chaque objet d'un groupe déjà passé par « chauffer », un par image de la page, sur un seul
 * point aussitôt effacé : même assemblée, une matière coûte encore de 20 à 60 ms à son premier dessin (mesuré le
 * 30 décembre).
 *   dans     la scène dont viennent les lumières
 *   cible    l'image où la matière servira (null : l'écran)
 *   tantQue  s'arrête dès que cette fonction répond non : à l'écran, il ne faut rien dessiner par-dessus une vraie image
 */
export async function premierDessin(renderer, groupe, camera, { dans, cible = null, tantQue = () => true }) {
  const PLAN = 31; // un plan à part : le reste de la scène n'est pas dessiné
  const objets = [];
  groupe.traverse((o) => o.isMesh && objets.push(o));
  const decouper = (oui) => {
    if (!cible) {
      if (oui) renderer.setScissor(0, 0, 1, 1);
      return renderer.setScissorTest(oui);
    }
    cible.scissorTest = oui; // (une image intermédiaire a son propre cadre)
    if (oui) cible.scissor.set(0, 0, 1, 1);
    else cible.scissor.set(0, 0, cible.width, cible.height);
  };
  for (const o of objets) {
    await apresImage();
    if (!tantQue()) return;
    const { parent, frustumCulled } = o;
    const plans = o.layers.mask;
    const vue = camera.layers.mask;
    const avant = renderer.getRenderTarget();
    dans.add(o);
    o.layers.set(PLAN);
    o.frustumCulled = false;
    camera.layers.set(PLAN);
    decouper(true);
    renderer.setRenderTarget(cible);
    renderer.render(dans, camera);
    renderer.clear();
    decouper(false);
    renderer.setRenderTarget(avant);
    camera.layers.mask = vue;
    o.layers.mask = plans;
    o.frustumCulled = frustumCulled;
    if (parent) parent.add(o);
    else dans.remove(o);
  }
}
