"use strict";
// =====================================================================
// NECROTIC CRUSADE HD · 06 — gente medieval.
//  · armas à distância desenhadas como bestas e arcos (mesmos pontos de mão,
//    mira e recuo do After Light: só o desenho de GUNS muda)
//  · sem clarão de cano
//  · roupas em lã e linho tingidos (marrom, verde, ruivo, pardo)
// Carrega depois de arms.js, attach.js e anim18.js.
// =====================================================================
window.NC_SEM_CLARAO = true;

// ---------- bestas e arcos ----------
// Cada parte: [de, até, deslocamento lateral, cor], ao longo da linha de mira.
function ncBesta(L, prod, madeira = "#6a4a2a", ferro = "#5f5a52") {
  const p = [
    [-3, 0, 0, darkHex(madeira, 0.8)], [-3, -2, 1, darkHex(madeira, 0.8)],
    [0, L, 0, madeira], [1, L - 1, -1, darkHex(madeira, 0.75)],
    [2, 2, 1, ferro],                         // gatilho
    [1, L - 2, -1, "#d8cfb4"],                // virote no trilho
  ];
  for (let o = -prod; o <= prod; o++) {
    const i = L - 1 - Math.round((Math.abs(o) / prod) * 1.5);
    p.push([i, i, o, Math.abs(o) === prod ? "#2a2a2a" : ferro]);
  }
  return { L, parts: p };
}
function ncArco(meia, madeira = "#7a5430") {
  const p = [[-2, 8, 0, "#c8b48a"], [9, 9, 0, "#8a8a8a"]]; // flecha
  for (let o = -meia; o <= meia; o++) {
    const i = 3 - Math.round((1 - (o / meia) ** 2) * 2) + 2;  // limbos curvados para a frente
    p.push([i, i, o, Math.abs(o) > meia - 2 ? darkHex(madeira, 0.7) : madeira]);
  }
  for (let o = -meia + 1; o < meia; o += 1) p.push([1, 1, o, "#e8e0c8"]); // corda
  return { L: 9, parts: p };
}
Object.assign(GUNS, {
  pistol: ncBesta(6, 3), revolver: ncBesta(7, 3, "#5a3a20"), smg: ncBesta(7, 4, "#4a3020"),
  ak47: ncBesta(10, 5), m4: ncBesta(10, 5, "#4e3a2a", "#8a8a8a"), sks: ncBesta(9, 4), svd: ncBesta(12, 6, "#4a3020"),
  battle: ncBesta(12, 6, "#5a3a20"), m82: ncBesta(13, 7, "#4a3020", "#3a3a3a"), lmg: ncBesta(13, 7), crossbow: ncBesta(10, 5, "#7a5a3a"),
  shotgun: ncArco(5), dbshotgun: ncArco(6, "#5a3a20"), rifle: ncArco(7), mosin: ncArco(8, "#8a6034"),
  sniper: ncArco(8, "#6a4424"), dmr: ncArco(7, "#5a3a20"),
});

// ---------- roupas ----------
TOPS_M.splice(0, TOPS_M.length, "#5c4632", "#4a5234", "#6a3a2a", "#5a5440", "#3e3a34", "#6e5a3a", "#4a3e2e", "#5e4e3e", "#3a4a3a");
TOPS_F.splice(0, TOPS_F.length, "#7a3a2e", "#4e5a3a", "#6a4a3a", "#8a6a44", "#5a3a3a", "#6a6a4a", "#7a5a3a", "#4a4a3a");
PANTS.splice(0, PANTS.length, "#3e3428", "#4a3e2e", "#3a3a30", "#2e2a24", "#4e4436", "#3a3226");
