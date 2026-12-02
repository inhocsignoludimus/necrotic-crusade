// =====================================================================
// CATÁLOGO DE ITENS
// Cada item: nome, icone (arquivo em assets/sprites/icones), peso (kg),
// pilha (quantos cabem num espaço), tipo e, para consumíveis, efeitos.
//
// tipo: comida | bebida | medico | luz | material | municao | arma | escudo | armadura | valor | rito
// efeitos: { fome, sede, vida, folego, cansaco, paraSangue, doenca }
//   (valores somados aos atributos do jogador, de 0 a 100)
// vira: item que sobra depois de usar (garrafa vazia...)
// =====================================================================
import { ARMAS, ESCUDOS } from './armas.js';
import { ARMADURAS, FORMAS_ARMADURA, SETS } from './armaduras.js';

export const ITENS = {
  // ---------- comida ----------
  maca:         { nome: 'Maçã', icone: 'apple', peso: 0.2, pilha: 8, tipo: 'comida', efeitos: { fome: 10, sede: 4 }, desc: 'Um pouco murcha, mas comível.' },
  pao:          { nome: 'Pão', icone: 'bread', peso: 0.4, pilha: 5, tipo: 'comida', efeitos: { fome: 25 }, desc: 'Pão de centeio duro.' },
  pao_azimo:    { nome: 'Pão ázimo', icone: 'flatbread', peso: 0.3, pilha: 5, tipo: 'comida', efeitos: { fome: 18 }, desc: 'Fino e seco. Dura muito.' },
  queijo:       { nome: 'Queijo', icone: 'cheese', peso: 0.5, pilha: 4, tipo: 'comida', efeitos: { fome: 30 }, desc: 'Queijo curado da serra.' },
  carne_seca:   { nome: 'Carne seca', icone: 'dried_meat', peso: 0.3, pilha: 6, tipo: 'comida', efeitos: { fome: 28, sede: -6 }, desc: 'Salgada. Dá sede.' },
  carne_crua:   { nome: 'Carne crua', icone: 'meat_raw', peso: 0.5, pilha: 4, tipo: 'comida', efeitos: { fome: 10, doenca: 0.5 }, cozinha: 'carne_assada', desc: 'Melhor assar numa fogueira (E na fogueira).' },
  carne_assada: { nome: 'Carne assada', icone: 'roasted_meat', peso: 0.5, pilha: 3, tipo: 'comida', efeitos: { fome: 40, vida: 3 }, cozido: true, desc: 'Ainda morna.' },
  peixe_cru:    { nome: 'Peixe cru', icone: 'fish_raw', peso: 0.4, pilha: 4, tipo: 'comida', efeitos: { fome: 8, doenca: 0.4 }, cozinha: 'peixe_assado', desc: 'Asse numa fogueira.' },
  peixe_assado: { nome: 'Peixe assado', icone: 'fish_cooked', peso: 0.3, pilha: 4, tipo: 'comida', efeitos: { fome: 30 }, cozido: true, desc: 'Peixe na brasa.' },
  peixe_salgado:{ nome: 'Peixe salgado', icone: 'cooked_fish', peso: 0.4, pilha: 4, tipo: 'comida', efeitos: { fome: 24, sede: -5 }, desc: 'Do mercado da costa.' },
  frutas:       { nome: 'Frutas silvestres', icone: 'berries', peso: 0.1, pilha: 10, tipo: 'comida', efeitos: { fome: 6, sede: 5 }, desc: 'Amoras do mato.' },
  feijao:       { nome: 'Feijão cozido', icone: 'beans', peso: 0.5, pilha: 4, tipo: 'comida', efeitos: { fome: 30 }, desc: 'Numa tigela de barro.' },
  tamaras:      { nome: 'Tâmaras', icone: 'dates', peso: 0.2, pilha: 8, tipo: 'comida', efeitos: { fome: 12, sede: 3 }, desc: 'Doces, do oásis.' },
  figos:        { nome: 'Figos secos', icone: 'figs', peso: 0.2, pilha: 8, tipo: 'comida', efeitos: { fome: 12 }, desc: 'Figos secos ao sol.' },

  // ---------- bebida ----------
  cantil:       { nome: 'Cantil de água', icone: 'water_flask', peso: 1.0, pilha: 1, tipo: 'bebida', efeitos: { sede: 45 }, vira: 'cantil_vazio', desc: 'Água limpa.' },
  cantil_vazio: { nome: 'Cantil vazio', icone: 'water_flask', peso: 0.3, pilha: 1, tipo: 'recipiente', enche: 'cantil_sujo', desc: 'Encha num rio ou poço (E perto da água).' },
  cantil_sujo:  { nome: 'Cantil de água do rio', icone: 'dirty_water', peso: 1.0, pilha: 1, tipo: 'bebida', efeitos: { sede: 40, doenca: 0.35 }, vira: 'cantil_vazio', desc: 'Água do rio. Pode fazer mal.' },
  garrafa_vazia:{ nome: 'Garrafa vazia', icone: 'empty_bottle', peso: 0.2, pilha: 3, tipo: 'recipiente', enche: 'agua_suja', desc: 'Encha num rio ou poço.' },
  agua:         { nome: 'Garrafa de água', icone: 'water', peso: 0.7, pilha: 3, tipo: 'bebida', efeitos: { sede: 30 }, vira: 'garrafa_vazia', desc: 'Água limpa de poço.' },
  agua_suja:    { nome: 'Garrafa de água do rio', icone: 'dirty_water', peso: 0.7, pilha: 3, tipo: 'bebida', efeitos: { sede: 25, doenca: 0.35 }, vira: 'garrafa_vazia', desc: 'Água turva.' },
  vinho:        { nome: 'Vinho', icone: 'wine', peso: 0.8, pilha: 3, tipo: 'bebida', efeitos: { sede: 15, cansaco: -10, vida: 2 }, vira: 'garrafa_vazia', desc: 'Vinho de missa.' },
  cerveja:      { nome: 'Cerveja', icone: 'ale', peso: 0.8, pilha: 3, tipo: 'bebida', efeitos: { sede: 22, fome: 5 }, desc: 'Cerveja rala de aldeia.' },

  // ---------- médico ----------
  atadura:      { nome: 'Atadura', icone: 'bandage', peso: 0.1, pilha: 6, tipo: 'medico', efeitos: { paraSangue: true, vida: 4 }, desc: 'Para o sangramento.' },
  atadura_limpa:{ nome: 'Atadura limpa', icone: 'greater_bandage', peso: 0.1, pilha: 6, tipo: 'medico', efeitos: { paraSangue: true, vida: 12 }, desc: 'Linho fervido. Para o sangramento e cura um pouco.' },
  kit_socorro:  { nome: 'Bolsa de barbeiro', icone: 'firstaid', peso: 0.8, pilha: 1, tipo: 'medico', efeitos: { paraSangue: true, vida: 40, doenca: -1 }, desc: 'Agulha, linha, ervas e aguardente.' },
  unguento:     { nome: 'Unguento de mirra', icone: 'myrrh', peso: 0.2, pilha: 4, tipo: 'medico', efeitos: { vida: 15, doenca: -0.5 }, desc: 'Resina perfumada. Ajuda contra febre.' },

  // ---------- luz ----------
  vela:         { nome: 'Vela', icone: 'candle', peso: 0.1, pilha: 10, tipo: 'luz', desc: 'Útil quando a noite cair.' },
  lanterna:     { nome: 'Lanterna', icone: 'lantern', peso: 1.0, pilha: 1, tipo: 'luz', desc: 'Lanterna de azeite.' },

  // ---------- materiais ----------
  madeira:      { nome: 'Madeira', icone: 'logs', peso: 1.5, pilha: 20, tipo: 'material', desc: 'Toras cortadas. Para construir.' },
  tabuas:       { nome: 'Tábuas', icone: 'planks', peso: 1.0, pilha: 20, tipo: 'material', desc: 'Vale como madeira na construção.' },
  pedra:        { nome: 'Pedra', icone: 'stone', peso: 2.0, pilha: 20, tipo: 'material', desc: 'Para paredes e fogueiras.' },
  pregos:       { nome: 'Pregos', icone: 'nails', peso: 0.1, pilha: 50, tipo: 'material', desc: 'Para portas.' },
  pano:         { nome: 'Pano', icone: 'cloth', peso: 0.2, pilha: 10, tipo: 'material', desc: 'Retalhos de linho.' },
  couro:        { nome: 'Couro', icone: 'leather_hide', peso: 0.8, pilha: 5, tipo: 'material', desc: 'Couro curtido.' },
  sucata:       { nome: 'Ferro velho', icone: 'scrap', peso: 1.0, pilha: 10, tipo: 'material', desc: 'Pregos tortos, dobradiças, cravos.' },

  // ---------- munição ----------
  flechas:      { nome: 'Flechas', icone: 'arrows', peso: 0.05, pilha: 30, tipo: 'municao', desc: 'Para arcos.' },
  virotes:      { nome: 'Virotes', icone: 'bolts', peso: 0.08, pilha: 20, tipo: 'municao', desc: 'Para bestas.' },

  // ---------- valor ----------
  moedas:       { nome: 'Moedas', icone: 'gold_coin', peso: 0.01, pilha: 200, tipo: 'valor', desc: 'Dinheiros de prata. Aceitos no Burgo.' },
  cruz_peregrino:{ nome: 'Cruz de peregrino', icone: 'pilgrim_cross', peso: 0.2, pilha: 1, tipo: 'valor', desc: 'Lembrança de Compostela.' },

  // ---------- ritos (Exorcismo) ----------
  agua_benta:   { nome: 'Água benta', icone: 'bottle', peso: 0.5, pilha: 5, tipo: 'rito', desc: 'Atirada num necrótico, queima a carne podre. (Exorcismo)' },
  incenso:      { nome: 'Incenso', icone: 'incense', peso: 0.2, pilha: 5, tipo: 'rito', desc: 'A fumaça afasta os mortos por um tempo. (Exorcismo)' },
  reliquia:     { nome: 'Relicário', icone: 'relicary', peso: 0.5, pilha: 1, tipo: 'rito', desc: 'Osso de um santo. Fortalece os ritos.' },
};

// Armas e escudos também são itens: "arma_<id>" e "escudo_<id>"
const ICONE_ARMA = {
  porrete: 'club', adaga: 'dagger', faca: 'knife', espada: 'arming_sword', espada_longa: 'longsword', falcata: 'falchion',
  maca: 'mace', mangual: 'flail', machado: 'hand_axe', machado_guerra: 'battleaxe', martelo: 'warhammer', lanca: 'spear',
  alabarda: 'halberd', foice: 'scythe', forcado: 'forcado', arco: 'shortbow', arco_longo: 'longbow', besta: 'crossbow', besta_pesada: 'heavy_crossbow',
};
for (const [id, a] of Object.entries(ARMAS)) {
  if (id === 'maos') continue;
  ITENS['arma_' + id] = { nome: a.nome, icone: a.icone ?? ICONE_ARMA[id], peso: a.peso, pilha: 1, tipo: 'arma', arma: id, lendario: !!a.lendario, feminina: a.feminina,
    desc: (a.desc ? a.desc + ' ' : '') + (a.duasMaos ? 'Arma de duas mãos.' : 'Arma de uma mão.') };
}
const ICONE_ESCUDO = { broquel: 'buckler', madeira: 'wooden_shield', redondo: 'round_shield', heraldico: 'heater_shield', amendoado: 'kite_shield' };
for (const [id, e] of Object.entries(ESCUDOS)) {
  ITENS['escudo_' + id] = { nome: e.nome, icone: e.icone ?? ICONE_ESCUDO[id], peso: e.peso, pilha: 1, tipo: 'escudo', escudo: id, lendario: !!e.lendario, desc: e.desc ?? 'Defende golpes de frente.' };
}

// Roupas e armaduras (jogo/armaduras.js): o id do item é o id da peça
for (const [id, a] of Object.entries(ARMADURAS)) {
  ITENS[id] = { nome: a.nome, icone: a.icone, peso: a.peso, pilha: 1, tipo: 'armadura', armadura: id, lendario: !!a.lendario,
    desc: ((a.desc ? a.desc + ' ' : '') + (a.set ? `Peça do conjunto "${SETS[a.set].nome}" (${SETS[a.set].pecas} peças). ${SETS[a.set].desc}${SETS[a.set].bonus ? ' ' + Object.entries(SETS[a.set].bonus).map(([n, b]) => `${n}: ${b.texto}.`).join(' ') : ''}` : (a.desc ? '' : 'Vista no boneco do inventário.'))).trim() };
}
// Achados dos necróticos e do chefe
ITENS.pagina_rito = { nome: 'Página do rito', icone: 'sp_eighth_seal', peso: 0.05, pilha: 10, tipo: 'valor', desc: 'Folha arrancada do livro do rito que levantou os mortos. Leia no Diário (Relíquias).' };
ITENS.sinete_valdemonte = { nome: 'Sinete de Valdemonte', icone: 'signet_ring', peso: 0.05, pilha: 1, tipo: 'valor', lendario: true, desc: 'O anel do último senhor de Valdemonte. Prova de que o cavaleiro caiu.' };

// ---------------------------------------------------------------------
// FORMATO NA GRADE DO INVENTÁRIO (largura × altura em células, em pé)
// O jogador pode girar com R ao arrastar. O que não estiver aqui é 1×1.
// ---------------------------------------------------------------------
const FORMAS = {
  // armas (em pé: a lâmina/ponta para cima)
  arma_faca: [1, 2], arma_adaga: [1, 2], arma_espada: [1, 3], arma_falcata: [1, 3], arma_espada_longa: [1, 4],
  arma_porrete: [1, 3], arma_maca: [1, 3], arma_mangual: [2, 3], arma_martelo: [2, 4],
  arma_machado: [2, 3], arma_machado_guerra: [2, 4],
  arma_lanca: [1, 5], arma_alabarda: [2, 5], arma_forcado: [1, 5], arma_foice: [2, 4],
  arma_arco: [2, 4], arma_arco_longo: [2, 5], arma_besta: [3, 3], arma_besta_pesada: [3, 4],
  // escudos
  escudo_broquel: [2, 2], escudo_madeira: [2, 2], escudo_redondo: [2, 2], escudo_heraldico: [2, 3], escudo_amendoado: [2, 3],
  // bebida e recipientes
  cantil: [1, 2], cantil_vazio: [1, 2], cantil_sujo: [1, 2], garrafa_vazia: [1, 2], agua: [1, 2], agua_suja: [1, 2],
  vinho: [1, 2], cerveja: [1, 2], agua_benta: [1, 2],
  // outros maiores que 1×1
  kit_socorro: [2, 2], lanterna: [1, 2], madeira: [2, 1], tabuas: [2, 1], couro: [2, 2], peixe_salgado: [2, 1],
  peixe_cru: [2, 1], peixe_assado: [2, 1], flechas: [1, 2], virotes: [1, 2], carne_crua: [1, 1], queijo: [1, 1],
};
// lendários: mesmo formato da arma/escudo base
for (const [id, a] of Object.entries(ARMAS)) if (a.base) FORMAS['arma_' + id] ??= FORMAS['arma_' + a.base];
for (const [id, e] of Object.entries(ESCUDOS)) if (e.base) FORMAS['escudo_' + id] ??= FORMAS['escudo_' + e.base];
for (const [id, f] of Object.entries({ ...FORMAS, ...FORMAS_ARMADURA })) if (ITENS[id]) ITENS[id].forma = f;
for (const it of Object.values(ITENS)) it.forma ??= [1, 1];

// Chave do sprite do ícone no manifesto
export const spriteIcone = (idItem) => 'ic_' + ITENS[idItem].icone;
export const todosIcones = () => [...new Set(Object.values(ITENS).map((i) => i.icone))];
