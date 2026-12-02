// =====================================================================
// PAINEL INFERIOR (console de pedra, âncora BC, 0,288 → 640,360)
// Globo de Vida (esq.) e de Vigor (dir.), mãos, frascos de fome/sede/
// cansaço, barra de ruído, botões dos painéis, cinto (1-4) e estados.
// Coordenadas da spec (ui_spec.md §3.1) em px nativos.
// =====================================================================
import { UI } from './assetsUi.js';
import { COR, F, texto, nove, img, icone, slot, tres } from './ui9.js';
import { ITENS } from '../jogo/itens.js';
import { ICONE_UI_ITEM, palavraVida, palavraVigor, palavraFome, palavraSede, palavraDescanso, estadosDoJogador } from './textos.js';
import { zonaEm } from '../jogo/regras.js';

export const BOTOES = [
  { id: 'inventario', x: 160, tecla: 'Tab', nome: 'Inventário' },
  { id: 'diario', x: 186, tecla: 'J', nome: 'Diário de Viagem' },
  { id: 'habilidades', x: 212, tecla: 'K', nome: 'Habilidades' },
  { id: 'mapa', x: 402, tecla: 'M', nome: 'Mapa' },
  { id: 'construir', x: 428, tecla: 'B', nome: 'Construir' },
  { id: 'menu', x: 454, tecla: 'Esc', nome: 'Menu' },
];
const CINTO_X = [277, 299, 321, 343];
const ESTADOS_POS = [[485, 315], [503, 315], [485, 333], [503, 333]];

// Ícone de um item: o original da UI se existir, senão o do pacote
export function desenharIconeItem(ctx, T, assets, id, x, y, mult = 1, alfa = 1) {
  const ui = ICONE_UI_ITEM[id];
  if (ui && UI.ic(ui)) return icone(ctx, T, ui, x, y, mult, alfa);
  const spr = assets.get('ic_' + ITENS[id].icone);
  if (spr?.imagens) {
    ctx.save(); ctx.globalAlpha *= alfa;
    ctx.drawImage(spr.imagens[0], x, y, 16 * T.s * mult, 16 * T.s * mult);
    ctx.restore();
    return true;
  }
  return false;
}

export class PainelInferior {
  constructor() {
    this.regioes = [];
    this.vidaVis = 1; this.vigorVis = 1;
    this.flash = 0;          // faixa branca ao levar dano
    this.recargaCinto = [0, 0, 0, 0];
  }

  atualizar(dt, jogo) {
    const sob = jogo.sobrevivencia;
    const fv = sob.vida / 100, fg = sob.folego / 100;
    if (fv < this.vidaVis - 0.004) this.flash = 0.25;
    const k = 1 - Math.exp(-dt / 0.08);       // ~0,25 s para chegar
    this.vidaVis += (fv - this.vidaVis) * k;
    this.vigorVis += (fg - this.vigorVis) * k;
    this.flash = Math.max(0, this.flash - dt);
    for (let i = 0; i < 4; i++) this.recargaCinto[i] = Math.max(0, this.recargaCinto[i] - dt);
  }

  // Desenha e registra as regiões (para clique e dica)
  desenhar(ctx, T, jogo, assets, ui) {
    const { s } = T;
    const X = (x) => T.X.c(x), Y = (y) => T.Y.b(y);
    const sob = jogo.sobrevivencia, j = jogo.jogador;
    const reg = (id, x, y, w, h, extra = {}) => ui.reg({ id, x: X(x), y: Y(y), w: w * s, h: h * s, ...extra });

    // laterais em telas mais largas que 16:9
    const tile = UI.mold('painel_pedra_tile');
    if (tile && T.ox > 0) {
      const tw = tile.width * s, th = tile.height * s, y0 = T.a - th;
      for (let x = X(0) - tw; x > -tw; x -= tw) ctx.drawImage(tile, x, y0, tw, th);
      for (let x = X(640); x < T.l; x += tw) ctx.drawImage(tile, x, y0, tw, th);
    }
    img(ctx, T, 'painel_inferior', X(0), Y(288));
    reg('painel', 0, 288, 640, 72, { fundo: true });
    reg('torreE', 0, 288 - 6, 72, 78, { fundo: true });
    reg('torreD', 568, 288 - 6, 72, 78, { fundo: true });

    // ---- globos ----
    const pulso = this.vidaVis < 0.25 ? 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(jogo.tempo * Math.PI * 2 / 1.2)) : 1;
    this.globo(ctx, T, 'globo_vida_cheio', 5, 295, this.vidaVis, '#FF8A66', pulso, this.flash > 0);
    this.globo(ctx, T, 'globo_vigor_cheio', 575, 295, this.vigorVis, '#A6E0D8', 1, false);
    ctx.font = F.cinzel(T, 14); texto(ctx, T, 'VIDA', X(35), Y(289.5), COR.ouro, 'center', 'top');
    texto(ctx, T, 'VIGOR', X(605), Y(289.5), COR.vigor, 'center', 'top');
    reg('globoVida', 5, 295, 60, 60, { dica: () => [['Vida', 'titulo'], [palavraVida(sob.vida / 100), 'corpo']] });
    reg('globoVigor', 575, 295, 60, 60, { dica: () => [['Vigor', 'titulo'], [palavraVigor(sob.folego / 100, sob.semFolego), 'corpo'], ['Correr gasta; parado recupera.', 'nota']] });

    // ---- cruz de ouro (brilha em solo sagrado) ----
    const sagrado = jogo.consagrado || zonaEm(jogo.mundo, j.tx, j.ty)?.tipo === 'sagrado';
    ctx.save();
    ctx.globalAlpha = sagrado ? 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(jogo.tempo * 3)) : 1;
    if (sagrado) { ctx.shadowColor = '#ffe39a'; ctx.shadowBlur = 8 * s; }
    const P = COR.pal;
    ctx.fillStyle = '#000'; ctx.fillRect(X(317), Y(295), 6 * s, 14 * s); ctx.fillRect(X(313), Y(298), 14 * s, 6 * s);
    ctx.fillStyle = P.ouro[3]; ctx.fillRect(X(318), Y(296), 4 * s, 12 * s); ctx.fillRect(X(314), Y(299), 12 * s, 4 * s);
    ctx.fillStyle = P.ouro[4]; ctx.fillRect(X(319), Y(297), 2 * s, 10 * s); ctx.fillRect(X(315), Y(300), 10 * s, 2 * s);
    ctx.restore();

    // ---- mãos ----
    const arma = j.arma !== 'maos' ? 'arma_' + j.arma : null;
    const esc = j.escudo ? 'escudo_' + j.escudo : null;
    const duas = j.defArma.duasMaos;
    slot(ctx, T, X(72), Y(318), 28 * s, 28 * s, ui.hoverId === 'maoE' ? 'hover' : 'normal');
    if (arma) desenharIconeItem(ctx, T, assets, arma, X(78), Y(324));
    if (arma && !j.pose.pronta) this.varredura(ctx, T, X(73), Y(319), 26, 26, Math.max(0, j.pose.espera) / Math.max(0.2, j.defArma.cadencia));
    slot(ctx, T, X(540), Y(318), 28 * s, 28 * s, ui.hoverId === 'maoD' ? 'hover' : 'normal');
    if (duas && arma) desenharIconeItem(ctx, T, assets, arma, X(546), Y(324), 1, 0.35);
    else if (esc) desenharIconeItem(ctx, T, assets, esc, X(546), Y(324));
    ctx.font = F.cinzel(T, 12, 400);
    texto(ctx, T, `ESQ · Q ${j.conjunto === 1 ? 'II' : 'I'}`, X(86), Y(347.5), COR.mudo, 'center', 'top');
    texto(ctx, T, 'DIR', X(554), Y(347.5), COR.mudo, 'center', 'top');
    reg('maoE', 72, 318, 28, 28, { dica: () => [[arma ? ITENS[arma].nome : 'Mãos nuas', 'titulo'], [`Conjunto ${j.conjunto === 1 ? 'II' : 'I'} · Q troca`, 'nota']] });
    reg('maoD', 540, 318, 28, 28, { dica: () => [[duas && arma ? `${ITENS[arma].nome} (duas mãos)` : esc ? ITENS[esc].nome : 'Mão livre', 'titulo'], [duas && esc ? 'O escudo fica nas costas' : 'Escudo, tocha ou aljava', 'nota']] });

    // ---- frascos ----
    const frascos = [
      ['fome', 108, sob.fome / 100, 'frasco_fome', () => palavraFome(sob.fome / 100), 'Fome'],
      ['sede', 124, sob.sede / 100, 'frasco_sede', () => palavraSede(sob.sede / 100), 'Sede'],
      ['cansaco', 140, 1 - sob.cansaco / 100, 'frasco_cansaco', () => palavraDescanso(1 - sob.cansaco / 100), 'Descanso'],
    ];
    for (const [id, x, f, cheio, palavra, nome] of frascos) {
      this.frasco(ctx, T, cheio, x, 316, f);
      if (f < 0.25) {
        ctx.strokeStyle = Math.floor(jogo.tempo * 2) % 2 && f < 0.1 ? '#ff8a66' : '#D8452E'; ctx.lineWidth = s;
        ctx.strokeRect(X(x) - s * 0.5, Y(316) + s * 0.5, 13 * s, 22 * s);
      }
      icone(ctx, T, id, X(x - 2), Y(340));
      reg('frasco_' + id, x - 2, 316, 16, 40, { dica: () => [[nome, 'titulo'], [palavra(), 'corpo']] });
    }

    // ---- botões ----
    for (const b of BOTOES) {
      const ativo = ui.botaoAtivo(b.id);
      const prem = ui.hoverId === 'bt_' + b.id && jogo.entrada.mouse.esq;
      nove(ctx, T, ativo ? 'botao_ativo' : prem ? 'botao_premido' : 'botao', X(b.x), Y(329), 24 * s, 20 * s, 3);
      icone(ctx, T, b.id, X(b.x + 4), Y(331));
      ctx.font = F.cinzel(T, 12, 400);
      texto(ctx, T, b.tecla, X(b.x + 12), Y(350.5), COR.mudo, 'center', 'top');
      const ponto = (b.id === 'diario' && jogo.diario.temNova) || (b.id === 'habilidades' && jogo.habilidades.pontos > 0);
      if (ponto) {
        ctx.fillStyle = '#000'; ctx.fillRect(X(b.x + 18), Y(327), 6 * s, 6 * s);
        ctx.fillStyle = COR.pal.sangue[3]; ctx.fillRect(X(b.x + 18) + s, Y(327) + s, 4 * s, 4 * s);
        ctx.fillStyle = COR.pal.sangue[5]; ctx.fillRect(X(b.x + 19), Y(328), s, s);
      }
      reg('bt_' + b.id, b.x, 329, 24, 20, { clique: b.id, dica: () => [[b.nome, 'titulo'], [`Tecla ${b.tecla}`, 'nota']] });
    }

    // ---- ruído ----
    const r = Math.max(0, Math.min(1, jogo.ruido ?? 0));
    nove(ctx, T, 'barra_moldura', X(200), Y(315), 240 * s, 8 * s, 3);
    const segs = 24, w = 240;
    for (let i = 0; i < segs; i++) {
      const sx = 2 + Math.floor(i * (w - 4) / segs), ex = 2 + Math.floor((i + 1) * (w - 4) / segs) - 2;
      const t = i / segs, pal = t < 0.34 ? P.verde : t < 0.67 ? P.ouro : P.sangue;
      const on = i < Math.round(segs * r);
      ctx.fillStyle = on ? pal[3] : pal[0];
      ctx.fillRect(X(200 + sx), Y(317), (ex - sx + 1) * s, 4 * s);
      if (on) { ctx.fillStyle = pal[4]; ctx.fillRect(X(200 + sx), Y(317), (ex - sx + 1) * s, s); }
    }
    ctx.fillStyle = P.ferro[4];
    for (const t of [0.34, 0.67]) ctx.fillRect(X(200 + Math.floor(w * t)), Y(313), s, 11 * s);
    icone(ctx, T, 'furtivo', X(182), Y(311), 1, j.agachado ? 1 : 0.55);
    icone(ctx, T, 'correr', X(442), Y(311), 1, j.correndo ? 1 : 0.55);
    const rotulo = r > 0.85 ? 'ESTRONDO' : j.correndo ? 'CORRENDO' : j.agachado ? 'AGACHADO' : j.movendo ? 'ANDANDO' : 'PARADO';
    ctx.font = F.cinzel(T, 12, 400);
    texto(ctx, T, `RUÍDO · ${rotulo}`, X(320), Y(323.4), COR.mudo, 'center', 'top');
    reg('ruido', 180, 309, 280, 18, { dica: () => [['Ruído', 'titulo'], ['Os mortos ouvem. Andar agachado (C) faz menos barulho; correr, golpear e portas fazem mais.', 'corpo']] });

    // ---- cinto ----
    for (let k = 0; k < 4; k++) {
      const id = jogo.cinto[k], x = CINTO_X[k];
      const n = id ? jogo.inventario.contar(id) : 0;
      const alvoArrasto = ui.arrastandoCinto && ui.hoverId === 'cinto' + k;
      slot(ctx, T, X(x), Y(328), 20 * s, 20 * s, alvoArrasto ? 'ok' : ui.hoverId === 'cinto' + k ? 'hover' : 'normal');
      if (id) desenharIconeItem(ctx, T, assets, id, X(x + 2), Y(330), 1, n ? 1 : 0.3);
      if (this.recargaCinto[k] > 0) this.varredura(ctx, T, X(x + 1), Y(329), 18, 18, this.recargaCinto[k] / 0.6);
      ctx.font = F.cinzel(T, 13);
      texto(ctx, T, String(k + 1), X(x + 2), Y(329), COR.ouro, 'left', 'top');
      if (id && n > 1) { ctx.font = F.alegreya(T, 15, 700); texto(ctx, T, String(n), X(x + 19), Y(347.5), COR.claro, 'right', 'bottom'); }
      reg('cinto' + k, x, 328, 20, 20, { cinto: k, dica: () => id ? [[ITENS[id].nome, 'titulo'], [n ? `${n} na mochila · tecla ${k + 1}` : 'Acabou', 'corpo'], ['Clique: usar · direito: tirar do cinto', 'nota']] : [['Cinto vazio', 'titulo'], ['Arraste comida, água ou atadura para cá.', 'nota']] });
    }

    // ---- estados ----
    const est = estadosDoJogador(sob);
    ESTADOS_POS.forEach(([x, y], k) => {
      const e = est[k];
      if (k === 3 && est.length > 4) {
        slot(ctx, T, X(x), Y(y), 18 * s, 18 * s, 'normal');
        ctx.font = F.alegreya(T, 17, 700); texto(ctx, T, `+${est.length - 3}`, X(x + 9), Y(y + 9), COR.claro, 'center', 'middle');
        reg('estado' + k, x, y, 18, 18, { dica: () => est.slice(3).map((q) => [q.dica, 'corpo']) });
        return;
      }
      slot(ctx, T, X(x), Y(y), 18 * s, 18 * s, e?.grave ? 'bloqueado' : 'normal');
      if (e) {
        icone(ctx, T, e.icone, X(x + 1), Y(y + 1));
        reg('estado' + k, x, y, 18, 18, { dica: () => [[e.dica, 'corpo']] });
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(X(x + 2), Y(y + 2), 14 * s, 14 * s);
      }
    });
  }

  globo(ctx, T, cheio, x, y, f, corLinha, alfa, flash) {
    const s = T.s, X = T.X.c(x), Y = T.Y.b(y);
    img(ctx, T, 'globo_vazio', X, Y);
    const im = UI.mold(cheio);
    f = Math.max(0, Math.min(1, f));
    const ny = Math.round(7 + 46 * (1 - f));
    if (im && ny < 60) {
      ctx.save(); ctx.globalAlpha = alfa;
      ctx.drawImage(im, 0, ny, 60, 60 - ny, X, Y + ny * s, 60 * s, (60 - ny) * s);
      ctx.restore();
      if (f > 0.02 && f < 0.98) {
        ctx.fillStyle = flash ? '#ffffff' : corLinha;
        const meia = Math.round(Math.sqrt(Math.max(0, 23 * 23 - (ny - 30) ** 2)));
        ctx.fillRect(X + (30 - meia) * s, Y + ny * s, meia * 2 * s, s);
      }
    }
  }

  frasco(ctx, T, cheio, x, y, f) {
    const s = T.s, X = T.X.c(x), Y = T.Y.b(y);
    img(ctx, T, 'frasco_vazio', X, Y);
    const im = UI.mold(cheio);
    f = Math.max(0, Math.min(1, f));
    const topo = 4, alt = 15;                 // líquido de y 4 a 19 no frasco 12x22
    const ny = Math.round(topo + alt * (1 - f));
    if (im && ny < 22) ctx.drawImage(im, 0, ny, 12, 22 - ny, X, Y + ny * s, 12 * s, (22 - ny) * s);
  }

  // varredura escura de baixo para cima (recarga)
  varredura(ctx, T, x, y, w, h, f) {
    f = Math.max(0, Math.min(1, f));
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    const hh = Math.round(h * f) * T.s;
    ctx.fillRect(x, y + h * T.s - hh, w * T.s, hh);
  }
}
