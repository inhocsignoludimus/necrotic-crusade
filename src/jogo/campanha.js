// =====================================================================
// CAMPANHA — o fio da história, do primeiro dia ao fim do rito
// Uma lista de capítulos; cada um tem um objetivo, um lugar para onde a
// bússola aponta e uma condição de pronto (checada a cada 0,5 s). Capítulo
// já cumprido é pulado (quem derrotou o chefe antes não precisa de novo).
// O último é a VIGÍLIA no altar do rito, no coração de Valmorto: com o
// sinete, 3 páginas do rito e água benta, o jogador acende o altar e
// resiste 2 minutos às ondas de mortos. Ao fim, o rito se quebra, os
// mortos em volta caem e aparece a tela de vitória (dá para seguir jogando).
// =====================================================================
import { CONFIG } from '../config.js';
import { Necrotico, passavel } from './necroticos.js';
import { som } from '../nucleo/som.js';
import { Recruta } from '../entidades/recruta.js';

const T = CONFIG.TILE;
const DURACAO_VIGILIA = 120;        // s
const RAIO_VIGILIA = 9;             // tiles: longe disso a vela não queima
export const PAGINAS_NECESSARIAS = 3;

const somaAbates = (jogo) => Object.values(jogo.diario?.bestiario ?? {}).reduce((a, b) => a + (b.abates ?? 0), 0);

export const CAPITULOS = [
  {
    id: 'burgo', titulo: 'Ao abrigo dos muros', lugar: 'Burgo de Santa Cruz',
    texto: 'Vá ao Burgo de Santa Cruz e fale com o Capitão Ordonho.',
    pronto: (jogo, c) => c.marcos.has('falou_capitao'),
  },
  {
    id: 'abrigo', titulo: 'Um teto contra a noite', alvo: 'base',
    texto: 'Tome uma casa vazia como base (R perto da porta; no celular, o botão Extra) e erga algo com o martelo (B): uma parede, uma porta ou uma fogueira.',
    pronto: (jogo, c) => !!jogo.base && c.pecas > (c.pecasInicio ?? 0),
  },
  {
    id: 'noite', titulo: 'A primeira noite', alvo: 'base',
    texto: 'Sobreviva até o amanhecer. Feche a porta, acenda a lareira e não saia no escuro.',
    pronto: (jogo, c) => (jogo.diasVividos ?? 0) > (c.diaInicio ?? 0),
  },
  {
    id: 'paginas', titulo: 'Onde tudo começou', lugar: 'Cidade de Valmorto',
    texto: `Investigue a Cidade de Valmorto. Os Arautos pálidos carregam páginas do rito: traga ${PAGINAS_NECESSARIAS}.`,
    progresso: (jogo) => `${Math.min(PAGINAS_NECESSARIAS, jogo.inventario.contar('pagina_rito'))}/${PAGINAS_NECESSARIAS} páginas`,
    pronto: (jogo, c) => jogo.inventario.contar('pagina_rito') >= PAGINAS_NECESSARIAS || c.marcos.has('rito_quebrado'),
  },
  {
    id: 'sinete', titulo: 'O selo do cavaleiro', lugar: 'Castelo de Valdemonte',
    texto: 'As páginas falam de um sinete. Derrote o Cavaleiro do Cavalo Morto no Castelo de Valdemonte.',
    pronto: (jogo) => !!jogo.sineteGanho || jogo.inventario.contar('sinete_valdemonte') > 0,
  },
  {
    id: 'altar', titulo: 'O altar profanado', alvo: 'altar',
    texto: `Leve o sinete, ${PAGINAS_NECESSARIAS} páginas do rito e uma água benta ao altar no coração de Valmorto. E para começar a vigília.`,
    pronto: (jogo, c) => !!c.vigilia || c.marcos.has('rito_quebrado'),
  },
  {
    id: 'vigilia', titulo: 'A vigília', alvo: 'altar',
    texto: 'Fique perto do altar até as velas queimarem. Os mortos virão todos.',
    progresso: (jogo, c) => c.vigilia ? `${Math.ceil(c.vigilia.resta)} s${c.vigilia.longe ? ' · volte ao altar!' : ''}` : '',
    pronto: (jogo, c) => c.marcos.has('rito_quebrado'),
  },
];

export class Campanha {
  constructor(jogo) {
    this.jogo = jogo;
    this.i = 0;                   // capítulo atual
    this.marcos = new Set();      // coisas que aconteceram (falou_capitao, construiu, rito_quebrado...)
    this.diaInicio = 0;
    this.pecas = 0;               // peças construídas (conta para o capítulo do abrigo)
    this.vigilia = null;          // { resta, tOnda, longe }
    this.fim = false;
    this.t = 0;
    this.altar = this.acharAltar();
    this.aoVencer = null;         // a interface liga: mostra a tela de vitória
  }

  get capitulo() { return CAPITULOS[this.i] ?? null; }

  marco(nome) { this.marcos.add(nome); if (nome === 'construiu') this.pecas++; }

  // altar: o chão livre mais perto do centro de Valmorto
  acharAltar() {
    const m = this.jogo.mundo, L = m.lugares.find((l) => l.tipo === 'cidade_caida') ?? m.lugares.find((l) => l.nome === 'Cidade de Valmorto');
    if (!L) return null;
    const cx = Math.floor(L.x + L.w / 2), cy = Math.floor(L.y + L.h / 2);
    for (let r = 3; r < 20; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const tx = cx + dx, ty = cy + dy;
      // praça livre: nada em volta (num raio de 2), para o altar não brigar com poço, chafariz ou caixotes
      let livre = true;
      for (let yy = ty - 2; yy <= ty + 2 && livre; yy++) for (let xx = tx - 2; xx <= tx + 2; xx++) {
        if (!passavel(m, xx, yy) || m.getObj(xx, yy) || m.predioEm?.(xx, yy) || m.defChao(xx, yy).agua) { livre = false; break; }
      }
      if (!livre) continue;
      return { tx, ty, x: (tx + 0.5) * T, y: (ty + 0.5) * T, lugar: L.nome };
    }
    return null;
  }

  // para onde a bússola aponta (em pixels do mundo), ou null
  alvo() {
    const c = this.capitulo, jogo = this.jogo;
    if (!c || this.fim) return null;
    if (c.alvo === 'altar' && this.altar) return { x: this.altar.x, y: this.altar.y, nome: 'Altar do rito' };
    if (c.alvo === 'base') {
      const b = jogo.base?.predio;
      if (b) return { x: (b.x + b.w / 2) * T, y: (b.y + b.h / 2) * T, nome: jogo.base.nome ?? 'Sua base' };
      return null;
    }
    const L = c.lugar && jogo.mundo.lugares.find((l) => l.nome === c.lugar);
    if (c.id === 'burgo' && L) {
      const cap = jogo.npcs?.find((n) => n.chave === 'capitao');
      if (cap && Math.hypot(cap.x - jogo.jogador.x, cap.y - jogo.jogador.y) < 40 * T) return { x: cap.x, y: cap.y, nome: 'Capitão Ordonho' };
    }
    return L ? { x: (L.x + L.w / 2) * T, y: (L.y + L.h / 2) * T, nome: L.nome } : null;
  }

  atualizar(dt) {
    const jogo = this.jogo;
    // conversa com o Capitão conta como "falou"
    if (jogo.ui.conversa?.npc?.chave === 'capitao') this.marco('falou_capitao');
    if (this.vigilia) this.atualizarVigilia(dt);
    this.t += dt;
    if (this.t < 0.5 || this.fim) return;
    this.t = 0;
    let avancou = false;
    while (this.capitulo && this.capitulo.pronto(jogo, this)) { this.i++; avancou = true; jogo.ganharXp?.(40, 'capítulo'); this.aoComecar(); }
    if (avancou) {
      som.tocar('sino');
      const c = this.capitulo;
      if (c) jogo.hud.avisar(`Novo objetivo: ${c.titulo}`, 'habilidade');
    }
  }

  aoComecar() {
    const c = this.capitulo;
    if (c?.id === 'noite') this.diaInicio = this.jogo.diasVividos ?? 0;
    if (c?.id === 'abrigo') { this.pecasInicio = this.pecas; this.darEscudeiro(); }
  }

  // Depois da conversa com o capitão, um soldado do Burgo passa a seguir o
  // jogador: ensina cedo a parte de companheiros e ajuda na primeira noite.
  darEscudeiro() {
    const jogo = this.jogo, F = jogo.faccao;
    if (this.marcos.has('escudeiro') || !F) return;
    this.marco('escudeiro');
    const j = jogo.jogador;
    F.recrutas.push(new Recruta({ nome: 'Baltasar', sprite: 'pers_guard_1', x: j.x + T, y: j.y + T, arma: 'lanca', moral: 3 }));
    jogo.hud.avisar('O capitão mandou o soldado Baltasar com você. E perto dele dá ordens.', 'habilidade');
  }

  // ---------- altar e vigília ----------
  pertoDoAltar(x, y, raio = 1.6) { return this.altar && Math.hypot(this.altar.x - x, this.altar.y - y) < raio * T; }

  // o que falta para acender o altar (lista de textos) — vazio = pode
  falta() {
    const inv = this.jogo.inventario, f = [];
    if (!inv.contar('sinete_valdemonte')) f.push('o Sinete de Valdemonte');
    const p = inv.contar('pagina_rito');
    if (p < PAGINAS_NECESSARIAS) f.push(`${PAGINAS_NECESSARIAS - p} página(s) do rito`);
    if (!inv.contar('agua_benta')) f.push('uma água benta');
    return f;
  }

  acenderAltar() {
    const jogo = this.jogo;
    if (this.vigilia || this.marcos.has('rito_quebrado')) return;
    const f = this.falta();
    if (f.length) { jogo.hud.avisar('Falta ' + f.join(', ') + '.'); return; }
    jogo.inventario.remover('pagina_rito', PAGINAS_NECESSARIAS);
    jogo.inventario.remover('agua_benta', 1);
    this.vigilia = { resta: DURACAO_VIGILIA, tOnda: 1, longe: false };
    som.tocar('grito');
    jogo.hud.avisar('O altar se acende. Os mortos ouviram. Resista!', 'perigo');
  }

  atualizarVigilia(dt) {
    const jogo = this.jogo, v = this.vigilia, j = jogo.jogador;
    if (jogo.sobrevivencia.morto) { this.vigilia = null; return; }
    const d = Math.hypot(this.altar.x - j.x, this.altar.y - j.y) / T;
    v.longe = d > RAIO_VIGILIA;
    if (!v.longe) v.resta -= dt;
    // ondas: cada vez mais apertadas
    v.tOnda -= dt;
    const vivos = jogo.horda.lista.filter((n) => !n.morto && n.vigilia).length;
    if (v.tOnda <= 0 && vivos < 16) {
      v.tOnda = Math.max(1.4, 3.2 - (DURACAO_VIGILIA - v.resta) / 60);
      const n = 1 + (v.resta < 60 ? 1 : 0);
      for (let k = 0; k < n; k++) this.nascerNaVigilia();
    }
    if (v.resta <= 0) this.quebrarRito();
  }

  nascerNaVigilia() {
    const jogo = this.jogo, m = jogo.mundo, a = this.altar;
    for (let tent = 0; tent < 12; tent++) {
      const ang = Math.random() * Math.PI * 2, r = 11 + Math.random() * 5;
      const tx = Math.floor(a.tx + Math.cos(ang) * r), ty = Math.floor(a.ty + Math.sin(ang) * r);
      if (!passavel(m, tx, ty)) continue;
      const s = Math.random();
      const tipo = s < 0.55 ? 'comum' : s < 0.72 ? 'noturno' : s < 0.84 ? 'inchado' : 'arauto';
      const n = new Necrotico(tipo, (tx + 0.5) * T, (ty + 0.5) * T);
      n.vigilia = true;
      n.mudar?.('perseguir');
      jogo.horda.lista.push(n);
      return;
    }
  }

  quebrarRito() {
    const jogo = this.jogo, a = this.altar;
    this.vigilia = null;
    this.marco('rito_quebrado');
    // os mortos em volta caem de vez
    for (const n of jogo.horda.lista) {
      if (n.morto || n.chefe) continue;
      if (Math.hypot(n.x - a.x, n.y - a.y) < 26 * T) n.ferir?.(jogo, 99999, { ang: Math.atan2(n.y - a.y, n.x - a.x), bento: true });
    }
    jogo.ritoQuebrado = true;
    som.tocar('sino');
    jogo.hud.avisar('O rito foi quebrado.', 'habilidade');
    this.i = CAPITULOS.length; this.fim = true;
    this.aoVencer?.({
      dias: (jogo.diasVividos ?? 0) + 1,
      abates: somaAbates(jogo),
      lendarios: (jogo.lendariosAchados ?? []).length,
      nome: jogo.personagem?.nome ?? 'Sobrevivente',
    });
  }

  // desenha o altar no mundo (entra na lista de entidades, ordenado por y)
  entidade() {
    const c = this;
    if (!this.altar) return null;
    return {
      x: this.altar.x, y: this.altar.y,
      desenhar(ctx, assets, x, y) {
        const quebrado = c.marcos.has('rito_quebrado'), aceso = !!c.vigilia;
        const X = Math.round(x), Y = Math.round(y);
        const P = (dx, dy, w, h, cor) => { ctx.fillStyle = cor; ctx.fillRect(X + dx, Y + dy, w, h); };
        // círculo do rito no chão (some quando quebrado)
        if (!quebrado) {
          ctx.save(); ctx.globalAlpha = aceso ? 0.75 + 0.25 * Math.sin(performance.now() / 150) : 0.55;
          ctx.strokeStyle = '#7a1410'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(X, Y - 2, 30, 13, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(X, Y - 2, 24, 10, 0, 0, Math.PI * 2); ctx.stroke();
          for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.3; P(Math.round(Math.cos(a) * 27) - 1, Math.round(Math.sin(a) * 11.5) - 3, 3, 3, '#7a1410'); }
          ctx.restore();
        }
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(X, Y + 1, 15, 4, 0, 0, Math.PI * 2); ctx.fill();
        // pedra
        P(-14, -13, 28, 13, quebrado ? '#5a5a58' : '#4a4446'); P(-14, -13, 28, 3, quebrado ? '#7a7a76' : '#6a6266'); P(-12, 0, 24, 2, '#2e2a2c');
        if (!quebrado) P(-4, -16, 8, 3, '#3a3436');   // livro do rito aberto em cima
        if (!quebrado) { P(-4, -17, 3, 1, '#d8ccb0'); P(1, -17, 3, 1, '#d8ccb0'); }
        if (quebrado) { P(-2, -10, 2, 10, '#2e2a2c'); P(0, -6, 4, 1, '#2e2a2c'); }
        else {
          // runas e sangue
          const pulso = aceso ? 0.6 + 0.4 * Math.sin(performance.now() / 120) : 0.7;
          ctx.globalAlpha = pulso; P(-7, -7, 2, 4, '#c02018'); P(-1, -8, 2, 6, '#c02018'); P(5, -7, 2, 4, '#c02018'); P(-3, -6, 6, 1, '#c02018'); ctx.globalAlpha = 1;
          P(-6, -2, 8, 1, '#5a1410');
        }
        // velas (acesas na vigília; apagadas depois)
        for (const vx of [-13, 11]) {
          P(vx, -19, 2, 6, '#d8ccb0');
          if (aceso) { P(vx, -22 - (Math.random() < 0.5 ? 1 : 0), 2, 3, '#f8c040'); P(vx, -21, 2, 1, '#fff2b0'); }
        }
        // marca de objetivo flutuante quando é a vez do altar
        if (!quebrado && !aceso && c.capitulo?.id === 'altar') {
          const b = Math.sin(performance.now() / 300) * 2;
          P(-1, -38 + b, 3, 8, '#e8c879'); P(-1, -28 + b, 3, 3, '#e8c879');
        }
      },
    };
  }

  paraSalvar() { return { i: this.i, marcos: [...this.marcos], diaInicio: this.diaInicio, fim: this.fim, pecas: this.pecas, pecasInicio: this.pecasInicio ?? 0 }; }
  carregar(d) {
    if (!d) return;
    this.i = d.i ?? 0; this.marcos = new Set(d.marcos ?? []); this.diaInicio = d.diaInicio ?? 0; this.fim = !!d.fim; this.pecas = d.pecas ?? 0; this.pecasInicio = d.pecasInicio ?? 0;
  }
}
