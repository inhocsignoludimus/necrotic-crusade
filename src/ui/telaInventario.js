// =====================================================================
// INVENTÁRIO (metade direita, Tab/I) e CONTÊINER (metade esquerda, E)
// Layout da ui_spec.md §4. Inventário em grade ("Tetris",
// jogo/inventario.js): a mochila tem 10×6 células de 16 px nativos e
// cada item ocupa o seu formato (espada 1×3, machado 2×3, escudo 2×2...).
// Arrastar e soltar:
//   · clique esquerdo pega o item (ele gruda no cursor); a prévia mostra
//     onde ele vai cair: verde cabe, dourado troca, vermelho não cabe;
//   · R gira o item que está na mão;
//   · soltar sobre item igual junta a pilha;
//   · soltar fora dos painéis larga no chão; Esc devolve;
//   · Shift+clique move direto mochila ↔ contêiner; Ctrl+clique divide;
//   · clique direito usa, come, equipa ou desequipa;
//   · arrastar comida, água ou atadura para o cinto do painel inferior.
// =====================================================================
import { ITENS } from '../jogo/itens.js';
import { ESCUDOS } from '../jogo/armas.js';
import { COR, F, texto, nove, slot, icone, barra, tres } from './ui9.js';
import { desenharIconeItem } from './painelInferior.js';
import { armaEmPe } from '../render/armaPixel.js';
import { Inventario } from '../jogo/inventario.js';
import { ARMADURAS, SETS } from '../jogo/armaduras.js';
import { precoCompra, precoVenda, LOJAS } from '../jogo/comercio.js';
import { RECEITAS, ESTACOES, estacoesPerto, motivoReceita } from '../jogo/oficios.js';
import { linhaTipo, golpeEmPalavras, defesaEmPalavras } from './textos.js';

export const USAVEL = new Set(['comida', 'bebida', 'medico', 'rito']);
const CEL_MAX = 16;   // célula da grade, px nativos (16 = ícone 1:1; a mochila 10×6 cai em 16)

// Equipamento sem sistema ainda (roupas/armadura chegam depois)
const EQUIP = [
  ['cabeca', 'Cabeça', 468, 42, 22, 22], ['costas', 'Costas', 424, 46, 24, 30], ['torso', 'Torso', 462, 68, 34, 42],
  ['maos', 'Mãos', 424, 98, 22, 22], ['cintura', 'Cinto', 462, 112, 34, 12], ['pernas', 'Pernas', 467, 126, 24, 22], ['pes', 'Pés', 512, 126, 22, 22],
];

export class TelaInventario {
  constructor(ui) {
    this.ui = ui;
    this.aba = 'mochila';
  }

  // ---------- desenho ----------
  desenhar(ctx, T, jogo, assets) {
    const ui = this.ui, s = T.s, j = jogo.jogador, inv = jogo.inventario;
    const X = (x) => T.X.tr(x), Y = (y) => T.Y.t(y);
    nove(ctx, T, 'painel_couro', X(322), Y(2), 316 * s, 286 * s, 12);
    ui.reg({ id: 'fundoInv', fundo: true, x: X(322), y: Y(2), w: 316 * s, h: 286 * s });
    ctx.font = F.fraktur(T, 42); texto(ctx, T, 'Inventário', X(480), Y(13.5), COR.ouro, 'center', 'middle');
    this.botaoFechar(ctx, T, X(618), Y(8), 'fecharInv');

    // abas
    for (const [id, nome, x] of [['mochila', 'Mochila', 336], ['oficios', 'Ofícios', 410]]) {
      nove(ctx, T, this.aba === id ? 'botao_ativo' : 'botao_premido', X(x), Y(24), 70 * s, 13 * s, 3);
      ctx.font = F.cinzel(T, 14); texto(ctx, T, nome, X(x + 35), Y(30.7), this.aba === id ? '#FAE8B4' : COR.mudo, 'center', 'middle');
      ui.reg({ id: 'abaInv_' + id, abaInv: id, x: X(x), y: Y(24), w: 70 * s, h: 13 * s });
    }

    // boneco
    ctx.fillStyle = '#120F0C'; ctx.fillRect(X(332), Y(40), 296 * s, 110 * s);
    this.silhueta(ctx, T, X(479), Y(44));
    for (const [id, nome, x, y, w, h] of EQUIP) {
      const vestido = j.equip?.[id];
      let tipo = ui.hoverId === 'eq_' + id ? 'hover' : 'normal';
      if (ui.mao) { const a = ARMADURAS[ui.mao.item.id]; tipo = a && a.espaco === id ? 'ok' : 'bloqueado'; if (!a) tipo = 'normal'; }
      slot(ctx, T, X(x), Y(y), w * s, h * s, tipo);
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(X(x + 2), Y(y + 2), (w - 4) * s, (h - 4) * s);
      const it = vestido ? { id: vestido, qtd: 1 } : null;
      ui.reg({ id: 'eq_' + id, area: 'equip', espaco: id, i: 0, x: X(x), y: Y(y), w: w * s, h: h * s,
        item: it ? () => it : null, dica: it ? null : () => [[nome, 'titulo'], ['Vazio. Arraste uma roupa ou armadura para cá, ou clique direito nela na mochila.', 'nota']] });
      if (it) this.desenharNaGrade(ctx, T, assets, vestido, 0, X(x), Y(y), w * s, h * s);
    }
    // proteção total em palavras
    const pr = jogo.equipResumo?.protecao ?? 0;
    this.protecaoPalavra = pr >= 0.5 ? 'Forte' : pr >= 0.3 ? 'Boa' : pr >= 0.15 ? 'Razoável' : pr > 0 ? 'Leve' : null;
    const arma = j.arma !== 'maos' ? { id: 'arma_' + j.arma, qtd: 1 } : null;
    const esc = j.escudo ? { id: 'escudo_' + j.escudo, qtd: 1 } : null;
    this.slotGrande(ctx, T, assets, X(380), Y(62), 36, 64, arma, 'mao', 0, false);
    this.slotGrande(ctx, T, assets, X(544), Y(62), 36, 64, esc, 'escudo', 0, j.defArma.duasMaos && !!esc);
    ctx.font = F.cinzel(T, 12, 400);
    texto(ctx, T, 'MÃO PRINCIPAL', X(398), Y(129), COR.mudo, 'center', 'top');
    texto(ctx, T, 'MÃO SECUNDÁRIA', X(562), Y(129), COR.mudo, 'center', 'top');

    // resumo em palavras
    const def = j.defEscudo?.defesa ?? 0;
    const prot = this.protecaoPalavra ?? (def >= 0.7 ? 'Forte' : def >= 0.55 ? 'Boa' : def >= 0.45 ? 'Razoável' : def > 0 ? 'Leve' : 'Nenhuma');
    const calorEq = jogo.equipResumo?.calor ?? 0;
    ctx.font = F.cinzel(T, 13, 400); texto(ctx, T, 'Proteção', X(338), Y(44), COR.mudo);
    ctx.font = F.cinzel(T, 15, 700); texto(ctx, T, prot, X(338), Y(49), COR.claro);
    ctx.font = F.cinzel(T, 13, 400); texto(ctx, T, 'Calor', X(338), Y(57), COR.mudo);
    ctx.font = F.cinzel(T, 15, 700); texto(ctx, T, calorEq >= 4 ? 'Bem agasalhado' : calorEq >= 2 ? 'Agasalhado' : calorEq > 0 ? 'Pouco agasalho' : 'Sem agasalho', X(338), Y(62), COR.claro);
    ctx.font = F.cinzel(T, 14, 700); texto(ctx, T, `Conjunto ${j.conjunto === 1 ? 'II' : 'I'}`, X(622), Y(44), COR.ouro, 'right');
    ctx.font = F.italico(T, 15); texto(ctx, T, '(Q troca)', X(622), Y(50), COR.mudo, 'right');
    ui.reg({ id: 'conjunto', clique: 'conjunto', x: X(570), y: Y(42), w: 56 * s, h: 16 * s, dica: () => [['Conjunto de armas', 'titulo'], [`Reserva: ${j.reserva.arma !== 'maos' ? ITENS['arma_' + j.reserva.arma].nome : 'mãos nuas'}${j.reserva.escudo ? ' + ' + ESCUDOS[j.reserva.escudo].nome : ''}`, 'corpo'], ['Clique ou Q: trocar', 'ouro']] });

    // carga
    const peso = inv.peso, pmax = inv.pesoMax, fr = peso / pmax;
    icone(ctx, T, 'peso', X(334), Y(152));
    barra(ctx, T, X(352), Y(157), 196 * s, 8 * s, Math.min(1, fr), fr > 1 ? '#D8452E' : fr > 0.75 ? '#DCAA5A' : COR.pal.ouro[3]);
    ctx.font = F.alegreya(T, 17, 700);
    texto(ctx, T, `${kg(peso)} / ${kg(pmax)} kg`, X(556), Y(161), fr > 1 ? '#D8452E' : COR.claro, 'left', 'middle');

    if (this.aba === 'oficios') { this.desenharOficios(ctx, T, jogo, assets); return; }

    // grade da mochila
    const cel = Math.min(CEL_MAX, Math.floor(288 / inv.largura), Math.floor(104 / inv.altura));
    ctx.font = F.cinzel(T, 13, 400);
    texto(ctx, T, `MOCHILA · ${inv.largura}×${inv.altura}`, X(480), Y(167), COR.mudo, 'center', 'top');
    this.grade(ctx, T, assets, inv, X(480 - inv.largura * cel / 2), Y(175), cel, 'mochila');
  }

  // Aba Ofícios: receitas em duas colunas; clique faz (se der)
  desenharOficios(ctx, T, jogo, assets) {
    const ui = this.ui, s = T.s, X = (x) => T.X.tr(x), Y = (y) => T.Y.t(y);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(X(334), Y(170), 292 * s, 112 * s);
    const est = estacoesPerto(jogo);
    ctx.font = F.italico(T, 14);
    texto(ctx, T, `Aqui: à mão${est.has('fogo') ? ' · no fogo' : ''}${est.has('bigorna') ? ' · na bigorna' : ''}   (fogo e bigorna a 2 passos)`, X(480), Y(172), COR.mudo, 'center', 'top');
    RECEITAS.forEach((rec, k) => {
      const col = k % 2, lin = Math.floor(k / 2);
      const x = X(337 + col * 145), y = Y(179 + lin * 12.6), w = 142 * s, h = 12 * s;
      const motivo = motivoReceita(jogo, rec, est), id = 'rec_' + rec.id;
      const sobre = ui.hoverId === id;
      ctx.fillStyle = sobre ? 'rgba(220,180,90,0.18)' : 'rgba(255,255,255,0.03)'; ctx.fillRect(x, y, w, h);
      const icone = rec.faz ? rec.faz[0] : 'pedra';
      this.desenharNaGrade(ctx, T, assets, icone, 0, x, y, 12 * s, 12 * s, motivo ? 0.45 : 1);
      ctx.font = F.cinzel(T, 12, motivo ? 400 : 700);
      texto(ctx, T, rec.nome + (rec.faz && rec.faz[1] > 1 ? ` ×${rec.faz[1]}` : ''), x + 14 * s, y + 6 * s, motivo ? COR.mudo : COR.claro, 'left', 'middle');
      ui.reg({ id, clique: id, x, y, w, h, dica: () => {
        const L = [[rec.nome, 'titulo'], [`Usa: ${Object.entries(rec.usa).map(([i, q]) => `${q} ${ITENS[i].nome.toLowerCase()}`).join(', ')}`, 'estado'], [`Onde: ${ESTACOES[rec.estacao].nome}`, 'sub']];
        if (rec.desc) L.push([rec.desc, 'nota']);
        L.push([motivoReceita(jogo, rec) ?? 'Clique para fazer', motivoReceita(jogo, rec) ? 'nota' : 'ouro']);
        return L;
      } });
    });
  }

  desenharConteiner(ctx, T, jogo, assets) {
    const ui = this.ui, s = T.s, c = ui.conteiner;
    if (!c) return;
    const X = (x) => T.X.tl(x), Y = (y) => T.Y.t(y);
    const cel = Math.min(CEL_MAX, Math.floor(288 / c.inv.largura)), alt = c.inv.altura * cel;
    const h = 44 + alt + 22;
    nove(ctx, T, 'painel_couro', X(2), Y(2), 316 * s, h * s, 12);
    ui.reg({ id: 'fundoCont', fundo: true, x: X(2), y: Y(2), w: 316 * s, h: h * s });
    ctx.font = F.fraktur(T, 36); texto(ctx, T, c.titulo ?? 'Contêiner', X(160), Y(13), COR.ouro, 'center', 'middle');
    ctx.font = F.italico(T, 16);
    texto(ctx, T, c.loja ? `${c.lugar ?? ''} · na bolsa: ${jogo.inventario.contar('moedas')} moedas` : `${c.lugar ?? 'ermo'} · ${kg(c.inv.peso)} kg`, X(160), Y(26), c.loja ? COR.ouro : COR.mudo, 'center', 'middle');
    this.botaoFechar(ctx, T, X(298), Y(8), 'fecharCont');
    this.grade(ctx, T, assets, c.inv, X(160 - c.inv.largura * cel / 2), Y(36), cel, 'conteiner');
    if (c.inv.vazio()) { ctx.font = F.italico(T, 20); texto(ctx, T, 'Nada aqui.', X(160), Y(36 + alt / 2), COR.mudo, 'center', 'middle'); }
    const by = 40 + alt;
    if (c.loja) {
      ctx.font = F.italico(T, 15);
      texto(ctx, T, 'Arraste para a mochila: compra · da mochila para cá: vende', X(160), Y(by + 7), COR.mudo, 'center', 'middle');
      return;
    }
    nove(ctx, T, ui.hoverId === 'pegarTudo' ? 'botao_ativo' : 'botao', X(110), Y(by), 100 * s, 14 * s, 3);
    ctx.font = F.cinzel(T, 13, 700); texto(ctx, T, 'Pegar tudo (Shift+E)', X(160), Y(by + 7.3), COR.claro, 'center', 'middle');
    ui.reg({ id: 'pegarTudo', clique: 'pegarTudo', x: X(110), y: Y(by), w: 100 * s, h: 14 * s });
  }

  // Grade "Tetris": fundo de células, itens por cima com o seu formato e,
  // com um item na mão, a prévia de onde ele cai.
  grade(ctx, T, assets, inv, x0, y0, cel, area) {
    const ui = this.ui, s = T.s, c = cel * s;
    const W = inv.largura * c, H = inv.altura * c;
    const g = { inv, area, x0, y0, cel: c };
    // fundo e linhas das células
    ctx.fillStyle = '#17130F'; ctx.fillRect(x0 - s, y0 - s, W + 2 * s, H + 2 * s);
    ctx.fillStyle = '#231D17';
    for (let cy = 0; cy < inv.altura; cy++) for (let cx = 0; cx < inv.largura; cx++) ctx.fillRect(x0 + cx * c + s, y0 + cy * c + s, c - s, c - s);
    ctx.strokeStyle = COR.pal.ferro[2]; ctx.lineWidth = s; ctx.strokeRect(x0 - s / 2, y0 - s / 2, W + s, H + s);
    ui.reg({ id: 'grade_' + area, area, grade: g, x: x0, y: y0, w: W, h: H });

    // itens
    inv.espacos.forEach((it, i) => {
      const [w, h] = Inventario.tam(it.id, it.r);
      const x = x0 + it.x * c, y = y0 + it.y * c;
      const id = `${area}${i}`;
      const sobre = !ui.mao && ui.hoverId === id;
      ctx.fillStyle = sobre ? '#4A3B27' : '#33291F';
      ctx.fillRect(x + s, y + s, w * c - s, h * c - s);
      ctx.strokeStyle = sobre ? COR.pal.ouro[4] : COR.pal.ouro[1]; ctx.lineWidth = s;
      ctx.strokeRect(x + 1.5 * s, y + 1.5 * s, w * c - 2 * s, h * c - 2 * s);
      ui.reg({ id, area, i, grade: g, x, y, w: w * c, h: h * c, item: () => it });
      this.desenharNaGrade(ctx, T, assets, it.id, it.r, x, y, w * c, h * c);
      if (it.qtd > 1) { ctx.font = F.alegreya(T, 13, 700); texto(ctx, T, String(it.qtd), x + w * c - s, y + h * c, '#FFF4D8', 'right', 'bottom'); }
    });

    // lugar de onde o item da mão saiu
    const m = ui.mao;
    if (m && m.origem.area === area && m.origem.x != null) {
      const [w, h] = Inventario.tam(m.item.id, m.origem.r);
      this.tracejadoPx(ctx, T, x0 + m.origem.x * c, y0 + m.origem.y * c, w * c, h * c);
    }
    // prévia
    if (m && ui.hover?.grade?.area === area) {
      const p = ui.previa(g);
      const [w, h] = Inventario.tam(m.item.id, m.item.r);
      const cx = Math.max(0, p.x), cy = Math.max(0, p.y);
      const cw = Math.min(inv.largura, p.x + w) - cx, ch = Math.min(inv.altura, p.y + h) - cy;
      if (cw > 0 && ch > 0) {
        const cor = { ok: [90, 170, 80], pilha: [90, 170, 80], troca: [220, 170, 70], bloqueado: [200, 60, 45] }[p.tipo];
        ctx.fillStyle = `rgba(${cor},0.33)`; ctx.fillRect(x0 + cx * c, y0 + cy * c, cw * c, ch * c);
        ctx.strokeStyle = `rgb(${cor})`; ctx.lineWidth = s; ctx.strokeRect(x0 + cx * c + s / 2, y0 + cy * c + s / 2, cw * c - s, ch * c - s);
      }
    }
  }

  // Desenha o item dentro de um retângulo de px de tela (w × h).
  // Armas usam a própria arte em pixel, em pé (ou deitada se girada);
  // o resto usa o ícone 16×16, no maior tamanho inteiro que couber.
  desenharNaGrade(ctx, T, assets, id, r, x, y, w, h, alfa = 1) {
    const def = ITENS[id], s = T.s;
    const img = def.tipo === 'arma' ? armaEmPe(def.arma) : null;
    ctx.save(); ctx.globalAlpha *= alfa; ctx.imageSmoothingEnabled = false;
    if (img) {
      const iw = r ? img.height : img.width, ih = r ? img.width : img.height;
      const k = Math.min((w - 2 * s) / iw, (h - 2 * s) / ih);
      const k2 = k >= 1 ? Math.floor(k) : k;   // inteiro quando dá: pixel nítido
      ctx.translate(Math.round(x + w / 2), Math.round(y + h / 2));
      if (r) ctx.rotate(Math.PI / 2);
      ctx.drawImage(img, Math.round(-img.width * k2 / 2), Math.round(-img.height * k2 / 2), img.width * k2, img.height * k2);
      ctx.restore();
      return;
    }
    ctx.restore();
    // ícone 16×16 em múltiplo inteiro de px de tela (nítido); no mínimo 1:1
    const k = Math.max(1, Math.floor((Math.min(w, h) - s) / 16));
    const tam = 16 * k;
    desenharIconeItem(ctx, T, assets, id, Math.round(x + (w - tam) / 2), Math.round(y + (h - tam) / 2), tam / (16 * s), alfa);
  }

  tracejadoPx(ctx, T, x, y, w, h) {
    const s = T.s;
    ctx.save(); ctx.setLineDash([2 * s, 2 * s]); ctx.strokeStyle = COR.pal.ouro[3]; ctx.lineWidth = s;
    ctx.strokeRect(x + 1.5 * s, y + 1.5 * s, w - 3 * s, h - 3 * s); ctx.restore();
  }

  slotGrande(ctx, T, assets, x, y, w, h, it, area, apagado) {
    const ui = this.ui, s = T.s, id = area;
    let tipo = ui.hoverId === id ? 'hover' : 'normal';
    if (ui.mao) {
      const d = ITENS[ui.mao.item.id];
      tipo = (area === 'mao' ? d.tipo === 'arma' : d.tipo === 'escudo') ? 'ok' : 'bloqueado';
    }
    slot(ctx, T, x, y, w * s, h * s, tipo);
    ui.reg({ id, area, i: 0, x, y, w: w * s, h: h * s, item: it ? () => it : null });
    if (it) {
      ctx.save(); if (apagado) ctx.globalAlpha = 0.35;
      desenharIconeItem(ctx, T, assets, it.id, x + ((w - 32) / 2) * s, y + ((h - 32) / 2) * s, 2);
      ctx.restore();
    } else if (ui.mao && ui.mao.origem.area === area) this.tracejado(ctx, T, x, y, w, h);
  }

  tracejado(ctx, T, x, y, w, h) {
    const s = T.s;
    ctx.save(); ctx.setLineDash([2 * s, 2 * s]); ctx.strokeStyle = COR.pal.ouro[3]; ctx.lineWidth = s;
    ctx.strokeRect(x + 3.5 * s, y + 3.5 * s, (w - 7) * s, (h - 7) * s); ctx.restore();
  }

  botaoFechar(ctx, T, x, y, id) {
    const s = T.s;
    nove(ctx, T, this.ui.hoverId === id ? 'botao_ativo' : 'botao', x, y, 14 * s, 13 * s, 3);
    ctx.font = F.cinzel(T, 22, 700); texto(ctx, T, '×', x + 7 * s, y + 6 * s, COR.claro, 'center', 'middle');
    this.ui.reg({ id, clique: id, x, y, w: 14 * s, h: 13 * s });
  }

  // silhueta simples do corpo no fundo do boneco
  silhueta(ctx, T, cx, y) {
    const s = T.s;
    ctx.fillStyle = '#1d1813';
    ctx.beginPath(); ctx.arc(cx, y + 9 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - 22 * s, y + 20 * s, 44 * s, 46 * s);
    ctx.fillRect(cx - 14 * s, y + 66 * s, 12 * s, 38 * s); ctx.fillRect(cx + 2 * s, y + 66 * s, 12 * s, 38 * s);
  }

  // ---------- dica de item ----------
  dicaItem(it, area, temConteiner, toque, conteiner = null, jogo = null) {
    const d = ITENS[it.id];
    const L = [[`${d.nome}${it.qtd > 1 ? ' ×' + it.qtd : ''}`, 'titulo'], [linhaTipo(d), 'sub'], 'linha'];
    L.push([`Peso: ${kg(d.peso * it.qtd)} kg · Ocupa ${d.forma[0]}×${d.forma[1]}`, 'estado']);
    if (d.tipo === 'arma') L.push([`Golpe: ${golpeEmPalavras(d.arma)}`, 'estado']);
    if (d.tipo === 'escudo') L.push([`Defesa: ${defesaEmPalavras(d.escudo)}`, 'estado']);
    if (d.tipo === 'armadura') {
      const a = ARMADURAS[it.id];
      const p = a.protecao >= 0.3 ? 'muito alta' : a.protecao >= 0.18 ? 'alta' : a.protecao >= 0.08 ? 'média' : a.protecao > 0 ? 'baixa' : 'nenhuma';
      L.push([`Proteção ${p}${a.calor ? ' · aquece' : ''}`, 'estado']);
      if (a.set) L.push([`Conjunto: ${SETS[a.set].nome}`, 'ouro']);
    }
    if (d.desc) L.push([d.desc, 'nota']);
    if (conteiner?.loja && jogo) {
      if (area === 'conteiner') L.push([`Preço: ${precoCompra(jogo, it.id, conteiner.loja)} moedas cada`, 'ouro']);
      else if (it.id !== 'moedas') L.push([`O mercador paga ${precoVenda(jogo, it.id)} moedas cada`, 'ouro']);
      else if (LOJAS[conteiner.loja].esmola) L.push(['Solte na loja do irmão: esmola', 'ouro']);
    }
    const acoes = [];
    if (area === 'mao' || area === 'escudo' || area === 'equip') acoes.push('Clique dir.: guardar na mochila');
    else if (area === 'conteiner' && conteiner?.loja) acoes.push('Arraste para a mochila ou clique dir.: comprar');
    else if (area === 'conteiner') acoes.push('Clique dir.: pegar', 'Shift: mover');
    else {
      if (USAVEL.has(d.tipo)) acoes.push('Clique dir.: usar');
      else if (d.tipo === 'arma' || d.tipo === 'escudo') acoes.push('Clique dir.: equipar');
      else if (d.tipo === 'armadura') acoes.push('Clique dir.: vestir');
      if (temConteiner) acoes.push('Shift: mover');
      if (it.qtd > 1) acoes.push('Ctrl: dividir');
      acoes.push('R: girar na mão');
    }
    L.push([toque ? acoes.join(' · ').replaceAll('Clique dir.', 'Segurar').replace('R: girar na mão', 'botão Girar: gira na mão') : acoes.join(' · '), 'ouro']);
    return L;
  }

  // ---------- regras de arrastar ----------
  aceita(area, alvo, item) {
    if (area === 'mochila' || area === 'conteiner') return true;
    return false;
  }
}

export const kg = (v) => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');
