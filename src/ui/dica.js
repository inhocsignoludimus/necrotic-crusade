// =====================================================================
// DICA (tooltip) em 9-slice. Linhas: [texto, estilo]
//   estilos: titulo · sub · corpo · nota · verde · laranja · alerta · ouro · linha
// =====================================================================
import { COR, F, nove, quebrar, texto } from './ui9.js';

const ESTILO = {
  titulo: (T) => [F.cinzel(T, 22, 700), COR.titulo, 22],
  sub: (T) => [F.italico(T, 17), COR.mudo, 17],
  corpo: (T) => [F.alegreya(T, 19), COR.claro, 19],
  nota: (T) => [F.italico(T, 17), '#C8BCA0', 17],
  verde: (T) => [F.alegreya(T, 18, 700), '#96C88C', 18],
  laranja: (T) => [F.alegreya(T, 18, 700), COR.laranja, 18],
  alerta: (T) => [F.alegreya(T, 18, 700), '#D8452E', 18],
  ouro: (T) => [F.cinzel(T, 14, 700), COR.ouro, 14],
  estado: (T) => [F.alegreya(T, 18, 700), COR.claro, 18],
};

// Mede e desenha. (ax, ay) = âncora em px de tela; lado: 'dir' | 'esq' | 'cima'
// larg = largura nativa da caixa. Retorna o retângulo usado.
export function desenharDica(ctx, T, linhas, ax, ay, { larg = 132, lado = 'dir', cor = null } = {}) {
  if (!linhas?.length) return null;
  const s = T.s, pad = 6 * s, W = larg * s, inner = W - 2 * pad;
  const blocos = [];
  let h = pad;
  for (const ln of linhas) {
    if (ln === 'linha' || ln?.[0] === 'linha') { blocos.push({ linha: true, y: h }); h += 4 * s; continue; }
    const [t, est = 'corpo', corForcada] = ln;
    const [fonte, c, tam] = (ESTILO[est] ?? ESTILO.corpo)(T);
    ctx.font = fonte;
    const alt = Math.round((tam * s) / 3 * 1.22);
    const ls = quebrar(ctx, t, inner);
    blocos.push({ fonte, cor: corForcada ?? c, ls, alt, y: h });
    h += ls.length * alt + 1 * s;
  }
  h += pad - s;
  let x = lado === 'esq' ? ax - W : lado === 'centro' ? ax - W / 2 : ax;
  let y = lado === 'cima' || lado === 'centro' ? ay - h : ay;
  if (x + W > T.l - 2) x = T.l - W - 2;
  if (x < 2) x = 2;
  if (y + h > T.a - 2) y = T.a - h - 2;
  if (y < 2) y = 2;
  nove(ctx, T, 'tooltip', x, y, W, h, 4);
  if (cor) { ctx.fillStyle = cor; ctx.fillRect(x + 2 * s, y + 2 * s, W - 4 * s, h - 4 * s); }
  for (const b of blocos) {
    if (b.linha) { ctx.fillStyle = COR.pal.ouro[2]; ctx.fillRect(x + pad, y + b.y + s, inner, s); continue; }
    ctx.font = b.fonte;
    b.ls.forEach((t, i) => texto(ctx, T, t, x + pad, y + b.y + i * b.alt, b.cor, 'left', 'top', true));
  }
  return { x, y, w: W, h };
}
