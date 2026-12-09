// =====================================================================
// ROUPAS E ARMADURAS
// Cada peça vai num espaço do boneco do inventário. "protecao" soma
// (teto de 0,75) e tira essa fração do dano das mordidas e golpes; também
// diminui a chance de sangrar. "calor" ajuda nas noites frias (Etapa 4).
// "visual" diz como a peça aparece no personagem (camada desenhada por
// cima da folha, sem precisar de folha nova; o Grok pode trocar depois).
// O set de Valdemonte (lendário) vem do Cavaleiro do Cavalo Morto.
// =====================================================================
import { ARMADURAS_LENDARIAS, SETS_LENDARIOS, ICONES_VALDEMONTE } from './lendarios.js';

export const ESPACOS_EQUIP = ['cabeca', 'costas', 'torso', 'maos', 'cintura', 'pernas', 'pes'];

const P = (nome, espaco, icone, protecao, peso, extra = {}) => ({ nome, espaco, icone, protecao, peso, calor: 0, ...extra });

// cores: [base, sombra, brilho]
const COURO = ['#6b4a2e', '#4a311d', '#8c6542'];
const MALHA = ['#8d939a', '#5d636a', '#b9bec4'];
const PLACA = ['#8e959e', '#5a6068', '#c4cad0'];   // aço: claro sem parecer branco
const VALDE = ['#3d4148', '#23262b', '#7d848d'];   // aço escurecido do set
const PANO_ = ['#7a6a52', '#544836', '#9a8a6c'];
const CAPUZ_ = ['#5e4a34', '#3c2e20', '#7a6446'];   // couro pardo (o verde-musgo parecia pele de necrótico)

export const ARMADURAS = {
  // cabeça
  capuz:          P('Capuz de couro', 'cabeca', 'leather_hood', 0.04, 0.4, { calor: 1, visual: { cor: CAPUZ_, tipo: 'capuz' } }),
  elmo_nasal:     P('Elmo de nasal', 'cabeca', 'nasal_helm', 0.09, 1.5, { visual: { cor: MALHA, tipo: 'elmo' } }),
  elmo_fechado:   P('Elmo fechado', 'cabeca', 'great_helm', 0.14, 3.0, { visual: { cor: PLACA, tipo: 'elmo_fechado' }, desc: 'Protege muito, mas tapa a visão dos lados.' }),
  // torso
  gibao:          P('Gibão acolchoado', 'torso', 'leather_armor', 0.10, 3.0, { calor: 2, visual: { cor: PANO_, tipo: 'pano' } }),
  cota_malha:     P('Cota de malha', 'torso', 'chainmail', 0.22, 9.0, { visual: { cor: MALHA, tipo: 'malha' }, desc: 'Mordidas raramente passam. Pesa.' }),
  placas:         P('Armadura de placas', 'torso', 'plate', 0.32, 14.0, { visual: { cor: PLACA, tipo: 'placa' }, desc: 'Quase nada atravessa. Cansa correr com ela.' }),
  // mãos
  luvas:          P('Luvas de couro', 'maos', 'leather_gloves', 0.03, 0.3, { visual: { cor: COURO, tipo: 'maos' } }),
  manoplas:       P('Manoplas', 'maos', 'plate_gloves', 0.05, 1.2, { visual: { cor: PLACA, tipo: 'maos' } }),
  // pernas
  calcas_couro:   P('Perneiras de couro', 'pernas', 'leather_leggings', 0.05, 1.5, { visual: { cor: COURO, tipo: 'pernas' } }),
  calcas_malha:   P('Calças de malha', 'pernas', 'mail_chausses', 0.09, 4.0, { visual: { cor: MALHA, tipo: 'pernas' } }),
  // pés
  botas:          P('Botas de couro', 'pes', 'leather_boots', 0.02, 0.8, { calor: 1, visual: { cor: COURO, tipo: 'pes' } }),
  botas_placas:   P('Botas de placas', 'pes', 'plate_boots', 0.04, 2.0, { visual: { cor: PLACA, tipo: 'pes' } }),
  // costas
  capa_la:        P('Capa de lã', 'costas', 'fur_cloak', 0.02, 1.2, { calor: 3, visual: { cor: ['#5b4b3b', '#3c3127', '#7a6650'], tipo: 'capa' } }),
  // cintura
  cinto_couro:    P('Cinto largo', 'cintura', 'leather_belt', 0.0, 0.4, { desc: 'Um atalho a mais no cinto (em breve).' }),

  // ---- set lendário de Valdemonte ----
  elmo_valdemonte:     P('Elmo de Valdemonte', 'cabeca', 'horned_helm', 0.16, 2.6, { set: 'valdemonte', lendario: true, visual: { cor: VALDE, tipo: 'elmo_fechado', ouro: true } }),
  peitoral_valdemonte: P('Peitoral de Valdemonte', 'torso', 'plate', 0.36, 11.0, { set: 'valdemonte', lendario: true, visual: { cor: VALDE, tipo: 'placa', ouro: true } }),
  manoplas_valdemonte: P('Manoplas de Valdemonte', 'maos', 'iron_gauntlets', 0.07, 1.4, { set: 'valdemonte', lendario: true, visual: { cor: VALDE, tipo: 'maos', ouro: true } }),
  grevas_valdemonte:   P('Grevas de Valdemonte', 'pernas', 'mail_chausses', 0.11, 3.2, { set: 'valdemonte', lendario: true, visual: { cor: VALDE, tipo: 'pernas', ouro: true } }),
};

export const SETS = {
  valdemonte: {
    nome: 'Armadura de Valdemonte', pecas: 4,
    desc: 'Forjada para o senhor do castelo antes da peste. Completa: os mortos comuns hesitam antes de morder e a armadura não pesa no fôlego.',
  },
};

// Lendários e sets (jogo/lendarios.js). Valdemonte ganha ícones novos e bônus por peças.
for (const [id, a] of Object.entries(ARMADURAS_LENDARIAS)) ARMADURAS[id] = { calor: 0, ...a };
for (const [id, ic] of Object.entries(ICONES_VALDEMONTE)) if (ARMADURAS[id]) ARMADURAS[id].icone = ic;
for (const [id, s] of Object.entries(SETS_LENDARIOS)) SETS[id] = { ...SETS[id], ...s };

// Formatos na grade (largura × altura)
export const FORMAS_ARMADURA = {
  capuz: [2, 2], elmo_nasal: [2, 2], elmo_fechado: [2, 2], elmo_valdemonte: [2, 2],
  gibao: [2, 3], cota_malha: [2, 3], placas: [3, 3], peitoral_valdemonte: [3, 3],
  luvas: [1, 2], manoplas: [2, 2], manoplas_valdemonte: [2, 2],
  calcas_couro: [2, 3], calcas_malha: [2, 3], grevas_valdemonte: [2, 3],
  botas: [2, 2], botas_placas: [2, 2], capa_la: [2, 3], cinto_couro: [2, 1],
};
for (const [id, a] of Object.entries(ARMADURAS_LENDARIAS)) FORMAS_ARMADURA[id] = a.grade;

// Soma do que está vestido: proteção, calor, peso, efeitos das peças e bônus de set
// (bônus de set por nº de peças, cumulativos — ver SETS_LENDARIOS em lendarios.js)
const MULT = ['danoMult', 'folego', 'velocidade', 'ritoMult', 'visaoComuns', 'visaoTodos'];
const SOMA = ['resDoenca', 'resSangue'];
export function resumoEquip(equip) {
  let protecao = 0, calor = 0, peso = 0;
  const sets = {};
  const ef = { danoMult: 1, folego: 1, velocidade: 1, ritoMult: 1, visaoComuns: 1, visaoTodos: 1, resDoenca: 0, resSangue: 0, bento: false, semPeso: false };
  const somar = (e) => {
    if (!e) return;
    for (const [k, v] of Object.entries(e)) {
      if (k === 'protecao') protecao += v; else if (k === 'calor') calor += v;
      else if (MULT.includes(k)) ef[k] *= v; else if (SOMA.includes(k)) ef[k] += v; else if (v === true) ef[k] = true;
    }
  };
  for (const id of Object.values(equip)) {
    if (!id) continue;
    const a = ARMADURAS[id];
    if (!a) continue;
    protecao += a.protecao; calor += a.calor; peso += a.peso;
    somar(a.efeitos);
    if (a.set) sets[a.set] = (sets[a.set] ?? 0) + 1;
  }
  for (const [s, n] of Object.entries(sets)) for (const [k, b] of Object.entries(SETS[s]?.bonus ?? {})) if (n >= +k) somar(b.efeitos);
  const setCompleto = Object.entries(sets).filter(([s, n]) => n >= SETS[s].pecas).map(([s]) => s);
  return {
    protecao: Math.min(0.75, protecao), calor, peso, sets, setCompleto,
    // armadura pesada cansa (set com semPeso não)
    folego: (ef.semPeso ? 1 : 1 + Math.max(0, peso - 6) * 0.025) * ef.folego,
    velocidade: (ef.semPeso ? 1 : 1 - Math.max(0, peso - 10) * 0.006) * ef.velocidade,
    danoMult: ef.danoMult, ritoMult: ef.ritoMult, visaoComuns: ef.visaoComuns, visaoTodos: ef.visaoTodos,
    resDoenca: Math.min(0.8, ef.resDoenca), resSangue: Math.min(0.8, ef.resSangue), bento: ef.bento,
  };
}
