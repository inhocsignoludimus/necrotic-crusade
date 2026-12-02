// =====================================================================
// LOOP PRINCIPAL com timestep fixo.
// A simulação sempre avança em passos de CONFIG.PASSO (1/60 s), não importa
// o fps da tela. O desenho recebe "alfa" (0..1) para interpolar entre o
// estado anterior e o atual, o que deixa o movimento liso em telas de 120 Hz.
// =====================================================================
import { CONFIG } from '../config.js';

export function iniciarLoop({ atualizar, desenhar }) {
  let acumulado = 0;
  let ultimo = performance.now();
  let rodando = true;

  // Medidor de fps simples (média móvel)
  const stats = { fps: 60, ups: 60, tempoQuadroMs: 0 };
  let contQuadros = 0, contUpdates = 0, janela = 0;

  // Pausa de "hitstop": congela a simulação por alguns ms (usado no combate)
  let congelarAte = 0;
  const loop = {
    stats,
    congelar(ms) { congelarAte = Math.max(congelarAte, performance.now() + ms); },
    parar() { rodando = false; },
  };

  function quadro(agora) {
    if (!rodando) return;
    const inicio = performance.now();
    let dt = (agora - ultimo) / 1000;
    ultimo = agora;
    if (dt > 0.25) dt = 0.25; // aba voltou de segundo plano: não tenta compensar tudo

    if (agora >= congelarAte) acumulado += dt;

    let passos = 0;
    while (acumulado >= CONFIG.PASSO && passos < CONFIG.MAX_PASSOS_POR_QUADRO) {
      atualizar(CONFIG.PASSO);
      acumulado -= CONFIG.PASSO;
      passos++;
    }
    if (passos === CONFIG.MAX_PASSOS_POR_QUADRO) acumulado = 0;

    desenhar(acumulado / CONFIG.PASSO, dt);

    // estatísticas
    contQuadros++; contUpdates += passos; janela += dt;
    if (janela >= 0.5) {
      stats.fps = Math.round(contQuadros / janela);
      stats.ups = Math.round(contUpdates / janela);
      contQuadros = contUpdates = 0; janela = 0;
    }
    stats.tempoQuadroMs = performance.now() - inicio;
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
  return loop;
}
