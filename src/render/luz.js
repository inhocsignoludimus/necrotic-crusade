// =====================================================================
// LUZ E ESCURIDÃO
// Um véu escuro por cima do mundo (depois dos telhados, antes da UI),
// com buracos de luz: o próprio sobrevivente (um pouco, sempre), vela,
// lanterna, fogueiras e o que mais entrar em "luzes".
// O véu é desenhado em meia resolução e esticado com suavização: a
// borda da luz fica macia sem custar caro.
// =====================================================================
import { CONFIG } from '../config.js';

const veu = document.createElement('canvas');
const g = veu.getContext('2d');
const RES = 0.5;   // meia resolução

// luzes: [{ x, y, r (px de mundo), forca 0..1, quente: bool }]
export function desenharEscuridao(ctx, render, camera, escuro, cor, luzes, tempo) {
  if (escuro <= 0.01) return;
  const l = render.largura, a = render.altura;
  const w = Math.ceil(l * RES), h = Math.ceil(a * RES);
  if (veu.width !== w || veu.height !== h) { veu.width = w; veu.height = h; }
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, w, h);
  g.fillStyle = `rgba(${cor[0]},${cor[1]},${cor[2]},${escuro})`;
  g.fillRect(0, 0, w, h);

  // furos de luz
  g.globalCompositeOperation = 'destination-out';
  const z = camera.zoom * RES;
  const cx0 = camera.x + camera.offX, cy0 = camera.y + camera.offY;
  for (const L of luzes) {
    const tremor = L.quente ? 1 + Math.sin(tempo * 9 + L.x) * 0.04 + Math.sin(tempo * 23 + L.y) * 0.03 : 1;
    const sx = (L.x - cx0) * z + w / 2, sy = (L.y - cy0) * z + h / 2;
    const r = L.r * z * tremor;
    if (sx < -r || sy < -r || sx > w + r || sy > h + r) continue;
    const gr = g.createRadialGradient(sx, sy, r * 0.12, sx, sy, r);
    gr.addColorStop(0, `rgba(0,0,0,${L.forca})`);
    gr.addColorStop(0.55, `rgba(0,0,0,${L.forca * 0.7})`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    if (L.clip) {   // luz de dentro de casa: fica dentro das paredes
      const c = L.clip;
      g.save(); g.beginPath(); g.rect((c.x - cx0) * z + w / 2, (c.y - cy0) * z + h / 2, c.w * z, c.h * z); g.clip();
      g.beginPath(); g.arc(sx, sy, r, 0, Math.PI * 2); g.fill();
      g.restore();
    } else { g.beginPath(); g.arc(sx, sy, r, 0, Math.PI * 2); g.fill(); }
  }

  ctx.save();
  ctx.setTransform(render.dpr, 0, 0, render.dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(veu, 0, 0, l, a);
  // brilho quente do fogo por cima (bem leve)
  ctx.globalCompositeOperation = 'lighter';
  const zz = camera.zoom;
  for (const L of luzes) {
    if (!L.quente) continue;
    const sx = (L.x - cx0) * zz + l / 2, sy = (L.y - cy0) * zz + a / 2, r = L.r * zz * 0.7;
    if (sx < -r || sy < -r || sx > l + r || sy > a + r) continue;
    const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    gr.addColorStop(0, `rgba(255,140,50,${0.16 * escuro * L.forca})`);
    gr.addColorStop(1, 'rgba(255,140,50,0)');
    ctx.fillStyle = gr;
    ctx.save();
    if (L.clip) { const c = L.clip; ctx.beginPath(); ctx.rect((c.x - cx0) * zz + l / 2, (c.y - cy0) * zz + a / 2, c.w * zz, c.h * zz); ctx.clip(); }
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// Junta as luzes visíveis: sobrevivente, fogueiras no mapa e extras
export function juntarLuzes(jogo, extras = []) {
  const T = CONFIG.TILE, { jogador, mundo, camera, inventario } = jogo;
  const luzes = [];
  // o sobrevivente sempre enxerga um pouco em volta; vela e lanterna alargam
  const temLanterna = inventario.contar('lanterna') > 0, temVela = inventario.contar('vela') > 0;
  const r = (temLanterna ? 7.5 : temVela ? 5 : 2.6) + 0.7 * jogo.habilidades.nivel('vigilia');   // Vigília: enxerga mais longe
  const casaJog = mundo.predioEm(jogador.tx, jogador.ty);
  luzes.push({ x: jogador.x, y: jogador.y - T * 0.6, r: r * T, forca: temLanterna || temVela ? 0.95 : 0.7, quente: temLanterna || temVela, clip: casaJog ? retPredio(casaJog, T) : null });
  if (casaJog && (temLanterna || temVela)) for (const d of portasAbertas(mundo, casaJog)) luzes.push(vazamento(d, T, 0.55, r * 0.5));
  const casasAcesas = new Set();
  // fogueiras visíveis
  const v = camera.visivel(T * 8);
  const tx0 = Math.max(0, Math.floor(v.x0 / T)), tx1 = Math.min(mundo.largura - 1, Math.floor(v.x1 / T));
  const ty0 = Math.max(0, Math.floor(v.y0 / T)), ty1 = Math.min(mundo.altura - 1, Math.floor(v.y1 / T));
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const o = mundo.getObj(tx, ty);
    if (!o || !FOCOS[o]) continue;
    // lareiras e velas só ficam acesas onde ainda vive gente
    if (!FOGO_SEMPRE.has(o)) { const l = mundo.lugarEm(tx, ty); if (!l || l.abandonado || l.tipo === 'ruina' || l.tipo === 'cidade_caida' || l.tipo === 'castelo') continue; }
    // dentro de casa: a luz fica nas paredes e só sai pela porta aberta;
    // com o telhado à vista (você está fora), só aparece o que vaza pela porta
    const p = mundo.predioEm(tx, ty);
    if (p) {
      const dentro = 1 - (p.alfaTelhado ?? 1);
      if (dentro > 0.02) luzes.push({ x: (tx + 0.5) * T, y: (ty + 0.5) * T, r: FOCOS[o] * T, forca: dentro, quente: true, clip: retPredio(p, T) });
      if (!casasAcesas.has(p)) { casasAcesas.add(p); for (const d of portasAbertas(mundo, p)) luzes.push(vazamento(d, T, 0.75, 2.6)); }
      continue;
    }
    luzes.push({ x: (tx + 0.5) * T, y: (ty + 0.5) * T, r: FOCOS[o] * T, forca: 1, quente: true });
  }
  return luzes.concat(extras);
}

// retângulo do prédio em px de mundo (paredes incluídas)
function retPredio(p, T) { return { x: p.x * T, y: p.y * T, w: p.w * T, h: p.h * T }; }

// portas abertas (ou arrombadas) de um prédio, com o lado de fora
function portasAbertas(mundo, p) {
  const r = [];
  for (const d of p.portas ?? []) {
    const o = mundo.getObj(d.tx, d.ty);
    if (o && !DEF_PORTA_ABERTA.has(o)) continue;   // fechada: nada sai
    r.push(d);
  }
  return r;
}
// luz que escapa pela porta: um leque curto do lado de fora
function vazamento(d, T, forca, raio) {
  const fx = d.fora ? d.fora.tx - d.tx : 0, fy = d.fora ? d.fora.ty - d.ty : 1;
  return { x: (d.tx + 0.5 + fx * 0.9) * T, y: (d.ty + 0.5 + fy * 0.9) * T, r: raio * T, forca, quente: true };
}

// objetos que iluminam (id -> raio em tiles); preenchido por quem conhece os ids
export const FOCOS = {};
export const FOGO_SEMPRE = new Set();
// objetos de porta que deixam a luz passar (porta aberta); vazio = só tile sem objeto
export const DEF_PORTA_ABERTA = new Set();   // fogo que o jogador acende (fogueira): sempre ilumina
