// =====================================================================
// INTERFACE: junta HUD, painel inferior e os painéis (Inventário à
// direita; Diário, Habilidades ou Contêiner à esquerda), cuida das teclas,
// do mouse sobre a UI, do item no cursor, das dicas e do deslocamento
// da câmera quando um painel abre (o jogo NÃO pausa).
//
// Regras (ui_spec.md §2): um slot esquerdo e um direito. Abrir um painel
// do lado esquerdo fecha o outro do mesmo lado. Abrir um contêiner abre o
// Inventário. Esc fecha o que estiver aberto; sem painel, abre o menu.
// =====================================================================
import { CONFIG } from '../config.js';
import { ITENS } from '../jogo/itens.js';
import { Inventario } from '../jogo/inventario.js';
import { ARMADURAS } from '../jogo/armaduras.js';
import { precoCompra, precoVenda, LOJAS } from '../jogo/comercio.js';
import { RAMOS } from '../jogo/habilidades.js';
import { tela, dentro, COR } from './ui9.js';
import { PainelInferior, desenharIconeItem } from './painelInferior.js';
import { TelaInventario, USAVEL } from './telaInventario.js';
import { TelaHabilidades } from './telaHabilidades.js';
import { TelaDiario } from './telaDiario.js';
import { desenharDica } from './dica.js';
import { desenharConversa } from './telaConversa.js';
import { ABAS_DIARIO } from './textos.js';

export class Interface {
  constructor(jogo) {
    this.jogo = jogo;
    this.esquerdo = null;        // null | 'diario' | 'habilidades' | 'conteiner'
    this.direito = false;        // inventário aberto
    this.conteiner = null;       // { inv, titulo, tx, ty, lugar }
    this.mao = null;             // item no cursor: { item: {id, qtd, r}, origem: {area, x, y, r}, px, py, moveu }
    this.regioes = []; this.novas = [];
    this.hover = null; this.hoverId = null;
    this.desvio = 0;             // deslocamento da câmera (px de tela, suavizado)
    this.T = tela(640, 360);
    this.painel = new PainelInferior();
    this.inv = new TelaInventario(this);
    this.hab = new TelaHabilidades(this);
    this.diario = new TelaDiario(this);
  }

  reg(r) { this.novas.push(r); }
  get algumPainel() { return !!this.esquerdo || this.direito; }
  get capturaMouse() { return !!this.hover || !!this.mao; }
  get arrastandoCinto() { return !!this.mao && USAVEL.has(ITENS[this.mao.item.id].tipo); }
  botaoAtivo(id) {
    return (id === 'inventario' && this.direito) || (id === 'diario' && this.esquerdo === 'diario') || (id === 'habilidades' && this.esquerdo === 'habilidades')
      || (id === 'mapa' && this.jogo.mapa.aberto) || (id === 'construir' && this.jogo.construcao.ativo);
  }

  // ---------- abrir e fechar ----------
  abrirInventario() { this.direito = true; }
  fecharInventario() { this.devolverMao(); this.direito = false; if (this.esquerdo === 'conteiner') this.fecharEsquerdo(); }
  alternarInventario() { if (this.direito) this.fecharInventario(); else this.abrirInventario(); }
  abrirEsquerdo(qual) { if (this.esquerdo === 'conteiner') this.conteiner = null; this.esquerdo = qual; }
  fecharEsquerdo() { if (this.esquerdo === 'conteiner') { this.devolverMao(); this.conteiner = null; } this.conversa = null; this.esquerdo = null; }
  abrirConversa(c) { this.devolverMao(); this.conteiner = null; this.esquerdo = 'conversa'; this.conversa = c; }
  escolherConversa(k) {
    const o = this.conversa?.opcoes[k];
    if (!o || o.desligada) { if (o?.porque) this.jogo.hud.avisar(o.porque); return; }
    o.fn();
  }
  alternarEsquerdo(qual) { if (this.esquerdo === qual) this.fecharEsquerdo(); else this.abrirEsquerdo(qual); }
  abrirConteiner(c) {
    const j = this.jogo;
    this.esquerdo = 'conteiner'; this.conteiner = c; this.direito = true;
    if (c && c.lugar === undefined) { const l = j.mundo.lugarEm(c.tx, c.ty) ?? j.mundo.getBioma(c.tx, c.ty); c.lugar = l?.nome ?? null; }
  }
  fecharTudo() { this.devolverMao(); this.fecharEsquerdo(); this.direito = false; }

  // ---------- tick ----------
  // Devolve { consumiuE } para a partida saber que a tecla já foi usada
  atualizar(dt, entrada) {
    const j = this.jogo, { mapa, construcao } = j;
    const r = { consumiuE: false, consumiuQ: false, consumiuR: false, roda: 0 };
    this.painel.atualizar(dt, j);

    // teclas de painéis
    if (!mapa.aberto) {
      if (entrada.apertou('Tab') || entrada.apertou('KeyI')) this.alternarInventario();
      if (entrada.apertou('KeyJ')) this.alternarEsquerdo('diario');
      if (entrada.apertou('KeyK')) this.alternarEsquerdo('habilidades');
    }
    if (entrada.apertou('KeyM') && !this.mao) { if (!mapa.aberto) this.fecharTudo(); mapa.alternar(); }
    if (entrada.apertou('Escape')) {
      if (this.mao) this.devolverMao();
      else if (this.algumPainel) this.fecharTudo();
      else if (mapa.aberto) mapa.alternar();
      else if (construcao.ativo) construcao.alternar();
      else j.pedirPausa = true;
    }
    if (entrada.apertou('KeyB') && !mapa.aberto) {
      this.fecharTudo();
      construcao.alternar(); j.hud.avisar(construcao.ativo ? 'Modo construção' : 'Saiu do modo construção');
    }
    // diário aberto: Q/E trocam a aba
    if (this.esquerdo === 'diario') {
      if (entrada.apertou('KeyQ')) { this.diario.trocar(-1); r.consumiuQ = true; }
      if (entrada.apertou('KeyE')) { this.diario.trocar(1); r.consumiuE = true; }
    }
    // conversa: 1-6 escolhem; longe demais fecha
    if (this.esquerdo === 'conversa' && this.conversa) {
      for (let k = 0; k < 6; k++) if (entrada.apertou('Digit' + (k + 1))) { this.escolherConversa(k); r.consumiuNum = true; }
      const n = this.conversa?.npc;
      if (n && Math.hypot(j.jogador.x - n.x, j.jogador.y - n.y) > 3 * CONFIG.TILE) this.fecharEsquerdo();
    }
    // contêiner: Shift+E pega tudo; longe demais fecha
    if (this.esquerdo === 'conteiner' && this.conteiner) {
      if (entrada.apertou('KeyE') && (entrada.apertouComShift?.('KeyE') || entrada.tecla('ShiftLeft') || entrada.tecla('ShiftRight'))) { this.pegarTudo(); r.consumiuE = true; }
      const T0 = CONFIG.TILE, c = this.conteiner;
      if (c.tx != null && Math.hypot(j.jogador.x - (c.tx + 0.5) * T0, j.jogador.y - (c.ty + 0.5) * T0) > 2.2 * T0) this.fecharEsquerdo();
    }

    // mouse
    const { x, y } = entrada.mouse;
    this.hover = null;
    for (let k = this.regioes.length - 1; k >= 0; k--) if (dentro(x, y, this.regioes[k])) { this.hover = this.regioes[k]; break; }
    this.hoverId = this.hover?.id ?? null;
    const roda = entrada.rodaAcumulada();
    if (this.hover?.rolar || (this.hover && this.esquerdo === 'diario' && this.hover.x < this.T.l / 2)) this.diario.rolar(roda);
    else if (this.hover) { /* roda sobre a UI não dá zoom */ }
    else r.roda = roda;

    const shift = entrada.tecla('ShiftLeft') || entrada.tecla('ShiftRight');
    const ctrl = entrada.tecla('ControlLeft') || entrada.tecla('ControlRight');
    const h = this.hover;
    if (this.mao && entrada.apertou('KeyR')) { this.mao.item.r = this.mao.item.r ? 0 : 1; r.consumiuR = true; }
    if (this.mao) {
      // soltar: clique, ou largar o botão depois de arrastar
      const moveu = Math.hypot(x - this.mao.px, y - this.mao.py) > 6;
      if (moveu) this.mao.moveu = true;
      if (entrada.mouse.cliqueEsq || (!entrada.mouse.esq && this.mao.segurando && this.mao.moveu)) this.soltar(h);
      else if (!entrada.mouse.esq) this.mao.segurando = false;
      if (entrada.mouse.cliqueDir) this.devolverMao();
    } else if (h) {
      if (entrada.mouse.cliqueEsq) this.clique(h, { shift, ctrl }, entrada);
      else if (entrada.mouse.cliqueDir) this.cliqueDireito(h);
    }
    return r;
  }

  clique(h, { shift, ctrl }, entrada) {
    const j = this.jogo;
    if (h.clique) return this.botao(h.clique);
    if (h.ramo != null) { this.hab.ramo = h.ramo; return; }
    if (h.abaDiario != null) { this.diario.aba = h.abaDiario; this.diario.rolagem = 0; return; }
    if (h.abaInv) { this.inv.aba = h.abaInv; return; }
    if (h.no) {
      const hab = j.habilidades, id = h.no;
      if (hab.tem(id)) return;
      if (hab.liberar(id)) { j.hud.avisar(`Aprendeu: ${h.dicaNo.no.nome}`, 'habilidade'); }
      else if (!hab.requisitosOk(id)) j.hud.avisar('Falta pré-requisito');
      else j.hud.avisar('Sem pontos. Sobreviva mais dias e descubra lugares.');
      return;
    }
    if (h.cinto != null) { this.usarCinto(h.cinto); return; }
    if (h.area && h.item) {
      const it = h.item();
      if (shift && this.conteiner?.loja && (h.area === 'mochila' || h.area === 'conteiner')) { this.negociarRapido(h); return; }
      if (shift && this.conteiner && (h.area === 'mochila' || h.area === 'conteiner')) {
        const de = h.area === 'mochila' ? j.inventario : this.conteiner.inv, para = h.area === 'mochila' ? this.conteiner.inv : j.inventario;
        if (!de.moverPara(h.i, para)) j.hud.avisar(para === j.inventario ? 'Mochila cheia ou pesada demais' : 'Não cabe aí');
        return;
      }
      if (ctrl && it.qtd > 1 && (h.area === 'mochila' || h.area === 'conteiner')) {
        const metade = Math.floor(it.qtd / 2);
        it.qtd -= metade;
        this.mao = { item: { id: it.id, qtd: metade, r: it.r }, origem: { area: h.area, x: it.x, y: it.y, r: it.r }, daLoja: h.area === 'conteiner' && !!this.conteiner?.loja, px: entrada.mouse.x, py: entrada.mouse.y, segurando: true, moveu: false };
        return;
      }
      this.pegar(h, entrada);
    }
  }

  cliqueDireito(h) {
    const j = this.jogo, inv = j.inventario, jog = j.jogador;
    if (h.cinto != null) { j.cinto[h.cinto] = null; return; }
    if (!h.area || !h.item) return;
    if (h.area === 'conteiner' && this.conteiner?.loja) { this.negociarRapido(h); return; }
    if (h.area === 'conteiner') { const n = this.conteiner.inv.moverPara(h.i, inv); if (!n) j.hud.avisar('Mochila cheia ou pesada demais'); return; }
    if (h.area === 'mao') { if (inv.adicionar('arma_' + jog.arma, 1)) jog.arma = 'maos'; else j.hud.avisar('Sem espaço na mochila'); return; }
    if (h.area === 'escudo') { if (inv.adicionar('escudo_' + jog.escudo, 1)) jog.escudo = null; else j.hud.avisar('Sem espaço na mochila'); return; }
    if (h.area === 'equip') { j.desequipar(h.espaco); return; }
    const s = inv.espacos[h.i];
    if (!s) return;
    const def = ITENS[s.id];
    if (USAVEL.has(def.tipo) || def.tipo === 'armadura') { j.usarItem(h.i); return; }
    if (def.tipo === 'arma') { inv.removerDoEspaco(h.i, 1); const ant = jog.arma; jog.arma = def.arma; if (ant !== 'maos' && !inv.adicionar('arma_' + ant, 1)) j.largarNoChao('arma_' + ant, 1, jog.x, jog.y); j.hud.avisar(`Na mão: ${def.nome}`); return; }
    if (def.tipo === 'escudo') { inv.removerDoEspaco(h.i, 1); const ant = jog.escudo; jog.escudo = def.escudo; if (ant && !inv.adicionar('escudo_' + ant, 1)) j.largarNoChao('escudo_' + ant, 1, jog.x, jog.y); j.hud.avisar(jog.defArma.duasMaos ? `${def.nome} (nas costas: arma de duas mãos)` : `No braço: ${def.nome}`); return; }
    if (this.conteiner?.loja) { this.negociarRapido(h); return; }
    if (this.conteiner) inv.moverPara(h.i, this.conteiner.inv);
  }

  // Shift+clique ou clique direito com uma loja aberta: compra 1 (da loja) ou vende a pilha (da mochila)
  negociarRapido(h) {
    const j = this.jogo, c = this.conteiner, loja = c.loja;
    if (h.area === 'conteiner') {
      const s = c.inv.espacos[h.i]; if (!s) return;
      const preco = precoCompra(j, s.id, loja);
      if (j.inventario.contar('moedas') < preco) { j.hud.avisar(`Faltam moedas: ${ITENS[s.id].nome} custa ${preco}`); return; }
      if (j.inventario.cabe(s.id) < 1) { j.hud.avisar('Mochila cheia ou pesada demais'); return; }
      j.inventario.remover('moedas', preco);
      j.inventario.adicionar(s.id, 1); c.inv.removerDoEspaco(h.i, 1);
      j.hud.avisar(`Comprou ${ITENS[s.id].nome} por ${preco} moedas`);
      for (const a of j.habilidades.registrar('troca')) j.hud.avisar(a);
    } else if (h.area === 'mochila') {
      const s = j.inventario.espacos[h.i]; if (!s) return;
      if (s.id === 'moedas') {
        if (!LOJAS[loja].esmola) { j.hud.avisar('Moeda não se vende'); return; }
        const q = s.qtd; j.inventario.removerDoEspaco(h.i);
        j.hud.avisar(`Esmola: ${q} moedas. Deus lhe pague.`);
        for (let k = 0; k < Math.floor(q / 5); k++) for (const a of j.habilidades.registrar('doacao_mosteiro')) j.hud.avisar(a);
        return;
      }
      const q = c.inv.cabe(s.id) >= s.qtd ? s.qtd : c.inv.cabe(s.id);
      if (q < 1) { j.hud.avisar('O mercador não tem onde guardar'); return; }
      const v = q * precoVenda(j, s.id), id = s.id;
      j.inventario.removerDoEspaco(h.i, q); c.inv.adicionar(id, q);
      const entrou = j.inventario.adicionar('moedas', v); if (entrou < v) j.largarNoChao('moedas', v - entrou, j.jogador.x, j.jogador.y);
      j.hud.avisar(`Vendeu ${ITENS[id].nome}${q > 1 ? ' ×' + q : ''} por ${v} moedas`);
      for (const a of j.habilidades.registrar('troca')) j.hud.avisar(a);
    }
  }

  botao(id) {
    const j = this.jogo;
    if (id === 'pularTut') { j.tutorial?.pular(); return; }
    if (id === 'inventario') this.alternarInventario();
    else if (id === 'diario') this.alternarEsquerdo('diario');
    else if (id === 'habilidades') this.alternarEsquerdo('habilidades');
    else if (id === 'mapa') { this.fecharTudo(); j.mapa.alternar(); }
    else if (id === 'construir') { this.fecharTudo(); j.construcao.alternar(); j.hud.avisar(j.construcao.ativo ? 'Modo construção' : 'Saiu do modo construção'); }
    else if (id === 'menu') { this.fecharTudo(); j.pedirPausa = true; }
    else if (id === 'fecharInv') this.fecharInventario();
    else if (id === 'fecharCont' || id === 'fecharHab' || id === 'fecharDiario') this.fecharEsquerdo();
    else if (id === 'pegarTudo') this.pegarTudo();
    else if (id === 'fecharConv') this.fecharEsquerdo();
    else if (id.startsWith('conv_')) this.escolherConversa(Number(id.slice(5)));
    else if (id === 'conjunto') j.trocarConjunto();
    else if (id.startsWith('modo_')) { j.construcao.modo = id.slice(5); }
    else if (id.startsWith('rec_')) j.fazerOficio(id.slice(4));
    else if (id.startsWith('peca_')) j.construcao.peca = Number(id.slice(5));
    else if (id.startsWith('planta_')) j.construcao.planta = Number(id.slice(7));
  }

  // ---------- cinto ----------
  usarCinto(k) {
    const j = this.jogo, id = j.cinto[k];
    if (!id) { j.hud.avisar(`Cinto ${k + 1} vazio: arraste comida, água ou atadura para ele`); return; }
    if (this.painel.recargaCinto[k] > 0) return;
    const i = j.inventario.espacos.findIndex((s) => s && s.id === id);
    if (i < 0) { j.hud.avisar(`Acabou: ${ITENS[id].nome}`); return; }
    j.usarItem(i);
    this.painel.recargaCinto[k] = 0.6;
  }

  // ---------- arrastar ----------
  pegar(h, entrada) {
    const j = this.jogo, jog = j.jogador;
    let item = null;
    let origem = { area: h.area };
    const inv = this.invDaArea(h.area);
    let daLoja = false;
    if (inv && h.i != null && inv.espacos[h.i]) {
      const s = inv.espacos.splice(h.i, 1)[0];
      item = { id: s.id, qtd: s.qtd, r: s.r };
      origem = { area: h.area, x: s.x, y: s.y, r: s.r };
      daLoja = h.area === 'conteiner' && !!this.conteiner?.loja;
    }
    else if (h.area === 'mao' && jog.arma !== 'maos') { item = { id: 'arma_' + jog.arma, qtd: 1, r: 0 }; jog.arma = 'maos'; }
    else if (h.area === 'escudo' && jog.escudo) { item = { id: 'escudo_' + jog.escudo, qtd: 1, r: 0 }; jog.escudo = null; }
    else if (h.area === 'equip' && jog.equip[h.espaco]) { item = { id: jog.equip[h.espaco], qtd: 1, r: 0 }; jog.equip[h.espaco] = null; origem = { area: 'equip', espaco: h.espaco }; }
    if (!item) return;
    this.mao = { item, origem, daLoja, px: entrada.mouse.x, py: entrada.mouse.y, segurando: true, moveu: false };
  }

  invDaArea(area) { return area === 'mochila' ? this.jogo.inventario : area === 'conteiner' ? this.conteiner?.inv : null; }

  soltar(h) {
    const j = this.jogo, jog = j.jogador, m = this.mao, def = ITENS[m.item.id];
    // item da loja só sai dela pela mochila (comprando)
    if (m.daLoja && (!h || !h.grade)) { j.hud.avisar('Para comprar, solte na mochila'); this.devolverMao(); return; }
    if (!h) {   // fora de qualquer painel: larga no chão
      j.largarNoChao(m.item.id, m.item.qtd, jog.x, jog.y);
      j.hud.avisar(`Largou ${def.nome}${m.item.qtd > 1 ? ' ×' + m.item.qtd : ''}`);
      j.ruidoPico = Math.max(j.ruidoPico ?? 0, 0.3);
      this.mao = null; return;
    }
    if (h.cinto != null) {
      if (USAVEL.has(def.tipo)) { j.cinto[h.cinto] = m.item.id; j.hud.avisar(`Cinto ${h.cinto + 1}: ${def.nome}`); }
      else j.hud.avisar('No cinto só vão comida, bebida e curativos');
      this.devolverMao(); return;
    }
    if (h.area === 'equip') {
      const a = ARMADURAS[m.item.id];
      if (!a || a.espaco !== h.espaco) { j.hud.avisar(a ? 'Essa peça vai em outro lugar do corpo' : 'Aí só vai roupa ou armadura'); return; }
      const ant = jog.equip[h.espaco];
      jog.equip[h.espaco] = m.item.id;
      j.hud.avisar(`Vestiu: ${a.nome}`);
      this.mao = ant ? { ...m, item: { id: ant, qtd: 1, r: 0 }, origem: { area: 'mochila' }, segurando: false } : null;
      return;
    }
    if (h.area === 'mao' || h.area === 'escudo') {
      const ok = h.area === 'mao' ? def.tipo === 'arma' : def.tipo === 'escudo';
      if (!ok) { j.hud.avisar(h.area === 'mao' ? 'Aí só vai uma arma' : 'Aí só vai um escudo'); return; }
      if (h.area === 'mao') { const ant = jog.arma; jog.arma = def.arma; this.mao = ant !== 'maos' ? { ...m, item: { id: 'arma_' + ant, qtd: 1, r: 0 } } : null; }
      else { const ant = jog.escudo; jog.escudo = def.escudo; this.mao = ant ? { ...m, item: { id: 'escudo_' + ant, qtd: 1, r: 0 } } : null; }
      if (this.mao) this.mao.segurando = false;
      return;
    }
    if (!h.grade) { this.devolverMao(); return; }   // fundo de painel ou outro botão: volta
    const inv = h.grade.inv, p = this.previa(h.grade);
    const loja = this.conteiner?.loja;
    const comprando = m.daLoja && inv === j.inventario;
    const vendendo = loja && !m.daLoja && inv === this.conteiner.inv;
    if ((comprando || vendendo) && p.tipo === 'troca') { j.hud.avisar('Solte num espaço livre'); return; }
    if (vendendo && m.item.id === 'moedas') {
      if (!LOJAS[loja].esmola) { j.hud.avisar('Moeda não se vende'); return; }
      const q = m.item.qtd; this.mao = null;
      j.hud.avisar(`Esmola: ${q} moeda${q > 1 ? 's' : ''}. Deus lhe pague.`);
      for (let k = 0; k < Math.floor(q / 5); k++) for (const a of j.habilidades.registrar('doacao_mosteiro')) j.hud.avisar(a);
      return;
    }
    const preco = comprando ? precoCompra(j, m.item.id, loja) : 0;
    // compra: só leva o que der para pagar
    const podePagar = comprando ? Math.floor(j.inventario.contar('moedas') / preco) : Infinity;
    if (comprando && podePagar <= 0) { j.hud.avisar(`Faltam moedas: ${def.nome} custa ${preco}`); return; }
    const qtdAntes = m.item.qtd;
    const vemDeFora = inv === j.inventario && m.origem.area !== 'mochila';
    // peso (só conta o que entra na mochila vindo de fora dela)
    const alvo = p.i >= 0 ? inv.espacos[p.i] : null;
    const livre = vemDeFora ? inv.pesoMax - inv.peso + (alvo && p.tipo === 'troca' ? ITENS[alvo.id].peso * alvo.qtd : 0) : Infinity;
    const cabePeso = def.peso > 0 ? Math.floor(livre / def.peso + 1e-6) : Infinity;
    if (p.tipo === 'bloqueado') { j.hud.avisar('Não cabe aí'); return; }
    if (p.tipo === 'pilha') {
      const k = Math.min(m.item.qtd, def.pilha - alvo.qtd, cabePeso, podePagar);
      if (k <= 0) { j.hud.avisar(alvo.qtd >= def.pilha ? 'Pilha cheia' : 'Pesado demais para a mochila'); return; }
      alvo.qtd += k; m.item.qtd -= k;
    } else {
      const k = Math.min(m.item.qtd, def.pilha, cabePeso, podePagar);
      if (k <= 0 || (p.tipo === 'troca' && k < m.item.qtd)) { j.hud.avisar('Pesado demais para a mochila'); return; }
      let sai = null;
      if (p.tipo === 'troca') sai = inv.espacos.splice(p.i, 1)[0];
      inv.espacos.push({ id: m.item.id, qtd: k, x: p.x, y: p.y, r: m.item.r });
      m.item.qtd -= k;
      if (sai) { this.mao = { ...m, item: { id: sai.id, qtd: sai.qtd, r: sai.r }, origem: { area: h.area }, segurando: false }; return; }
    }
    // acerto de contas da loja
    const passou = qtdAntes - m.item.qtd;
    if (comprando && passou > 0) {
      j.inventario.remover('moedas', passou * preco);
      j.hud.avisar(`Comprou ${def.nome}${passou > 1 ? ' ×' + passou : ''} por ${passou * preco} moedas`);
      for (const a of j.habilidades.registrar('troca')) j.hud.avisar(a);
    }
    if (vendendo && passou > 0) {
      const v = passou * precoVenda(j, m.item.id);
      const entrou = j.inventario.adicionar('moedas', v);
      if (entrou < v) j.largarNoChao('moedas', v - entrou, jog.x, jog.y);
      j.hud.avisar(`Vendeu ${def.nome}${passou > 1 ? ' ×' + passou : ''} por ${v} moedas`);
      for (const a of j.habilidades.registrar('troca')) j.hud.avisar(a);
    }
    if (!m.item.qtd) this.mao = null;
    else { this.mao.segurando = false; if (comprando) this.devolverMao(); }
  }

  // Onde o item da mão cairia na grade g, olhando o mouse:
  // { x, y (célula do canto), tipo: ok | pilha | troca | bloqueado, i: item atingido }
  previa(g) {
    const m = this.mao, { x: mx, y: my } = this.jogo.entrada.mouse;
    const [w, h] = Inventario.tam(m.item.id, m.item.r), def = ITENS[m.item.id];
    const x = Math.round((mx - g.x0) / g.cel - w / 2), y = Math.round((my - g.y0) / g.cel - h / 2);
    const inv = g.inv;
    // em cima de uma pilha igual: junta, não importa o formato
    const sob = inv.itemEm(Math.floor((mx - g.x0) / g.cel), Math.floor((my - g.y0) / g.cel));
    if (sob >= 0 && inv.espacos[sob].id === m.item.id && def.pilha > 1) return { x: inv.espacos[sob].x, y: inv.espacos[sob].y, tipo: 'pilha', i: sob };
    if (x < 0 || y < 0 || x + w > inv.largura || y + h > inv.altura) return { x, y, tipo: 'bloqueado', i: -1 };
    const sobre = inv.sobrepostos(x, y, w, h);
    if (!sobre.length) return { x, y, tipo: 'ok', i: -1 };
    if (sobre.length === 1) return { x, y, tipo: 'troca', i: sobre[0] };
    return { x, y, tipo: 'bloqueado', i: -1 };
  }

  // Esc ou fechar: o item volta para onde estava (ou para a mochila, ou para o chão)
  devolverMao() {
    const m = this.mao;
    if (!m) return;
    this.mao = null;
    const j = this.jogo, jog = j.jogador, { area } = m.origem, def = ITENS[m.item.id];
    if (area === 'mao' && def.tipo === 'arma' && jog.arma === 'maos') { jog.arma = def.arma; return; }
    if (area === 'escudo' && def.tipo === 'escudo' && !jog.escudo) { jog.escudo = def.escudo; return; }
    if (area === 'equip' && !jog.equip[m.origem.espaco]) { jog.equip[m.origem.espaco] = m.item.id; return; }
    const inv = this.invDaArea(area);
    if (inv && m.origem.x != null) {
      const k = inv.itemEm(m.origem.x, m.origem.y);
      if (k >= 0 && inv.espacos[k].id === m.item.id && inv.espacos[k].qtd + m.item.qtd <= def.pilha) { inv.espacos[k].qtd += m.item.qtd; return; }
      if (inv.colocar(m.item.id, m.item.qtd, m.origem.x, m.origem.y, m.origem.r)) return;
    }
    let resto = m.item.qtd;
    if (m.daLoja) { if (this.conteiner?.inv) this.conteiner.inv.adicionar(m.item.id, resto); return; }
    if (inv && inv !== j.inventario) resto -= inv.adicionar(m.item.id, resto);
    if (resto > 0) resto -= j.inventario.adicionar(m.item.id, resto);
    if (resto > 0) j.largarNoChao(m.item.id, resto, jog.x, jog.y);
  }

  pegarTudo() {
    const j = this.jogo, c = this.conteiner;
    if (!c) return;
    if (c.loja) { j.hud.avisar('Numa loja se compra, não se pega'); return; }
    let n = 0, sobrou = false;
    for (let i = c.inv.espacos.length - 1; i >= 0; i--) {
      const q = c.inv.espacos[i].qtd, k = c.inv.moverPara(i, j.inventario);
      n += k; if (k < q) sobrou = true;
    }
    j.hud.avisar(sobrou ? 'Pegou o que cabia. A mochila está cheia ou pesada.' : n ? 'Pegou tudo' : 'Nada para pegar');
  }

  // ---------- desenho ----------
  desenhar(ctx, l, a, assets) {
    const j = this.jogo;
    const T = this.T = tela(l, a);
    this.novas = [];
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    j.hud.desenhar(ctx, l, a, j, assets);   // inclui hud.desenharIndicadores -> painel inferior
    if (this.esquerdo === 'diario') this.diario.desenhar(ctx, T, j, assets);
    else if (this.esquerdo === 'habilidades') this.hab.desenhar(ctx, T, j, assets);
    else if (this.esquerdo === 'conteiner') this.inv.desenharConteiner(ctx, T, j, assets);
    else if (this.esquerdo === 'conversa') desenharConversa(ctx, T, this);
    if (this.direito) this.inv.desenhar(ctx, T, j, assets);
    ctx.restore();
    this.regioes = this.novas;
  }

  // dica, item no cursor e cursor (por cima de tudo, até do mapa)
  desenharTopo(ctx, l, a, assets) {
    const j = this.jogo, T = this.T, entrada = j.entrada, { x, y } = entrada.mouse;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (!j.mapa.aberto) {
      const h = this.hover;
      if (this.mao) {
        // no formato da grade (célula da grade sob o mouse, ou 12 px)
        const it = this.mao.item, [w, hh] = Inventario.tam(it.id, it.r);
        const c = h?.grade?.cel ?? 12 * T.s, W = w * c, H = hh * c;
        this.inv.desenharNaGrade(ctx, T, assets, it.id, it.r, x - W / 2, y - H / 2, W, H, 0.92);
        if (it.qtd > 1) { ctx.font = `700 ${Math.round(14 * T.s / 3)}px "Alegreya", Georgia, serif`; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillStyle = '#000'; ctx.fillText(it.qtd, x + W / 2 + 1, y + H / 2 + 1); ctx.fillStyle = '#FFF4D8'; ctx.fillText(it.qtd, x + W / 2, y + H / 2); }
      } else if (h) {
        let linhas = null, opc = {};
        if (h.dicaNo) { linhas = this.hab.dicaNo(j.habilidades, h.dicaNo); opc = { larg: 144 }; }
        else if (h.item) linhas = this.inv.dicaItem(h.item(), h.area, !!this.conteiner, j.toque?.ativo, this.conteiner, j);
        else if (h.dica) linhas = h.dica();
        if (linhas) {
          if (h.dicaNo) {
            const ty = Math.max(28, Math.min(h.dicaNo.cy - 30, 184));
            desenharDica(ctx, T, linhas, T.X.tl(324), T.Y.t(ty), opc);
          } else if (h.y > T.Y.b(288) - 2) desenharDica(ctx, T, linhas, h.x + h.w / 2, h.y - 3 * T.s, { larg: 132, lado: 'centro' });
          else if (h.area === 'conteiner') desenharDica(ctx, T, linhas, h.x + h.w + 3 * T.s, h.y, { larg: 124 });
          else if (h.area) desenharDica(ctx, T, linhas, h.x - 3 * T.s, h.y, { larg: 124, lado: 'esq' });
          else desenharDica(ctx, T, linhas, h.x + h.w + 3 * T.s, h.y, { larg: 132 });
        }
      }
    }
    // cursor: mira no mundo, manopla sobre a UI
    if (entrada.mouse.dentro && !j.toque?.ativo) {
      if (this.capturaMouse || j.mapa.aberto) {
        const s = Math.max(1, T.s - 1);
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(x + 9 * s, y + 5 * s); ctx.lineTo(x + 5 * s, y + 6 * s); ctx.lineTo(x + 8 * s, y + 11 * s); ctx.lineTo(x + 6 * s, y + 12 * s); ctx.lineTo(x + 3 * s, y + 7 * s); ctx.lineTo(x - s, y + 10 * s); ctx.closePath(); ctx.fill();
        ctx.fillStyle = COR.pal.ouro[4];
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 7 * s, y + 4.6 * s); ctx.lineTo(x + 3.6 * s, y + 5.4 * s); ctx.lineTo(x + 6.6 * s, y + 10.4 * s); ctx.lineTo(x + 6 * s, y + 10.8 * s); ctx.lineTo(x + 3 * s, y + 5.8 * s); ctx.lineTo(x, y + 8 * s); ctx.closePath(); ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(240,230,210,0.9)'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.moveTo(x - 12, y); ctx.lineTo(x - 9, y); ctx.moveTo(x + 9, y); ctx.lineTo(x + 12, y);
        ctx.moveTo(x, y - 12); ctx.lineTo(x, y - 9); ctx.moveTo(x, y + 9); ctx.lineTo(x, y + 12);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // deslocamento da câmera para a metade livre (px de tela)
  alvoDesvio() {
    const d = 160 * this.T.s;
    if (this.direito && !this.esquerdo) return d;      // jogador vai para a metade esquerda
    if (this.esquerdo && !this.direito) return -d;     // jogador vai para a metade direita
    return 0;
  }
}

export { RAMOS, ABAS_DIARIO };
