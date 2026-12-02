// =====================================================================
// SELO DO VIBEJAM
// O SDK do VibeJam põe um selo fixo ("Sign in with VibeJam") num canto
// de baixo da tela, que cai em cima do globo de Vigor. Aqui a gente só
// muda o selo de lugar: vai para o canto de cima à esquerda (livre na
// HUD), um pouco menor. No celular, o zoom fica logo abaixo dele.
//
// O selo pode vir dentro de um invólucro, de um iframe ou de uma shadow
// root, e o SDK às vezes reposiciona depois. Por isso: varre o documento
// inteiro (inclusive shadow roots), move qualquer coisa FIXA que não seja
// do jogo e esteja na metade de baixo, e repete de tempos em tempos.
// Não mexe em nada dentro dele (o SDK continua funcionando igual).
// =====================================================================
const NOSSOS = new Set(['tela', 'carregando', 'toque', 'menus']);

function ehDoJogo(el) {
  for (let e = el; e; e = e.parentElement) if (NOSSOS.has(e.id) || e.dataset?.jogo !== undefined) return true;
  return el.tagName === 'CANVAS' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'LINK';
}

function mover(el) {
  if (!(el instanceof HTMLElement) || ehDoJogo(el)) return;
  const cs = getComputedStyle(el);
  if (cs.position !== 'fixed' && cs.position !== 'sticky') return;
  const r = el.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return;
  if (r.width > innerWidth * 0.6 || r.height > innerHeight * 0.4) return;   // camadas grandes (modal de login) ficam
  const embaixo = r.top + r.height / 2 > innerHeight * 0.5;
  if (!embaixo && el.dataset.seloMovido) return;
  if (!embaixo) return;
  el.dataset.seloMovido = '1';
  el.style.setProperty('top', '4px', 'important');
  el.style.setProperty('left', '4px', 'important');
  el.style.setProperty('bottom', 'auto', 'important');
  el.style.setProperty('right', 'auto', 'important');
  el.style.setProperty('transform', 'scale(0.8)', 'important');
  el.style.setProperty('transform-origin', 'top left', 'important');
  el.style.setProperty('margin', '0', 'important');
}

function varrer(raiz = document.body) {
  if (!raiz) return;
  for (const el of raiz.querySelectorAll('*')) {
    mover(el);
    if (el.shadowRoot) varrer(el.shadowRoot);
  }
}

export function vigiarSeloVibejam() {
  const rodar = () => { try { varrer(); } catch { /* nunca derruba o jogo */ } };
  const obs = new MutationObserver(rodar);
  // só inserções (os botões de toque mudam de estilo a cada quadro: vigiar estilo custaria caro)
  const ligar = () => obs.observe(document.body, { childList: true, subtree: true });
  if (document.body) ligar(); else addEventListener('DOMContentLoaded', ligar);
  for (const ms of [300, 1000, 2500, 5000, 10000, 20000]) setTimeout(rodar, ms);
  setInterval(rodar, 4000);
  addEventListener('resize', rodar);
  addEventListener('orientationchange', () => setTimeout(rodar, 300));
}
