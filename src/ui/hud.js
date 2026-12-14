// =====================================================================
// HUD (o que fica por cima do mundo, fora o painel inferior):
//  - faixa do lugar + versículo em solo sagrado (topo, TC)
//  - minimapa + relógio (TR), retratos de recrutas (TL)
//  - registro de eventos (BL, acima do globo de vida)
//  - aviso de interação [E]/[R] e barra de ação, acima do alvo
//  - anel de ruído no chão, vinheta, modo construção, dicas, F3
// Mantém a API antiga: avisarLugar(lugar), avisar(texto), atualizar().
// =====================================================================
import { CONFIG } from '../config.js';
import { folhaDe } from '../render/boneco.js';
import { desenharObjetivo, desenharTutorial, desenharVigilia, marcaNoMinimapa } from './objetivos.js';
import { PECAS, PLANTAS, pecasDaPlanta, custoReal, temMaterial, descontoPlanta } from '../jogo/construcao.js';
import { ITENS } from '../jogo/itens.js';
import { zonaEm } from '../jogo/regras.js';
import { UI } from './assetsUi.js';
import { tela, COR, F, texto, nove, tres, img, icone, barra, quebrar } from './ui9.js';
import { VERSICULOS, SUB_SAGRADO, SUB_CIDADE, subtituloLugar, corFaixa, faseDoDia, iconeLugar, DICAS_CONTROLE } from './textos.js';

const RAIO_AUDICAO_MAX = 14;   // tiles (o mesmo raio que a IA vai usar)
const TINTA_FAIXA = { cera: null, couro: 'rgba(110,70,36,0.55)', ferro: 'rgba(70,74,84,0.6)', verde: 'rgba(50,80,40,0.6)', ouro: 'rgba(170,120,30,0.5)' };

export class Hud {
  constructor() {
    this.lugarAtual = null;
    this.banner = null;           // { titulo, sub, cor, t }
    this.ganhosXp = [];           // { q, t } — "+6 XP" subindo
    this.nivelFx = 0; this.nivelNovo = 1;
    this.versiculo = null;        // { v, t, lugar }
    this.baralho = [];            // versículos ainda não sorteados
    this.versoVisto = new Map();  // lugar -> dia em que o versículo apareceu
    this.mensagens = [];          // { texto, tipo, t }
    this.mostrarDebug = false;
    this.tempoDicas = 16;
    this.avisoNoite = 0;
    this.horaAnterior = null;
  }

  avisarLugar(lugar) {
    if (lugar === this.lugarAtual) return;
    this.lugarAtual = lugar;
    if (this.versiculo && this.versiculo.lugar !== lugar) this.versiculo = null;
    if (!lugar) return;
    const j = this.jogo;
    const z = j ? zonaEm(j.mundo, j.jogador.tx, j.jogador.ty) : null;
    const zona = z?.lugar === lugar ? z.tipo : null;
    const sub = zona === 'sagrado' ? SUB_SAGRADO : zona === 'segura' ? SUB_CIDADE : (subtituloLugar(lugar.tipo) || subtitulo(lugar.tipo));
    this.banner = { titulo: lugar.nome, sub, cor: corFaixa(lugar.tipo, zona), sagrado: zona === 'sagrado', t: 0 };
    if (zona === 'sagrado' && j) {
      const dia = (j.diasVividos ?? 0) + 1;
      if (this.versoVisto.get(lugar.nome) !== dia) {
        this.versoVisto.set(lugar.nome, dia);
        if (!this.baralho.length) this.baralho = embaralhar([...VERSICULOS]);
        this.versiculo = { v: this.baralho.pop(), t: 0, lugar };
      }
    }
  }

  avisar(texto, tipo = null) {
    if (!texto) return;
    if (!tipo) {
      tipo = /ponto de habilidade|subiu para|Liberado|melhorou/.test(texto) ? 'habilidade'
        : /Sangr|faminto|noite caiu|caiu mal|revirou|Falta|Precisa|cheia|pesad|Não cabe|Sem /.test(texto) ? 'perigo'
          : /Ouviu|passos/.test(texto) ? 'som' : 'item';
    }
    this.mensagens.push({ texto, tipo, t: 0 });
    if (this.mensagens.length > 4) this.mensagens.shift();
  }

  // hora do dia (até o ciclo de dia e noite existir: 1 dia = 24 min, começa às 6h)
  relogio(jogo) {
    const D = 1440;
    const h = (6 + ((jogo.tempo % D) / D) * 24) % 24;
    return { dia: (jogo.diasVividos ?? 0) + 1, hora: Math.floor(h), fase: faseDoDia(h), noite: h >= 20 || h < 6 };
  }

  atualizar(dt, entrada) {
    if (entrada.apertou('F3')) this.mostrarDebug = !this.mostrarDebug;
    if (this.banner) { this.banner.t += dt; if (this.banner.t > 4.8) this.banner = null; }
    for (const g of this.ganhosXp) g.t += dt;
    this.ganhosXp = this.ganhosXp.filter((g) => g.t < 1.6);
    if (this.nivelFx > 0) this.nivelFx = Math.max(0, this.nivelFx - dt);
    if (this.versiculo) { this.versiculo.t += dt; if (this.versiculo.t > 6.6) this.versiculo = null; }
    for (const m of this.mensagens) m.t += dt;
    this.mensagens = this.mensagens.filter((m) => m.t < 5);
    if (entrada.apertou('Tab') || entrada.apertou('KeyB') || entrada.apertou('KeyI')) this.tempoDicas = Math.min(this.tempoDicas, 0.5);
    this.tempoDicas -= dt;
    this.avisoNoite = Math.max(0, this.avisoNoite - dt);
    if (this.jogo) {
      const r = this.relogio(this.jogo);
      if (this.horaAnterior !== null && this.horaAnterior < 20 && r.hora >= 20) { this.avisoNoite = 3; this.avisar('A noite caiu. Eles ficam mais ferozes.', 'perigo'); }
      this.horaAnterior = r.hora;
    }
  }

  // ---------------- desenho ----------------
  // Mesma assinatura do HUD original: desenhar(ctx, l, a, jogo, assets).
  desenhar(ctx, l, a, jogo, assets) {
    const { jogador, interacao, sobrevivencia: sob, construcao, camera } = jogo;
    const ui = jogo.ui, T = ui?.T ?? tela(l, a);
    const s = T.s;
    const tela = (wx, wy) => ({ x: (wx - camera.x - camera.offX) * camera.zoom + T.l / 2, y: (wy - camera.y - camera.offY) * camera.zoom + T.a / 2 });

    // vinheta: cansaço, vida baixa e noite (sem números)
    const r = this.relogio(jogo);
    const v = Math.min(0.75, (r.noite ? 0.25 : 0) + Math.max(0, sob.cansaco - 70) / 100 + (sob.vida < 25 ? 0.2 : 0));
    if (v > 0.02) {
      const g = ctx.createRadialGradient(T.l / 2, T.a / 2, Math.min(T.l, T.a) * 0.35, T.l / 2, T.a / 2, Math.max(T.l, T.a) * 0.7);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(5,8,12,${v})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, T.l, T.a);
    }

    // anel de ruído ao redor do jogador
    const p = tela(jogador.px + (jogador.x - jogador.px) * jogo.alfa, jogador.py + (jogador.y - jogador.py) * jogo.alfa);
    const rr = (jogo.ruido ?? 0) * RAIO_AUDICAO_MAX * CONFIG.TILE * camera.zoom;
    if (rr > CONFIG.TILE * camera.zoom * 1.2 && !construcao.ativo) {
      ctx.save(); ctx.setLineDash([3 * s, 4 * s]); ctx.strokeStyle = 'rgba(230,220,190,0.35)'; ctx.lineWidth = Math.max(1, s * 0.7);
      ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }

    // aviso de interação / ação em andamento, acima do alvo
    if (jogador.acao) {
      const ac = jogador.acao;
      ctx.font = F.alegreya(T, 19, 700);
      const w = Math.max(96 * s, ctx.measureText(ac.texto).width + 12 * s), x = p.x - w / 2, y = p.y - 2.4 * CONFIG.TILE * camera.zoom;
      nove(ctx, T, 'tooltip', x, y, w, 20 * s, 4);
      texto(ctx, T, ac.texto, p.x, y + 7 * s, COR.claro, 'center', 'middle');
      barra(ctx, T, x + 4 * s, y + 12 * s, w - 8 * s, 6 * s, Math.min(1, ac.t / ac.duracao), COR.pal.ouro[4]);
    } else if (interacao && !ui.algumPainel) {
      const alvo = interacao.ref ? { x: interacao.ref.x, y: interacao.ref.y } : { x: (interacao.tx + 0.5) * CONFIG.TILE, y: (interacao.ty + 0.5) * CONFIG.TILE };
      const q = tela(alvo.x, alvo.y);
      const opcoes = [['E', interacao.texto]];
      if (interacao.textoR) opcoes.push(['R', interacao.textoR]);
      let y = q.y - 1.6 * CONFIG.TILE * camera.zoom - opcoes.length * 16 * s;
      for (const [k, t] of opcoes) this.avisoTecla(ctx, T, k, t, q.x, y), (y += 16 * s);
    }

    // faixa do lugar
    // centro da área livre (os painéis laterais empurram a faixa e o versículo)
    const x0 = ui.esquerdo ? T.X.tl(320) : 0, x1 = ui.direito ? T.X.tr(320) : T.l;
    this.cx = (x0 + x1) / 2;
    if (x1 - x0 > 280 * s) {
      if (this.banner) this.desenharFaixa(ctx, T);
      if (this.versiculo) this.desenharVersiculo(ctx, T);
    }
    if (this.nivelFx > 0) this.desenharNivel(ctx, T);

    // minimapa + relógio (some com o inventário aberto)
    if (!ui.direito) this.desenharMinimapa(ctx, T, jogo, r);
    // recrutas (quando existirem)
    // objetivo do capítulo (TL) e os recrutas logo abaixo
    this.alturaObjetivo = ui.esquerdo == null && !ui.direito ? desenharObjetivo(ctx, T, jogo) : 0;
    if (ui.esquerdo == null) this.desenharRecrutas(ctx, T, jogo, assets);
    desenharVigilia(ctx, T, jogo);
    if (ui.esquerdo !== 'conversa') desenharTutorial(ctx, T, jogo, ui);

    // registro de eventos (BL, acima do globo de vida)
    const cores = { som: '#BECDC8', habilidade: COR.ouro, perigo: '#E07A5A', item: COR.claro };
    ctx.font = F.alegreya(T, 23, 500);
    const n = this.mensagens.length;
    this.mensagens.forEach((m, k) => {
      const y = T.Y.b(276 - (n - 1 - k) * 11);
      ctx.save(); ctx.globalAlpha = Math.min(1, (5 - m.t) * 1.5, m.t * 6);
      const w = ctx.measureText(m.texto).width;
      ctx.fillStyle = 'rgba(12,8,4,0.55)'; ctx.fillRect(T.X.tl(67), y - s, w + 6 * s, 10 * s);   // fundo para ler sobre o chão
      texto(ctx, T, m.texto, T.X.tl(70), y, cores[m.tipo] ?? COR.claro, 'left', 'top');
      ctx.restore();
    });

    if (construcao.ativo) this.desenharConstrucao(ctx, l, a, jogo, assets);

    // dicas de controle (no começo)
    if (this.tempoDicas > 0 && !jogo.toque?.ativo) {
      ctx.save(); ctx.globalAlpha = Math.min(1, this.tempoDicas / 2);
      ctx.font = F.alegreya(T, 24, 500);
      const w = Math.max(...DICAS_CONTROLE.map((t) => ctx.measureText(t).width)) + 12 * s, lh = 9.6 * s;
      const x = T.l - w - 6 * s, y = T.Y.b(282) - DICAS_CONTROLE.length * lh - 8 * s;
      nove(ctx, T, 'tooltip', x, y, w, DICAS_CONTROLE.length * lh + 8 * s, 4);
      DICAS_CONTROLE.forEach((t, i) => texto(ctx, T, t, x + 6 * s, y + 4 * s + i * lh, COR.claro, 'left', 'top'));
      ctx.restore();
    }

    if (this.mostrarDebug) this.desenharDebug(ctx, jogo, sob);
    if (this.mostrarFps && !this.mostrarDebug) {
      ctx.font = '12px ui-monospace, Consolas, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(T.l - 140 * s / 3 - 74, T.Y.t(96), 64, 18);
      ctx.fillStyle = '#9fe39f'; ctx.fillText(`${jogo.loop.stats.fps} fps`, T.l - 140 * s / 3 - 68, T.Y.t(96) + 13);
    }
    // indicadores de sobrevivência: agora são o painel de baixo (globos, frascos, estados)
    this.desenharIndicadores(ctx, l, a, sob, assets, jogo);
  }

  avisoTecla(ctx, T, tecla, t, cx, y) {
    const s = T.s;
    ctx.font = F.alegreya(T, 19, 700);
    const w = Math.max(60 * s, ctx.measureText(t).width + 22 * s);
    const x = cx - w / 2;
    nove(ctx, T, 'tooltip', x, y, w, 14 * s, 4);
    nove(ctx, T, 'botao_ativo', x + 2 * s, y + 2 * s, 11 * s, 10 * s, 3);
    ctx.font = F.cinzel(T, 15, 900); texto(ctx, T, tecla, x + 7.5 * s, y + 7 * s, COR.ouro, 'center', 'middle', false);
    ctx.font = F.alegreya(T, 19, 700); texto(ctx, T, t, x + 16 * s, y + 7 * s, COR.claro, 'left', 'middle');
  }

  desenharFaixa(ctx, T) {
    const b = this.banner, s = T.s, t = b.t;
    const alfa = t < 0.6 ? t / 0.6 : t > 4 ? Math.max(0, (4.8 - t) / 0.8) : 1;
    ctx.save(); ctx.globalAlpha = alfa;
    ctx.font = F.cinzel(T, 30, 700);
    const w = Math.max(220 * s, ctx.measureText(b.titulo).width + 70 * s), x = this.cx - w / 2, y = T.Y.t(8);
    tres(ctx, T, 'faixa_lugar', x, y, w, 20 * s, 12);
    const tinta = TINTA_FAIXA[b.cor];
    if (tinta) { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = tinta; ctx.fillRect(x + 12 * s, y + 2 * s, w - 24 * s, 14 * s); ctx.globalCompositeOperation = 'source-over'; }
    if (b.sagrado) { icone(ctx, T, 'solo_sagrado', x + 14 * s, y + s); icone(ctx, T, 'solo_sagrado', x + w - 30 * s, y + s); }
    texto(ctx, T, b.titulo, this.cx, y + 8.5 * s, COR.titulo, 'center', 'middle');
    if (b.sub) { ctx.font = F.italico(T, 19); texto(ctx, T, b.sub, this.cx, T.Y.t(31.5), COR.ouro, 'center', 'top'); }
    ctx.restore();
  }

  desenharVersiculo(ctx, T) {
    const vs = this.versiculo, s = T.s, t = vs.t;
    const alfa = t < 0.6 ? t / 0.6 : t > 6 ? Math.max(0, (6.6 - t) / 0.6) : 1;
    ctx.save(); ctx.globalAlpha = alfa;
    const w = 260 * s, x = this.cx - w / 2, y = T.Y.t(42);
    ctx.font = F.alegreya(T, 23, 500);
    const linhasPt = quebrar(ctx, vs.v.pt, w - 24 * s);
    const lh = Math.round(8 * s);
    const h = (18 + 11 + 3) * s + linhasPt.length * lh;
    nove(ctx, T, 'pergaminho', x, y, w, h, 12);
    ctx.font = F.italico(T, 25, 700); texto(ctx, T, vs.v.la, this.cx, y + 7 * s, COR.tintaVerm, 'center', 'top', false);
    ctx.font = F.alegreya(T, 23, 500);
    linhasPt.forEach((ln, i) => texto(ctx, T, ln, this.cx, y + 17.5 * s + i * lh, COR.tinta, 'center', 'top', false));
    ctx.font = F.cinzel(T, 16, 700); texto(ctx, T, vs.v.ref, this.cx, y + 19 * s + linhasPt.length * lh, COR.tinta, 'center', 'top', false);
    ctx.restore();
  }

  desenharMinimapa(ctx, T, jogo, r) {
    const s = T.s, X = (x) => T.X.tr(x), Y = (y) => T.Y.t(y);
    const { mapa, jogador: j, mundo } = jogo;
    const cx = X(604), cy = Y(36), R = 30 * s, RAIO = 45;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#0b0d0c'; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    if (mapa?.imagem) ctx.drawImage(mapa.imagem, j.tx - RAIO, j.ty - RAIO, RAIO * 2, RAIO * 2, cx - R, cy - R, R * 2, R * 2);
    const k = R / RAIO;
    // lugares descobertos
    for (const l of mundo.lugares) {
      if (!jogo.lugaresVistos.has(l.nome)) continue;
      const lx = cx + (l.x + l.w / 2 - j.tx) * k, ly = cy + (l.y + l.h / 2 - j.ty) * k;
      if (Math.hypot(lx - cx, ly - cy) > R) continue;
      const sag = ['capela', 'igreja', 'mosteiro'].includes(l.tipo);
      ctx.fillStyle = '#000'; ctx.fillRect(lx - 2.5 * s, ly - 2.5 * s, 5 * s, 5 * s);
      ctx.fillStyle = sag ? COR.pal.ouro[4] : l.tipo === 'cidade' ? COR.pal.ouro[3] : COR.pal.osso[2];
      ctx.fillRect(lx - 1.5 * s, ly - 1.5 * s, 3 * s, 3 * s);
    }
    if (jogo.base?.predio) {
      const b = jogo.base.predio, bx = cx + (b.x + b.w / 2 - j.tx) * k, by = cy + (b.y + b.h / 2 - j.ty) * k;
      ctx.fillStyle = COR.pal.azul[4]; ctx.fillRect(bx - 1.5 * s, by - 1.5 * s, 3 * s, 3 * s);
    }
    if (r.noite) { ctx.fillStyle = 'rgba(0,4,16,0.4)'; ctx.fillRect(cx - R, cy - R, R * 2, R * 2); }
    ctx.restore();
    marcaNoMinimapa(ctx, jogo, cx, cy, R, k, s);
    // cavaleiro errante: caveira vermelha (presa na borda quando longe)
    const er = jogo.horda?.errante;
    if (er && !er.morto) {
      let ex = (er.x / 16 - j.tx) * k, ey = (er.y / 16 - j.ty) * k; const dd = Math.hypot(ex, ey), lim = R - 4 * s;
      if (dd > lim) { ex *= lim / dd; ey *= lim / dd; }
      ctx.fillStyle = '#000'; ctx.fillRect(cx + ex - 3.5 * s, cy + ey - 3.5 * s, 7 * s, 7 * s);
      ctx.fillStyle = '#d8402a'; ctx.fillRect(cx + ex - 2.5 * s, cy + ey - 2.5 * s, 5 * s, 4 * s);
      ctx.fillStyle = '#000'; ctx.fillRect(cx + ex - 1.5 * s, cy + ey - 1.2 * s, s, s); ctx.fillRect(cx + ex + 0.5 * s, cy + ey - 1.2 * s, s, s);
    }
    // seta do jogador
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(j.angulo + Math.PI / 2);
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(0, -5 * s); ctx.lineTo(4 * s, 4 * s); ctx.lineTo(0, 2 * s); ctx.lineTo(-4 * s, 4 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = COR.pal.osso[3]; ctx.beginPath(); ctx.moveTo(0, -3.5 * s); ctx.lineTo(2.6 * s, 3 * s); ctx.lineTo(0, 1.4 * s); ctx.lineTo(-2.6 * s, 3 * s); ctx.closePath(); ctx.fill();
    ctx.restore();
    img(ctx, T, 'minimapa_moldura', X(568), Y(0));
    ctx.font = F.cinzel(T, 12, 900); texto(ctx, T, 'N', X(604), Y(3.3), '#281A08', 'center', 'top', false);
    // relógio
    nove(ctx, T, 'tooltip', X(566), Y(73), 74 * s, 15 * s, 4);
    icone(ctx, T, r.noite ? 'lua' : 'sol', X(568), Y(72.5));
    ctx.font = F.alegreya(T, 17, 700);
    texto(ctx, T, `Dia ${r.dia} · ${r.fase} · ${r.hora}h`, X(585), Y(80.5), this.avisoNoite > 0 ? '#E0553C' : COR.claro, 'left', 'middle');
    // nível do personagem e barra de experiência
    const h = jogo.habilidades, fr = h.xp / h.xpParaSubir();
    nove(ctx, T, 'tooltip', X(566), Y(89), 74 * s, 15 * s, 4);
    ctx.font = F.cinzel(T, 16, 700);
    const brilho = this.nivelFx > 0 ? 0.5 + 0.5 * Math.sin(this.nivelFx * 12) : 0;
    texto(ctx, T, `Nv ${h.nivelPersonagem}`, X(569.5), Y(96.5), brilho ? '#FFF2C0' : COR.ouro, 'left', 'middle');
    barra(ctx, T, X(590), Y(94.5), 46 * s, 4 * s, fr, COR.pal.ouro[4]);
    if (h.pontos > 0) {
      ctx.font = F.alegreya(T, 16, 700);
      texto(ctx, T, `${h.pontos} ponto${h.pontos > 1 ? 's' : ''} para gastar (K)`, X(638), Y(110), Math.floor(jogo.tempo * 2) % 2 ? '#FAE8B4' : COR.ouro, 'right', 'middle');
    }
    // +XP subindo ao lado da barra
    ctx.font = F.alegreya(T, 18, 700);
    for (const g of this.ganhosXp) {
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - g.t / 1.6);
      texto(ctx, T, `+${g.q} XP`, X(562), Y(97 - g.t * 10), COR.ouro, 'right', 'middle');
      ctx.restore();
    }
  }

  mostrarXp(q) { this.ganhosXp.push({ q, t: 0 }); if (this.ganhosXp.length > 4) this.ganhosXp.shift(); }
  subiuNivel(n) { this.nivelFx = 2.5; this.nivelNovo = n; }

  // aviso grande no centro: "Nível N"
  desenharNivel(ctx, T) {
    const s = T.s, t = 2.5 - this.nivelFx;
    const alfa = t < 0.3 ? t / 0.3 : this.nivelFx < 0.6 ? this.nivelFx / 0.6 : 1;
    ctx.save(); ctx.globalAlpha = alfa;
    const y = T.Y.c(110) - t * 4 * s;
    ctx.font = F.fraktur(T, 60);
    texto(ctx, T, `Nível ${this.nivelNovo}`, this.cx, y, '#FFE39A', 'center', 'middle');
    ctx.font = F.italico(T, 22);
    texto(ctx, T, '+1 ponto de habilidade (K) · +3% de dano · vida e fôlego renovados', this.cx, y + 20 * s, COR.claro, 'center', 'middle');
    ctx.restore();
  }

  desenharRecrutas(ctx, T, jogo, assets) {
    const lista = jogo.faccao?.recrutas ?? [];
    const s = T.s;
    lista.slice(0, 6).forEach((rec, i) => {
      const x = T.X.tl(6), y = T.Y.t(22 + (this.alturaObjetivo ?? 0) + i * 32);   // abaixo do selo do VibeJam e do objetivo
      nove(ctx, T, 'slot_' + (rec.atacado && Math.floor(jogo.tempo * 4) % 2 ? 'bloqueado' : 'normal'), x, y, 26 * s, 26 * s, 3);
      const spr = folhaDe(assets, rec.sprite, rec.visual).s;
      if (spr?.imagens) ctx.drawImage(spr.imagens[0], 8, 6, 16, 20, x + 5 * s, y + 3 * s, 16 * s, 20 * s);
      ctx.font = F.cinzel(T, 16, 700); texto(ctx, T, rec.nome, x + 29 * s, y + s, COR.claro);
      barra(ctx, T, x + 29 * s, y + 17 * s, 44 * s, 5 * s, rec.vida ?? 1, COR.pal.sangue[4]);
      ctx.font = F.italico(T, 15); texto(ctx, T, rec.tarefa ?? '', x + 29 * s, y + 23.5 * s, COR.mudo);
    });
  }

  // Indicadores de vida, fome, sede, cansaço, fôlego e sangramento.
  // Mesma função do HUD original; o desenho novo é o painel inferior (src/ui/painelInferior.js).
  desenharIndicadores(ctx, l, a, sob, assets, jogo) {
    const ui = jogo.ui;
    if (!ui) return;
    const T = ui.T ?? tela(l, a);
    // borda de perigo na metade livre (quando houver necróticos: Etapa 2)
    if (ui.algumPainel && jogo.perigoPerto) {
      const pul = 0.25 + 0.2 * Math.sin(jogo.tempo * 6);
      ctx.strokeStyle = `rgba(200,40,30,${pul})`; ctx.lineWidth = 6 * T.s;
      const x0 = ui.esquerdo ? 320 * T.s : 0, x1 = ui.direito ? T.l - 320 * T.s : T.l;
      ctx.strokeRect(x0, 0, x1 - x0, T.a - 72 * T.s);
    }
    ui.painel.desenhar(ctx, T, jogo, assets, ui);
  }

  desenharConstrucao(ctx, l, a, jogo, assets) {
    const T = jogo.ui?.T ?? tela(l, a);
    const s = T.s, b = jogo.habilidades.bonus(), inv = jogo.inventario, c = jogo.construcao, ui = jogo.ui;
    const planta = c.modo === 'planta';
    const lista = planta ? PLANTAS : PECAS;
    const w = 40 * s, n = Math.max(lista.length, 4), x0 = T.l / 2 - (n * w) / 2, y0 = T.Y.t(this.banner ? 46 : 8) + 14 * s;
    // abas: Livre | Planta da casa (clique ou X)
    const abas = [['livre', 'Livre (peça por peça)'], ['planta', 'Planta da casa inteira']];
    abas.forEach(([id, nome], k) => {
      const ax = T.l / 2 - 92 * s + k * 92 * s, ay = y0 - 15 * s, sel = c.modo === id;
      nove(ctx, T, sel ? 'botao_ativo' : 'botao_premido', ax, ay, 90 * s, 13 * s, 3);
      ctx.font = F.cinzel(T, 13, sel ? 700 : 400); texto(ctx, T, nome, ax + 45 * s, ay + 6.7 * s, sel ? '#FAE8B4' : COR.mudo, 'center', 'middle');
      ui?.reg({ id: 'modo_' + id, clique: 'modo_' + id, x: ax, y: ay, w: 90 * s, h: 13 * s });
    });
    nove(ctx, T, 'painel_pedra', x0 - 6 * s, y0 - 4 * s, n * w + 12 * s, 62 * s, 8);
    lista.forEach((p, k) => {
      const x = x0 + k * w, sel = k === (planta ? c.planta : c.peca);
      const custo = planta ? custoPlanta(p, b) : custoReal(p, b), tem = temMaterial(inv, custo);
      nove(ctx, T, sel ? 'slot_hover' : 'slot_normal', x + 2 * s, y0, w - 4 * s, 28 * s, 3);
      ui?.reg({ id: 'peca_' + k, clique: (planta ? 'planta_' : 'peca_') + k, x: x + 2 * s, y: y0, w: w - 4 * s, h: 28 * s });
      if (planta) {   // desenho da planta: o contorno da casa em miniatura
        const cw = p.w * 3 * s, ch = p.h * 3 * s, cx = x + w / 2 - cw / 2, cy = y0 + 14 * s - ch / 2;
        ctx.fillStyle = tem ? '#C9A86A' : '#7a6a50'; ctx.fillRect(cx, cy, cw, ch);
        ctx.fillStyle = '#2A241E'; ctx.fillRect(cx + 3 * s, cy + 3 * s, cw - 6 * s, ch - 6 * s);
      } else {
        const spr = assets.get(p.icone);
        ctx.save(); ctx.globalAlpha = tem ? 1 : 0.4;
        if (spr.imagens) ctx.drawImage(spr.imagens[0], x + w / 2 - 8 * s, y0 + 6 * s, 16 * s, 16 * s);
        ctx.restore();
      }
      ctx.font = F.cinzel(T, 13); texto(ctx, T, String(k + 1), x + 4 * s, y0 + s, COR.ouro);
      ctx.font = F.alegreya(T, 13, 600);
      const linhas = quebrar(ctx, Object.entries(custo).map(([id, v]) => `${v} ${ITENS[id].nome.toLowerCase()}`).join(', '), w - 4 * s);
      linhas.slice(0, 2).forEach((ln, i) => texto(ctx, T, ln, x + w / 2, y0 + 30 * s + i * 4.5 * s, tem ? '#B9D89A' : '#E08A70', 'center', 'top'));
    });
    ctx.font = F.cinzel(T, 16, 700);
    if (planta) {
      const p = PLANTAS[c.planta], al = c.alvoPlanta;
      texto(ctx, T, `${p.nome} (${p.w}×${p.h}) · porta a ${c.nomeLado}${al && !al.ok ? ' — ' + al.motivo : ''}`, T.l / 2, y0 + 41 * s, COR.titulo, 'center', 'top');
      ctx.font = F.italico(T, 15);
      texto(ctx, T, '1-4 escolhe · R gira a porta · clique risca a planta · depois E perto da obra ergue · X livre · B sai', T.l / 2, y0 + 48 * s, COR.mudo, 'center', 'top');
    } else {
      const p = PECAS[c.peca];
      texto(ctx, T, `${p.nome}${c.alvo && !c.alvo.ok ? ' — ' + c.alvo.motivo : ''}`, T.l / 2, y0 + 41 * s, COR.titulo, 'center', 'top');
      ctx.font = F.italico(T, 15);
      texto(ctx, T, '1-8 ou Q escolhe · clique constrói · botão direito desmonta · X planta da casa · B sai', T.l / 2, y0 + 48 * s, COR.mudo, 'center', 'top');
    }
  }

  desenharDebug(ctx, jogo, sob) {
    const { jogador, camera, loop } = jogo;
    const T0 = CONFIG.TILE, st = loop.stats;
    const linhas = [
      `fps ${st.fps}  ups ${st.ups}  quadro ${st.tempoQuadroMs.toFixed(1)} ms`,
      `tile ${jogador.tx}, ${jogador.ty}  chunk ${Math.floor(jogador.tx / CONFIG.CHUNK)}, ${Math.floor(jogador.ty / CONFIG.CHUNK)}`,
      `zoom ${camera.zoom.toFixed(2)}  TILE ${T0}px`,
      `vel ${(Math.hypot(jogador.vx, jogador.vy) / T0).toFixed(2)} t/s ${jogador.correndo ? '(correndo)' : ''}${jogador.agachado ? '(agachado)' : ''}`,
      `lugar ${this.lugarAtual ? this.lugarAtual.tipo : '—'}  nível ${jogo.mundo.getAltura(jogador.tx, jogador.ty)}`,
      `vida ${sob.vida.toFixed(0)} fome ${sob.fome.toFixed(0)} sede ${sob.sede.toFixed(0)} cans ${sob.cansaco.toFixed(0)} ruído ${(jogo.ruido ?? 0).toFixed(2)}`,
    ];
    ctx.font = '12px ui-monospace, Consolas, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(10, 110, 380, linhas.length * 16 + 10);
    ctx.fillStyle = '#9fe39f'; linhas.forEach((l, i) => ctx.fillText(l, 18, 126 + i * 16));
  }
}

function embaralhar(a) { for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; }
export { iconeLugar };

// subtítulos do HUD original (mantidos; o texto novo vem de textos.js)
function subtitulo(tipo) {
  return {
    aldeia: 'aldeia', fazenda: 'herdade', capela: 'solo consagrado', igreja: 'solo consagrado',
    mosteiro: 'mosteiro beneditino — solo consagrado', castelo: 'fortaleza', cidade: 'cidade murada — zona segura', pantano: 'terras alagadas',
    vila: 'vila murada', oasis: 'oásis', torre: 'torre de vigia', montanha: 'montanhas', floresta: 'floresta',
    desfiladeiro: 'desfiladeiro', planalto: 'planalto', lago: 'lago', deserto: 'deserto', costa: 'litoral',
    mar: 'mar', colinas: 'colinas', planicie: 'planícies', ruina: 'abandonada', cidade_caida: 'cidade caída',
  }[tipo] ?? '';
}

// Custo total de uma planta (todas as paredes, a porta e o telhado)
function custoPlanta(pl, b) {
  const total = {};
  const soma = (c) => { for (const [k, v] of Object.entries(c)) total[k] = (total[k] ?? 0) + v; };
  for (const p of pecasDaPlanta(pl, 0, 0, 's')) soma(descontoPlanta(custoReal(PECAS.find((q) => q.id === p.peca), b)));
  soma(custoReal({ custo: pl.custoTelhado }, b));
  return total;
}
