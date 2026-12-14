// =====================================================================
// HORDA: quem nasce, onde, quantos e quando some.
// - Densidade pelo lugar: cidades caídas e ruínas fervilham; aldeias e
//   castelos têm alguns; o Burgo e o solo sagrado não têm nenhum.
//   À noite tudo fica mais cheio (×1,8).
// - Nascem fora da tela (22 a 30 tiles) e somem longe (> 38 tiles).
// - Noturnos de dia nascem já escondidos na sombra (dentro de casas ou
//   junto de árvores) e esperam.
// - O Cavaleiro do Cavalo Morto espera no pátio do Castelo de Valdemonte
//   e volta 3 dias depois de cair.
// - Portas fechadas seguram os mortos até serem arrombadas.
// - Incenso e chão consagrado empurram os mortos para fora do círculo.
// =====================================================================
import { CONFIG } from '../config.js';
import { OBJ, DEF_OBJ } from '../mundo/tiles.js';
import { Necrotico, CampoDistancia, passavel } from './necroticos.js';
import { CavaleiroMontado, ERRANTES } from './chefe.js';
import { zonaEm } from './regras.js';
import { ehNoite, horaDoJogo } from './ciclo.js';
import { som } from '../nucleo/som.js';

const T = CONFIG.TILE;
const MAX = 26;
const SAGRADO = new Set(['capela', 'igreja', 'mosteiro']);

export class Horda {
  constructor(jogo) {
    this.jogo = jogo;
    this.lista = [];
    this.campo = new CampoDistancia(26);
    this.tCampo = 0; this.ultimoTile = -1;
    this.tNascer = 2;
    this.portas = new Map();      // tile -> golpes recebidos
    this.chefe = null;
    this.chefeVoltaEm = 0;        // jogo.tempo em que o chefe volta (0 = já está)
    this.errante = null;          // cavaleiro errante vagando pelo mapa (um por vez)
    this.errantesMortos = 0;      // cada um derrotado deixa o próximo mais forte
    this.erranteEm = 120;         // jogo.tempo do próximo (depois que o sinete foi ganho)
    this.circulos = [];           // { x, y, r, ate, tipo: 'incenso' | 'consagrado' }
    this.pegadas = [];            // { x, y, ang, t, lado } — só aparecem com Ler Rastros
    this.tRastro = 0;
    this.lugarChefe = jogo.mundo.lugares.find((l) => l.nome === 'Castelo de Valdemonte');
    // solo sagrado: capelas, igrejas e o mosteiro (com uma margem de 1 tile, o adro)
    const m = jogo.mundo;
    this.sagrado = new Uint8Array(m.largura * m.altura);
    for (const l of m.lugares) {
      if (!SAGRADO.has(l.tipo)) continue;
      for (let ty = l.y - 1; ty <= l.y + l.h; ty++) for (let tx = l.x - 1; tx <= l.x + l.w; tx++) if (m.dentro(tx, ty)) this.sagrado[ty * m.largura + tx] = 1;
    }
  }

  ehSagrado(tx, ty) { const m = this.jogo.mundo; return m.dentro(tx, ty) && this.sagrado[ty * m.largura + tx] === 1; }

  get vivos() { return this.lista.filter((n) => !n.morto); }

  // ---------- densidade ----------
  densidadeEm(tx, ty, noite) {
    const m = this.jogo.mundo;
    const l = m.lugarEm(tx, ty);
    let d;
    if (l) {
      if (l.tipo === 'cidade' || SAGRADO.has(l.tipo)) return 0;
      d = { cidade_caida: 3, ruina: 2.6, castelo: l === this.lugarChefe ? 1.6 : 0.8, aldeia: 1.1, vila: 0.9, fazenda: 0.9, torre: 0.6, oasis: 0.5 }[l.tipo] ?? 0.8;
    } else {
      const b = m.getBioma(tx, ty)?.tipo;
      d = { pantano: 1.3, floresta: 0.9, planicie: 0.7, colinas: 0.6, deserto: 0.35, montanha: 0.3, planalto: 0.5, desfiladeiro: 0.6, costa: 0.6 }[b] ?? 0.6;
    }
    return d * (noite ? 1.8 : 1) * this.graca();
  }
  // trégua dos primeiros dias: os 2 primeiros dias têm menos necróticos (e mordem mais fraco, ver combate)
  graca() { return (this.jogo.diasVividos ?? 0) < 2 ? 0.65 : 1; }

  sortearTipo(tx, ty, noite) {
    const m = this.jogo.mundo, l = m.lugarEm(tx, ty), b = m.getBioma(tx, ty)?.tipo;
    const pesos = { comum: 70, noturno: noite ? 22 : 9, inchado: b === 'pantano' ? 35 : 7, cavaleiro: l?.tipo === 'castelo' ? 25 : 2, arauto: l?.tipo === 'cidade_caida' ? 12 : l?.tipo === 'ruina' ? 6 : noite ? 1.5 : 0.5 };
    let r = Math.random() * Object.values(pesos).reduce((a, b2) => a + b2, 0);
    for (const [t, p] of Object.entries(pesos)) { r -= p; if (r <= 0) return t; }
    return 'comum';
  }

  // lugar sombreado para o noturno de dia: dentro de casa ou junto de árvore
  ehSombra(tx, ty) {
    const m = this.jogo.mundo;
    if (m.predioEm(tx, ty)) return true;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const o = m.getObj(tx + dx, ty + dy);
      if (o && DEF_OBJ[o].alto) return true;
    }
    return false;
  }

  // ---------- tick ----------
  atualizar(dt) {
    const jogo = this.jogo, j = jogo.jogador, m = jogo.mundo;
    const h = horaDoJogo(jogo.tempo), noite = ehNoite(h);

    // campo de distância: refeito quando o jogador muda de tile (no máx. 3x/s)
    this.tCampo -= dt;
    const tj = j.ty * m.largura + j.tx;
    if (tj !== this.ultimoTile && this.tCampo <= 0 && this.lista.some((n) => n.estado === 'perseguir' || n.estado === 'investigar')) {
      this.campo.refazer(m, j.tx, j.ty); this.ultimoTile = tj; this.tCampo = 0.33;
    }

    // nascer
    this.tNascer -= dt;
    if (this.tNascer <= 0) {
      this.tNascer = 1.2;
      const alvo = Math.min(MAX, Math.round(this.densidadeEm(j.tx, j.ty, noite) * 7 + 1));
      const vivos = this.lista.filter((n) => !n.morto && !n.chefe).length;
      if (vivos < alvo) this.nascerGrupo(noite);
    }

    // chefe
    this.cuidarDoChefe();
    this.cuidarDosErrantes();

    // círculos (incenso, consagrado)
    this.circulos = this.circulos.filter((c) => c.ate > jogo.tempo);

    for (const n of this.lista) n.atualizar(dt, jogo, this.campo, h);
    this.armadilhas(dt);
    this.atualizarRastros(dt);
    this.separar();

    // limpa mortos que já sumiram e quem ficou longe demais
    this.lista = this.lista.filter((n) => {
      if (n.morto) { n.somir -= dt; return n.somir > 0; }
      if (n.chefe) return true;
      return Math.hypot(n.x - j.x, n.y - j.y) < 38 * T || n.caido > 0;
    });
  }

  nascerGrupo(noite) {
    const jogo = this.jogo, j = jogo.jogador, m = jogo.mundo;
    for (let tent = 0; tent < 12; tent++) {
      const a = Math.random() * Math.PI * 2, r = 22 + Math.random() * 8;
      const tx = Math.floor(j.tx + Math.cos(a) * r), ty = Math.floor(j.ty + Math.sin(a) * r);
      if (!passavel(m, tx, ty) || m.getObj(tx, ty) || this.ehSagrado(tx, ty)) continue;
      const dens = this.densidadeEm(tx, ty, noite);
      if (dens <= 0 || Math.random() > dens / 3) continue;
      const tipo = this.sortearTipo(tx, ty, noite);
      // noturno de dia só nasce na sombra, escondido
      if (tipo === 'noturno' && !noite) {
        if (!this.ehSombra(tx, ty)) continue;
        const n = new Necrotico('noturno', (tx + 0.5) * T, (ty + 0.5) * T); n.estado = 'escondido';
        this.lista.push(n); return;
      }
      if (!noite && m.predioEm(tx, ty) && tipo !== 'comum') continue;
      const tam = tipo === 'comum' ? 1 + Math.floor(Math.random() * 3) : 1;
      for (let k = 0; k < tam; k++) {
        const ox = (Math.random() - 0.5) * T * 2, oy = (Math.random() - 0.5) * T * 2;
        if (!passavel(m, Math.floor(((tx + 0.5) * T + ox) / T), Math.floor(((ty + 0.5) * T + oy) / T))) continue;
        this.lista.push(new Necrotico(tipo, (tx + 0.5) * T + ox, (ty + 0.5) * T + oy));
      }
      return;
    }
  }

  cuidarDoChefe() {
    const jogo = this.jogo, j = jogo.jogador, L = this.lugarChefe;
    if (!L) return;
    const cx = (L.x + L.w / 2) * T, cy = (L.y + L.h / 2 + 1) * T;
    const d = Math.hypot(j.x - cx, j.y - cy) / T;
    if (!this.chefe && d < 34 && jogo.tempo >= this.chefeVoltaEm) {
      this.chefe = new CavaleiroMontado(cx, cy);
      this.lista.push(this.chefe);
      // a guarda dele
      for (const [ox, oy] of [[-4, 3], [4, 3], [0, -5]]) this.lista.push(new Necrotico('cavaleiro', cx + ox * T, cy + oy * T));
    }
    if (this.chefe && !this.chefe.morto && d > 60) {      // foi embora: o chefe volta ao começo
      this.lista = this.lista.filter((n) => n !== this.chefe); this.chefe = null;
    }
    if (this.chefe?.morto && this.chefe.somir <= 0) this.chefe = null;
  }

  // ---------- armadilhas (estacas) ----------
  armadilhas(dt) {
    const jogo = this.jogo, m = jogo.mundo;
    this.golpesEstaca ??= new Map();
    for (const n of this.lista) {
      if (n.morto || n.chefe || n.caido > 0) continue;
      n.tEstaca = Math.max(0, (n.tEstaca ?? 0) - dt);
      if (n.tEstaca > 0 || m.getObj(n.tx, n.ty) !== OBJ.ESTACAS) continue;
      n.tEstaca = 2;
      n.ferir(jogo, 18 + 4 * jogo.habilidades.nivel('armadilhas'), { ang: n.angulo + Math.PI, atord: 1.2, fonte: 'armadilha' });
      som.tocar('acerto', { dist: n.distJog(jogo) }); som.tocar('sino', { dist: n.distJog(jogo), vol: 0.6 });   // o sino amarrado denuncia
      for (const a of jogo.habilidades.registrar('armadilha')) jogo.hud.avisar(a);
      const k = n.ty * m.largura + n.tx, g = (this.golpesEstaca.get(k) ?? 0) + 1;
      if (g >= 6) { m.setObj(n.tx, n.ty, OBJ.NADA); m.construido.delete(k); this.golpesEstaca.delete(k); } else this.golpesEstaca.set(k, g);
    }
  }

  // ---------- Ler Rastros ----------
  pegada(n) {
    if (n.chefe || !this.jogo.habilidades.tem('ler_rastros')) return;
    const a = n.angulo + Math.PI / 2, lado = n.ladoPegada ? 1.5 : -1.5;
    this.pegadas.push({ x: n.x + Math.cos(a) * lado, y: n.y + Math.sin(a) * lado, ang: n.angulo, t: this.jogo.tempo });
    if (this.pegadas.length > 500) this.pegadas.splice(0, 100);
  }
  atualizarRastros(dt) {
    const jogo = this.jogo, hab = jogo.habilidades;
    if (!hab.tem('ler_rastros')) { this.pegadas.length = 0; return; }
    const vida = hab.nivel('ler_rastros') >= 2 ? 90 : 45;
    this.pegadas = this.pegadas.filter((p) => jogo.tempo - p.t < vida);
    // andar sobre pegadas frescas conta para o nó
    this.tRastro -= dt;
    if (this.tRastro <= 0 && jogo.jogador.movendo) {
      const j = jogo.jogador;
      if (this.pegadas.some((p) => jogo.tempo - p.t < 20 && Math.abs(p.x - j.x) < T && Math.abs(p.y - j.y) < T)) {
        this.tRastro = 8; for (const a of hab.registrar('rastro')) jogo.hud.avisar(a);
      }
    }
  }
  entidadeRastros() {
    const jogo = this.jogo, vida = jogo.habilidades.nivel('ler_rastros') >= 2 ? 90 : 45;
    return { x: 0, y: -1e7 + 1, desenhar: (ctx) => {
      if (!this.pegadas.length) return;
      ctx.fillStyle = '#1d140c';
      for (const p of this.pegadas) {
        ctx.globalAlpha = 0.55 * (1 - (jogo.tempo - p.t) / vida);
        const cx = Math.cos(p.ang), cy = Math.sin(p.ang);
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
        ctx.fillRect(Math.round(p.x + cx * 1.5), Math.round(p.y + cy * 1.5), 1, 1);
      }
      ctx.globalAlpha = 1;
    } };
  }

  // corpos não se sobrepõem
  separar() {
    const L = this.lista;
    for (let i = 0; i < L.length; i++) {
      const a = L[i]; if (a.morto || a.caido > 0) continue;
      for (let k = i + 1; k < L.length; k++) {
        const b = L[k]; if (b.morto || b.caido > 0) continue;
        const dx = b.x - a.x, dy = b.y - a.y, min = a.raio + b.raio;
        if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d >= min) continue;
        const emp = (min - d) / 2, ux = dx / d, uy = dy / d;
        const pa = a.chefe ? 0 : 1, pb = b.chefe ? 0 : 1;
        a.x -= ux * emp * pa; a.y -= uy * emp * pa; b.x += ux * emp * pb; b.y += uy * emp * pb;
      }
    }
  }

  // ---------- portas ----------
  arrombar(n, dx, dy, dt) {
    const m = this.jogo.mundo;
    const tx = Math.floor((n.x + dx * T * 0.7) / T), ty = Math.floor((n.y + dy * T * 0.7) / T);
    if (m.getObj(tx, ty) !== OBJ.PORTA_FECHADA) return;
    n.tPorta = (n.tPorta ?? 0) + dt;
    if (n.tPorta < 1.1) return;
    n.tPorta = 0;
    const k = ty * m.largura + tx;
    // porta da sua base com Fortificar aguenta mais
    const daBase = this.jogo.base && m.predioEm(tx, ty) === this.jogo.base.predio;
    const forca = (n.tipo === 'cavaleiro' || n.tipo === 'inchado' ? 2 : 1) * (daBase ? 1 - 0.3 * this.jogo.habilidades.nivel('fortificar') : 1);
    const golpes = (this.portas.get(k) ?? 0) + forca;
    this.portas.set(k, golpes);
    const d = n.distJog(this.jogo);
    if (golpes >= 8) {
      m.setObj(tx, ty, OBJ.PORTA_ABERTA); this.portas.delete(k);
      if (daBase) this.jogo.brechaNaBase = true;
      som.tocar('porta_quebra', { dist: d });
      if (d < 14) this.jogo.hud.avisar('Arrombaram uma porta!', 'perigo');
    } else som.tocar('porta', { dist: d });
  }

  // ---------- incenso e chão consagrado ----------
  // devolve a direção para fugir do círculo, ou null
  repelir(n) {
    if (n.chefe) return null;
    if (this.ehSagrado(n.tx, n.ty)) {   // caiu dentro do solo sagrado: sai pelo caminho mais curto
      const m = this.jogo.mundo;
      for (let r = 1; r < 12; r++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const tx = n.tx + dx * r, ty = n.ty + dy * r;
        if (!this.ehSagrado(tx, ty) && passavel(m, tx, ty)) { const l = Math.hypot(dx, dy); return [dx / l, dy / l]; }
      }
    }
    for (const c of this.circulos) {
      const dx = n.x - c.x, dy = n.y - c.y, d = Math.hypot(dx, dy);
      if (d < c.r + T * 0.5) return d < 1 ? [1, 0] : [dx / d, dy / d];
    }
    return null;
  }

  // ---------- save ----------
  // Cavaleiros errantes: depois do primeiro sinete, um de cada vez aparece
  // bem longe (90–150 tiles, ~135–225 m), fora do Burgo e do solo sagrado, e
  // espera parado lá: o jogador tem que explorar o mapa para achá-lo. Não some
  // por distância. O próximo só vem uns 15 min depois de derrotado (10 após o rito).
  cuidarDosErrantes() {
    const jogo = this.jogo, j = jogo.jogador;
    if (!jogo.sineteGanho) return;
    const e = this.errante;
    if (e) {
      if (e.morto) { if ((e.somir ?? 0) <= 0) this.errante = null; return; }
      return;
    }
    if (jogo.tempo < this.erranteEm) return;
    const m = jogo.mundo;
    for (let tent = 0; tent < 80; tent++) {
      const rMin = tent < 50 ? 90 : 65;   // mapa estreito: se não couber, aceita um pouco mais perto
      const a = Math.random() * Math.PI * 2, r = rMin + Math.random() * 60;
      const tx = Math.floor(j.x / T + Math.cos(a) * r), ty = Math.floor(j.y / T + Math.sin(a) * r);
      if (tx < 6 || ty < 6 || tx >= m.largura - 6 || ty >= m.altura - 6) continue;
      if (!passavel(m, tx, ty) || m.getObj(tx, ty) || m.predioEm?.(tx, ty) || zonaEm(m, tx, ty)) continue;
      const ids = Object.keys(ERRANTES), v = ids[Math.floor(Math.random() * ids.length)];
      const c = new CavaleiroMontado((tx + 0.5) * T, (ty + 0.5) * T, v, this.errantesMortos);
      this.errante = c; this.lista.push(c);
      som.tocar('relincho', { dist: 20, vol: 0.8 });
      jogo.hud.avisar(`Um galope ecoa ao longe: o ${ERRANTES[v].nome} vaga pela região (marca vermelha no mapa).`, 'perigo');
      return;
    }
    this.erranteEm = jogo.tempo + 30;   // não achou lugar: tenta de novo daqui a pouco
  }

  // chamado pelo combate quando um errante cai
  erranteCaiu() {
    const jogo = this.jogo;
    this.errantesMortos++;
    this.erranteEm = jogo.tempo + (jogo.ritoQuebrado ? 600 : 900);
  }

  paraSalvar() { return { chefeVoltaEm: this.chefeVoltaEm, errantesMortos: this.errantesMortos, erranteEm: this.erranteEm }; }
  carregar(d) { if (d) { this.chefeVoltaEm = d.chefeVoltaEm ?? 0; this.errantesMortos = d.errantesMortos ?? 0; this.erranteEm = d.erranteEm ?? 120; } }
}

export { horaDoJogo };
