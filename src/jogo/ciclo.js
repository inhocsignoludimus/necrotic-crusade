// =====================================================================
// CICLO DE DIA E NOITE
// 1 dia = 24 min reais (FONTES_DE_PONTOS.DURACAO_DIA_S), começa às 6h.
// O relógio do HUD usa a mesma conta (hud.relogio).
//   escuridao(h): 0 de dia, sobe no entardecer, ~0.86 na noite funda
//   ehNoite(h):   20h às 5h59 — os noturnos caçam, os outros ficam ferozes
// =====================================================================
export const DURACAO_DIA = 1440;

export function horaDoJogo(tempo) {
  return (6 + ((tempo % DURACAO_DIA) / DURACAO_DIA) * 24) % 24;
}

export function ehNoite(h) { return h >= 20 || h < 6; }

// Quanto escurece (0..1). Entardecer 18h-20h30, amanhecer 4h30-6h30.
export function escuridao(h) {
  const MAX = 0.86;
  if (h >= 6.5 && h < 18) return 0;
  if (h >= 18 && h < 20.5) return MAX * suave((h - 18) / 2.5);
  if (h >= 4.5 && h < 6.5) return MAX * (1 - suave((h - 4.5) / 2));
  return MAX;
}

// Cor da luz ambiente para o véu (alaranjado no entardecer, azul à noite)
export function corDoVeu(h) {
  if (h >= 17 && h < 20) return [40, 18, 30];
  if (h >= 4.5 && h < 7) return [30, 22, 40];
  return [4, 8, 24];
}

const suave = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
