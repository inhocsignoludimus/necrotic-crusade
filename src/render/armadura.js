// =====================================================================
// ARMADURA NO PERSONAGEM (camada pintada por cima da folha)
// Não precisa de folha nova: pega o quadro do personagem e repinta as
// faixas do corpo (cabeça, tronco, pernas, pés) com a cor e o padrão da
// peça vestida — malha xadrez, placa com brilho, couro, pano. O contorno
// preto e o rosto ficam. Cada combinação vira um canvas em cache.
// Faixas medidas nas folhas 32×40 do pacote (cabeça 15-21, tronco 22-29,
// pernas 30-34, pés 35-36); outras alturas escalam na proporção.
// =====================================================================
import { ARMADURAS } from '../jogo/armaduras.js';

const cache = new Map();
const OURO = [214, 172, 72];

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const lum = (r, g, b) => (0.3 * r + 0.59 * g + 0.11 * b) / 255;
const ehPele = (r, g, b) => r > 150 && g > 100 && r > g && g > b && r - b > 40;

// Assinatura do que aparece (para o cache)
export function chaveVisual(equip, visual = null) {
  return ['cabeca', 'costas', 'torso', 'maos', 'pernas', 'pes'].map((k) => equip[k] ?? '').join('|') + (visual ? `#${visual.sexo}${visual.pele}${visual.cabelo}${visual.barba}` : '');
}

// ---------- aparência escolhida na criação (sexo, pele, cabelo, barba) ----------
// tons de pele e de cabelo: [sombra, base, brilho]
export const PELES = [['#b8846a', '#e9bf9b', '#f7dcc0'], ['#a06a4c', '#d39f78', '#e9c09a'], ['#7e5036', '#b07a52', '#cc966a'], ['#5e3a26', '#8a5a3a', '#a8714a'], ['#3a2418', '#5c3a26', '#7a5034']];
export const CABELOS = [['#14100e', '#2a2220', '#3e3430'], ['#3a2414', '#5e3a1e', '#7e5230'], ['#6e2a12', '#a8461e', '#cc6a34'], ['#9a7a3a', '#d8b860', '#f0dc94'], ['#5e5e5e', '#8e8e8e', '#b8b8b8'], ['#a8a8a0', '#d8d8d0', '#f4f4ee']];
export const NOMES_PELE = ['Clara', 'Morena clara', 'Morena', 'Parda', 'Escura'];
export const NOMES_CABELO = ['Preto', 'Castanho', 'Ruivo', 'Loiro', 'Grisalho', 'Branco'];
export const NOMES_BARBA = ['Sem barba', 'Barba curta', 'Barba cheia'];

export function temVisual(equip) {
  return Object.values(equip).some((id) => id && ARMADURAS[id]?.visual);
}

// Corpo com saia (vestido, túnica, batina)? Mede a largura da linha 32 do quadro 0:
// de calça tem ~6 px, de saia 9 px ou mais. Vale para a folha inteira; fica em cache.
const vestidos = new Map();
function ehVestido(s, idSprite, qw, qh) {
  let v = vestidos.get(idSprite);
  if (v !== undefined) return v;
  const c = document.createElement('canvas'); c.width = qw; c.height = qh;
  const g = c.getContext('2d'); g.drawImage(s.imagens[0], 0, 0, qw, qh, 0, 0, qw, qh);
  const dd = g.getImageData(0, Math.round(32 * qh / 40), qw, 1).data;
  let n = 0; for (let x = 0; x < qw; x++) if (dd[x * 4 + 3]) n++;
  v = n >= 9 * qw / 32; vestidos.set(idSprite, v);
  return v;
}

// Devolve um canvas qw×qh com o quadro vestido
export function quadroVestido(s, idSprite, idx, direcao, equip, visual = null) {
  const chave = `${idSprite}#${idx}#${chaveVisual(equip, visual)}`;
  let c = cache.get(chave);
  if (c) return c;
  if (cache.size > 600) cache.clear();
  const [qw, qh] = s.folha.quadro;
  c = document.createElement('canvas'); c.width = qw; c.height = qh;
  const g = c.getContext('2d');
  g.drawImage(s.imagens[0], idx * qw, 0, qw, qh, 0, 0, qw, qh);
  const im = g.getImageData(0, 0, qw, qh), d = im.data;
  const k = qh / 40;
  const linha = (y) => Math.round(y * k);
  const px = (x, y) => (y * qw + x) * 4;
  const peca = (esp) => { const id = equip[esp]; return id ? ARMADURAS[id]?.visual : null; };

  // pinta um pixel conforme o padrão da peça
  const pintar = (x, y, v, y0) => {
    const i = px(x, y);
    if (d[i + 3] === 0) return;
    const L = lum(d[i], d[i + 1], d[i + 2]);
    if (L < 0.07) return;                        // contorno fica
    const [base, sombra, brilho] = v.cor.map(hex);
    let cor = L < 0.28 ? sombra : L > 0.62 ? brilho : base;
    if (v.tipo === 'malha' || v.tipo === 'pernas' && v.cor[0] === '#8d939a') cor = y === y0 ? brilho : (y % 2 === 0 && (x + (y >> 1)) % 2) ? sombra : base;   // fileiras de anéis, sem xadrez
    if (v.tipo === 'placa') {
      const borda = d[i - 1] === 0 || d[i + 7] === 0;   // alfa do vizinho da esquerda e da direita
      cor = borda ? sombra : base;
      if (y === y0) cor = brilho;
    }
    if ((v.ouro || v.acento) && (y === y0 || (x === Math.floor(qw / 2) && v.tipo !== 'pernas' && v.tipo !== 'pes' && v.tipo !== 'maos'))) cor = v.acento ? hex(v.acento) : OURO;   // sem listra dourada contínua do elmo aos pés
    d[i] = cor[0]; d[i + 1] = cor[1]; d[i + 2] = cor[2];
  };
  const faixa = (y0, y1, v, filtro = null) => {
    for (let y = linha(y0); y <= linha(y1) && y < qh; y++)
      for (let x = 0; x < qw; x++) if (!filtro || filtro(x, y)) pintar(x, y, v, linha(y0));
  };

  if (visual) pintarAparencia(d, qw, qh, direcao, visual, linha, px, s.imagens[0]);

  // capa: só aparece de costas (cobre tronco e pernas)
  const capa = peca('costas');
  const torso = peca('torso'), pernas = peca('pernas'), pes = peca('pes'), maos = peca('maos'), cab = peca('cabeca');
  if (pernas) {
    // vestido/túnica/batina: a perneira não repinta a saia; só a canela que aparece abaixo da barra (linha 34)
    if (!ehVestido(s, idSprite, qw, qh)) faixa(30, 34, pernas);
    else {
      const larg = (y) => { let n = 0; for (let x = 0; x < qw; x++) if (d[px(x, y) + 3]) n++; return n; };
      if (larg(linha(34)) <= larg(linha(35)) - 2) faixa(34, 34, pernas);
    }
  }
  if (pes) faixa(35, 36, pes);
  if (torso) faixa(22, 29, torso);
  if (maos && !torso) faixa(27, 29, maos, (x) => x < qw * 0.41 || x >= qw * 0.59);   // mãos: colunas 10-12 e 19-21
  if (maos && torso) faixa(27, 29, maos, (x) => x < qw * 0.41 || x >= qw * 0.59);
  if (capa && direcao === 3) faixa(22, 33, capa);

  // cabeça: elmo cobre o cabelo e ganha 1 px de altura; o fechado cobre o rosto com uma fenda
  if (cab) {
    const y0 = linha(15), y1 = cab.tipo === 'elmo_fechado' ? linha(21) : cab.tipo === 'capuz' ? linha(21) : linha(17);
    const cols = [];
    for (let x = 0; x < qw; x++) if (d[px(x, y0) + 3] > 0) cols.push(x);
    for (let y = y0; y <= y1; y++) {
      // capuz: cobre o alto e a volta da cabeça; o rosto fica de fora (de costas cobre tudo)
      let xa = 0, xb = qw - 1;
      while (xa < qw && !d[px(xa, y) + 3]) xa++;
      while (xb >= 0 && !d[px(xb, y) + 3]) xb--;
      for (let x = 0; x < qw; x++) {
      const i = px(x, y);
      if (d[i + 3] === 0) continue;
      if (cab.tipo === 'capuz' && y > linha(16) && direcao !== 3) {
        // de frente o rosto fica todo de fora; de lado, só a nuca é coberta
        const borda = direcao === 0 ? false : direcao === 2 ? x <= xa + 1 : x >= xb - 1;
        if (!borda) continue;
      }
      if (cab.tipo === 'elmo' && y > linha(17)) continue;
      if (cab.tipo === 'elmo_fechado' && direcao !== 3 && y === linha(18)) { d[i] = 20; d[i + 1] = 20; d[i + 2] = 24; continue; }   // fenda
      pintar(x, y, cab, y0);
      }
    }
    // capuz: o pano passa 1 px para fora da cabeça (lados e topo) e cai nos ombros
    if (cab.tipo === 'capuz') {
      const [cb, cs] = cab.cor.map(hex);
      const por = (x, y, c) => { if (x < 0 || x >= qw || y < 0 || y >= qh) return; const i = px(x, y); if (d[i + 3]) return; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
      const ext = [];
      for (let y = y0; y <= y1; y++) { let xa = 0, xb = qw - 1; while (xa < qw && !d[px(xa, y) + 3]) xa++; while (xb >= 0 && !d[px(xb, y) + 3]) xb--; ext.push([y, xa, xb]); }
      const [, ta, tb] = ext[0];
      for (let x = ta; x <= tb; x++) por(x, y0 - 1, cb);
      for (const [y, xa, xb] of ext) if (xa <= xb) { por(xa - 1, y, direcao === 2 ? cb : cs); por(xb + 1, y, direcao === 1 ? cb : cs); }
      const yo = linha(22);   // gola sobre os ombros
      for (let x = 0; x < qw; x++) { const i = px(x, yo); if (d[i + 3]) { const c = cb; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; } }
    }
    // nasal do elmo, de frente
    if (cab.tipo === 'elmo' && direcao === 0) { const cx = Math.floor(qw / 2); for (const y of [linha(18), linha(19)]) { const i = px(cx, y); if (d[i + 3]) { const c2 = hex(cab.cor[0]); d[i] = c2[0]; d[i + 1] = c2[1]; d[i + 2] = c2[2]; } } }
    // 1 px a mais em cima (o elmo é maior que a cabeça)
    if (y0 > 0 && cols.length) {
      const [b, , br] = cab.cor.map(hex);
      for (const x of cols.slice(1, -1)) { const i = px(x, y0 - 1); d[i] = br[0]; d[i + 1] = br[1]; d[i + 2] = br[2]; d[i + 3] = 255; }
      for (const x of [cols[0], cols[cols.length - 1]]) { const i = px(x, y0 - 1); d[i] = 0; d[i + 1] = 0; d[i + 2] = 0; d[i + 3] = 255; }
      if (cab.ouro || cab.acento) { const o = cab.acento ? hex(cab.acento) : OURO, i = px(Math.floor(qw / 2), y0 - 1); d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; }
      void b;
    }
  }
  g.putImageData(im, 0, 0);
  return c;
}

// Repinta pele e cabelo e põe barba ou cabelo comprido, direto nos pixels do quadro.
// A arte do pacote usa paleta fixa: a cor da pele é a do rosto (linha 18, centro,
// no quadro de frente) e a do cabelo é a do alto da cabeça (linha 15). Tons
// parecidos com essas cores (sombras) viram sombra/base/brilho do tom escolhido.
const refs = new WeakMap();
function referencias(img, qw, linha) {
  let r = refs.get(img);
  if (r) return r;
  const c = document.createElement('canvas'); c.width = qw; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, qw, 0, qw, img.height, 0, 0, qw, img.height);   // quadro 1 (de frente, parado)
  const d = g.getImageData(0, 0, qw, img.height).data;
  const cor = (x, y) => { const i = (y * qw + x) * 4; return d[i + 3] ? [d[i], d[i + 1], d[i + 2]] : null; };
  const pele = cor(qw >> 1, linha(18)), cabelo = cor(qw >> 1, linha(15));
  // capacete ou capuz (passa da altura da cabeça): não é cabelo, não repinta
  const elmo = !!cor(qw >> 1, linha(14)) || !!cor((qw >> 1) - 1, linha(14));
  r = { pele, cabelo: cabelo && pele && !elmo && dist(cabelo, pele) > 40 ? cabelo : null };
  refs.set(img, r);
  return r;
}
const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);

function pintarAparencia(d, qw, qh, dir, v, linha, px, img) {
  const ref = referencias(img, qw, linha);
  if (!ref.pele) return;
  const pele = PELES[v.pele ?? 0].map(hex), cab = CABELOS[v.cabelo ?? 1].map(hex);
  const Lp = lum(...ref.pele), Lc = ref.cabelo ? lum(...ref.cabelo) : 0.5;
  const tom = (ramp, L, Lref) => (L < Lref * 0.86 ? ramp[0] : L > Lref * 1.14 ? ramp[2] : ramp[1]);
  const pinta = (i, c) => { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
  // 1. troca as cores de pele e de cabelo em todo o quadro
  const yCabelo = linha(26) * qw * 4;   // cabelo só da cabeça aos ombros (roupa de cor parecida fica)
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const c = [d[i], d[i + 1], d[i + 2]], L = lum(...c);
    if (dist(c, ref.pele) < 60 && L > 0.12) pinta(i, tom(pele, L, Lp));
    else if (ref.cabelo && i < yCabelo && dist(c, ref.cabelo) < 50) pinta(i, tom(cab, L, Lc));
  }
  // colunas do rosto/cabeça (linha 18)
  const cols = [];
  for (let x = 0; x < qw; x++) if (d[px(x, linha(18)) + 3] > 0) cols.push(x);
  if (!cols.length) return;
  const c0 = cols[0], c1 = cols[cols.length - 1], meio = (c0 + c1) / 2;
  const ehPeleAgora = (i) => dist([d[i], d[i + 1], d[i + 2]], pele[1]) < 5 || dist([d[i], d[i + 1], d[i + 2]], pele[0]) < 5 || dist([d[i], d[i + 1], d[i + 2]], pele[2]) < 5;
  // 2. cabelo comprido (mulher): desce dos dois lados até os ombros; de costas, cobre a nuca
  if (v.sexo === 'm') {
    const yFim = linha(dir === 3 ? 24 : 23);
    for (let y = linha(15); y <= yFim; y++) {
      const xs = dir === 3 ? Array.from({ length: c1 - c0 + 3 }, (_, k) => c0 - 1 + k)
        : dir === 0 ? [c0 - 1, c1 + 1] : dir === 1 ? [c1, c1 + 1] : [c0 - 1, c0];
      for (const x of xs) {
        if (x < 0 || x >= qw) continue;
        if (dir === 3 && y > linha(22) && (x === c0 - 1 || x === c1 + 1)) continue;
        pinta(px(x, y), tom(cab, (x + y) % 3 === 0 ? 0.2 : 0.5, 0.5));
      }
    }
  }
  // 3. barba (homem): parte de baixo do rosto; os olhos ficam
  if (v.sexo !== 'm' && v.barba && dir !== 3) {
    const linhas = v.barba === 2 ? [linha(20), linha(21), linha(22)] : [linha(21)];
    for (const y of linhas) for (let x = c0; x <= c1; x++) {
      if (dir === 1 && x > meio + 1) continue;
      if (dir === 2 && x < meio - 1) continue;
      const i = px(x, y);
      if (y === linha(22)) { if (Math.abs(x - meio) > 1.6) continue; pinta(i, tom(cab, 0.45, 0.5)); continue; }   // ponta da barba no peito
      if (!d[i + 3] || !(ehPeleAgora(i) || y === linha(21))) continue;
      pinta(i, tom(cab, (x + y) % 2 ? 0.42 : 0.55, 0.5));
    }
    if (v.barba === 1) for (const x of [c0, c1]) { const i = px(x, linha(20)); if (d[i + 3] && dir === 0) pinta(i, tom(cab, 0.5, 0.5)); }   // costeletas
  }
}
