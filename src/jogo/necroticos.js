// =====================================================================
// NECRÓTICOS — os mortos levantados pela peste do rito
//
// Tipos (TIPOS): comum, inchado, noturno, arauto (o do ritual),
// cavaleiro e o chefe montado (ver chefe.js).
//
// Sentidos (a cada 0,2 s):
//   visão ... cone de 120° à frente, alcance do tipo (muda de noite);
//             agachado e no escuro é mais difícil de ver; paredes tapam.
//   audição . o ruído do jogador (jogo.ruido, 0..1) vira um raio em
//             tiles; quem ouve vai investigar o lugar do barulho.
// Estados: vagar · investigar · perseguir · atacar · atordoado ·
//          escondido (noturno de dia) · caido (arauto, antes de levantar)
// Caminho: um "campo de distância" (BFS) a partir do jogador, refeito
// quando ele muda de tile. Portas fechadas seguram, mas são arrombadas.
// =====================================================================
import { CONFIG } from '../config.js';
import { moverComColisao } from '../mundo/colisao.js';
import { OBJ, DEF_OBJ } from '../mundo/tiles.js';
import { direcaoDoAngulo } from '../entidades/jogador.js';
import { ehNoite } from './ciclo.js';
const noiteAgora = ehNoite;
import { som } from '../nucleo/som.js';

const T = CONFIG.TILE;
const GRAU = Math.PI / 180;

// vel em tiles/s · visao em tiles · cadencia em s · alcance em tiles
export const TIPOS = {
  comum: {
    nome: 'Comum', sprite: 'nec_comum', vida: 40, vel: 0.9, velCaca: 2.0, velNoite: 2.5, dano: 9, alcance: 0.9, cadencia: 1.4,
    visao: 7, visaoNoite: 4.5, audicao: 1, raio: 0.3, peso: 1, mordida: { sangue: 0.3, doenca: 0.04 }, som: 'gemido',
  },
  inchado: {
    nome: 'Inchado', sprite: 'nec_inchado', vida: 95, vel: 0.6, velCaca: 1.3, velNoite: 1.5, dano: 13, alcance: 1.0, cadencia: 1.8,
    visao: 5, visaoNoite: 4, audicao: 0.8, raio: 0.42, peso: 2.2, mordida: { sangue: 0.15, doenca: 0.35 }, som: 'gemido',
    estoura: { raio: 2.2, dura: 7 },
  },
  noturno: {
    nome: 'Noturno', sprite: 'nec_noturno', vida: 55, vel: 1.1, velCaca: 2.6, velNoite: 3.7, dano: 13, alcance: 0.95, cadencia: 1.0,
    visao: 5, visaoNoite: 13, audicao: 1.4, raio: 0.3, peso: 1, mordida: { sangue: 0.4, doenca: 0.05 }, som: 'rosnado', escondeDeDia: true,
  },
  arauto: {
    nome: 'Arauto do Rito', sprite: 'nec_arauto', vida: 130, vel: 1.0, velCaca: 2.1, velNoite: 2.4, dano: 15, alcance: 1.0, cadencia: 1.3,
    visao: 9, visaoNoite: 9, audicao: 1.2, raio: 0.32, peso: 1.4, mordida: { sangue: 0.25, doenca: 0.25 }, som: 'gemido',
    grito: { raio: 22, recarga: 14 }, levanta: 10,
  },
  cavaleiro: {
    nome: 'Cavaleiro', sprite: 'nec_cavaleiro', vida: 120, vel: 0.8, velCaca: 1.7, velNoite: 2.0, dano: 20, alcance: 1.25, cadencia: 1.9,
    visao: 7, visaoNoite: 5, audicao: 0.9, raio: 0.34, peso: 3, mordida: { sangue: 0.35, doenca: 0 }, som: 'rosnado', armadura: true,
  },
};

// Quanto a arma fere quem tem armadura (cavaleiros): lâmina arranha, impacto entra
export function fatorArmadura(defArma, idArma) {
  const id = defArma.base ?? idArma;   // lendárias usam a regra da arma base
  if (defArma.furaArmadura || ['porrete', 'machado', 'machado_guerra'].includes(id)) return 1;
  if (defArma.estocada || ['alabarda', 'besta', 'besta_pesada'].includes(id)) return 0.75;
  return 0.45;
}

let proximoId = 1;

export class Necrotico {
  constructor(tipo, x, y) {
    const d = TIPOS[tipo];
    this.id = proximoId++;
    this.tipo = tipo; this.def = d;
    this.x = this.px = x; this.y = this.py = y;
    this.raio = d.raio * T;
    this.vida = this.vidaMax = d.vida * (0.9 + Math.random() * 0.2);
    this.estado = 'vagar'; this.tEstado = 0;
    this.angulo = Math.random() * Math.PI * 2;
    this.alvo = null;              // {x, y} do lugar a investigar
    this.vx = 0; this.vy = 0;      // empurrão
    this.recarga = 0; this.preparo = 0;
    this.atord = 0; this.piscar = 0; this.hesita = 0;
    this.distPassos = 0; this.tSentir = Math.random() * 0.2;
    this.tSom = 2 + Math.random() * 8; this.tGrito = 0;
    this.viu = false; this.morto = false; this.caido = 0;
    this.movendo = false;
    this.desviando = 0; this.desvioAng = 0;
  }

  get tx() { return Math.floor(this.x / T); }
  get ty() { return Math.floor(this.y / T); }

  mudar(estado) { if (this.estado !== estado) { this.estado = estado; this.tEstado = 0; } }

  // ---------- percepção ----------
  sentir(jogo, h) {
    const { jogador: j, mundo } = jogo;
    const d = Math.hypot(j.x - this.x, j.y - this.y) / T;
    const noite = ehNoite(h);
    let visao = noite ? this.def.visaoNoite : this.def.visao;
    if (j.agachado) visao *= 0.6 - 0.05 * jogo.habilidades.nivel('furtividade');
    if (j.escondidoNoEscuro) visao *= 0.7;
    // sets (Valdemonte completo = comuns 0,85, como antes; Vigília Noturna)
    const eq = jogo.equipResumo;
    if (eq && !this.chefe) visao *= (this.tipo === 'comum' ? eq.visaoComuns ?? 1 : 1) * (eq.visaoTodos ?? 1);
    const angJ = Math.atan2(j.y - this.y, j.x - this.x);
    const naFrente = Math.abs(difAng(angJ, this.angulo)) < 60 * GRAU || d < 1.8;
    const ve = d < visao && naFrente && linhaLivre(mundo, this.x, this.y, j.x, j.y);
    // audição: o ruído vira raio em tiles
    const ouve = d < jogo.ruido * 14 * this.def.audicao;
    return { d, ve, ouve, angJ };
  }

  // ---------- tick ----------
  atualizar(dt, jogo, campo, h) {
    this.px = this.x; this.py = this.y;
    if (this.morto) return;
    const { jogador: j, mundo } = jogo;
    this.tEstado += dt;
    this.piscar = Math.max(0, this.piscar - dt);
    this.recarga = Math.max(0, this.recarga - dt);
    this.tGrito = Math.max(0, this.tGrito - dt);

    // empurrão (decai)
    if (this.vx || this.vy) {
      const ex = this.x, ey = this.y;
      moverComColisao(mundo, this, this.vx * dt, this.vy * dt);
      if (jogo.horda.ehSagrado(this.tx, this.ty) && !jogo.horda.ehSagrado(Math.floor(ex / T), Math.floor(ey / T))) { this.x = ex; this.y = ey; }
      const k = Math.exp(-8 * dt); this.vx *= k; this.vy *= k;
      if (Math.hypot(this.vx, this.vy) < 2) this.vx = this.vy = 0;
    }

    // arauto caído: levanta se ninguém o exorcizar
    if (this.caido > 0) {
      this.caido -= dt;
      if (this.caido <= 0) { this.vida = this.vidaMax * 0.6; this.mudar('perseguir'); som.tocar('grito', { dist: this.distJog(jogo) }); jogo.hud.avisar('O Arauto se levantou!', 'perigo'); }
      return;
    }
    if (this.atord > 0) { this.atord -= dt; this.preparo = 0; return; }
    if (this.hesita > 0) { this.hesita -= dt; this.movendo = false; return; }

    // noturno de dia: parado na sombra até alguém chegar perto
    const noite = ehNoite(h);
    if (this.def.escondeDeDia && !noite && this.estado === 'escondido') {
      const d = this.distJog(jogo);
      if (d < (j.agachado ? 1.6 : 3.2)) { this.mudar('perseguir'); som.tocar('rosnado', { dist: d, vol: 1.4 }); this.marcarVisto(jogo); }
      return;
    }

    // percepção (barata: 5x por segundo)
    this.tSentir -= dt;
    if (this.tSentir <= 0) {
      this.tSentir = 0.2;
      const p = this.sentir(jogo, h);
      // recruta mais perto que você (e à vista) vira o alvo
      this.alvoEnt = null;
      const recs = jogo.faccao?.recrutas;
      if (recs?.length) {
        let md = Math.min(p.d, (noiteAgora(h) ? this.def.visaoNoite : this.def.visao)) * T;
        for (const r of recs) { if (r.morto) continue; const d = Math.hypot(r.x - this.x, r.y - this.y); if (d < md && d < 6 * T) { md = d; this.alvoEnt = r; } }
        if (this.alvoEnt && (this.estado === 'vagar' || this.estado === 'investigar' || this.estado === 'escondido')) this.mudar('perseguir');
      }
      if (p.ve) {
        if (this.estado !== 'perseguir' && this.estado !== 'atacar') this.mudar('perseguir');
        this.alvo = { x: j.x, y: j.y }; this.semVer = 0;
        this.marcarVisto(jogo);
        if (this.def.grito && this.tGrito <= 0) this.gritar(jogo);
      } else if (p.ouve && (this.estado === 'vagar' || this.estado === 'investigar')) {
        this.alvo = { x: j.x + (Math.random() - 0.5) * T * 2, y: j.y + (Math.random() - 0.5) * T * 2 };
        this.mudar('investigar');
      }
      if (this.estado === 'perseguir' && !p.ve && !this.alvoEnt) {
        this.semVer = (this.semVer ?? 0) + 0.2;
        if (this.semVer > 4) this.mudar('investigar');
      }
      this.dJog = p.d;
    }

    // som ambiente
    this.tSom -= dt;
    if (this.tSom <= 0) { this.tSom = 5 + Math.random() * 9; const d = this.distJog(jogo); if (d < 16) som.tocar(this.def.som, { dist: d }); }

    // ---------- solo sagrado: quem estiver dentro queima e foge, sem morder ----------
    if (!this.chefe && jogo.horda.ehSagrado(this.tx, this.ty)) {
      this.vida -= 8 * dt;
      if (Math.random() < dt * 3) this.piscar = 0.06;
      if (this.vida <= 0) { this.vida = 1; this.ferir(jogo, 5, { ang: this.angulo, bento: true, fonte: 'sagrado' }); return; }
      const rep = jogo.horda.repelir(this) ?? [Math.cos(this.angulo + Math.PI), Math.sin(this.angulo + Math.PI)];
      const x0 = this.x, y0 = this.y;
      moverComColisao(mundo, this, rep[0] * this.def.velCaca * T * dt, rep[1] * this.def.velCaca * T * dt);
      this.distPassos += Math.hypot(this.x - x0, this.y - y0);
      this.angulo = Math.atan2(rep[1], rep[0]); this.movendo = true; this.preparo = 0;
      return;
    }

    // ---------- estados ----------
    const velBase = this.estado === 'vagar' ? this.def.vel : noite ? this.def.velNoite : this.def.velCaca;
    let dirX = 0, dirY = 0, vel = velBase;
    if (this.estado === 'vagar') {
      if (this.tEstado > 2 + Math.random() * 4 || !this.alvo) {
        this.tEstado = 0;
        this.alvo = Math.random() < 0.35 ? null : { x: this.x + (Math.random() - 0.5) * T * 8, y: this.y + (Math.random() - 0.5) * T * 8 };
      }
      if (this.alvo) [dirX, dirY] = rumo(this, this.alvo);
    } else if (this.estado === 'investigar') {
      if (!this.alvo || Math.hypot(this.alvo.x - this.x, this.alvo.y - this.y) < T * 0.6 || this.tEstado > 12) { this.mudar('vagar'); this.alvo = null; }
      else [dirX, dirY] = this.caminho(campo, this.alvo, jogo);
    } else if (this.estado === 'perseguir' || this.estado === 'atacar') {
      const alvo = this.alvoEnt && !this.alvoEnt.morto ? this.alvoEnt : j;
      const d = Math.hypot(alvo.x - this.x, alvo.y - this.y);
      const alcance = this.def.alcance * T + this.raio + alvo.raio * 0.5;
      // repelido por incenso ou chão consagrado
      const rep = jogo.repelir?.(this);
      if (rep) { [dirX, dirY] = rep; vel *= 0.8; this.preparo = 0; }
      else if (d < alcance || this.preparo > 0) {
        this.mudar('atacar');
        this.angulo = Math.atan2(alvo.y - this.y, alvo.x - this.x);
        if (this.preparo > 0) {
          this.preparo -= dt;
          if (this.preparo <= 0) {
            if (d < alcance * 1.25) { if (alvo.recruta) alvo.ferir(jogo, this.def.dano * (0.85 + Math.random() * 0.3)); else jogo.combate.morder(this); }
            this.recarga = this.def.cadencia;
          }
        } else if (this.recarga <= 0) this.preparo = 0.38;
        vel = 0;
      } else {
        this.mudar('perseguir');
        [dirX, dirY] = alvo === j ? this.caminho(campo, j, jogo) : rumo(this, alvo);
      }
    }
    // repelido também quando vaga/investiga
    if (this.estado !== 'perseguir' && this.estado !== 'atacar') { const rep = jogo.repelir?.(this); if (rep) [dirX, dirY] = rep; }

    // anda
    this.movendo = !!(dirX || dirY) && vel > 0;
    if (this.movendo) {
      const x0 = this.x, y0 = this.y;
      let bateu = moverComColisao(mundo, this, dirX * vel * T * dt, dirY * vel * T * dt);
      // solo sagrado: não pisam (param no adro, rosnando)
      if (!this.chefe && jogo.horda.ehSagrado(this.tx, this.ty) && !jogo.horda.ehSagrado(Math.floor(x0 / T), Math.floor(y0 / T))) {
        this.x = x0; this.y = y0; bateu = false;
        if (this.estado === 'perseguir' && Math.random() < dt * 0.3) som.tocar('rosnado', { dist: this.distJog(jogo) });
      }
      const andou = Math.hypot(this.x - x0, this.y - y0);
      this.distPassos += andou;
      // pegadas (Ler Rastros)
      this.distPegada = (this.distPegada ?? 0) + andou;
      if (this.distPegada > T * 0.7) { this.distPegada = 0; this.ladoPegada = !this.ladoPegada; jogo.horda.pegada(this); }
      this.angulo = Math.atan2(dirY, dirX);
      // preso (canto, árvore): desvia um pouco; porta fechada no caminho: arromba
      if (bateu && andou < vel * T * dt * 0.3) {
        this.preso = (this.preso ?? 0) + dt;
        if (this.preso > 0.5) { this.desviando = 0.6; this.desvioAng = (Math.random() < 0.5 ? 1 : -1) * 80 * GRAU; this.preso = 0; }
        if (this.estado === 'perseguir' || this.estado === 'investigar') jogo.horda.arrombar(this, dirX, dirY, dt);
      } else this.preso = 0;
    }
  }

  // direção pelo campo de distância (ou direta, fora dele)
  caminho(campo, alvo, jogo) {
    if (this.desviando > 0) {
      this.desviando -= 0.2;
      const a = Math.atan2(alvo.y - this.y, alvo.x - this.x) + this.desvioAng;
      return [Math.cos(a), Math.sin(a)];
    }
    if (campo && alvo === jogo.jogador) {
      const prox = campo.proximo(this.tx, this.ty);
      if (prox) {
        // perto do alvo e com linha livre: vai direto (mais natural)
        if (Math.hypot(alvo.x - this.x, alvo.y - this.y) < T * 2.5) return rumo(this, alvo);
        return rumo(this, { x: (prox[0] + 0.5) * T, y: (prox[1] + 0.5) * T });
      }
    }
    return rumo(this, alvo);
  }

  gritar(jogo) {
    this.tGrito = this.def.grito.recarga;
    som.tocar('grito', { dist: this.distJog(jogo) });
    jogo.hud.avisar('Um grito rasga o ar: os mortos vêm!', 'perigo');
    for (const n of jogo.horda.lista) {
      if (n === this || n.morto) continue;
      if (Math.hypot(n.x - this.x, n.y - this.y) < this.def.grito.raio * T) {
        n.alvo = { x: jogo.jogador.x, y: jogo.jogador.y };
        if (n.estado === 'escondido') n.mudar('investigar');
        if (n.estado === 'vagar') n.mudar('investigar');
      }
    }
  }

  // Leva um golpe. opts: { ang, empurrao (tiles), atord (s), bento, fonte }
  ferir(jogo, dano, opts = {}) {
    if (this.morto || this.caido > 0) return false;
    this.vida -= dano;
    this.piscar = 0.12;
    this.atord = Math.max(this.atord, (opts.atord ?? 0.25) / (this.def.peso > 2 ? 2 : 1));
    this.preparo = 0;
    if (opts.empurrao) {
      const f = opts.empurrao * T * 7 / this.def.peso;
      this.vx += Math.cos(opts.ang) * f; this.vy += Math.sin(opts.ang) * f;
    }
    if (this.estado === 'escondido' || this.estado === 'vagar' || this.estado === 'investigar') { this.mudar('perseguir'); this.marcarVisto(jogo); }
    if (this.vida <= 0) {
      // o Arauto só cai de vez com fé (água benta, arma benta ou o nó Exorcista)
      if (this.def.levanta && !opts.bento && !jogo.habilidades.tem('exorcista')) {
        this.caido = this.def.levanta; this.vida = 0;
        this.ladoQueda = Math.cos(opts.ang ?? 0) >= 0 ? Math.PI / 2 : -Math.PI / 2;
        som.tocar('queda', { dist: this.distJog(jogo) });
        jogo.hud.avisar('O Arauto caiu, mas ainda se mexe. Água benta ou oração, rápido! (E)', 'perigo');
        return 'caiu';
      }
      this.morto = true; this.somir = 12;
      this.ladoQueda = Math.cos(opts.ang ?? 0) >= 0 ? Math.PI / 2 : -Math.PI / 2;
      jogo.combate.aoMorrer(this, opts);
      return 'morreu';
    }
    return true;
  }

  marcarVisto(jogo) {
    if (this.viu) return;
    this.viu = true;
    jogo.anotarBestiario?.('encontro', this.tipo);
  }

  distJog(jogo) { return Math.hypot(jogo.jogador.x - this.x, jogo.jogador.y - this.y) / T; }

  // ---------- desenho ----------
  desenhar(ctx, assets, x, y) {
    const s = assets.get(this.def.sprite);
    const e = assets.escalaArte;
    if (this.caido > 0 || this.morto) return this.desenharCaido(ctx, assets, s, x, y);
    ctx.save();
    if (this.estado === 'escondido') ctx.globalAlpha = 0.55;
    // inclina para a frente na preparação do bote
    const bote = this.preparo > 0 ? 2 : 0;
    const ox = Math.cos(this.angulo) * bote, oy = Math.sin(this.angulo) * bote * 0.5;
    if (s.imagens && s.folha) {
      const [qw, qh] = s.folha.quadro, [pxp, pyp] = s.folha.pes;
      const dir = direcaoDoAngulo(this.angulo);
      const passo = this.movendo ? [1, 0, 2, 0][Math.floor(this.distPassos / (T * 0.4)) % 4] : 0;
      const idx = dir * (s.folha.quadrosPorDirecao ?? 3) + passo;
      const [sx, sy] = this.def.escala ?? [1, 1];
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath(); ctx.ellipse(x, y, 7 * sx * e, 2.5 * e, 0, 0, Math.PI * 2); ctx.fill();
      const fonte = this.piscar > 0 ? s.brancas[0] : s.imagens[0];
      ctx.translate(Math.round(x + ox), Math.round(y + oy));
      ctx.scale(sx, sy);
      ctx.drawImage(fonte, idx * qw, 0, qw, qh, -pxp * e, -pyp * e, qw * e, qh * e);
      if (this.tipo === 'arauto') {   // brilho pálido do rito
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.18 + Math.sin(performance.now() / 300) * 0.06;
        ctx.drawImage(s.brancas[0], idx * qw, 0, qw, qh, -pxp * e, -pyp * e, qw * e, qh * e);
      }
    } else {
      assets.desenharPersonagem(ctx, this.def.sprite, x, y, T * 0.9, { direcao: direcaoDoAngulo(this.angulo), piscar: this.piscar > 0 });
    }
    ctx.restore();
    // barra de vida discreta só no arauto e no cavaleiro feridos (sem números)
    if ((this.tipo === 'arauto' || this.tipo === 'cavaleiro') && this.vida < this.vidaMax) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(Math.round(x - 8), Math.round(y - 30), 16, 2);
      ctx.fillStyle = '#9a2a20'; ctx.fillRect(Math.round(x - 8), Math.round(y - 30), Math.round(16 * this.vida / this.vidaMax), 2);
    }
  }

  desenharCaido(ctx, assets, s, x, y) {
    if (!s.imagens || !s.folha) return;
    const [qw, qh] = s.folha.quadro, [pxp, pyp] = s.folha.pes;
    ctx.save();
    ctx.globalAlpha = this.morto ? Math.min(1, this.somir ?? 1) : 1;
    ctx.translate(Math.round(x), Math.round(y - 3));
    ctx.rotate(this.ladoQueda ?? Math.PI / 2);
    ctx.drawImage(s.imagens[0], 0, 0, qw, qh, -pxp, -pyp + 6, qw, qh);
    ctx.restore();
    if (this.caido > 0) {   // fumaça pálida: ainda não acabou
      ctx.fillStyle = `rgba(220,210,255,${0.25 + Math.sin(performance.now() / 200) * 0.1})`;
      ctx.fillRect(Math.round(x - 1), Math.round(y - 10 - (performance.now() / 90) % 8), 2, 2);
    }
  }
}

// ---------- utilidades ----------
export function difAng(a, b) { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
function rumo(de, para) {
  const dx = para.x - de.x, dy = para.y - de.y, l = Math.hypot(dx, dy);
  return l < 1 ? [0, 0] : [dx / l, dy / l];
}

// O que tapa a vista: paredes, portas fechadas, muralhas, paredões
export function tapaVista(mundo, tx, ty) {
  const o = mundo.getObj(tx, ty);
  if (o && (DEF_OBJ[o].parede || o === OBJ.PORTA_FECHADA || o === OBJ.MURALHA)) return true;
  return false;
}
export function linhaLivre(mundo, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / (T * 0.5));
  for (let i = 1; i < n; i++) {
    const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
    if (tapaVista(mundo, Math.floor(x / T), Math.floor(y / T))) return false;
  }
  return true;
}

// Dá para andar? (portas fechadas contam: dá para arrombar)
export function passavel(mundo, tx, ty) {
  if (!mundo.dentro(tx, ty)) return false;
  if (mundo.defChao(tx, ty).solido || mundo.ehBorda(tx, ty)) return false;
  const o = mundo.getObj(tx, ty);
  if (!o) return true;
  if (o === OBJ.PORTA_FECHADA) return true;
  const c = DEF_OBJ[o].colisor;
  return !c || c.tipo !== 'caixa';
}

// ---------- campo de distância (BFS a partir do jogador) ----------
export class CampoDistancia {
  constructor(raio = 26) {
    this.R = raio; this.L = raio * 2 + 1;
    this.dist = new Int16Array(this.L * this.L);
    this.ox = 0; this.oy = 0; this.valido = false;
  }
  refazer(mundo, tx, ty) {
    const { R, L, dist } = this;
    this.ox = tx - R; this.oy = ty - R;
    dist.fill(-1);
    const fila = new Int32Array(L * L);
    let ini = 0, fim = 0;
    const i0 = R * L + R;
    dist[i0] = 0; fila[fim++] = i0;
    while (ini < fim) {
      const i = fila[ini++], cx = i % L, cy = (i / L) | 0, dv = dist[i];
      for (let k = 0; k < 8; k++) {
        const nx = cx + VIZ[k][0], ny = cy + VIZ[k][1];
        if (nx < 0 || ny < 0 || nx >= L || ny >= L) continue;
        const ni = ny * L + nx;
        if (dist[ni] !== -1) continue;
        const wx = nx + this.ox, wy = ny + this.oy;
        if (!passavel(mundo, wx, wy)) continue;
        if (k >= 4 && (!passavel(mundo, cx + this.ox + VIZ[k][0], cy + this.oy) || !passavel(mundo, cx + this.ox, cy + this.oy + VIZ[k][1]))) continue;  // sem cortar canto
        dist[ni] = dv + 1; fila[fim++] = ni;
      }
    }
    this.valido = true;
  }
  em(tx, ty) {
    const x = tx - this.ox, y = ty - this.oy;
    if (x < 0 || y < 0 || x >= this.L || y >= this.L) return -1;
    return this.dist[y * this.L + x];
  }
  // vizinho com menor distância
  proximo(tx, ty) {
    const d0 = this.em(tx, ty);
    if (d0 < 0) return null;
    let melhor = null, md = d0;
    for (const [dx, dy] of VIZ) {
      const d = this.em(tx + dx, ty + dy);
      if (d >= 0 && d < md) { md = d; melhor = [tx + dx, ty + dy]; }
    }
    return melhor;
  }
}
const VIZ = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
