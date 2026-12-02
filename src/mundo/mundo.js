// =====================================================================
// MUNDO EM CHUNKS
// Cada chunk tem CHUNK x CHUNK tiles e três camadas:
//   chao   (Uint8)  -> CHAO.*
//   obj    (Uint8)  -> OBJ.*
//   teto   (Uint16) -> índice do prédio + 1 (0 = céu aberto). Serve para
//                      saber "estou dentro de qual prédio?" em O(1).
// Prédios (com telhado) e lugares (aldeia, capela, castelo...) ficam em
// listas à parte. "bioma" é uma camada do mundo inteiro (1 byte por tile).
// Fora do mapa conta como sólido.
// =====================================================================
import { CONFIG } from '../config.js';
import { CHAO, DEF_CHAO, DEF_OBJ, OBJ } from './tiles.js';

class Chunk {
  constructor(cx, cy, n) {
    this.cx = cx; this.cy = cy;
    this.chao = new Uint8Array(n * n).fill(CHAO.GRAMA);
    this.obj = new Uint8Array(n * n);
    this.teto = new Uint16Array(n * n);
    this.versao = 0; // muda quando o chão muda (invalida o cache de desenho)
  }
}

export class Mundo {
  constructor() {
    this.n = CONFIG.CHUNK;
    this.chunksX = CONFIG.MUNDO_CHUNKS_X;
    this.chunksY = CONFIG.MUNDO_CHUNKS_Y;
    this.largura = this.n * this.chunksX;   // em tiles
    this.altura = this.n * this.chunksY;
    this.chunks = [];
    for (let cy = 0; cy < this.chunksY; cy++)
      for (let cx = 0; cx < this.chunksX; cx++)
        this.chunks.push(new Chunk(cx, cy, this.n));
    this.bioma = new Uint8Array(this.largura * this.altura);
    this.niveis = new Uint8Array(this.largura * this.altura);  // altura do terreno, 0..4
    this.relevo = new Uint8Array(this.largura * this.altura);  // bits: BORDA, RAMPA, CASCATA (relevo.js)
    this.biomas = [];   // índice -> { nome, tipo }

    this.predios = [];  // { id, x, y, w, h, interior:{x,y,w,h}, telhado, tipo, nome, alfaTelhado }
    this.lugares = [];  // { nome, tipo, x, y, w, h } em tiles
    this.spawn = { tx: 10, ty: 10 };
    this.itensChao = [];          // { id, qtd, x, y } em px de mundo
    this.conteineres = new Map(); // índice do tile -> { inv, titulo }
    this.construido = new Set();  // tiles com peças construídas pelo jogador
    this.mudancasObj = new Map(); // tile -> objeto, mudanças depois da geração (vão para o save)
    this.registrando = false;     // liga quando a partida começa
  }

  // --- acesso básico ---
  dentro(tx, ty) { return tx >= 0 && ty >= 0 && tx < this.largura && ty < this.altura; }

  chunkDe(tx, ty) {
    return this.chunks[((ty / this.n) | 0) * this.chunksX + ((tx / this.n) | 0)];
  }
  chunkEm(cx, cy) {
    if (cx < 0 || cy < 0 || cx >= this.chunksX || cy >= this.chunksY) return null;
    return this.chunks[cy * this.chunksX + cx];
  }
  _i(tx, ty) { return (ty % this.n) * this.n + (tx % this.n); }

  getChao(tx, ty) { return this.dentro(tx, ty) ? this.chunkDe(tx, ty).chao[this._i(tx, ty)] : CHAO.MAR; }
  getObj(tx, ty) { return this.dentro(tx, ty) ? this.chunkDe(tx, ty).obj[this._i(tx, ty)] : OBJ.NADA; }
  getTeto(tx, ty) { return this.dentro(tx, ty) ? this.chunkDe(tx, ty).teto[this._i(tx, ty)] : 0; }

  setChao(tx, ty, v) {
    if (!this.dentro(tx, ty)) return;
    const c = this.chunkDe(tx, ty);
    c.chao[this._i(tx, ty)] = v;
    c.versao++;
  }
  setObj(tx, ty, v) {
    if (!this.dentro(tx, ty)) return;
    this.chunkDe(tx, ty).obj[this._i(tx, ty)] = v;
    if (this.registrando) this.mudancasObj.set(ty * this.largura + tx, v);
  }
  setTeto(tx, ty, v) { if (this.dentro(tx, ty)) this.chunkDe(tx, ty).teto[this._i(tx, ty)] = v; }

  // --- altura ---
  getAltura(tx, ty) { return this.dentro(tx, ty) ? this.niveis[ty * this.largura + tx] : 0; }
  setAltura(tx, ty, h) { if (this.dentro(tx, ty)) this.niveis[ty * this.largura + tx] = h; }
  getRelevo(tx, ty) { return this.dentro(tx, ty) ? this.relevo[ty * this.largura + tx] : 0; }
  // Paredão entre níveis: não se atravessa (só pelas rampas)
  ehBorda(tx, ty) { return (this.getRelevo(tx, ty) & 1) !== 0; }

  getBioma(tx, ty) { return this.dentro(tx, ty) ? this.biomas[this.bioma[ty * this.largura + tx]] : null; }
  setBioma(tx, ty, i) { if (this.dentro(tx, ty)) this.bioma[ty * this.largura + tx] = i; }

  defChao(tx, ty) { return DEF_CHAO[this.getChao(tx, ty)]; }
  defObj(tx, ty) { const o = this.getObj(tx, ty); return o ? DEF_OBJ[o] : null; }

  // --- consultas de jogo ---
  // Prédio em que o tile está (ou null)
  predioEm(tx, ty) {
    const t = this.getTeto(tx, ty);
    return t ? this.predios[t - 1] : null;
  }

  // Lugar (aldeia, capela...) que contém o tile. Pega o menor, para que
  // "Capela" ganhe de "Aldeia" quando um está dentro do outro.
  lugarEm(tx, ty) {
    let melhor = null;
    for (const l of this.lugares) {
      if (tx >= l.x && ty >= l.y && tx < l.x + l.w && ty < l.y + l.h) {
        if (!melhor || l.w * l.h < melhor.w * melhor.h) melhor = l;
      }
    }
    return melhor;
  }

  // Velocidade relativa ao pisar neste tile (água, lama, arbusto)
  lentidaoEm(tx, ty) {
    const o = this.defObj(tx, ty);
    return this.defChao(tx, ty).lentidao * (o?.lentidao ?? 1);
  }
}
