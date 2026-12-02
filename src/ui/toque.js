// =====================================================================
// CONTROLES DE TOQUE (modo mobile)
//  - metade esquerda: analógico de MOVIMENTO (aparece onde o dedo toca)
//  - canto inferior direito: analógico de MIRA; empurrar até a borda GOLPEIA
//  - botões: Usar (E), ação extra (R, só quando existe), Correr (liga/desliga),
//    Girar (R, com item na mão no inventário) e zoom (à direita, abaixo do relógio). Mochila, Diário,
//    Habilidades, Mapa, Construir e Menu ficam no painel de baixo do jogo.
//  - tudo isso fica ACIMA do painel de baixo (globos e cinto livres).
//  - tocar em qualquer outro ponto = clique (telas, construir);
//    segurar parado ~0,45 s = botão direito (largar/guardar item, desmontar)
// Escreve em entrada.toque e simula teclas com entrada.simular().
// =====================================================================

const CSS = `
#toque { position: fixed; inset: 0; z-index: 5; pointer-events: none; display: none; user-select: none; -webkit-user-select: none; }
#toque.ativo { display: block; }
#toque .bt { position: absolute; pointer-events: auto; display: grid; place-items: center; text-align: center;
  font: 600 13px system-ui, sans-serif; color: #f4ead0; background: rgba(20,16,10,0.55); border: 2px solid rgba(220,190,120,0.55);
  border-radius: 50%; touch-action: none; }
#toque .bt.on { background: rgba(201,162,60,0.55); }
#toque .bt.peq { border-radius: 10px; font-size: 18px; }
#toque .bt.oculto { display: none; }
#toque .base { position: absolute; width: 120px; height: 120px; margin: -60px 0 0 -60px; border-radius: 50%;
  border: 2px solid rgba(232,220,192,0.35); background: rgba(0,0,0,0.18); display: none; }
#toque .pino { position: absolute; width: 52px; height: 52px; margin: -26px 0 0 -26px; border-radius: 50%; background: rgba(232,220,192,0.45); }
#toque .mira-base { position: absolute; right: 22px; bottom: 26px; width: 96px; height: 96px; border-radius: 50%;
  border: 2px solid rgba(232,120,90,0.55); background: rgba(90,20,10,0.35); pointer-events: auto; touch-action: none;
  display: flex; align-items: center; justify-content: center; font: 600 15px system-ui; color: #f0dccc; user-select: none; }
#toque .mira-base.on { background: rgba(170,50,30,0.55); }
#toque .aviso { position: absolute; left: 50%; top: 10px; transform: translateX(-50%); font: 13px system-ui; color: #e8dcc0;
  background: rgba(0,0,0,0.5); padding: 4px 10px; border-radius: 6px; display: none; }
@media (orientation: portrait) { #toque .aviso { display: block; } }
`;

const RAIO = 55;

export class Toque {
  constructor(canvas, entrada) {
    this.canvas = canvas;
    this.entrada = entrada;
    this.ativo = false;
    this.modoTela = false;   // true com mochila/mapa/habilidades/menu: só cliques
    this.correr = false;
    this.estado = { mover: { x: 0, y: 0 }, mira: { x: 0, y: 0, ativa: false }, atacar: false, correr: false };
    entrada.toque = null;

    const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
    this.raiz = document.createElement('div'); this.raiz.id = 'toque';
    document.body.append(this.raiz);

    // analógico de movimento (flutuante)
    this.baseMov = this.div('base'); this.pinoMov = this.div('pino', this.baseMov);
    this.baseMov.style.position = 'absolute';
    // botão de ataque (segurar = atacar); a mira vai sozinha no necrótico mais próximo
    this.baseMira = this.div('mira-base'); this.baseMira.textContent = 'Atacar';
    this.div('aviso').textContent = 'Gire o celular para jogar na horizontal';

    // botões
    const B = (txt, css, fn, cls = '') => { const b = this.div('bt ' + cls); b.textContent = txt; Object.assign(b.style, css);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(b); }); return b; };
    this.btUsar = B('Usar', { right: '150px', width: '70px', height: '70px', fontSize: '15px' }, () => entrada.simular('KeyE'));
    this.btR = B('Extra', { right: '156px', width: '58px', height: '58px' }, () => entrada.simular('KeyR'), 'oculto');
    this.btCorrer = B('Correr', { right: '228px', width: '56px', height: '56px' }, (b) => { this.correr = !this.correr; b.classList.toggle('on', this.correr); });
    this.btGirar = B('Girar', { left: '50%', top: '12px', width: '64px', height: '44px', transform: 'translateX(-50%)' }, () => entrada.simular('KeyR'), 'peq oculto');
    B('+', { right: '58px', top: '100px', width: '40px', height: '40px' }, () => { entrada.rodaExtra = -1; }, 'peq');
    B('−', { right: '12px', top: '100px', width: '40px', height: '40px' }, () => { entrada.rodaExtra = 1; }, 'peq');
    this.altura = -1;
    this.posicionar();

    this.dedos = new Map();   // pointerId -> { tipo, x0, y0, t0 }
    const opts = { passive: false };
    window.addEventListener('pointerdown', (e) => this.inicio(e), opts);
    window.addEventListener('pointermove', (e) => this.mover(e), opts);
    window.addEventListener('pointerup', (e) => this.fim(e), opts);
    window.addEventListener('pointercancel', (e) => this.fim(e), opts);
  }

  // Põe os controles da direita acima do painel de baixo do jogo, que
  // ocupa os últimos ~74 px nativos da base 640×360 (escala inteira).
  posicionar() {
    const l = innerWidth, a = innerHeight;
    if (a === this.altura && l === this.largura) return;
    this.altura = a; this.largura = l;
    const s = Math.max(1, Math.floor(Math.min(l / 640, a / 360)));
    const base = 74 * s + 8;
    this.baseMira.style.bottom = base + 'px';
    this.btUsar.style.bottom = base + 18 + 'px';
    this.btCorrer.style.bottom = base + 10 + 'px';
    this.btR.style.bottom = base + 98 + 'px';
  }

  div(cls, pai = this.raiz) { const d = document.createElement('div'); d.className = cls; pai.append(d); return d; }

  ligar(sim) {
    this.ativo = sim;
    this.raiz.classList.toggle('ativo', sim);
    this.entrada.toque = sim ? this.estado : null;
  }

  // Atualizado a cada tick pelo main: esconde os analógicos com telas abertas
  sincronizar({ modoTela, textoR, construindo, itemNaMao }) {
    this.modoTela = modoTela;
    this.posicionar();
    this.btGirar.classList.toggle('oculto', !itemNaMao);
    this.baseMira.style.display = modoTela ? 'none' : '';
    this.btUsar.style.display = modoTela ? 'none' : '';
    this.btCorrer.style.display = modoTela ? 'none' : '';
    this.btR.classList.toggle('oculto', !textoR || modoTela);
    if (textoR) this.btR.textContent = textoR.length > 12 ? 'Extra' : textoR;
    this.estado.correr = this.correr;
  }

  inicio(e) {
    if (!this.ativo || e.pointerType === 'mouse') return;
    if (e.target.closest && e.target.closest('#menus, #abertura')) return;
    const r = this.baseMira.getBoundingClientRect();
    const naMira = !this.modoTela && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    let tipo = 'clique';
    // em cima de botão/painel do HUD é toque de interface, nunca o analógico
    const rc = this.canvas.getBoundingClientRect();
    const naUi = this.sobreUi?.(e.clientX - rc.left, e.clientY - rc.top) ?? false;
    if (naMira) tipo = 'mira';
    else if (!naUi && !this.modoTela && e.clientX < window.innerWidth * 0.45 && e.clientY > 70) tipo = 'mover';
    this.dedos.set(e.pointerId, { tipo, x0: e.clientX, y0: e.clientY, t0: performance.now(), moveu: false });
    if (tipo === 'mover') {
      Object.assign(this.baseMov.style, { display: 'block', left: e.clientX + 'px', top: e.clientY + 'px' });
      Object.assign(this.pinoMov.style, { left: '60px', top: '60px' });
    }
    if (tipo === 'mira') { this.estado.atacar = true; this.baseMira.classList.add('on'); }
    if (tipo === 'clique') this.posicionarMouse(e);
    if (tipo !== 'clique' || e.target === this.canvas) e.preventDefault();
    this.mover(e);
  }

  mover(e) {
    const d = this.dedos.get(e.pointerId);
    if (!d) return;
    e.preventDefault();
    if (d.tipo === 'mira') return;
    if (d.tipo === 'mover') {
      const r = null;
      const cx = d.x0, cy = d.y0;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const len = Math.hypot(dx, dy), k = len > RAIO ? RAIO / len : 1;
      dx *= k; dy *= k;
      const v = { x: dx / RAIO, y: dy / RAIO };
      if (d.tipo === 'mover') {
        this.estado.mover = v;
        Object.assign(this.pinoMov.style, { left: 60 + dx + 'px', top: 60 + dy + 'px' });
      }
    } else {
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 10) d.moveu = true;
      this.posicionarMouse(e);
    }
  }

  fim(e) {
    const d = this.dedos.get(e.pointerId);
    if (!d) return;
    this.dedos.delete(e.pointerId);
    if (d.tipo === 'mover') { this.estado.mover = { x: 0, y: 0 }; this.baseMov.style.display = 'none'; }
    else if (d.tipo === 'mira') { this.estado.atacar = false; this.baseMira.classList.remove('on'); }
    else if (!d.moveu) {
      // toque curto = clique; toque longo = botão direito
      const longo = performance.now() - d.t0 > 450;
      this.posicionarMouse(e);
      if (longo) this.entrada.mouse.cliqueDir = true; else this.entrada.mouse.cliqueEsq = true;
    }
  }

  posicionarMouse(e) {
    const r = this.canvas.getBoundingClientRect();
    this.entrada.mouse.x = e.clientX - r.left;
    this.entrada.mouse.y = e.clientY - r.top;
  }
}
