// =====================================================================
// MAPA DO MUNDO (tecla M)
// Gerado uma vez a partir do próprio mundo: cor de cada chão, níveis mais
// altos mais claros, paredões escuros (dá a leitura do relevo), árvores,
// telhados e estradas. Por cima: nomes dos lugares, das regiões e o jogador.
// =====================================================================
import { CONFIG } from '../config.js';
import { DEF_OBJ } from '../mundo/tiles.js';

const TIPOS_COM_NOME = new Set(['cidade', 'castelo', 'aldeia', 'mosteiro', 'vila', 'oasis', 'fazenda', 'torre', 'ruina', 'cidade_caida']);
const FONTE = '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';

function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

export class Mapa {
  constructor(mundo, assets) {
    this.mundo = mundo;
    this.aberto = false;
    this.imagem = this.construir(mundo, assets);
    this.rotulosBioma = this.centrosDosBiomas(mundo);
  }

  construir(m, assets) {
    const W = m.largura, H = m.altura;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const img = g.createImageData(W, H);
    const cache = new Map();
    const corDe = (id) => { let v = cache.get(id); if (!v) { v = hexRgb(assets.get(id).cor ?? '#ff00ff'); cache.set(id, v); } return v; };
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let [r, gg, b] = corDe(m.defChao(x, y).sprite);
        const h = m.getAltura(x, y);
        const k = 0.8 + h * 0.08;                       // mais alto = mais claro
        r *= k; gg *= k; b *= k;
        const dc = m.defChao(x, y);
        if (dc.solido && !dc.agua) {                    // picos: cristas escuras
          const sul = m.defChao(x, y + 1);
          const f = sul.solido && !sul.agua ? 0.82 : 0.5;
          r *= f; gg *= f; b *= f;
        }
        const o = m.getObj(x, y);
        if (o) {
          const d = DEF_OBJ[o];
          if (d.parede || d.porta) { r = 70; gg = 66; b = 60; }
          else if (d.alto) { r *= 0.6; gg *= 0.72; b *= 0.6; }
        }
        if (m.ehBorda(x, y) && m.getAltura(x, y + 1) < h) { r *= 0.45; gg *= 0.45; b *= 0.45; }   // paredão (face sul)
        else if (m.ehBorda(x, y)) { r *= 0.68; gg *= 0.68; b *= 0.68; }
        else if (m.getAltura(x, y - 1) > h) { r *= 0.8; gg *= 0.8; b *= 0.8; }                 // sombra no pé
        const i = (y * W + x) * 4;
        img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b; img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    // telhados
    for (const p of m.predios) {
      if (!p.telhado) continue;   // ruína sem telhado: aparece o chão
      const s = assets.get(p.telhado);
      g.fillStyle = s.cor ?? '#7a3e2c';
      g.fillRect(p.x, p.y, p.w, p.h);
    }
    return c;
  }

  centrosDosBiomas(m) {
    const soma = m.biomas.map(() => ({ x: 0, y: 0, n: 0 }));
    for (let y = 0; y < m.altura; y += 2) for (let x = 0; x < m.largura; x += 2) {
      const b = m.bioma[y * m.largura + x]; soma[b].x += x; soma[b].y += y; soma[b].n++;
    }
    return soma.map((s, i) => (s.n > 200 ? { nome: m.biomas[i].nome, tipo: m.biomas[i].tipo, x: s.x / s.n, y: s.y / s.n } : null)).filter(Boolean);
  }

  alternar() { this.aberto = !this.aberto; }

  desenhar(ctx, l, a, jogador, base = null) {
    if (!this.aberto) return;
    const m = this.mundo, W = m.largura, H = m.altura;
    ctx.fillStyle = 'rgba(8,8,6,0.82)';
    ctx.fillRect(0, 0, l, a);
    const esc = Math.min((l * 0.92) / W, (a * 0.84) / H);
    const mw = W * esc, mh = H * esc, ox = (l - mw) / 2, oy = (a - mh) / 2 + 14;
    // moldura de pergaminho
    ctx.fillStyle = '#b8a47a'; ctx.fillRect(ox - 10, oy - 10, mw + 20, mh + 20);
    ctx.fillStyle = '#6a5636'; ctx.fillRect(ox - 4, oy - 4, mw + 8, mh + 8);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.imagem, ox, oy, mw, mh);

    ctx.textAlign = 'center';
    // regiões
    ctx.font = `italic ${Math.max(11, esc * 5.5) | 0}px ${FONTE}`;
    for (const rb of this.rotulosBioma) {
      if (rb.tipo === 'planicie') continue;
      const x = ox + rb.x * esc;
      let y = oy + rb.y * esc;
      // afasta o nome da região se ele cair em cima do nome de um lugar
      for (const lg of m.lugares) {
        const lx = ox + (lg.x + lg.w / 2) * esc, ly = oy + (lg.y + lg.h / 2) * esc - 7;
        if (Math.abs(lx - x) < 90 && Math.abs(ly - y) < 14) y = ly + 18;
      }
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(rb.nome, x + 1, y + 1);
      ctx.fillStyle = 'rgba(245,235,210,0.85)'; ctx.fillText(rb.nome, x, y);
    }
    // lugares
    ctx.font = `600 ${Math.max(11, esc * 5) | 0}px ${FONTE}`;
    for (const lg of m.lugares) {
      if (!TIPOS_COM_NOME.has(lg.tipo) && !(lg.tipo === 'capela' && !m.lugares.some((o) => o !== lg && TIPOS_COM_NOME.has(o.tipo) && lg.x >= o.x && lg.x < o.x + o.w && lg.y >= o.y && lg.y < o.y + o.h))) continue;
      const x = ox + (lg.x + lg.w / 2) * esc, y = oy + (lg.y + lg.h / 2) * esc;
      ctx.fillStyle = lg.tipo === 'cidade' ? '#f0d070' : lg.tipo === 'ruina' || lg.tipo === 'cidade_caida' ? '#c0604a' : '#e8dcc0';
      ctx.beginPath(); ctx.arc(x, y, lg.tipo === 'cidade' ? 4 : 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillText(lg.nome, x + 1, y - 7 + 1);
      ctx.fillStyle = '#fff4d8'; ctx.fillText(lg.nome, x, y - 7);
    }
    // base do jogador
    if (base) {
      const p = base.predio, bx = ox + (p.x + p.w / 2) * esc, by = oy + (p.y + p.h / 2) * esc;
      ctx.fillStyle = '#5ac05a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx, by - 8); ctx.lineTo(bx + 7, by); ctx.lineTo(bx - 7, by); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.font = `600 12px ${FONTE}`; ctx.fillStyle = '#d0f0c0'; ctx.fillText('Sua base', bx, by + 14);
    }
    // jogador
    const T = CONFIG.TILE;
    const px = ox + (jogador.x / T) * esc, py = oy + (jogador.y / T) * esc;
    ctx.fillStyle = '#d02020'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // título
    ctx.font = `600 22px ${FONTE}`;
    ctx.fillStyle = '#e8dcc0';
    ctx.fillText('Necrotic Crusade — Cruciata Mortuorum', l / 2, oy - 22);
    ctx.font = `13px system-ui, sans-serif`;
    ctx.fillStyle = '#b9ab8c';
    ctx.fillText('M ou Esc para fechar', l / 2, oy + mh + 30);
  }
}
