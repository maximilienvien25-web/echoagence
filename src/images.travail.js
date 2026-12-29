// Travailleur : décode une image et la trace hors du fil principal (voir images.js). Rend une image prête à partir
// pour la carte graphique, ou rien si le navigateur ne sait pas faire.
self.onmessage = async ({ data: { id, url, bitmap, retournee } }) => {
  try {
    // « colorSpaceConversion: none » : comme three.js, on prend les couleurs du fichier telles quelles
    const source = bitmap ?? (await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none' }));
    const toile = new OffscreenCanvas(source.width, source.height);
    const x = toile.getContext('2d');
    if (retournee) {
      x.translate(0, toile.height);
      x.scale(1, -1);
    }
    x.drawImage(source, 0, 0);
    source.close?.();
    const image = toile.transferToImageBitmap();
    self.postMessage({ id, image }, [image]);
  } catch {
    self.postMessage({ id });
  }
};
