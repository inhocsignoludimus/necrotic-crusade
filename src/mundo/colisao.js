// =====================================================================
// COLISÃO de círculos contra o mundo em tiles.
// Move em sub-passos pequenos e empurra o círculo para fora de cada
// colisor próximo. O resultado é deslizar nas paredes, sem travar.
// Funciona para qualquer entidade com { x, y, raio } em px de mundo.
// =====================================================================
import { CONFIG } from '../config.js';

export function moverComColisao(mundo, ent, dx, dy) {
  const T = CONFIG.TILE;
  const passoMax = ent.raio * 0.5;
  const dist = Math.hypot(dx, dy);
  const passos = Math.max(1, Math.ceil(dist / passoMax));
  const sx = dx / passos, sy = dy / passos;
  let bateu = false;
  for (let i = 0; i < passos; i++) {
    ent.x += sx;
    ent.y += sy;
    if (resolver(mundo, ent, T)) bateu = true;
  }
  return bateu;
}

// Empurra o círculo para fora de tudo que for sólido ao redor.
// Retorna true se houve contato.
export function resolver(mundo, ent, T = CONFIG.TILE) {
  let contato = false;
  // Duas iterações resolvem bem os cantos internos
  for (let it = 0; it < 2; it++) {
    const tx0 = Math.floor((ent.x - ent.raio) / T), tx1 = Math.floor((ent.x + ent.raio) / T);
    const ty0 = Math.floor((ent.y - ent.raio) / T), ty1 = Math.floor((ent.y + ent.raio) / T);
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        if (empurrarDeTile(mundo, ent, tx, ty, T)) contato = true;
      }
    }
  }
  return contato;
}

function empurrarDeTile(mundo, ent, tx, ty, T) {
  // Chão sólido (água funda, pico, fora do mapa) ou paredão de desnível = caixa do tile inteiro
  if (!mundo.dentro(tx, ty) || mundo.defChao(tx, ty).solido || mundo.ehBorda(tx, ty)) {
    return empurrarDeCaixa(ent, tx * T, ty * T, T, T);
  }
  const o = mundo.defObj(tx, ty);
  if (!o || !o.colisor) return false;
  if (o.colisor.tipo === 'caixa') return empurrarDeCaixa(ent, tx * T, ty * T, T, T);
  if (o.colisor.tipo === 'circulo') {
    return empurrarDeCirculo(ent, (tx + 0.5) * T, (ty + 0.5) * T, o.colisor.r * T);
  }
  return false;
}

function empurrarDeCaixa(ent, x, y, w, h) {
  const px = Math.max(x, Math.min(ent.x, x + w));
  const py = Math.max(y, Math.min(ent.y, y + h));
  let dx = ent.x - px, dy = ent.y - py;
  const d2 = dx * dx + dy * dy;
  if (d2 >= ent.raio * ent.raio) return false;
  if (d2 > 1e-6) {
    const d = Math.sqrt(d2);
    const emp = ent.raio - d;
    ent.x += (dx / d) * emp;
    ent.y += (dy / d) * emp;
  } else {
    // Centro dentro da caixa: sai pelo lado mais próximo
    const esq = ent.x - x, dir = x + w - ent.x, cima = ent.y - y, baixo = y + h - ent.y;
    const m = Math.min(esq, dir, cima, baixo);
    if (m === esq) ent.x = x - ent.raio;
    else if (m === dir) ent.x = x + w + ent.raio;
    else if (m === cima) ent.y = y - ent.raio;
    else ent.y = y + h + ent.raio;
  }
  return true;
}

function empurrarDeCirculo(ent, cx, cy, r) {
  const dx = ent.x - cx, dy = ent.y - cy;
  const min = ent.raio + r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= min * min) return false;
  const d = Math.sqrt(d2) || 0.001;
  ent.x = cx + (dx / d) * min;
  ent.y = cy + (dy / d) * min;
  return true;
}

// Um círculo nesta posição estaria encostado em algo sólido?
export function sobrepoe(mundo, x, y, raio) {
  const teste = { x, y, raio };
  return resolver(mundo, teste);
}
