// =====================================================================
// OBJETIVOS NA TELA
//  - quadro do capítulo atual (canto de cima, à esquerda, abaixo do selo
//    da jam): título, o que fazer, progresso, seta e distância até o alvo
//  - marca do alvo no minimapa (chamada pelo HUD)
//  - painel do tutorial (embaixo, no meio) com "Pular tutorial"
//  - contagem da vigília (grande, no alto)
//  - tela de vitória (DOM, por cima de tudo)
// =====================================================================
import { COR, F, texto, nove, quebrar } from './ui9.js';
import { CAPITULOS } from '../jogo/campanha.js';
import { PASSOS } from '../jogo/tutorial.js';
import { CONFIG } from '../config.js';

const T_ = CONFIG.TILE;

// devolve a altura usada (nativa), para o HUD empurrar os retratos dos recrutas
export function desenharObjetivo(ctx, T, jogo) {
  const c = jogo.campanha, cap = c?.capitulo;
  if (!cap || c.fim) return 0;
  const s = T.s, toque = !!jogo.toque?.ativo, k = toque ? 1.25 : 1;
  const W = 196, X = (x) => T.X.tl(6 + x), Y0 = 22;
  const FT = Math.round(19 * k), EL = 7.2 * k;
  ctx.font = F.alegreya(T, FT);
  const linhas = quebrar(ctx, cap.texto, (W - 14) * s);
  const prog = cap.progresso?.(jogo, c) ?? '';
  const alvo = c.alvo();
  const H = 15 * k + linhas.length * EL + (prog ? EL : 0) + (alvo ? EL + 2 : 0) + 6;
  const Y = (y) => T.Y.t(Y0 + y);
  nove(ctx, T, 'tooltip', X(0), Y(0), W * s, H * s, 4);
  ctx.font = F.cinzel(T, Math.round(15 * k), 900);
  texto(ctx, T, `Capítulo ${c.i + 1}/${CAPITULOS.length} · ${cap.titulo}`, X(7), Y(4), COR.ouro, 'left', 'top');
  ctx.font = F.alegreya(T, FT);
  let y = 4 + 10 * k;
  for (const ln of linhas) { texto(ctx, T, ln, X(7), Y(y), COR.claro, 'left', 'top'); y += EL; }
  if (prog) { ctx.font = F.italico(T, FT); texto(ctx, T, prog, X(7), Y(y), cap.id === 'vigilia' && c.vigilia?.longe ? '#E07A5A' : COR.ouro, 'left', 'top'); y += EL; }
  if (alvo) {
    const j = jogo.jogador, dx = alvo.x - j.x, dy = alvo.y - j.y, d = Math.hypot(dx, dy) / T_;
    const ax = X(12), ay = Y(y + 4.5 * k), r = 4.2 * k * s;
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(dy, dx));
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(r + s, 0); ctx.lineTo(-r, -r * 0.8); ctx.lineTo(-r * 0.4, 0); ctx.lineTo(-r, r * 0.8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = COR.ouro; ctx.beginPath(); ctx.moveTo(r - s * 0.3, 0); ctx.lineTo(-r + s, -r * 0.55); ctx.lineTo(-r * 0.3, 0); ctx.lineTo(-r + s, r * 0.55); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.font = F.italico(T, Math.round(17 * k));
    texto(ctx, T, d < 3 ? `${alvo.nome} · aqui` : `${alvo.nome} · ${Math.round(d * 1.5)} m`, X(21), Y(y + 1), COR.mudo, 'left', 'top');
  }
  return H + 4;
}

// marca dourada do objetivo no minimapa (presa na borda quando está longe)
export function marcaNoMinimapa(ctx, jogo, cx, cy, R, k, s) {
  const alvo = jogo.campanha?.alvo();
  if (!alvo) return;
  const j = jogo.jogador;
  let mx = (alvo.x / T_ - j.tx) * k, my = (alvo.y / T_ - j.ty) * k;
  const d = Math.hypot(mx, my), lim = R - 4 * s;
  if (d > lim) { mx *= lim / d; my *= lim / d; }
  const pisca = Math.floor(performance.now() / 400) % 2;
  ctx.save(); ctx.translate(cx + mx, cy + my); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#000'; ctx.fillRect(-3.5 * s, -3.5 * s, 7 * s, 7 * s);
  ctx.fillStyle = pisca ? '#f2d488' : '#e8c879'; ctx.fillRect(-2.3 * s, -2.3 * s, 4.6 * s, 4.6 * s);
  ctx.restore();
}

export function desenharTutorial(ctx, T, jogo, ui) {
  const tu = jogo.tutorial, p = tu?.passo;
  if (!p) return;
  const s = T.s, toque = !!jogo.toque?.ativo, k = toque ? 1.3 : 1;
  const W = Math.min(340, 300 * k), X = (x) => T.X.c(320 - W / 2 + x);
  const FT = Math.round(22 * k), EL = 8.2 * k;
  ctx.font = F.alegreya(T, FT);
  const linhas = quebrar(ctx, p.texto[toque ? 1 : 0], (W - 20) * s);
  const H = 17 * k + linhas.length * EL + 6;
  const topo = 290 - H, Y = (y) => T.Y.b(topo + y);
  nove(ctx, T, 'painel_couro', X(0), Y(0), W * s, H * s, 10);
  ctx.font = F.cinzel(T, Math.round(17 * k), 900);
  texto(ctx, T, `Tutorial ${tu.i + 1}/${PASSOS.length} · ${p.titulo}`, X(10), Y(6), COR.ouro, 'left', 'top');
  ctx.font = F.alegreya(T, FT);
  let y = 6 + 12 * k;
  for (const ln of linhas) { texto(ctx, T, ln, X(10), Y(y), COR.claro, 'left', 'top'); y += EL; }
  // botão "Pular tutorial"
  const bw = 62 * k, bh = 12 * k, bx = X(W - bw - 6), by = Y(4);
  nove(ctx, T, ui.hoverId === 'pularTut' ? 'botao_ativo' : 'botao', bx, by, bw * s, bh * s, 3);
  ctx.font = F.cinzel(T, Math.round(14 * k), 700);
  texto(ctx, T, 'Pular tutorial', bx + (bw * s) / 2, by + (bh * s) / 2 + 0.5 * s, COR.claro, 'center', 'middle');
  ui.reg({ id: 'pularTut', clique: 'pularTut', x: bx, y: by, w: bw * s, h: bh * s });
}

export function desenharVigilia(ctx, T, jogo) {
  const v = jogo.campanha?.vigilia;
  if (!v) return;
  const s = T.s, m = Math.floor(Math.max(0, v.resta) / 60), sg = Math.floor(Math.max(0, v.resta) % 60);
  ctx.font = F.fraktur(T, 52);
  texto(ctx, T, `Vigília ${m}:${String(sg).padStart(2, '0')}`, T.X.c(320), T.Y.t(62), v.longe ? '#E07A5A' : COR.ouro, 'center', 'middle');
  if (v.longe) { ctx.font = F.cinzel(T, 20, 900); texto(ctx, T, 'Volte ao altar! As velas não queimam sem você.', T.X.c(320), T.Y.t(76), '#E07A5A', 'center', 'middle'); }
}

// ---------- tela de vitória (DOM) ----------
const CSS = `
#vitoria { position: fixed; inset: 0; z-index: 25; display: grid; place-items: center; background: rgba(4,3,2,0); transition: background 2.5s ease; }
#vitoria.vis { background: rgba(4,3,2,0.82); }
#vitoria .cx { text-align: center; color: #efe3c4; opacity: 0; transform: translateY(12px); transition: opacity 2s ease 1.2s, transform 2s ease 1.2s; max-width: min(760px, 90vw); }
#vitoria.vis .cx { opacity: 1; transform: none; }
#vitoria h1 { font: 400 clamp(40px, 6vw, 86px)/1.05 UnifrakturMaguntia, Georgia, serif; color: #e8c879; margin: 0 0 10px; text-shadow: 0 3px 0 #000; }
#vitoria p { font: 400 clamp(16px, 2vw, 22px)/1.5 Alegreya, Georgia, serif; margin: 8px 0; }
#vitoria .lat { font: italic 400 clamp(16px, 1.8vw, 20px) "Cormorant Garamond", Alegreya, serif; color: #b9ab8c; }
#vitoria .est { display: flex; gap: 26px; justify-content: center; margin: 18px 0 22px; font: 700 14px Cinzel, serif; color: #b9ab8c; letter-spacing: 1px; }
#vitoria .est b { display: block; font: 700 30px Cinzel, serif; color: #efe3c4; }
#vitoria button { font: 700 16px Cinzel, serif; padding: 12px 26px; margin: 6px; background: #3a2e1c; color: #efe3c4; border: 1px solid #a8864a; cursor: pointer; min-height: 44px; }
#vitoria button.prim { background: #8a6a2a; }
`;

export function mostrarVitoria(d, aoContinuar) {
  if (!document.getElementById('css-vitoria')) { const st = document.createElement('style'); st.id = 'css-vitoria'; st.textContent = CSS; document.head.append(st); }
  const div = document.createElement('div'); div.id = 'vitoria';
  div.innerHTML = `<div class="cx">
    <h1>O rito foi quebrado</h1>
    <p>As velas se apagaram sobre o altar de Valmorto. Os mortos em volta caíram e não se levantaram mais.</p>
    <p>${d.nome} ainda tem trabalho pela frente: os que vagam longe dali seguem de pé. Mas a peste perdeu a sua fonte.</p>
    <p class="lat">Non moriar, sed vivam.</p>
    <div class="est"><span><b>${d.dias}</b>dias</span><span><b>${d.abates}</b>necróticos</span><span><b>${d.lendarios}</b>lendários</span></div>
    <button class="prim">Continuar jogando</button>
  </div>`;
  document.body.append(div);
  requestAnimationFrame(() => requestAnimationFrame(() => div.classList.add('vis')));
  div.querySelector('button').addEventListener('click', () => { div.remove(); aoContinuar?.(); });
}
