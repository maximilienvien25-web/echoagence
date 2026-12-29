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
