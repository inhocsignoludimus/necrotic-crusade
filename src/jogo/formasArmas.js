// =====================================================================
// FORMAS DAS ARMAS EM PIXEL
// Cada arma é uma lista de partes: [a, b, comprimento, largura, cor]
//   a = posição ao longo da arma (a mão fica em 0; positivo = rumo à ponta)
//   b = posição de lado (negativo = lado "de cima" quando a arma aponta para a direita)
//   comprimento cresce em +a, largura cresce em +b. Unidade: 1 pixel de arte.
// Partes posteriores pintam por cima das anteriores.
// O desenho gira esses pixels pelo ângulo da mira (ver render/armaPixel.js).
// =====================================================================

import { ARMAS_LENDARIAS, FORMAS_LENDARIAS } from './lendarios.js';

// Paleta
const ACO = '#b4bac2', ACO_CLARO = '#e6e9ee', ACO_ESCURO = '#6f747d', BRILHO = '#ffffff';
const FERRO = '#585d66', FERRO_CLARO = '#868b94';
const MADEIRA = '#6b4a2b', MADEIRA_ESCURA = '#45301b', MADEIRA_CLARA = '#8a6640';
const COURO = '#3b2716', LATAO = '#c9a23c', LATAO_ESCURO = '#8c6d22', CORDA = '#d6c7a0';

// ---------- peças reutilizáveis ----------
const cabo = (de, ate, cor = MADEIRA) => [[de, 0, ate - de + 1, 1, cor]];
const empunhadura = (de, ate) => [[de, 0, ate - de + 1, 1, COURO], [de - 1, 0, 1, 1, LATAO]]; // couro + pomo
const guarda = (a, meia, cor = LATAO) => [[a, -meia, 1, meia * 2 + 1, cor]];

// Lâmina reta: corpo de aço, fio claro em cima, sombra embaixo (se larga), ponta
function lamina(de, comp, larg = 1) {
  const p = [];
  if (larg === 1) {
    p.push([de, 0, comp, 1, ACO], [de + 1, 0, comp - 2, 1, ACO_CLARO]);
  } else {
    p.push([de, -1, comp, 1, ACO_CLARO], [de, 0, comp, 1, ACO]);
    if (larg >= 3) p.push([de, 1, comp, 1, ACO_ESCURO]);
  }
  p.push([de + comp, 0, 1, 1, BRILHO]);
  return p;
}

// Cabeça maciça (maça, martelo): bloco com luz em cima e sombra embaixo
function cabeca(a, b, comp, larg, cor = FERRO, luz = FERRO_CLARO) {
  return [[a, b, comp, larg, cor], [a, b, comp, 1, luz], [a + comp - 1, b + larg - 1, 1, 1, ACO_ESCURO]];
}

// ---------- armas ----------
// Escala (v3.1 do corpo realista): o corpo tem 22 px de altura (~1,75 m),
// então 1 px de arte ~ 8 cm. Comprimentos totais (pomo à ponta) abaixo.
export const FORMAS = {
  porrete: [   // ~80 cm -> 10 px
    ...cabo(-2, 4),
    [5, -1, 3, 2, MADEIRA], [5, 0, 3, 1, MADEIRA],
    [5, -1, 2, 1, MADEIRA_CLARA], [7, 0, 1, 1, MADEIRA_ESCURA],
  ],
  adaga: [     // ~40 cm -> 6 px
    [-2, 0, 1, 1, LATAO], [-1, 0, 1, 1, COURO], ...guarda(0, 1, LATAO_ESCURO),
    [1, 0, 2, 1, ACO_CLARO], [3, 0, 1, 1, BRILHO],
  ],
  faca: [      // ~30 cm -> 5 px
    ...cabo(-2, -1, MADEIRA_ESCURA), [0, 0, 2, 1, ACO], [0, -1, 1, 1, ACO_CLARO], [2, 0, 1, 1, BRILHO],
  ],
  espada: [    // espada de uma mão, ~90 cm -> 11 px
    ...empunhadura(-1, -1), [-2, 0, 1, 1, LATAO], ...guarda(0, 1), ...lamina(1, 7),
  ],
  espada_longa: [ // ~120 cm -> 15 px, punho de duas mãos
    ...empunhadura(-3, -1), ...guarda(0, 2), ...lamina(1, 10), [1, 0, 2, 1, ACO_ESCURO],
  ],
  // Falcata: ~65 cm -> 10 px; lâmina que alarga e curva para baixo perto da ponta
  falcata: [
    ...empunhadura(-1, -1), [-2, 0, 1, 1, LATAO_ESCURO], [0, -1, 1, 2, LATAO_ESCURO],
    [1, 0, 6, 1, ACO],                           // espinha
    [1, -1, 3, 1, ACO_ESCURO],                   // costas (-b) escuras
    [4, 1, 3, 1, ACO_CLARO], [6, 1, 1, 1, ACO], // barriga que alarga: o FIO fica no lado +b (para fora)
    [7, 0, 1, 1, ACO_CLARO], [7, 1, 1, 1, BRILHO],
  ],
  maca: [      // ~70 cm -> 10 px
    ...cabo(-2, 4), [-2, 0, 1, 1, FERRO],
    ...cabeca(5, -1, 3, 3), [6, -2, 1, 1, FERRO_CLARO], [6, 2, 1, 1, ACO_ESCURO],
  ],
  // Mangual: cabo curto, corrente e bola com cravos (~10 px)
  mangual: [
    ...cabo(-2, 2), [3, 0, 1, 1, FERRO], [4, 0, 1, 1, FERRO_CLARO], [5, 0, 1, 1, FERRO],
    ...cabeca(6, -1, 2, 3), [6, -2, 1, 1, BRILHO], [7, 2, 1, 1, BRILHO],
  ],
  machado: [   // machado de mão, ~70 cm -> 9 px
    ...cabo(-2, 6),
    [5, 1, 2, 1, FERRO], [4, 2, 3, 2, ACO], [4, 4, 3, 1, ACO_CLARO], [6, 2, 1, 2, ACO_ESCURO],   // lâmina no lado +b (para fora, rumo ao alvo)
  ],
  machado_guerra: [ // machado de duas mãos (barbado), ~130 cm -> 16 px
    ...cabo(-4, 11, MADEIRA_ESCURA),
    [8, 1, 2, 1, FERRO], [8, -1, 1, 1, FERRO],          // olho e esporão de trás (-b)
    [7, 2, 4, 3, ACO], [7, 4, 4, 1, ACO_CLARO], [10, 2, 1, 2, ACO_ESCURO],   // lâmina no lado +b, fio em b=4
  ],
  martelo: [   // martelo de guerra de duas mãos, ~120 cm -> 15 px
    ...cabo(-3, 9),
    [9, -1, 2, 4, FERRO], [9, 2, 2, 1, ACO_CLARO], [11, 0, 1, 1, ACO_CLARO],   // face do martelo no lado +b
    [10, -3, 1, 2, ACO_ESCURO],                                              // bico para trás (-b)
  ],
  // Lança: ~2 m -> 23 px (um pouco mais alta que o corpo); ponta estreita
  lanca: [
    ...cabo(-6, 13), [-6, 0, 1, 1, FERRO],
    [14, 0, 1, 1, FERRO], [15, -1, 1, 3, ACO], [15, -1, 1, 1, ACO_CLARO], [16, 0, 1, 1, ACO_CLARO], [17, 0, 1, 1, BRILHO],
  ],
  alabarda: [  // ~2 m -> 24 px
    ...cabo(-6, 13, MADEIRA_ESCURA),
    [10, 2, 3, 2, ACO], [10, 3, 3, 1, ACO_CLARO], [11, 1, 1, 1, FERRO],     // lâmina de machado no lado +b (para fora)
    [11, -1, 1, 1, FERRO_CLARO],                                            // gancho de trás (-b)
    [14, 0, 3, 1, ACO], [15, 0, 1, 1, ACO_CLARO], [17, 0, 1, 1, BRILHO],    // ponta
  ],
  // Foice: ~1,6 m -> 17 px; lâmina curva perpendicular perto da ponta da haste
  foice: [
    ...cabo(-4, 12), [5, 1, 1, 1, MADEIRA_ESCURA], [12, 0, 1, 1, FERRO],
    [12, 1, 1, 2, ACO], [11, 2, 1, 2, ACO], [10, 4, 1, 2, ACO], [9, 5, 1, 1, ACO_CLARO],
    [11, 1, 1, 1, ACO_CLARO], [10, 3, 1, 1, ACO_CLARO],
  ],
  forcado: [   // ~1,7 m -> 21 px; dentes mais juntos
    ...cabo(-6, 11), [12, -1, 1, 3, FERRO],
    [13, -1, 2, 1, FERRO_CLARO], [13, 1, 2, 1, FERRO_CLARO], [14, 0, 1, 1, FERRO],
  ],
  // Arco: empunhadura no centro, braços curvados para a frente, corda atrás (~1,1 m -> 13 px)
  arco: [
    [-2, -5, 1, 11, CORDA],
    [1, -1, 1, 3, COURO], [0, -3, 1, 2, MADEIRA], [0, 2, 1, 2, MADEIRA],
    [-1, -5, 1, 2, MADEIRA], [-1, 4, 1, 2, MADEIRA], [-2, -6, 1, 1, MADEIRA_CLARA], [-2, 6, 1, 1, MADEIRA_CLARA],
  ],
  arco_longo: [ // ~1,6 m de envergadura visível -> 17 px (não muda)
    [-3, -7, 1, 15, CORDA],
    [1, -1, 1, 3, COURO], [1, -3, 1, 2, MADEIRA], [1, 2, 1, 2, MADEIRA],
    [0, -5, 1, 2, MADEIRA], [0, 4, 1, 2, MADEIRA], [-1, -7, 1, 2, MADEIRA], [-1, 6, 1, 2, MADEIRA],
    [-2, -8, 1, 1, MADEIRA_CLARA], [-2, 8, 1, 1, MADEIRA_CLARA],
  ],
  // Besta: ~80 cm -> 10 px; coronha ao longo da mira, arco atravessado na frente, virote engatilhado
  besta: [
    ...cabo(-3, 4, MADEIRA), [-3, 1, 2, 1, MADEIRA_ESCURA],
    [4, -3, 1, 7, FERRO], [4, -3, 1, 1, FERRO_CLARO], [4, 3, 1, 1, FERRO_CLARO],
    [3, -2, 1, 1, CORDA], [2, -1, 1, 1, CORDA], [2, 1, 1, 1, CORDA], [3, 2, 1, 1, CORDA],
    [1, 0, 5, 1, CORDA], [6, 0, 1, 1, ACO_CLARO],
  ],
  besta_pesada: [ // ~1 m -> 13 px
    ...cabo(-4, 5, MADEIRA_ESCURA), [-4, -1, 3, 3, MADEIRA], [0, 1, 2, 1, FERRO],
    [5, -4, 2, 9, FERRO], [5, -4, 1, 9, FERRO_CLARO],
    [4, -3, 1, 1, CORDA], [3, -2, 1, 1, CORDA], [2, -1, 1, 1, CORDA], [2, 1, 1, 1, CORDA], [3, 2, 1, 1, CORDA], [4, 3, 1, 1, CORDA],
    [1, 0, 7, 1, CORDA], [8, 0, 1, 1, ACO_CLARO],
  ],
};

// Lendárias: forma própria (FORMAS_LENDARIAS) ou a da arma base
for (const [id, l] of Object.entries(ARMAS_LENDARIAS)) FORMAS[id] = FORMAS_LENDARIAS[id] ?? FORMAS[l.base];
