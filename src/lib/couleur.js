// Interpolation de couleurs en OKLCH (assombrissement §6).

const versLineaire = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const versSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const borner = (v) => Math.min(1, Math.max(0, v));

export function hexVersRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function rgbVersHex(rgb) {
  return '#' + rgb.map((c) => Math.round(borner(c) * 255).toString(16).padStart(2, '0')).join('');
}

function rgbVersOklch(rgb) {
  const [r, g, b] = rgb.map(versLineaire);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), Math.atan2(B, A)];
}

function oklchVersRgb([L, C, h]) {
  const A = C * Math.cos(h);
  const B = C * Math.sin(h);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((c) => borner(versSrgb(c)));
}

const cache = new Map();
function oklch(hex) {
  if (!cache.has(hex)) cache.set(hex, rgbVersOklch(hexVersRgb(hex)));
  return cache.get(hex);
}

/** Mélange de deux couleurs hex en OKLCH (teinte par le plus court chemin). Renvoie [r, g, b] en 0 → 1. */
export function melangeOklch(hexA, hexB, t) {
  const [L1, C1, h1] = oklch(hexA);
  const [L2, C2, h2] = oklch(hexB);
  let dh = h2 - h1;
  if (dh > Math.PI) dh -= 2 * Math.PI;
  if (dh < -Math.PI) dh += 2 * Math.PI;
  return oklchVersRgb([L1 + (L2 - L1) * t, C1 + (C2 - C1) * t, h1 + dh * t]);
}
