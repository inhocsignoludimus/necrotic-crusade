// =====================================================================
// ESTRADAS POR BUSCA DE CAMINHO (A*)
// Cada estrada liga duas entradas pelo caminho "mais barato":
// prefere estradas que já existem, contorna lagos e picos, evita
// plantações e florestas, sobe e desce só um nível por vez (vira RAMPA)
// e atravessa rio só quando compensa (vira PONTE).
// =====================================================================
import { CHAO, DEF_CHAO, DEF_OBJ } from './tiles.js';
import { NATUREZA } from './estruturas.js';
import { marcarRampa } from './relevo.js';

const INF = 1e9;

function custoChao(c) {
  switch (c) {
    case CHAO.ESTRADA: case CHAO.PONTE: return 0.3;
    case CHAO.CALCAMENTO: return 0.5;
    case CHAO.MAR: return INF;
    case CHAO.AGUA_FUNDA: return 14;
    case CHAO.AGUA: return 8;
    case CHAO.MONTANHA: case CHAO.MONTANHA_NEVE: return 30;
    case CHAO.PISO_MADEIRA: case CHAO.PISO_PEDRA: return INF;  // dentro de prédios
    case CHAO.TRIGO: case CHAO.CAMPO_ARADO: return 4;
    case CHAO.LAMA: return 2.5;
    case CHAO.NEVE: return 1.8;
    case CHAO.DUNA: return 1.5;
    default: return 1;
  }
}

function custoTile(m, tx, ty) {
  if (!m.dentro(tx, ty)) return INF;
  if (m.getTeto(tx, ty)) return INF;
  let c = custoChao(m.getChao(tx, ty));
  const o = m.getObj(tx, ty);
  if (o) c += NATUREZA.has(o) ? 3 : INF;   // paredes, cercas, móveis: não passa
  return c;
}

// Heap binário mínimo de índices, ordenado por f[]
class Heap {
  constructor(f) { this.a = []; this.f = f; }
  get tamanho() { return this.a.length; }
  push(i) {
    const a = this.a, f = this.f; a.push(i);
    let k = a.length - 1;
    while (k > 0) { const p = (k - 1) >> 1; if (f[a[p]] <= f[i]) break; a[k] = a[p]; k = p; }
    a[k] = i;
  }
  pop() {
    const a = this.a, f = this.f, topo = a[0], ult = a.pop();
    if (a.length) {
      let k = 0;
      for (;;) {
        let c = 2 * k + 1;
        if (c >= a.length) break;
        if (c + 1 < a.length && f[a[c + 1]] < f[a[c]]) c++;
        if (f[a[c]] >= f[ult]) break;
        a[k] = a[c]; k = c;
      }
      a[k] = ult;
    }
    return topo;
  }
}

const VIZ = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

// Retorna a lista de tiles [tx, ty] do caminho, ou null
export function buscarCaminho(m, a, b) {
  const W = m.largura, H = m.altura, N = W * H;
  const g = new Float32Array(N).fill(INF);
  const f = new Float32Array(N).fill(INF);
  const de = new Int32Array(N).fill(-1);
  const fechado = new Uint8Array(N);
  const heap = new Heap(f);
  const ini = a.ty * W + a.tx, fim = b.ty * W + b.tx;
  const hz = (i) => { const x = i % W, y = (i / W) | 0; const dx = Math.abs(x - b.tx), dy = Math.abs(y - b.ty); return 0.8 * (Math.max(dx, dy) + 0.414 * Math.min(dx, dy)); };
  g[ini] = 0; f[ini] = hz(ini); heap.push(ini);
  let visitados = 0;
  while (heap.tamanho) {
    const i = heap.pop();
    if (i === fim) break;
    if (fechado[i]) continue;
    fechado[i] = 1;
    if (++visitados > 400000) return null;
    const x = i % W, y = (i / W) | 0;
    const h0 = m.niveis[i];
    for (const [dx, dy, dist] of VIZ) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (fechado[j]) continue;
      let c = custoTile(m, nx, ny);
      if (c >= INF) continue;
      const dh = Math.abs(m.niveis[j] - h0);
      if (dh > 1) continue;
      if (dh === 1) {
        if (dx && dy) continue;          // rampa só reta
        c += 8;
      }
      if (dx && dy && (custoTile(m, x + dx, y) >= INF || custoTile(m, x, y + dy) >= INF)) continue;
      const ng = g[i] + c * dist;
      if (ng < g[j]) { g[j] = ng; f[j] = ng + hz(j); de[j] = i; heap.push(j); }
    }
  }
  if (de[fim] < 0 && ini !== fim) return null;
  const caminho = [];
  for (let k = fim; k >= 0; k = de[k]) { caminho.push([k % W, (k / W) | 0]); if (k === ini) break; }
  return caminho.reverse();
}

// Pinta a estrada no mundo (largura ~3 tiles), com pontes e rampas
export function pintarEstrada(m, caminho, raio = 1.25) {
  for (let k = 0; k < caminho.length; k++) {
    const [px, py] = caminho[k];
    const hp = m.getAltura(px, py);
    const r = Math.ceil(raio);
    for (let j = -r; j <= r; j++) {
      for (let i = -r; i <= r; i++) {
        if (i * i + j * j > raio * raio) continue;
        const tx = px + i, ty = py + j;
        if (!m.dentro(tx, ty) || m.getAltura(tx, ty) !== hp || m.getTeto(tx, ty)) continue;
        const o = m.getObj(tx, ty);
        if (o && !NATUREZA.has(o)) continue;
        const c = m.getChao(tx, ty);
        const d = DEF_CHAO[c];
        if (c === CHAO.CALCAMENTO || c === CHAO.PONTE || c === CHAO.PISO_MADEIRA || c === CHAO.PISO_PEDRA) continue;
        if (d.agua) m.setChao(tx, ty, CHAO.PONTE);
        else m.setChao(tx, ty, CHAO.ESTRADA);
        m.setObj(tx, ty, 0);
      }
    }
    // Desnível: o tile mais alto (e os do lado, na largura da estrada) vira rampa
    if (k > 0) {
      const [qx, qy] = caminho[k - 1];
      const hq = m.getAltura(qx, qy);
      if (hq !== hp) {
        const [ax, ay] = hp > hq ? [px, py] : [qx, qy];
        const hA = Math.max(hp, hq);
        const lateral = qx === px ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]];
        marcarRampa(m, ax, ay);
        for (const [lx, ly] of lateral) if (m.getAltura(ax + lx, ay + ly) === hA) marcarRampa(m, ax + lx, ay + ly);
      }
    }
  }
}

export function ligar(m, a, b) {
  const c = buscarCaminho(m, a, b);
  if (!c) { console.warn('[estradas] sem caminho entre', a, b); return false; }
  pintarEstrada(m, c);
  return true;
}
