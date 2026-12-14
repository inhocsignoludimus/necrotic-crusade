// =====================================================================
// COMBATE
// - Corpo a corpo: na janela do golpe (pose.golpeAtivo) cada necrótico
//   dentro do alcance e do arco da arma leva um acerto, uma vez por golpe.
//   Acerto = parada rápida, tremor, sangue escuro, empurrão e atordoar.
// - Arco e besta: projéteis de verdade, gastam flechas/virotes; quase
//   sempre dá para recolher a munição do chão depois.
// - Água benta atirada: queima os mortos em volta e acaba com o Arauto.
// - Dano no sobrevivente: escudo de frente bloqueia parte, armadura tira
//   uma fração, mordida pode fazer sangrar ou adoecer.
// - Miasma do Inchado: nuvem que adoece quem ficar dentro.
// Nada de números na tela: o jogador sente pelo som, pelo tremor e pelo
// estado do corpo.
// =====================================================================
import { CONFIG } from '../config.js';
import { ARMAS } from './armas.js';
import { EVENTO_ACERTO } from './habilidades.js';
import { difAng, fatorArmadura } from './necroticos.js';
import { resumoEquip } from './armaduras.js';
import { sortearLendario, CHANCE_LENDARIO } from './lendarios.js';
import { DURACAO_DIA } from './ciclo.js';
import { som } from '../nucleo/som.js';

const T = CONFIG.TILE;
const GRAU = Math.PI / 180;
const MUNICAO = { flecha: 'flechas', virote: 'virotes' };
const PECAS_SET = ['peitoral_valdemonte', 'elmo_valdemonte', 'manoplas_valdemonte', 'grevas_valdemonte'];


// experiência por necrótico abatido (chefes à parte)
const XP_ABATE = { comum: 6, noturno: 10, inchado: 10, arauto: 22, cavaleiro: 30 };

export class Combate {
  constructor(jogo) {
    this.jogo = jogo;
    this.projeteis = [];
    this.particulas = [];
    this.manchas = [];
    this.nuvens = [];
    this.atingidos = new Set();
    this.recargaDisparo = 0;
    this.bencaoAte = 0;           // arma benta até (jogo.tempo)
    this.tAviso = 0;
    this.tPerto = 0; this.tAgachado = 0;
  }

  get armaBenta() { return this.jogo.tempo < this.bencaoAte; }

  atualizar(dt) {
    const jogo = this.jogo, j = jogo.jogador, hab = jogo.habilidades;
    this.recargaDisparo = Math.max(0, this.recargaDisparo - dt);
    this.tAviso = Math.max(0, this.tAviso - dt);
    const arma = j.defArma;

    // começo de um golpe: nova lista de atingidos, fôlego e som
    if (j.eventos.includes('golpe')) {
      this.atingidos.clear();
      jogo.sobrevivencia.folego = Math.max(0, jogo.sobrevivencia.folego - 5 * (hab.tem('maos_calejadas') ? 0.6 : 1) * (jogo.equipResumo?.folego ?? 1) * (arma.vigor ?? 1));
      som.tocar('golpe');
    }
    if (j.pose.golpeAtivo) this.acertarCorpoACorpo(j, arma);

    // arco e besta
    if (arma.tipo !== 'corpo' && !j.bloquearAtaque && !jogo.sobrevivencia.morto) {
      const quer = jogo.entrada.mouse.esq || jogo.entrada.toque?.atacar;
      if (quer && this.recargaDisparo <= 0) this.disparar(j, arma);
    }

    this.atualizarProjeteis(dt);
    this.atualizarEfeitos(dt);

    // eventos de habilidade por presença
    const perto = jogo.horda.lista.filter((n) => !n.morto && !n.caido && Math.hypot(n.x - j.x, n.y - j.y) < 3 * T).length;
    this.cercado = perto;
    if (perto) { this.tPerto += dt; if (this.tPerto > 10) { this.tPerto = 0; this.avisar(hab.registrar('necrotico_perto')); } }
    if (j.agachado && jogo.horda.lista.some((n) => !n.morto && n.estado !== 'perseguir' && Math.hypot(n.x - j.x, n.y - j.y) < 8 * T)) {
      this.tAgachado += dt; if (this.tAgachado > 5) { this.tAgachado = 0; this.avisar(hab.registrar('agachado')); }
    }
  }

  avisar(lista) { for (const a of lista ?? []) this.jogo.hud.avisar(a); }

  // necróticos e animais de caça (golpes e flechas acertam os dois)
  alvos() { const f = this.jogo.fauna?.lista; return f?.length ? [...this.jogo.horda.lista, ...f] : this.jogo.horda.lista; }

  // ---------- corpo a corpo ----------
  acertarCorpoACorpo(j, arma) {
    const jogo = this.jogo, hab = jogo.habilidades;
    const meio = Math.max(arma.arco ?? 90, 50) / 2 * GRAU + 12 * GRAU;
    let acertou = 0;
    for (const n of this.alvos()) {
      if (n.morto || n.caido > 0 || this.atingidos.has(n)) continue;
      const dx = n.x - j.x, dy = n.y - j.y, d = Math.hypot(dx, dy);
      if (d > arma.alcance * T + n.raio + T * 0.35) continue;
      const ang = Math.atan2(dy, dx);
      if (d > n.raio + T * 0.4 && Math.abs(difAng(ang, j.angulo)) > meio) continue;
      this.atingidos.add(n);
      acertou++;
      const evento = EVENTO_ACERTO[j.arma] ?? EVENTO_ACERTO[arma.base];
      const no = { acerto_lamina: 'laminas', acerto_impacto: 'impacto', acerto_haste: 'haste' }[evento];
      let dano = arma.dano * (0.9 + Math.random() * 0.2) * (1 + 0.12 * (no ? hab.nivel(no) : 0)) * hab.bonusNivel;
      // só a Bênção da Arma dobra o dano; arma/set lendário "benta" apenas conta como bento
      const bento = this.armaBenta || !!arma.benta || !!jogo.equipResumo?.bento;
      if (this.armaBenta) dano *= 2;
      dano *= jogo.equipResumo?.danoMult ?? 1;
      if (jogo.tempo < (jogo.afiadaAte ?? 0)) dano *= 1.15;   // afiada na pedra (Afiar e Reparar)
      const fa = n.def.armadura ? fatorArmadura(arma, j.arma) : 1;
      // golpe no crânio: comuns e noturnos caem de uma vez
      let cranio = false;
      if ((n.tipo === 'comum' || n.tipo === 'noturno') && Math.random() < 0.05 * hab.nivel('golpe_cranio') + (evento === 'acerto_impacto' ? 0.04 : 0)) { dano = 999; cranio = true; }
      const emp = arma.empurrao * (arma.estocada ? 1 + 0.25 * hab.nivel('haste') : 1);
      const atord = 0.25 + (evento === 'acerto_impacto' ? 0.12 * hab.nivel('impacto') : 0) + (arma.atordExtra ?? 0);
      const opts = { ang, empurrao: emp, atord, bento, estocada: !!arma.estocada, fatorArmadura: fa, fonte: 'golpe' };
      const r = n.chefe ? n.ferir(jogo, dano, opts) : n.ferir(jogo, dano * fa, opts);
      this.sangue(n.x, n.y - T * 0.6, ang, cranio ? 14 : 7, n.chefe && n.fase === 1 ? '#2a1a14' : '#3d1310');
      som.tocar(fa < 1 && !(n.chefe && n.fase === 1) ? 'acerto_metal' : 'acerto');
      if (evento) this.avisar(hab.registrar(evento));
      if (bento) this.avisar(hab.registrar('golpe_bento'));
      if (r === 'morreu' && arma.cura) jogo.sobrevivencia.vida = Math.min(100, jogo.sobrevivencia.vida + arma.cura);
      if (cranio && r === 'morreu') { this.avisar(hab.registrar('abate_cabeca')); jogo.hud.avisar('Golpe no crânio!'); }
    }
    if (acertou) {
      if (jogo.opcoes?.tremor !== false) jogo.camera.tremer(0.22 + acertou * 0.08);
      jogo.loop?.congelar(acertou > 1 ? 55 : 38);
    }
  }

  // ---------- disparos ----------
  disparar(j, arma) {
    const jogo = this.jogo, hab = jogo.habilidades, inv = jogo.inventario;
    const mun = MUNICAO[arma.municao];
    if (!inv.contar(mun)) {
      if (this.tAviso <= 0) { jogo.hud.avisar(`Sem ${mun === 'flechas' ? 'flechas' : 'virotes'}`); this.tAviso = 2; }
      return;
    }
    inv.remover(mun, 1);
    const besta = arma.tipo === 'besta';
    this.recargaDisparo = arma.cadencia * (besta ? 1 - 0.15 * hab.nivel('arco_besta') : 1);
    // mira parada balança menos (nó Arco e Besta); correndo, espalha
    const espalha = (j.movendo ? (j.correndo ? 7 : 3.5) : 1.2) * (1 - 0.2 * hab.nivel('arco_besta')) * GRAU;
    // sai da altura do peito e vai na direção do ponto mirado (não dos pés)
    const m = jogo.miraAtual, oy = j.y - T * 0.55;
    const base = m && Math.hypot(m.x - j.x, m.y - oy) > T * 0.8 ? Math.atan2(m.y - oy, m.x - j.x) : j.angulo;
    const ang = base + (Math.random() - 0.5) * 2 * espalha;
    const vel = (besta ? 26 : 20) * T;
    this.projeteis.push({ x: j.x + Math.cos(ang) * T * 0.5, y: oy + Math.sin(ang) * T * 0.5, ang, vel, resta: arma.alcance * T,
      dano: arma.dano * (1 + 0.1 * hab.nivel('arco_besta')), empurrao: arma.empurrao, item: mun, besta, benta: !!arma.benta });
    som.tocar(besta ? 'besta' : 'flecha');
    jogo.ruidoPico = Math.max(jogo.ruidoPico, (besta ? 0.3 : 0.2) * (1 - 0.4 * hab.nivel('disparo_silencioso')));
  }

  // água benta atirada no ponto mirado (até 7 tiles)
  lancarAguaBenta(alvo) {
    const j = this.jogo.jogador;
    const ang = Math.atan2(alvo.y - j.y, alvo.x - j.x);
    const d = Math.min(7 * T, Math.hypot(alvo.x - j.x, alvo.y - j.y));
    this.projeteis.push({ x: j.x, y: j.y - T * 0.6, ang, vel: 11 * T, resta: Math.max(T, d), frasco: true });
    som.tocar('golpe');
  }

  atualizarProjeteis(dt) {
    const jogo = this.jogo, m = jogo.mundo;
    for (const p of this.projeteis) {
      const passos = 4, v = p.vel * dt / passos;
      for (let k = 0; k < passos && !p.fim; k++) {
        p.x += Math.cos(p.ang) * v; p.y += Math.sin(p.ang) * v; p.resta -= v;
        const tx = Math.floor(p.x / T), ty = Math.floor((p.y + T * 0.55) / T);
        const o = m.getObj(tx, ty), c = o ? m.defObj(tx, ty).colisor : null;
        const parede = !m.dentro(tx, ty) || (c && c.tipo === 'caixa');
        if (p.frasco) {
          if (p.resta <= 0 || parede) { this.estourarFrasco(p.x, p.y + T * 0.55); p.fim = true; }
          for (const n of jogo.horda.lista) if (!n.morto && Math.hypot(n.x - p.x, n.y - T * 0.5 - p.y) < n.raio + 3) { this.estourarFrasco(n.x, n.y); p.fim = true; break; }
          continue;
        }
        for (const n of this.alvos()) {
          if (n.morto || n.caido > 0) continue;
          if (Math.hypot(n.x - p.x, n.y - T * 0.55 - p.y) > n.raio + 3) continue;
          const furtivo = n.estado !== 'perseguir' && n.estado !== 'atacar';
          const fa = n.def.armadura ? (p.besta ? 0.8 : 0.5) : 1;
          const opts = { ang: p.ang, empurrao: p.empurrao, atord: 0.3, bento: this.armaBenta || !!p.benta, fatorArmadura: fa, fonte: 'disparo' };
          const r = n.chefe ? n.ferir(jogo, p.dano, opts) : n.ferir(jogo, p.dano * fa, opts);
          this.sangue(n.x, n.y - T * 0.6, p.ang, 6, '#3d1310');
          som.tocar(fa < 1 ? 'acerto_metal' : 'acerto', { dist: n.distJog(jogo) });
          this.avisar(jogo.habilidades.registrar('disparo_acerto'));
          if (r === 'morreu' && furtivo) this.avisar(jogo.habilidades.registrar('abate_silencioso'));
          // a flecha às vezes dá para recolher do corpo
          if (Math.random() < 0.55 + 0.15 * jogo.habilidades.nivel('flecheiro')) jogo.largarNoChao(p.item, 1, n.x, n.y);
          p.fim = true; break;
        }
        if (!p.fim && (p.resta <= 0 || parede)) {
          if (Math.random() < 0.8) jogo.largarNoChao(p.item, 1, p.x - Math.cos(p.ang) * 4, p.y + T * 0.55 - Math.sin(p.ang) * 4);
          p.fim = true;
        }
      }
    }
    this.projeteis = this.projeteis.filter((p) => !p.fim);
  }

  estourarFrasco(x, y) {
    const jogo = this.jogo, hab = jogo.habilidades;
    som.tocar('agua_benta', { dist: Math.hypot(jogo.jogador.x - x, jogo.jogador.y - y) / T });
    for (let i = 0; i < 18; i++) this.particulas.push({ x, y: y - 4, vx: (Math.random() - 0.5) * 60, vy: -Math.random() * 50, vida: 0.6 + Math.random() * 0.4, cor: '#dff4ff', g: 90 });
    const rito = jogo.equipResumo?.ritoMult ?? 1;
    const raio = 1.6 * T * (1 + 0.15 * hab.nivel('agua_benta')) * Math.sqrt(rito);
    for (const n of jogo.horda.lista) {
      if (n.morto) continue;
      const d = Math.hypot(n.x - x, n.y - y);
      if (d > raio + n.raio) continue;
      if (n.caido > 0) { this.exorcizar(n); continue; }
      const dano = (n.tipo === 'arauto' ? 70 : 32) * (1 + 0.15 * hab.nivel('agua_benta')) * rito;
      n.ferir(jogo, dano, { ang: Math.atan2(n.y - y, n.x - x), empurrao: 0.6, atord: 0.6, bento: true, fonte: 'agua' });
    }
  }

  // arauto caído recebe água benta ou oração: acabou
  exorcizar(n) {
    const jogo = this.jogo;
    n.caido = 0; n.morto = true; n.somir = 12;
    for (let i = 0; i < 24; i++) this.particulas.push({ x: n.x, y: n.y - 6, vx: (Math.random() - 0.5) * 30, vy: -20 - Math.random() * 40, vida: 1 + Math.random(), cor: '#efe6ff', g: -10 });
    som.tocar('sino');
    jogo.hud.avisar('O Arauto não se levanta mais.');
    this.aoMorrer(n, { bento: true });
  }

  // ---------- dano no sobrevivente ----------
  morder(n) {
    const d = n.def;
    this.ferirJogador(n, d.dano * (0.85 + Math.random() * 0.3) * ((this.jogo.diasVividos ?? 0) < 2 ? 0.7 : 1), { ang: Math.atan2(this.jogo.jogador.y - n.y, this.jogo.jogador.x - n.x), empurrao: 0.4, sangue: d.mordida.sangue, doenca: d.mordida.doenca });
  }

  ferirJogador(fonte, dano, { ang = 0, empurrao = 0, sangue = 0, doenca = 0 } = {}) {
    const jogo = this.jogo, j = jogo.jogador, sob = jogo.sobrevivencia, hab = jogo.habilidades;
    if (sob.morto) return;
    const eq = jogo.equipResumo ?? resumoEquip(j.equip ?? {});
    // escudo de frente
    const esc = j.defEscudo;
    const deFrente = Math.abs(difAng(ang + Math.PI, j.angulo)) < 65 * GRAU;
    let bloqueou = false;
    if (esc && deFrente && j.pose.fase === 'repouso') {
      bloqueou = true;
      dano *= 1 - Math.min(0.9, esc.defesa * (1 + 0.1 * hab.nivel('escudo_erguido')));
      sob.folego = Math.max(0, sob.folego - 8 * (1 - 0.15 * hab.nivel('escudo_erguido')));
      sangue *= 0.3;
      som.tocar('bloqueio');
      this.avisar(hab.registrar('bloqueio'));
      if (!fonte.animal) jogo.anotarBestiario?.('bloqueio', fonte.tipo);
      // escudo erguido nível 2+: o empurrão derruba de volta
      if (hab.nivel('escudo_erguido') >= 2 && fonte.ferir && !fonte.chefe) { fonte.atord = Math.max(fonte.atord, 0.6); }
      // escudos lendários
      if (esc.atordoaBloqueio && fonte.ferir && !fonte.chefe) fonte.atord = Math.max(fonte.atord ?? 0, 0.7);
      if (esc.bento && fonte.ferir && !fonte.morto) fonte.ferir(jogo, 8, { ang: ang + Math.PI, empurrao: 0.5, atord: 0.3, bento: true, fonte: 'escudo' });
    }
    // armadura
    dano *= 1 - eq.protecao;
    sangue *= Math.max(0, 1 - eq.protecao * 1.3) * (1 - (eq.resSangue ?? 0));
    // cercado: coragem e firmeza seguram o medo
    if (this.cercado >= 3) dano *= 1 - 0.04 * hab.nivel('coragem') - (hab.tem('firmeza') ? 0.08 : 0);
    sob.vida -= dano;
    if (!sob.sangrando && Math.random() < sangue) { sob.sangrando = true; jogo.hud.avisar('Está sangrando! Use uma atadura.', 'perigo'); }
    if (doenca && Math.random() < doenca * (1 - eq.protecao) * (1 - (eq.resDoenca ?? 0))) { sob.doenca = 1; jogo.hud.avisar('A mordida infeccionou...', 'perigo'); }
    if (!bloqueou) {
      j.piscar = 0.2;
      som.tocar('dor');
      this.sangue(j.x, j.y - T * 0.6, ang, 5, '#8a1a12');
      if (!fonte.animal) jogo.anotarBestiario?.('ferido', fonte.tipo);
    }
    if (empurrao) { j.vx += Math.cos(ang) * empurrao * T * 6; j.vy += Math.sin(ang) * empurrao * T * 6; }
    if (jogo.opcoes?.tremor !== false) jogo.camera.tremer(bloqueou ? 0.25 : 0.45);
    jogo.loop?.congelar(bloqueou ? 30 : 60);
    jogo.flashDano = bloqueou ? 0 : 0.35;
    if (sob.vida <= 0) { sob.vida = 0; sob.morto = true; jogo.mortoPor = fonte.def?.nome ?? 'os mortos'; }
  }

  // ---------- mortes e achados ----------
  aoMorrer(n, opts = {}) {
    const jogo = this.jogo, hab = jogo.habilidades;
    jogo.ganharXp?.(n.errante ? 100 : n.chefe ? 150 : (XP_ABATE[n.tipo] ?? 6), n.chefe ? 'chefe' : null);
    som.tocar(n.tipo === 'inchado' ? 'estouro' : 'queda', { dist: n.distJog(jogo) });
    jogo.anotarBestiario?.('abate', n.tipo);
    jogo.faccao?.evento('abate', n.tipo);
    const larga = (id, q = 1) => jogo.largarNoChao(id, q, n.x + (Math.random() - 0.5) * 8, n.y + (Math.random() - 0.5) * 8);
    if (n.tipo === 'inchado') this.miasma(n.x, n.y, n.def.estoura.raio * T, n.def.estoura.dura);
    if (n.tipo === 'comum' && Math.random() < 0.15) larga(['moedas', 'atadura', 'pao', 'pano', 'vela'][Math.floor(Math.random() * 5)], 1);
    if (n.tipo === 'noturno' && Math.random() < 0.2) larga(['moedas', 'atadura', 'flechas'][Math.floor(Math.random() * 3)], 2);
    if (n.tipo === 'arauto') {
      larga('pagina_rito', 1);
      if (Math.random() < 0.15) larga('reliquia', 1);
      if (Math.random() < CHANCE_LENDARIO.arauto) this.largarLendario('arauto', larga);
      jogo.escrever('arauto');
    }
    if (n.tipo === 'cavaleiro') {
      const r = Math.random();
      if (r < 0.22) larga('elmo_nasal'); else if (r < 0.32) larga('calcas_malha'); else if (r < 0.38) larga('cota_malha'); else if (r < 0.55) larga('arma_espada');
      if (Math.random() < CHANCE_LENDARIO.cavaleiro) this.largarLendario('cavaleiro', larga);
    }
    if (n.chefe && n.errante) {
      // cavaleiro errante: moedas, uma armadura, boa chance de lendário (maior a cada um)
      larga('moedas', 15 + Math.floor(Math.random() * 20));
      larga(['placas', 'cota_malha', 'elmo_fechado', 'botas_placas', 'manoplas', 'calcas_malha'][Math.floor(Math.random() * 6)]);
      const forca = jogo.horda.errantesMortos;
      if (Math.random() < Math.min(0.85, 0.45 + 0.05 * forca)) this.largarLendario('chefe', larga);
      if (Math.random() < 0.3) larga('reliquia');
      jogo.horda.erranteCaiu();
      jogo.hud.avisar(`O ${n.def.nome} caiu! (${jogo.horda.errantesMortos}º errante)`, 'habilidade');
    } else if (n.chefe) {
      const ganhas = jogo.setGanho ?? (jogo.setGanho = []);
      const nova = PECAS_SET.find((p) => !ganhas.includes(p));
      if (nova) { ganhas.push(nova); larga(nova); }
      larga(['placas', 'cota_malha', 'elmo_fechado', 'botas_placas', 'manoplas'][Math.floor(Math.random() * 5)]);
      if (!jogo.sineteGanho) { jogo.sineteGanho = true; larga('sinete_valdemonte'); }
      if (Math.random() < CHANCE_LENDARIO.chefe) this.largarLendario('chefe', larga);
      jogo.horda.chefeVoltaEm = jogo.tempo + 3 * DURACAO_DIA;
      if (!jogo.horda.errantesMortos) jogo.horda.erranteEm = Math.max(jogo.horda.erranteEm, jogo.tempo + 240);   // o primeiro errante vem uns 4 min depois
      jogo.hud.avisar('O Cavaleiro do Cavalo Morto caiu!', 'habilidade');
      jogo.escrever('chefe');
    }
    if (opts.bento && n.tipo !== 'arauto') this.avisar(hab.registrar('golpe_bento'));
  }

  // item lendário: evita repetir o que já caiu nesta partida
  largarLendario(fonte, larga) {
    const jogo = this.jogo, achados = jogo.lendariosAchados ?? (jogo.lendariosAchados = []);
    const id = sortearLendario(fonte, Math.random, achados);
    if (!id) return;
    achados.push(id); larga(id);
    jogo.hud.avisar('Algo brilha entre os restos...', 'habilidade');
  }

  // ---------- efeitos ----------
  sangue(x, y, ang, n, cor) {
    for (let i = 0; i < n; i++) {
      const a = ang + (Math.random() - 0.5) * 1.4, v = 30 + Math.random() * 60;
      this.particulas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, vida: 0.4 + Math.random() * 0.3, cor, g: 160, mancha: true, chao: y + T * 0.55 });
    }
  }

  miasma(x, y, r, dura) {
    this.nuvens.push({ x, y, r, ate: this.jogo.tempo + dura });
    const j = this.jogo.jogador;
    if (Math.hypot(j.x - x, j.y - y) < r) { this.jogo.sobrevivencia.doenca = 1; this.jogo.hud.avisar('O miasma entrou pela boca...', 'perigo'); }
  }

  atualizarEfeitos(dt) {
    const jogo = this.jogo, j = jogo.jogador;
    for (const p of this.particulas) {
      p.vida -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g ?? 0) * dt;
      if (p.mancha && p.y >= p.chao) { p.vida = 0; if (this.manchas.length < 160) this.manchas.push({ x: p.x, y: p.chao, cor: p.cor, ate: jogo.tempo + 25 }); }
    }
    this.particulas = this.particulas.filter((p) => p.vida > 0);
    this.manchas = this.manchas.filter((m) => m.ate > jogo.tempo);
    this.nuvens = this.nuvens.filter((c) => c.ate > jogo.tempo);
    for (const c of this.nuvens) {
      if (Math.hypot(j.x - c.x, j.y - c.y) < c.r) { jogo.sobrevivencia.vida -= 2 * dt; if (Math.random() < dt * 0.6) jogo.sobrevivencia.doenca = 1; }
    }
    jogo.flashDano = Math.max(0, (jogo.flashDano ?? 0) - dt);
  }

  // Entidades de desenho: manchas no chão (embaixo de tudo) e o resto por cima
  entidadesDesenho() {
    const jogo = this.jogo, ents = [];
    ents.push({ x: 0, y: -1e7, desenhar: (ctx) => {
      for (const m of this.manchas) { ctx.globalAlpha = Math.min(0.85, (m.ate - jogo.tempo) / 8); ctx.fillStyle = m.cor; ctx.fillRect(Math.round(m.x), Math.round(m.y), 2, 1); }
      ctx.globalAlpha = 1;
      for (const c of this.circulosDesenho()) c(ctx);
    } });
    ents.push({ x: 0, y: 1e7, desenhar: (ctx) => {
      for (const c of this.nuvens) {
        const k = Math.min(1, (c.ate - jogo.tempo) / 2);
        for (let i = 0; i < 7; i++) {
          const a = jogo.tempo * 0.5 + i * 0.9, r = c.r * (0.4 + 0.15 * Math.sin(jogo.tempo + i));
          ctx.fillStyle = `rgba(120,150,60,${0.12 * k})`;
          ctx.beginPath(); ctx.arc(c.x + Math.cos(a) * r, c.y - 6 + Math.sin(a) * r * 0.5, c.r * 0.45, 0, Math.PI * 2); ctx.fill();
        }
      }
      for (const p of this.projeteis) {
        const cx = Math.cos(p.ang), cy = Math.sin(p.ang);
        if (p.frasco) { ctx.fillStyle = '#cfe8ff'; ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 2, 3, 4); continue; }
        ctx.fillStyle = '#d8c9a0';
        for (let i = 0; i < 7; i++) ctx.fillRect(Math.round(p.x - cx * i), Math.round(p.y - cy * i), 1, 1);
        ctx.fillStyle = '#e8e8f0'; ctx.fillRect(Math.round(p.x + cx), Math.round(p.y + cy), 1, 1);
      }
      for (const p of this.particulas) { ctx.globalAlpha = Math.min(1, p.vida * 3); ctx.fillStyle = p.cor; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
      ctx.globalAlpha = 1;
    } });
    return ents;
  }

  circulosDesenho() {
    const jogo = this.jogo;
    return jogo.horda.circulos.map((c) => (ctx) => {
      const k = Math.min(1, (c.ate - jogo.tempo) / 3);
      ctx.save();
      ctx.globalAlpha = 0.35 * k;
      ctx.strokeStyle = c.tipo === 'consagrado' ? '#f0d27a' : '#c8c0b0';
      ctx.setLineDash([3, 3]); ctx.lineDashOffset = -jogo.tempo * 6;
      ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r, c.r * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
      if (c.tipo === 'incenso') {
        for (let i = 0; i < 4; i++) {
          const t = (jogo.tempo * 0.6 + i / 4) % 1;
          ctx.globalAlpha = 0.3 * (1 - t) * k; ctx.fillStyle = '#ddd6c8';
          ctx.beginPath(); ctx.arc(c.x + Math.sin(t * 6 + i) * 3, c.y - 4 - t * 22, 2 + t * 4, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    });
  }
}

export { MUNICAO };
void ARMAS;
