"use strict";
// Cedar 61 · O jogador começa longe da igreja, ouve o sino do Ângelus (6h, 12h, 18h) e a encontra sozinho.
let CONHECE = { ig: [] }; // igrejas que este personagem já encontrou
const igreja61 = (() => {
  const d = (q) => Math.hypot(q.dx - player.x / T, q.dy - player.y / T);
  const conhece = (q) => lab06 || CONHECE.ig.includes(q.b.id);
  // casa ou calçada da cidade, a pé da igreja mas sem vê-la
  function comeco(cidade) {
    const r = regions.find((v) => v.name === cidade),
      q = parishes04.find((v) => v.city === cidade);
    if (!r) return null;
    const dist = (x, y) => (q ? Math.hypot(q.dx - x, q.dy - y) : 99),
      solto = (x, y) => inB(x, y) && walk[idx(x, y)] && !objGrid[idx(x, y)] && !doors.has(idx(x, y));
    const casas = buildings.filter((b) => {
      if (!b || b.parish04 || b.safe || b.bunker || b.tower || !b.doors.length || !/^(house|apartment)/.test(b.t)) return false;
      const x = b.x + b.w / 2,
        y = b.y + b.h / 2,
        D = dist(x, y);
      return x >= r.x - 6 && x < r.x + r.w + 6 && y >= r.y - 6 && y < r.y + r.h + 6 && D > 38;
    });
    // as mais perto dos 55 tiles de distância primeiro, com sorteio entre elas
    casas.sort((a, b) => Math.abs(dist(a.x, a.y) - 55) - Math.abs(dist(b.x, b.y) - 55));
    for (const b of casas.slice(0, 8).sort(() => Math.random() - 0.5)) {
      const L = [];
      for (let y = b.y + 1; y < b.y + b.h - 1; y++) for (let x = b.x + 1; x < b.x + b.w - 1; x++) if (bld[idx(x, y)] === b.id && solto(x, y) && sai(x, y)) L.push([x, y]);
      if (L.length) return [...rpick(L), cidade];
    }
    for (let k = 0; k < 4000; k++) {
      const x = Math.floor(r.x + Math.random() * r.w),
        y = Math.floor(r.y + Math.random() * r.h);
      if (dist(x, y) > 34 && solto(x, y) && bld[idx(x, y)] < 0) return [x, y, cidade];
    }
    return null;
  }
  // dá para chegar à rua sem abrir cadeado
  function sai(x, y) {
    const v = new Set([idx(x, y)]),
      f = [[x, y]];
    while (f.length && v.size < 900) {
      const [a, b] = f.shift();
      if (bld[idx(a, b)] < 0) return true;
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = idx(a + i, b + j);
        if (!inB(a + i, b + j) || v.has(k)) continue;
        const p = doors.get(k);
        if (p ? !p.code && !p.locked : walk[k]) {
          v.add(k);
          f.push([a + i, b + j]);
        }
      }
    }
    return false;
  }
  // ---------- o encontro ----------
  const caixa = document.createElement("div");
  caixa.id = "achou61";
  document.body.append(caixa);
  let some = 0;
  function encontrar(q) {
    const primeira = !CONHECE.ig.length;
    CONHECE.ig.push(q.b.id);
    if (luz61.caida(q)) return toast(`${q.title}. The doors are open and the candles are out.`);
    bells04();
    caixa.innerHTML = "<b></b><i></i>";
    caixa.firstChild.textContent = q.title;
    caixa.lastChild.textContent = primeira ? "Candles in the windows. Someone is still here." : "Another light that hasn't gone out.";
    caixa.classList.add("on");
    clearTimeout(some);
    some = setTimeout(() => caixa.classList.remove("on"), 6500);
    player.stamina = player.maxStamina;
    if (primeira) {
      player.health = Math.min(player.maxHealth, player.health + 15);
      tip("igreja61", "A church. Its priests keep the doors open and the infected out. You can sleep here, ask for news, and come to Mass on Sundays at 6 PM.");
    }
    if (DIR) DIR.pressao = Math.max(0, DIR.pressao - 40);
  }
  let acc = 0,
    hora = -1;
  const _tick = lifeTick;
  lifeTick = function (dt) {
    _tick(dt);
    if (lab06 || (acc += dt) < 0.4) return;
    acc = 0;
    if (typeof levelAt === "function" && levelAt(player.x, player.y)) return;
    for (const q of parishes04) if (!conhece(q) && (player.inB === q.b.id || (d(q) < 13 && player.y > q.b.y * T))) encontrar(q);
    // Ângelus
    const h = Math.floor(time);
    if (h !== hora) {
      const antes = hora;
      hora = h;
      if (antes < 0 || ![6, 12, 18].includes(h)) return;
      const missa = sunday04() && h === 18 && parishes04.some((q) => d(q) < 45); // esse sino já toca sozinho
      const q = parishes04.filter((v) => !luz61.caida(v) && d(v) < 110).sort((a, b) => d(a) - d(b))[0];
      if (!q || (missa && conhece(q))) return;
      if (!missa) bells04();
      const onde = dirWord(Math.atan2(q.dy - player.y / T, q.dx - player.x / T));
      toast(conhece(q) ? `The Angelus bell of ${q.title}.` : `A church bell${d(q) > 50 ? ", far off" : ""}, to the ${onde}. Someone is still ringing it.`);
    }
  };
  // o letreiro da missa só aparece para quem conhece a igreja
  const _hud = updateHud;
  updateHud = function (dt) {
    _hud(dt);
    if (lab06 || !player) return;
    const el = document.getElementById("parish-info");
    if (el && /Sunday Mass/.test(el.textContent) && !parishes04.some((q) => d(q) < 45 && conhece(q))) el.textContent = el.textContent.split(" · ")[0];
  };
  const _ser = serialize;
  serialize = function () {
    const s = _ser();
    s.conhece61 = { ig: CONHECE.ig.slice() };
    return s;
  };
  const _apl = applySave;
  applySave = function (s) {
    _apl(s);
    // partidas antigas já tinham todas as cruzes no mapa
    CONHECE = { ig: s.conhece61 ? s.conhece61.ig.slice() : parishes04.map((q) => q.b.id) };
    hora = -1;
  };
  const _ini = startGame;
  startGame = function () {
    CONHECE = { ig: [] };
    hora = -1;
    _ini();
  };
  document.getElementById("btn-start").onclick = () => startGame();
  return { comeco, conhece, encontrar };
})();
