"use strict";
// =====================================================================
// NECROTIC CRUSADE HD · 15 — o mundo sujo da peste
// Tudo o que é fixo fica "assado" no cache dos pedaços do mapa e das
// paredes (não pesa nada por quadro):
//   · chão: manchas de lama e umidade, palha e terra nas casas;
//     nas cidades caídas e ruínas, sangue seco, ossos, cinza e queimado;
//     nas estradas, sulcos de carroça e lama.
//   · paredes: lama respingada no pé, fuligem, rachaduras, musgo na pedra.
// Por quadro (barato): névoa baixa que passa, cinza caindo nos lugares
// queimados, e um filtro de cor (menos saturado, puxado para o sépia),
// vinheta escura e grão de película por cima do jogo.
// =====================================================================
{
  const RUIM = new Set(["cidade_caida", "ruina"]);
  const regDe = (i) => {
    const r = regionId[i];
    return r === 255 ? null : regions[r];
  };
  const chaoFora = new Set([TL.GRASS, TL.DIRT, TL.FIELD, TL.SAND, TL.COBBLE, TL.ROAD, TL.FOREST, TL.SCREE, TL.SNOW]);
  const chaoDentro = new Set([TL.WOOD, TL.KTILE, TL.LINO, TL.CONC, TL.CARPET]);
  const _drawTileS = drawTile;
  drawTile = function (g, x, y, px, py) {
    _drawTileS(g, x, y, px, py);
    const i = idx(x, y), t = map[i];
    const P = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(px + a, py + b, w, h); };
    const h = (k) => th(x, y, 200 + k);
    if (chaoFora.has(t) && bld[i] < 0) {
      const reg = regDe(i), ruim = reg && RUIM.has(reg.nc), neve = t === TL.SNOW;
      // manchas de umidade e lama
      if (h(1) < (ruim ? 0.16 : 0.09)) {
        const c = neve ? "rgba(80,70,60,.12)" : "rgba(28,20,12,.13)";
        for (let k = 0; k < 6; k++) P(Math.floor(h(50 + k) * 12), Math.floor(h(60 + k) * 13), 2 + Math.floor(h(70 + k) * 4), 1 + Math.floor(h(80 + k) * 2), c);
      }
      // estradas: sulcos de roda e poças de lama
      if (t === TL.ROAD || t === TL.DIRT) {
        if (t === TL.ROAD && h(5) < 0.18) { const y0 = Math.floor(h(30) * 8); P(4, y0, 1, 6, "rgba(40,28,16,.22)"); P(11, y0 + 2, 1, 6, "rgba(40,28,16,.22)"); }
        if (h(6) < 0.06) { P(3, 5, 8, 4, "rgba(40,32,22,.55)"); P(4, 6, 3, 1, "rgba(150,140,120,.25)"); }
      }
      // gravetos, palha e pedrinhas soltas
      if (h(7) < 0.25) P(Math.floor(h(8) * 14), Math.floor(h(9) * 14), 2, 1, h(10) < 0.5 ? "rgba(90,70,40,.5)" : "rgba(110,105,95,.5)");
      if (ruim) {
        // cinza e chão queimado
        for (let k = 0; k < 4; k++) if (h(20 + k) < 0.6) P(Math.floor(h(30 + k) * 15), Math.floor(h(40 + k) * 15), 1, 1, "rgba(60,58,54,.6)");
        if (h(11) < 0.05) for (let k = 0; k < 9; k++) P(Math.floor(h(90 + k) * 13), Math.floor(h(100 + k) * 13), 2 + Math.floor(h(110 + k) * 3), 1 + Math.floor(h(120 + k) * 3), "rgba(18,14,10,.2)");
        // sangue seco
        if (h(13) < 0.035) { const cx = 2 + Math.floor(h(14) * 9), cy = 2 + Math.floor(h(15) * 9); P(cx, cy, 4, 2, "rgba(80,14,10,.6)"); P(cx + 1, cy - 1, 2, 4, "rgba(80,14,10,.6)"); P(cx + 4, cy + 2, 2, 1, "rgba(70,12,8,.5)"); }
        // ossos
        if (h(16) < 0.008) { const cx = 3 + Math.floor(h(17) * 8), cy = 4 + Math.floor(h(18) * 8); P(cx, cy, 5, 1, "#cfc6ae"); P(cx - 1, cy - 1, 1, 1, "#cfc6ae"); P(cx - 1, cy + 1, 1, 1, "#cfc6ae"); P(cx + 5, cy - 1, 1, 1, "#cfc6ae"); P(cx + 5, cy + 1, 1, 1, "#cfc6ae"); }
        if (h(19) < 0.003) { const cx = 4 + Math.floor(h(25) * 6), cy = 4 + Math.floor(h(26) * 6); P(cx, cy, 4, 3, "#d8d0b8"); P(cx + 1, cy + 1, 1, 1, "#2a2420"); P(cx + 3, cy + 1, 1, 1, "#2a2420"); P(cx + 1, cy + 3, 2, 1, "#bcb49c"); }
      }
    } else if (chaoDentro.has(t)) {
      // casas: poeira, palha no chão, marcas de bota
      if (h(1) < 0.3) P(Math.floor(h(2) * 13), Math.floor(h(3) * 15), 3, 1, "rgba(170,140,70,.35)");
      if (h(4) < 0.18) P(Math.floor(h(5) * 12), Math.floor(h(6) * 12), 4, 3, "rgba(30,22,14,.18)");
      const reg = regDe(i);
      if (reg && RUIM.has(reg.nc) && h(7) < 0.08) { const cx = 3 + Math.floor(h(8) * 8); P(cx, 6, 4, 3, "rgba(80,14,10,.55)"); P(cx + 3, 8, 3, 1, "rgba(80,14,10,.45)"); }
    }
  };

  // paredes: lama no pé, fuligem, rachaduras e musgo
  const sujas = new WeakSet();
  const _wallSpriteS = wallSprite;
  wallSprite = function (m, f, win, par) {
    const c = _wallSpriteS(m, f, win, par);
    if (!c || sujas.has(c)) return c;
    sujas.add(c);
    const g = c.getContext("2d"), H = c.height;
    let s = (m * 7919 + f * 131 + (win ? 17 : 0) + (par & 1) * 53) >>> 0;
    const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const P = (a, b, w, h, col) => { g.fillStyle = col; g.fillRect(a, b, w, h); };
    const pedra = MATS[m] && MATS[m].pat === "stone";
    if (f & 4) {
      // face da frente: lama subindo do chão
      for (let k = 0; k < 6; k++) P(0, H - 1 - k, T, 1, `rgba(34,24,14,${0.42 - k * 0.07})`);
      for (let k = 0; k < 6; k++) P(Math.floor(R() * 15), H - 4 - Math.floor(R() * 5), 1, 1 + Math.floor(R() * 2), "rgba(40,28,16,.45)");
      // escorridos de chuva e fuligem
      for (let k = 0; k < 2; k++) { const x = Math.floor(R() * 15); P(x, 17, 1, 4 + Math.floor(R() * 8), "rgba(20,16,12,.18)"); }
      if (win) P(4, 16, 8, 3, "rgba(20,16,12,.25)");
      // rachadura
      if (R() < 0.5) { let x = 3 + Math.floor(R() * 10), y = 18 + Math.floor(R() * 4); for (let k = 0; k < 5; k++) { P(x, y, 1, 1, "rgba(15,12,10,.6)"); x += R() < 0.5 ? -1 : 1; y++; } }
      // musgo na pedra
      if (pedra) for (let k = 0; k < 5; k++) P(Math.floor(R() * 15), H - 3 - Math.floor(R() * 6), 1 + Math.floor(R() * 2), 1, R() < 0.5 ? "rgba(70,90,40,.55)" : "rgba(90,105,50,.45)");
    }
    // topo do muro: sujeira e musgo
    for (let k = 0; k < 4; k++) P(3 + Math.floor(R() * 10), 8 + Math.floor(R() * 8), 1, 1, pedra && R() < 0.5 ? "rgba(80,100,45,.5)" : "rgba(20,16,12,.35)");
    return c;
  };
}

// ---------------- névoa e cinza (por quadro, barato) ----------------
{
  const blob = document.createElement("canvas");
  blob.width = blob.height = 128;
  {
    const g = blob.getContext("2d");
    for (let k = 0; k < 18; k++) {
      const x = 30 + Math.random() * 68, y = 30 + Math.random() * 68, r = 18 + Math.random() * 30;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(200,196,180,.22)");
      gr.addColorStop(1, "rgba(200,196,180,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
    }
  }
  const _dw = drawWeather;
  drawWeather = function (g, bw, bh, now, cx, cy) {
    _dw(g, bw, bh, now, cx, cy);
    if (!player || OPTS.ncNevoa === false) return;
    const reg = regionAt(player.x, player.y), ruim = reg && (reg.nc === "cidade_caida" || reg.nc === "ruina");
    const hora = time, madrugada = hora < 8 || hora > 19;
    const forca = (ruim ? 0.5 : 0.3) + (madrugada ? 0.4 : 0) + (weather.kind === "fog" ? 0.6 : 0);
    if (player.inB >= 0) return;
    // névoa baixa: bolhas grandes presas ao mundo, andando devagar com o vento
    const S = 256, drift = now * 0.006;
    g.save();
    g.globalAlpha = Math.min(0.5, forca * 0.55);
    const x0 = Math.floor((cx + drift) / S) - 1, y0 = Math.floor(cy / S) - 1;
    for (let gy = y0; gy <= y0 + Math.ceil(bh / S) + 1; gy++)
      for (let gx = x0; gx <= x0 + Math.ceil(bw / S) + 1; gx++) {
        const r = th(gx & 1023, gy & 1023, 77);
        if (r > 0.55) continue;
        const ox = th(gx & 1023, gy & 1023, 78) * S, oy = th(gx & 1023, gy & 1023, 79) * S;
        const sz = S * (1.3 + r);
        g.drawImage(blob, gx * S + ox - drift - cx - sz / 2, gy * S + oy - cy - sz / 2, sz, sz * 0.6);
      }
    g.restore();
    // cinza caindo nos lugares queimados
    if (ruim) {
      g.fillStyle = "rgba(190,184,170,.55)";
      for (let k = 0; k < 70; k++) {
        const sx = (k * 97.3 + now * (0.008 + (k % 5) * 0.002)) % bw, sy = (k * 61.7 + now * (0.02 + (k % 7) * 0.004)) % bh;
        g.fillRect(Math.floor(sx + Math.sin(now * 0.001 + k) * 6), Math.floor(sy), 1, 1);
      }
      if (time > 18 || time < 6) {
        g.fillStyle = "rgba(255,140,60,.7)";
        for (let k = 0; k < 6; k++) {
          const sx = (k * 211.7 + now * 0.01) % bw, sy = bh - ((k * 131 + now * 0.03) % bh);
          g.fillRect(Math.floor(sx + Math.sin(now * 0.002 + k) * 10), Math.floor(sy), 1, 1);
        }
      }
    }
  };
}

// ---------------- filtro de cor, vinheta e grão ----------------
{
  const jogo = document.getElementById("game");
  const aplicar = () => {
    const on = OPTS.ncSujo !== false;
    if (jogo) jogo.style.filter = on ? "saturate(.72) sepia(.16) contrast(1.07) brightness(.97)" : "";
    vin.style.display = grao.style.display = on ? "block" : "none";
  };
  const vin = document.createElement("div");
  vin.id = "nc-vinheta";
  const grao = document.createElement("div");
  grao.id = "nc-grao";
  {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d"), d = g.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.random() * 255;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    grao.style.backgroundImage = `url(${c.toDataURL()})`;
  }
  if (jogo) { jogo.after(vin); vin.after(grao); }
  aplicar();
  window.ncSujo = (on) => { OPTS.ncSujo = on; aplicar(); };
}
