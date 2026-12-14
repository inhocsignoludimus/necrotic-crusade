// =====================================================================
// PESSOAS (Etapa 5): quem não é morto.
//   - Capitão Ordonho (Guarda do Burgo), perto da fonte da praça.
//   - Irmão Gualter (Irmandade): mercador do mosteiro e também dá missões.
//   - Sobreviventes (Andarilhos) em aldeias e lugares do mapa: pedem um
//     favor e, se você ajudar (ou der comida), aceitam seguir você.
//   - Recrutas: entidades/recruta.js. Ordens pela conversa.
// Tudo que é conversa passa por conversar(): monta as falas e opções.
// =====================================================================
import { CONFIG } from '../config.js';
import { OBJ, DEF_OBJ } from '../mundo/tiles.js';
import { ITENS } from './itens.js';
import { LOJAS, abastecer } from './comercio.js';
import { FACCOES, palavraRep, NOMES, SPRITES, ONDE_VIVEM } from './faccoes.js';
import { Recruta } from '../entidades/recruta.js';
import { passavel } from './necroticos.js';
import { criarRNG } from '../util.js';
import { quadroVestido } from '../render/armadura.js';
import { folhaDe, visualPadrao, OPCOES_KIT, visualDeNpc } from '../render/boneco.js';
const OPCOES_PANO = OPCOES_KIT.pano;

const T = CONFIG.TILE;
const COMIDA = ['pao', 'pao_azimo', 'queijo', 'carne_seca', 'carne_assada', 'maca', 'frutas', 'feijao', 'tamaras', 'figos', 'peixe_assado', 'peixe_salgado'];

// Um NPC parado (desenho e colisão)
export function criarNpc(jogo, d) {
  const n = { ...d, x: (d.tx + 0.5) * T, y: (d.ty + 0.5) * T, chave: d.chave ?? `${d.tipo}#${d.nome}` };
  n.ent = { x: n.x, y: n.y, desenhar: (ctx, assets, x, y) => desenharNpc(ctx, assets, n, x, y) };
  if (!jogo.mundo.getObj(d.tx, d.ty)) { jogo.mundo.setObj(d.tx, d.ty, OBJ.OCUPADO); n.bloqueio = true; }
  jogo.npcs.push(n);
  return n;
}
export function desenharNpc(ctx, assets, n, x, y) {
  if (!n.visual?.kit) { const d = visualDeNpc(n.sprite, n.nome); n.visual = d.v; n.equipVisual = d.equip; }   // NPC de folha pronta: boneco no mesmo estilo
  const { s, id } = folhaDe(assets, n.sprite, n.visual);
  if (n.visual?.kit && s?.imagens && s.folha) {
    const [qw] = s.folha.quadro, [pxp, pyp] = s.folha.pes;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(x, y, qw * 0.28, qw * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(quadroVestido(s, id, 0, 0, n.equipVisual ?? {}, null), Math.round(x - pxp), Math.round(y - pyp));
  } else assets.desenharPersonagem(ctx, n.sprite, Math.round(x), Math.round(y), T, { direcao: 0, quadro: 0 });
  // missão a oferecer (marca clara) ou pronta para entregar (dourada)
  if (n.marca) {
    ctx.fillStyle = n.marca === 'pronta' ? '#f0d060' : '#e8e0c8';
    const yy = Math.round(y - 30 + Math.sin(performance.now() / 300) * 1.5);
    ctx.fillRect(Math.round(x) - 1, yy, 2, 5); ctx.fillRect(Math.round(x) - 1, yy + 6, 2, 2);
  }
}
function tirarNpc(jogo, n) {
  if (n.bloqueio && jogo.mundo.getObj(n.tx, n.ty) === OBJ.OCUPADO) jogo.mundo.setObj(n.tx, n.ty, OBJ.NADA);
  jogo.npcs = jogo.npcs.filter((q) => q !== n);
}

// tile livre perto do centro de um lugar
export function lugarLivre(jogo, L) {
  const m = jogo.mundo, cx = L.x + (L.w >> 1), cy = L.y + (L.h >> 1);
  for (let r = 0; r < 20; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const tx = cx + dx, ty = cy + dy;
    if (passavel(m, tx, ty) && !m.getObj(tx, ty) && !m.getTeto(tx, ty) && !m.defChao(tx, ty).agua) return { tx, ty };
  }
  return { tx: cx, ty: cy };
}

export function prepararPessoas(jogo) {
  const m = jogo.mundo;
  jogo.lugarLivre = (L) => lugarLivre(jogo, L);
  jogo.ehConteiner = (o) => !!DEF_OBJ[o]?.conteiner;
  jogo.criarSobrevivente = (d) => criarSobrevivente(jogo, d);
  // Capitão perto da fonte do Burgo
  const burgo = m.lugares.find((l) => l.tipo === 'cidade');
  if (burgo) {
    let pos = null;
    for (let ty = burgo.y; ty < burgo.y + burgo.h && !pos; ty++) for (let tx = burgo.x; tx < burgo.x + burgo.w; tx++) if (m.getObj(tx, ty) === OBJ.FONTE) { pos = { tx, ty: ty + 2 }; break; }
    pos ??= lugarLivre(jogo, burgo);
    if (m.getObj(pos.tx, pos.ty)) pos = lugarLivre(jogo, { x: pos.tx - 3, y: pos.ty - 3, w: 6, h: 6 });
    criarNpc(jogo, { tipo: 'missao', faccao: 'guarda', nome: 'Capitão Ordonho', artigo: 'o', sprite: 'pers_guard_3', tx: pos.tx, ty: pos.ty, chave: 'capitao' });
  }
  // o irmão do mosteiro também dá missões
  const irmao = jogo.npcs.find((n) => n.loja === 'irmao');
  if (irmao) { irmao.faccao = 'irmandade'; irmao.missao = true; irmao.chave = 'irmao'; }
  // sobreviventes espalhados
  const rng = criarRNG(CONFIG.SEMENTE + 555);
  ONDE_VIVEM.forEach((nomeL, k) => {
    const L = m.lugares.find((l) => l.nome === nomeL);
    if (!L) return;
    const [nome, sexo] = NOMES[(k * 3 + 1) % NOMES.length];
    const p = lugarLivre(jogo, L);
    criarSobrevivente(jogo, { nome, sexo, tx: p.tx, ty: p.ty, rng });
  });
}

function criarSobrevivente(jogo, { nome, sexo, tx, ty, resgate = null, rng = Math.random }) {
  const sprite = SPRITES[Math.floor(rng() * SPRITES.length)];
  const visual = visualPadrao(sexo === 'm' ? 'f' : 'm', ['campones', 'carpinteiro', 'barbeiro'][Math.floor(rng() * 3)], rng);   // sobrevivente montado com o kit (sexo: 'm' = mulher nos nomes)
  visual.corRoupa = OPCOES_PANO[Math.floor(rng() * OPCOES_PANO.length)];
  return criarNpc(jogo, { tipo: 'sobrevivente', faccao: 'andarilhos', nome, artigo: sexo === 'm' ? 'a' : 'o', sprite, visual, tx, ty, resgate, chave: `sob#${nome}` });
}

export function maxRecrutas(jogo) { return 1 + jogo.habilidades.nivel('recrutar') + (jogo.habilidades.tem('senhor_burgo') ? 2 : 0); }

// ---------- conversa ----------
export function conversar(jogo, n) {
  const F = jogo.faccao, ui = jogo.ui, inv = jogo.inventario;
  const sub = n.faccao ? `${FACCOES[n.faccao].nome} · ${palavraRep(F.rep[n.faccao])}` : '';
  const fechar = { texto: 'Até mais', fn: () => ui.fecharEsquerdo() };
  const abrir = (texto, opcoes) => ui.abrirConversa({ npc: n, titulo: n.nome, sub, texto, opcoes: [...opcoes, fechar] });
  const opcoes = [];

  // missões dele: entregar ou acompanhar
  const minhas = F.missoes.filter((ms) => ms.de === n.chave);
  for (const ms of minhas) {
    if (F.pronta(ms)) opcoes.push({ texto: `Entregar: ${ms.titulo}`, fn: () => { F.entregar(ms); atualizarMarcas(jogo); conversar(jogo, n); } });
    else opcoes.push({ texto: `${ms.titulo} (${F.progresso(ms)})`, desligada: true, porque: 'Ainda não está pronta' });
  }
  // oferta de missão
  const of = F.oferta(n);
  if (of) opcoes.push({ texto: `Trabalho: ${of.titulo}`, fn: () => abrir(of.texto + `  (${of.moedas} moedas${of.premio ? ' e ' + ITENS[of.premio[0]].nome.toLowerCase() : ''})`, [
    { texto: 'Aceito', fn: () => { F.aceitar(n, of); atualizarMarcas(jogo); conversar(jogo, n); } },
    { texto: 'Agora não', fn: () => conversar(jogo, n) },
  ]) });
  // loja
  if (n.loja) opcoes.unshift({ texto: 'Negociar', fn: () => abrirLoja(jogo, n) });
  // sobrevivente: recrutar / resgate
  if (n.tipo === 'sobrevivente') {
    if (n.resgate) {
      const ms = F.missoes.find((q) => q.id === n.resgate);
      opcoes.unshift({ texto: 'Venha, eu te levo ao Burgo', fn: () => { comecarEscolta(jogo, n, ms); ui.fecharEsquerdo(); } });
      return abrir('Graças a Deus, gente viva! Achei que ia morrer aqui sozinho. Me tira daqui?', opcoes);
    }
    const vagas = maxRecrutas(jogo) - F.recrutas.filter((r) => !r.morto).length;
    const ajudou = F.feitas.some((f) => f.de === n.chave) || F.rep.andarilhos >= 25;
    const comida = COMIDA.find((id) => inv.contar(id) >= 1);
    const podeComida = COMIDA.reduce((s2, id) => s2 + inv.contar(id), 0) >= 2;
    if (vagas <= 0) opcoes.push({ texto: 'Venha comigo', desligada: true, porque: `Você já tem recrutas demais (Recrutar aumenta)` });
    else if (ajudou) opcoes.push({ texto: 'Venha comigo', fn: () => recrutar(jogo, n) });
    else opcoes.push({ texto: 'Venha comigo (dar 2 comidas)', desligada: !podeComida, porque: 'Precisa de 2 comidas na mochila', fn: () => {
      let falta = 2; for (const id of COMIDA) { falta -= inv.remover(id, falta); if (!falta) break; }
      for (const a of jogo.habilidades.registrar('doacao_comida')) jogo.hud.avisar(a);
      recrutar(jogo, n);
    } });
    void comida;
    const fala = ajudou ? 'Você me ajudou quando ninguém ajudava. Se precisar de mais um braço, conte comigo.' : 'Não confio em quem chega armado. Mas fome fala mais alto... e você parece saber se virar.';
    return abrir(fala, opcoes);
  }
  const falas = {
    capitao: F.rep.guarda >= 25 ? 'O Burgo deve a você. Os portões estão abertos e os mercadores sabem disso.' : 'Se quer ficar dentro dos muros, faça por merecer. Sempre tem trabalho para quem tem coragem.',
    irmao: 'Paz e bem. Os mortos não pisam este chão sagrado. O que posso fazer por você?',
  };
  abrir(falas[n.chave] ?? 'Sim?', opcoes);
}

function abrirLoja(jogo, n) {
  const dia = jogo.diasVividos ?? 0;
  let l = jogo.lojas.get(n.chaveLoja ?? n.chave);
  if (!l || l.dia !== dia) { l = { dia, inv: abastecer(n.loja, dia + (n.k ?? 0) * 101, CONFIG.SEMENTE) }; jogo.lojas.set(n.chaveLoja ?? n.chave, l); }
  jogo.ui.abrirConteiner({ inv: l.inv, titulo: n.nome, tx: n.tx, ty: n.ty, loja: n.loja });
}

// ordens a um recruta
export function conversarRecruta(jogo, r) {
  const ui = jogo.ui, hab = jogo.habilidades;
  const ordem = (o, texto) => ({ texto, desligada: r.ordem === o, fn: () => {
    r.ordem = o; if (o === 'aqui') r.posto = { x: r.x, y: r.y };
    for (const a of hab.registrar('ordem')) jogo.hud.avisar(a);
    ui.fecharEsquerdo(); jogo.hud.avisar(`${r.nome}: ${r.tarefa}`);
  } });
  const humor = r.moral >= 2 ? 'Firme.' : r.moral >= 1 ? 'Cansado, mas aqui.' : 'Com fome. Não aguento muito assim.';
  ui.abrirConversa({ npc: r, titulo: r.nome, sub: `Recruta · ${r.tarefa} · ${humor}`, texto: r.ordem === 'seguir' ? 'Estou com você. Para onde?' : 'Ordens?', opcoes: [
    ordem('seguir', 'Me siga'),
    ordem('aqui', 'Fique de guarda aqui'),
    { ...ordem('base', 'Vá para a base e vigie'), desligada: r.ordem === 'base' || !jogo.base, porque: 'Você ainda não tem base' },
    { texto: 'Pode ir embora', fn: () => { dispensar(jogo, r); ui.fecharEsquerdo(); } },
    { texto: 'Nada', fn: () => ui.fecharEsquerdo() },
  ] });
}

function recrutar(jogo, n) {
  const F = jogo.faccao;
  const r = new Recruta({ nome: n.nome, sprite: n.sprite, visual: n.visual, x: n.x, y: n.y + T, arma: ['porrete', 'lanca', 'machado', 'faca'][F.recrutas.length % 4] });
  F.recrutas.push(r);
  tirarNpc(jogo, n);
  F.mudarRep('andarilhos', 5);
  for (const a of jogo.habilidades.registrar('recrutado')) jogo.hud.avisar(a);
  jogo.hud.avisar(`${n.nome} agora segue você (E perto dele dá ordens)`, 'habilidade');
  jogo.ganharXp?.(15, 'companheiro');
  jogo.escrever('recrutado', { quem: n.nome });
  jogo.ui.fecharEsquerdo();
}

function dispensar(jogo, r) {
  const F = jogo.faccao;
  F.recrutas = F.recrutas.filter((q) => q !== r);
  F.mudarRep('andarilhos', -8);
  const p = { tx: r.tx, ty: r.ty };
  const s2 = criarSobrevivente(jogo, { nome: r.nome, sexo: r.visual?.sexo ?? 'h', tx: p.tx, ty: p.ty }); s2.sprite = r.sprite; s2.visual = r.visual;
  jogo.hud.avisar(`${r.nome} seguiu o próprio caminho.`);
}

// resgate: o sobrevivente vira um acompanhante até o Burgo
function comecarEscolta(jogo, n, ms) {
  const r = new Recruta({ nome: n.nome, sprite: n.sprite, visual: n.visual, x: n.x, y: n.y, arma: 'faca' });
  r.escolta = ms?.id ?? null;
  jogo.faccao.recrutas.push(r);
  tirarNpc(jogo, n);
  if (ms) ms.npcSeguindo = true;
  jogo.hud.avisar(`${n.nome} vem com você. Leve até o Burgo de Santa Cruz.`, 'habilidade');
}

// ---------- tick ----------
export function atualizarPessoas(jogo, dt) {
  const F = jogo.faccao, m = jogo.mundo;
  for (const r of F.recrutas) r.atualizar(dt, jogo);
  // escoltados que chegaram ao Burgo
  for (const r of F.recrutas) {
    if (!r.escolta || r.morto) continue;
    const L = m.lugarEm(r.tx, r.ty);
    if (L?.tipo === 'cidade') {
      const ms = F.missoes.find((q) => q.id === r.escolta);
      if (ms) { ms.chegou = true; jogo.hud.avisar(`${r.nome} está a salvo. Fale com ${ms.deNome}.`, 'habilidade'); }
      F.recrutas = F.recrutas.filter((q) => q !== r);
      const s = criarSobrevivente(jogo, { nome: r.nome, sexo: r.visual?.sexo ?? 'h', tx: r.tx, ty: r.ty });
      s.sprite = r.sprite; s.visual = r.visual;
      F.feitas.push({ titulo: 'resgatado', de: s.chave, faccao: 'andarilhos' });   // agora confia em você
      break;
    }
  }
  // mortos saem da lista
  if (F.recrutas.some((r) => r.morto)) {
    for (const r of F.recrutas) if (r.morto && r.escolta) { const ms = F.missoes.find((q) => q.id === r.escolta); if (ms) { F.missoes = F.missoes.filter((q) => q !== ms); F.mudarRep(ms.faccao, -10); jogo.hud.avisar('A missão de resgate falhou.', 'perigo'); } }
    F.recrutas = F.recrutas.filter((r) => !r.morto);
  }
  // um dia novo: cada recruta come uma comida (mochila, depois baú da base)
  const dia = jogo.diasVividos ?? 0;
  for (const r of F.recrutas) {
    if (r.escolta) continue;
    if (r.ultimoDia == null) { r.ultimoDia = dia; continue; }
    if (r.ultimoDia === dia) continue;
    r.ultimoDia = dia;
    if (comerAlgo(jogo)) { r.moral = Math.min(2, r.moral + 1); }
    else {
      r.moral -= 1;
      jogo.hud.avisar(`${r.nome} passou fome.`, 'perigo');
      if (r.moral < 0 && !jogo.habilidades.tem('juramento')) { dispensar(jogo, r); jogo.hud.avisar(`${r.nome} foi embora com fome.`, 'perigo'); break; }
    }
  }
  // recrutas na base: vigiam (Vigias) e trabalham (Dividir Tarefas)
  const naBase = F.recrutas.filter((r) => r.ordem === 'base' && !r.escolta);
  if (naBase.length && jogo.base) {
    const p = jogo.base.predio, cx = (p.x + p.w / 2) * T, cy = (p.y + p.h / 2) * T;
    jogo.tVigia = (jogo.tVigia ?? 0) - dt;
    const alcance = (10 + 4 * jogo.habilidades.nivel('vigias')) * T;
    if (jogo.tVigia <= 0 && jogo.horda.lista.some((n) => !n.morto && Math.hypot(n.x - cx, n.y - cy) < alcance)) {
      jogo.tVigia = 60;
      jogo.hud.avisar(`${naBase[0].nome}: mortos perto da base!`, 'perigo');
      if (jogo.habilidades.tem('vigias')) { for (const a of jogo.habilidades.registrar('ataque_avisado')) jogo.hud.avisar(a); }
    }
    // a cada hora de jogo (60 s), quem está na base junta lenha no baú
    jogo.tTarefa = (jogo.tTarefa ?? 60) - dt * (1 + 0.25 * jogo.habilidades.nivel('dividir_tarefas'));
    if (jogo.tTarefa <= 0) {
      jogo.tTarefa = 60;
      const bau = bauDaBase(jogo);
      if (bau) { bau.inv.adicionar(Math.random() < 0.3 ? 'pedra' : 'madeira', naBase.length); for (const a of jogo.habilidades.registrar('tarefa_recruta')) jogo.hud.avisar(a); }
    }
  }
  atualizarMarcas(jogo);
}

function bauDaBase(jogo) {
  const b = jogo.base?.predio, m = jogo.mundo;
  if (!b) return null;
  for (let ty = b.y; ty < b.y + b.h; ty++) for (let tx = b.x; tx < b.x + b.w; tx++) {
    if (m.getObj(tx, ty) !== OBJ.BAU) continue;
    const c = jogo.abrirConteiner(tx, ty);
    if (c?.inv) return c;
  }
  return null;
}

function comerAlgo(jogo) {
  const inv = jogo.inventario;
  for (const id of COMIDA) if (inv.remover(id, 1)) return true;
  // baú da base
  const b = jogo.base?.predio;
  if (b) {
    const m = jogo.mundo;
    for (let ty = b.y; ty < b.y + b.h; ty++) for (let tx = b.x; tx < b.x + b.w; tx++) {
      const c = m.conteineres.get(ty * m.largura + tx);
      if (c?.inv) for (const id of COMIDA) if (c.inv.remover(id, 1)) return true;
    }
  }
  return false;
}

// marca de missão sobre os NPCs (! oferece, ! dourado = pronta para entregar)
export function atualizarMarcas(jogo) {
  const F = jogo.faccao;
  for (const n of jogo.npcs) {
    if (!n.faccao) { n.marca = null; continue; }
    const minhas = F.missoes.filter((ms) => ms.de === n.chave);
    n.marca = minhas.some((ms) => F.pronta(ms)) ? 'pronta' : (!minhas.length && F.oferta(n)) ? 'oferta' : null;
  }
}

export function carregarPessoas(jogo, d) {
  if (!d) return;
  const F = jogo.faccao;
  F.rep = { ...F.rep, ...d.rep }; F.missoes = d.missoes ?? []; F.feitas = d.feitas ?? []; F.contador = d.contador ?? 0;
  // quem foi recrutado não está mais no lugar de origem
  for (const r of d.recrutas ?? []) {
    const n = jogo.npcs.find((q) => q.nome === r.nome && q.tipo === 'sobrevivente');
    if (n) tirarNpc(jogo, n);
    F.recrutas.push(new Recruta(r));
  }
  // resgates ainda esperando no lugar
  for (const ms of F.missoes) if (ms.tipo === 'resgatar' && !ms.chegou && !ms.npcSeguindo && !jogo.npcs.some((n) => n.chave === ms.npc)) {
    const L = jogo.mundo.lugares.find((l) => l.nome === ms.onde);
    if (L) { const p = lugarLivre(jogo, L); const n = criarSobrevivente(jogo, { nome: ms.npc?.split('#')[1] ?? 'Sobrevivente', sexo: 'h', tx: p.tx, ty: p.ty, resgate: ms.id }); ms.npc = n.chave; }
  }
  atualizarMarcas(jogo);
}

export { LOJAS };
