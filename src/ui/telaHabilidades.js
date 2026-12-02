// =====================================================================
// ÁRVORE DE HABILIDADES (K) — metade esquerda (ui_spec.md §6)
// 6 ramos em abas à direita (Combate, Sobrevivência, Ofícios, Fé,
// Liderança, Exorcismo). Nós de vitral numa grade de 3 colunas × 6
// linhas; posição e ícone vêm de assets/ui/arvore_habilidades.json.
// A lógica (pontos, liberar, treino por uso) continua em
// jogo/habilidades.js. Clique num nó disponível gasta 1 ponto.
// =====================================================================
import { RAMOS, NOS, FONTES_DE_PONTOS } from '../jogo/habilidades.js';
import { UI, idLayout } from './assetsUi.js';
import { COR, F, texto, nove, img, icone, barra } from './ui9.js';

const COLS = [53, 132, 211], ROW0 = 44, DR = 41;
const TAB_Y0 = 26, TAB_PASSO = 42, TAB_H = 40;
const COR_RAMO = { combate: 'sangue', sobrevivencia: 'verde', oficios: 'madeira', fe: 'ouro', lideranca: 'azul', exorcismo: 'roxo' };

// posição de reserva (se o JSON faltar): profundidade dos requisitos
const prof = {};
const p = (id) => (prof[id] ??= NOS[id].req.length ? 1 + Math.max(...NOS[id].req.map(p)) : 0);

function layout(no, k) {
  const L = UI.layoutArvore[idLayout(no.id)];
  if (L) return L;
  return { col: k % 3, lin: Math.min(5, p(no.id)), icone: 'habilidades' };
}

export class TelaHabilidades {
  constructor(ui) { this.ui = ui; this.ramo = 0; }

  estado(h, id) { return h.tem(id) ? 'aprendido' : h.requisitosOk(id) ? 'disponivel' : 'bloqueado'; }

  desenhar(ctx, T, jogo, assets) {
    const ui = this.ui, s = T.s, h = jogo.habilidades;
    const X = (x) => T.X.tl(x), Y = (y) => T.Y.t(y);
    const ramo = RAMOS[this.ramo], cor = COR_RAMO[ramo.id];
    nove(ctx, T, 'painel_couro', X(2), Y(2), 316 * s, 286 * s, 12);
    ui.reg({ id: 'fundoHab', fundo: true, x: X(2), y: Y(2), w: 316 * s, h: 286 * s });
    nove(ctx, T, 'pergaminho', X(12), Y(26), 240 * s, 254 * s, 12);
    ctx.font = F.fraktur(T, 40); texto(ctx, T, 'Habilidades', X(92), Y(11.5), COR.ouro, 'center', 'middle');

    // placa de pontos
    nove(ctx, T, 'tooltip', X(180), Y(6), 64 * s, 16 * s, 4);
    ctx.font = F.cinzel(T, 18, 700);
    const pulso = h.pontos > 0 ? 0.75 + 0.25 * Math.sin(jogo.tempo * 4) : 1;
    ctx.save(); ctx.globalAlpha = pulso;
    texto(ctx, T, `Pontos: ${h.pontos}`, X(212), Y(14.3), h.pontos > 0 ? '#FAE8B4' : COR.mudo, 'center', 'middle');
    ctx.restore();
    const g = h.ganhos ?? { dias: 0, lugares: 0, bestiario: 0 };
    ui.reg({ id: 'placaPontos', x: X(180), y: Y(6), w: 64 * s, h: 16 * s, dica: () => [
      ['Pontos de habilidade', 'titulo'],
      [`Ganhe 1 ponto a cada dia sobrevivido, a cada ${FONTES_DE_PONTOS.LUGARES_POR_PONTO} lugares descobertos e a cada nota nova no bestiário.`, 'corpo'],
      [`Até agora: ${g.dias} de dias · ${g.lugares} de lugares · ${g.bestiario} do bestiário`, 'nota'],
      [`Título: ${h.titulo()}`, 'ouro'],
    ] });
    this.botaoFechar(ctx, T, X(298), Y(8));

    // abas de ramo
    RAMOS.forEach((r, i) => {
      const y = TAB_Y0 + i * TAB_PASSO, ativa = i === this.ramo;
      if (UI.mold(`aba_ramo_${r.id}_${ativa ? 'ativa' : 'inativa'}`)) img(ctx, T, `aba_ramo_${r.id}_${ativa ? 'ativa' : 'inativa'}`, X(254), Y(y));
      else nove(ctx, T, ativa ? 'botao_ativo' : 'botao_premido', X(254), Y(y), 60 * s, TAB_H * s, 3);
      if (ui.hoverId === 'ramo' + i && !ativa) { ctx.fillStyle = 'rgba(255,240,200,0.08)'; ctx.fillRect(X(256), Y(y + 2), 56 * s, (TAB_H - 4) * s); }
      ctx.font = F.cinzel(T, r.nome.length > 9 ? 13 : 15, 700);
      texto(ctx, T, r.nome, X(285), Y(y + 28.5), ativa ? '#FAE8B4' : COR.mudo, 'center', 'middle');
      const livres = r.nos.filter((no) => h.podeLiberar(no.id)).length;
      if (livres && !ativa) { ctx.fillStyle = COR.pal.ouro[4]; ctx.fillRect(X(306), Y(y + 4), 4 * s, 4 * s); }
      ui.reg({ id: 'ramo' + i, ramo: i, x: X(254), y: Y(y), w: 60 * s, h: TAB_H * s });
    });

    // nós e linhas
    const pos = {}, ocup = new Set();
    ramo.nos.forEach((no, k) => { const L = layout(no, k); pos[no.id] = { ...L, cx: COLS[L.col], cy: ROW0 + L.lin * DR }; ocup.add(L.col + ',' + L.lin); });
    for (const no of ramo.nos) for (const r of no.req) {
      if (!pos[r]) continue;
      const pts = rota(pos[no.id], pos[r], ocup);
      const ok = h.tem(r);
      const c = ok ? '#C99633' : '#4A2F18';
      for (let k = 0; k < pts.length - 1; k++) {
        const [x0, y0] = pts[k], [x1, y1] = pts[k + 1];
        this.seg(ctx, T, x0 + 1, y0 + 1, x1 + 1, y1 + 1, COR.pal.madeira[0]);
        this.seg(ctx, T, x0, y0, x1, y1, c);
      }
      const { cx, cy } = pos[no.id];
      ctx.fillStyle = c; ctx.beginPath();
      ctx.moveTo(X(cx - 3), Y(cy - 18)); ctx.lineTo(X(cx + 3), Y(cy - 18)); ctx.lineTo(X(cx), Y(cy - 14)); ctx.fill();
    }
    for (const no of ramo.nos) {
      const { cx, cy, icone: ic } = pos[no.id], e = this.estado(h, no.id), nv = h.nivel(no.id);
      const pode = h.podeLiberar(no.id);
      ctx.save();
      if (e === 'disponivel' && pode) { ctx.shadowColor = '#ffe39a'; ctx.shadowBlur = (4 + 3 * Math.sin(jogo.tempo * 3)) * s; }
      img(ctx, T, `no_${cor}_${e}`, X(cx - 13), Y(cy - 13));
      ctx.restore();
      icone(ctx, T, ic, X(cx - 8), Y(cy - 8), 1, e === 'bloqueado' ? 0.35 : 1, assets);
      if (e === 'aprendido') {
        const pr = h.progresso(no.id);
        barra(ctx, T, X(cx - 13), Y(cy + 14), 26 * s, 3 * s, pr ? pr.feito / pr.alvo : 1, COR.pal.ouro[4]);
      }
      if (ui.hoverId === 'no_' + no.id) { ctx.strokeStyle = COR.pal.ouro[5]; ctx.lineWidth = s; ctx.beginPath(); ctx.arc(X(cx), Y(cy), 14.5 * s, 0, Math.PI * 2); ctx.stroke(); }
      ctx.font = F.cinzel(T, 14, 700);
      texto(ctx, T, no.nome, X(cx), Y(cy + 19.3), e === 'bloqueado' ? '#7D6446' : COR.tinta, 'center', 'top', false);
      ctx.font = F.alegreya(T, 16, 700);
      texto(ctx, T, `${nv}/${no.max}`, X(cx + 15), Y(cy + 6), nv ? COR.tintaVerm : '#7D6446', 'left', 'top', false);
      ui.reg({ id: 'no_' + no.id, no: no.id, x: X(cx - 14), y: Y(cy - 14), w: 28 * s, h: 28 * s, dicaNo: { no, cy, ramo } });
    }
    ctx.font = F.italico(T, 15);
    texto(ctx, T, 'K fecha · clique num nó para gastar 1 ponto', X(132), Y(283), COR.mudo, 'center', 'middle');
  }

  // dica ao lado do painel, alinhada ao nó
  dicaNo(h, { no, ramo }) {
    const e = this.estado(h, no.id), nv = h.nivel(no.id);
    const rot = { aprendido: 'aprendido', disponivel: 'disponível', bloqueado: 'bloqueado' }[e];
    const L = [[no.nome, 'titulo'], [`${ramo.nome} · nível ${nv}/${no.max} · ${rot}`, 'sub'], [no.desc, 'corpo']];
    const falta = no.req.filter((r) => !h.tem(r));
    if (no.req.length) L.push(['Exige: ' + no.req.map((r) => NOS[r].nome + (falta.includes(r) ? ' (falta)' : '')).join(' e '), falta.length ? 'laranja' : 'verde']);
    if (no.max > 1) { L.push(['Sobe com o uso:', 'sub']); L.push([no.sobe + '.', 'nota']); }
    else L.push(['Nível único: não treina.', 'sub']);
    if (no.ativo !== true) L.push([`O efeito chega na ${no.ativo}. Dá para aprender e ir treinando antes.`, 'nota']);
    const rod = falta.length ? 'Falta pré-requisito' : e === 'disponivel' ? (h.pontos > 0 ? 'Clique: gastar 1 ponto' : 'Sem pontos livres') : nv >= no.max ? 'Nível máximo' : 'Treino em andamento';
    L.push([rod, falta.length ? 'laranja' : 'ouro']);
    return L;
  }

  seg(ctx, T, x0, y0, x1, y1, c) {
    const s = T.s, X = (x) => T.X.tl(x), Y = (y) => T.Y.t(y);
    ctx.fillStyle = c;
    if (x0 === x1) ctx.fillRect(X(x0), Y(Math.min(y0, y1)), s, (Math.abs(y1 - y0) + 1) * s);
    else ctx.fillRect(X(Math.min(x0, x1)), Y(y0), (Math.abs(x1 - x0) + 1) * s, s);
  }

  botaoFechar(ctx, T, x, y) {
    const s = T.s;
    nove(ctx, T, this.ui.hoverId === 'fecharHab' ? 'botao_ativo' : 'botao', x, y, 14 * s, 13 * s, 3);
    ctx.font = F.cinzel(T, 22, 700); texto(ctx, T, '×', x + 7 * s, y + 6 * s, COR.claro, 'center', 'middle');
    this.ui.reg({ id: 'fecharHab', clique: 'fecharHab', x, y, w: 14 * s, h: 13 * s });
  }
}

// Linha ortogonal pai -> filho sem atravessar nós (a mesma regra dos mockups)
function rota(n, pai, ocup) {
  const px = pai.cx, py = pai.cy, cx = n.cx, cy = n.cy;
  if (pai.col === n.col) return [[px, py + 26], [cx, cy - 15]];
  const passo = n.col > pai.col ? 1 : -1;
  let livre = true;
  for (let c = pai.col + passo; c !== n.col + passo; c += passo) if (ocup.has(c + ',' + pai.lin)) livre = false;
  for (let l = pai.lin + 1; l < n.lin; l++) if (ocup.has(n.col + ',' + l)) livre = false;
  if (livre) return [[px + 13 * passo, py], [cx, py], [cx, cy - 15]];
  return [[px, py + 26], [px, cy - 22], [cx, cy - 22], [cx, cy - 15]];
}
