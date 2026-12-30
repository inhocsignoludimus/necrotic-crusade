"use strict";
// Selo do VibeJam: fica menor e logo abaixo do relógio, longe dos orbes e do cinto.
{
  let host = null;
  setInterval(() => {
    if (!host || !host.isConnected) host = document.querySelector("vibejam-badge");
    if (!host) return;
    const r = document.getElementById("time19")?.getBoundingClientRect();
    const topo = r && r.height && r.top < innerHeight / 3 ? Math.round(r.bottom - 8) : 0;
    host.style.cssText = `display:block;position:fixed;top:${topo}px;right:0;width:280px;height:0;transform:scale(${innerWidth < 1000 ? 0.65 : 0.8});transform-origin:top right;z-index:60`;
  }, 700);
}

// clique direto (sem mirar) nunca fere quem é amigo; ver ataqueDireto em game18.js
{
  const _dano = damageNPC;
  damageNPC = function (n, ...r) {
    if (ataqueRapido && n.state !== "hostile") return;
    return _dano(n, ...r);
  };
}
