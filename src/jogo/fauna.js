// =====================================================================
// FAUNA — animais de caça (cervo, javali, lebre)
// Nascem na mata em volta do jogador e somem quando ficam longe.
// Fogem de quem chega perto (agachado chega mais perto); o javali ferido
// ou acuado investe. Caído vira carcaça: E para esfolar (carne e couro).
// Os golpes e as flechas acertam os animais junto com os necróticos
// (combate.alvos()), e a mira assistida também os considera.
// =====================================================================
import { CONFIG } from '../config.js';
import { moverComColisao } from '../mundo/colisao.js';
import { OBJ } from '../mundo/tiles.js';
import { direcaoDoAngulo } from '../entidades/jogador.js';
import { passavel } from './necroticos.js';
import { som } from '../nucleo/som.js';

const T = CONFIG.TILE;

// vel em tiles/s · susto em tiles (de pé; agachado é a metade)
export const ANIMAIS = {
  cervo: { nome: 'Cervo', artigo: 'o', vida: 30, vel: 0.7, fuga: 3.8, susto: 8, raio: 0.36, carne: 3, couro: 2, peso: 3 },
  javali: { nome: 'Javali', artigo: 'o', vida: 60, vel: 0.6, fuga: 2.9, susto: 6, raio: 0.36, carne: 3, couro: 1, peso: 2, investe: { dano: 14, alcance: 0.8, cadencia: 1.4, vel: 3.3 } },
  lebre: { nome: 'Lebre', artigo: 'a', vida: 8, vel: 1.0, fuga: 4.6, susto: 5, raio: 0.2, carne: 1, couro: 0, peso: 4 },
};
const MAX_PERTO = 7;                 // animais vivos ao mesmo tempo em volta do jogador
const ARVORES = new Set([OBJ.ARVORE, OBJ.PINHEIRO, OBJ.ARBUSTO].filter((o) => o != null));

export class Animal {
  constructor(tipo, x, y) {
    this.tipo = tipo; this.def = ANIMAIS[tipo];
    this.x = this.px = x; this.y = this.py = y;
    this.raio = this.def.raio * T; this.vida = this.vidaMax = this.def.vida;
    this.angulo = Math.random() * Math.PI * 2;
    this.estado = 'vagar'; this.tEstado = 0; this.alvo = null;
    this.morto = false; this.caido = 0; this.piscar = 0; this.recarga = 0;
    this.distPassos = 0; this.movendo = false; this.animal = true; this.esfolado = false; this.somir = 300;
  }

  distJog(jogo) { return Math.hypot(jogo.jogador.x - this.x, jogo.jogador.y - this.y) / T; }

  ferir(jogo, dano, opts = {}) {
    if (this.morto) return 'morto';
    this.vida -= dano; this.piscar = 0.15;
    const emp = (opts.empurrao ?? 0.3) * T * 0.5, a = opts.ang ?? 0;
    moverComColisao(jogo.mundo, this, Math.cos(a) * emp, Math.sin(a) * emp);
    if (this.vida <= 0) {
      this.morto = true; this.estado = 'morto'; this.movendo = false;
      jogo.hud.avisar(`${this.def.artigo === 'a' ? 'A' : 'O'} ${this.def.nome.toLowerCase()} caiu. E para esfolar.`);
      return 'morreu';
    }
    this.mudar(this.def.investe ? 'investir' : 'fugir');
    return 'ferido';
  }

  mudar(e) { if (this.estado !== e) { this.estado = e; this.tEstado = 0; } }

  atualizar(dt, jogo) {
    this.px = this.x; this.py = this.y;
    this.piscar = Math.max(0, this.piscar - dt);
    if (this.morto) { this.somir -= dt; return; }
    this.tEstado += dt; this.recarga = Math.max(0, this.recarga - dt);
    const j = jogo.jogador, dx = j.x - this.x, dy = j.y - this.y, d = Math.hypot(dx, dy) / T;
    const susto = this.def.susto * (j.agachado ? 0.5 : 1) * (j.movendo ? 1 : 0.75);
    let vx = 0, vy = 0, vel = 0;
    if (this.estado === 'vagar' || this.estado === 'pastar') {
      if (d < susto && !jogo.sobrevivencia.morto) this.mudar(this.def.investe && d < 2.2 ? 'investir' : 'fugir');
      else if (this.tEstado > 2 + Math.random() * 5) {
        this.tEstado = 0;
        this.estado = Math.random() < 0.5 ? 'pastar' : 'vagar';
        this.alvo = this.estado === 'vagar' ? { x: this.x + (Math.random() - 0.5) * T * 6, y: this.y + (Math.random() - 0.5) * T * 6 } : null;
      }
      if (this.estado === 'vagar' && this.alvo) {
        const ax = this.alvo.x - this.x, ay = this.alvo.y - this.y, ad = Math.hypot(ax, ay);
        if (ad > 3) { vx = ax / ad; vy = ay / ad; vel = this.def.vel; } else this.alvo = null;
      }
    } else if (this.estado === 'fugir') {
      if (d > susto * 2.2 || this.tEstado > 9) this.mudar('vagar');
      else { const k = Math.hypot(dx, dy) || 1; vx = -dx / k; vy = -dy / k; vel = this.def.fuga; }
    } else if (this.estado === 'investir') {
      const inv = this.def.investe;
      if (d > 9 || this.tEstado > 7) this.mudar('fugir');
      else if (d < inv.alcance + 0.4) {
        this.angulo = Math.atan2(dy, dx);
        if (this.recarga <= 0) {
          this.recarga = inv.cadencia;
          jogo.combate.ferirJogador(this, inv.dano, { ang: this.angulo, empurrao: 1.4, sangue: 0.3 });
          if (Math.random() < 0.35) this.mudar('fugir');
        }
      } else { const k = Math.hypot(dx, dy) || 1; vx = dx / k; vy = dy / k; vel = inv.vel; }
    }
    this.movendo = vel > 0;
    if (vel > 0) {
      const x0 = this.x, y0 = this.y;
      moverComColisao(jogo.mundo, this, vx * vel * T * dt, vy * vel * T * dt);
      const andou = Math.hypot(this.x - x0, this.y - y0);
      this.distPassos += andou;
      if (andou < vel * T * dt * 0.2 && this.estado !== 'investir') this.alvo = { x: this.x + (Math.random() - 0.5) * T * 6, y: this.y + (Math.random() - 0.5) * T * 6 };   // travou: outro rumo
      this.angulo = Math.atan2(vy, vx);
    }
  }

  desenhar(ctx, assets, x, y) {
    if (this.morto) {
      const s = assets.sprites[`animal_${this.tipo}_morto`];
      if (!s?.imagens) return;
      const [ax, ay] = s.ancora;
      ctx.save(); ctx.globalAlpha = Math.min(1, this.somir / 5);
      if (Math.cos(this.angulo) < 0) { ctx.translate(Math.round(x), 0); ctx.scale(-1, 1); ctx.translate(-Math.round(x), 0); }
      ctx.drawImage(s.imagens[0], Math.round(x - ax), Math.round(y - ay));
      if (this.esfolado) { ctx.globalAlpha *= 0.5; ctx.fillStyle = '#3a0c08'; ctx.fillRect(Math.round(x - 8), Math.round(y - 4), 16, 3); }
      ctx.restore();
      return;
    }
    const s = assets.sprites[`animal_${this.tipo}`];
    if (!s?.imagens) return;
    const [qw, qh] = s.folha.quadro, [px, py] = s.folha.pes;
    const dir = direcaoDoAngulo(this.angulo);
    const passo = this.movendo ? [1, 0, 2, 0][Math.floor(this.distPassos / (T * (this.tipo === 'lebre' ? 0.25 : 0.35))) % 4] : 0;
    const idx = dir * 3 + passo;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(x, y, (dir === 1 || dir === 2 ? 0.45 : 0.25) * this.raio * 2.2, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(this.piscar > 0 ? s.brancas[0] : s.imagens[0], idx * qw, 0, qw, qh, Math.round(x - px), Math.round(y - py), qw, qh);
  }
}

export class Fauna {
  constructor(jogo) { this.jogo = jogo; this.lista = []; this.tNascer = 2; }

  // mata: árvores e arbustos em volta, longe de casas
  ehMata(tx, ty) {
    const m = this.jogo.mundo;
    if (m.predioEm?.(tx, ty)) return false;
    let n = 0;
    for (let y = ty - 3; y <= ty + 3; y++) for (let x = tx - 3; x <= tx + 3; x++) if (m.dentro(x, y) && ARVORES.has(m.getObj(x, y))) n++;
    return n >= 2;
  }

  nascer() {
    const jogo = this.jogo, j = jogo.jogador, m = jogo.mundo;
    for (let tent = 0; tent < 10; tent++) {
      const a = Math.random() * Math.PI * 2, r = 16 + Math.random() * 12;
      const tx = Math.floor(j.x / T + Math.cos(a) * r), ty = Math.floor(j.y / T + Math.sin(a) * r);
      if (!m.dentro(tx, ty) || !passavel(m, tx, ty) || m.getObj(tx, ty)) continue;
      if (jogo.horda.ehSagrado?.(tx, ty)) continue;
      const mata = this.ehMata(tx, ty);
      if (!mata && Math.random() < 0.75) continue;
      const sorte = Math.random();
      const tipo = mata ? (sorte < 0.4 ? 'cervo' : sorte < 0.7 ? 'javali' : 'lebre') : (sorte < 0.7 ? 'lebre' : 'cervo');
      const grupo = tipo === 'cervo' ? 1 + Math.floor(Math.random() * 3) : 1;
      for (let k = 0; k < grupo; k++) {
        const x = (tx + 0.5) * T + (Math.random() - 0.5) * T * 2, y = (ty + 0.5) * T + (Math.random() - 0.5) * T * 2;
        if (passavel(m, Math.floor(x / T), Math.floor(y / T))) this.lista.push(new Animal(tipo, x, y));
      }
      return;
    }
  }

  atualizar(dt) {
    const jogo = this.jogo, j = jogo.jogador;
    this.tNascer -= dt;
    const vivos = this.lista.filter((a) => !a.morto).length;
    if (this.tNascer <= 0) { this.tNascer = 6 + Math.random() * 6; if (vivos < MAX_PERTO) this.nascer(); }
    for (const a of this.lista) a.atualizar(dt, jogo);
    this.lista = this.lista.filter((a) => (a.morto ? a.somir > 0 : Math.hypot(a.x - j.x, a.y - j.y) < 42 * T));
  }

  // carcaça ainda não esfolada perto do jogador
  carcacaPerto(x, y) { return this.lista.find((a) => a.morto && !a.esfolado && Math.hypot(a.x - x, a.y - y) < 1.5 * T) ?? null; }

  esfolar(a) {
    const jogo = this.jogo, d = a.def;
    const faca = /faca|punhal|adaga/.test(jogo.jogador.arma ?? '');
    const carne = d.carne + (faca ? 1 : 0), couro = d.couro;
    a.esfolado = true; a.somir = Math.min(a.somir, 60);
    const dar = (id, q) => { if (q <= 0) return; const ok = jogo.inventario.adicionar(id, q) ?? 0; if (ok < q) jogo.largarNoChao(id, q - ok, a.x, a.y); };
    dar('carne_crua', carne); dar('couro', couro);
    som.tocar('acerto');
    jogo.hud.avisar(`Esfolou ${d.artigo} ${d.nome.toLowerCase()}: ${carne} carne${couro ? `, ${couro} couro` : ''}${faca ? ' (a faca ajuda)' : ''}.`);
  }

  paraSalvar() { return this.lista.filter((a) => a.morto && !a.esfolado).map((a) => ({ t: a.tipo, x: Math.round(a.x), y: Math.round(a.y), s: Math.round(a.somir) })); }
  carregar(l = []) { this.lista = l.map((o) => { const a = new Animal(o.t, o.x, o.y); a.morto = true; a.estado = 'morto'; a.somir = o.s; return a; }); }
}
