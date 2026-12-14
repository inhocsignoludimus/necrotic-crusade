// =====================================================================
// PARTIDA: cria o mundo, o sobrevivente e tudo que roda durante o jogo.
// O main cuida do resto (abertura, menus, pausa, morte, salvamento).
// =====================================================================
import { CONFIG } from '../config.js';
import { Camera } from '../nucleo/camera.js';
import { gerarMundo } from '../mundo/gerador.js';
import { Jogador } from '../entidades/jogador.js';
import { Hud } from '../ui/hud.js';
import { Mapa } from '../ui/mapa.js';
import { Interface } from '../ui/interface.js';
import { USAVEL } from '../ui/telaInventario.js';
import { Diario } from './diario.js';
import { procurarInteracao, interagir } from '../jogo/interacao.js';
import { Inventario, MOCHILA } from '../jogo/inventario.js';
import { ITENS, spriteIcone } from '../jogo/itens.js';
import { gerarSaque } from '../jogo/saque.js';
import { Sobrevivencia } from '../jogo/sobrevivencia.js';
import { Habilidades, FONTES_DE_PONTOS, NOS } from '../jogo/habilidades.js';
const NOS_NOME = new Proxy({}, { get: (_, k) => NOS[k]?.nome ?? k });
import { Construcao, PECAS, PLANTAS, custoReal, temMaterial, tipoConteiner, plantaDe, pecasDaPlanta } from '../jogo/construcao.js';
import { DEF_OBJ, OBJ } from '../mundo/tiles.js';
import { Horda } from './horda.js';
import { Fauna } from './fauna.js';
import { Campanha } from './campanha.js';
// jogo novo começa ao meio-dia (o relógio parte das 6h; 1 h de jogo = 60 s)
const HORA_INICIAL = (12 - 6) * 60;
import { Tutorial } from './tutorial.js';
import { mostrarVitoria } from '../ui/objetivos.js';
import { Combate } from './combate.js';
import { ARMADURAS, resumoEquip, ESPACOS_EQUIP } from './armaduras.js';
import { horaDoJogo, ehNoite, escuridao, corDoVeu } from './ciclo.js';
import { desenharEscuridao, juntarLuzes, FOCOS, FOGO_SEMPRE, DEF_PORTA_ABERTA } from '../render/luz.js';
import { difAng, linhaLivre } from './necroticos.js';
import { som } from '../nucleo/som.js';
import { converterVisual } from '../render/boneco.js';
import { LOJAS, ORDEM_BURGO, abastecer } from './comercio.js';
import { RECEITAS, motivoReceita, fazerReceita } from './oficios.js';
import { Faccoes } from './faccoes.js';
import { prepararPessoas, conversar, conversarRecruta, atualizarPessoas, carregarPessoas, desenharNpc } from './pessoas.js';

FOCOS[OBJ.FOGUEIRA] = 6; FOCOS[OBJ.LAREIRA] = 4.5; FOCOS[OBJ.VELA] = 2.5; FOGO_SEMPRE.add(OBJ.FOGUEIRA); DEF_PORTA_ABERTA.add(OBJ.PORTA_ABERTA);

import { ORIGENS } from './origens.js';
import { aplicarSave } from './salvamento.js';

const PESO_BASE = 25; // kg na mochila

// personagem: { nome, sprite, origem } · espaco: 1..3 · save: dados salvos ou null
export function criarPartida({ assets, entrada, render, toque, opcoes, personagem, espaco, save = null }) {
  const t0 = performance.now();
  const mundo = gerarMundo(CONFIG.SEMENTE);
  console.log(`[mundo] ${mundo.largura}x${mundo.altura} gerado em ${(performance.now() - t0).toFixed(0)} ms — ${mundo.predios.length} prédios, ${mundo.lugares.length} lugares, estradas ${mundo.estatisticas?.estradas}, ${mundo.itensChao.length} itens no chão`);
  const T = CONFIG.TILE;
  const jogador = new Jogador((mundo.spawn.tx + 0.5) * T, (mundo.spawn.ty + 0.5) * T);
  const camera = new Camera();
  camera.zoom = camera.alvoZoom = opcoes.zoomInicial;
  const hud = new Hud();
  hud.tempoDicas = opcoes.dicas ? (toque.ativo ? 0 : 16) : 0;
  const mapa = new Mapa(mundo, assets);

  // ---- o sobrevivente ----
  const inventario = new Inventario(MOCHILA, PESO_BASE);
  const sobrevivencia = new Sobrevivencia();
  const habilidades = new Habilidades();
  const construcao = new Construcao(mundo);
  const diario = new Diario();
  // origem escolhida: aparência, arma, kit e um nó da árvore liberado de graça
  const origem = ORIGENS.find((o) => o.id === personagem.origem) ?? ORIGENS[0];
  jogador.sprite = personagem.sprite;
  jogador.visual = converterVisual(personagem.visual ?? null, personagem.origem);
  jogador.arma = origem.arma;
  jogador.escudo = origem.escudo;
  for (const [id, q] of origem.kit) inventario.adicionar(id, q);
  // bolsa do peregrino: todo mundo começa com um pouco mais para não morrer na primeira briga (o save, se houver, substitui)
  for (const [id, q] of [['atadura', 2], ['pao', 1]]) inventario.adicionar(id, q);
  for (const id of origem.veste ?? []) jogador.equip[ARMADURAS[id].espaco] = id;
  habilidades.niveis[origem.no] = 1; habilidades.usos[origem.no] = 0;

  const jogo = {
    personagem, espaco,
    mundo, jogador, camera, entrada, hud, mapa, toque, assets,
    inventario, sobrevivencia, habilidades, construcao, diario,
    cinto: [null, null, null, null],   // atalhos 1-4 (id do item; a quantidade é a da mochila)
    ruido: 0, ruidoPico: 0,            // 0..1, lido pela barra de ruído (e pela IA na Etapa 2)
    ui: null,
    entidades: [jogador],
    interacao: null,
    loop: null,
    alfa: 0, dt: 0,
    tempo: 0,               // segundos de jogo
    base: null,             // { predio, nome } quando o jogador toma uma casa
    oracoes: new Map(),     // altar -> última vez que rezou
    lugaresVistos: new Set(),
    opcoes,
    horda: null, combate: null,
    equipResumo: resumoEquip({}),
    alvoMira: null,          // necrótico travado pela mira assistida
    flashDano: 0,
    noiteComTipos: new Set(),
    setGanho: [], sineteGanho: false,

    // Abre (e gera na 1ª vez) o conteúdo de um contêiner
    abrirConteiner(tx, ty) {
      const k = ty * mundo.largura + tx;
      let c = mundo.conteineres.get(k);
      const o = mundo.getObj(tx, ty);
      const tipo = tipoConteiner(o);
      if (!c || !c.inv) {
        const lugar = mundo.lugarEm(tx, ty);
        const predio = mundo.predioEm(tx, ty);
        let tipoLugar = lugar?.tipo ?? 'outro';
        if (predio && ['quartel', 'torre'].includes(predio.tipo)) tipoLugar = predio.tipo === 'quartel' ? 'castelo' : 'torre';
        const vazio = c?.vazio;                              // baú construído pelo jogador
        const inv = vazio ? new Inventario({ largura: 10, altura: 6 }) : gerarSaque(tipo, tipoLugar, tx, ty, CONFIG.SEMENTE);
        if (!vazio) {
          for (let i = 0; i < habilidades.bonus().saqueExtra; i++) {
            const extra = gerarSaque(tipo, tipoLugar, tx + 999 * (i + 1), ty, CONFIG.SEMENTE).espacos.find(Boolean);
            if (extra) inv.adicionar(extra.id, extra.qtd);
          }
        }
        c = { inv, titulo: tituloConteiner(DEF_OBJ[o].conteiner) };
        mundo.conteineres.set(k, c);
      }
      return c;
    },

    largarNoChao(id, qtd, x, y) {
      // junta com uma pilha igual que já esteja ali
      const perto = mundo.itensChao.find((it) => it.id === id && Math.hypot(it.x - x, it.y - y) < T * 0.6 && it.qtd + qtd <= ITENS[id].pilha);
      if (perto) perto.qtd += qtd;
      else mundo.itensChao.push({ id, qtd, x: x + (Math.random() - 0.5) * T * 0.6, y: y + (Math.random() - 0.5) * T * 0.6 });
    },

    // Experiência do personagem. Subir de nível: +1 ponto de habilidade,
    // +3% de dano, cura parte da vida e o fôlego, e um aviso grande na tela.
    ganharXp(q, motivo) {
      if (!q) return;
      hud.mostrarXp?.(q, motivo);
      const subiu = habilidades.ganharXp(q);
      if (!subiu) return;
      sobrevivencia.vida = Math.min(100, sobrevivencia.vida + 35);
      sobrevivencia.folego = 100;
      som.tocar('sino'); som.tocar('agua_benta', { vol: 0.6 });
      hud.subiuNivel?.(habilidades.nivelPersonagem);
      hud.avisar(`Nível ${habilidades.nivelPersonagem}! +1 ponto de habilidade (K) e +3% de dano`, 'habilidade');
    },

    // Bestiário: cada nota nova vale 1 ponto de habilidade
    anotarBestiario(evento, tipo) {
      if (!tipo || !diario[evento]) return;
      const novas = diario[evento](tipo);
      for (let k = 0; k < novas; k++) { hud.avisar('Bestiário: nova anotação (J)', 'habilidade'); hud.avisar(habilidades.anotacaoBestiario()); }
    },

    // Veste uma peça (do inventário, índice i); a que estava volta para a mochila
    equipar(i) {
      const s = inventario.espacos[i];
      if (!s) return false;
      const a = ARMADURAS[s.id];
      if (!a) return false;
      inventario.removerDoEspaco(i, 1);
      const ant = jogador.equip[a.espaco];
      jogador.equip[a.espaco] = s.id;
      if (ant && !inventario.adicionar(ant, 1)) jogo.largarNoChao(ant, 1, jogador.x, jogador.y);
      hud.avisar(`Vestiu: ${a.nome}`);
      return true;
    },
    desequipar(espaco) {
      const id = jogador.equip[espaco];
      if (!id) return false;
      if (!inventario.adicionar(id, 1)) { hud.avisar('Sem espaço na mochila'); return false; }
      jogador.equip[espaco] = null;
      return true;
    },

    // Água benta, incenso e relicário
    usarRito(i) {
      const s = inventario.espacos[i];
      const id = s.id, b = habilidades.bonus();
      if (id === 'agua_benta') {
        // Bênção da Arma: com arma de corpo a corpo na mão, unge a lâmina
        if (habilidades.tem('bencao_arma') && jogador.defArma.tipo === 'corpo' && jogador.arma !== 'maos' && !jogo.combate.armaBenta) {
          inventario.removerDoEspaco(i, 1);
          jogo.combate.bencaoAte = jogo.tempo + 60 + 30 * habilidades.nivel('bencao_arma');
          som.tocar('agua_benta'); hud.avisar('A arma foi benzida: fere os mortos em dobro por um tempo.');
          return;
        }
        inventario.removerDoEspaco(i, 1);
        jogo.combate.lancarAguaBenta(jogo.miraAtual ?? { x: jogador.x + Math.cos(jogador.angulo) * T * 4, y: jogador.y + Math.sin(jogador.angulo) * T * 4 });
        return;
      }
      if (id === 'incenso') {
        inventario.removerDoEspaco(i, 1);
        const nv = habilidades.nivel('incenso');
        jogo.horda.circulos.push({ x: jogador.x, y: jogador.y, r: (3 + nv) * T, ate: jogo.tempo + 30 + 15 * nv, tipo: 'incenso' });
        for (const a of habilidades.registrar('incenso_queimado')) hud.avisar(a);
        hud.avisar('O incenso queima: os mortos evitam a fumaça.');
        return;
      }
      if (id === 'reliquia') {
        if (!habilidades.tem('consagrar')) { hud.avisar('O relicário protege da peste. Com "Consagrar o Chão" ele santifica um círculo.'); return; }
        if (jogo.tempo < (jogo.consagrarPronto ?? 0)) { hud.avisar('O chão ainda não pode ser consagrado de novo.'); return; }
        const nv = habilidades.nivel('consagrar');
        jogo.consagrarPronto = jogo.tempo + 180;
        jogo.horda.circulos.push({ x: jogador.x, y: jogador.y, r: 4 * T, ate: jogo.tempo + 60 + 30 * nv, tipo: 'consagrado' });
        som.tocar('sino');
        for (const a of habilidades.registrar('circulo_consagrado')) hud.avisar(a);
        hud.avisar('Solo consagrado: os mortos não entram no círculo.');
      }
    },

    usarItem(i) {
      const s = inventario.espacos[i];
      if (!s) return;
      const def = ITENS[s.id];
      if (def.tipo === 'armadura') return jogo.equipar(i);
      if (def.tipo === 'rito') return jogo.usarRito(i);
      const b = habilidades.bonus();
      const sangrava = sobrevivencia.sangrando;
      // Relíquias: com um relicário na mochila a água ruim faz menos mal
      const resistencia = b.reliquia && inventario.contar('reliquia') ? 1 - 0.35 * b.reliquia : 1;
      const msg = sobrevivencia.consumir(s.id, { ...b, resistencia });
      jogo.tutorial?.marco('usou_item');
      inventario.removerDoEspaco(i, 1);
      if (def.vira && !inventario.adicionar(def.vira, 1)) jogo.largarNoChao(def.vira, 1, jogador.x, jogador.y);
      hud.avisar(msg);
      // eventos de uso para a árvore de habilidades
      if (def.tipo === 'medico' && def.efeitos?.paraSangue) {
        for (const a of habilidades.registrar('atadura')) hud.avisar(a);
        if (sangrava) for (const a of habilidades.registrar('ferida_tratada')) hud.avisar(a);
      }
    },

    // Aba Ofícios: faz a receita (vira ação demorada; andar cancela)
    fazerOficio(id) {
      const rec = RECEITAS.find((r) => r.id === id);
      if (!rec || jogador.acao) return;
      const m = motivoReceita(jogo, rec);
      if (m) { hud.avisar(m); return; }
      jogador.acao = { texto: `Fazendo: ${rec.nome.toLowerCase()}...`, duracao: rec.tempo * habilidades.bonus().tempoConstrucao, t: 0, aoTerminar: () => {
        if (motivoReceita(jogo, rec)) { hud.avisar('Faltou material'); return; }
        fazerReceita(jogo, rec);
        if (rec.estacao === 'bigorna') som.tocar('acerto_metal');
      } };
    },

    trocarConjunto() {
      jogador.trocarConjunto();
      const nome = jogador.arma === 'maos' ? 'mãos nuas' : ITENS['arma_' + jogador.arma].nome;
      hud.avisar(`Conjunto ${jogador.conjunto === 1 ? 'II' : 'I'}: ${nome}`);
    },

    // Entrada nova no diário, com o dia e a fase atuais
    escrever(gatilho, dados = {}) {
      const r = hud.relogio(jogo);
      return diario.registrar(gatilho, { arma: nomeArma(jogador.arma), ...dados }, r.dia, r.fase);
    },
  };
  hud.jogo = jogo;
  jogo.npcs = criarMercadores(mundo);
  jogo.lojas = new Map();
  jogo.horda = new Horda(jogo);
  jogo.fauna = new Fauna(jogo);
  jogo.faccao = new Faccoes(jogo);
  jogo.combate = new Combate(jogo);
  jogo.repelir = (n) => jogo.horda.repelir(n);
  prepararPessoas(jogo);
  const ui = new Interface(jogo);
  jogo.ui = ui;
  jogo.campanha = new Campanha(jogo);
  jogo.tutorial = new Tutorial(jogo);
  jogo.campanha.aoVencer = (d) => mostrarVitoria(d);
  if (toque) toque.sobreUi = (x, y) => ui.regioes.some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  render.definirMundo(mundo);
  if (save) {
    aplicarSave(jogo, save);
    if (jogo.cinto.every((c) => !c)) {   // save antigo, sem cinto
      const ids = [...new Set(inventario.espacos.filter((s) => s && USAVEL.has(ITENS[s.id].tipo)).map((s) => s.id))];
      ids.slice(0, 4).forEach((id, k) => (jogo.cinto[k] = id));
    }
    jogo.baseAnotada = jogo.base;
  } else {
    // cinto inicial: o que der para usar do kit
    const ids = [...new Set(inventario.espacos.filter((s) => s && USAVEL.has(ITENS[s.id].tipo)).map((s) => s.id))];
    ids.slice(0, 4).forEach((id, k) => (jogo.cinto[k] = id));
    jogo.tempo = HORA_INICIAL;           // começa ao meio-dia: 6 min até o pôr do sol, 8 até a noite
    jogo.escrever('inicio');
    jogo.baseAnotada = null;
    // primeira vez: oferece o tutorial (dá para pular a qualquer hora)
    ui.abrirConversa({
      titulo: 'Bem-vindo', sub: 'Necrotic Crusade',
      texto: 'Primeira vez por estas terras? Posso mostrar o básico: andar, pegar, comer, lutar e construir. Leva uns três minutos.',
      opcoes: [
        { texto: 'Quero o tutorial', fn: () => { ui.fecharEsquerdo(); jogo.tutorial.comecar(); } },
        { texto: 'Já sei jogar', fn: () => { ui.fecharEsquerdo(); jogo.tutorial.feito = true; hud.avisar('O objetivo atual fica no canto de cima, com a seta.'); } },
      ],
    });
  }
  camera.centrar(jogador.x, jogador.y);
  mundo.registrando = true;            // a partir daqui, mudanças no mundo vão para o save

  const algumaTela = () => ui.algumPainel || mapa.aberto;

  // Etapa 2 da planta: ergue o próximo passo da obra (peça ou telhado)
  function comecarPeca(o, seguindo) {
    const b = habilidades.bonus();
    const passo = construcao.proximoPasso(o, jogador, b);
    if (passo.erro) { if (!seguindo) hud.avisar(passo.erro); jogo.obraSeguindo = null; return; }
    if (!temMaterial(inventario, passo.custo)) {
      hud.avisar('Falta material: ' + Object.entries(passo.custo).map(([k, v]) => `${v} ${ITENS[k].nome.toLowerCase()}`).join(', '));
      jogo.obraSeguindo = null; return;
    }
    jogo.obraSeguindo = o;
    jogador.acao = { texto: `Erguendo ${passo.nome.toLowerCase()}...`, duracao: (passo.telhado ? 3.5 : 1.3) * b.tempoConstrucao, t: 0, aoTerminar: () => {
      const p2 = construcao.proximoPasso(o, jogador, habilidades.bonus());
      if (p2.erro || !temMaterial(inventario, p2.custo)) { jogo.obraSeguindo = null; return; }
      const pronta = construcao.erguer(o, p2, inventario, jogo);
      jogo.ruidoPico = Math.max(jogo.ruidoPico, 0.55);
      som.tocar('porta', { vol: 0.6 });
      for (const a of habilidades.registrar('peca_base')) hud.avisar(a);
      if (p2.custo.madeira) for (const a of habilidades.registrar('peca_madeira')) hud.avisar(a);
      if (pronta) {
        jogo.obraSeguindo = null;
        hud.avisar(`${plantaDe(o).nome} pronta!${jogo.base?.predio.id === o.predioId ? ' Agora é a sua base.' : ''}`, 'habilidade');
      }
    } };
  }
  const travado0 = () => mapa.aberto || sobrevivencia.morto;

  jogo.atualizar = function atualizar(dt) {
    jogo.tempo += dt;
    const b = habilidades.bonus();
    inventario.pesoMax = PESO_BASE + b.pesoExtra;
    let mira = camera.telaParaMundo(entrada.mouse.x, entrada.mouse.y);
    // toque: a mira vem do analógico direito; parado, olha para onde anda
    if (toque.ativo) {
      const tq = entrada.toque;
      const d = tq.mira.ativa ? tq.mira : (Math.hypot(tq.mover.x, tq.mover.y) > 0.15 ? tq.mover : null);
      mira = d ? { x: jogador.x + d.x * T * 4, y: jogador.y + d.y * T * 4 } : { x: jogador.x + Math.cos(jogador.angulo) * T, y: jogador.y + Math.sin(jogador.angulo) * T };
      // no modo construção, a mira é o ponto tocado
      if (construcao.ativo) mira = camera.telaParaMundo(entrada.mouse.x, entrada.mouse.y);
    }

    // ---- mira assistida ----
    // celular: trava sozinha no necrótico mais próximo (o botão Atacar só dispara);
    // computador (opção): arco e besta puxam para quem estiver perto do cursor.
    jogo.alvoMira = null;
    if (!construcao.ativo && !sobrevivencia.morto) {
      const arma = jogador.defArma;
      const alcance = (arma.tipo === 'corpo' ? Math.max(arma.alcance + 2.5, 4) : arma.alcance) * T;
      if (toque.ativo) {
        const tq = entrada.toque;
        const mov = Math.hypot(tq.mover.x, tq.mover.y) > 0.15 ? Math.atan2(tq.mover.y, tq.mover.x) : jogador.angulo;
        const ref = tq.mira.ativa ? Math.atan2(tq.mira.y, tq.mira.x) : mov;
        // sem analógico de mira: o necrótico mais próximo em qualquer direção (à frente desempata)
        const alvo = escolherAlvo(jogo, ref, 180, alcance);
        if (alvo) { mira = { x: alvo.x, y: alvo.y - T * 0.5 }; jogo.alvoMira = alvo; }
      } else if (opcoes.miraAssistida && arma.tipo !== 'corpo') {
        let melhor = null, md = 1.6 * T;
        for (const n of jogo.horda.lista) {
          if (n.morto || n.caido > 0) continue;
          const d = Math.hypot(n.x - mira.x, n.y - T * 0.5 - mira.y);
          if (d < md && Math.hypot(n.x - jogador.x, n.y - jogador.y) < alcance) { md = d; melhor = n; }
        }
        if (melhor) { mira = { x: melhor.x, y: melhor.y - T * 0.5 }; jogo.alvoMira = melhor; }
      }
    }
    jogo.miraAtual = mira;

    // ---- interface (painéis, teclas da UI, mouse sobre a UI) ----
    const rUi = ui.atualizar(dt, entrada);
    camera.aplicarRoda(mapa.aberto ? 0 : rUi.roda);
    if (!mapa.aberto && !sobrevivencia.morto) {
      if (entrada.apertou('KeyC')) { jogador.agachado = !jogador.agachado; hud.avisar(jogador.agachado ? 'Agachado: devagar e em silêncio' : 'De pé'); }
      if (entrada.apertou('KeyQ') && !rUi.consumiuQ && !construcao.ativo) jogo.trocarConjunto();
      if (!construcao.ativo && !rUi.consumiuNum) for (let k = 0; k < 4; k++) if (entrada.apertou('Digit' + (k + 1))) ui.usarCinto(k);
    }

    // ---- jogador (o jogo não pausa com os painéis abertos) ----
    const travado = mapa.aberto || sobrevivencia.morto;
    jogador.podeCorrer = sobrevivencia.podeCorrer();
    jogo.equipResumo = resumoEquip(jogador.equip);
    jogo.setValdemonte = jogo.equipResumo.setCompleto.includes('valdemonte');
    jogador.multVel = jogo.equipResumo.velocidade * (jogador.defEscudo?.lentidao ?? 1);
    // Ladainha: segurar Z reza em voz alta e os mortos por perto hesitam
    jogador.rezando = habilidades.tem('ladainha') && entrada.tecla('KeyZ') && !travado0() && !jogador.acao;
    jogador.bloquearAtaque = ui.capturaMouse || construcao.ativo || !!jogador.acao;
    if (!travado) jogador.atualizar(dt, entrada, mundo, entrada.mouse.dentro || toque.ativo ? mira : null);
    camera.atualizar(dt, entrada.mouse.dentro && !algumaTela() && !toque.ativo ? entrada.mouse : null);
    // passos (som): mais forte correndo, quase nada agachado
    if (jogador.movendo && !jogador.agachado) {
      jogo.tPasso = (jogo.tPasso ?? 0) - dt;
      if (jogo.tPasso <= 0) { jogo.tPasso = jogador.correndo ? 0.28 : 0.42; som.tocar('passo', { vol: jogador.correndo ? 1.2 : 0.7 }); }
    }
    const foraDeCasa = !mundo.predioEm(jogador.tx, jogador.ty);
    const rel = foraDeCasa ? b.foraDeCasa : 1;
    sobrevivencia.atualizar(dt, { correndo: jogador.correndo && jogador.movendo, mult: { folego: b.folego * jogo.equipResumo.folego, fome: b.fome * rel, sede: b.sede * rel, cansaco: b.cansaco, danoFome: b.danoFome } });

    // ---- necróticos e combate ----
    if (!sobrevivencia.morto) {
      jogo.combate.atualizar(dt);
      jogo.horda.atualizar(dt);
      jogo.fauna.atualizar(dt);
      jogo.campanha.atualizar(dt);
      jogo.tutorial.atualizar(dt);
      atualizarPessoas(jogo, dt);
    }
    if (jogador.rezando) {
      sobrevivencia.cansaco = Math.min(100, sobrevivencia.cansaco + 1.5 * dt);
      const r = (5 + habilidades.nivel('ladainha')) * T;
      for (const n of jogo.horda.lista) {
        if (n.morto || n.chefe || n.caido > 0 || Math.hypot(n.x - jogador.x, n.y - jogador.y) > r) continue;
        if (!n.hesitou) { n.hesitou = true; for (const a of habilidades.registrar('hesitacao')) hud.avisar(a); }
        n.hesita = Math.max(n.hesita, 0.25);
      }
    }
    // perigo por perto (borda vermelha da HUD) e noite com eles (bestiário)
    const h = horaDoJogo(jogo.tempo);
    // ambiente e música acompanham a hora; luta contra chefe por perto troca a música
    const chefePerto = jogo.horda.lista.some((n) => n.chefe && !n.morto && n.desperto && Math.hypot(n.x - jogador.x, n.y - jogador.y) < 30 * T);
    som.ambiente(ehNoite(h) ? 'noite' : 'dia');
    som.musica(chefePerto ? 'chefe' : ehNoite(h) ? 'noite' : 'dia');
    jogo.perigoPerto = jogo.horda.lista.some((n) => !n.morto && (n.estado === 'perseguir' || n.estado === 'atacar') && Math.hypot(n.x - jogador.x, n.y - jogador.y) < 10 * T);
    if (ehNoite(h)) for (const n of jogo.horda.lista) if (!n.morto && Math.hypot(n.x - jogador.x, n.y - jogador.y) < 12 * T) jogo.noiteComTipos.add(n.tipo);
    // ---- frio: à noite ao relento sobe; fogo, abrigo e sol fazem descer ----
    {
      const bio = mundo.getBioma(jogador.tx, jogador.ty)?.tipo;
      const abrigo = !!mundo.predioEm(jogador.tx, jogador.ty);
      let fogo = false;
      for (let dy = -4; dy <= 4 && !fogo; dy++) for (let dx = -4; dx <= 4; dx++) if (mundo.getObj(jogador.tx + dx, jogador.ty + dy) === OBJ.FOGUEIRA || (mundo.getObj(jogador.tx + dx, jogador.ty + dy) === OBJ.LAREIRA && abrigo)) { fogo = true; break; }
      const clima = { montanha: 2, planalto: 1.4, deserto: 1.3, pantano: 1.1, colinas: 1.1 }[bio] ?? 1;
      const neve = mundo.defChao(jogador.tx, jogador.ty).sprite?.includes('neve') || mundo.defChao(jogador.tx, jogador.ty).sprite === 'gelo';
      const roupa = Math.max(0.15, 1 - 0.13 * jogo.equipResumo.calor) * (1 - 0.15 * habilidades.nivel('resistir_inverno'));
      let taxa;   // por minuto
      if (fogo) taxa = -25;
      else if (abrigo) taxa = -12;
      else if (ehNoite(h)) taxa = 8 * clima * (neve ? 1.6 : 1) * roupa;
      else taxa = neve ? 3 * roupa : -10;
      sobrevivencia.frio = Math.max(0, Math.min(100, sobrevivencia.frio + taxa * dt / 60));
      if (sobrevivencia.frio >= 85 && !jogo.avisouFrio) { jogo.avisouFrio = true; hud.avisar('Está congelando! Fogo, abrigo ou roupa quente.', 'perigo'); }
      if (sobrevivencia.frio < 60) jogo.avisouFrio = false;
    }
    sobrevivencia.armaBenta = jogo.combate.armaBenta;
    // Vigília: cada hora acordado à noite conta
    if (ehNoite(h)) { const hr = Math.floor(h); if (hr !== jogo.horaVigilia) { if (jogo.horaVigilia != null) for (const a of habilidades.registrar('hora_noite')) hud.avisar(a); jogo.horaVigilia = hr; } }
    else jogo.horaVigilia = null;
    jogador.escondidoNoEscuro = escuridao(h) > 0.5 && inventario.contar('lanterna') + inventario.contar('vela') === 0 && !mundo.predioEm(jogador.tx, jogador.ty);
    // ruído: andar, correr, agachar; golpes e portas dão picos que decaem em 0,8 s
    let ruidoBase = !jogador.movendo ? 0.04 : jogador.agachado ? 0.16 : jogador.correndo ? 0.78 : 0.42;
    if (jogador.acao && /Cortando|Quebrando|Erguendo/.test(jogador.acao.texto)) ruidoBase = Math.max(ruidoBase, 0.6);
    if (jogador.eventos.includes('golpe')) jogo.ruidoPico = Math.max(jogo.ruidoPico, Math.min(1, 0.5 + 0.06 * (jogador.defArma.barulho ?? 4)));
    jogo.ruidoPico = Math.max(0, jogo.ruidoPico - dt / 0.8);
    const alvoRuido = Math.max(ruidoBase, jogo.ruidoPico);
    jogo.ruido = alvoRuido > jogo.ruido ? alvoRuido : Math.max(alvoRuido, jogo.ruido - dt / 0.8);
    jogador.eventos.length = 0;   // (Etapa 2: golpes que acertam viram eventos de habilidade)

    // relicário novo na mochila conta para o nó Relíquias
    const nRel = inventario.contar('reliquia');
    if (nRel > (jogo.reliquias ?? 0)) {
      for (const a of habilidades.registrar('reliquia_achada', nRel - (jogo.reliquias ?? 0))) hud.avisar(a);
      jogo.escrever('reliquia');
    }
    jogo.reliquias = nRel;

    // ---- dias sobrevividos: ponto de habilidade (até o ciclo dia/noite existir, 1 dia = 24 min) ----
    const dia = Math.floor(jogo.tempo / FONTES_DE_PONTOS.DURACAO_DIA_S);
    if (dia > (jogo.diasVividos ?? 0)) {
      jogo.diasVividos = dia;
      hud.avisar(habilidades.diaSobrevivido());
      for (const a of habilidades.registrar('noite_sobrevivida')) hud.avisar(a);
      if (foraDeCasa) for (const a of habilidades.registrar('noite_relento')) hud.avisar(a);
      jogo.escrever('noite');
      for (const t of jogo.noiteComTipos) jogo.anotarBestiario('noiteComEles', t);
      if (jogo.base && !jogo.brechaNaBase) for (const a of habilidades.registrar('noite_sem_brecha')) hud.avisar(a);
      jogo.brechaNaBase = false;
      jogo.noiteComTipos.clear();
    }

    // ---- diário: ferida grave, quase-morte, base nova ----
    if (sobrevivencia.vida < 35 && !jogo.marcouFerida) { jogo.marcouFerida = true; jogo.escrever('ferida'); }
    if (sobrevivencia.vida > 60) jogo.marcouFerida = false;
    if (sobrevivencia.vida < 15 && sobrevivencia.vida > 0 && !jogo.marcouQuaseMorte) { jogo.marcouQuaseMorte = true; jogo.escrever('quase_morte'); }
    if (sobrevivencia.vida > 50) jogo.marcouQuaseMorte = false;
    if (jogo.base && jogo.base !== jogo.baseAnotada) { jogo.escrever('base'); jogo.baseAnotada = jogo.base; }

    // ---- ação em andamento (cortar, rezar, encher...) ----
    if (jogador.acao) {
      if (jogador.movendo) { jogador.acao = null; hud.avisar('Interrompido'); }
      else if ((jogador.acao.t += dt) >= jogador.acao.duracao) { const a = jogador.acao; jogador.acao = null; a.aoTerminar(); }
    }

    // ---- construção ----
    if (construcao.ativo && !algumaTela() && entrada.apertou('KeyX')) { construcao.alternarModo(); hud.avisar(construcao.modo === 'planta' ? 'Planta: escolha a casa inteira (1-4), R gira a porta' : 'Construção livre: peça por peça'); }
    if (construcao.ativo && !algumaTela() && construcao.modo === 'planta') {
      for (let k = 0; k < PLANTAS.length; k++) if (entrada.apertou('Digit' + (k + 1))) construcao.planta = k;
      if (entrada.apertou('KeyQ')) construcao.planta = (construcao.planta + 1) % PLANTAS.length;
      if (entrada.apertou('KeyR') && !rUi.consumiuR) construcao.girar();
      construcao.mirarPlanta(jogador, mira);
      if (entrada.mouse.cliqueEsq && !ui.capturaMouse) { const r = construcao.colocarPlanta(); if (r) hud.avisar(r.texto ?? r); }
    } else if (construcao.ativo && !algumaTela()) {
      for (let k = 0; k < PECAS.length; k++) if (entrada.apertou('Digit' + (k + 1))) construcao.peca = k;
      if (entrada.apertou('KeyQ')) construcao.peca = (construcao.peca + 1) % PECAS.length;
      construcao.mirar(jogador, mira);
      if (entrada.mouse.cliqueEsq && !jogador.acao && !ui.capturaMouse) {
        // erguer leva um tempinho (Construção de Base encurta)
        const alvo = construcao.alvo, peca = PECAS[construcao.peca];
        if (peca.no && !habilidades.tem(peca.no)) hud.avisar(`Precisa do nó ${NOS_NOME[peca.no]}`);
        else if (!alvo?.ok) hud.avisar(alvo?.motivo);
        else if (!temMaterial(inventario, custoReal(peca, b))) hud.avisar('Falta material: ' + Object.entries(custoReal(peca, b)).map(([k, v]) => `${v} ${ITENS[k].nome.toLowerCase()}`).join(', '));
        else jogador.acao = { texto: `Erguendo ${peca.nome.toLowerCase()}...`, duracao: 1.4 * b.tempoConstrucao, t: 0, aoTerminar: () => {
          construcao.alvo = alvo;
          const r = construcao.construir(inventario, habilidades.bonus());
          if (r?.ok) {
            hud.avisar(r.texto);
            jogo.campanha.marco('construiu');
            for (const a of habilidades.registrar('peca_base')) hud.avisar(a);
            if (peca.custo.madeira) for (const a of habilidades.registrar('peca_madeira')) hud.avisar(a);
          } else if (r) hud.avisar(r);
        } };
      }
      if (entrada.mouse.cliqueDir && !ui.capturaMouse) { const r = construcao.desmontar(inventario); if (r) hud.avisar(r); }
    }

    // ---- interação ----
    jogo.interacao = mapa.aberto || construcao.ativo || jogador.acao ? null : procurarInteracao(jogo);
    // mercador por perto: E negocia
    if (!mapa.aberto && !jogador.acao && !construcao.ativo) {
      let perto = null, dp = 2.3 * T;
      for (const n of jogo.npcs) {
        if (Math.abs(n.x - jogador.x) > 3 * T || Math.abs(n.y - jogador.y) > 3 * T) continue;
        const d = Math.hypot(n.x - jogador.x, n.y - jogador.y);
        if (d < dp) { dp = d; perto = n; }
      }
      for (const n of perto ? [perto] : []) {
        {
          const so = n.loja && !n.missao;
          jogo.interacao = { tipo: so ? 'loja' : 'falar', npc: n, ref: { x: n.x, y: n.y - T }, texto: so ? `Negociar com ${n.artigo} ${n.nome}` : `Falar com ${n.artigo ?? ''} ${n.nome}`.replace('  ', ' ') };
          break;
        }
      }
      for (const r of jogo.faccao.recrutas) if (!r.escolta && Math.hypot(r.x - jogador.x, r.y - jogador.y) < 1.4 * T) jogo.interacao = { tipo: 'recruta', rec: r, ref: { x: r.x, y: r.y - T }, texto: `Ordens para ${r.nome}` };
    }
    // obra (planta riscada) por perto: E ergue a próxima peça
    if (!mapa.aberto && !jogador.acao) {
      const o = construcao.obraPerto(jogador);
      if (o) {
        const pl = plantaDe(o), passo = construcao.proximoPasso(o, jogador, b);
        const custo = passo.custo ? ' — ' + Object.entries(passo.custo).map(([k, v]) => `${v} ${ITENS[k].nome.toLowerCase()}`).join(', ') : '';
        jogo.interacao = { tipo: 'obra', obra: o, ref: { x: (o.x + pl.w / 2) * T, y: (o.y + pl.h / 2) * T }, texto: passo.erro ?? `Erguer ${passo.nome.toLowerCase()}${custo} (faltam ${construcao.faltando(o)})` };
      }
    }
    // obra seguindo sozinha: parado e com material, a próxima peça sobe
    if (jogo.obraSeguindo && !jogador.acao) {
      if (jogador.movendo || !construcao.obraPerto(jogador)) jogo.obraSeguindo = null;
      else comecarPeca(jogo.obraSeguindo, true);
    }
    // Arauto caído por perto: exorcizar tem prioridade
    if (!mapa.aberto && !jogador.acao) {
      const caido = jogo.horda.lista.find((n) => n.caido > 0 && Math.hypot(n.x - jogador.x, n.y - jogador.y) < 1.8 * T);
      if (caido) jogo.interacao = { tipo: 'exorcizar', ref: caido, texto: inventario.contar('agua_benta') ? 'Aspergir água benta' : 'Rezar sobre o corpo' };
      else {
        const bicho = jogo.fauna.carcacaPerto(jogador.x, jogador.y);
        if (bicho) jogo.interacao = { tipo: 'esfolar', ref: bicho, texto: `Esfolar ${bicho.def.artigo} ${bicho.def.nome.toLowerCase()}` };
        else if (jogo.campanha.pertoDoAltar(jogador.x, jogador.y) && !jogo.campanha.vigilia && !jogo.campanha.marcos.has('rito_quebrado')) {
          const f = jogo.campanha.falta();
          jogo.interacao = { tipo: 'altar', texto: f.length ? 'Altar do rito (falta ' + f.join(', ') + ')' : 'Acender o altar e começar a vigília' };
        }
      }
    }
    for (const tecla of ['E', 'R']) {
      if (!entrada.apertou('Key' + tecla)) continue;
      if (tecla === 'E' && rUi.consumiuE) continue;
      if (tecla === 'R' && rUi.consumiuR) continue;   // R girou o item que está na mão
      // com o inventário aberto, E fecha (o painel não interage com o mundo)
      if (tecla === 'E' && ui.direito) { ui.fecharInventario(); continue; }
      if (!jogo.interacao) continue;
      const alvo = jogo.interacao;
      if (alvo.tipo === 'falar') { if (tecla === 'E') conversar(jogo, alvo.npc); continue; }
      if (alvo.tipo === 'recruta') { if (tecla === 'E') conversarRecruta(jogo, alvo.rec); continue; }
      if (alvo.tipo === 'loja') {
        if (tecla !== 'E') continue;
        const n = alvo.npc, dia = jogo.diasVividos ?? 0;
        let l = jogo.lojas.get(n.chave);
        if (!l || l.dia !== dia) { l = { dia, inv: abastecer(n.loja, dia + n.k * 101, CONFIG.SEMENTE) }; jogo.lojas.set(n.chave, l); }
        ui.abrirConteiner({ inv: l.inv, titulo: n.nome, tx: n.tx, ty: n.ty, loja: n.loja });
        continue;
      }
      if (alvo.tipo === 'obra') { if (tecla === 'E') comecarPeca(alvo.obra, false); continue; }
      if (alvo.tipo === 'altar') {
        if (tecla === 'E') jogo.campanha.acenderAltar();
        continue;
      }
      if (alvo.tipo === 'esfolar') {
        if (tecla !== 'E') continue;
        const bicho = alvo.ref;
        jogador.acao = { texto: 'Esfolando...', duracao: 2, t: 0, aoTerminar: () => { if (!bicho.esfolado) jogo.fauna.esfolar(bicho); } };
        continue;
      }
      if (alvo.tipo === 'exorcizar') {
        if (tecla !== 'E') continue;
        const n = alvo.ref;
        if (inventario.contar('agua_benta')) { inventario.remover('agua_benta', 1); jogo.combate.exorcizar(n); }
        else jogador.acao = { texto: 'Rezando sobre o corpo...', duracao: 2.5 * b.tempoReza, t: 0, aoTerminar: () => {
          if (n.caido > 0) { jogo.combate.exorcizar(n); for (const a of habilidades.registrar('oracao')) hud.avisar(a); }
          else hud.avisar('Tarde demais: ele se levantou.');
        } };
        continue;
      }
      const ev = interagir(jogo, alvo, tecla);
      if (!ev) continue;
      if (ev.texto) hud.avisar(ev.texto);
      if (ev.som === 'porta') { jogo.ruidoPico = Math.max(jogo.ruidoPico, 0.75); som.tocar('porta'); }
      if (ev.acao) jogador.acao = { ...ev.acao, t: 0 };
      if (ev.abrir) { ev.abrir.tx = alvo.tx; ev.abrir.ty = alvo.ty; ui.abrirConteiner(ev.abrir); }
    }

    // ---- lugares: banner e experiência de exploração ----
    const lugar = mundo.lugarEm(jogador.tx, jogador.ty);
    if (lugar && !jogo.lugaresVistos.has(lugar.nome)) {
      jogo.lugaresVistos.add(lugar.nome);
      const msg = habilidades.lugarDescoberto();
      if (msg) hud.avisar(msg);
      if (jogo.lugaresVistos.size > 1) jogo.ganharXp(8, 'lugar novo');
      const r = hud.relogio(jogo);
      diario.visitar(lugar.nome, lugar.tipo, r.dia);
      const g = ['capela', 'igreja', 'mosteiro'].includes(lugar.tipo) ? 'lugar_sagrado' : lugar.tipo === 'cidade' ? 'lugar_cidade'
        : ['ruina', 'cidade_caida'].includes(lugar.tipo) ? 'lugar_ruina' : lugar.tipo === 'castelo' ? 'lugar_castelo' : 'lugar';
      jogo.escrever(g, { lugar: lugar.nome });
    }
    hud.avisarLugar(lugar ?? mundo.getBioma(jogador.tx, jogador.ty));
    hud.atualizar(dt, entrada);
    toque.sincronizar({ modoTela: algumaTela(), textoR: jogo.interacao?.textoR, construindo: construcao.ativo, itemNaMao: !!ui.mao || (construcao.ativo && construcao.modo === 'planta') });
  }

  jogo.desenhar = function desenhar(alfa, dtReal) {
    jogo.alfa = alfa;
    jogo.dt = dtReal;
    // câmera cravada na posição interpolada do jogador (a mesma do desenho)
    // com um painel aberto, a câmera põe o jogador na metade livre da tela
    ui.desvio += (ui.alvoDesvio() - ui.desvio) * (1 - Math.exp(-10 * Math.min(0.1, dtReal || 0)));
    if (Math.abs(ui.desvio - ui.alvoDesvio()) < 0.5) ui.desvio = ui.alvoDesvio();
    camera.seguir(jogador.px + (jogador.x - jogador.px) * alfa + ui.desvio / camera.zoom, jogador.py + (jogador.y - jogador.py) * alfa, dtReal);
    // itens no chão visíveis entram na lista de entidades (ordenados pela base)
    const v = camera.visivel(T * 2);
    jogo.entidades = [jogador];
    for (const n of jogo.horda.lista) if (n.x > v.x0 - T * 4 && n.x < v.x1 + T * 4 && n.y > v.y0 - T * 4 && n.y < v.y1 + T * 4) jogo.entidades.push(n);
    for (const n of jogo.fauna.lista) if (n.x > v.x0 - T * 2 && n.x < v.x1 + T * 2 && n.y > v.y0 - T * 2 && n.y < v.y1 + T * 2) jogo.entidades.push(n);
    { const al = jogo.campanha.entidade(); if (al && al.x > v.x0 - T * 3 && al.x < v.x1 + T * 3 && al.y > v.y0 - T * 3 && al.y < v.y1 + T * 3) jogo.entidades.push(al); }
    jogo.entidades.push(...jogo.combate.entidadesDesenho(), jogo.horda.entidadeRastros());
    for (const n of jogo.npcs) if (n.x > v.x0 && n.x < v.x1 && n.y > v.y0 && n.y < v.y1) jogo.entidades.push(n.ent);
    for (const r of jogo.faccao.recrutas) jogo.entidades.push(r);
    for (const it of mundo.itensChao) {
      if (it.x < v.x0 || it.x > v.x1 || it.y < v.y0 || it.y > v.y1) continue;
      jogo.entidades.push({ x: it.x, y: it.y - T * 0.25, desenhar: (ctx, a, x, y) => desenharItemNoChao(ctx, a, it, x, y, jogo.tempo) });
    }
    render.desenhar(jogo);
    const ctx = render.ctx;
    // noite: véu escuro com furos de luz; olhos dos noturnos brilham por cima
    const h = horaDoJogo(jogo.tempo), esc = escuridao(h);
    if (esc > 0.01) {
      desenharEscuridao(ctx, render, camera, esc, corDoVeu(h), juntarLuzes(jogo), jogo.tempo);
      ctx.save(); ctx.setTransform(render.dpr, 0, 0, render.dpr, 0, 0); camera.aplicar(ctx);
      ctx.fillStyle = '#ff3b22';
      for (const n of jogo.horda.lista) {
        if (n.morto || n.caido > 0 || (n.tipo !== 'noturno' && !(n.chefe && n.fase === 2))) continue;   // montado: os olhos já estão na arte
        if (n.x < v.x0 || n.x > v.x1 || n.y < v.y0 || n.y > v.y1) continue;
        const nx = Math.round(n.px + (n.x - n.px) * alfa), ny = Math.round(n.py + (n.y - n.py) * alfa);
        if (Math.sin(n.angulo) < -0.5) continue;   // de costas
        ctx.globalAlpha = esc;
        ctx.fillRect(nx - 2, ny - (n.chefe ? 38 : 21), 1, 1); ctx.fillRect(nx + 1, ny - (n.chefe ? 38 : 21), 1, 1);
      }
      ctx.restore();
    }
    // obras riscadas (peças que faltam, em fantasma) e a planta sob o mouse
    desenharObras(ctx, render, camera, jogo, assets);
    // marcador do alvo da mira assistida
    if (jogo.alvoMira && !jogo.alvoMira.morto) {
      const n = jogo.alvoMira;
      ctx.save(); ctx.setTransform(render.dpr, 0, 0, render.dpr, 0, 0); camera.aplicar(ctx);
      const nx = Math.round(n.px + (n.x - n.px) * alfa), ny = Math.round(n.py + (n.y - n.py) * alfa);
      ctx.strokeStyle = 'rgba(240,200,110,0.85)'; ctx.lineWidth = 1 / camera.zoom;
      const r = n.raio + 4, cy = ny - T * 0.6;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        ctx.beginPath(); ctx.moveTo(nx + sx * r, cy + sy * (r - 3)); ctx.lineTo(nx + sx * r, cy + sy * r); ctx.lineTo(nx + sx * (r - 3), cy + sy * r); ctx.stroke();
      }
      ctx.restore();
    }
    // frio forte: borda azulada
    if (sobrevivencia.frio > 50) {
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      const w = ctx.canvas.width, hh = ctx.canvas.height, g = ctx.createRadialGradient(w / 2, hh / 2, Math.min(w, hh) * 0.4, w / 2, hh / 2, Math.max(w, hh) * 0.72);
      g.addColorStop(0, 'rgba(150,190,230,0)'); g.addColorStop(1, `rgba(150,190,230,${(sobrevivencia.frio - 50) / 50 * 0.35})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, hh); ctx.restore();
    }
    // golpe recebido: borda vermelha rápida
    if (jogo.flashDano > 0) {
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      const w = ctx.canvas.width, hh = ctx.canvas.height, g = ctx.createRadialGradient(w / 2, hh / 2, Math.min(w, hh) * 0.35, w / 2, hh / 2, Math.max(w, hh) * 0.7);
      g.addColorStop(0, 'rgba(150,0,0,0)'); g.addColorStop(1, `rgba(150,0,0,${jogo.flashDano})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, hh); ctx.restore();
    }
    // peça fantasma da construção
    if (construcao.ativo && construcao.modo === 'livre' && construcao.alvo) render.desenharFantasma(construcao, PECAS[construcao.peca], temMaterial(inventario, custoReal(PECAS[construcao.peca], habilidades.bonus())));
    ctx.setTransform(render.dpr, 0, 0, render.dpr, 0, 0);
    ui.desenhar(ctx, render.largura, render.altura, assets);
    mapa.desenhar(ctx, render.largura, render.altura, jogador, jogo.base);
    desenharBarraChefe(ctx, render, jogo);
    if (!ui.direito && !mapa.aberto) desenharRastreador(ctx, render, jogo);
    ui.desenharTopo(ctx, render.largura, render.altura, assets);
  }


  return jogo;
}
const FEMININAS = new Set(['espada', 'adaga', 'faca', 'falcata', 'maca', 'lanca', 'foice', 'alabarda', 'besta', 'espada_longa', 'besta_pesada']);
function nomeArma(id) {
  if (id === 'maos') return 'as mãos nuas';
  const nome = (ITENS['arma_' + id]?.nome ?? 'arma').toLowerCase();
  return `${FEMININAS.has(id) || ITENS['arma_' + id]?.feminina ? 'uma' : 'um'} ${nome}`;
}
function tituloConteiner(tipo) {
  return { bau: 'Baú', barril: 'Barril', caixote: 'Caixote', armario: 'Armário', estante: 'Estante', prateleira: 'Prateleira', cama: 'Cama', arsenal: 'Suporte de armas', barraca: 'Banca' }[tipo] ?? 'Contêiner';
}

// Item no chão: o ícone com uma sombra, balançando de leve
function desenharItemNoChao(ctx, assets, it, x, y, tempo) {
  const spr = assets.get(spriteIcone(it.id));
  const e = assets.escalaArte;
  const bob = Math.round(Math.sin(tempo * 3 + it.x) * 1) * e;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 2 * e, 6 * e, 2 * e, 0, 0, Math.PI * 2); ctx.fill();
  if (spr.imagens) ctx.drawImage(spr.imagens[0], Math.round(x - 6 * e), Math.round(y - 10 * e + bob), 12 * e, 12 * e);
}


// Necrótico mais indicado para a mira assistida: à frente (cone em graus), no alcance, com vista livre
function escolherAlvo(jogo, ref, cone, alcance) {
  const { jogador: j, mundo } = jogo, T = CONFIG.TILE;
  let melhor = null, nota = Infinity;
  for (const n of jogo.combate.alvos()) {
    if (n.morto || n.caido > 0 || n.estado === 'escondido') continue;
    const dx = n.x - j.x, dy = n.y - j.y, d = Math.hypot(dx, dy);
    if (d > alcance) continue;
    const da = Math.abs(difAng(Math.atan2(dy, dx), ref));
    if (da > cone * Math.PI / 180 && d > 1.5 * T) continue;
    if (!linhaLivre(mundo, j.x, j.y, n.x, n.y)) continue;
    const k = d / T + da * 0.8 + (n.animal ? 4 : 0);   // a distância manda; a direção só desempata; necrótico antes de bicho
    if (k < nota) { nota = k; melhor = n; }
  }
  return melhor;
}

// Barra do chefe no alto da tela (sem números)
function desenharBarraChefe(ctx, render, jogo) {
  const ativo = (c) => c && !c.morto && c.desperto && c.distJog(jogo) <= 26;
  const c = ativo(jogo.horda.chefe) ? jogo.horda.chefe : ativo(jogo.horda.errante) ? jogo.horda.errante : null;
  if (!c) return;
  const s = Math.max(1, Math.floor(Math.min(render.largura / 640, render.altura / 360)));
  const w = 200 * s, x = Math.round(render.largura / 2 - w / 2), y = 40 * s;
  ctx.save(); ctx.setTransform(render.dpr, 0, 0, render.dpr, 0, 0);
  ctx.fillStyle = 'rgba(10,8,6,0.75)'; ctx.fillRect(x - 2 * s, y - 2 * s, w + 4 * s, 10 * s);
  const fr = c.fase === 1 ? c.vidaCavalo / c.vidaCavaloMax : c.vida / c.vidaMax;
  ctx.fillStyle = c.fase === 1 ? '#5a4a3e' : '#8a1f16'; ctx.fillRect(x, y, Math.max(0, w * fr), 6 * s);
  ctx.font = `700 ${7 * s}px Cinzel, Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  const nome = c.fase === 1 ? 'O ' + c.def.nome : c.def.nomePe;
  ctx.fillStyle = '#000'; ctx.fillText(nome, x + w / 2 + 1, y - 3 * s + 1);
  ctx.fillStyle = '#e6d6b0'; ctx.fillText(nome, x + w / 2, y - 3 * s);
  ctx.restore();
}

// Fantasmas das obras: o contorno da planta e as peças que ainda faltam
function desenharObras(ctx, render, camera, jogo, assets) {
  const c = jogo.construcao, T = CONFIG.TILE;
  const planta = c.ativo && c.modo === 'planta' && c.alvoPlanta;
  if (!planta && !c.obras.some((o) => !o.pronta)) return;
  ctx.save(); ctx.setTransform(render.dpr, 0, 0, render.dpr, 0, 0); camera.aplicar(ctx);
  ctx.lineWidth = 1 / camera.zoom;
  const fantasma = (peca, tx, ty, alfa) => {
    const def = DEF_OBJ[PECAS.find((q) => q.id === peca).obj];
    ctx.globalAlpha = alfa;
    assets.desenharTile(ctx, def.sprite, (tx + 0.5) * T, (ty + 0.5) * T, T);
  };
  for (const o of c.obras) {
    if (o.pronta) continue;
    const pl = plantaDe(o);
    ctx.globalAlpha = 0.5; ctx.strokeStyle = '#e8d49a'; ctx.setLineDash([3, 2]);
    ctx.strokeRect(o.x * T + 0.5, o.y * T + 0.5, pl.w * T - 1, pl.h * T - 1);
    ctx.setLineDash([]);
    for (const p of o.pecas) if (!p.feita) fantasma(p.peca, p.tx, p.ty, 0.35 + 0.1 * Math.sin(jogo.tempo * 3));
  }
  if (planta) {
    const a = c.alvoPlanta, pl = PLANTAS[c.planta];
    ctx.globalAlpha = 1;
    ctx.fillStyle = a.ok ? 'rgba(90,200,90,0.18)' : 'rgba(220,70,60,0.2)';
    ctx.fillRect(a.x * T, a.y * T, pl.w * T, pl.h * T);
    ctx.strokeStyle = a.ok ? 'rgba(140,240,140,0.9)' : 'rgba(255,120,100,0.9)';
    ctx.strokeRect(a.x * T + 0.5, a.y * T + 0.5, pl.w * T - 1, pl.h * T - 1);
    for (const p of pecasDaPlanta(pl, a.x, a.y, c.ladoPorta)) fantasma(p.peca, p.tx, p.ty, 0.55);
    ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(220,60,50,0.45)';
    for (const [i, j] of a.ruins) ctx.fillRect(i * T, j * T, T, T);
  }
  ctx.restore();
}

// Mercadores: um atrás de cada banca do Burgo e o irmão Gualter na porta da igreja do mosteiro
function criarMercadores(mundo) {
  const T = CONFIG.TILE, npcs = [];
  const colocar = (loja, tx, ty, k, artigo = 'o') => {
    if (!mundo.dentro(tx, ty) || mundo.getObj(tx, ty)) return;
    mundo.setObj(tx, ty, OBJ.OCUPADO);   // ninguém atravessa o mercador
    const L = LOJAS[loja];
    const n = { loja, nome: L.nome, artigo, tx, ty, k, chave: loja + '#' + k, x: (tx + 0.5) * T, y: (ty + 0.5) * T, sprite: L.sprite };
    n.ent = { x: n.x, y: n.y, desenhar: (ctx, assets, x, y) => desenharNpc(ctx, assets, n, x, y) };
    npcs.push(n);
  };
  const burgo = mundo.lugares.find((l) => l.tipo === 'cidade');
  if (burgo) {
    let k = 0;
    for (let ty = burgo.y; ty < burgo.y + burgo.h; ty++) for (let tx = burgo.x; tx < burgo.x + burgo.w; tx++) {
      if (mundo.getObj(tx, ty) !== OBJ.BARRACA) continue;
      const loja = ORDEM_BURGO[k % ORDEM_BURGO.length];
      if (!mundo.getObj(tx, ty - 1)) colocar(loja, tx, ty - 1, k); else colocar(loja, tx, ty + 1, k);
      k++;
    }
  }
  const igreja = mundo.predios.find((p) => p.tipo === 'igreja' && /Mosteiro/.test(p.nome ?? ''));
  if (igreja) { const f = igreja.portas[0].fora; colocar('irmao', f.tx + 1, f.ty + 1, 0, 'o'); }
  return npcs;
}

// Missões ativas, embaixo do relógio (no máximo 3)
function desenharRastreador(ctx, render, jogo) {
  const F = jogo.faccao, lista = F.missoes.slice(0, 3);
  if (!lista.length) return;
  const s = Math.max(1, Math.floor(Math.min(render.largura / 640, render.altura / 360)));
  ctx.save(); ctx.setTransform(render.dpr, 0, 0, render.dpr, 0, 0);
  ctx.textAlign = 'right'; ctx.textBaseline = 'top';
  let y = 92 * s;
  for (const ms of lista) {
    const pronta = F.pronta(ms);
    ctx.font = `700 ${Math.round(6.3 * s)}px Cinzel, Georgia, serif`;
    const x = render.largura - 6 * s;
    ctx.fillStyle = '#000'; ctx.fillText((pronta ? '◆ ' : '◇ ') + ms.titulo, x + 1, y + 1);
    ctx.fillStyle = pronta ? '#f0d060' : '#e6d6b0'; ctx.fillText((pronta ? '◆ ' : '◇ ') + ms.titulo, x, y);
    ctx.font = `italic ${Math.round(6 * s)}px Alegreya, Georgia, serif`;
    const p = pronta ? `pronta: fale com ${ms.deNome}` : F.progresso(ms);
    ctx.fillStyle = '#000'; ctx.fillText(p, x + 1, y + 8 * s + 1);
    ctx.fillStyle = '#b8ab8c'; ctx.fillText(p, x, y + 8 * s);
    y += 18 * s;
  }
  ctx.restore();
}
