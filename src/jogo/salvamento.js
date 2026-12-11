// =====================================================================
// SALVAMENTO (localStorage, 3 espaços)
// O mundo é gerado sempre igual a partir da semente; o save guarda só o
// que MUDOU depois da geração (árvores cortadas, portas, construções,
// frutos colhidos...), mais o jogador, a mochila, os contêineres já
// abertos, os itens no chão, as habilidades e a base.
// =====================================================================
import { Inventario, MOCHILA } from './inventario.js';
import { carregarPessoas } from './pessoas.js';

const PREFIXO = 'necrotic_save_';
const VERSAO = 1;
export const ESPACOS = 3;

export function listarSaves() {
  const r = [];
  for (let i = 1; i <= ESPACOS; i++) {
    try {
      const txt = localStorage.getItem(PREFIXO + i);
      if (!txt) { r.push({ espaco: i, vazio: true }); continue; }
      const d = JSON.parse(txt);
      r.push({ espaco: i, vazio: false, nome: d.personagem.nome, origem: d.personagem.origem, dia: d.dia, quando: d.quando, sprite: d.personagem.sprite, visual: d.personagem.visual ?? null });
    } catch { r.push({ espaco: i, vazio: true, corrompido: true }); }
  }
  return r;
}

export function apagarSave(i) { try { localStorage.removeItem(PREFIXO + i); } catch {} }
export function lerSave(i) { try { return JSON.parse(localStorage.getItem(PREFIXO + i)); } catch { return null; } }

export function salvar(jogo) {
  const { mundo: m, jogador: j } = jogo;
  const d = {
    versao: VERSAO,
    quando: Date.now(),
    dia: (jogo.diasVividos ?? 0) + 1,
    personagem: jogo.personagem,
    tempo: jogo.tempo,
    diasVividos: jogo.diasVividos ?? 0,
    jogador: { x: j.x, y: j.y, arma: j.arma, escudo: j.escudo, angulo: j.angulo, conjunto: j.conjunto, reserva: j.reserva, agachado: j.agachado, equip: j.equip },
    horda: jogo.horda?.paraSalvar(),
    fauna: jogo.fauna?.paraSalvar(),
    campanha: jogo.campanha?.paraSalvar(),
    tutorial: jogo.tutorial?.paraSalvar(),
    construcao: jogo.construcao.paraSalvar(),
    faccao: jogo.faccao?.paraSalvar(),
    setGanho: jogo.setGanho, sineteGanho: jogo.sineteGanho, lendariosAchados: [...(jogo.lendariosAchados ?? [])],
    bencaoAte: jogo.combate?.bencaoAte ?? 0,
    cinto: jogo.cinto,
    diario: jogo.diario?.paraSalvar(),
    sobrevivencia: jogo.sobrevivencia.paraSalvar(),
    inventario: jogo.inventario.paraSalvar(),
    habilidades: jogo.habilidades.paraSalvar(),
    base: jogo.base ? jogo.base.predio.id : null,
    mudancas: [...m.mudancasObj.entries()],
    construido: [...m.construido],
    conteineres: [...m.conteineres.entries()].map(([k, c]) => [k, c.inv ? c.inv.paraSalvar() : null, c.titulo ?? null, !!c.vazio]),
    itensChao: m.itensChao.map((it) => [it.id, it.qtd, Math.round(it.x), Math.round(it.y)]),
    lugaresVistos: [...jogo.lugaresVistos],
    oracoes: [...jogo.oracoes.entries()],
    reliquias: jogo.reliquias ?? 0,
  };
  try {
    localStorage.setItem(PREFIXO + jogo.espaco, JSON.stringify(d));
    return true;
  } catch (e) {
    console.warn('[save] não deu para salvar', e);
    return false;
  }
}

// Aplica um save num jogo recém-criado (mundo já gerado)
export function aplicarSave(jogo, d) {
  const { mundo: m, jogador: j } = jogo;
  jogo.tempo = d.tempo;
  jogo.diasVividos = d.diasVividos;
  j.x = j.px = d.jogador.x; j.y = j.py = d.jogador.y;
  j.arma = d.jogador.arma; j.escudo = d.jogador.escudo; j.angulo = d.jogador.angulo ?? j.angulo;
  j.conjunto = d.jogador.conjunto ?? 0; j.reserva = d.jogador.reserva ?? { arma: 'maos', escudo: null }; j.agachado = !!d.jogador.agachado;
  if (d.jogador.equip) Object.assign(j.equip, d.jogador.equip);
  jogo.horda?.carregar(d.horda);
  if (d.fauna) jogo.fauna?.carregar(d.fauna);
  jogo.campanha?.carregar(d.campanha);
  jogo.tutorial?.carregar(d.tutorial ?? { feito: true });
  jogo.setGanho = d.setGanho ?? []; jogo.sineteGanho = !!d.sineteGanho;
  if (d.lendariosAchados) jogo.lendariosAchados = [...d.lendariosAchados];   // (lista, como em combate.largarLendario)
  if (d.faccao) carregarPessoas(jogo, d.faccao);
  if (jogo.combate) jogo.combate.bencaoAte = d.bencaoAte ?? 0;
  if (Array.isArray(d.cinto)) jogo.cinto = d.cinto.slice(0, 4);
  if (d.diario) jogo.diario.carregar(d.diario);
  jogo.sobrevivencia.carregar(d.sobrevivencia);
  const mochila = Inventario.carregar(d.inventario, MOCHILA), sobras = [];
  if (mochila.largura !== MOCHILA.largura || mochila.altura !== MOCHILA.altura) {
    // save de uma versão com mochila de outro tamanho: arruma de novo e o que sobrar fica no chão
    const nova = new Inventario(MOCHILA, mochila.pesoMax);
    for (const it of mochila.espacos) {
      const n = nova.adicionar(it.id, it.qtd);
      if (n < it.qtd) sobras.push({ id: it.id, qtd: it.qtd - n, x: d.jogador.x + (Math.random() - 0.5) * 8, y: d.jogador.y + (Math.random() - 0.5) * 8 });
    }
    jogo.inventario.copiarDe(nova);
  } else jogo.inventario.copiarDe(mochila);
  jogo.habilidades.carregar(d.habilidades);
  for (const [i, o] of d.mudancas) m.setObj(i % m.largura, Math.floor(i / m.largura), o);
  m.construido = new Set(d.construido);
  m.conteineres = new Map(d.conteineres.map(([k, inv, titulo, vazio]) => [k, { inv: inv ? Inventario.carregar(inv) : null, titulo, vazio }]));
  m.itensChao = d.itensChao.map(([id, qtd, x, y]) => ({ id, qtd, x, y })).concat(sobras);
  jogo.lugaresVistos = new Set(d.lugaresVistos);
  jogo.oracoes = new Map(d.oracoes);
  jogo.reliquias = d.reliquias;
  jogo.construcao.carregar(d.construcao, jogo);   // casas do jogador voltam a ser prédios antes da base
  if (d.base != null && m.predios[d.base]) { const p = m.predios[d.base]; p.dono = 'jogador'; jogo.base = { predio: p, nome: p.nome ?? 'Casa' }; }
}
