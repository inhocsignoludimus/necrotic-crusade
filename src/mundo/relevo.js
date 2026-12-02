// =====================================================================
// RELEVO: paredões, rampas e cascatas a partir da camada de altura.
//
// Cada tile tem um nível (0 baixada ... 4 montanha). Onde um tile encosta
// num vizinho mais baixo, ele vira BORDA: o paredão, que é sólido e é
// desenhado como uma face de rocha/terra (vista 3/4). Se o desnível para o
// sul for de 2 ou mais, o tile de baixo também vira borda (paredão alto).
// RAMPA anula a borda: é por onde se sobe e desce (as estradas criam rampas).
// CASCATA = borda em cima de água (rio descendo de nível).
// =====================================================================
import { DEF_OBJ } from './tiles.js';

export const BORDA = 1, RAMPA = 2, CASCATA = 4;

export function marcarRampa(m, tx, ty) {
  if (m.dentro(tx, ty)) m.relevo[ty * m.largura + tx] |= RAMPA;
}

// Calcula as bordas do mundo inteiro (chamar depois de tudo construído)
export function calcularRelevo(m) {
  const W = m.largura, H = m.altura, alt = m.niveis, rel = m.relevo;
  for (let i = 0; i < rel.length; i++) rel[i] &= RAMPA;   // mantém só as rampas
  for (let ty = 0; ty < H; ty++) {
    for (let tx = 0; tx < W; tx++) {
      const i = ty * W + tx;
      if (rel[i] & RAMPA) continue;
      const h = alt[i];
      if (h === 0) continue;
      const maisBaixo =
        (tx > 0 && alt[i - 1] < h) || (tx < W - 1 && alt[i + 1] < h) ||
        (ty > 0 && alt[i - W] < h) || (ty < H - 1 && alt[i + W] < h);
      if (!maisBaixo) continue;
      rel[i] |= BORDA;
      // paredão alto: desnível de 2+ para o sul ocupa também o tile de baixo
      if (ty < H - 1 && alt[i + W] <= h - 2 && !(rel[i + W] & RAMPA)) rel[i + W] |= BORDA;
    }
  }
  // limpa objetos em cima dos paredões e marca cascatas
  for (let ty = 0; ty < H; ty++) {
    for (let tx = 0; tx < W; tx++) {
      const i = ty * W + tx;
      if (!(rel[i] & BORDA)) continue;
      const o = m.getObj(tx, ty);
      if (o && !DEF_OBJ[o].parede && !DEF_OBJ[o].porta) m.setObj(tx, ty, 0);
      if (m.defChao(tx, ty).agua) rel[i] |= CASCATA;
    }
  }
}
