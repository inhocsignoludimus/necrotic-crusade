// =====================================================================
// BONECO DESENHADO POR CÓDIGO
// Blocos chapados, cabeça grande, contorno de 1 px: lê bem pequeno na tela.
// Cores das paletas do kit (pele, cabelo, pano, couro).
// O resultado tem o mesmo formato das pers_* (12 quadros de 32×40, pés em
// 16,36), então a armadura (render/armadura.js) pinta por cima igual.
// visual = { kit: true, sexo: 'm'|'f', pele, cabelo, corCabelo, barba,
//            roupa, corRoupa, corCalca }
// =====================================================================
import { PALETAS } from './paletasKit.js';
import { montarBonecoKit } from './bonecoKitGrok.js';

// 'codigo' = bonecos desenhados por código (padrão).
// 'grok'   = camadas do kit do Grok (precisa reverter os arquivos: assets/sprites/_sem_uso_grok/LEIA-ME.md).
export const ESTILO_BONECO = 'codigo';

export const OPCOES_KIT = {
  pele: Object.keys(PALETAS.pele),
  corCabelo: Object.keys(PALETAS.cabelo),
  pano: Object.keys(PALETAS.pano),
  cabeloM: ['curto', 'franja', 'rapado', 'cacheado', 'longo', 'tonsura', 'capuz', null],
  cabeloF: ['longo', 'tranca', 'coque', 'cacheado', 'curto', 'touca', 'veu', 'coifa', 'capuz', null],
  barba: [null, 'rala', 'bigode', 'cavanhaque', 'cheia', 'longa'],
  roupa: ['tunica', 'camisa', 'longa', 'vestido', 'habito'],
};
export const NOMES_KIT = {
  pele: { clara: 'Clara', rosada: 'Rosada', media: 'Média', oliva: 'Oliva', morena: 'Morena', escura: 'Escura' },
  corCabelo: { preto: 'Preto', castanho_esc: 'Castanho-escuro', castanho: 'Castanho', ruivo: 'Ruivo', loiro: 'Loiro', loiro_cinza: 'Loiro-cinza', grisalho: 'Grisalho', branco: 'Branco' },
  pano: { la_crua: 'Lã crua', pardo: 'Pardo', verde_musgo: 'Verde-musgo', azul_pastel: 'Azul', vermelho_ruiva: 'Vermelho', garanca: 'Garança', anil: 'Anil', preto_monge: 'Preto', linho: 'Linho', castanho: 'Castanho' },
  cabelo: { curto: 'Curto', franja: 'Franja', rapado: 'Rapado', cacheado: 'Cacheado', longo: 'Longo', tranca: 'Trança', coque: 'Coque', tonsura: 'Tonsura', touca: 'Touca', veu: 'Véu', coifa: 'Coifa', capuz: 'Capuz', null: 'Careca' },
  barba: { null: 'Sem barba', rala: 'Rala', bigode: 'Bigode', cavanhaque: 'Cavanhaque', cheia: 'Cheia', longa: 'Longa' },
  roupa: { tunica: 'Túnica', camisa: 'Camisa', longa: 'Túnica longa', vestido: 'Vestido', habito: 'Hábito' },
};
const COBERTURAS = new Set(['touca', 'veu', 'coifa', 'capuz']);

// Roupa padrão de cada origem
export const KIT_ORIGEM = {
  campones: { roupa: 'tunica', corRoupa: 'la_crua', corCalca: 'pardo' },
  soldado: { roupa: 'camisa', corRoupa: 'garanca', corCalca: 'castanho' },
  frade: { roupa: 'habito', corRoupa: 'pardo', corCalca: 'pardo', cabelo: 'tonsura' },
  carpinteiro: { roupa: 'camisa', corRoupa: 'castanho', corCalca: 'pardo' },
  barbeiro: { roupa: 'longa', corRoupa: 'linho', corCalca: 'anil' },
};

export function visualPadrao(sexo = 'm', origem = 'campones', rng = Math.random) {
  const o = KIT_ORIGEM[origem] ?? KIT_ORIGEM.campones;
  const esc = (l) => l[Math.floor(rng() * l.length)];
  return {
    kit: true, sexo, pele: esc(OPCOES_KIT.pele), corCabelo: esc(OPCOES_KIT.corCabelo.slice(0, 6)),
    cabelo: o.cabelo && sexo === 'm' ? o.cabelo : sexo === 'm' ? esc(['curto', 'franja', 'cacheado']) : esc(['longo', 'tranca', 'coque']),
    barba: sexo === 'm' ? esc([null, 'rala', 'cheia', 'bigode']) : null,
    roupa: sexo === 'f' && o.roupa === 'tunica' ? 'vestido' : o.roupa, corRoupa: o.corRoupa, corCalca: o.corCalca,
  };
}

const cache = new Map();
const CONTORNO = '#0a080a', OLHO = '#1a1412', LABIO = '#9a4a4a';
const COBRE = { touca: 1, veu: 1, coifa: 1, capuz: 1 };

// Desenha um quadro (32×40) do boneco em blocos chapados, cabeça grande e contorno de 1 px.
// dir: 0 baixo, 2 direita (a esquerda é o espelho), 3 cima; q: 0 parado, 1 e 2 passos.
// Faixas fixas (a armadura pinta por elas): cabeça 15–21, tronco 22–29, pernas 30–34, pés 35–36.
function quadroBoneco(g, v, dir, q) {
  const P = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const pele = PALETAS.pele[v.pele] ?? PALETAS.pele.clara;
  const cab = PALETAS.cabelo[v.corCabelo] ?? PALETAS.cabelo.castanho;
  const pano = PALETAS.pano[v.corRoupa] ?? PALETAS.pano.la_crua;
  const calca = PALETAS.pano[v.corCalca] ?? PALETAS.pano.pardo;
  const bota = PALETAS.couro_sapato;
  const fem = v.sexo === 'f', est = v.cabelo, roupa = v.roupa ?? 'tunica';
  const tecido = COBRE[est] ? (PALETAS.pano[v.corRoupa === 'linho' ? 'la_crua' : 'linho'] ?? pano) : null;   // touca/véu de pano claro
  const corC = tecido ?? cab;
  const saia = roupa === 'vestido' || roupa === 'habito' || roupa === 'longa';
  const barra = roupa === 'camisa' ? 29 : roupa === 'tunica' ? 31 : roupa === 'longa' ? 33 : 34;
  const pA = q === 1 ? 1 : 0, pB = q === 2 ? 1 : 0;    // perna que sobe no passo
  const lado = dir === 1 || dir === 2;

  if (!lado) {
    const costas = dir === 3;
    // pernas e pés (passo: a perna levanta 1 px e o braço do outro lado desce)
    if (!saia || barra < 34) {
      P(12, 30, 3, 5 - pA, calca[2]); P(17, 30, 3, 5 - pB, calca[2]);
      P(12, 30, 1, 5 - pA, calca[1]); P(17, 30, 1, 5 - pB, calca[1]);
    }
    P(12, 35 - pA, 3, 2, bota[2]); P(17, 35 - pB, 3, 2, bota[2]);
    P(12, 36 - pA, 3, 1, bota[1]); P(17, 36 - pB, 3, 1, bota[1]);
    // tronco
    const t0 = fem ? 12 : 11, tw = fem ? 8 : 10;
    P(t0, 22, tw, Math.min(barra, 29) - 21, pano[2]);
    if (barra > 29) {   // saia/túnica: alarga um pouco até a barra
      for (let y = 30; y <= barra; y++) { const a = roupa === 'vestido' || roupa === 'habito' ? Math.min(2, (y - 29) >> 1) : 0; P(t0 - a, y, tw + a * 2, 1, pano[2]); P(t0 - a, y, 1, 1, pano[1]); P(t0 + tw - 1 + a, y, 1, 1, pano[1]); }
      P(t0 - (roupa === 'vestido' || roupa === 'habito' ? 2 : 0), barra, tw + (roupa === 'vestido' || roupa === 'habito' ? 4 : 0), 1, pano[1]);
    }
    P(t0, 22, tw, 1, pano[3]);                                 // ombros com luz
    if (fem && !costas) P(14, 24, 4, 1, pano[1]);              // corpete
    if (roupa === 'camisa') { P(t0, 28, tw, 2, calca[1]); P(15, 28, 2, 1, '#b89a5a'); }   // cinto com fivela
    else if (roupa === 'habito') P(t0, 27, tw, 1, '#c8b88a');  // cordão
    else if (roupa === 'tunica' || roupa === 'longa') P(t0, 27, tw, 1, bota[1]);
    if (!costas && roupa !== 'habito') P(15, 22, 2, 2, pele[2]);   // decote
    // braços (manga) e mãos
    const bE = fem ? 10 : 9, bD = fem ? 20 : 21;
    P(bE, 22 + pB, 2, 6, pano[1]); P(bD, 22 + pA, 2, 6, pano[1]);
    P(bE, 28 + pB, 2, 2, pele[3]); P(bD, 28 + pA, 2, 2, pele[3]);
    // cabeça
    P(12, 15, 8, 7, pele[3]); P(12, 21, 8, 1, pele[2]);
    if (!costas) {
      P(13, 18, 1, 2, OLHO); P(18, 18, 1, 2, OLHO);
      P(15, 20, 2, 1, fem ? LABIO : pele[2]);
      P(12, 18, 1, 1, pele[4]);
    }
    // barba (de frente)
    if (v.barba && !costas) {
      const b = v.barba;
      if (b === 'bigode' || b === 'cavanhaque') P(14, 19, 4, 1, cab[2]);
      if (b === 'cavanhaque') P(14, 21, 4, 2, cab[2]);
      if (b === 'rala') for (let x = 12; x < 20; x++) if (x % 2) P(x, 20, 1, 2, cab[1]);
      if (b === 'cheia' || b === 'longa') { P(12, 19, 8, 3, cab[2]); P(13, 22, 6, 1, cab[2]); P(15, 20, 2, 1, cab[0]); P(13, 19, 1, 1, cab[3]); }
      if (b === 'longa') { P(13, 23, 6, 2, cab[2]); P(14, 25, 4, 1, cab[1]); }
    }
    // cabelo / cobertura
    const C = corC;
    if (costas) {
      if (est === 'tonsura') { P(12, 15, 8, 6, C[2]); P(14, 15, 4, 2, pele[3]); }
      else if (est === null || est === undefined) P(12, 15, 8, 1, pele[2]);
      else if (est === 'rapado') P(12, 15, 8, 5, C[1]);
      else {
        P(12, 14, 8, 1, C[3]); P(11, 15, 10, 6, C[2]); P(11, 15, 1, 6, C[1]); P(20, 15, 1, 6, C[1]);
        if (est === 'longo' || est === 'veu') P(11, 21, 10, est === 'veu' ? 6 : 4, C[2]);
        if (est === 'tranca') { P(15, 21, 2, 7, C[2]); P(15, 28, 2, 1, C[1]); }
        if (est === 'coque') P(14, 12, 4, 3, C[2]);
        if (est === 'capuz') P(10, 22, 12, 2, C[2]);
        if (est === 'cacheado') P(11, 13, 10, 2, C[2]);
      }
    } else if (est === 'tonsura') { P(11, 16, 2, 3, C[2]); P(19, 16, 2, 3, C[2]); P(12, 15, 8, 1, C[1]); }
    else if (est === 'rapado') P(12, 15, 8, 1, C[1]);
    else if (est === 'curto') { P(12, 14, 8, 2, C[2]); P(12, 14, 8, 1, C[3]); P(12, 16, 1, 2, C[2]); P(19, 16, 1, 2, C[2]); }
    else if (est === 'franja') { P(12, 14, 8, 3, C[2]); P(12, 14, 8, 1, C[3]); P(15, 16, 2, 1, pele[3]); P(19, 17, 1, 1, C[2]); }
    else if (est === 'cacheado') { P(11, 13, 10, 3, C[2]); for (let x = 11; x < 21; x += 2) P(x, 13, 1, 1, C[3]); P(11, 16, 1, 3, C[2]); P(20, 16, 1, 3, C[2]); }
    else if (est === 'longo') { P(12, 14, 8, 2, C[2]); P(12, 14, 8, 1, C[3]); P(11, 15, 1, 9, C[2]); P(20, 15, 1, 9, C[2]); P(12, 16, 1, 3, C[2]); P(19, 16, 1, 3, C[2]); }
    else if (est === 'tranca') { P(12, 14, 8, 2, C[2]); P(12, 14, 8, 1, C[3]); P(12, 16, 1, 2, C[2]); P(19, 16, 1, 2, C[2]); P(20, 17, 2, 8, C[2]); P(20, 25, 2, 1, '#8a3a2a'); }
    else if (est === 'coque') { P(12, 14, 8, 2, C[2]); P(12, 14, 8, 1, C[3]); P(14, 12, 4, 2, C[2]); P(12, 16, 1, 2, C[2]); P(19, 16, 1, 2, C[2]); }
    else if (est === 'touca') { P(11, 13, 10, 4, C[3]); P(11, 16, 10, 1, C[2]); }
    else if (est === 'coifa') { P(11, 14, 10, 2, C[3]); P(11, 16, 1, 5, C[3]); P(20, 16, 1, 5, C[3]); P(12, 21, 8, 1, C[2]); }
    else if (est === 'veu') { P(11, 14, 10, 2, C[3]); P(11, 16, 2, 11, C[3]); P(19, 16, 2, 11, C[3]); P(11, 16, 1, 11, C[2]); P(20, 16, 1, 11, C[2]); }
    else if (est === 'capuz') { P(11, 13, 10, 3, C[2]); P(11, 16, 1, 6, C[2]); P(20, 16, 1, 6, C[2]); P(10, 22, 12, 2, C[2]); P(12, 14, 8, 1, C[3]); }
    else P(13, 15, 6, 1, pele[4]);   // careca: brilho
    return;
  }

  // ---- de lado (desenhado virado para a direita) ----
  const passo = q === 0 ? 0 : 1, fr = q === 1 ? 1 : -1;
  if (!saia || barra < 34) {
    P(14 + passo * fr, 30, 3, 5, calca[1]); P(15 - passo * fr, 30, 3, 5, calca[2]);
  }
  P(14 + passo * fr, 35, 4, 2, bota[1]); P(15 - passo * fr, 35, 4, 2, bota[2]);
  const t0 = 13, tw = fem ? 6 : 7;
  P(t0, 22, tw, Math.min(barra, 29) - 21, pano[2]);
  if (barra > 29) for (let y = 30; y <= barra; y++) { const a = roupa === 'vestido' || roupa === 'habito' ? Math.min(2, (y - 29) >> 1) : 0; P(t0 - a, y, tw + a * 2, 1, y === barra ? pano[1] : pano[2]); }
  P(t0, 22, tw, 1, pano[3]);
  if (roupa === 'camisa') P(t0, 28, tw, 2, calca[1]); else if (roupa === 'habito') P(t0, 27, tw, 1, '#c8b88a'); else P(t0, 27, tw, 1, bota[1]);
  if (fem) P(t0 + tw, 24, 1, 2, pano[2]);
  // braço balança com o passo
  const bx = 15 + (q === 0 ? 0 : fr);
  P(bx, 22, 2, 6, pano[1]); P(bx, 28, 2, 2, pele[3]);
  // cabeça (olha para a direita)
  P(13, 15, 7, 7, pele[3]); P(13, 21, 7, 1, pele[2]);
  P(18, 18, 1, 2, OLHO); P(20, 19, 1, 1, pele[3]);   // olho e nariz
  if (fem) P(19, 20, 1, 1, LABIO);
  if (v.barba) {
    const b = v.barba;
    if (b === 'bigode' || b === 'cavanhaque') P(18, 19, 3, 1, cab[2]);
    if (b === 'cavanhaque') P(18, 21, 2, 2, cab[2]);
    if (b === 'rala') P(17, 20, 3, 2, cab[1]);
    if (b === 'cheia' || b === 'longa') { P(16, 19, 4, 3, cab[2]); P(17, 22, 3, 1, cab[2]); }
    if (b === 'longa') P(17, 23, 3, 2, cab[2]);
  }
  const C = corC;
  if (est === 'tonsura') { P(13, 16, 3, 3, C[2]); P(13, 15, 7, 1, C[1]); }
  else if (est === 'rapado') P(13, 15, 6, 1, C[1]);
  else if (est === null || est === undefined) P(14, 15, 4, 1, pele[4]);
  else if (COBRE[est]) {
    P(12, 13, 8, 3, C[3]); P(12, 16, 3, est === 'touca' ? 1 : 6, C[3]);
    if (est === 'veu') P(12, 16, 3, 11, C[3]);
    if (est === 'capuz') { P(12, 13, 8, 3, C[2]); P(12, 16, 3, 7, C[2]); P(12, 22, 5, 2, C[2]); }
    if (est === 'coifa') P(13, 21, 6, 1, C[2]);
  } else {
    P(13, 14, 7, 2, C[2]); P(13, 14, 7, 1, C[3]); P(13, 16, 3, 3, C[2]);
    if (est === 'franja') P(18, 16, 2, 1, C[2]);
    if (est === 'cacheado') { P(12, 13, 8, 3, C[2]); P(12, 16, 3, 4, C[2]); }
    if (est === 'longo') P(12, 16, 3, 8, C[2]);
    if (est === 'tranca') { P(12, 17, 2, 9, C[2]); P(12, 26, 2, 1, '#8a3a2a'); }
    if (est === 'coque') P(11, 14, 3, 3, C[2]);
  }
}

// contorno escuro de 1 px em volta de tudo (por fora)
export function contornar(c) {
  const g = c.getContext('2d', { willReadFrequently: true }), W = c.width, H = c.height;
  const im = g.getImageData(0, 0, W, H), d = im.data, a = (x, y) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 0;
  const marca = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) marca.push(x, y);
  g.fillStyle = CONTORNO;
  for (let i = 0; i < marca.length; i += 2) g.fillRect(marca[i], marca[i + 1], 1, 1);
}

// devolve uma folha desenhada no formato de sprite ({ imagens, brancas, folha })
export function montarBoneco(assets, v) {
  const chave = chaveBoneco(v);
  let s = cache.get(chave);
  if (s) return s;
  const kit = ESTILO_BONECO === 'grok' ? montarBonecoKit(assets, v) : null;
  const c = kit ?? document.createElement('canvas');
  if (!kit) desenharFolha(c, v);
  // silhueta branca (piscar ao levar golpe)
  const b = document.createElement('canvas'); b.width = c.width; b.height = 40;
  const gb = b.getContext('2d'); gb.drawImage(c, 0, 0); gb.globalCompositeOperation = 'source-in'; gb.fillStyle = '#fff'; gb.fillRect(0, 0, b.width, 40);
  s = { imagens: [c], brancas: [b], folha: { quadro: [32, 40], pes: [16, 36], quadrosPorDirecao: 3 }, chave };
  cache.set(chave, s);
  return s;
}

function desenharFolha(c, v) {
  c.width = 32 * 12; c.height = 40;
  const g = c.getContext('2d');
  const q1 = document.createElement('canvas'); q1.width = 32; q1.height = 40;
  const gq = q1.getContext('2d');
  for (let dir = 0; dir < 4; dir++) for (let q = 0; q < 3; q++) {
    gq.clearRect(0, 0, 32, 40);
    quadroBoneco(gq, v, dir === 1 ? 2 : dir, q);
    contornar(q1);
    const x = (dir * 3 + q) * 32;
    if (dir === 1) { g.save(); g.translate(x + 32, 0); g.scale(-1, 1); g.drawImage(q1, 0, 0); g.restore(); }   // esquerda = espelho
    else g.drawImage(q1, x, 0);
  }
}

// NPCs com folha pronta (pers_*) ganham um boneco do mesmo estilo, fixo pelo nome
const VISUAL_NPC = {
  guard: { roupa: 'camisa', corRoupa: 'garanca', corCalca: 'castanho', equip: { torso: 'cota_malha', cabeca: 'elmo_nasal' } },
  priest: { roupa: 'habito', corRoupa: 'preto_monge', corCalca: 'pardo', cabelo: 'tonsura' },
  lord: { roupa: 'longa', corRoupa: 'anil', corCalca: 'castanho', barba: 'cheia' },
  trader: { roupa: 'camisa', corRoupa: 'verde_musgo', corCalca: 'pardo' },
  citizen: {},
};
export function visualDeNpc(sprite, nome = '') {
  let h = 2166136261; for (const ch of String(nome) + sprite) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rng = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296);
  const tipo = Object.keys(VISUAL_NPC).find((k) => String(sprite).includes(k)) ?? 'citizen';
  const extra = VISUAL_NPC[tipo];
  const sexo = tipo === 'citizen' && rng() < 0.4 ? 'f' : 'm';
  const v = visualPadrao(sexo, 'campones', rng);
  if (tipo === 'citizen') v.corRoupa = OPCOES_KIT.pano[Math.floor(rng() * OPCOES_KIT.pano.length)];
  const { equip, ...resto } = extra;
  return { v: { ...v, ...resto }, equip: equip ?? {} };
}

export function chaveBoneco(v) { return `kit#${v.sexo}#${v.pele}#${v.cabelo}#${v.corCabelo}#${v.barba}#${v.roupa}#${v.corRoupa}#${v.corCalca}`; }

// Folha a usar para um personagem: o boneco montado (kit) ou a folha pronta do manifesto
export function folhaDe(assets, sprite, visual) {
  const v = visual?.kit ? visual : visualDeNpc(sprite, '').v;   // sem aparência: boneco do tipo da folha antiga
  const b = montarBoneco(assets, v);
  return { s: b, id: b.chave };
}

// Aparência das versões antigas (pintura por cima da folha) → kit
export function converterVisual(v, origem = 'campones') {
  if (!v || v.kit) return v ?? null;
  const sexo = v.sexo === 'm' ? 'f' : 'm';
  const base = visualPadrao(sexo, origem, () => 0);
  return { ...base, pele: OPCOES_KIT.pele[v.pele ?? 0] ?? 'clara', corCabelo: ['preto', 'castanho', 'ruivo', 'loiro', 'grisalho', 'branco'][v.cabelo ?? 1] ?? 'castanho', barba: sexo === 'm' ? [null, 'rala', 'cheia'][v.barba ?? 0] : null };
}

// Monta uma folha de 12 quadros (baixo, esquerda, direita, cima × 3) a partir de
// uma função que desenha a direita/baixo/cima; a esquerda é o espelho da direita.
export function folhaPorCodigo(qw, qh, pes, desenhar, extra = {}) {
  const c = document.createElement('canvas'); c.width = qw * 12; c.height = qh;
  const g = c.getContext('2d');
  const q1 = document.createElement('canvas'); q1.width = qw; q1.height = qh;
  const gq = q1.getContext('2d');
  for (let dir = 0; dir < 4; dir++) for (let q = 0; q < 3; q++) {
    gq.clearRect(0, 0, qw, qh);
    desenhar(gq, dir === 1 ? 2 : dir, q);
    contornar(q1);
    const x = (dir * 3 + q) * qw;
    if (dir === 1) { g.save(); g.translate(x + qw, 0); g.scale(-1, 1); g.drawImage(q1, 0, 0); g.restore(); }
    else g.drawImage(q1, x, 0);
  }
  const b = document.createElement('canvas'); b.width = c.width; b.height = qh;
  const gb = b.getContext('2d'); gb.drawImage(c, 0, 0); gb.globalCompositeOperation = 'source-in'; gb.fillStyle = '#fff'; gb.fillRect(0, 0, b.width, qh);
  return { imagens: [c], brancas: [b], folha: { quadro: [qw, qh], pes, quadrosPorDirecao: 3 }, ...extra };
}
