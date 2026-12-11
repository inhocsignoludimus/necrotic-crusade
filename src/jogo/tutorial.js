// =====================================================================
// TUTORIAL — os primeiros passos, um de cada vez (dá para pular)
// Cada passo tem um texto (teclado ou toque), um "preparo" que arruma o
// mundo para o passo (um pão no chão, um necrótico fraco, madeira) e uma
// condição de pronto. O painel fica embaixo, no meio da tela.
// =====================================================================
import { CONFIG } from '../config.js';
import { Necrotico, passavel } from './necroticos.js';
import { som } from '../nucleo/som.js';

const T = CONFIG.TILE;

// texto: [teclado, toque]
export const PASSOS = [
  {
    id: 'andar', titulo: 'Andar',
    texto: ['Ande com W A S D. O mouse aponta para onde você olha.', 'Arraste o dedo no lado esquerdo da tela para andar.'],
    preparo: (jogo, t) => { t.x0 = jogo.jogador.x; t.y0 = jogo.jogador.y; },
    pronto: (jogo, t) => Math.hypot(jogo.jogador.x - t.x0, jogo.jogador.y - t.y0) > 3 * T,
  },
  {
    id: 'correr', titulo: 'Correr',
    texto: ['Segure Shift para correr. Correr gasta vigor (o globo azul).', 'Segure o botão Correr enquanto anda. Correr gasta vigor (o globo azul).'],
    pronto: (jogo, t) => { if (jogo.jogador.correndo && jogo.jogador.movendo) t.tCorrer = (t.tCorrer ?? 0) + 0.25; return (t.tCorrer ?? 0) >= 1; },
  },
  {
    id: 'pegar', titulo: 'Pegar',
    texto: ['Tem um pão no chão perto de você. Chegue perto e aperte E.', 'Tem um pão no chão perto de você. Chegue perto e toque em Usar.'],
    preparo: (jogo, t) => {
      t.n0 = jogo.inventario.contar('pao');
      const j = jogo.jogador, m = jogo.mundo;
      for (let tent = 0; tent < 20; tent++) {
        const a = Math.random() * Math.PI * 2, tx = Math.floor(j.x / T + Math.cos(a) * 2.5), ty = Math.floor(j.y / T + Math.sin(a) * 2.5);
        if (passavel(m, tx, ty) && !m.getObj(tx, ty)) { jogo.largarNoChao('pao', 1, (tx + 0.5) * T, (ty + 0.5) * T); return; }
      }
      jogo.largarNoChao('pao', 1, j.x + T, j.y);
    },
    pronto: (jogo, t) => jogo.inventario.contar('pao') > t.n0,
  },
  {
    id: 'mochila', titulo: 'Mochila',
    texto: ['Aperte Tab para abrir a mochila. Arraste os itens para arrumar; o peso aparece na barra.', 'Toque no ícone da mochila, na barra de baixo.'],
    pronto: (jogo) => !!jogo.ui.direito,
  },
  {
    id: 'comer', titulo: 'Comer',
    texto: ['Coma algo: clique com o botão direito no pão na mochila, ou aperte o número dele no cinto (1 a 4, na barra de baixo).', 'Toque no pão no cinto, na barra de baixo, para comer.'],
    preparo: (jogo, t) => { t.usou = false; },
    pronto: (jogo, t) => t.usou,
  },
  {
    id: 'atacar', titulo: 'Lutar',
    texto: ['Um necrótico vem aí! Feche a mochila e clique com o botão esquerdo para golpear até ele cair.', 'Um necrótico vem aí! Segure Atacar: a mira vai sozinha no mais próximo.'],
    preparo: (jogo, t) => {
      jogo.ui.fecharInventario?.();
      const j = jogo.jogador, m = jogo.mundo;
      for (let tent = 0; tent < 30; tent++) {
        const a = Math.random() * Math.PI * 2, r = 7 + Math.random() * 2;
        const tx = Math.floor(j.x / T + Math.cos(a) * r), ty = Math.floor(j.y / T + Math.sin(a) * r);
        if (!passavel(m, tx, ty)) continue;
        const n = new Necrotico('comum', (tx + 0.5) * T, (ty + 0.5) * T);
        n.vida = n.vidaMax = 25; n.tutorial = true; n.mudar?.('perseguir');
        jogo.horda.lista.push(n); t.alvo = n;
        return;
      }
    },
    pronto: (jogo, t) => !t.alvo || t.alvo.morto,
  },
  {
    id: 'construir', titulo: 'Construir',
    texto: ['Aperte B para o martelo. Escolha a Fogueira e clique no chão perto de você. (Botão direito desmonta.)', 'Toque no martelo, escolha a Fogueira e toque no chão perto de você.'],
    preparo: (jogo, t) => {
      for (const [id, q] of [['madeira', 3], ['pedra', 2]]) if (jogo.inventario.contar(id) < q) jogo.inventario.adicionar(id, q - jogo.inventario.contar(id));
      t.p0 = jogo.campanha.pecas;
      jogo.hud.avisar('Você ganhou madeira e pedra para a fogueira.', 'item');
    },
    pronto: (jogo, t) => jogo.campanha.pecas > t.p0,
  },
  {
    id: 'mapa', titulo: 'Mapa e diário',
    texto: ['Saia do martelo (B). M abre o mapa e J, o diário com as missões. Abra o mapa agora.', 'Saia do martelo. Toque no mapa, na barra de baixo, para abri-lo.'],
    pronto: (jogo) => !!jogo.mapa?.aberto,
  },
  {
    id: 'fim', titulo: 'Pronto!',
    texto: ['O objetivo atual fica no canto de cima, com a seta e a distância. Siga a seta. Boa sorte, e que Deus o guarde.', 'O objetivo atual fica no canto de cima, com a seta e a distância. Siga a seta. Boa sorte, e que Deus o guarde.'],
    pronto: (jogo, t) => (t.tFim = (t.tFim ?? 0) + 0.25) > 7,
  },
];

export class Tutorial {
  constructor(jogo) { this.jogo = jogo; this.ativo = false; this.i = 0; this.estado = {}; this.t = 0; this.feito = false; }

  get passo() { return this.ativo ? PASSOS[this.i] : null; }

  comecar() { this.ativo = true; this.i = 0; this.estado = {}; PASSOS[0].preparo?.(this.jogo, this.estado); }

  pular() { this.ativo = false; this.feito = true; this.jogo.hud.avisar('Tutorial pulado. O objetivo fica no canto de cima.'); }

  // avisos de fora (item usado etc.)
  marco(nome) { if (this.ativo && nome === 'usou_item') this.estado.usou = true; }

  atualizar(dt) {
    if (!this.ativo) return;
    this.t += dt;
    if (this.t < 0.25) return;
    this.t = 0;
    const p = PASSOS[this.i];
    if (p.pronto(this.jogo, this.estado)) {
      this.i++;
      if (this.i >= PASSOS.length) { this.ativo = false; this.feito = true; return; }
      this.estado = {};
      som.tocar('sino');
      PASSOS[this.i].preparo?.(this.jogo, this.estado);
    }
  }

  paraSalvar() { return { feito: this.feito || this.ativo }; }   // não retoma no meio: quem saiu no meio não vê de novo
  carregar(d) { this.feito = !!d?.feito; this.ativo = false; }
}
