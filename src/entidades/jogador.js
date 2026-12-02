// =====================================================================
// JOGADOR
// Anda com WASD, corre com Shift e sempre olha para o cursor.
// Com folha de sprites, escolhe a direção (frente/esq/dir/costas) pela
// mira e alterna os quadros de passo conforme a distância percorrida.
// Guarda a posição anterior (px, py) para o desenho interpolar.
// =====================================================================
import { CONFIG } from '../config.js';
import { moverComColisao } from '../mundo/colisao.js';
import { ARMAS, ESCUDOS } from '../jogo/armas.js';
import { PoseArma } from '../jogo/poseArma.js';
import { desenharArmaPixel, temForma } from '../render/armaPixel.js';
import { quadroVestido, temVisual } from '../render/armadura.js';
import { folhaDe } from '../render/boneco.js';

// Direções na folha de sprites
export const DIR = { BAIXO: 0, ESQUERDA: 1, DIREITA: 2, CIMA: 3 };
const SEQ_PASSO = [1, 0, 2, 0];

// Converte um ângulo (radianos, y para baixo) em direção da folha
export function direcaoDoAngulo(a) {
  const q = Math.round(a / (Math.PI / 2));       // -2..2
  if (q === 0) return DIR.DIREITA;
  if (q === 1) return DIR.BAIXO;
  if (q === -1) return DIR.CIMA;
  return DIR.ESQUERDA;
}

export class Jogador {
  constructor(x, y) {
    const T = CONFIG.TILE;
    this.tipo = 'jogador';
    this.x = x; this.y = y;
    this.px = x; this.py = y;
    this.vx = 0; this.vy = 0;
    this.raio = CONFIG.PERSONAGEM_RAIO * T;
    this.tamanho = CONFIG.PERSONAGEM_TAMANHO * T;
    this.angulo = Math.PI / 2;
    this.correndo = false;
    this.movendo = false;
    this.sprite = 'jogador';
    this.distPassos = 0;   // distância andada, para animar o passo
    this.piscar = 0;       // segundos de pisca branco (dano, Etapa 2)
    this.arma = 'porrete'; // chave em ARMAS
    this.escudo = null;    // chave em ESCUDOS (ignorado com arma de duas mãos)
    this.pose = new PoseArma(); // repouso erguido, golpe em arco, estocada
    this.eventos = [];          // 'golpe' etc., lidos pelo main (som/barulho na Etapa 2)
    this.acao = null;           // ação demorada em andamento { texto, duracao, t, aoTerminar }
    this.podeCorrer = true;     // definido pela sobrevivência (fôlego)
    this.bloquearAtaque = false;
    this.agachado = false;      // C alterna: anda devagar e faz menos ruído
    this.conjunto = 0;          // conjunto de armas ativo (0 = I, 1 = II); Q troca
    this.reserva = { arma: 'maos', escudo: null };   // o outro conjunto
    this.equip = { cabeca: null, costas: null, torso: null, maos: null, cintura: null, pernas: null, pes: null };   // roupas e armaduras
    this.multVel = 1;           // armadura pesada e escudo deixam mais lento
    this.rezando = false;       // Ladainha (segurar Z)
    this.visual = null;         // { sexo: 'h'|'m', pele, cabelo, barba } escolhido na criação
  }

  // Q: troca o conjunto de armas (I <-> II)
  trocarConjunto() {
    const r = this.reserva;
    this.reserva = { arma: this.arma, escudo: this.escudo };
    this.arma = r.arma; this.escudo = r.escudo;
    this.conjunto = 1 - this.conjunto;
  }

  get defArma() { return ARMAS[this.arma]; }
  get defEscudo() { return this.escudo && !this.defArma.duasMaos ? ESCUDOS[this.escudo] : null; }

  get tx() { return Math.floor(this.x / CONFIG.TILE); }
  get ty() { return Math.floor(this.y / CONFIG.TILE); }

  atualizar(dt, entrada, mundo, mira) {
    const T = CONFIG.TILE;
    this.px = this.x; this.py = this.y;

    // Direção desejada
    let ix = 0, iy = 0;
    if (entrada.tecla('KeyW') || entrada.tecla('ArrowUp')) iy -= 1;
    if (entrada.tecla('KeyS') || entrada.tecla('ArrowDown')) iy += 1;
    if (entrada.tecla('KeyA') || entrada.tecla('ArrowLeft')) ix -= 1;
    if (entrada.tecla('KeyD') || entrada.tecla('ArrowRight')) ix += 1;
    let len = Math.hypot(ix, iy);
    if (len) { ix /= len; iy /= len; }
    // analógico de toque: direção e intensidade
    let intensidade = 1;
    const tq = entrada.toque;
    if (!len && tq && Math.hypot(tq.mover.x, tq.mover.y) > 0.15) {
      const m = Math.hypot(tq.mover.x, tq.mover.y);
      ix = tq.mover.x / m; iy = tq.mover.y / m; len = 1;
      intensidade = Math.min(1, m * 1.15);
    }
    this.movendo = len > 0;

    // Correr: só para a frente (correr de costas fica estranho)
    const frente = ix * Math.cos(this.angulo) + iy * Math.sin(this.angulo);
    const querCorrer = entrada.tecla('ShiftLeft') || entrada.tecla('ShiftRight') || (tq && tq.correr);
    if (querCorrer && this.agachado && this.movendo) this.agachado = false;   // correr levanta
    this.correndo = this.movendo && this.podeCorrer !== false && querCorrer && (frente > -0.3 || !!tq);

    const base = (this.correndo ? CONFIG.VEL_CORRER : CONFIG.VEL_ANDAR) * T * (this.agachado ? 0.55 : 1) * this.multVel * (this.rezando ? 0.5 : 1);
    const vel = base * mundo.lentidaoEm(this.tx, this.ty) * intensidade;

    const k = 1 - Math.exp(-CONFIG.ACELERACAO * dt);
    this.vx += (ix * vel - this.vx) * k;
    this.vy += (iy * vel - this.vy) * k;

    const x0 = this.x, y0 = this.y;
    moverComColisao(mundo, this, this.vx * dt, this.vy * dt);
    this.distPassos += Math.hypot(this.x - x0, this.y - y0);
    if (!this.movendo && Math.hypot(this.vx, this.vy) < T * 0.3) this.distPassos = 0;

    if (mira) this.angulo = Math.atan2(mira.y - this.y, mira.x - this.x);
    if (this.piscar > 0) this.piscar -= dt;

    // Clique (ou segurar) ataca quando a arma estiver pronta
    const ataque = entrada.mouse.esq || (tq && tq.atacar);
    if (ataque && !this.bloquearAtaque && this.pose.atacar(this.arma)) this.eventos.push('golpe');
    this.pose.atualizar(dt, this.arma);
  }

  // Desenha corpo, arma e escudo. (x, y) = pés, já interpolados.
  desenhar(ctx, assets, x, y) {
    const e = assets.escalaArte;
    const ap = this.aparencia();
    const tx = x, ty = y - 13 * e;                       // meio do tronco
    const cos = Math.cos(this.angulo), sin = Math.sin(this.angulo);

    // Ângulo real da arma: mira + desvio da pose, sempre "erguendo" para o alto da tela
    const lado = cos >= 0 ? -1 : 1;
    const espelho = cos < 0;
    // erguida, a arma não passa para trás da cabeça: a ponta fica ao menos 10° à frente
    // da vertical, do lado para onde o boneco olha (vale nos dois perfis, espelhado)
    const LIM = -80 * Math.PI / 180;
    const naFrente = (a) => {
      let r = cos >= 0 ? a : Math.PI - a;
      r = Math.atan2(Math.sin(r), Math.cos(r));
      if (r < LIM) r = LIM;
      return cos >= 0 ? r : Math.PI - r;
    };
    const angArma = naFrente(this.angulo + lado * this.pose.desvio);
    // mão: à frente do tronco; na estocada, a arma avança na direção do golpe
    const av = this.pose.avanco * e;
    // de frente/de costas a mão da arma é a direita do boneco (o escudo fica na esquerda)
    const mx = tx + cos * 4 * e - sin * 3 * e + Math.cos(angArma) * av;
    const my = ty + sin * 3 * e + 2 * e + Math.sin(angArma) * av;
    // escudo: à frente do tronco, puxado para o lado da mão esquerda
    const esc = this.defEscudo;
    const ex = tx + cos * 4 * e + sin * 3 * e, ey = ty + sin * 3 * e - cos * 2 * e + 2 * e;

    const arma = this.defArma;
    const usarPartes = CONFIG.ARMA_VISUAL === 'partes' && temForma(this.arma);
    const armaAtras = direcaoDoAngulo(this.angulo) === DIR.CIMA;   // só de costas a arma fica atrás do corpo
    const escudoAtras = sin < -0.35;                      // mirando para o alto: escudo atrás do corpo

    const desArma = () => {
      if (usarPartes) {
        // rastro do golpe (pixels da arma em posições anteriores, translúcidos)
        this.pose.rastro.forEach((d, i) => {
          desenharArmaPixel(ctx, this.arma, mx, my, naFrente(this.angulo + lado * d), e, espelho, 0.22 - i * 0.05);
        });
        desenharArmaPixel(ctx, this.arma, mx, my, angArma, e, espelho);
      } else if (arma.sprite) {
        assets.desenharArma(ctx, arma.sprite, mx, my, angArma, CONFIG.ARMA_GIRO);
      }
    };
    const desEscudo = () => esc && assets.desenharEscudo(ctx, esc.sprite, ex, ey);

    if (escudoAtras) desEscudo();
    if (armaAtras) desArma();
    this.desenharCorpo(ctx, assets, x, y, ap);
    if (!armaAtras) desArma();
    if (!escudoAtras) desEscudo();
  }

  // Corpo: com armadura vestida, o quadro é repintado (render/armadura.js)
  desenharCorpo(ctx, assets, x, y, ap) {
    const { s, id } = folhaDe(assets, this.sprite, this.visual);
    if (s?.imagens && s.folha) {
      const [qw] = s.folha.quadro, [px, py] = s.folha.pes, e = assets.escalaArte;
      const idx = ap.direcao * (s.folha.quadrosPorDirecao ?? 3) + ap.quadro;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath(); ctx.ellipse(x, y, qw * e * 0.28, qw * e * 0.1, 0, 0, Math.PI * 2); ctx.fill();
      const c = ap.piscar ? null : quadroVestido(s, id, idx, ap.direcao, this.equip, null);
      if (c) ctx.drawImage(c, Math.round(x - px * e), Math.round(y - py * e), c.width * e, c.height * e);
      else ctx.drawImage(s.brancas[0], idx * qw, 0, qw, s.folha.quadro[1], Math.round(x - px * e), Math.round(y - py * e), qw * e, s.folha.quadro[1] * e);
      return;
    }
    assets.desenharPersonagem(ctx, this.sprite, x, y, this.tamanho, ap);
  }

  // O que o renderizador precisa para desenhar este quadro
  aparencia() {
    const passo = Math.floor(this.distPassos / (CONFIG.TILE * 0.45)) % SEQ_PASSO.length;
    return {
      direcao: direcaoDoAngulo(this.angulo),
      quadro: this.distPassos > 0 ? SEQ_PASSO[passo] : 0,
      angulo: this.angulo,
      piscar: this.piscar > 0,
    };
  }
}
