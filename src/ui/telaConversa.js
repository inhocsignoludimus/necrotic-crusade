// =====================================================================
// CONVERSA (Etapa 5): painel ao lado do personagem com quem está falando.
// Nome, facção e humor dela, a fala, e as respostas como botões
// (clique, ou as teclas 1-6). Usado por mercadores com missão, pelo
// Capitão, pelos sobreviventes e pelos recrutas (ordens).
// conversa = { npc, titulo, sub, texto, opcoes: [{ texto, fn, desligada }] }
// Fica à esquerda do centro da tela (o jogador está no meio), com letra
// grande; a altura acompanha o texto.
// =====================================================================
import { COR, F, texto, nove, quebrar } from './ui9.js';

// medidas nativas; no celular (tela pequena, escala 1) tudo cresce 30%
const MEDIDAS = {
  pc: { LARG: 300, MARGEM: 12, BTN: 19, ENTRE_BTN: 22, FT: 26, FB: 19, EL: 9.4 },
  toque: { LARG: 310, MARGEM: 10, BTN: 25, ENTRE_BTN: 28, FT: 34, FB: 28, EL: 12.2 },
};

export function desenharConversa(ctx, T, ui) {
  const c = ui.conversa;
  if (!c) return;
  const s = T.s;
  const { LARG, MARGEM, BTN, ENTRE_BTN, FT, FB, EL } = ui.jogo?.toque?.ativo ? MEDIDAS.toque : MEDIDAS.pc;
  // bem ao lado do personagem: termina pouco antes do centro (320), centrado na vertical
  const px = Math.max(4, 312 - LARG), X = (x) => T.X.c(px + x);
  ctx.font = F.alegreya(T, FT);
  const linhas = quebrar(ctx, `“${c.texto ?? ''}”`, (LARG - MARGEM * 2) * s);
  const entreLinha = EL;
  const topoTexto = c.sub ? 40 : 32;
  const H = Math.min(340, topoTexto + linhas.length * entreLinha + 8 + c.opcoes.length * ENTRE_BTN + 8);
  const py = Math.max(6, Math.min(176 - H / 2, 282 - H)), Y = (y) => T.Y.c(py + y);

  nove(ctx, T, 'painel_couro', X(0), Y(0), LARG * s, H * s, 12);
  ui.reg({ id: 'fundoConv', fundo: true, x: X(0), y: Y(0), w: LARG * s, h: H * s });
  ctx.font = F.fraktur(T, 40); texto(ctx, T, c.titulo, X(LARG / 2), Y(15), COR.ouro, 'center', 'middle');
  if (c.sub) { ctx.font = F.italico(T, 20); texto(ctx, T, c.sub, X(LARG / 2), Y(29), COR.mudo, 'center', 'middle'); }
  // botão de fechar
  const fx = LARG - 22;
  nove(ctx, T, ui.hoverId === 'fecharConv' ? 'botao_ativo' : 'botao', X(fx), Y(8), 16 * s, 15 * s, 3);
  ctx.font = F.cinzel(T, 26, 700); texto(ctx, T, '×', X(fx + 8), Y(15.5), COR.claro, 'center', 'middle');
  ui.reg({ id: 'fecharConv', clique: 'fecharConv', x: X(fx), y: Y(8), w: 16 * s, h: 15 * s });

  ctx.font = F.alegreya(T, FT);
  let y = topoTexto;
  for (const ln of linhas) { texto(ctx, T, ln, X(MARGEM), Y(y), COR.claro, 'left', 'top'); y += entreLinha; }
  y += 8;
  ctx.font = F.cinzel(T, FB, 700);
  c.opcoes.forEach((o, k) => {
    const id = 'conv_' + k, bx = X(MARGEM), by = Y(y), bw = (LARG - MARGEM * 2) * s, bh = BTN * s;
    nove(ctx, T, o.desligada ? 'botao_premido' : ui.hoverId === id ? 'botao_ativo' : 'botao', bx, by, bw, bh, 3);
    let rot = `${k + 1}. ${o.texto}`;
    while (ctx.measureText(rot).width > bw - 12 * s && rot.length > 4) rot = rot.slice(0, -2) + '…';
    texto(ctx, T, rot, bx + 6 * s, by + (BTN / 2 + 0.4) * s, o.desligada ? COR.mudo : COR.claro, 'left', 'middle');
    ui.reg({ id, clique: id, x: bx, y: by, w: bw, h: bh, dica: o.dica ? () => [[o.dica, 'nota']] : null });
    y += ENTRE_BTN;
  });
}
