// =====================================================================
// INVENTÁRIO EM GRADE ("Tetris")
// Cada inventário é uma grade largura × altura de células. Cada item tem
// um formato (largura × altura em células, ver ITENS[id].forma) e pode
// estar girado (r = 1 troca largura e altura). Itens iguais empilham até
// ITENS[id].pilha dentro do mesmo lugar da grade.
//
// Compatibilidade: as funções de antes continuam com o mesmo nome
// (adicionar, remover, contar, cabe, removerDoEspaco, moverPara, vazio,
// peso, paraSalvar, carregar). "espacos" agora é a lista de itens
// colocados ({ id, qtd, x, y, r }); o índice i de removerDoEspaco(i) e
// moverPara(i) é o índice nessa lista.
// =====================================================================
import { ITENS } from './itens.js';

export class Inventario {
  // new Inventario({ largura, altura }, pesoMax)  — formato novo
  // new Inventario(n, pesoMax)                    — formato antigo (n espaços): vira uma grade equivalente
  constructor(dim, pesoMax = Infinity) {
    if (typeof dim === 'number') dim = gradeParaEspacos(dim);
    this.largura = dim.largura;
    this.altura = dim.altura;
    this.itens = [];
    this.pesoMax = pesoMax;
  }

  get espacos() { return this.itens; }
  set espacos(lista) { this.itens = lista.filter(Boolean); }

  // ---------- formato ----------
  static tam(id, r = 0) {
    const f = ITENS[id].forma ?? [1, 1];
    return r ? [f[1], f[0]] : [f[0], f[1]];
  }

  get peso() {
    let p = 0;
    for (const s of this.itens) p += ITENS[s.id].peso * s.qtd;
    return p;
  }

  contar(id) {
    let n = 0;
    for (const s of this.itens) if (s.id === id) n += s.qtd;
    return n;
  }

  vazio() { return this.itens.length === 0; }

  // ---------- grade ----------
  // Índice do item que ocupa a célula (cx, cy), ou -1
  itemEm(cx, cy, lista = this.itens) {
    for (let i = 0; i < lista.length; i++) {
      const s = lista[i], [w, h] = Inventario.tam(s.id, s.r);
      if (cx >= s.x && cy >= s.y && cx < s.x + w && cy < s.y + h) return i;
    }
    return -1;
  }

  // Índices dos itens que encostam no retângulo
  sobrepostos(x, y, w, h, lista = this.itens) {
    const r = [];
    lista.forEach((s, i) => {
      const [sw, sh] = Inventario.tam(s.id, s.r);
      if (x < s.x + sw && x + w > s.x && y < s.y + sh && y + h > s.y) r.push(i);
    });
    return r;
  }

  // O item caberia em (x, y) girado r? "ignorar" = índice que não conta (ao trocar)
  cabeEm(id, x, y, r = 0, ignorar = -1, lista = this.itens) {
    const [w, h] = Inventario.tam(id, r);
    if (x < 0 || y < 0 || x + w > this.largura || y + h > this.altura) return false;
    return this.sobrepostos(x, y, w, h, lista).every((i) => i === ignorar);
  }

  // Primeiro lugar livre (linha por linha; tenta em pé e deitado)
  acharLugar(id, lista = this.itens) {
    for (let y = 0; y < this.altura; y++)
      for (let x = 0; x < this.largura; x++)
        for (const r of [0, 1]) if (this.cabeEm(id, x, y, r, -1, lista)) return { x, y, r };
    return null;
  }

  // Coloca uma pilha num lugar exato (sem checar peso). Retorna o item ou null.
  colocar(id, qtd, x, y, r = 0) {
    if (!this.cabeEm(id, x, y, r)) return null;
    const it = { id, qtd, x, y, r };
    this.itens.push(it);
    return it;
  }

  // ---------- entrar e sair ----------
  // Quantos desse item ainda cabem (por espaço na grade e por peso)
  cabe(id) {
    const def = ITENS[id];
    let porEspaco = 0;
    for (const s of this.itens) if (s.id === id) porEspaco += def.pilha - s.qtd;
    const simulada = this.itens.slice();
    for (let k = 0; k < 400; k++) {
      const l = this.acharLugar(id, simulada);
      if (!l) break;
      simulada.push({ id, qtd: def.pilha, ...l });
      porEspaco += def.pilha;
    }
    const porPeso = def.peso > 0 ? Math.floor((this.pesoMax - this.peso) / def.peso + 1e-6) : Infinity;
    return Math.max(0, Math.min(porEspaco, porPeso));
  }

  // Adiciona; retorna quantos de fato entraram
  adicionar(id, qtd = 1) {
    const def = ITENS[id];
    if (!def) { console.warn('[inventário] item desconhecido', id); return 0; }
    const porPeso = def.peso > 0 ? Math.floor((this.pesoMax - this.peso) / def.peso + 1e-6) : Infinity;
    let resto = Math.min(qtd, porPeso);
    const quer = resto;
    for (const s of this.itens) {           // completa pilhas existentes
      if (resto <= 0) break;
      if (s.id === id && s.qtd < def.pilha) { const k = Math.min(resto, def.pilha - s.qtd); s.qtd += k; resto -= k; }
    }
    while (resto > 0) {                     // abre pilhas novas onde couber
      const l = this.acharLugar(id);
      if (!l) break;
      const k = Math.min(resto, def.pilha);
      this.itens.push({ id, qtd: k, ...l });
      resto -= k;
    }
    return quer - resto;
  }

  // Remove qtd de um item (de qualquer pilha); retorna quantos saíram
  remover(id, qtd = 1) {
    let resto = qtd;
    for (let i = this.itens.length - 1; i >= 0 && resto > 0; i--) {
      const s = this.itens[i];
      if (s.id !== id) continue;
      const k = Math.min(resto, s.qtd);
      s.qtd -= k; resto -= k;
      if (!s.qtd) this.itens.splice(i, 1);
    }
    return qtd - resto;
  }

  // Tira qtd da pilha de índice i; retorna { id, qtd, r } ou null
  removerDoEspaco(i, qtd = Infinity) {
    const s = this.itens[i];
    if (!s) return null;
    const k = Math.min(qtd, s.qtd);
    s.qtd -= k;
    if (!s.qtd) this.itens.splice(i, 1);
    return { id: s.id, qtd: k, r: s.r };
  }

  // Move a pilha i inteira (ou o quanto couber) para outro inventário
  moverPara(i, destino) {
    const s = this.itens[i];
    if (!s) return 0;
    const n = destino.adicionar(s.id, s.qtd);
    if (n) this.removerDoEspaco(i, n);
    return n;
  }

  // Copia itens e tamanho de outro inventário (usado ao carregar um save)
  copiarDe(outro) {
    this.largura = outro.largura; this.altura = outro.altura;
    this.itens = outro.itens;
  }

  // ---------- save ----------
  paraSalvar() { return { w: this.largura, h: this.altura, p: this.pesoMax === Infinity ? null : this.pesoMax, it: this.itens.map((s) => [s.id, s.qtd, s.x, s.y, s.r]) }; }

  static carregar(d, dimPadrao = null) {
    // save antigo (espaços fixos): recria a grade e arruma os itens nela
    if (d.e) {
      const inv = new Inventario(dimPadrao ?? d.e.length, d.p ?? Infinity);
      for (const s of d.e) if (s) inv.adicionar(s[0], s[1]);
      return inv;
    }
    const inv = new Inventario({ largura: d.w, altura: d.h }, d.p ?? Infinity);
    inv.itens = d.it.filter(([id]) => ITENS[id]).map(([id, qtd, x, y, r]) => ({ id, qtd, x, y, r }));
    return inv;
  }
}

// n espaços do formato antigo -> grade com área parecida (itens 1x1 ocupam 1 célula)
function gradeParaEspacos(n) {
  const largura = n >= 20 ? 10 : n >= 8 ? 8 : 6;
  return { largura, altura: Math.max(2, Math.ceil((n * 2) / largura)) };
}

// Mochila pequena de propósito: sobreviver é escolher o que levar
export const MOCHILA = { largura: 10, altura: 6 };
