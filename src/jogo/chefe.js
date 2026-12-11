// =====================================================================
// CHEFE: O CAVALEIRO DO CAVALO MORTO (Castelo de Valdemonte)
//
// Fase 1, montado: rodeia o sobrevivente, empina e faz INVESTIDAS em
// linha reta (o chão marca o caminho antes). Os golpes acertam o cavalo.
// Lança ou forcado em estocada contra a investida derruba o cavalo por
// um instante e fere em dobro. Bater numa parede também o atordoa.
// Fase 2, a pé (cavalo morto de vez): espada pesada, giro em volta de si
// a cada três golpes e avanço curto quando você se afasta. A armadura
// dele faz lâminas arranharem: impacto e haste funcionam melhor.
// Ao cair: uma peça do conjunto de Valdemonte (uma nova a cada vez),
// uma armadura comum e, na primeira vez, o sinete. Volta em 3 dias.
// Cavalo, cavaleiro sentado e cadáver: arte do Grok (nec_cavalo_morto, nec_montado_sela,
// nec_cavalo_morto_caido); o desenho em código fica de reserva se a arte faltar.
// =====================================================================
import { CONFIG } from '../config.js';
import { moverComColisao } from '../mundo/colisao.js';
import { direcaoDoAngulo } from '../entidades/jogador.js';
import { difAng, linhaLivre, fatorArmadura } from './necroticos.js';
import { som } from '../nucleo/som.js';

const T = CONFIG.TILE;

export const DEF_MONTADO = { nome: 'Cavaleiro do Cavalo Morto', nomePe: 'O Cavaleiro de Valdemonte, a pé', sprite: 'nec_montado', peso: 8, armadura: true, raio: 0.6 };

// CAVALEIROS ERRANTES: o mesmo cavaleiro em outras cores, que vagam pelo mapa
// depois que o de Valdemonte cai pela primeira vez (horda.cuidarDosErrantes).
// Cada um derrotado deixa o próximo mais forte (forca). Arte: arteCodigo.js.
export const ERRANTES = {
  cinzas: { nome: 'Cavaleiro de Cinzas', nomePe: 'O Cavaleiro de Cinzas, a pé', sprite: 'nec_montado_cinzas', vida: 1.0, dano: 1.0,
    cavalo: { pelo: '#6a6662', sombra: '#4a4744', osso: '#e0dccc', oco: '#2a2826', crina: '#8a8680', olho: '#ffb03a' } },
  sangue: { nome: 'Cavaleiro Sangrento', nomePe: 'O Cavaleiro Sangrento, a pé', sprite: 'nec_montado_sangue', vida: 1.15, dano: 1.25,
    cavalo: { pelo: '#4a1e1a', sombra: '#2e1210', osso: '#d8b8a0', oco: '#1a0806', crina: '#2a0a08', olho: '#ff2a1a' } },
  geada: { nome: 'Cavaleiro da Geada', nomePe: 'O Cavaleiro da Geada, a pé', sprite: 'nec_montado_geada', vida: 1.35, dano: 1.05,
    cavalo: { pelo: '#8a9aa8', sombra: '#5e6e7c', osso: '#eef4f8', oco: '#2e3a44', crina: '#c8d8e4', olho: '#7ae0ff' } },
  peste: { nome: 'Cavaleiro da Peste', nomePe: 'O Cavaleiro da Peste, a pé', sprite: 'nec_montado_peste', vida: 1.25, dano: 1.1, doenca: 0.25,
    cavalo: { pelo: '#4a5230', sombra: '#2e3420', osso: '#c8c890', oco: '#1a1e10', crina: '#2e3420', olho: '#c8ff3a' } },
};

export class CavaleiroMontado {
  constructor(x, y, variante = null, forca = 0) {
    this.tipo = 'montado'; this.def = DEF_MONTADO; this.chefe = true;
    const v = variante ? ERRANTES[variante] : null;
    this.errante = variante; this.var = v;
    if (v) this.def = { ...DEF_MONTADO, nome: v.nome, nomePe: v.nomePe, sprite: v.sprite };
    this.mDano = (v?.dano ?? 1) * (1 + 0.1 * forca);
    const mVida = (v?.vida ?? 1) * (1 + 0.15 * forca);
    this.x = this.px = x; this.y = this.py = y;
    this.casa = { x, y };
    this.raio = 0.6 * T;
    this.fase = 1;
    this.vidaCavalo = this.vidaCavaloMax = Math.round(260 * mVida);
    this.vida = this.vidaMax = Math.round(300 * mVida);
    this.estado = 'aguarda'; this.tEstado = 0;
    this.angulo = Math.PI / 2;
    this.recarga = 0; this.preparo = 0; this.golpes = 0; this.tAvanco = 3;
    this.piscar = 0; this.atord = 0; this.distPassos = 0; this.movendo = false;
    this.morto = false; this.viu = false; this.acertouInvestida = false;
    this.cadaver = null;   // onde ficou o cavalo
    this.sentidoRodear = 1;
  }
  get tx() { return Math.floor(this.x / T); }
  get ty() { return Math.floor(this.y / T); }
  mudar(e) { if (this.estado !== e) { this.estado = e; this.tEstado = 0; } }
  distJog(jogo) { return Math.hypot(jogo.jogador.x - this.x, jogo.jogador.y - this.y) / T; }
  get desperto() { return this.estado !== 'aguarda'; }

  atualizar(dt, jogo) {
    this.px = this.x; this.py = this.y;
    if (this.morto) { this.somir = (this.somir ?? 20) - dt; return; }
    const j = jogo.jogador, m = jogo.mundo;
    this.tEstado += dt;
    this.piscar = Math.max(0, this.piscar - dt);
    this.recarga = Math.max(0, this.recarga - dt);
    this.tAvanco = Math.max(0, this.tAvanco - dt);
    const dx = j.x - this.x, dy = j.y - this.y, d = Math.hypot(dx, dy), angJ = Math.atan2(dy, dx);
    if (this.atord > 0) { this.atord -= dt; this.movendo = false; return; }

    if (this.estado === 'aguarda') {
      this.movendo = false;
      if (d < 11 * T && linhaLivre(m, this.x, this.y, j.x, j.y)) {
        this.mudar('rodear'); this.viu = true;
        som.tocar('relincho', { dist: d / T, vol: 1.5 });
        jogo.hud.avisar(`O ${this.def.nome} desperta!`, 'perigo');
        jogo.anotarBestiario?.('encontro', 'montado');
      }
      return;
    }
    // longe demais: volta para o pátio
    if (d > 26 * T) { this.mudar('voltar'); }
    if (this.estado === 'voltar') {
      this.andar(m, this.casa, 3, dt);
      if (Math.hypot(this.casa.x - this.x, this.casa.y - this.y) < T) this.mudar('aguarda');
      if (d < 9 * T) this.mudar(this.fase === 1 ? 'rodear' : 'perseguir');
      return;
    }

    if (this.fase === 1) this.fase1(dt, jogo, d, angJ);
    else this.fase2(dt, jogo, d, angJ);
  }

  // ---------- montado ----------
  fase1(dt, jogo, d, angJ) {
    const j = jogo.jogador, m = jogo.mundo;
    if (this.estado === 'rodear') {
      // gira em volta a ~6 tiles; perto demais, golpeia de cima do cavalo
      const alvoD = 6 * T;
      const tang = angJ + Math.PI / 2 * this.sentidoRodear;
      const rad = (d - alvoD) / T;
      const dirX = Math.cos(tang) + Math.cos(angJ) * rad * 0.6, dirY = Math.sin(tang) + Math.sin(angJ) * rad * 0.6;
      const bateu = this.andar(m, { x: this.x + dirX * T, y: this.y + dirY * T }, 3.4, dt);
      if (bateu) this.sentidoRodear *= -1;
      if (d < 1.9 * T && this.recarga <= 0) this.golpeMontado(jogo, angJ);
      if (this.tEstado > 2.2 + Math.random() * 1.5) { this.mudar('mira'); this.angulo = angJ; som.tocar('relincho', { dist: d / T }); }
    } else if (this.estado === 'mira') {
      this.movendo = false;
      // acompanha o alvo no começo; trava a direção no fim
      if (this.tEstado < 0.55) this.angulo += difAng(angJ, this.angulo) * Math.min(1, dt * 6);
      if (this.tEstado > 0.95) { this.mudar('investida'); this.acertouInvestida = false; som.tocar('galope', { dist: d / T, vol: 1.4 }); }
    } else if (this.estado === 'investida') {
      const v = 9 * T * dt, x0 = this.x, y0 = this.y;
      moverComColisao(m, this, Math.cos(this.angulo) * v, Math.sin(this.angulo) * v);
      this.distPassos += Math.hypot(this.x - x0, this.y - y0);
      this.movendo = true;
      if (!this.acertouInvestida && d < this.raio + j.raio + T * 0.5) {
        this.acertouInvestida = true;
        jogo.combate.ferirJogador(this, 26 * this.mDano, { doenca: this.var?.doenca ?? 0,  ang: this.angulo, empurrao: 2.2, sangue: 0.5 });
      }
      const parou = Math.hypot(this.x - x0, this.y - y0) < v * 0.3;
      if (parou) { this.atord = 1.8; this.mudar('cansado'); jogo.camera.tremer(0.6); som.tocar('queda', { dist: d / T }); jogo.hud.avisar('Ele bateu no muro! Agora!'); }
      else if (this.tEstado > 1.3) this.mudar('cansado');
      if (this.tEstado % 0.33 < dt) som.tocar('galope', { dist: d / T, vol: 0.8 });
    } else if (this.estado === 'cansado') {
      this.andar(m, j, 1.0, dt);
      if (this.tEstado > 1.6) { this.mudar('rodear'); this.sentidoRodear = Math.random() < 0.5 ? 1 : -1; }
    } else if (this.estado === 'tropeca') {
      this.movendo = false;
      if (this.tEstado > 1.6) this.mudar('rodear');
    }
  }

  golpeMontado(jogo, angJ) {
    this.recarga = 1.6; this.angulo = angJ;
    som.tocar('golpe', { dist: this.distJog(jogo) });
    jogo.combate.ferirJogador(this, 16 * this.mDano, { doenca: this.var?.doenca ?? 0,  ang: angJ, empurrao: 1.2, sangue: 0.4 });
  }

  // ---------- a pé ----------
  fase2(dt, jogo, d, angJ) {
    const m = jogo.mundo, j = jogo.jogador;
    if (this.estado === 'giro') {
      this.movendo = false;
      this.angulo += dt * 6;
      if (this.tEstado > 0.7 && !this.girou) {
        this.girou = true;
        som.tocar('golpe', { dist: d / T, vol: 1.5 });
        if (d < 2.1 * T) jogo.combate.ferirJogador(this, 20 * this.mDano, { doenca: this.var?.doenca ?? 0,  ang: angJ, empurrao: 1.6, sangue: 0.5 });
      }
      if (this.tEstado > 1.0) { this.mudar('perseguir'); this.girou = false; }
      return;
    }
    if (this.estado === 'avanco') {
      const v = 7 * T * dt;
      moverComColisao(m, this, Math.cos(this.angulo) * v, Math.sin(this.angulo) * v);
      this.movendo = true;
      if (this.tEstado > 0.4) {
        if (d < 1.8 * T) jogo.combate.ferirJogador(this, 22 * this.mDano, { doenca: this.var?.doenca ?? 0,  ang: this.angulo, empurrao: 1.4, sangue: 0.5 });
        som.tocar('golpe', { dist: d / T });
        this.mudar('perseguir'); this.recarga = 1.2;
      }
      return;
    }
    if (this.preparo > 0) {
      this.movendo = false;
      this.preparo -= dt;
      if (this.preparo <= 0) {
        som.tocar('golpe', { dist: d / T });
        if (d < 1.9 * T && Math.abs(difAng(angJ, this.angulo)) < 1.2) jogo.combate.ferirJogador(this, 24 * this.mDano, { doenca: this.var?.doenca ?? 0,  ang: angJ, empurrao: 1.3, sangue: 0.5 });
        this.recarga = 1.5;
      }
      return;
    }
    if (d < 1.6 * T && this.recarga <= 0) {
      this.golpes++;
      this.angulo = angJ;
      if (this.golpes % 3 === 0) { this.mudar('giro'); this.girou = false; }
      else this.preparo = 0.5;
      return;
    }
    if (d > 3 * T && d < 6 * T && this.tAvanco <= 0 && linhaLivre(m, this.x, this.y, j.x, j.y)) {
      this.angulo = angJ; this.tAvanco = 5; this.mudar('avanco'); return;
    }
    this.mudar('perseguir');
    if (d > 1.3 * T) this.andar(m, j, 2.0, dt); else this.movendo = false;
  }

  andar(m, alvo, vel, dt) {
    const dx = alvo.x - this.x, dy = alvo.y - this.y, l = Math.hypot(dx, dy);
    if (l < 2) { this.movendo = false; return false; }
    const x0 = this.x, y0 = this.y;
    const bateu = moverComColisao(m, this, dx / l * vel * T * dt, dy / l * vel * T * dt);
    this.distPassos += Math.hypot(this.x - x0, this.y - y0);
    this.angulo = Math.atan2(dy, dx); this.movendo = true;
    return bateu && Math.hypot(this.x - x0, this.y - y0) < vel * T * dt * 0.3;
  }

  // ---------- dano ----------
  ferir(jogo, dano, opts = {}) {
    if (this.morto) return false;
    if (this.estado === 'aguarda' || this.estado === 'voltar') this.mudar(this.fase === 1 ? 'rodear' : 'perseguir');
    this.piscar = 0.12;
    if (this.fase === 1) {
      // estocada contra a investida: o cavalo tropeça
      let k = 1;
      if (opts.estocada && this.estado === 'investida') { k = 2.5; this.mudar('tropeca'); jogo.hud.avisar('A lança segurou a investida!'); jogo.camera.tremer(0.5); som.tocar('relincho', { vol: 1.3 }); }
      this.vidaCavalo -= dano * k;
      if (this.vidaCavalo <= 0) {
        this.fase = 2; this.cadaver = { x: this.x, y: this.y, lado: Math.cos(this.angulo) >= 0 ? 1 : -1 };
        this.atord = 1.4; this.mudar('perseguir');
        som.tocar('relincho', { vol: 1.5 }); som.tocar('queda');
        jogo.camera.tremer(0.7);
        jogo.hud.avisar('O cavalo caiu. O cavaleiro se levanta a pé!', 'perigo');
      }
      return true;
    }
    this.vida -= dano * (opts.fatorArmadura ?? 1);
    if (opts.empurrao) { this.atord = Math.max(this.atord, 0.08); }
    if (this.vida <= 0) {
      this.morto = true; this.somir = 30;
      som.tocar('morte_chefe');
      jogo.combate.aoMorrer(this, opts);
      return 'morreu';
    }
    return true;
  }

  // ---------- desenho ----------
  desenhar(ctx, assets, x, y) {
    x = Math.round(x); y = Math.round(y);
    const dir = direcaoDoAngulo(this.angulo);
    // investida: o caminho aparece no chão antes
    if (this.estado === 'mira') {
      ctx.save();
      ctx.globalAlpha = 0.18 + 0.2 * Math.min(1, this.tEstado / 0.9);
      ctx.translate(x, y); ctx.rotate(this.angulo);
      ctx.fillStyle = '#c0392b'; ctx.fillRect(0, -6, 9 * 1.3 * T, 12);
      ctx.restore();
    }
    if (this.cadaver) {
      const cc = assets.sprites.nec_cavalo_morto_caido;
      if (cc?.imagens) {   // arte do cavalo caído (96×56, chão em 48,52), espelhada para o lado da queda
        const [ax, ay] = cc.ancora ?? [48, 52];
        ctx.save(); ctx.translate(Math.round(this.cadaver.x), Math.round(this.cadaver.y)); ctx.scale(ESC_CAVALEIRO * this.cadaver.lado, ESC_CAVALEIRO);
        ctx.drawImage(cc.imagens[0], -ax, -ay); ctx.restore();
      } else desenharCavaloMorto(ctx, this.cadaver.x, this.cadaver.y, this.cadaver.lado, this.var?.cavalo);
    }
    if (this.morto) { ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, (this.somir ?? 0) / 5)); this.desenharCavaleiro(ctx, assets, x, y + 4, dir, true); ctx.restore(); return; }
    const passo = this.movendo ? Math.floor(this.distPassos / 5) % 4 : 0;
    if (this.fase === 1) {
      const empina = this.estado === 'mira' ? Math.min(4, this.tEstado * 8) : 0;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.ellipse(x, y, dir === 1 || dir === 2 ? 20 : 10, 5, 0, 0, Math.PI * 2); ctx.fill();
      const cav = assets.sprites.nec_cavalo_morto, sel = assets.sprites.nec_montado_sela;
      if (cav?.imagens && cav.folha?.selas && sel?.imagens && sel.folha?.sela) {
        // arte do cavalo: cavalo (linha 0) → cavaleiro sentado na sela → cabeça do cavalo por cima (linha 1)
        const q = this.movendo ? [1, 0, 2, 0][passo] : 0, idx = dir * 3 + q, E = ESC_CAVALEIRO;
        const [cw, ch] = cav.folha.quadro, [hx, hy] = cav.folha.pes, [sx, sy] = cav.folha.selas[idx], [rx, ry] = sel.folha.sela;
        const fC = this.piscar > 0 ? cav.brancas[0] : cav.imagens[0], fR = this.piscar > 0 ? sel.brancas[0] : sel.imagens[0];
        ctx.save(); ctx.translate(x, y - empina); ctx.scale(E, E);
        ctx.drawImage(fC, idx * cw, 0, cw, ch, -hx, -hy, cw, ch);
        ctx.drawImage(fR, idx * 96, 0, 96, 96, sx - hx - rx, sy - hy - ry, 96, 96);
        ctx.drawImage(fC, idx * cw, ch, cw, ch, -hx, -hy, cw, ch);
        ctx.restore();
      } else {
        desenharCavalo(ctx, x, y, dir, passo, empina, this.piscar > 0, this.var?.cavalo);
        this.desenharCavaleiro(ctx, assets, x, y - Math.round((10 + empina) * ESC_CAVALO), dir);
      }
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.ellipse(x, y, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      if (this.estado === 'giro') { ctx.translate(x, y - 14); ctx.rotate(this.tEstado * 10); ctx.translate(-x, -(y - 14)); }
      this.desenharCavaleiro(ctx, assets, x, y, dir, false, this.movendo ? [1, 0, 2, 0][passo] : 0);
      ctx.restore();
    }
  }

  desenharCavaleiro(ctx, assets, x, y, dir, caido = false, quadro = 0) {
    const s = assets.get(this.def.sprite);
    if (!s.imagens || !s.folha) return;
    const [qw, qh] = s.folha.quadro, [pxp, pyp] = s.folha.pes;
    const idx = dir * 3 + quadro;
    const fonte = this.piscar > 0 && !caido ? s.brancas[0] : s.imagens[0];
    ctx.save();
    ctx.translate(x, y);
    if (caido) ctx.rotate(Math.PI / 2);
    ctx.drawImage(fonte, idx * qw, 0, qw, qh, -pxp, -pyp, qw, qh);
    ctx.restore();
  }
}

// ---------- cavalo morto, em pixel (placeholder) ----------
const COR_C = { pelo: '#3b3430', sombra: '#26211e', osso: '#d3cab2', oco: '#151110', crina: '#1b1716', olho: '#ff3b2a', branco: '#fff' };
function px(ctx, cor, x, y, w, h) { ctx.fillStyle = cor; ctx.fillRect(x, y, w, h); }

const ESC_CAVALO = 1;
const ESC_CAVALEIRO = 1;   // o cavaleiro por código já vem no tamanho de um homem
function desenharCavalo(ctx, x0, y0, dir, passo, empina, branco, cores) {
  ctx.save(); ctx.translate(x0, y0); ctx.scale(ESC_CAVALO, ESC_CAVALO);
  desenharCavaloBase(ctx, 0, 0, dir, passo, empina, branco, cores);
  ctx.restore();
}
function desenharCavaloBase(ctx, x, y, dir, passo, empina, branco, cores) {
  const C = branco ? { pelo: '#fff', sombra: '#eee', osso: '#fff', oco: '#ddd', crina: '#fff', olho: '#fff' } : (cores ?? COR_C);
  const pernas = [0, 1, 0, -1][passo];
  if (dir === 1 || dir === 2) {
    const s = dir === 2 ? 1 : -1;      // lado
    ctx.save(); ctx.translate(x, y); ctx.scale(s, 1);
    // pernas (de trás e da frente, alternando)
    px(ctx, C.sombra, -9 - pernas, -9, 2, 9); px(ctx, C.pelo, -6 + pernas, -9, 2, 9);
    px(ctx, C.sombra, 6 + pernas, -9 - empina, 2, 9); px(ctx, C.pelo, 9 - pernas, -9 - empina, 2, 9);
    px(ctx, C.osso, -9 - pernas, -2, 2, 2); px(ctx, C.osso, 9 - pernas, -2 - empina, 2, 2);
    ctx.rotate(-empina * 0.03);
    // corpo com costelas à mostra
    px(ctx, C.pelo, -11, -18, 22, 9); px(ctx, C.sombra, -11, -11, 22, 2);
    px(ctx, C.oco, -4, -16, 8, 5);
    for (let i = -3; i <= 3; i += 2) px(ctx, C.osso, i, -16, 1, 5);
    // cauda rala
    px(ctx, C.crina, -13, -18, 2, 2); px(ctx, C.crina, -14, -16, 2, 5); px(ctx, C.crina, -13, -11, 1, 2);
    // pescoço, crina e caveira
    px(ctx, C.pelo, 8, -24, 5, 9); px(ctx, C.crina, 7, -25, 2, 8);
    px(ctx, C.pelo, 11, -27, 5, 5); px(ctx, C.osso, 14, -26, 4, 4); px(ctx, C.oco, 16, -24, 2, 1);
    px(ctx, C.olho, 13, -26, 1, 1);
    ctx.restore();
  } else {
    const costas = dir === 3;
    px(ctx, C.sombra, x - 5, y - 9, 2, 9 + pernas); px(ctx, C.sombra, x + 3, y - 9, 2, 9 - pernas);
    px(ctx, C.pelo, x - 6, y - 19 - empina, 12, 11);
    if (costas) { px(ctx, C.crina, x - 1, y - 16, 2, 8); }
    else {
      px(ctx, C.oco, x - 4, y - 15, 8, 4);
      for (let i = -3; i <= 3; i += 2) px(ctx, C.osso, x + i, y - 15, 1, 4);
      px(ctx, C.pelo, x - 3, y - 27 - empina, 6, 9); px(ctx, C.osso, x - 2, y - 24 - empina, 4, 6);
      px(ctx, C.olho, x - 2, y - 25 - empina, 1, 1); px(ctx, C.olho, x + 1, y - 25 - empina, 1, 1);
    }
  }
}

function desenharCavaloMorto(ctx, x, y, lado, cores) {
  const C = cores ?? COR_C;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(lado * ESC_CAVALO, ESC_CAVALO);
  px(ctx, 'rgba(60,10,8,0.5)', -14, -2, 28, 5);
  px(ctx, C.pelo, -11, -8, 22, 7); px(ctx, C.oco, -4, -7, 8, 4);
  for (let i = -3; i <= 3; i += 2) px(ctx, C.osso, i, -7, 1, 4);
  px(ctx, C.pelo, 10, -6, 6, 4); px(ctx, C.osso, 14, -6, 4, 3);
  px(ctx, C.sombra, -8, -12, 2, 5); px(ctx, C.sombra, -4, -11, 2, 4); px(ctx, C.sombra, 4, -12, 2, 5);
  ctx.restore();
}

export { fatorArmadura };
