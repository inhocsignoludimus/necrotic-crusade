// =====================================================================
// ARMA EM PIXEL GIRADA PIXEL A PIXEL
// Rasteriza a lista de partes (jogo/formasArmas.js) num mapa de pixels e
// gira por MAPEAMENTO INVERSO: para cada pixel de destino, pergunta qual
// pixel da arma cai ali. Assim a arma gira sem buracos e sem borrão —
// continua pixel art em qualquer ângulo.
// O resultado vai para um cache por (arma, ângulo arredondado, espelho).
// =====================================================================
import { FORMAS } from '../jogo/formasArmas.js';

const PASSO_ANGULO = Math.PI / 90;   // 2 graus: mais fino que isso não se vê
const mapas = new Map();             // forma -> { pixels: Map, raio }
const cache = new Map();             // chave -> canvas
const LIMITE_CACHE = 1500;

function mapaDe(id) {
  let m = mapas.get(id);
  if (m) return m;
  const partes = FORMAS[id];
  if (!partes) return null;
  const pixels = new Map();
  let raio = 1;
  for (const [a, b, comp, larg, cor] of partes) {
    for (let i = 0; i < comp; i++) {
      for (let j = 0; j < larg; j++) {
        const pa = a + i, pb = b + j;
        pixels.set(pa * 1000 + pb, cor);
        raio = Math.max(raio, Math.ceil(Math.hypot(pa, pb)) + 1);
      }
    }
  }
  m = { pixels, raio };
  mapas.set(id, m);
  return m;
}

// Canvas com a arma girada; a mão fica no centro (raio, raio).
function rasterizar(id, passo, espelho) {
  const chave = id + '|' + passo + '|' + (espelho ? 1 : 0);
  let c = cache.get(chave);
  if (c) return c;
  const m = mapaDe(id);
  const R = m.raio;
  const lado = R * 2 + 1;
  c = document.createElement('canvas');
  c.width = c.height = lado;
  const g = c.getContext('2d');
  const ang = passo * PASSO_ANGULO;
  const cos = Math.cos(ang), sin = Math.sin(ang);
  for (let dy = -R; dy <= R; dy++) {
    for (let dx = -R; dx <= R; dx++) {
      // gira o destino de volta para o espaço da arma
      const a = Math.round(dx * cos + dy * sin);
      let b = Math.round(-dx * sin + dy * cos);
      if (espelho) b = -b;
      const cor = m.pixels.get(a * 1000 + b);
      if (cor) { g.fillStyle = cor; g.fillRect(dx + R, dy + R, 1, 1); }
    }
  }
  if (cache.size > LIMITE_CACHE) cache.clear();
  cache.set(chave, c);
  return c;
}

export function temForma(id) { return !!FORMAS[id]; }

// Desenha a arma com a mão em (x, y). "escala" = px de mundo por px de arte.
// espelho: inverte o lado (para a cabeça do machado ficar para cima mirando à esquerda).
export function desenharArmaPixel(ctx, id, x, y, angulo, escala, espelho = false, alfa = 1) {
  const m = mapaDe(id);
  if (!m) return;
  let passo = Math.round(angulo / PASSO_ANGULO) % 180;
  if (passo < 0) passo += 180;
  const c = rasterizar(id, passo, espelho);
  const R = m.raio;
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * alfa;
  ctx.drawImage(c, Math.round(x - R * escala), Math.round(y - R * escala), c.width * escala, c.height * escala);
  ctx.globalAlpha = prev;
}

// Arma "em pé" para o inventário: ponta para cima, sem girar (canvas do
// tamanho exato da arma, 1 px de arte = 1 px do canvas).
const emPe = new Map();
export function armaEmPe(id) {
  if (emPe.has(id)) return emPe.get(id);
  const m = mapaDe(id);
  if (!m) { emPe.set(id, null); return null; }
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
  for (const k of m.pixels.keys()) {
    const a = Math.round(k / 1000), b = k - a * 1000;
    a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b);
  }
  const c = document.createElement('canvas');
  c.width = b1 - b0 + 1; c.height = a1 - a0 + 1;
  const g = c.getContext('2d');
  for (const [k, cor] of m.pixels) {
    const a = Math.round(k / 1000), b = k - a * 1000;
    g.fillStyle = cor; g.fillRect(b - b0, a1 - a, 1, 1);
  }
  emPe.set(id, c);
  return c;
}
