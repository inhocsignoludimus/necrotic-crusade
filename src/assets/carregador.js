// =====================================================================
// CARREGADOR DE ASSETS
// Lê o manifesto, carrega os PNGs que existirem e, para o resto, desenha
// placeholders com formas coloridas. O resto do jogo chama só:
//   desenharChao(...)        tile de chão
//   desenharTile(...)        objeto que ocupa o tile (parede, porta, cerca)
//   desenharObjeto(...)      objeto "em pé" ancorado pela base (árvore, móvel)
//   desenharPersonagem(...)  folha de 4 direções (ou placeholder que gira)
//   desenharTelhado(...)     telhado de qualquer tamanho
// Nenhum deles sabe se está usando PNG ou placeholder.
// =====================================================================
import { CONFIG } from '../config.js';
import { hash2, tom } from '../util.js';

function carregarImagem(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      console.warn(`[assets] Não achei "${src}". Usando placeholder.`);
      resolve(null);
    };
    img.src = src;
  });
}

// Silhueta branca de uma imagem (para o "pisca branco" ao levar dano)
function silhuetaBranca(img) {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

// Recorta um pedaço da imagem para virar padrão repetível
function recorte(img, x, y, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').drawImage(img, x, y, w, h, 0, 0, w, h);
  return c;
}

export async function carregarAssets(manifesto, ctxRef) {
  const sprites = {};
  const pendentes = [];
  for (const [id, def] of Object.entries(manifesto.sprites)) {
    const entrada = { id, ...def, imagens: null };
    sprites[id] = entrada;
    if (!def.src) continue;
    const lista = Array.isArray(def.src) ? def.src : [def.src];
    pendentes.push(
      Promise.all(lista.map(carregarImagem)).then((imgs) => {
        const ok = imgs.filter(Boolean);
        if (!ok.length) return;
        entrada.imagens = ok;
        prepararEntrada(entrada, ctxRef);
      })
    );
  }
  await Promise.all(pendentes);
  return new Assets(sprites);
}

// Pré-processamento por tipo de sprite
function prepararEntrada(s, ctx) {
  const img = s.imagens[0];
  if (s.folha) {
    s.brancas = s.imagens.map(silhuetaBranca);
  }
  if (s.forma === 'telhado') {
    // Extrai a textura das duas águas (topo claro, base escura) para
    // poder cobrir prédio de qualquer tamanho sem esticar os pixels.
    const w = img.width, h = img.height;
    const aw = Math.min(32, w - 8), ah = Math.min(16, (h >> 1) - 6);
    s.texTopo = recorte(img, ((w - aw) >> 1), Math.round(h * 0.25 - ah / 2), aw, ah);
    s.texBase = recorte(img, ((w - aw) >> 1), Math.round(h * 0.72 - ah / 2), aw, ah);
    s.padroes = null; // criados no primeiro desenho (precisam de um contexto)
  }
}

class Assets {
  constructor(sprites) {
    this.sprites = sprites;
  }

  // Quantos px de mundo vale 1 px de arte
  get escalaArte() { return CONFIG.TILE / CONFIG.ARTE_PX_POR_TILE; }

  get(id) {
    const s = this.sprites[id];
    if (!s) throw new Error(`[assets] Sprite "${id}" não está no manifesto.`);
    return s;
  }

  temImagem(id) { return !!this.sprites[id]?.imagens; }

  // ---------- chão ----------
  desenharChao(ctx, id, x, y, t, tx, ty) {
    const s = this.get(id);
    const v = hash2(tx, ty, 7);
    if (s.imagens) {
      ctx.drawImage(s.imagens[Math.floor(v * s.imagens.length)], x, y, t, t);
      return;
    }
    ctx.fillStyle = tom(s.cor, (v - 0.5) * 0.045);
    ctx.fillRect(x, y, t, t);
    desenharDetalheChao(ctx, s.detalhe, s.cor, x, y, t, tx, ty);
  }

  // ---------- objeto que ocupa o tile, centrado ----------
  desenharTile(ctx, id, cx, cy, t, opcoes = {}) {
    const s = this.get(id);
    ctx.save();
    ctx.translate(cx, cy);
    if (opcoes.rot) ctx.rotate(opcoes.rot);
    if (s.imagens) {
      const img = s.imagens[Math.floor((opcoes.variacao ?? 0) * s.imagens.length)];
      ctx.drawImage(img, -t / 2, -t / 2, t, t);
    } else {
      desenharPlaceholder(ctx, s, t * (s.escala ?? 1), opcoes);
    }
    ctx.restore();
  }

  // Altura em px de mundo de um objeto em pé (para saber se cobre o jogador)
  alturaObjeto(id, t) {
    const s = this.get(id);
    if (s.imagens) return s.imagens[0].height * this.escalaArte;
    return t * (s.escala ?? 1);
  }
  larguraObjeto(id, t) {
    const s = this.get(id);
    if (s.imagens) return s.imagens[0].width * this.escalaArte;
    return t * (s.escala ?? 1);
  }

  // ---------- objeto em pé, ancorado pela base (bx, by) ----------
  // A âncora do manifesto ([x, y] em px da imagem) cai em (bx, by).
  // Sem âncora: centro da base da imagem.
  desenharObjeto(ctx, id, bx, by, t, opcoes = {}) {
    const s = this.get(id);
    const alfa = opcoes.alfa ?? 1;
    if (alfa <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alfa;
    if (s.imagens) {
      const img = s.imagens[Math.floor((opcoes.variacao ?? 0) * s.imagens.length)];
      const e = this.escalaArte;
      const ax = s.ancora ? s.ancora[0] : img.width / 2;
      const ay = s.ancora ? s.ancora[1] : img.height;
      ctx.drawImage(img, Math.round(bx - ax * e), Math.round(by - ay * e), img.width * e, img.height * e);
    } else {
      const lado = t * (s.escala ?? 1);
      ctx.translate(bx, by - lado * 0.45);
      desenharPlaceholder(ctx, s, lado, opcoes);
    }
    ctx.restore();
  }

  // ---------- personagem ----------
  // (x, y) = posição dos pés. opcoes: { direcao 0..3, quadro 0..2, angulo, piscar, alfa }
  // Direções da folha: 0 = frente (baixo), 1 = esquerda, 2 = direita, 3 = costas (cima)
  desenharPersonagem(ctx, id, x, y, t, opcoes = {}) {
    const s = this.get(id);
    ctx.save();
    ctx.globalAlpha *= opcoes.alfa ?? 1;
    if (s.imagens && s.folha) {
      const [qw, qh] = s.folha.quadro;
      const [px, py] = s.folha.pes;
      const por = s.folha.quadrosPorDirecao ?? 3;
      const idx = (opcoes.direcao ?? 0) * por + (opcoes.quadro ?? 0);
      const fonte = opcoes.piscar ? s.brancas[0] : s.imagens[0];
      const e = this.escalaArte;
      // sombra no chão
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(x, y, qw * e * 0.28, qw * e * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(fonte, idx * qw, 0, qw, qh, Math.round(x - px * e), Math.round(y - py * e), qw * e, qh * e);
    } else {
      // Placeholder visto de cima, gira com a mira
      ctx.translate(x, y - t * 0.3);
      ctx.rotate(opcoes.angulo ?? 0);
      desenharPlaceholder(ctx, s, t * (s.escala ?? 1), opcoes);
    }
    ctx.restore();
  }

  // ---------- arma na mão ----------
  // (x, y) = posição da mão. angulo = direção da mira (+ balanço do golpe).
  // modo 'livre': gira o quadro 0 suavemente; espelha quando aponta para a esquerda
  //   para a lâmina/cabeça não ficar de cabeça para baixo.
  // modo '8direcoes': escolhe entre os 4 quadros pré-girados + espelhos (pixels nítidos).
  desenharArma(ctx, id, x, y, angulo, modo = 'livre') {
    const s = this.get(id);
    const e = this.escalaArte;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (s.imagens && s.arma) {
      const img = s.imagens[0];
      const [qw, qh] = s.arma.quadro;
      const [gx, gy] = s.arma.empunhadura;
      let quadro = 0, sx = 1, sy = 1;
      if (modo === '8direcoes') {
        let k = Math.round(angulo / (Math.PI / 4));   // -4..4
        if (k === -4) k = 4;
        // [quadro, espelhoX, espelhoY] para cada oitavo
        const tabela = { 0: [0, 1, 1], '-1': [1, 1, 1], '-2': [2, 1, 1], 3: [3, 1, 1],
          4: [0, -1, 1], '-3': [1, -1, 1], 1: [3, -1, 1], 2: [2, 1, -1] };
        [quadro, sx, sy] = tabela[k];
      } else {
        ctx.rotate(angulo);
        if (Math.cos(angulo) < 0) sy = -1;
      }
      ctx.scale(sx * e, sy * e);
      ctx.drawImage(img, quadro * qw, 0, qw, qh, -gx, -gy, qw, qh);
    } else {
      // Placeholder: um traço com cabo
      ctx.rotate(angulo);
      const c = (s.comprimento ?? 12) * e;
      ctx.fillStyle = '#4a3018';
      ctx.fillRect(-2 * e, -e / 2, 4 * e, e);
      ctx.fillStyle = s.cor ?? '#c8ccd4';
      ctx.fillRect(2 * e, -e / 2, c - 2 * e, e);
    }
    ctx.restore();
  }

  // ---------- escudo na mão livre (centrado em x, y) ----------
  desenharEscudo(ctx, id, x, y) {
    const s = this.get(id);
    const e = this.escalaArte * (s.escala ?? 1);
    if (s.imagens) {
      const img = s.imagens[0];
      ctx.drawImage(img, Math.round(x - (img.width * e) / 2), Math.round(y - (img.height * e) / 2), img.width * e, img.height * e);
    } else {
      ctx.fillStyle = s.cor ?? '#6a4a2a';
      ctx.beginPath(); ctx.arc(x, y, 6 * e, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = tom(s.cor ?? '#6a4a2a', -0.4); ctx.lineWidth = e; ctx.stroke();
    }
  }

  // ---------- telhado ----------
  // x, y, w, h em px de mundo. "cruz" desenha uma cruz (capelas e igrejas).
  desenharTelhado(ctx, id, x, y, w, h, t, opcoes = {}) {
    const s = this.get(id);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x + t * 0.2, y + t * 0.3, w, h);
    if (!s.imagens) {
      desenharTelhadoPlaceholder(ctx, s.cor, x, y, w, h, t);
    } else {
      if (!s.padroes) {
        s.padroes = { topo: ctx.createPattern(s.texTopo, 'repeat'), base: ctx.createPattern(s.texBase, 'repeat') };
        // cor da borda: pixel escuro da base
        const g = s.texBase.getContext('2d').getImageData(0, 0, 1, 1).data;
        s.corBorda = `rgb(${g[0] * 0.55 | 0},${g[1] * 0.55 | 0},${g[2] * 0.55 | 0})`;
      }
      const e = this.escalaArte;
      const meio = Math.round(h / 2);
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.scale(e, e);
      ctx.fillStyle = s.padroes.topo;
      ctx.fillRect(0, 0, w / e, meio / e);
      ctx.fillStyle = s.padroes.base;
      ctx.fillRect(0, meio / e, w / e, (h - meio) / e);
      ctx.restore();
      ctx.fillStyle = s.corBorda;
      ctx.fillRect(x, y + meio - 1 * e, w, 2 * e);        // cumeeira
      ctx.strokeStyle = s.corBorda;
      ctx.lineWidth = e;
      ctx.strokeRect(x + e / 2, y + e / 2, w - e, h - e); // beiral
    }
    if (opcoes.cruz) {
      const cx = Math.round(x + w / 2), cy = Math.round(y + h / 2);
      const u = Math.max(1, Math.round(t / 16));
      ctx.fillStyle = '#e8e0cc';
      ctx.fillRect(cx - u, cy - 6 * u, 2 * u, 9 * u);
      ctx.fillRect(cx - 3 * u, cy - 4 * u, 6 * u, 2 * u);
    }
  }
}

// ---------------------------------------------------------------------
// Placeholders. Cada "forma" do manifesto vira um desenho simples.
// Tudo é centrado em (0,0) e ocupa "lado" x "lado".
// ---------------------------------------------------------------------
function desenharPlaceholder(ctx, s, lado, op) {
  const m = lado / 2;
  const cor = s.cor ?? '#ff00ff';
  switch (s.forma) {
    case 'parede': {
      ctx.fillStyle = tom(cor, -0.35);
      ctx.fillRect(-m, -m, lado, lado);
      ctx.fillStyle = cor;
      ctx.fillRect(-m, -m, lado, lado * 0.82);
      ctx.fillStyle = tom(cor, 0.18);
      ctx.fillRect(-m, -m, lado, lado * 0.12);
      break;
    }
    case 'porta': {
      ctx.fillStyle = tom(cor, -0.3);
      ctx.fillRect(-m, -m, lado, lado);
      ctx.fillStyle = cor;
      ctx.fillRect(-m + lado * 0.1, -m + lado * 0.1, lado * 0.8, lado * 0.8);
      ctx.fillStyle = tom(cor, -0.4);
      for (let i = 1; i < 3; i++) ctx.fillRect(-m + (lado * i) / 3, -m + 2, Math.max(1, lado / 16), lado - 4);
      ctx.fillStyle = '#c9b27a';
      ctx.fillRect(m - lado * 0.28, -lado * 0.06, Math.max(1, lado * 0.1), Math.max(1, lado * 0.12));
      break;
    }
    case 'porta_aberta': {
      ctx.fillStyle = cor;
      ctx.fillRect(-m, -m, Math.max(2, lado * 0.18), lado);
      ctx.fillStyle = tom(cor, -0.35);
      ctx.fillRect(-m + lado * 0.14, -m, Math.max(1, lado * 0.06), lado);
      break;
    }
    case 'arvore': {
      const v = op.variacao ?? 0.5;
      ctx.fillStyle = '#4a3522';
      ctx.fillRect(-lado * 0.06, 0, lado * 0.12, m * 0.9);
      ctx.fillStyle = tom(cor, -0.15);
      ctx.beginPath(); ctx.arc(0, 0, m * 0.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = cor;
      for (let i = 0; i < 5; i++) {
        const a = v * 6.28 + i * 1.256;
        ctx.beginPath(); ctx.arc(Math.cos(a) * m * 0.3, Math.sin(a) * m * 0.3, m * 0.45, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'arvore_morta': {
      ctx.strokeStyle = cor; ctx.lineWidth = Math.max(1, lado * 0.05);
      ctx.beginPath(); ctx.moveTo(0, m); ctx.lineTo(0, -m * 0.6);
      ctx.moveTo(0, -m * 0.1); ctx.lineTo(-m * 0.5, -m * 0.6);
      ctx.moveTo(0, -m * 0.3); ctx.lineTo(m * 0.45, -m * 0.8); ctx.stroke();
      break;
    }
    case 'bolha': {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath(); ctx.ellipse(m * 0.08, m * 0.15, m * 0.8, m * 0.7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = cor;
      ctx.beginPath(); ctx.ellipse(0, 0, m * 0.78, m * 0.68, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = tom(cor, 0.15);
      ctx.beginPath(); ctx.ellipse(-m * 0.2, -m * 0.2, m * 0.35, m * 0.28, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'cerca': {
      ctx.fillStyle = cor;
      ctx.fillRect(-m, -Math.max(1, lado * 0.06), lado, Math.max(2, lado * 0.12));
      ctx.fillStyle = tom(cor, -0.25);
      ctx.fillRect(-lado * 0.1, -lado * 0.16, lado * 0.2, lado * 0.32);
      break;
    }
    case 'caixa': {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(-m * 0.8 + 1, -m * 0.6 + 2, lado * 0.8, lado * 0.6);
      ctx.fillStyle = cor;
      ctx.fillRect(-m * 0.8, -m * 0.6, lado * 0.8, lado * 0.6);
      ctx.fillStyle = tom(cor, 0.15);
      ctx.fillRect(-m * 0.8, -m * 0.6, lado * 0.8, Math.max(1, lado * 0.12));
      break;
    }
    case 'poco': {
      ctx.fillStyle = cor;
      ctx.beginPath(); ctx.arc(0, 0, m * 0.85, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1d2a30';
      ctx.beginPath(); ctx.arc(0, 0, m * 0.5, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'pessoa': {
      const corpo = op.piscar ? '#ffffff' : cor;
      const cabeca = op.piscar ? '#ffffff' : (s.cabeca ?? tom(cor, 0.3));
      ctx.fillStyle = tom(corpo, -0.25);
      ctx.beginPath(); ctx.arc(m * 0.28, -m * 0.5, m * 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(m * 0.28, m * 0.5, m * 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = corpo;
      ctx.beginPath(); ctx.ellipse(0, 0, m * 0.42, m * 0.66, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = cabeca;
      ctx.beginPath(); ctx.arc(m * 0.05, 0, m * 0.3, 0, Math.PI * 2); ctx.fill();
      break;
    }
    default: {
      ctx.fillStyle = cor;
      ctx.fillRect(-m, -m, lado, lado);
    }
  }
}

function desenharTelhadoPlaceholder(ctx, cor, x, y, w, h, t) {
  ctx.fillStyle = tom(cor, 0.08);
  ctx.fillRect(x, y, w, h / 2);
  ctx.fillStyle = tom(cor, -0.18);
  ctx.fillRect(x, y + h / 2, w, h / 2);
  ctx.fillStyle = tom(cor, -0.4);
  ctx.fillRect(x, y + h / 2 - t / 10, w, t / 5);
  ctx.strokeStyle = tom(cor, -0.5);
  ctx.lineWidth = Math.max(1, t / 16);
  ctx.strokeRect(x, y, w, h);
}

// Detalhes dos tiles de chão (só para placeholder)
function desenharDetalheChao(ctx, detalhe, cor, x, y, t, tx, ty) {
  const r = (i) => hash2(tx * 7 + i, ty * 13 - i, 3);
  const u = Math.max(1, Math.round(t / 16)); // 1 "pixel de arte"
  switch (detalhe) {
    case 'tufos':
      ctx.fillStyle = tom(cor, 0.14);
      for (let i = 0; i < 3; i++) if (r(i) > 0.5) ctx.fillRect(x + ((r(i + 10) * 14) | 0) * u, y + ((r(i + 20) * 12) | 0) * u, u, 2 * u);
      break;
    case 'pedrinhas':
      ctx.fillStyle = tom(cor, -0.18);
      for (let i = 0; i < 3; i++) if (r(i) > 0.45) ctx.fillRect(x + ((r(i + 10) * 15) | 0) * u, y + ((r(i + 20) * 15) | 0) * u, u, u);
      break;
    case 'sulcos':
      ctx.fillStyle = tom(cor, -0.2);
      for (let i = 0; i < 4; i++) ctx.fillRect(x, y + (i * 4 + 1) * u, t, u);
      break;
    case 'ondas':
      if (r(1) < 0.55) break;
      ctx.fillStyle = tom(cor, 0.12);
      ctx.fillRect(x + ((r(2) * 10) | 0) * u, y + ((r(3) * 14) | 0) * u, 5 * u, u);
      break;
    case 'lama':
      ctx.fillStyle = tom(cor, -0.15);
      if (r(1) > 0.5) ctx.fillRect(x + ((r(2) * 10) | 0) * u, y + ((r(3) * 10) | 0) * u, 4 * u, 3 * u);
      break;
    case 'tabuas':
      ctx.fillStyle = tom(cor, -0.22);
      for (let i = 1; i < 4; i++) ctx.fillRect(x, y + i * 4 * u, t, u);
      break;
    case 'lajes':
      ctx.strokeStyle = tom(cor, -0.2);
      ctx.lineWidth = u;
      ctx.strokeRect(x + u / 2, y + u / 2, t - u, t - u);
      break;
  }
}
