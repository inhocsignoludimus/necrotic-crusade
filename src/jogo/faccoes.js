// =====================================================================
// FACÇÕES, MISSÕES E SOBREVIVENTES (Etapa 5)
//
// Facções: Irmandade de São Bento (mosteiro), Guarda do Burgo (cidade)
// e Andarilhos (sobreviventes espalhados). Reputação de -100 a 100, que
// sobe com missões e cai se você abandonar um recruta ou falhar.
//   Amigáveis (25+): Burgo e mosteiro vendem 10% mais barato;
//   Andarilhos amigáveis aceitam seguir você sem pedir comida.
//
// Quem dá missão: o Irmão Gualter, o Capitão Ordonho (no Burgo) e os
// sobreviventes. Tipos de missão:
//   entregar .. levar itens a quem pediu
//   abater .... derrubar N necróticos (de um tipo, ou qualquer)
//   resgatar .. achar um sobrevivente num lugar perigoso e trazê-lo
//               até o Burgo (ele vira recruta, se você quiser)
//   recuperar . achar um objeto num baú de um lugar e trazer de volta
// =====================================================================
import { CONFIG } from '../config.js';
import { ITENS } from './itens.js';
import { criarRNG } from '../util.js';

const T = CONFIG.TILE;

export const FACCOES = {
  irmandade: { nome: 'Irmandade de São Bento', desc: 'Os monges do mosteiro. Rezam, curam e guardam relíquias.', icone: 'rosario' },
  guarda: { nome: 'Guarda do Burgo', desc: 'O que restou da guarda do conde, atrás dos muros de Santa Cruz.', icone: 'escudo' },
  andarilhos: { nome: 'Andarilhos', desc: 'Gente que sobrou pelas aldeias e estradas. Desconfiam de todo mundo.', icone: 'bandeira' },
};
export function palavraRep(v) {
  return v >= 60 ? 'Aliados' : v >= 25 ? 'Amigáveis' : v > -20 ? 'Neutros' : v > -60 ? 'Desconfiados' : 'Hostis';
}

// Itens de missão (não se vendem)
ITENS.relicario_sb = { nome: 'Relicário de São Bento', icone: 'relicary', peso: 0.6, pilha: 1, tipo: 'valor', missao: true, forma: [1, 1], desc: 'O relicário roubado do mosteiro. O Irmão Gualter quer de volta.' };
ITENS.selo_conde = { nome: 'Selo do conde', icone: 'signet_ring', peso: 0.05, pilha: 1, tipo: 'valor', missao: true, forma: [1, 1], desc: 'O selo que o mensageiro levava. O Capitão Ordonho espera por ele.' };

// Nomes dos sobreviventes
const NOMES = [['Gonçalo', 'h'], ['Brites', 'm'], ['Vasco', 'h'], ['Constança', 'm'], ['Mem', 'h'], ['Aldonça', 'm'], ['Pero', 'h'], ['Guiomar', 'm'], ['Lourenço', 'h'], ['Elvira', 'm']];
const SPRITES = ['pers_citizen_1', 'pers_citizen_2', 'pers_citizen_3', 'pers_citizen_5', 'pers_citizen_6', 'pers_citizen_8', 'pers_trader_2', 'pers_trader_3'];
// onde moram os sobreviventes livres
const ONDE_VIVEM = ['Aldeia de Vau-Velho', 'Aldeia do Lago', 'Herdade do Moinho', 'Vila de Fronteira', 'Atalaia do Lago', 'Povoado de Areia Velha', 'Oásis das Palmeiras'];
// onde alguém espera resgate
const ONDE_RESGATAR = ['Cidade de Valmorto', 'Vila Queimada', 'Arraial de São Mamede', 'Torre da Costa'];

// ---------- modelos de missão (texto + objetivo) ----------
const MODELOS = {
  irmandade: [
    { tipo: 'entregar', itens: { vela: 4, atadura: 2 }, titulo: 'Velas para a vigília', texto: 'Os irmãos rezam a noite inteira pelos mortos e as velas acabaram. Traz quatro velas e duas ataduras para a enfermaria?', moedas: 18, rep: 12 },
    { tipo: 'abater', alvo: 'arauto', n: 1, titulo: 'O pálido que grita', texto: 'Um dos primeiros que o rito levantou ronda as ruínas. Derrube um Arauto, e que não se levante de novo.', moedas: 40, rep: 20, premio: ['agua_benta', 2] },
    { tipo: 'recuperar', item: 'relicario_sb', onde: 'Cidade de Valmorto', titulo: 'O relicário roubado', texto: 'Levaram o relicário de São Bento para Valmorto antes da queda. Está num baú, no meio dos mortos. Traga-o de volta.', moedas: 60, rep: 30, premio: ['reliquia', 1] },
    { tipo: 'entregar', itens: { pao: 4, agua: 2 }, titulo: 'Pão para os peregrinos', texto: 'Chegam peregrinos famintos à porta todo dia. Quatro pães e duas águas ajudam muito.', moedas: 14, rep: 10 },
  ],
  guarda: [
    { tipo: 'entregar', itens: { madeira: 8, pregos: 6 }, titulo: 'Barricadas', texto: 'A muralha tem buracos. Preciso de oito madeiras e seis pregos para as barricadas antes da noite.', moedas: 24, rep: 12 },
    { tipo: 'abater', alvo: null, n: 10, titulo: 'Limpar a estrada', texto: 'A estrada do Burgo está cheia de mortos. Derrube dez deles e a caravana passa.', moedas: 30, rep: 15 },
    { tipo: 'resgatar', onde: null, titulo: 'Sobrevivente perdido', texto: 'Um dos meus viu fumaça de gente viva em {onde}. Vá buscar quem estiver lá e traga para dentro dos muros.', moedas: 35, rep: 18 },
    { tipo: 'recuperar', item: 'selo_conde', onde: 'Castelo de Valdemonte', titulo: 'O selo do conde', texto: 'O mensageiro do conde morreu em Valdemonte com o selo. Dizem que algo grande guarda o pátio. Traga o selo.', moedas: 80, rep: 30, premio: ['escudo_heraldico', 1] },
    { tipo: 'abater', alvo: 'noturno', n: 3, titulo: 'Olhos vermelhos', texto: 'Os vigias falam de mortos de olhos vermelhos rondando à noite. Derrube três.', moedas: 30, rep: 15 },
  ],
  andarilhos: [
    { tipo: 'entregar', itens: { atadura: 2 }, titulo: 'Ferida aberta', texto: 'Cortei a perna fugindo. Se tiver duas ataduras, eu fico te devendo.', moedas: 6, rep: 12 },
    { tipo: 'entregar', itens: { pao: 2, agua: 1 }, titulo: 'Dois dias sem comer', texto: 'Faz dois dias que não como. Um pouco de pão e água?', moedas: 4, rep: 12 },
    { tipo: 'abater', alvo: 'comum', n: 5, titulo: 'Os que cercam a casa', texto: 'Eles ficam rondando aqui toda noite. Derrube cinco e eu durmo em paz.', moedas: 10, rep: 15 },
  ],
};

export class Faccoes {
  constructor(jogo) {
    this.jogo = jogo;
    this.rep = { irmandade: 0, guarda: 0, andarilhos: 0 };
    this.missoes = [];          // ativas: { id, de (npc chave), faccao, ...modelo, feito, alvoPos }
    this.feitas = [];           // títulos concluídos
    this.recrutas = [];         // Recruta[] (entidades/recruta.js) — a HUD lê daqui
    this.contador = 0;
  }

  bonusPreco(loja) {
    const f = loja === 'irmao' ? 'irmandade' : 'guarda';
    return this.rep[f] >= 25 ? 0.9 : 1;
  }

  mudarRep(f, v) {
    const k = v > 0 ? 1 + 0.25 * this.jogo.habilidades.nivel('reputacao') : 1;
    this.rep[f] = Math.max(-100, Math.min(100, this.rep[f] + Math.round(v * k)));
  }

  // próxima missão de um NPC (determinística pela chave e quantas já fez)
  oferta(npc) {
    if (this.missoes.some((m) => m.de === npc.chave)) return null;
    const lista = MODELOS[npc.faccao];
    const feitasDele = this.feitas.filter((f) => f.de === npc.chave).length;
    if (npc.faccao === 'andarilhos' && feitasDele >= 1) return null;   // sobrevivente pede um favor só
    const rng = criarRNG(CONFIG.SEMENTE + npc.chave.length * 97 + feitasDele * 13);
    const ordem = lista.map((m, i) => [rng(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => lista[i]);
    const m = ordem.find((mo) => !this.feitas.some((f) => f.titulo === mo.titulo)) ?? null;
    if (!m) return null;
    const onde = m.tipo === 'resgatar' ? ONDE_RESGATAR[(feitasDele + this.contador) % ONDE_RESGATAR.length] : m.onde;
    return { ...m, onde, texto: m.texto.replace('{onde}', onde ?? '') };
  }

  aceitar(npc, oferta) {
    const jogo = this.jogo;
    const ms = { ...oferta, id: ++this.contador, de: npc.chave, deNome: npc.nome, faccao: npc.faccao, feito: 0 };
    if (ms.tipo === 'recuperar') this.esconderItem(ms);
    if (ms.tipo === 'resgatar') this.criarResgate(ms);
    this.missoes.push(ms);
    jogo.hud.avisar(`Missão: ${ms.titulo}`, 'habilidade');
    return ms;
  }

  // o objeto vai para um contêiner do lugar (o mais perto do centro)
  esconderItem(ms) {
    const m = this.jogo.mundo, L = m.lugares.find((l) => l.nome === ms.onde);
    if (!L) return;
    let melhor = null, md = Infinity;
    for (let ty = L.y; ty < L.y + L.h; ty++) for (let tx = L.x; tx < L.x + L.w; tx++) {
      const o = m.getObj(tx, ty);
      if (!o || !this.jogo.ehConteiner(o)) continue;
      const d = Math.hypot(tx - (L.x + L.w / 2), ty - (L.y + L.h / 2));
      if (d < md) { md = d; melhor = [tx, ty]; }
    }
    if (!melhor) { this.jogo.largarNoChao(ms.item, 1, (L.x + L.w / 2) * T, (L.y + L.h / 2) * T); ms.alvoPos = { tx: L.x + (L.w >> 1), ty: L.y + (L.h >> 1) }; return; }
    const c = this.jogo.abrirConteiner(melhor[0], melhor[1]);
    c.inv.adicionar(ms.item, 1);
    ms.alvoPos = { tx: melhor[0], ty: melhor[1] };
  }

  criarResgate(ms) {
    const jogo = this.jogo, m = jogo.mundo, L = m.lugares.find((l) => l.nome === ms.onde);
    if (!L) return;
    const [nome, sexo] = NOMES[(this.contador * 3) % NOMES.length];
    const pos = jogo.lugarLivre(L);
    const npc = jogo.criarSobrevivente({ nome, sexo, tx: pos.tx, ty: pos.ty, resgate: ms.id });
    ms.npc = npc.chave; ms.alvoPos = pos;
  }

  // eventos do jogo que fazem missões andarem
  evento(tipo, dado) {
    for (const ms of this.missoes) {
      if (tipo === 'abate' && ms.tipo === 'abater' && (!ms.alvo || ms.alvo === dado)) {
        ms.feito = Math.min(ms.n, ms.feito + 1);
        if (ms.feito === ms.n) this.jogo.hud.avisar(`Missão pronta: volte a ${ms.deNome}`, 'habilidade');
      }
    }
  }

  // progresso em texto (rastreador da HUD e diário)
  progresso(ms) {
    const inv = this.jogo.inventario;
    if (ms.tipo === 'entregar') return Object.entries(ms.itens).map(([id, q]) => `${Math.min(inv.contar(id), q)}/${q} ${ITENS[id].nome.toLowerCase()}`).join(', ');
    if (ms.tipo === 'abater') return `${ms.feito}/${ms.n} ${ms.alvo ? 'do tipo ' + ms.alvo : 'necróticos'}`;
    if (ms.tipo === 'recuperar') return inv.contar(ms.item) ? `com você: leve a ${ms.deNome}` : `em ${ms.onde}`;
    if (ms.tipo === 'resgatar') { const n = this.jogo.npcs.find((q) => q.chave === ms.npc); return n?.seguindo ? 'leve até o Burgo de Santa Cruz' : `em ${ms.onde}`; }
    return '';
  }

  pronta(ms) {
    const inv = this.jogo.inventario;
    if (ms.tipo === 'entregar') return Object.entries(ms.itens).every(([id, q]) => inv.contar(id) >= q);
    if (ms.tipo === 'abater') return ms.feito >= ms.n;
    if (ms.tipo === 'recuperar') return inv.contar(ms.item) > 0;
    if (ms.tipo === 'resgatar') return !!ms.chegou;
    return false;
  }

  entregar(ms) {
    const jogo = this.jogo, inv = jogo.inventario;
    if (!this.pronta(ms)) return false;
    if (ms.tipo === 'entregar') for (const [id, q] of Object.entries(ms.itens)) inv.remover(id, q);
    if (ms.tipo === 'recuperar') inv.remover(ms.item, 1);
    const n = inv.adicionar('moedas', ms.moedas); if (n < ms.moedas) jogo.largarNoChao('moedas', ms.moedas - n, jogo.jogador.x, jogo.jogador.y);
    if (ms.premio) { const k = inv.adicionar(ms.premio[0], ms.premio[1]); if (k < ms.premio[1]) jogo.largarNoChao(ms.premio[0], ms.premio[1] - k, jogo.jogador.x, jogo.jogador.y); }
    this.mudarRep(ms.faccao, ms.rep);
    this.missoes = this.missoes.filter((q) => q !== ms);
    this.feitas.push({ titulo: ms.titulo, de: ms.de, faccao: ms.faccao });
    jogo.hud.avisar(`Missão cumprida: ${ms.titulo} (+${ms.moedas} moedas)`, 'habilidade');
    for (const a of jogo.habilidades.registrar('favor_faccao')) jogo.hud.avisar(a);
    jogo.escrever('missao', { titulo: ms.titulo, quem: ms.deNome });
    return true;
  }

  desistir(ms) {
    this.missoes = this.missoes.filter((q) => q !== ms);
    this.mudarRep(ms.faccao, -5);
  }

  paraSalvar() {
    return { rep: this.rep, missoes: this.missoes, feitas: this.feitas, contador: this.contador, recrutas: this.recrutas.map((r) => r.paraSalvar()) };
  }
}

export { NOMES, SPRITES, ONDE_VIVEM, ONDE_RESGATAR };
