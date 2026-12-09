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
import { desenharCorpo } from './corpo.js';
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
  const pele = PALETAS.pele[v.pele] ?? PALETAS.pele.clara;
  const cab = PALETAS.cabelo[v.corCabelo] ?? PALETAS.cabelo.castanho;
  const pano = PALETAS.pano[v.corRoupa] ?? PALETAS.pano.la_crua;
  const calca = PALETAS.pano[v.corCalca] ?? PALETAS.pano.pardo;
  const tecido = PALETAS.pano[v.corRoupa === 'linho' ? 'la_crua' : 'linho'];
  const r3 = (r) => [r[1], r[2], r[3]];
  desenharCorpo(g, {
    pele: [pele[2], pele[3], pele[4]], cabelo: r3(cab), roupa: r3(pano), calca: r3(calca), bota: [PALETAS.couro_sapato[1]],
    sexo: v.sexo, estilo: v.cabelo, barba: v.barba, tipoRoupa: v.roupa ?? 'tunica', cobertura: r3(tecido),
  }, dir, q);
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
    quadroBoneco(gq, v, dir === 1 ? 2 : dir, q);   // sem contorno: o estilo é limpo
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
export function folhaPorCodigo(qw, qh, pes, desenhar, extra = {}, comContorno = false) {
  const c = document.createElement('canvas'); c.width = qw * 12; c.height = qh;
  const g = c.getContext('2d');
  const q1 = document.createElement('canvas'); q1.width = qw; q1.height = qh;
  const gq = q1.getContext('2d');
  for (let dir = 0; dir < 4; dir++) for (let q = 0; q < 3; q++) {
    gq.clearRect(0, 0, qw, qh);
    desenhar(gq, dir === 1 ? 2 : dir, q);
    if (comContorno) contornar(q1);
    const x = (dir * 3 + q) * qw;
    if (dir === 1) { g.save(); g.translate(x + qw, 0); g.scale(-1, 1); g.drawImage(q1, 0, 0); g.restore(); }
    else g.drawImage(q1, x, 0);
  }
  const b = document.createElement('canvas'); b.width = c.width; b.height = qh;
  const gb = b.getContext('2d'); gb.drawImage(c, 0, 0); gb.globalCompositeOperation = 'source-in'; gb.fillStyle = '#fff'; gb.fillRect(0, 0, b.width, qh);
  return { imagens: [c], brancas: [b], folha: { quadro: [qw, qh], pes, quadrosPorDirecao: 3 }, ...extra };
}
