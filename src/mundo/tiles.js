// =====================================================================
// DEFINIÇÕES DE TILES
// Camada de CHÃO (um por tile) e camada de OBJETOS (um por tile, opcional).
// "sprite" aponta para a chave no manifesto.
// =====================================================================

// ---- Chão ----
export const CHAO = {
  GRAMA: 1, GRAMA_ESCURA: 2, TERRA: 3, ESTRADA: 4, CAMPO_ARADO: 5, TRIGO: 6,
  AGUA: 7, AGUA_FUNDA: 8, AREIA: 9, LAMA: 10, PISO_MADEIRA: 11, PONTE: 12,
  PISO_PEDRA: 13, CALCAMENTO: 14,
  // biomas do mapa grande
  NEVE: 15, GELO: 16, ROCHA: 17, MONTANHA: 18, MONTANHA_NEVE: 19, MESA: 20,
  DUNA: 22, MAR: 23, PRAIA: 26, CHAO_DESFILADEIRO: 27,
};

// solido: ninguém atravessa | lentidao: multiplicador de velocidade
// barulho: quanto um passo aqui faz de barulho (usado na Etapa 2)
// A ALTURA não é um tipo de chão: é uma camada do mundo (níveis 0 a 4).
// Picos de montanha são sólidos; o resto é andável em qualquer nível, e os
// paredões entre níveis só se atravessam por rampas (ver mundo/relevo.js).
export const DEF_CHAO = [];
const chao = (id, sprite, extra = {}) => (DEF_CHAO[id] = { id, sprite, solido: false, lentidao: 1, barulho: 1, ...extra });
chao(CHAO.GRAMA, 'grama', { barulho: 0.8 });
chao(CHAO.GRAMA_ESCURA, 'grama_escura', { barulho: 0.8 });
chao(CHAO.TERRA, 'terra');
chao(CHAO.ESTRADA, 'estrada');
chao(CHAO.CAMPO_ARADO, 'campo_arado', { lentidao: 0.9 });
chao(CHAO.TRIGO, 'trigo', { lentidao: 0.85, barulho: 1.3 });
chao(CHAO.AGUA, 'agua', { lentidao: 0.55, barulho: 1.6, agua: true });
chao(CHAO.AGUA_FUNDA, 'agua_funda', { solido: true, agua: true });
chao(CHAO.AREIA, 'areia');
chao(CHAO.LAMA, 'lama', { lentidao: 0.6, barulho: 1.4 });
chao(CHAO.PISO_MADEIRA, 'piso_madeira', { barulho: 1.2 });
chao(CHAO.PONTE, 'ponte', { barulho: 1.3 });
chao(CHAO.PISO_PEDRA, 'piso_pedra', { barulho: 1.1 });
chao(CHAO.CALCAMENTO, 'calcamento', { barulho: 1.1 });
chao(CHAO.NEVE, 'neve', { lentidao: 0.8, barulho: 0.7 });
chao(CHAO.GELO, 'gelo', { lentidao: 1.1, barulho: 1.2 });
chao(CHAO.ROCHA, 'rocha_chao', { barulho: 1.1 });
chao(CHAO.MONTANHA, 'montanha', { solido: true });
chao(CHAO.MONTANHA_NEVE, 'montanha_neve', { solido: true });
chao(CHAO.MESA, 'mesa', { barulho: 1.1 });
chao(CHAO.DUNA, 'duna', { lentidao: 0.8, barulho: 0.6 });
chao(CHAO.MAR, 'mar', { solido: true, agua: true });
chao(CHAO.PRAIA, 'praia', { lentidao: 0.9, barulho: 0.8 });
chao(CHAO.CHAO_DESFILADEIRO, 'chao_desfiladeiro', { barulho: 1.1 });

// ---- Objetos ----
export const OBJ = {
  NADA: 0,
  // natureza
  ARVORE: 1, PINHEIRO: 2, ARVORE_MORTA: 3, ARBUSTO: 4, ROCHA: 5,
  // construção (chatos: desenhados como tile)
  PAREDE_MADEIRA: 6, PAREDE_PEDRA: 7, MURALHA: 8, PORTA_FECHADA: 9, PORTA_ABERTA: 10, CERCA: 11,
  // igreja e aldeia
  ALTAR: 12, BANCO: 13, OCUPADO: 14, POCO: 15, TUMULO: 16, FENO: 17, VELA: 18, PILAR: 19,
  ESTANTE: 20, ESTATUA: 21, FONTE: 22,
  // casa
  CAMA: 23, MESA: 24, CADEIRA: 25, LAREIRA: 26, ARMARIO: 27, TAPETE: 28,
  // contêineres (saque na Etapa 3)
  BAU: 29, BARRIL: 30, CAIXOTE: 31, PRATELEIRA: 32,
  // ofícios e castelo
  BIGORNA: 33, SUPORTE_ARMAS: 34, BANDEIRA: 35, BARRACA: 36, LENHA: 37, TRONCO: 38,
  // vegetação dos biomas
  PALMEIRA: 39, CACTO: 40, OLIVEIRA: 41, PINHEIRO_NEVE: 42,
  // construção do jogador e ruínas
  FOGUEIRA: 43, TOCO: 44, SACO_DORMIR: 45, ENTULHO: 46, ARBUSTO_FRUTOS: 47,
  // Etapa 5
  ESTACAS: 48,
};

// colisor: null | { tipo: 'caixa' } | { tipo: 'circulo', r: (em tiles) }
// chato: desenhado como tile, antes das entidades (paredes, portas, tapetes)
//        o resto fica "em pé" e é ordenado com as entidades pela base
// bloqueiaVisao: usado na visão/IA (Etapa 2)
// conteiner: tipo de contêiner de saque (Etapa 3)
export const DEF_OBJ = [];
const obj = (id, sprite, extra = {}) =>
  (DEF_OBJ[id] = { id, sprite, colisor: { tipo: 'caixa' }, chato: false, bloqueiaVisao: false, ...extra });
const circ = (r) => ({ tipo: 'circulo', r });

obj(OBJ.ARVORE, 'arvore', { colisor: circ(0.22), alto: true });
obj(OBJ.PINHEIRO, 'pinheiro', { colisor: circ(0.22), alto: true });
obj(OBJ.ARVORE_MORTA, 'arvore_morta', { colisor: circ(0.15) });
obj(OBJ.ARBUSTO, 'arbusto', { colisor: null, lentidao: 0.7 });
obj(OBJ.ROCHA, 'rocha', { colisor: circ(0.38) });

obj(OBJ.PAREDE_MADEIRA, 'parede_madeira', { chato: true, bloqueiaVisao: true, parede: true });
obj(OBJ.PAREDE_PEDRA, 'parede_pedra', { chato: true, bloqueiaVisao: true, parede: true });
obj(OBJ.MURALHA, 'muralha', { chato: true, bloqueiaVisao: true, parede: true });
obj(OBJ.PORTA_FECHADA, 'porta_fechada', { chato: true, bloqueiaVisao: true, porta: true });
obj(OBJ.PORTA_ABERTA, 'porta_aberta', { chato: true, colisor: null, porta: true });
obj(OBJ.CERCA, 'cerca', { chato: true });
obj(OBJ.TAPETE, 'tapete', { chato: true, colisor: null });

obj(OBJ.ALTAR, 'altar');
obj(OBJ.BANCO, 'banco');                       // banco de igreja: o sprite ocupa 2 tiles
obj(OBJ.OCUPADO, null);                        // tile invisível que só colide (2ª metade de objetos largos)
obj(OBJ.POCO, 'poco', { colisor: circ(0.45) });
obj(OBJ.TUMULO, 'tumulo', { colisor: circ(0.3) });
obj(OBJ.FENO, 'feno', { colisor: circ(0.4) });
obj(OBJ.VELA, 'vela', { colisor: null });
obj(OBJ.PILAR, 'pilar', { colisor: circ(0.3), alto: true });
obj(OBJ.ESTANTE, 'estante', { conteiner: 'estante' });
obj(OBJ.ESTATUA, 'estatua', { colisor: circ(0.35), alto: true });
obj(OBJ.FONTE, 'fonte');

obj(OBJ.CAMA, 'cama', { conteiner: 'cama' });
obj(OBJ.MESA, 'mesa_movel', { colisor: circ(0.4) });   // [arte-terreno] antes 'mesa', que é também o chão do bioma MESA
obj(OBJ.CADEIRA, 'cadeira', { colisor: circ(0.25) });
obj(OBJ.LAREIRA, 'lareira');
obj(OBJ.ARMARIO, 'armario', { conteiner: 'armario' });

obj(OBJ.BAU, 'bau', { colisor: circ(0.38), conteiner: 'bau' });
obj(OBJ.BARRIL, 'barril', { colisor: circ(0.38), conteiner: 'barril' });
obj(OBJ.CAIXOTE, 'caixote', { conteiner: 'caixote' });
obj(OBJ.PRATELEIRA, 'prateleira', { conteiner: 'prateleira' });

obj(OBJ.BIGORNA, 'bigorna', { colisor: circ(0.38) });
obj(OBJ.SUPORTE_ARMAS, 'suporte_armas', { conteiner: 'arsenal' });
obj(OBJ.BANDEIRA, 'bandeira', { colisor: circ(0.12), alto: true });
obj(OBJ.BARRACA, 'barraca', { conteiner: 'barraca' });
obj(OBJ.LENHA, 'lenha', { colisor: circ(0.38) });
obj(OBJ.TRONCO, 'tronco', { colisor: circ(0.35) });
obj(OBJ.PALMEIRA, 'palmeira', { colisor: circ(0.15), alto: true });
obj(OBJ.CACTO, 'cacto', { colisor: circ(0.3) });
obj(OBJ.OLIVEIRA, 'oliveira', { colisor: circ(0.2), alto: true });
obj(OBJ.PINHEIRO_NEVE, 'pinheiro_neve', { colisor: circ(0.15), alto: true });
obj(OBJ.FOGUEIRA, 'fogueira', { colisor: circ(0.3) });
obj(OBJ.TOCO, 'toco', { colisor: circ(0.2) });
obj(OBJ.SACO_DORMIR, 'saco_dormir', { chato: true, colisor: null });
obj(OBJ.ENTULHO, 'entulho', { colisor: circ(0.35) });
obj(OBJ.ARBUSTO_FRUTOS, 'arbusto_frutos', { colisor: null, lentidao: 0.7 });
obj(OBJ.ESTACAS, 'estacas', { colisor: null, lentidao: 0.5, chato: true });   // armadilha: fere e prende os mortos que pisam
