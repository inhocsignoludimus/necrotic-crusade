// =====================================================================
// CONSTRUÇÃO DE BASE — dois jeitos (X ou as abas no alto alternam):
//  LIVRE:  escolhe a peça (1-6 ou Q), a peça fantasma segue o mouse
//          (verde = pode, vermelho = não pode), clique constrói, botão
//          direito desmonta uma peça sua (devolve metade do material).
//  PLANTA: escolhe a casa inteira (1-4), gira a porta com R e clica para
//          marcar o terreno. É a etapa 1: só risca o chão, não gasta nada.
//          Etapa 2: perto da obra, E ergue as peças uma a uma (seguindo
//          sozinho enquanto houver material e você ficar parado; com planta
//          as peças saem 25% mais baratas); por
//          último vem o telhado, e a casa vira um prédio de verdade (com
//          teto, piso e porta) — e a sua base, se ainda não tiver uma.
// Coleta: cortar árvore (precisa de machado) dá madeira; quebrar rocha
// (qualquer arma) dá pedra. Também dá para TOMAR UMA CASA vazia como base.
// =====================================================================
import { CONFIG } from '../config.js';
import { OBJ, DEF_OBJ, CHAO } from '../mundo/tiles.js';
import { motivoSemBase } from './regras.js';

export const PECAS = [
  { id: 'parede', nome: 'Parede de madeira', obj: OBJ.PAREDE_MADEIRA, custo: { madeira: 4 }, icone: 'ic_b_wall' },
  { id: 'porta', nome: 'Porta de madeira', obj: OBJ.PORTA_FECHADA, custo: { madeira: 5, pregos: 4 }, icone: 'ic_b_door' },
  { id: 'parede_pedra', nome: 'Parede de pedra', obj: OBJ.PAREDE_PEDRA, custo: { pedra: 6 }, icone: 'ic_b_wall_stone' },
  { id: 'fogueira', nome: 'Fogueira', obj: OBJ.FOGUEIRA, custo: { madeira: 3, pedra: 2 }, icone: 'ic_b_campfire' },
  { id: 'bau', nome: 'Baú', obj: OBJ.BAU, custo: { madeira: 8, pregos: 4 }, icone: 'ic_wooden_chest' },
  { id: 'saco', nome: 'Saco de dormir', obj: OBJ.SACO_DORMIR, custo: { pano: 4, couro: 1 }, icone: 'ic_b_bedroll' },
  { id: 'estacas', nome: 'Estacas (armadilha)', obj: OBJ.ESTACAS, custo: { madeira: 3 }, icone: 'ic_estacas', no: 'armadilhas' },
  { id: 'bigorna', nome: 'Bigorna', obj: OBJ.BIGORNA, custo: { sucata: 4, pedra: 6 }, icone: 'ic_b_anvil', no: 'ferraria' },
];

// Casas inteiras (etapa 1: planta; etapa 2: erguer peça por peça e o telhado)
export const PLANTAS = [
  { id: 'cabana', nome: 'Cabana', w: 4, h: 4, parede: 'parede', piso: CHAO.PISO_MADEIRA, telhado: 'telhado_palha', custoTelhado: { madeira: 3 }, icone: 'ic_b_wall' },
  { id: 'casa', nome: 'Casa de madeira', w: 5, h: 5, parede: 'parede', piso: CHAO.PISO_MADEIRA, telhado: 'telhado_palha', custoTelhado: { madeira: 5 }, icone: 'ic_b_wall' },
  { id: 'casa_pedra', nome: 'Casa de pedra', w: 5, h: 5, parede: 'parede_pedra', piso: CHAO.PISO_PEDRA, telhado: 'telhado_telha', custoTelhado: { madeira: 5, pedra: 4 }, icone: 'ic_b_wall_stone' },
  { id: 'casa_grande', nome: 'Casa grande', w: 7, h: 6, parede: 'parede', piso: CHAO.PISO_MADEIRA, telhado: 'telhado_telha', custoTelhado: { madeira: 10 }, icone: 'ic_b_wall' },
];
const LADOS_PORTA = ['s', 'l', 'n', 'o'];
const NOME_LADO = { s: 'sul', l: 'leste', n: 'norte', o: 'oeste' };

// Peças de uma planta: paredes no contorno e a porta no meio do lado escolhido
export function pecasDaPlanta(pl, x, y, lado) {
  const { w, h } = pl, r = [];
  let px, py;
  if (lado === 's') { px = x + (w >> 1); py = y + h - 1; }
  if (lado === 'n') { px = x + (w >> 1); py = y; }
  if (lado === 'l') { px = x + w - 1; py = y + (h >> 1); }
  if (lado === 'o') { px = x; py = y + (h >> 1); }
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
    if (i !== x && i !== x + w - 1 && j !== y && j !== y + h - 1) continue;
    const porta = i === px && j === py;
    r.push({ tx: i, ty: j, peca: porta ? 'porta' : pl.parede, feita: false });
  }
  // ergue primeiro os cantos e a porta por último (fica bonito de ver subir)
  r.sort((a, b) => (a.peca === 'porta') - (b.peca === 'porta'));
  return r;
}

// Árvores que dão madeira e quanto
export const MADEIRA_DE = { [OBJ.ARVORE]: 3, [OBJ.PINHEIRO]: 3, [OBJ.OLIVEIRA]: 2, [OBJ.PALMEIRA]: 2, [OBJ.PINHEIRO_NEVE]: 2, [OBJ.ARVORE_MORTA]: 2 };
import { ARMAS_LENDARIAS } from './lendarios.js';
export const MACHADOS = new Set(['machado', 'machado_guerra',
  ...Object.entries(ARMAS_LENDARIAS).filter(([, l]) => l.base === 'machado' || l.base === 'machado_guerra').map(([id]) => id)]);

// Custo real com o talento Carpinteiro; "tabuas" valem como madeira
export function custoReal(peca, bonus) {
  const c = {};
  for (const [k, v] of Object.entries(peca.custo)) c[k] = Math.max(1, Math.ceil(v * bonus.custoConstrucao * (k === 'madeira' ? bonus.madeiraConstrucao : 1)));
  return c;
}

export function temMaterial(inv, custo) {
  for (const [k, v] of Object.entries(custo)) {
    const n = k === 'madeira' ? inv.contar('madeira') + inv.contar('tabuas') : inv.contar(k);
    if (n < v) return false;
  }
  return true;
}

function gastar(inv, custo) {
  for (const [k, v] of Object.entries(custo)) {
    if (k === 'madeira') { const t = inv.remover('tabuas', v); inv.remover('madeira', v - t); }
    else inv.remover(k, v);
  }
}

export class Construcao {
  constructor(mundo) {
    this.mundo = mundo;
    this.ativo = false;
    this.modo = 'livre';   // 'livre' | 'planta'
    this.peca = 0;
    this.planta = 0;
    this.lado = 0;         // índice em LADOS_PORTA
    this.alvo = null;      // { tx, ty, ok, motivo }
    this.alvoPlanta = null;// { x, y, ok, motivo, pecas }
    this.obras = [];       // { planta, x, y, lado, pecas, telhado, pronta, predioId }
  }

  alternar() { this.ativo = !this.ativo; }
  alternarModo() { this.modo = this.modo === 'livre' ? 'planta' : 'livre'; }
  girar() { this.lado = (this.lado + 1) % 4; }
  get ladoPorta() { return LADOS_PORTA[this.lado]; }
  get nomeLado() { return NOME_LADO[this.ladoPorta]; }

  // ---------- planta (etapa 1) ----------
  mirarPlanta(jogador, mira) {
    const T = CONFIG.TILE, m = this.mundo, pl = PLANTAS[this.planta];
    const x = Math.floor(mira.x / T - pl.w / 2 + 0.5), y = Math.floor(mira.y / T - pl.h / 2 + 0.5);
    let motivo = null;
    const cx = (x + pl.w / 2) * T, cy = (y + pl.h / 2) * T;
    if (Math.hypot(cx - jogador.x, cy - jogador.y) / T > 9) motivo = 'Longe demais';
    const ruins = [];
    for (let j = y; j < y + pl.h && !motivo; j++) for (let i = x; i < x + pl.w; i++) {
      const ruim = !m.dentro(i, j) || m.defChao(i, j).solido || m.defChao(i, j).agua || m.ehBorda(i, j) || m.getObj(i, j) || m.getTeto(i, j) || this.obraEm(i, j);
      if (ruim) ruins.push([i, j]);
      if (!motivo && motivoSemBase(m, i, j)) motivo = motivoSemBase(m, i, j);
    }
    // a soleira na frente da porta também precisa estar livre
    const porta = pecasDaPlanta(pl, x, y, this.ladoPorta).find((p) => p.peca === 'porta');
    const f = foraDaPorta(porta, x, y, pl);
    if (!m.dentro(f.tx, f.ty) || m.defChao(f.tx, f.ty).solido || m.getObj(f.tx, f.ty) || m.ehBorda(f.tx, f.ty)) ruins.push([f.tx, f.ty]);
    if (!motivo && ruins.length) motivo = 'Terreno ocupado ou ruim (limpe árvores e pedras)';
    this.alvoPlanta = { x, y, ok: !motivo, motivo, ruins, porta };
  }

  colocarPlanta() {
    const a = this.alvoPlanta, pl = PLANTAS[this.planta];
    if (!a) return null;
    if (!a.ok) return a.motivo;
    this.obras.push({ planta: pl.id, x: a.x, y: a.y, lado: this.ladoPorta, pecas: pecasDaPlanta(pl, a.x, a.y, this.ladoPorta), telhado: false, pronta: false, predioId: null });
    return { ok: true, texto: `Planta riscada: ${pl.nome}. Chegue perto e aperte E para erguer.` };
  }

  obraEm(tx, ty) {
    return this.obras.find((o) => { const pl = plantaDe(o); return !o.pronta && tx >= o.x && ty >= o.y && tx < o.x + pl.w && ty < o.y + pl.h; }) ?? null;
  }

  // obra inacabada perto do jogador (até 2,5 tiles da borda)
  obraPerto(jogador) {
    const T = CONFIG.TILE;
    for (const o of this.obras) {
      if (o.pronta) continue;
      const pl = plantaDe(o);
      const dx = Math.max(o.x * T - jogador.x, 0, jogador.x - (o.x + pl.w) * T), dy = Math.max(o.y * T - jogador.y, 0, jogador.y - (o.y + pl.h) * T);
      if (Math.hypot(dx, dy) < 2.5 * T) return o;
    }
    return null;
  }

  faltando(o) { return o.pecas.filter((p) => !p.feita).length + (o.telhado ? 0 : 1); }

  // custo do próximo passo (peça mais perto do jogador, ou o telhado)
  proximoPasso(o, jogador, bonus) {
    const T = CONFIG.TILE, m = this.mundo;
    const livres = o.pecas.filter((p) => !p.feita);
    if (!livres.length) return { telhado: true, nome: 'Telhado', custo: custoReal({ custo: plantaDe(o).custoTelhado }, bonus) };
    // a mais perto, sem ficar em cima de você nem de outra coisa
    let melhor = null, md = Infinity, bloqueada = null, emCima = null;
    for (const p of livres) {
      const cx = (p.tx + 0.5) * T, cy = (p.ty + 0.5) * T;
      if (Math.abs(cx - jogador.x) < T * 0.5 + jogador.raio && Math.abs(cy - jogador.y) < T * 0.5 + jogador.raio) { emCima = p; continue; }
      if (m.getObj(p.tx, p.ty)) { bloqueada = p; continue; }
      const d = Math.hypot(cx - jogador.x, cy - jogador.y);
      if (d < md) { md = d; melhor = p; }
    }
    if (!melhor) return { erro: bloqueada ? 'Tem algo no caminho da parede' : `Saia de cima: aí vai ${emCima?.peca === 'porta' ? 'a porta' : 'uma parede'}` };
    const peca = PECAS.find((q) => q.id === melhor.peca);
    return { alvo: melhor, nome: peca.nome, custo: descontoPlanta(custoReal(peca, bonus)), peca };
  }

  // ergue o passo calculado (gasta o material); devolve true quando a casa ficou pronta
  erguer(o, passo, inv, jogo) {
    gastar(inv, passo.custo);
    const m = this.mundo;
    if (passo.telhado) { o.telhado = true; o.pronta = true; this.terminar(o, jogo); return true; }
    const p = passo.alvo;
    m.setObj(p.tx, p.ty, passo.peca.obj);
    m.construido.add(p.ty * m.largura + p.tx);
    p.feita = true;
    return false;
  }

  // casa pronta: vira prédio (teto, piso, porta), e a base se não houver
  terminar(o, jogo) {
    const m = this.mundo, pl = plantaDe(o);
    const id = m.predios.length;
    const porta = o.pecas.find((p) => p.peca === 'porta');
    const registro = {
      id, x: o.x, y: o.y, w: pl.w, h: pl.h,
      interior: { x: o.x + 1, y: o.y + 1, w: pl.w - 2, h: pl.h - 2 },
      telhado: pl.telhado, tipo: 'casa', nome: o.nome ?? (jogo ? `Casa de ${jogo.personagem.nome}` : 'Casa'), alfaTelhado: 1, doJogador: true,
      portas: [{ tx: porta.tx, ty: porta.ty, fora: foraDaPorta(porta, o.x, o.y, pl) }],
    };
    m.predios.push(registro);
    o.predioId = id; o.nome = registro.nome;
    for (let j = o.y + 1; j < o.y + pl.h - 1; j++) for (let i = o.x + 1; i < o.x + pl.w - 1; i++) { m.setChao(i, j, pl.piso); m.setTeto(i, j, id + 1); }
    m.setChao(porta.tx, porta.ty, pl.piso); m.setTeto(porta.tx, porta.ty, id + 1);
    if (jogo && !jogo.base) { registro.dono = 'jogador'; jogo.base = { predio: registro, nome: registro.nome }; }
    return registro;
  }

  // ---------- save ----------
  paraSalvar() { return { modo: this.modo, obras: this.obras.map((o) => ({ ...o, pecas: o.pecas.map((p) => [p.tx, p.ty, p.peca, p.feita ? 1 : 0]) })) }; }
  carregar(d, jogo) {
    if (!d) return;
    this.modo = d.modo ?? 'livre';
    this.obras = (d.obras ?? []).map((o) => ({ ...o, pecas: o.pecas.map(([tx, ty, peca, f]) => ({ tx, ty, peca, feita: !!f })) }));
    // casas prontas voltam a ser prédios, na mesma ordem (o id do prédio da base bate)
    for (const o of this.obras) if (o.pronta) this.terminar(o, null);
    void jogo;
  }

  // Atualiza o alvo sob o mouse
  mirar(jogador, mira) {
    const T = CONFIG.TILE, m = this.mundo;
    const tx = Math.floor(mira.x / T), ty = Math.floor(mira.y / T);
    let motivo = null;
    const dist = Math.hypot((tx + 0.5) * T - jogador.x, (ty + 0.5) * T - jogador.y) / T;
    if (dist > 3.2) motivo = 'Longe demais';
    else if (!m.dentro(tx, ty) || m.defChao(tx, ty).solido || m.defChao(tx, ty).agua || m.ehBorda(tx, ty)) motivo = 'Terreno ruim';
    else if (m.getObj(tx, ty)) motivo = 'Já tem algo aqui';
    else if (m.getTeto(tx, ty) && PECAS[this.peca].obj !== OBJ.BAU && PECAS[this.peca].obj !== OBJ.SACO_DORMIR && PECAS[this.peca].obj !== OBJ.FOGUEIRA) motivo = 'Dentro de prédio';
    else motivo = motivoSemBase(m, tx, ty);
    // não constrói em cima de si mesmo
    if (!motivo) {
      const cx = (tx + 0.5) * T, cy = (ty + 0.5) * T;
      if (Math.abs(cx - jogador.x) < T * 0.5 + jogador.raio && Math.abs(cy - jogador.y) < T * 0.5 + jogador.raio && PECAS[this.peca].obj !== OBJ.SACO_DORMIR) motivo = 'Você está no caminho';
    }
    this.alvo = { tx, ty, ok: !motivo, motivo };
  }

  // Constrói no alvo. Retorna a mensagem.
  construir(inv, bonus) {
    const a = this.alvo, peca = PECAS[this.peca];
    if (!a) return null;
    if (!a.ok) return a.motivo;
    const custo = custoReal(peca, bonus);
    if (!temMaterial(inv, custo)) return 'Falta material: ' + Object.entries(custo).map(([k, v]) => `${v} ${k}`).join(', ');
    gastar(inv, custo);
    this.mundo.setObj(a.tx, a.ty, peca.obj);
    this.mundo.construido.add(a.ty * this.mundo.largura + a.tx);
    if (peca.obj === OBJ.BAU) this.mundo.conteineres.set(a.ty * this.mundo.largura + a.tx, { inv: null, vazio: true });
    return { ok: true, texto: peca.nome + ' construída' };
  }

  // Desmonta uma peça sua no alvo (metade do material de volta)
  desmontar(inv) {
    const a = this.alvo, m = this.mundo;
    if (!a) return null;
    const k = a.ty * m.largura + a.tx;
    if (!m.construido.has(k)) return 'Só dá para desmontar o que você construiu';
    const o = m.getObj(a.tx, a.ty);
    const peca = PECAS.find((p) => p.obj === o || (p.id === 'porta' && o === OBJ.PORTA_ABERTA));
    const c = m.conteineres.get(k);
    if (c?.inv && !c.inv.vazio()) return 'Esvazie o baú antes';
    m.setObj(a.tx, a.ty, OBJ.NADA);
    m.construido.delete(k);
    m.conteineres.delete(k);
    if (peca) for (const [id, v] of Object.entries(peca.custo)) inv.adicionar(id, Math.floor(v / 2));
    return 'Desmontado';
  }
}

// É contêiner? (objeto com "conteiner" na definição)
export const tipoConteiner = (o) => (o ? DEF_OBJ[o]?.conteiner ?? null : null);

export function plantaDe(o) { return PLANTAS.find((p) => p.id === o.planta) ?? PLANTAS[0]; }
function foraDaPorta(porta, x, y, pl) {
  if (porta.ty === y) return { tx: porta.tx, ty: porta.ty - 1 };
  if (porta.ty === y + pl.h - 1) return { tx: porta.tx, ty: porta.ty + 1 };
  if (porta.tx === x) return { tx: porta.tx - 1, ty: porta.ty };
  return { tx: porta.tx + 1, ty: porta.ty };
}

// Com planta, as peças saem 25% mais baratas (o corte é planejado: sobra menos)
export function descontoPlanta(c) {
  const r = {};
  for (const [k, v] of Object.entries(c)) r[k] = Math.max(1, Math.ceil(v * 0.75));
  return r;
}
