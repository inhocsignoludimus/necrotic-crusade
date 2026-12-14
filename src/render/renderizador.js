// =====================================================================
// RENDERIZADOR (vista top-down 3/4, como no After Light)
// Ordem de desenho:
//   1. chão (pré-desenhado por chunk em canvas fora da tela, com LRU)
//   2. objetos chatos (paredes, portas, cercas)
//   3. objetos em pé + entidades, ordenados pela base (y dos pés)
//      -> o jogador passa atrás de uma árvore e na frente dela certinho
//   4. telhados — somem quando o jogador entra no prédio
// Iluminação (dia/noite) entra na Etapa 4 entre 4 e o HUD.
// =====================================================================
import { CONFIG } from '../config.js';
import { DEF_OBJ, OBJ } from '../mundo/tiles.js';
import { hash2, lerp } from '../util.js';
import { enfeitarChunk, opcoesParede } from './chaoRico.js';   // [arte-terreno] transições, tom e enfeites do chão; paredes em sequência
import { desenharAguaViva } from './aguaViva.js';                // [arte-terreno] água animada

// Onde fica a base de um objeto em pé dentro do seu tile (fração do tile)
export const BASE_OBJETO = 0.8;
// Distância dos pés ao centro de colisão de uma entidade (fração do tile)
export const PES_ENTIDADE = 0.25;

export class Renderizador {
  constructor(canvas, assets, mundo) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.assets = assets;
    this.mundo = mundo;
    this.cache = new Map(); // "cx,cy" -> { canvas, versao, usado }
    this.quadro = 0;
    this.fila = [];         // itens ordenados por y a cada quadro
    this.redimensionar();
    window.addEventListener('resize', () => this.redimensionar());
  }

  // Troca o mundo (nova partida): limpa o cache de chunks
  definirMundo(m) { this.mundo = m; this.cache.clear(); }

  redimensionar() {
    const dpr = Math.min(window.devicePixelRatio || 1, this.dprMax ?? 2);
    this.dpr = dpr;
    this.largura = window.innerWidth;
    this.altura = window.innerHeight;
    this.canvas.width = Math.floor(this.largura * dpr);
    this.canvas.height = Math.floor(this.altura * dpr);
    this.canvas.style.width = this.largura + 'px';
    this.canvas.style.height = this.altura + 'px';
  }

  // ---------- chão em cache ----------
  chunkDesenhado(chunk) {
    const chave = chunk.cx + ',' + chunk.cy;
    let c = this.cache.get(chave);
    if (c && c.versao === chunk.versao) { c.usado = this.quadro; return c.canvas; }

    const T = CONFIG.TILE, n = this.mundo.n;
    const tela = c?.canvas ?? document.createElement('canvas');
    tela.width = tela.height = n * T;
    const g = tela.getContext('2d');
    g.imageSmoothingEnabled = false;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const tx = chunk.cx * n + i, ty = chunk.cy * n + j;
        this.assets.desenharChao(g, this.mundo.defChao(tx, ty).sprite, i * T, j * T, T, tx, ty);
      }
    }
    enfeitarChunk(g, this.mundo, this.assets, chunk, T);   // [arte-terreno]
    this.desenharRelevo(g, chunk);
    this.cache.set(chave, { canvas: tela, versao: chunk.versao, usado: this.quadro });
    if (this.cache.size > CONFIG.CACHE_CHUNKS) {
      let velho = null, chaveVelha = null;
      for (const [k, v] of this.cache) if (!velho || v.usado < velho.usado) { velho = v; chaveVelha = k; }
      this.cache.delete(chaveVelha);
    }
    return tela;
  }

  // ---------- relevo e margens (desenhado uma vez, no cache do chunk) ----------
  // Usa a camada de altura do mundo (mundo/relevo.js):
  //  - tiles BORDA ganham a face do paredão (cor "face" do chão no manifesto)
  //  - desnível de 2+ estende a face no tile de baixo (paredão alto)
  //  - CASCATA: a face vira água caindo
  //  - RAMPA: degraus
  //  - cada nível fica um pouco mais claro: dá para "ler" a altura
  desenharRelevo(g, chunk) {
    const T = CONFIG.TILE, n = this.mundo.n, m = this.mundo;
    const u = Math.max(1, Math.round(T / 16));   // 1 pixel de arte
    const alt = (x, y) => m.getAltura(x, y);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const tx = chunk.cx * n + i, ty = chunk.cy * n + j;
        const d = m.defChao(tx, ty);
        const x = i * T, y = j * T;
        const h = alt(tx, ty), r = m.getRelevo(tx, ty);

        // tom por nível
        if (!d.agua) {
          if (h > 0) { g.fillStyle = `rgba(255,248,230,${0.05 * h})`; g.fillRect(x, y, T, T); }
          else { g.fillStyle = 'rgba(0,0,30,0.07)'; g.fillRect(x, y, T, T); }
        }

        if (r & 2) {                       // RAMPA: degraus
          if (alt(tx, ty + 1) !== h || alt(tx, ty - 1) !== h || alt(tx - 1, ty) !== h || alt(tx + 1, ty) !== h) {
            for (let k = 0; k < T; k += 4 * u) {
              g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, y + k, T, u);
              g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x, y + k + 2 * u, T, u);
            }
          }
        } else if (r & 1) {                // BORDA: paredão
          const sprite = this.assets.get(d.sprite);
          const cascata = (r & 4) !== 0;
          const face = cascata ? '#a9cfe0' : (sprite.face ?? '#4a4038');
          const norte = alt(tx, ty - 1);
          const continuacao = norte >= h + 2 && (m.getRelevo(tx, ty - 1) & 1);
          const sul = alt(tx, ty + 1);
          let topoFace = -1;
          if (continuacao) topoFace = 0;                               // paredão alto vindo de cima
          else if (sul < h) topoFace = Math.round(T * 0.22);       // paredão quase do tamanho do tile
          if (topoFace >= 0) {
            const hf = T - topoFace;
            g.fillStyle = face;
            g.fillRect(x, y + topoFace, T, hf);
            if (cascata) {
              g.fillStyle = 'rgba(255,255,255,0.55)';
              for (let k = 0; k < T; k += 2 * u) { const off = ((tx * 5 + ty * 3 + k) % 7) * u; g.fillRect(x + k, y + topoFace + off, u, hf - off); }
            } else {
              g.fillStyle = 'rgba(0,0,0,0.22)';
              for (let k = 0; k < T; k += 3 * u) { const off = ((tx * 7 + ty + k) % 5) * u; g.fillRect(x + k, y + topoFace + off, u, hf - off); }
              g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, y + T - 2 * u, T, 2 * u);
            }
            if (!continuacao) { g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(x, y + topoFace, T, u); }
          }
          // faces laterais (paredão visto de lado: faixa estreita com a cor da face)
          const lado = Math.round(T * 0.28);
          if (alt(tx - 1, ty) < h) {
            g.fillStyle = face; g.fillRect(x, y, lado, T);
            g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, y, u, T);
            g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(x + lado - u, y, u, T);
          }
          if (alt(tx + 1, ty) < h) {
            g.fillStyle = face; g.fillRect(x + T - lado, y, lado, T);
            g.fillStyle = 'rgba(0,0,0,0.38)'; g.fillRect(x + T - lado, y, lado, T);
            g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(x + T - lado, y, u, T);
          }
          if (norte < h) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y, T, u); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x, y + u, T, u); }
        }

        // picos de montanha (sólidos): face de rocha no lado sul, como um paredão
        if (d.solido && !d.agua) {
          const picoSul = m.defChao(tx, ty + 1);
          if (!(picoSul.solido && !picoSul.agua)) {
            const hf = Math.round(T * 0.6);
            g.fillStyle = this.assets.get(d.sprite).face ?? '#3b3834';
            g.fillRect(x, y + T - hf, T, hf);
            g.fillStyle = 'rgba(0,0,0,0.25)';
            for (let k = 0; k < T; k += 3 * u) { const off = ((tx * 7 + ty + k) % 5) * u; g.fillRect(x + k, y + T - hf + off, u, hf - off); }
            g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x, y + T - hf, T, u);
          }
          const pN = m.defChao(tx, ty - 1), pO = m.defChao(tx - 1, ty), pL = m.defChao(tx + 1, ty);
          if (!pO.solido) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, y, 2 * u, T); }
          if (!pL.solido) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + T - 2 * u, y, 2 * u, T); }
          if (!pN.solido) { g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x, y, T, u); }
        }

        // sombra no pé do paredão
        const nDef = m.defChao(tx, ty - 1);
        const picoAcima = nDef.solido && !nDef.agua && !(d.solido && !d.agua);
        if (!(r & 1) && (((m.getRelevo(tx, ty - 1) & 1) && alt(tx, ty - 1) > h) || picoAcima)) {
          g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, y, T, Math.round(T * 0.3));
          g.fillStyle = 'rgba(0,0,0,0.14)'; g.fillRect(x, y + Math.round(T * 0.3), T, Math.round(T * 0.25));
        }
        // espuma onde a água encosta na terra
        if (d.agua && !(r & 1)) {
          const terra = (a, b) => !m.defChao(a, b).agua;
          g.fillStyle = 'rgba(220,235,240,0.45)';
          if (terra(tx, ty - 1)) g.fillRect(x, y, T, u);
          if (terra(tx, ty + 1)) g.fillRect(x, y + T - u, T, u);
          if (terra(tx - 1, ty)) g.fillRect(x, y, u, T);
          if (terra(tx + 1, ty)) g.fillRect(x + T - u, y, u, T);
        }
      }
    }
  }

  // ---------- quadro ----------
  // estado: { camera, jogador, entidades, alfa, dt }
  desenhar(estado) {
    this.quadro++;
    const { camera, alfa } = estado;
    this.camera = camera;
    const ctx = this.ctx;
    const T = CONFIG.TILE, n = this.mundo.n;
    camera.larguraTela = this.largura;
    camera.alturaTela = this.altura;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#10140f';
    ctx.fillRect(0, 0, this.largura, this.altura);

    ctx.save();
    camera.aplicar(ctx);
    const v = camera.visivel(T * 3);

    // 1. chão
    const S = n * T;
    for (let cy = Math.floor(v.y0 / S); cy <= Math.floor(v.y1 / S); cy++) {
      for (let cx = Math.floor(v.x0 / S); cx <= Math.floor(v.x1 / S); cx++) {
        const chunk = this.mundo.chunkEm(cx, cy);
        if (chunk) ctx.drawImage(this.chunkDesenhado(chunk), cx * S, cy * S);
      }
    }
    desenharAguaViva(ctx, this.mundo, this.assets, v, T, performance.now() / 1000);   // [arte-terreno]

    // posição interpolada do jogador (para o fade de árvores e telhados)
    const jog = estado.jogador;
    const jx = lerp(jog.px, jog.x, alfa), jy = lerp(jog.py, jog.y, alfa);
    const jPes = jy + PES_ENTIDADE * T;

    // 2. objetos chatos; os em pé vão para a fila
    const fila = this.fila;
    fila.length = 0;
    const tx0 = Math.max(0, Math.floor(v.x0 / T)), tx1 = Math.min(this.mundo.largura - 1, Math.floor(v.x1 / T));
    const ty0 = Math.max(0, Math.floor(v.y0 / T)), ty1 = Math.min(this.mundo.altura - 1, Math.floor(v.y1 / T));
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const o = this.mundo.getObj(tx, ty);
        if (!o) continue;
        const def = DEF_OBJ[o];
        if (!def.sprite) continue;
        if (def.chato) {
          let rot = 0, variacao = hash2(tx, ty, 5);
          if (def.porta) rot = this.rotacaoPorta(tx, ty);
          else if (o === OBJ.CERCA) rot = this.rotacaoCerca(tx, ty);
          else if (def.parede) { const op = opcoesParede(this.mundo, this.assets, def, tx, ty); if (op) ({ rot, variacao } = op); }   // [arte-terreno]
          this.assets.desenharTile(ctx, def.sprite, (tx + 0.5) * T, (ty + 0.5) * T, T, { rot, variacao });
        } else {
          fila.push({ y: (ty + BASE_OBJETO) * T, tx, ty, def, e: null });
        }
      }
    }

    // 3. entidades entram na mesma fila, pela posição dos pés
    for (const e of estado.entidades) {
      const ex = lerp(e.px ?? e.x, e.x, alfa), ey = lerp(e.py ?? e.y, e.y, alfa);
      fila.push({ y: ey + PES_ENTIDADE * T, ex, ey, e, def: null });
    }
    fila.sort((a, b) => a.y - b.y);

    for (const it of fila) {
      if (it.e) {
        const e = it.e;
        if (e.desenhar) e.desenhar(ctx, this.assets, it.ex, it.y);
        else this.assets.desenharPersonagem(ctx, e.sprite, it.ex, it.y, e.tamanho, e.aparencia());
        continue;
      }
      const { tx, ty, def } = it;
      const bx = (tx + 0.5) * T, by = it.y;
      let alfaObj = 1;
      // Objetos altos ficam translúcidos se o jogador estiver atrás deles
      if (def.alto && jPes < by) {
        const h = this.assets.alturaObjeto(def.sprite, T), w = this.assets.larguraObjeto(def.sprite, T);
        if (jy > by - h && jy < by && Math.abs(jx - bx) < w * 0.5) alfaObj = 0.45;
      }
      this.assets.desenharObjeto(ctx, def.sprite, bx, by, T, { variacao: hash2(tx, ty, 9), alfa: alfaObj });
    }

    // 4. telhados
    this.desenharTelhados(ctx, v, estado.dt, jx, jy);

    ctx.restore();
  }

  desenharTelhados(ctx, v, dt, jx, jy) {
    const T = CONFIG.TILE;
    const dentroDe = this.mundo.predioEm(Math.floor(jx / T), Math.floor(jy / T));
    const k = 1 - Math.exp(-10 * dt);
    const beiral = Math.round(T * 0.25);
    const perto = 1.5 * T;   // a esta distância da casa (ou atrás dela) o telhado fica translúcido
    for (const p of this.mundo.predios) {
      const alvo = p === dentroDe ? 0 : 1;
      p.alfaTelhado += (alvo - p.alfaTelhado) * k;   // a luz usa este (dentro x fora)
      const x = p.x * T - beiral, y = p.y * T - beiral * 2, w = p.w * T + beiral * 2, h = p.h * T + beiral * 2;
      const junto = jx > x - perto && jx < x + w + perto && jy > y - perto && jy < y + h + perto;
      const alvoVis = p === dentroDe ? 0 : junto ? 0.35 : 1;
      p.alfaVisivel = (p.alfaVisivel ?? 1) + (alvoVis - (p.alfaVisivel ?? 1)) * k;
      if (x > v.x1 || y > v.y1 || x + w < v.x0 || y + h < v.y0) continue;
      if (!p.telhado || p.alfaVisivel < 0.02) continue;
      ctx.save();
      ctx.globalAlpha = p.alfaVisivel;
      this.assets.desenharTelhado(ctx, p.telhado, x, y, w, h, T, { cruz: p.tipo === 'capela' || p.tipo === 'igreja' });
      ctx.restore();
    }
  }

  // Peça fantasma do modo construção (verde = pode, vermelho = não pode)
  desenharFantasma(construcao, peca, temMaterial) {
    const ctx = this.ctx, T = CONFIG.TILE, a = construcao.alvo;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.camera.aplicar(ctx);
    const ok = a.ok && temMaterial;
    ctx.fillStyle = ok ? 'rgba(90,200,90,0.28)' : 'rgba(220,70,60,0.3)';
    ctx.fillRect(a.tx * T, a.ty * T, T, T);
    ctx.strokeStyle = ok ? 'rgba(140,240,140,0.9)' : 'rgba(255,120,100,0.9)';
    ctx.lineWidth = 1 / this.camera.zoom;
    ctx.strokeRect(a.tx * T + 0.5, a.ty * T + 0.5, T - 1, T - 1);
    ctx.globalAlpha = 0.6;
    const def = DEF_OBJ[peca.obj];
    if (def.chato) this.assets.desenharTile(ctx, def.sprite, (a.tx + 0.5) * T, (a.ty + 0.5) * T, T);
    else this.assets.desenharObjeto(ctx, def.sprite, (a.tx + 0.5) * T, (a.ty + BASE_OBJETO) * T, T);
    ctx.restore();
  }

  // Porta gira conforme a parede em que está (horizontal ou vertical)
  rotacaoPorta(tx, ty) {
    const p = (o) => o && DEF_OBJ[o] && DEF_OBJ[o].parede;
    const horizontal = p(this.mundo.getObj(tx - 1, ty)) || p(this.mundo.getObj(tx + 1, ty));
    return horizontal ? 0 : Math.PI / 2;
  }

  rotacaoCerca(tx, ty) {
    const c = (o) => o === OBJ.CERCA;
    const vert = c(this.mundo.getObj(tx, ty - 1)) || c(this.mundo.getObj(tx, ty + 1));
    const horiz = c(this.mundo.getObj(tx - 1, ty)) || c(this.mundo.getObj(tx + 1, ty));
    return vert && !horiz ? Math.PI / 2 : 0;
  }
}
