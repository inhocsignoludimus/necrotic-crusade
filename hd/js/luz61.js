"use strict";
// Cedar 61 · Luz: dia claro, sombras do sol, igreja acesa à noite e um clarão distante que guia até ela.
const luz61 = (() => {
  const caida = (q) => !!(DIR && DIR.caidas && DIR.caidas[q.b.id]),
    ativa = () => player && !lab06;
  // ---------- sombras do sol: prédios e árvores ----------
  const _nave = drawNaves04;
  drawNaves04 = function (g, cx, cy, bw, bh) {
    _nave(g, cx, cy, bw, bh);
    const dk = darkness(time),
      ceu = { clear: 1, cloudy: 0.35, rain: 0.12, storm: 0.05, snow: 0.3 }[weather.kind] ?? 0.5,
      a = 0.34 * ceu * (1 - dk);
    if (a < 0.02 || time < 5.5 || time > 19) return;
    const k = Math.max(-1, Math.min(1, (time - 12.2) / 6.2)),
      dx = Math.round(k * 34 + (k < 0 ? -4 : 4)),
      dy = 6;
    g.save();
    g.beginPath();
    const feito = new Set();
    for (const ci of visibleChunks(1)) {
      for (const b of chunkBlds[ci]) {
        if (feito.has(b) || player.inB === b.id) continue;
        feito.add(b);
        const x = b.x * T - cx,
          y = b.y * T - cy,
          w = b.w * T,
          h = b.h * T,
          L = Math.round(dx * (b.tower ? 1.8 : 1));
        if (x + w < -80 || x > bw + 80 || y + h < -20 || y > bh + 20) continue;
        if (L > 0) g.rect(x + w, y + dy, L, h);
        else g.rect(x + L, y + dy, -L, h);
        g.rect(x + (L > 0 ? 0 : L), y + h, w + Math.abs(L), dy);
      }
      for (const o of chunkObjs[ci]) {
        if (o.type !== "tree") continue;
        const x = o.x * T - cx + 8,
          y = o.y * T - cy + 13;
        if (x < -60 || x > bw + 60 || y < -20 || y > bh + 20) continue;
        g.moveTo(x + dx * 0.7 + 11 + Math.abs(dx) * 0.35, y + 2);
        g.ellipse(x + dx * 0.7, y + 2, 11 + Math.abs(dx) * 0.35, 5, 0, 0, 6.283);
      }
    }
    g.fillStyle = `rgba(14,20,38,${a})`;
    g.fill();
    g.restore();
  };
  // ---------- a igreja à noite ----------
  const vista = (q, cx, cy) => {
    const c = q.b.roofCv;
    if (!c || caida(q)) return null;
    const x = q.b.x * T - 2 - cx,
      y = q.b.y * T - 6 - HW - cy,
      ex = x + (q.b.doors[0][0] - q.b.x) * 16 + 10;
    if (ex < -180 || ex > lcv.width + 180 || y + c.height < -160 || y > lcv.height + 160) return null;
    return { x: ex, y: y + c.height };
  };
  const _cera = wax04;
  wax04 = function (lights, cx, cy, now) {
    _cera(lights, cx, cy, now);
    for (const q of parishes04) {
      if (caida(q)) continue;
      const dentro = q.b.id === player.inB;
      if (dentro) {
        lights.push({ x: q.ax * T + 16 - cx, y: q.ay * T + 10 - cy, lift: 8, r: 150 * flick(now, 5), a: 0.95, warm: 0.3 });
        for (let y = q.ay + 5; y < q.dy; y += 4)
          for (const s of [-1, 1]) lights.push({ x: (q.dx + s * 3) * T + 8 - cx, y: y * T - cy, lift: 6, r: 66 * flick(now, y * 7 + s), a: 0.85, warm: 0.2 });
      } else if (vista(q, cx, cy)) {
        const x = q.dx * T + 8 - cx,
          y = (q.dy + 2) * T - cy;
        lights.push({ x, y, lift: 0, r: 128 * flick(now, 9), a: 0.95, warm: 0.34 });
        for (const s of [-1, 1]) lights.push({ x: x + s * 52, y, lift: 0, r: 74 * flick(now, 20 + s), a: 0.85, warm: 0.22 });
      }
    }
  };
  let rosa = null;
  const _noite = night36;
  night36 = function (g, lights, cx, cy, dk) {
    _noite(g, lights, cx, cy, dk);
    if (!ativa()) return;
    for (const q of parishes04) {
      const v = vista(q, cx, cy),
        a = (q.b.alpha ?? 1) * Math.min(1, dk * 1.25);
      if (!v || a < 0.03) continue;
      if (!rosa) {
        rosa = document.createElement("canvas");
        rosa.width = rosa.height = 40;
        rose04(rosa.getContext("2d"), 20, 20, 16);
      }
      const { x, y } = v,
        halo = (hx, hy, r, cor, k) => {
          const f = g.createRadialGradient(hx, hy, 0, hx, hy, r);
          f.addColorStop(0, `rgba(${cor},${k * a})`);
          f.addColorStop(1, `rgba(${cor},0)`);
          g.fillStyle = f;
          g.fillRect(hx - r, hy - r, 2 * r, 2 * r);
        };
      g.save();
      g.globalAlpha = a;
      g.drawImage(rosa, x - 20, y - 47);
      // vitrais: a luz das velas atravessa o vidro colorido
      const cores = ["#ffcf7a", "#7fc4d8", "#ff9a62", "#ffcf7a", "#8fa6e6"];
      for (const s of [-1, 1])
        for (let j = 0; j < 5; j++) {
          g.fillStyle = cores[(j + (s > 0 ? 2 : 0)) % 5];
          g.fillRect(x + 43 * s - 6, y - 49 + 8 * j, 5, 5);
          g.fillStyle = cores[(j + 3) % 5];
          g.fillRect(x + 43 * s + 2, y - 49 + 8 * j, 4, 5);
        }
      g.globalAlpha = 1;
      g.globalCompositeOperation = "lighter";
      halo(x, y - 27, 70, "255,150,70", 0.2);
      for (const s of [-1, 1]) halo(x + 43 * s, y - 32, 46, "255,150,80", 0.16);
      halo(x, y - 69, 26, "255,180,100", 0.22); // sinos
      // cores do vitral no gramado
      for (const [ox, cor] of [[-46, "120,170,255"], [0, "255,170,90"], [44, "255,120,110"]]) halo(x + ox, y + 46, 34, cor, 0.16);
      g.restore();
    }
  };
  // ---------- hora do dia ----------
  const _tempo = drawWeather;
  drawWeather = function (g, w, h, t, cx, cy) {
    _tempo(g, w, h, t, cx, cy);
    if (!ativa()) return;
    const dk = darkness(time);
    g.save();
    if (dk < 0.95 && player.inB < 0) {
      const claro = weather.kind === "clear" ? 1 : weather.kind === "cloudy" ? 0.45 : 0.15,
        cedo = Math.max(0, 1 - Math.abs(time - 7) / 2.6);
      g.globalCompositeOperation = "soft-light";
      g.fillStyle = `rgba(255,${Math.round(236 - 46 * cedo)},${Math.round(196 - 90 * cedo)},${(0.2 + 0.22 * cedo) * claro * (1 - dk)})`;
      g.fillRect(0, 0, w, h);
    }
    // clarão da igreja no horizonte
    if (dk > 0.3 && player.inB < 0) {
      let q = null,
        D = 70;
      for (const v of parishes04) {
        const d = Math.hypot(v.dx - player.x / T, v.dy - player.y / T);
        if (d < D && !caida(v)) [q, D] = [v, d];
      }
      if (q && D > 13) {
        const a = Math.atan2(q.dy - player.y / T, q.dx - player.x / T),
          px = player.x - cx,
          py = player.y - cy,
          k = Math.min(Math.abs((Math.cos(a) > 0 ? w - px : px) / (Math.cos(a) || 1e-6)), Math.abs((Math.sin(a) > 0 ? h - py : py) / (Math.sin(a) || 1e-6))),
          x = px + Math.cos(a) * k,
          y = py + Math.sin(a) * k,
          r = 90 + 60 * (1 - D / 70),
          f = g.createRadialGradient(x, y, 0, x, y, r);
        f.addColorStop(0, `rgba(255,178,92,${0.34 * dk * (1 - D / 78) * (0.94 + 0.06 * Math.sin(t / 700))})`);
        f.addColorStop(1, "rgba(255,178,92,0)");
        g.globalCompositeOperation = "lighter";
        g.fillStyle = f;
        g.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
    }
    g.restore();
  };
  return { caida };
})();
