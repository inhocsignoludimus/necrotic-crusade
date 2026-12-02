// =====================================================================
// ÁGUA VIVA (módulo novo, aditivo) — desenhado a cada quadro, por cima do chão em cache
//   - brilhos/ondinhas que nascem e somem nos tiles de água (agua_viva)
//   - espuma que "respira" na margem (agua_espuma, franja no lado de cima; gira por lado)
//   - bolhas na água dos biomas de pântano (pantano_bolha)
// Tudo pelo manifesto (chave agua_viva_cfg). Sem PNGs, não desenha nada.
// =====================================================================
import { hash2 } from '../util.js';
import { ehPantano } from './chaoRico.js';

export function desenharAguaViva(ctx, mundo, assets, v, T, tempo) {
  const sp = assets.sprites;
  const cfg = sp.agua_viva_cfg ?? {};
  const brilho = sp.agua_viva?.imagens, espuma = sp.agua_espuma?.imagens, bolha = sp.pantano_bolha?.imagens;
  if (!brilho && !espuma && !bolha) return;
  const fps = cfg.fps ?? 6, densidade = cfg.densidade ?? 0.18, tipoPantano = cfg.pantano ?? 'pantano';
  const tx0 = Math.max(0, Math.floor(v.x0 / T)), tx1 = Math.min(mundo.largura - 1, Math.floor(v.x1 / T));
  const ty0 = Math.max(0, Math.floor(v.y0 / T)), ty1 = Math.min(mundo.altura - 1, Math.floor(v.y1 / T));
  const quadro = tempo * fps;
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const d = mundo.defChao(tx, ty);
      if (!d.agua) continue;
      const x = tx * T, y = ty * T;
      const fase = hash2(tx, ty, 91);
      const pantano = bolha && ehPantano(mundo, tx, ty, tipoPantano);
      const lista = pantano ? bolha : brilho;
      // cada tile ativo tem um ciclo longo: anima a sequência uma vez e descansa
      if (lista && fase < (pantano ? densidade * 0.5 : densidade)) {
        const ciclo = lista.length * 3;
        const f = Math.floor(quadro * (pantano ? 0.6 : 1) + fase * 997) % ciclo;
        if (f < lista.length) ctx.drawImage(lista[f], x, y, T, T);
      }
      if (espuma && !(mundo.getRelevo(tx, ty) & 1)) {
        const f = Math.floor(quadro * 0.5 + hash2(tx, ty, 93) * espuma.length) % espuma.length;
        const lados = [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]];
        for (const [dx, dy, rot] of lados) {
          if (mundo.defChao(tx + dx, ty + dy).agua) continue;
          ctx.save();
          ctx.translate(x + T / 2, y + T / 2);
          if (rot) ctx.rotate(rot * Math.PI / 2);
          ctx.drawImage(espuma[f], -T / 2, -T / 2, T, T);
          ctx.restore();
        }
      }
    }
  }
}
