// =====================================================================
// RECRUTA (Etapa 5): sobrevivente que aceitou seguir você.
// Ordens (E perto dele abre a conversa):
//   seguir ... anda atrás de você e briga com os mortos que chegarem perto
//   aqui ..... fica de guarda no lugar onde está
//   base ..... vai para a sua base e vigia; com Vigias avisa de longe
// Come uma comida por dia (da sua mochila ou do baú da base). Sem comida
// o moral cai; com moral no chão ele vai embora (Juramento impede).
// Os mortos também atacam recrutas. Recruta morto não volta.
// =====================================================================
import { CONFIG } from '../config.js';
import { moverComColisao } from '../mundo/colisao.js';
import { ARMAS } from '../jogo/armas.js';
import { direcaoDoAngulo } from './jogador.js';
import { quadroVestido } from '../render/armadura.js';
import { folhaDe, converterVisual } from '../render/boneco.js';
import { desenharArmaPixel, temForma } from '../render/armaPixel.js';
import { som } from '../nucleo/som.js';

const T = CONFIG.TILE;
const NOME_ORDEM = { seguir: 'Seguindo', aqui: 'De guarda', base: 'Na base' };

export class Recruta {
  constructor(d) {
    this.recruta = true;
    this.nome = d.nome; this.sprite = d.sprite; this.visual = converterVisual(d.visual);
    this.x = this.px = d.x; this.y = this.py = d.y;
    this.raio = 0.3 * T;
    this.vidaMax = 100; this.hp = d.hp ?? 100;
    this.arma = d.arma ?? 'porrete';
    this.ordem = d.ordem ?? 'seguir';
    this.posto = d.posto ?? { x: d.x, y: d.y };
    this.moral = d.moral ?? 2;
    this.ultimoDia = d.ultimoDia ?? null;
    this.angulo = Math.PI / 2; this.distPassos = 0; this.movendo = false;
    this.recarga = 0; this.piscar = 0; this.atacado = 0; this.morto = false;
    this.preso = 0;
  }
  get tx() { return Math.floor(this.x / T); }
  get ty() { return Math.floor(this.y / T); }
  get vida() { return this.hp / this.vidaMax; }        // 0..1 (a HUD lê assim)
  get tarefa() { return NOME_ORDEM[this.ordem]; }

  atualizar(dt, jogo) {
    this.px = this.x; this.py = this.y;
    if (this.morto) return;
    this.recarga = Math.max(0, this.recarga - dt);
    this.piscar = Math.max(0, this.piscar - dt);
    this.atacado = Math.max(0, this.atacado - dt);
    const j = jogo.jogador;
    // ponto de referência da ordem
    let casa = this.posto;
    if (this.ordem === 'seguir') casa = { x: j.x, y: j.y };
    if (this.ordem === 'base' && jogo.base) { const p = jogo.base.predio; casa = { x: (p.x + p.w / 2) * T, y: (p.y + p.h / 2) * T }; }
    // inimigo mais perto (perto de mim e perto da casa)
    let alvo = null, md = 6 * T;
    for (const n of jogo.horda.lista) {
      if (n.morto || n.caido > 0 || n.estado === 'escondido' || n.chefe && n.estado === 'aguarda') continue;
      const d = Math.hypot(n.x - this.x, n.y - this.y);
      if (d < md && Math.hypot(n.x - casa.x, n.y - casa.y) < 9 * T) { md = d; alvo = n; }
    }
    const def = ARMAS[this.arma];
    if (alvo) {
      const alcance = def.alcance * T + alvo.raio + this.raio;
      this.angulo = Math.atan2(alvo.y - this.y, alvo.x - this.x);
      if (md > alcance * 0.9) this.andar(jogo, alvo, 3.0, dt);
      else {
        this.movendo = false;
        if (this.recarga <= 0) {
          this.recarga = def.cadencia * 1.25;
          const fa = alvo.def.armadura ? 0.6 : 1;
          alvo.ferir(jogo, def.dano * fa, { ang: this.angulo, empurrao: def.empurrao * 0.7, atord: 0.2, fonte: 'recruta' });
          som.tocar('acerto', { dist: Math.hypot(this.x - j.x, this.y - j.y) / T });
          this.golpe = 0.18;
        }
      }
    } else {
      this.hp = Math.min(this.vidaMax, this.hp + 0.6 * dt);   // sem briga, recupera devagar
      const d = Math.hypot(casa.x - this.x, casa.y - this.y);
      const longe = this.ordem === 'seguir' ? 2.2 * T : 0.8 * T;
      if (d > longe) this.andar(jogo, casa, d > 6 * T ? 5.2 : 3.2, dt);
      else this.movendo = false;
      // ficou muito para trás seguindo: aparece atrás de você (fora da tela)
      if (this.ordem === 'seguir' && d > 26 * T) { this.x = this.px = j.x - Math.cos(j.angulo) * T * 2; this.y = this.py = j.y - Math.sin(j.angulo) * T * 2; }
    }
    this.golpe = Math.max(0, (this.golpe ?? 0) - dt);
  }

  andar(jogo, alvo, vel, dt) {
    const dx = alvo.x - this.x, dy = alvo.y - this.y, l = Math.hypot(dx, dy);
    if (l < 1) { this.movendo = false; return; }
    // usa o campo de distância dos mortos quando o alvo é você (contorna paredes)
    let ux = dx / l, uy = dy / l;
    const campo = jogo.horda.campo;
    if (alvo === jogo.jogador || this.ordem === 'seguir') {
      const p = campo.valido ? campo.proximo(this.tx, this.ty) : null;
      if (p && l > 2.5 * T) { const ax = (p[0] + 0.5) * T - this.x, ay = (p[1] + 0.5) * T - this.y, al = Math.hypot(ax, ay) || 1; ux = ax / al; uy = ay / al; }
    }
    const x0 = this.x, y0 = this.y;
    moverComColisao(jogo.mundo, this, ux * vel * T * dt, uy * vel * T * dt);
    const andou = Math.hypot(this.x - x0, this.y - y0);
    this.distPassos += andou; this.movendo = true;
    this.angulo = Math.atan2(uy, ux);
  }

  ferir(jogo, dano) {
    if (this.morto) return;
    this.hp -= dano; this.piscar = 0.15; this.atacado = 1.5;
    som.tocar('dor', { dist: Math.hypot(this.x - jogo.jogador.x, this.y - jogo.jogador.y) / T, vol: 0.8 });
    if (this.hp <= 0) {
      this.morto = true;
      jogo.hud.avisar(`${this.nome} caiu.`, 'perigo');
      jogo.escrever('recruta_morto', { quem: this.nome });
    }
  }

  desenhar(ctx, assets, x, y) {
    const { s, id } = folhaDe(assets, this.sprite, this.visual);
    if (!s?.imagens || !s.folha) return;
    const dir = direcaoDoAngulo(this.angulo);
    const q = this.movendo ? [1, 0, 2, 0][Math.floor(this.distPassos / (T * 0.45)) % 4] : 0;
    const [qw] = s.folha.quadro, [pxp, pyp] = s.folha.pes;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(x, y, qw * 0.28, qw * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    const img = this.piscar > 0 ? null : quadroVestido(s, id, dir * 3 + q, dir, {}, null);
    if (img) ctx.drawImage(img, Math.round(x - pxp), Math.round(y - pyp));
    else ctx.drawImage(s.brancas[0], (dir * 3 + q) * qw, 0, qw, s.folha.quadro[1], Math.round(x - pxp), Math.round(y - pyp), qw, s.folha.quadro[1]);
    // arma na mão
    if (temForma(this.arma)) {
      const cos = Math.cos(this.angulo), lado = cos >= 0 ? -1 : 1;
      const ang = this.angulo + lado * (this.golpe > 0 ? -0.6 : 1.1);
      desenharArmaPixel(ctx, this.arma, x + cos * 4, y - 11 + Math.sin(this.angulo) * 3, ang, 1, cos < 0);
    }
    // marca discreta de aliado
    ctx.fillStyle = '#e8c86a'; ctx.fillRect(Math.round(x) - 1, Math.round(y - pyp - 2), 3, 1);
  }

  paraSalvar() {
    return { nome: this.nome, sprite: this.sprite, visual: this.visual, x: Math.round(this.x), y: Math.round(this.y), hp: this.hp, arma: this.arma, ordem: this.ordem, posto: this.posto, moral: this.moral, ultimoDia: this.ultimoDia };
  }
}
