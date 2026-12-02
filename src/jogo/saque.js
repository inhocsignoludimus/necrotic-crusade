// =====================================================================
// SAQUE: o que se acha dentro de cada contêiner.
// Depende do TIPO DE LUGAR (fazenda dá comida, capela dá ataduras e velas,
// castelo dá armas raras...) e do TIPO DE CONTÊINER (barril dá bebida,
// suporte de armas dá armas...). O conteúdo é gerado na primeira vez que
// o contêiner é aberto, com uma semente fixa por posição.
// Lugares abandonados (ruína, cidade caída) dão mais coisa.
// =====================================================================
import { criarRNG, hash2 } from '../util.js';
import { Inventario } from './inventario.js';
import { GRUPOS_SAQUE_LENDARIO, PESO_LENDARIO_POR_LUGAR, CONTEINER_LENDARIO } from './lendarios.js';

// Grupos de itens com peso de sorteio [id, peso, qtdMin, qtdMax]
const G = {
  comida: [['maca', 4, 1, 3], ['pao', 4, 1, 2], ['queijo', 2, 1, 1], ['carne_seca', 3, 1, 3], ['frutas', 2, 2, 5], ['feijao', 2, 1, 1], ['pao_azimo', 2, 1, 2], ['peixe_salgado', 1, 1, 2], ['carne_assada', 0.5, 1, 1], ['carne_crua', 1.5, 1, 2], ['peixe_cru', 1, 1, 2]],
  bebida: [['cantil', 2, 1, 1], ['agua_suja', 3, 1, 1], ['garrafa_vazia', 3, 1, 2], ['vinho', 1.5, 1, 1], ['cerveja', 2, 1, 2], ['cantil_vazio', 1, 1, 1]],
  medico: [['atadura', 5, 1, 3], ['atadura_limpa', 2, 1, 2], ['unguento', 1.5, 1, 1], ['kit_socorro', 0.4, 1, 1]],
  luz: [['vela', 5, 1, 4], ['lanterna', 0.6, 1, 1]],
  material: [['pregos', 3, 3, 12], ['pano', 3, 1, 3], ['couro', 1, 1, 2], ['sucata', 2, 1, 3], ['tabuas', 2, 2, 5], ['madeira', 1, 1, 3]],
  municao: [['flechas', 3, 4, 12], ['virotes', 2, 3, 8]],
  arma_comum: [['arma_faca', 3, 1, 1], ['arma_porrete', 3, 1, 1], ['arma_adaga', 2, 1, 1], ['arma_machado', 2, 1, 1], ['arma_forcado', 2, 1, 1], ['arma_foice', 1.5, 1, 1], ['arma_lanca', 1.5, 1, 1]],
  arma_incomum: [['arma_espada', 3, 1, 1], ['arma_maca', 2, 1, 1], ['arma_arco', 2, 1, 1], ['arma_lanca', 2, 1, 1], ['arma_machado', 2, 1, 1]],
  arma_rara: [['arma_falcata', 2, 1, 1], ['arma_espada_longa', 2, 1, 1], ['arma_mangual', 1.5, 1, 1], ['arma_machado_guerra', 1.5, 1, 1], ['arma_martelo', 1.5, 1, 1], ['arma_alabarda', 1, 1, 1], ['arma_arco_longo', 1, 1, 1], ['arma_besta', 1.5, 1, 1], ['arma_besta_pesada', 0.6, 1, 1]],
  escudo: [['escudo_madeira', 4, 1, 1], ['escudo_broquel', 2, 1, 1], ['escudo_redondo', 2, 1, 1], ['escudo_heraldico', 1, 1, 1], ['escudo_amendoado', 0.6, 1, 1]],
  valor: [['moedas', 5, 3, 25], ['cruz_peregrino', 1, 1, 1]],
  rito: [['agua_benta', 3, 1, 2], ['incenso', 3, 1, 2], ['reliquia', 0.3, 1, 1]],
  oasis: [['tamaras', 4, 2, 5], ['figos', 3, 2, 4], ['cantil', 3, 1, 1], ['pao_azimo', 2, 1, 2]],
};

// Peso de cada grupo por tipo de lugar
const POR_LUGAR = {
  aldeia:   { comida: 5, bebida: 3, material: 3, luz: 1.5, medico: 1, arma_comum: 1.2, valor: 0.8 },
  fazenda:  { comida: 7, bebida: 3, material: 3, arma_comum: 1.5, luz: 0.5 },
  vila:     { comida: 4, bebida: 3, material: 2, medico: 1.5, arma_comum: 1.5, municao: 1, valor: 1 },
  capela:   { medico: 5, luz: 5, bebida: 1.5, comida: 1, rito: 2.5, valor: 1 },
  igreja:   { medico: 5, luz: 5, bebida: 2, comida: 1, rito: 3, valor: 1.5 },
  mosteiro: { medico: 4, luz: 4, comida: 3, bebida: 3, rito: 3, valor: 1 },
  castelo:  { arma_incomum: 3, arma_rara: 2.5, escudo: 2.5, municao: 2.5, comida: 1.5, medico: 1.5, valor: 1.5 },
  torre:    { arma_comum: 2, arma_incomum: 2, municao: 3, escudo: 1.5, comida: 1.5, bebida: 1 },
  oasis:    { oasis: 6, bebida: 2, medico: 1, valor: 1 },
  ruina:    { comida: 4, bebida: 3, material: 3, medico: 2, luz: 1.5, arma_comum: 2, arma_incomum: 1, municao: 1, valor: 2 },
  cidade_caida: { comida: 3, bebida: 3, medico: 3, material: 2, arma_incomum: 2.5, arma_rara: 1, escudo: 1.5, municao: 1.5, valor: 3, rito: 1 },
  outro:    { comida: 3, bebida: 2, material: 2, medico: 1, arma_comum: 1 },
};

// O contêiner restringe os grupos possíveis
const POR_CONTEINER = {
  barril:     ['bebida', 'comida', 'oasis'],
  caixote:    ['comida', 'material', 'municao', 'oasis'],
  prateleira: ['comida', 'bebida', 'luz', 'oasis'],
  armario:    ['medico', 'material', 'luz', 'valor', 'rito'],
  estante:    ['luz', 'medico', 'valor', 'rito'],
  bau:        null, // qualquer
  cama:       ['valor', 'medico', 'arma_comum'],
  arsenal:    ['arma_comum', 'arma_incomum', 'arma_rara', 'escudo', 'municao'],
  barraca:    ['comida', 'bebida', 'oasis', 'valor'],
};

// Lendários: grupos pequenos por lugar (raros) e contêineres que podem guardá-los
Object.assign(G, GRUPOS_SAQUE_LENDARIO);
for (const [l, p] of Object.entries(PESO_LENDARIO_POR_LUGAR)) Object.assign(POR_LUGAR[l] ?? {}, p);
for (const [c, g] of Object.entries(CONTEINER_LENDARIO)) POR_CONTEINER[c]?.push(...g);

// Tamanho da grade de cada contêiner (largura × altura em células)
const GRADES = {
  bau: { largura: 8, altura: 5 }, barril: { largura: 4, altura: 4 }, caixote: { largura: 6, altura: 4 },
  armario: { largura: 6, altura: 5 }, estante: { largura: 6, altura: 3 }, prateleira: { largura: 6, altura: 3 },
  cama: { largura: 4, altura: 3 }, arsenal: { largura: 8, altura: 6 }, barraca: { largura: 6, altura: 4 },
};

function sortear(rng, lista) {
  const total = lista.reduce((s, x) => s + x[1], 0);
  let r = rng() * total;
  for (const x of lista) { r -= x[1]; if (r <= 0) return x; }
  return lista[lista.length - 1];
}

// Gera o conteúdo de um contêiner
export function gerarSaque(tipoConteiner, tipoLugar, tx, ty, semente) {
  const rng = criarRNG((hash2(tx, ty, semente) * 4294967296) >>> 0);
  const inv = new Inventario(GRADES[tipoConteiner] ?? { largura: 6, altura: 4 });
  const pesos = POR_LUGAR[tipoLugar] ?? POR_LUGAR.outro;
  const permitidos = POR_CONTEINER[tipoConteiner];
  let grupos = Object.entries(pesos).filter(([g]) => !permitidos || permitidos.includes(g));
  // o arsenal sempre tem armas, mesmo fora do castelo
  if (tipoConteiner === 'arsenal' && !grupos.some(([g]) => g.startsWith('arma'))) grupos = [['arma_comum', 3], ['municao', 1]];
  if (!grupos.length) return inv;
  const farto = tipoLugar === 'ruina' || tipoLugar === 'cidade_caida';
  const chanceVazio = tipoConteiner === 'cama' ? 0.6 : farto ? 0.12 : 0.3;
  if (rng() < chanceVazio) return inv;
  const n = 1 + Math.floor(rng() * (farto ? 4 : 3));
  for (let k = 0; k < n; k++) {
    const [grupo] = sortear(rng, grupos);
    const [id, , qmin, qmax] = sortear(rng, G[grupo]);
    inv.adicionar(id, qmin + Math.floor(rng() * (qmax - qmin + 1)));
  }
  return inv;
}

// Sorteia um item solto (para montes de saque no chão das ruínas)
export function itemSolto(rng, tipoLugar) {
  const pesos = POR_LUGAR[tipoLugar] ?? POR_LUGAR.outro;
  const [grupo] = sortear(rng, Object.entries(pesos));
  const [id, , qmin, qmax] = sortear(rng, G[grupo]);
  return { id, qtd: qmin + Math.floor(rng() * (qmax - qmin + 1)) };
}
