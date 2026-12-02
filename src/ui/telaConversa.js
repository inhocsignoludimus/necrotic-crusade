// =====================================================================
// CONVERSA (Etapa 5): painel da esquerda com quem está falando.
// Nome, facção e humor dela, a fala, e as respostas como botões
// (clique, ou as teclas 1-6). Usado por mercadores com missão, pelo
// Capitão, pelos sobreviventes e pelos recrutas (ordens).
// conversa = { npc, titulo, sub, texto, opcoes: [{ texto, fn, desligada }] }
// =====================================================================
import { COR, F, texto, nove, paragrafo } from './ui9.js';

export function desenharConversa(ctx, T, ui) {
  const c = ui.conversa;
  if (!c) return;
  const s = T.s, X = (x) => T.X.tl(x), Y = (y) => T.Y.t(y);
  const h = 70 + c.opcoes.length * 17 + Math.ceil((c.texto?.length ?? 0) / 62) * 8;
  const H = Math.min(286, Math.max(120, h));
  nove(ctx, T, 'painel_couro', X(2), Y(2), 316 * s, H * s, 12);
  ui.reg({ id: 'fundoConv', fundo: true, x: X(2), y: Y(2), w: 316 * s, h: H * s });
  ctx.font = F.fraktur(T, 34); texto(ctx, T, c.titulo, X(160), Y(13), COR.ouro, 'center', 'middle');
  if (c.sub) { ctx.font = F.italico(T, 16); texto(ctx, T, c.sub, X(160), Y(26), COR.mudo, 'center', 'middle'); }
  // botão de fechar
  nove(ctx, T, ui.hoverId === 'fecharConv' ? 'botao_ativo' : 'botao', X(298), Y(8), 14 * s, 13 * s, 3);
  ctx.font = F.cinzel(T, 22, 700); texto(ctx, T, '×', X(305), Y(14), COR.claro, 'center', 'middle');
  ui.reg({ id: 'fecharConv', clique: 'fecharConv', x: X(298), y: Y(8), w: 14 * s, h: 13 * s });
  ctx.font = F.alegreya(T, 20);
  let y = paragrafo(ctx, T, `“${c.texto}”`, X(18), Y(36), 284 * s, COR.claro, Math.round(7.4 * s));
  y = (y - T.Y.t(0)) / s + 6;
  c.opcoes.forEach((o, k) => {
    const id = 'conv_' + k, bx = X(18), by = Y(y), bw = 284 * s, bh = 14 * s;
    nove(ctx, T, o.desligada ? 'botao_premido' : ui.hoverId === id ? 'botao_ativo' : 'botao', bx, by, bw, bh, 3);
    ctx.font = F.cinzel(T, 14, 700);
    texto(ctx, T, `${k + 1}. ${o.texto}`, bx + 6 * s, by + 7.2 * s, o.desligada ? COR.mudo : COR.claro, 'left', 'middle');
    ui.reg({ id, clique: id, x: bx, y: by, w: bw, h: bh, dica: o.dica ? () => [[o.dica, 'nota']] : null });
    y += 17;
  });
}
