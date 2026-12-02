// Utilidades pequenas: aleatório com semente, ruído, matemática e cores.

// Gerador pseudoaleatório com semente (mulberry32)
export function criarRNG(semente) {
  let a = semente >>> 0;
  const rng = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.entre = (min, max) => min + rng() * (max - min);
  rng.int = (min, max) => Math.floor(min + rng() * (max - min + 1));
  rng.escolher = (lista) => lista[Math.floor(rng() * lista.length)];
  rng.chance = (p) => rng() < p;
  return rng;
}

// Hash inteiro de duas coordenadas -> [0,1). Útil para variação por tile.
export function hash2(x, y, semente = 0) {
  let h = (x * 374761393 + y * 668265263 + semente * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// Ruído de valor 2D suave
export function criarRuido(semente) {
  const suave = (t) => t * t * (3 - 2 * t);
  const ruido = (x, y) => {
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = suave(x - x0), fy = suave(y - y0);
    const a = hash2(x0, y0, semente), b = hash2(x0 + 1, y0, semente);
    const c = hash2(x0, y0 + 1, semente), d = hash2(x0 + 1, y0 + 1, semente);
    return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
  };
  // Ruído fractal (várias oitavas)
  ruido.fbm = (x, y, oitavas = 4) => {
    let soma = 0, amp = 1, freq = 1, total = 0;
    for (let i = 0; i < oitavas; i++) {
      soma += ruido(x * freq, y * freq) * amp;
      total += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return soma / total;
  };
  return ruido;
}

export const lerp = (a, b, t) => a + (b - a) * t;
export const limitar = (v, min, max) => (v < min ? min : v > max ? max : v);
export const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;

// Clareia (amt > 0) ou escurece (amt < 0) uma cor hex "#rrggbb"
const cacheTom = new Map();
export function tom(hex, amt) {
  const chave = hex + amt.toFixed(3);
  let r = cacheTom.get(chave);
  if (r) return r;
  const n = parseInt(hex.slice(1), 16);
  let cr = (n >> 16) & 255, cg = (n >> 8) & 255, cb = n & 255;
  if (amt >= 0) {
    cr += (255 - cr) * amt; cg += (255 - cg) * amt; cb += (255 - cb) * amt;
  } else {
    cr *= 1 + amt; cg *= 1 + amt; cb *= 1 + amt;
  }
  r = `rgb(${cr | 0},${cg | 0},${cb | 0})`;
  if (cacheTom.size > 4000) cacheTom.clear();
  cacheTom.set(chave, r);
  return r;
}
