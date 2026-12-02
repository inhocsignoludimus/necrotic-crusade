// =====================================================================
// COMÉRCIO (Etapa 4)
// Mercadores nas bancas do Burgo de Santa Cruz e o irmão do mosteiro.
// A loja abre como um contêiner: arrastar da loja para a mochila COMPRA,
// da mochila para a loja VENDE (moedas entram e saem da mochila).
// O estoque muda a cada dia. Preços em moedas, sem números de dano.
//   Barganha: compra mais barato e vende mais caro.
//   Esmola: moedas dadas ao irmão do mosteiro (soltar moedas na loja dele)
//           contam para o nó; com ele, monges e o Burgo vendem mais barato.
// =====================================================================
import { ITENS } from './itens.js';
import { ARMADURAS } from './armaduras.js';
import { ARMAS, ESCUDOS } from './armas.js';
import { Inventario } from './inventario.js';
import { criarRNG } from '../util.js';

// Preço base (o que um mercador cobra sem desconto)
const PRECO = {
  pao: 2, pao_azimo: 2, maca: 1, frutas: 1, queijo: 4, carne_seca: 4, carne_assada: 4, feijao: 2, tamaras: 2, figos: 2, peixe_salgado: 3,
  cantil: 4, agua: 1, vinho: 5, cerveja: 3, garrafa_vazia: 1, cantil_vazio: 3,
  atadura: 3, atadura_limpa: 5, unguento: 8, kit_socorro: 18,
  vela: 1, lanterna: 14, madeira: 1, tabuas: 2, pedra: 1, pregos: 1, pano: 2, couro: 4,
  flechas: 1, virotes: 2, agua_benta: 6, incenso: 5, reliquia: 60,
};
const POR_RARIDADE = { comum: 14, incomum: 32, rara: 70 };

export function precoBase(id) {
  if (PRECO[id] != null) return PRECO[id];
  const d = ITENS[id];
  if (!d) return 1;
  if (d.tipo === 'arma' || d.tipo === 'escudo') {
    const r = d.tipo === 'arma' ? ARMAS[d.arma]?.raridade : ESCUDOS[d.escudo]?.raridade;
    return POR_RARIDADE[r] ?? 14;
  }
  if (d.tipo === 'armadura') { const a = ARMADURAS[id]; return a.lendario ? 400 : Math.max(4, Math.round(a.protecao * 180 + a.calor * 3)); }
  if (d.tipo === 'valor') return id === 'moedas' ? 1 : 25;
  return 2;
}

// O que cada mercador costuma ter: [id, quantidade mínima, máxima, chance]
export const LOJAS = {
  vendeiro: { nome: 'Vendeiro', sprite: 'pers_trader_1', estoque: [['pao', 2, 6, 1], ['queijo', 1, 3, 0.8], ['carne_seca', 1, 4, 0.9], ['maca', 2, 6, 0.9], ['cantil', 1, 2, 0.7], ['vinho', 1, 2, 0.6], ['cerveja', 1, 3, 0.6], ['vela', 2, 6, 1], ['lanterna', 1, 1, 0.35], ['pano', 2, 5, 0.7]] },
  armeiro: { nome: 'Armeiro', sprite: 'pers_guard_2', estoque: [['arma_porrete', 1, 1, 0.8], ['arma_faca', 1, 1, 0.7], ['arma_machado', 1, 1, 0.7], ['arma_lanca', 1, 1, 0.6], ['arma_espada', 1, 1, 0.5], ['arma_maca', 1, 1, 0.35], ['escudo_madeira', 1, 1, 0.8], ['escudo_redondo', 1, 1, 0.35], ['arma_falcata', 1, 1, 0.12]] },
  armadureiro: { nome: 'Armadureiro', sprite: 'pers_trader_2', estoque: [['gibao', 1, 1, 0.8], ['capuz', 1, 1, 0.8], ['luvas', 1, 1, 0.8], ['botas', 1, 1, 0.9], ['calcas_couro', 1, 1, 0.7], ['capa_la', 1, 1, 0.6], ['elmo_nasal', 1, 1, 0.45], ['cota_malha', 1, 1, 0.25], ['calcas_malha', 1, 1, 0.3]] },
  flecheiro: { nome: 'Flecheiro', sprite: 'pers_citizen_2', estoque: [['flechas', 10, 30, 1], ['virotes', 6, 20, 0.8], ['arma_arco', 1, 1, 0.6], ['arma_besta', 1, 1, 0.25], ['arma_arco_longo', 1, 1, 0.15], ['madeira', 4, 10, 0.7], ['pregos', 6, 16, 0.8]] },
  boticario: { nome: 'Boticário', sprite: 'pers_trader_3', estoque: [['atadura', 2, 6, 1], ['atadura_limpa', 1, 4, 0.8], ['unguento', 1, 2, 0.7], ['kit_socorro', 1, 1, 0.4], ['agua', 2, 4, 0.9], ['figos', 1, 4, 0.5]] },
  irmao: { nome: 'Irmão Gualter', sprite: 'pers_priest_2', estoque: [['agua_benta', 1, 4, 1], ['incenso', 1, 4, 0.9], ['vela', 3, 8, 1], ['atadura_limpa', 1, 3, 0.8], ['pao_azimo', 2, 5, 0.9], ['vinho', 1, 2, 0.6], ['reliquia', 1, 1, 0.08]], esmola: true },
};
export const ORDEM_BURGO = ['vendeiro', 'armeiro', 'armadureiro', 'flecheiro', 'boticario'];

// Estoque do dia (sorteado pela loja + dia: o mesmo dia dá o mesmo estoque)
export function abastecer(idLoja, dia, semente) {
  const L = LOJAS[idLoja];
  const rng = criarRNG(semente * 31 + dia * 977 + idLoja.length * 13);
  const inv = new Inventario({ largura: 8, altura: 6 });
  for (const [id, a, b, p] of L.estoque) if (ITENS[id] && rng() < p) inv.adicionar(id, a + Math.floor(rng() * (b - a + 1)));
  return inv;
}

// Preço de compra e de venda para este jogador (Barganha, Esmola)
export function precoCompra(jogo, id, loja) {
  const h = jogo.habilidades;
  let k = 1 - 0.06 * h.nivel('barganha');
  if (loja && (loja === 'irmao' || ORDEM_BURGO.includes(loja))) k *= (1 - 0.05 * h.nivel('esmola')) * (jogo.faccao?.bonusPreco(loja) ?? 1);
  return Math.max(1, Math.round(precoBase(id) * k));
}
export function precoVenda(jogo, id) {
  const h = jogo.habilidades;
  return Math.max(id === 'moedas' ? 0 : 1, Math.floor(precoBase(id) * 0.4 * (1 + 0.1 * h.nivel('barganha'))));
}
