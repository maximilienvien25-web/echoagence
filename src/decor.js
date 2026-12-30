// Le décor qui se reflète sur la tranche des cartes, calculé d'avance par scripts/decor-cartes.mjs (qui dit pourquoi).
import { CubeUVReflectionMapping, DataTexture, HalfFloatType, LinearFilter, RGBAFormat } from 'three';

const UN = 0x3c00; // 1, en flottant de 16 bits

export async function chargerDecor(url) {
  const reponse = await fetch(url);
  if (!reponse.ok) throw new Error(`décor : ${reponse.status}`);
  const lu = new Uint16Array(await new Response(reponse.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const [l, h] = lu;
  const points = new Uint16Array(l * h * 4);
  for (let i = 0, j = 2; i < points.length; i += 4) {
    points[i] = lu[j++];
    points[i + 1] = lu[j++];
    points[i + 2] = lu[j++];
    points[i + 3] = UN;
  }
  const t = new DataTexture(points, l, h, RGBAFormat, HalfFloatType, CubeUVReflectionMapping);
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}
