// Travailleur : décode une image et la trace hors du fil principal (voir images.js). Rend une image prête à partir
// pour la carte graphique, ou rien si le navigateur ne sait pas faire.
self.onmessage = async ({ data: { id, url, bitmap, retournee, max, format } }) => {
  try {
    // « colorSpaceConversion: none » : comme three.js, on prend les couleurs du fichier telles quelles
    const source = bitmap ?? (await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none' }));
    // max : le plus grand côté permis (les téléphones reçoivent des images plus petites, voir images.js)
    // format : largeur / hauteur ; d'une image plus haute que ça, on ne garde que le haut (une capture pleine page)
    const hauteur = format ? Math.min(source.height, Math.round(source.width / format)) : source.height;
    const k = max ? Math.min(1, max / Math.max(source.width, hauteur)) : 1;
    const toile = new OffscreenCanvas(Math.max(1, Math.round(source.width * k)), Math.max(1, Math.round(hauteur * k)));
    const x = toile.getContext('2d');
    x.imageSmoothingQuality = 'high';
    if (retournee) {
      x.translate(0, toile.height);
      x.scale(1, -1);
    }
    x.drawImage(source, 0, 0, source.width, hauteur, 0, 0, toile.width, toile.height);
    source.close?.();
    const image = toile.transferToImageBitmap();
    self.postMessage({ id, image }, [image]);
  } catch {
    self.postMessage({ id });
  }
};
