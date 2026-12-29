"use strict";
// Cedar 62 · Defesas com função: arame corta e atrasa, estacas furam, latas avisam, sacos protegem quem
// atira por cima, refletor ajuda a mirar. Tudo se desgasta, quebra e pode ser consertado.
const defesas62 = (() => {
  const VIDA = { barricade: 160, sandbags: 240, wire: 100, spikes: 90, cans: 30, fence: 80, wall: 340, window: 110 },
    PESO = { barricade: 0.35, sandbags: 0.45, wire: 0.4, spikes: 0.7, cans: 0.2 },
    PISO = new Set(["wire", "spikes", "cans"]);
  let perda = new Map(), // índice do ladrilho → dano sofrido
    luzes = [],
    acc = 0,
    avisoLata = -1e9,
    avisoQuebra = -1e9;
  const em = (e) => idx(Math.floor(e.x / T), Math.floor((e.y - 3) / T)),
    vivo = () => running && player && !lab06,
    longe = (x, y, e = player) => Math.hypot(x - e.x, y - e.y) / T,
    centro = (b) => [b.x * T + 8, b.y * T + 10],
    rumo = (x, y, o = player) => dirWord(Math.atan2(y - o.y, x - o.x)),
    vida = (b) => (VIDA[b.t] ? Math.max(0, 1 - (perda.get(idx(b.x, b.y)) || 0) / VIDA[b.t]) : 1);
  function bater(b, dano) {
    if (!VIDA[b.t] || type23(idx(b.x, b.y)) !== b.t) return;
    const i = idx(b.x, b.y),
      antes = Math.ceil(vida(b) * 3),
      v = (perda.get(i) || 0) + dano;
    perda.set(i, v);
    if (v < VIDA[b.t]) {
      if (Math.ceil(vida(b) * 3) !== antes) dirtyChunks(b.x, b.y);
      return;
    }
    const nome = (BUILD.find((p) => p.id === b.t) || { name: "wall" }).name.toLowerCase(),
      [x, y] = centro(b);
    perda.delete(i);
    removeBuiltRec(b);
    window.SFX?.cue29("break_in", x, y, 26, 0.6);
    const agora = performance.now();
    if (longe(x, y) < 40 && agora - avisoQuebra > 6000) {
      avisoQuebra = agora;
      toast(`The ${nome} to the ${rumo(x, y)} gives way!`);
    }
  }
  // ---------- quem ataca e não acha caminho derruba o que está na frente ----------
  function obstaculo(r) {
    const alvo = r.foe && !r.foe.dead ? r.foe : r.state === "raid" ? { x: r.tx, y: r.ty } : { x: r.lastX, y: r.lastY };
    if (alvo.x === undefined || Math.hypot(alvo.x - r.x, alvo.y - r.y) < 14) return null;
    const a = Math.atan2(alvo.y - r.y, alvo.x - r.x),
      tx = Math.floor(r.x / T),
      ty = Math.floor((r.y - 3) / T);
    let melhor = null,
      nota = 0.2;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const t = type23(idx(tx + dx, ty + dy));
        if (!t || !VIDA[t] || PISO.has(t)) continue;
        const b = builtAt(tx + dx, ty + dy);
        if (!b) continue;
        const [x, y] = centro(b),
          s = Math.cos(Math.atan2(y - r.y, x - r.x) - a) - (dx && dy ? 0.25 : 0);
        if (s > nota) {
          nota = s;
          melhor = b;
        }
      }
    return melhor;
  }
  function golpear(r, dt) {
    const b = r.alvo62;
    if (!b) return false;
    const [x, y] = centro(b),
      f = r.foe;
    if (type23(idx(b.x, b.y)) !== b.t || !built.includes(b) || Math.hypot(x - r.x, y - r.y) > 30 || (f && !f.dead && Math.hypot(f.x - r.x, f.y - r.y) < 18 && los(r.x, r.y - 6, f.x, f.y - 6))) {
      r.alvo62 = null;
      return false;
    }
    r.moving = false;
    r.sT = 0;
    r.aimAng = Math.atan2(y - r.y, x - r.x);
    r.face = faceFromAng(r.aimAng);
    if ((r.bat62 = (r.bat62 || 0) - dt) <= 0) {
      r.bat62 = 0.9 + Math.random() * 0.4;
      r.swingT = 0.2;
      const W = WEAPONS[r.weapon];
      ZS.bang(x, y);
      bater(b, r.zed ? 9 : W && !W.ranged ? Math.max(8, Math.min(24, W.dmg * 0.5)) : 8);
    }
    return true;
  }
  const _anda = moveRaiderTo;
  moveRaiderTo = function (r, gx, gy, dt, m) {
    if (!golpear(r, dt)) _anda(r, gx, gy, dt, m);
  };
  const _zed = zedMove;
  zedMove = function (z, gx, gy, dt, m) {
    if (!golpear(z, dt)) _zed(z, gx, gy, dt, m);
  };
  function preso(r, dt) {
    if ((r.p62 = (r.p62 || 0) + dt) < 0.9) return;
    r.p62 = 0;
    const d = r.x62 === undefined ? 99 : Math.hypot(r.x - r.x62, r.y - r.y62);
    r.x62 = r.x;
    r.y62 = r.y;
    if (d < 5 && !r.alvo62 && !(r.wind > 0) && (r.siege || r.state === "chase" || r.state === "raid" || r.state === "search")) r.alvo62 = obstaculo(r);
  }
  // ---------- chão armado ----------
  function pisar(r, dt) {
    const i = em(r),
      k = map[i] === TL.FENCE ? type23(i) : null;
    if (!PISO.has(k)) {
      r.piso62 = -1;
      return;
    }
    const novo = r.piso62 !== i;
    r.piso62 = i;
    const b = builtAt(i % W, Math.floor(i / W));
    if (!b) return;
    let dano = 0;
    if (k === "wire" && (r.corte62 = (r.corte62 || 0) - dt) <= 0) {
      r.corte62 = 0.5;
      dano = 4;
      bater(b, 1.6);
    } else if (k === "spikes" && novo) {
      dano = 26;
      bater(b, 12);
    } else if (k === "cans" && novo) {
      latas(r);
      bater(b, 3);
    }
    if (!dano) return;
    r.hp -= dano;
    r.hurtT = 0.12;
    blood(r.x, r.y - 3, Math.random() * 6.28, 4);
    if (r.hp <= 0) {
      r.byPlayer = false;
      killRaider(r, 0);
    }
  }
  function latas(r) {
    r.visto62 = performance.now() + 9000;
    if (performance.now() - avisoLata < 12000) return;
    avisoLata = performance.now();
    window.SFX?.cue29("shards", r.x, r.y, 30, 0.35);
    if (longe(r.x, r.y) < 45) toast(`Cans rattle to the ${rumo(r.x, r.y)}. Something is out there.`);
    // guardas livres vão ver o que é
    let k = 0;
    for (const n of members())
      if (k < 3 && !n.dead && n.state === "guard" && !crewOf(n).away && longe(r.x, r.y, n) < 24) {
        n.wp = { x: r.x + (n.x > r.x ? 24 : -24), y: r.y };
        n.t = 9;
        k++;
      }
  }
  // ---------- refletor ----------
  function achaLuzes() {
    luzes = darkness(time) > 0.35 ? objs.filter((o) => o.type === "floodlight" && isPowered(o)) : [];
  }
  const iluminado = (e) => e.visto62 > performance.now() || luzes.some((o) => Math.hypot(o.x * T + 8 - e.x, o.y * T + 8 - e.y) < 11 * T);
  mira62 = (tgt) => (tgt !== player && (tgt.isRaider || tgt.zed) && iluminado(tgt) ? 0.27 : 0.45);
  const _perto = nearestFoe;
  nearestFoe = function (a, r) {
    if (a.role === "member" && luzes.length && luzes.some((o) => Math.hypot(o.x * T + 8 - a.x, o.y * T + 8 - a.y) < 12 * T)) r *= 1.35;
    return _perto(a, r);
  };
  // ---------- jogador no arame ----------
  let pj = 0;
  function jogador(dt) {
    if (driving || player.onTower || map[em(player)] !== TL.FENCE || type23(em(player)) !== "wire" || !player.moving) return;
    if ((pj -= dt) > 0) return;
    pj = 0.7;
    if (player.health > 8) player.health -= 1.5;
    player.hurtT = 0.12;
    tip("wire62", "Barbed wire slows and cuts whoever crosses it, you included. Leave yourself a gate.");
  }
  const _tick = lifeTick;
  lifeTick = function (dt) {
    _tick(dt);
    if (!vivo()) return;
    if ((acc += dt) > 0.6) {
      acc = 0;
      achaLuzes();
    }
    jogador(dt);
    for (const r of raiders.slice()) {
      if (r.dead || longe(r.x, r.y) > 70) continue;
      if (built.length) {
        pisar(r, dt);
        if (r.hp > 0) preso(r, dt);
      }
    }
  };
  // ---------- conta da base ----------
  const daBase = () => (BASE ? built.filter((b) => VIDA[b.t] && Math.hypot(b.x * T + 8 - BASE.x, b.y * T + 8 - BASE.y) < 30 * T) : []),
    faróis = () => objs.filter((o) => o.type === "floodlight" && BASE && Math.hypot(o.x * T - BASE.x, o.y * T - BASE.y) < 30 * T);
  function extra() {
    let s = 0;
    for (const b of daBase()) s += (PESO[b.t] || 0) * vida(b);
    for (const o of faróis()) if (isPowered(o)) s += 1.5;
    return Math.min(10, s);
  }
  function resumo() {
    const q = {};
    let falta = 0,
      ruins = 0;
    for (const b of daBase()) {
      q[b.t] = (q[b.t] || 0) + 1;
      const p = perda.get(idx(b.x, b.y)) || 0;
      falta += p;
      if (p) ruins++;
    }
    const f = faróis();
    if (f.length) q.floodlight = f.length;
    return { q, ruins, custo: Math.ceil(falta / 30), acesos: f.filter(isPowered).length };
  }
  function consertar(limite = Infinity) {
    let gasto = 0,
      n = 0,
      sobra = 0;
    for (const b of daBase()) {
      const i = idx(b.x, b.y);
      let p = perda.get(i) || 0;
      if (!p) continue;
      while (p > 0) {
        if (sobra <= 0) {
          if (BASE.res.mats < 1 || gasto >= limite) break;
          BASE.res.mats--;
          gasto++;
          sobra = 30;
        }
        const u = Math.min(p, sobra);
        p -= u;
        sobra -= u;
      }
      if (p > 0) perda.set(i, p);
      else {
        perda.delete(i);
        n++;
      }
      dirtyChunks(b.x, b.y);
      if (sobra <= 0 && (BASE.res.mats < 1 || gasto >= limite)) break;
    }
    return { gasto, n };
  }
  const _def = baseDefense;
  baseDefense = () => _def() + extra();
  const _abs = siegeAbstract;
  siegeAbstract = function (n) {
    _abs(n);
    for (const b of daBase()) if (!["wall", "window"].includes(b.t) && Math.random() < 0.5) bater(b, VIDA[b.t] * (0.1 + Math.random() * 0.3));
  };
  const _dia = baseDay;
  baseDay = function () {
    _dia();
    if (!BASE || lab06) return;
    const m = members().filter((n) => !n.dead && !crewOf(n).away && crewOf(n).job === "mechanic");
    if (!m.length || !resumo().ruins) return;
    const r = consertar(4 * m.length);
    if (r.gasto && BASE.log.length) BASE.log[BASE.log.length - 1] += ` ${m[0].name} mended the defences (${r.gasto} materials).`;
  };
  // ---------- ferramenta de conserto no modo construção ----------
  const _fan = updateGhost;
  updateGhost = function () {
    if (!buildMode || BUILD[buildSel]?.id !== "repair62") return _fan();
    const p = BUILD[buildSel],
      [tx, ty] = ghostTile(),
      b = builtAt(tx, ty),
      perto = Math.hypot(tx * T + 8 - player.x, ty * T + 8 - player.y) <= 6 * T,
      why = !b || !VIDA[b.t] ? "Point at something you built" : !perda.get(idx(tx, ty)) ? "Nothing to repair" : !perto ? "Too far" : !canAfford(buildCost(p)) ? "Not enough materials" : "";
    ghost = { p, tx, ty, gx: tx, gy: ty, w: 1, h: 1, ok: !why, why, rec62: b };
  };
  const _por = placeBuild;
  placeBuild = function () {
    if (!ghost || ghost.p.id !== "repair62") return _por();
    if (!ghost.ok) return toast(ghost.why);
    const b = ghost.rec62,
      i = idx(b.x, b.y);
    if (!perda.get(i)) return;
    payCost(buildCost(ghost.p));
    const p = perda.get(i) - VIDA[b.t] * 0.6;
    if (p > 0) perda.set(i, p);
    else perda.delete(i);
    dirtyChunks(b.x, b.y);
    window.SFX && SFX.build(b.x * T + 8, b.y * T + 8);
    renderHotbar();
  };
  // peça desmontada ou trocada não deixa dano para a próxima
  const _coloca = placeTile;
  placeTile = function (k, x, y, st) {
    perda.delete(idx(x, y));
    return _coloca(k, x, y, st);
  };
  // ---------- desenho ----------
  const _lad = drawTile;
  drawTile = function (g, x, y, u, v) {
    _lad(g, x, y, u, v);
    const p = perda.size && perda.get(idx(x, y));
    if (!p) return;
    const k = type23(idx(x, y));
    if (!VIDA[k] || p < VIDA[k] / 3) return;
    const forte = p > (VIDA[k] * 2) / 3;
    g.fillStyle = "#14100ccc";
    for (let j = 0; j < (forte ? 9 : 5); j++) {
      const a = Math.floor(th(x, y, 621 + j) * 13),
        b = Math.floor(th(y, x, 641 + j) * 12);
      g.fillRect(u + a, v + b, 1 + (j % 3), 1);
      g.fillRect(u + a + 1, v + b + 1, 1, 2);
    }
    if (forte) g.fillRect(u + 4 + Math.floor(th(x, y, 660) * 6), v + 2, 3, 11);
  };
  const _tempo = drawWeather;
  drawWeather = function (g, w, h, t, cx, cy) {
    if (perda.size && (buildMode || SIEGE))
      for (const [i, p] of perda) {
        const k = type23(i);
        if (!VIDA[k]) continue;
        const x = (i % W) * T - cx,
          y = Math.floor(i / W) * T - cy;
        if (x < -16 || y < -16 || x > w || y > h) continue;
        const f = Math.max(0, 1 - p / VIDA[k]);
        g.fillStyle = "#000b";
        g.fillRect(Math.round(x) + 1, Math.round(y) - 3, 14, 3);
        g.fillStyle = f > 0.6 ? "#9fc07a" : f > 0.3 ? "#dcae52" : "#d0563c";
        g.fillRect(Math.round(x) + 2, Math.round(y) - 2, Math.max(1, Math.round(12 * f)), 1);
      }
    return _tempo(g, w, h, t, cx, cy);
  };
  // ---------- gravação ----------
  const _ser = serialize;
  serialize = function () {
    const s = _ser();
    s.def62 = [...perda].map(([i, p]) => [i, Math.round(p)]);
    return s;
  };
  const _apl = applySave;
  applySave = function (s) {
    perda = new Map();
    luzes = [];
    _apl(s);
    for (const [i, p] of s.def62 || []) if (VIDA[type23(i)]) perda.set(i, p);
    if (perda.size) chunkCache.clear();
  };
  const _ini = startGame;
  startGame = function () {
    perda = new Map();
    luzes = [];
    _ini();
  };
  document.getElementById("btn-start").onclick = () => startGame();
  return { bater, vida, resumo, consertar, extra, iluminado, VIDA, get perda() { return perda; }, get luzes() { return luzes; } };
})();
