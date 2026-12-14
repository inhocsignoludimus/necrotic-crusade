// =====================================================================
// FERRAMENTAS DE DESENHO DA UI
// Grade de projeto 640x360 "nativos", escalada por inteiro (UI_ESCALA).
// Pixel art sempre com imageSmoothingEnabled = false. Texto é desenhado
// em resolução de tela: tamanho de tela = tamanho_da_spec × escala / 3
// (a spec mede as fontes em 1080p, onde a escala é 3).
// =====================================================================
import { UI } from './assetsUi.js';

export const COR = {
  ouro: '#E8C873', claro: '#E8DCC0', mudo: '#A89A7A', tinta: '#341F10', tintaVerm: '#82180F',
  vigor: '#96C8CD', alerta: '#C84632', positivo: '#96C88C', titulo: '#F6E2AA', laranja: '#DC965A',
  pal: {
    ferro: ['#1c1d21', '#2e3036', '#4a4d55', '#6e727a', '#9a9ea6', '#c8ccd2'],
    ouro: ['#3e2a0c', '#6b4a16', '#9a6c22', '#c99633', '#e8bd52', '#ffe39a'],
    perg: ['#6e5634', '#8f7448', '#b39566', '#cfb582', '#e2cd9d', '#efe0b8'],
    sangue: ['#2a0707', '#4f0e0e', '#7d1616', '#ad241c', '#d8452e', '#ff8a66'],
    verde: ['#1b2614', '#2f4220', '#4d6a31', '#76924a', '#a7bf73'],
    azul: ['#0e1a2e', '#1b3354', '#2d5487', '#4f81b8', '#8dbbe0'],
    osso: ['#5b5446', '#8c8270', '#bdb49c', '#e6dfc8'],
    madeira: ['#2a1a0e', '#4a2f18', '#6e4724', '#94653a', '#b98a55'],
  },
};

// Bordas de 9-slice de cada moldura (px nativos)
export const BORDA = {
  painel_couro: 12, painel_couro_ouro: 12, painel_pedra: 8, pergaminho: 12, slot_normal: 3, slot_hover: 3, slot_bloqueado: 3, slot_ok: 3,
  botao: 3, botao_ativo: 3, botao_premido: 3, aba_ativa: 6, aba_inativa: 6, tooltip: 4, barra_moldura: 3, faixa_lugar: 12,
};

// Tamanho da interface escolhido nas Opções (multiplica a escala automática)
let MULT_UI = 1;
export function definirEscalaUi(m) { MULT_UI = m || 1; }

// Tela da UI para este quadro: escala e origens das âncoras (px CSS).
// A escala acompanha o tamanho da janela em degraus de 0,25 (antes era só
// inteira: numa janela de notebook ficava em 1× e tudo minúsculo).
export function tela(l, a) {
  const s = Math.max(1, Math.round(Math.min(l / 640, a / 360) * MULT_UI * 4) / 4);
  const ox = Math.round((l - 640 * s) / 2);      // âncoras de centro (BC, TC, C)
  const oxR = l - 640 * s;                        // âncoras da direita (TR, BR)
  const oyB = a - 360 * s;                        // âncoras de baixo (BL, BC, BR)
  return {
    s, l, a, ox, oxR, oyB,
    // converte coordenadas nativas em px de tela conforme a âncora
    X: { tl: (x) => x * s, c: (x) => ox + x * s, tr: (x) => oxR + x * s },
    Y: { t: (y) => y * s, b: (y) => oyB + y * s, c: (y) => Math.round((a - 360 * s) / 2) + y * s },
  };
}

// Fonte em px de tela a partir do tamanho da spec
export function fonte(T, tam, familia = 'Alegreya', peso = 400, italico = false) {
  // textos miúdos da spec (12–19) crescem mais que os grandes: legíveis no PC
  // (só a partir da escala 1,5: no celular as caixas foram medidas para o tamanho original)
  const k = Math.min(1, Math.max(0, (T.s - 1) / 0.75));
  const t = tam < 20 ? tam + (20 - (20 - tam) * 0.45 - tam) * k : tam;
  const px = Math.max(T.s >= 1.5 ? 10 : 8, Math.round((t * T.s) / 3));
  return `${italico ? 'italic ' : ''}${peso} ${px}px "${familia}", Georgia, serif`;
}
export const F = {
  cinzel: (T, tam, peso = 700) => fonte(T, tam, 'Cinzel', peso),
  alegreya: (T, tam, peso = 400) => fonte(T, tam, 'Alegreya', peso),
  italico: (T, tam, peso = 400) => fonte(T, tam, 'Alegreya', peso, true),
  fraktur: (T, tam) => fonte(T, tam, 'UnifrakturMaguntia', 400),
};

// Texto com sombra (+2,+2 px de tela em 1080p, alfa 0,8)
export function texto(ctx, T, s, x, y, cor = COR.claro, alinhar = 'left', base = 'top', sombra = true) {
  ctx.textAlign = alinhar; ctx.textBaseline = base;
  if (sombra) { const d = Math.max(1, Math.round((2 * T.s) / 3)); ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillText(s, x + d, y + d); }
  ctx.fillStyle = cor; ctx.fillText(s, x, y);
}

// Quebra de linha por largura (px de tela). Retorna as linhas.
export function quebrar(ctx, s, larg) {
  const linhas = [];
  for (const par of String(s).split('\n')) {
    let atual = '';
    for (const p of par.split(' ')) {
      const t = atual ? atual + ' ' + p : p;
      if (ctx.measureText(t).width > larg && atual) { linhas.push(atual); atual = p; } else atual = t;
    }
    linhas.push(atual);
  }
  return linhas;
}

// Parágrafo: desenha e devolve o y (px de tela) logo abaixo
export function paragrafo(ctx, T, s, x, y, larg, cor, entre, sombra = false) {
  for (const ln of quebrar(ctx, s, larg)) { texto(ctx, T, ln, x, y, cor, 'left', 'top', sombra); y += entre; }
  return y;
}

// 9-slice: (x, y, w, h) em px de TELA; b = borda em px nativos
export function nove(ctx, T, nome, x, y, w, h, b = BORDA[nome] ?? 4) {
  const img = UI.mold(nome);
  if (!img) { ctx.fillStyle = 'rgba(20,16,12,0.9)'; ctx.fillRect(x, y, w, h); return; }
  const s = T.s, W = img.width, H = img.height, bs = Math.round(b * s);
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const cw = W - 2 * b, ch = H - 2 * b;
  const sx = [0, b, W - b], sw = [b, cw, b], dx = [x, x + bs, x + w - bs], dw = [bs, w - 2 * bs, bs];
  const sy = [0, b, H - b], sh = [b, ch, b], dy = [y, y + bs, y + h - bs], dh = [bs, h - 2 * bs, bs];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    if (dw[i] <= 0 || dh[j] <= 0) continue;
    ctx.drawImage(img, sx[i], sy[j], sw[i], sh[j], dx[i], dy[j], dw[i], dh[j]);
  }
}

// 3-slice horizontal (faixa, abas)
export function tres(ctx, T, nome, x, y, w, h, b = BORDA[nome] ?? 6) {
  const img = UI.mold(nome);
  if (!img) return;
  const s = T.s, W = img.width, H = img.height, bs = Math.round(b * s);
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  ctx.drawImage(img, 0, 0, b, H, x, y, bs, h);
  ctx.drawImage(img, b, 0, W - 2 * b, H, x + bs, y, w - 2 * bs, h);
  ctx.drawImage(img, W - b, 0, b, H, x + w - bs, y, bs, h);
}

// Imagem inteira em escala nativa (x, y em px de tela)
export function img(ctx, T, nome, x, y, alfa = 1) {
  const im = UI.mold(nome);
  if (!im) return;
  if (alfa !== 1) { ctx.save(); ctx.globalAlpha *= alfa; }
  ctx.drawImage(im, Math.round(x), Math.round(y), Math.round(im.width * T.s), Math.round(im.height * T.s));
  if (alfa !== 1) ctx.restore();
}

// Ícone de 16 px: original da UI ou, na falta, o do pacote (assets.get)
export function icone(ctx, T, nome, x, y, mult = 1, alfa = 1, assets = null) {
  let im = UI.ic(nome);
  if (!im && assets) { const s = assets.get('ic_' + nome); im = s?.imagens?.[0] ?? null; }
  if (!im) return false;
  ctx.save();
  ctx.globalAlpha *= alfa;
  ctx.drawImage(im, x, y, 16 * T.s * mult, 16 * T.s * mult);
  ctx.restore();
  return true;
}

// Slot (9-slice de 18 px, borda 3)
export const slot = (ctx, T, x, y, w, h, tipo = 'normal') => nove(ctx, T, 'slot_' + tipo, x, y, w, h, 3);

// Barra com moldura (preenchimento por fillRect, 2 px de margem)
export function barra(ctx, T, x, y, w, h, f, cor = COR.pal.ouro[4], fundo = 'rgba(0,0,0,0.5)') {
  nove(ctx, T, 'barra_moldura', x, y, w, h, 3);
  const m = 2 * T.s;
  ctx.fillStyle = fundo; ctx.fillRect(x + m, y + m, w - 2 * m, h - 2 * m);
  ctx.fillStyle = cor; ctx.fillRect(x + m, y + m, Math.round((w - 2 * m) * Math.max(0, Math.min(1, f))), h - 2 * m);
}

export const dentro = (mx, my, r) => r && mx >= r.x && my >= r.y && mx < r.x + r.w && my < r.y + r.h;
