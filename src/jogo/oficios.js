// =====================================================================
// OFÍCIOS (Etapa 5): receitas da aba Ofícios do inventário.
// Cada receita pede materiais, às vezes um nó da árvore e às vezes um
// lugar de trabalho por perto:
//   mao ...... em qualquer lugar
//   fogo ..... fogueira ou lareira a até 2 tiles
//   bigorna .. bigorna a até 2 tiles (castelos, vilas) — a forja
// O tempo de fazer vira uma "ação em andamento" (andar cancela).
// =====================================================================
import { CONFIG } from '../config.js';
import { OBJ } from '../mundo/tiles.js';
import { ITENS } from './itens.js';
import { NOS } from './habilidades.js';

export const ESTACOES = {
  mao: { nome: 'à mão' },
  fogo: { nome: 'no fogo', objs: [OBJ.FOGUEIRA, OBJ.LAREIRA] },
  bigorna: { nome: 'na bigorna', objs: [OBJ.BIGORNA] },
};

// faz: [id, qtd] · usa: { id: qtd } · no: [nó, nível mínimo] · evento: para a árvore
export const RECEITAS = [
  { id: 'atadura', nome: 'Atadura', faz: ['atadura', 2], usa: { pano: 1 }, estacao: 'mao', tempo: 1.5 },
  { id: 'atadura_limpa', nome: 'Atadura limpa', faz: ['atadura_limpa', 1], usa: { atadura: 1, agua: 1 }, estacao: 'fogo', tempo: 2, desc: 'Ferve a atadura: não infecciona.' },
  { id: 'tabuas', nome: 'Tábuas', faz: ['tabuas', 2], usa: { madeira: 2 }, estacao: 'mao', tempo: 2, no: ['carpintaria', 1], evento: 'peca_madeira' },
  { id: 'flechas', nome: 'Flechas', faz: ['flechas', 6], usa: { madeira: 1, pedra: 1 }, estacao: 'mao', tempo: 2.5, no: ['flecheiro', 1], evento: 'flecha_feita' },
  { id: 'virotes', nome: 'Virotes', faz: ['virotes', 5], usa: { madeira: 1, pregos: 2 }, estacao: 'mao', tempo: 2.5, no: ['flecheiro', 1], evento: 'flecha_feita' },
  { id: 'flechas_ferro', nome: 'Flechas de ponta de ferro', faz: ['flechas', 10], usa: { madeira: 1, sucata: 1 }, estacao: 'bigorna', tempo: 3, no: ['flecheiro', 2], evento: 'flecha_feita' },
  { id: 'pregos', nome: 'Pregos', faz: ['pregos', 8], usa: { sucata: 1 }, estacao: 'bigorna', tempo: 2, no: ['ferraria', 1], evento: 'peca_forjada' },
  { id: 'faca', nome: 'Faca', faz: ['arma_faca', 1], usa: { sucata: 1, madeira: 1 }, estacao: 'bigorna', tempo: 3, no: ['ferraria', 1], evento: 'peca_forjada' },
  { id: 'machado', nome: 'Machado', faz: ['arma_machado', 1], usa: { sucata: 2, madeira: 1 }, estacao: 'bigorna', tempo: 4, no: ['ferraria', 1], evento: 'peca_forjada' },
  { id: 'maca', nome: 'Maça', faz: ['arma_maca', 1], usa: { sucata: 3, madeira: 1 }, estacao: 'bigorna', tempo: 4, no: ['ferraria', 2], evento: 'peca_forjada' },
  { id: 'lanca', nome: 'Lança', faz: ['arma_lanca', 1], usa: { sucata: 1, madeira: 2 }, estacao: 'bigorna', tempo: 3, no: ['ferraria', 1], evento: 'peca_forjada' },
  { id: 'espada', nome: 'Espada', faz: ['arma_espada', 1], usa: { sucata: 4, couro: 1 }, estacao: 'bigorna', tempo: 5, no: ['ferraria', 3], evento: 'peca_forjada' },
  { id: 'escudo', nome: 'Escudo de madeira', faz: ['escudo_madeira', 1], usa: { madeira: 4, couro: 1, pregos: 4 }, estacao: 'mao', tempo: 4, no: ['armeiro', 1] },
  { id: 'gibao', nome: 'Gibão acolchoado', faz: ['gibao', 1], usa: { pano: 4, couro: 1 }, estacao: 'mao', tempo: 4, no: ['armeiro', 1] },
  { id: 'cota', nome: 'Cota de malha', faz: ['cota_malha', 1], usa: { sucata: 8, couro: 2 }, estacao: 'bigorna', tempo: 8, no: ['armeiro', 1] },
  { id: 'reparo', nome: 'Afiar a arma da mão', faz: null, usa: { pedra: 1 }, estacao: 'mao', tempo: 3, no: ['afiar_reparar', 1], evento: 'arma_reparada', desc: 'Lâmina afiada: +15% de dano por um dia.' },
];

// Onde o jogador está: quais estações há por perto
export function estacoesPerto(jogo) {
  const { mundo: m, jogador: j } = jogo, r = new Set(['mao']);
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const o = m.getObj(j.tx + dx, j.ty + dy);
    for (const [id, e] of Object.entries(ESTACOES)) if (e.objs?.includes(o)) r.add(id);
  }
  return r;
}

const contar = (inv, id) => (id === 'madeira' ? inv.contar('madeira') + inv.contar('tabuas') : inv.contar(id));

// Por que não dá para fazer (ou null se dá)
export function motivoReceita(jogo, rec, estacoes = estacoesPerto(jogo)) {
  if (rec.no && jogo.habilidades.nivel(rec.no[0]) < rec.no[1]) return `Precisa de ${nomeNo(jogo, rec.no[0])}${rec.no[1] > 1 ? ' nível ' + rec.no[1] : ''}`;
  if (!estacoes.has(rec.estacao)) return `Precisa estar ${ESTACOES[rec.estacao].nome}`;
  for (const [id, q] of Object.entries(rec.usa)) if (contar(jogo.inventario, id) < q) return `Falta ${ITENS[id].nome.toLowerCase()}`;
  if (rec.id === 'reparo' && jogo.jogador.defArma.tipo !== 'corpo') return 'Precisa de uma arma de corpo a corpo na mão';
  return null;
}
const nomeNo = (jogo, id) => NOS[id]?.nome ?? id;

export function fazerReceita(jogo, rec) {
  const inv = jogo.inventario;
  for (const [id, q] of Object.entries(rec.usa)) {
    if (id === 'madeira') { const t = inv.remover('tabuas', q); inv.remover('madeira', q - t); }
    else inv.remover(id, q);
  }
  if (rec.id === 'reparo') { jogo.afiadaAte = jogo.tempo + 1440; jogo.hud.avisar('Lâmina afiada: corta mais fundo por um dia.'); }
  else {
    const [id, q] = rec.faz;
    const n = inv.adicionar(id, q);
    if (n < q) jogo.largarNoChao(id, q - n, jogo.jogador.x, jogo.jogador.y);
    jogo.hud.avisar(`Fez: ${rec.nome}${q > 1 ? ' ×' + q : ''}`);
  }
  if (rec.evento) for (const a of jogo.habilidades.registrar(rec.evento)) jogo.hud.avisar(a);
}

export const T_OFICIO = CONFIG.TILE;
