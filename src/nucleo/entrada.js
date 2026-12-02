// =====================================================================
// ENTRADA: teclado e mouse.
// - tecla(codigo): está segurando agora?
// - apertou(codigo): apertou neste tick? (consumido por fimDoTick)
// - mouse.x/y: posição na tela (px CSS); mouse.esq / mouse.dir
// - rodaAcumulada(): quanto a roda girou desde a última leitura
// Usa KeyboardEvent.code (posição física), então WASD funciona em
// teclados ABNT2 e AZERTY do mesmo jeito.
// =====================================================================

export function criarEntrada(canvas) {
  const seguradas = new Set();
  const apertadas = new Set();
  const comShift = new Set();   // teclas apertadas com Shift segurado (Shift+E)
  const mouse = { x: 0, y: 0, esq: false, dir: false, cliqueEsq: false, cliqueDir: false, dentro: false };
  let roda = 0;

  // Teclas cujo comportamento padrão do navegador atrapalha o jogo
  const bloquear = new Set(['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'F3']);

  window.addEventListener('keydown', (e) => {
    if (bloquear.has(e.code)) e.preventDefault();
    if (!e.repeat) { apertadas.add(e.code); if (e.shiftKey) comShift.add(e.code); }
    seguradas.add(e.code);
  });
  window.addEventListener('keyup', (e) => seguradas.delete(e.code));
  // Se a janela perde o foco, solta tudo (evita andar sozinho)
  window.addEventListener('blur', () => {
    seguradas.clear();
    mouse.esq = mouse.dir = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    mouse.dentro = true;
  });
  canvas.addEventListener('mouseleave', () => (mouse.dentro = false));
  // no toque, os eventos de mouse "de compatibilidade" atrapalham: o ui/toque.js cuida
  canvas.style.touchAction = 'none';
  canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) { mouse.esq = true; mouse.cliqueEsq = true; }
    if (e.button === 2) { mouse.dir = true; mouse.cliqueDir = true; }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.esq = false;
    if (e.button === 2) mouse.dir = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    roda += Math.sign(e.deltaY);
  }, { passive: false });

  return {
    mouse,
    toque: null,            // preenchido pelos controles de toque (ui/toque.js)
    // usado pelos botões de toque para "apertar" uma tecla
    simular(code) { apertadas.add(code); },
    tecla: (c) => seguradas.has(c),
    apertou: (c) => apertadas.has(c),
    apertouComShift: (c) => comShift.has(c),
    rodaExtra: 0,           // botões +/- do toque
    rodaAcumulada() { const r = roda + this.rodaExtra; roda = 0; this.rodaExtra = 0; return r; },
    // Chamado ao fim de cada tick de simulação
    fimDoTick() {
      apertadas.clear(); comShift.clear();
      mouse.cliqueEsq = mouse.cliqueDir = false;
    },
  };
}
