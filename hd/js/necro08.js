"use strict";
// =====================================================================
// NECROTIC CRUSADE HD · 08 — os tipos de necrótico do jogo original.
// Por cima da IA dos infectados do After Light, cada morto ganha z.nc:
//   comum ..... o de sempre
//   inchado ... lento e duro; ao morrer estoura numa nuvem pestilenta
//   noturno ... olhos vermelhos; de noite corre muito mais
//   arauto .... pálido, de mortalha; quando vê alguém, grita e chama os outros
//   cavaleiro . de cota de malha (o "cop" do AL): vida e golpe pesados
// Pesos iguais aos do Necrotic (horda.js): pântano/água dá inchados,
// castelos dão cavaleiros, noite dá noturnos, ruínas dão arautos.
// =====================================================================
const NC_TIPOS = {
  comum: { hp: 1, sp: 1, dmg: 1, nome: "Necrotic" },
  inchado: { hp: 1.8, sp: 0.65, dmg: 1.3, nome: "Bloated" },
  noturno: { hp: 1.3, sp: 1.15, spNoite: 1.65, dmg: 1.3, nome: "Nightstalker" },
  arauto: { hp: 2.6, sp: 1.05, dmg: 1.5, nome: "Herald of the Rite" },
  cavaleiro: { hp: 2.4, sp: 0.85, dmg: 1.9, nome: "Dead Knight" },
};
const NC_XP = { comum: 6, noturno: 10, inchado: 10, arauto: 22, cavaleiro: 30 };
let ncNuvens = [];

function ncPertoDeAgua(x, y) {
  const tx = Math.floor(x / T), ty = Math.floor(y / T);
  for (let k = 0; k < 10; k++) {
    const a = tx + Math.round((Math.random() - 0.5) * 10), b = ty + Math.round((Math.random() - 0.5) * 10);
    if (inB(a, b) && map[idx(a, b)] === TL.WATER) return true;
  }
  return false;
}
function ncSortearTipo(x, y, kind) {
  if (kind === "cop") return "cavaleiro";
  const reg = regionAt(x, y), noite = darkness(time) > 0.45;
  const P = {
    comum: 70,
    noturno: noite ? 22 : 4,
    inchado: ncPertoDeAgua(x, y) ? 30 : kind === "gown" || kind === "hazmat" ? 25 : 6,
    cavaleiro: reg?.nc === "castelo" ? 18 : 1.5,
    arauto: reg?.nc === "ruina" || reg?.nc === "cidade_caida" ? 5 : 1.2,
  };
  let s = 0;
  for (const k in P) s += P[k];
  let r = Math.random() * s;
  for (const k in P) if ((r -= P[k]) < 0) return k;
  return "comum";
}
{
  const _spawnZedT = spawnZed;
  spawnZed = function (x, y, o = {}) {
    if (!o.kind && !o.nc) {
      // o tipo pode puxar a roupa: cavaleiro veste malha, inchado vira pestilento
      const t = ncSortearTipo(x, y, null);
      if (t === "cavaleiro") o = { ...o, kind: "cop" };
      if (t === "inchado") o = { ...o, kind: Math.random() < 0.5 ? "gown" : "hazmat" };
      o = { ...o, nc: t };
    }
    const z = _spawnZedT(x, y, o);
    if (!z) return z;
    const t = o.nc || ncSortearTipo(x, y, z.kind);
    const D = NC_TIPOS[t];
    z.nc = t;
    z.hp = z.max = z.hp * D.hp;
    z.ncSp = z.speed * D.sp;
    z.speed = z.ncSp;
    z.grito = 4 + Math.random() * 4;
    if (t === "noturno") {
      z.look.skin = rpick(["#6a6e62", "#5e6458", "#707266"]);
      z.look.jacket = greyed(rpick(["#2a2622", "#262a26", "#30282a"]), 0.2, 0.8);
      z.look.jacketD = darkHex(z.look.jacket, 0.75);
    }
    if (t === "arauto") {
      z.look.skin = "#d4d2c4";
      z.look.jacket = "#cfc8b4";
      z.look.jacketD = "#a8a08c";
      z.look.pants = "#cfc8b4";
      z.look.ncKind = "gown";
      z.equip.head = null;
    }
    if (t === "inchado") {
      z.look.skin = rpick(["#8a9a6a", "#7e9062", "#94a070"]);
      z.equip.head = null;
    }
    if (t === "cavaleiro") {
      z.equip.body = "vest_heavy";
      if (!z.equip.head) z.equip.head = "mil_helmet";
    }
    return z;
  };
}

// dano por tipo: zedHit lê zd("dmg"), então ele é escalado durante o golpe
{
  let mulDano = 1;
  const _zdT = zd;
  zd = function (k) {
    const v = _zdT(k);
    return k === "dmg" ? v * mulDano : v;
  };
  const _zedHitT = zedHit;
  zedHit = function (z, foe) {
    mulDano = NC_TIPOS[z.nc]?.dmg || 1;
    try { _zedHitT(z, foe); } finally { mulDano = 1; }
  };
}

// noturno acelera de noite; arauto grita quando persegue
{
  const _updateZedT = updateZed;
  updateZed = function (z, dt) {
    if (z.nc === "noturno") z.speed = z.ncSp * (darkness(time) > 0.45 ? NC_TIPOS.noturno.spNoite / NC_TIPOS.noturno.sp : 1);
    if (z.nc === "arauto" && z.state === "chase" && z.foe) {
      z.grito -= dt;
      if (z.grito <= 0) {
        z.grito = 14;
        z.ncGritoT = 1.2;
        alertRaiders(z.x, z.y, 22 * T);
        for (const r of raiders) if (r.zed && r !== z && Math.hypot(r.x - z.x, r.y - z.y) < 22 * T) {
          r.state = "search"; r.lastX = z.foe.x; r.lastY = z.foe.y; r.seenT = 0;
        }
        ZS.groan(z.x, z.y, true);
        window.SFX?.cue29?.("arauto_grito", z.x / T, z.y / T, 40, 1);
        if (Math.hypot(z.x - player.x, z.y - player.y) < 30 * T) toast("A Herald of the Rite shrieks — the dead answer.");
      }
    }
    if (z.ncGritoT > 0) z.ncGritoT -= dt;
    _updateZedT(z, dt);
  };
}

// morte: XP do tipo e o estouro do inchado
{
  const _killRaiderT = killRaider;
  killRaider = function (r, ang) {
    if (r.zed && r.nc === "inchado") {
      ncNuvens.push({ x: r.x, y: r.y - 4, t: 7 });
      for (let k = 0; k < 30; k++) {
        const a = Math.random() * 6.28, s = 20 + Math.random() * 40;
        particles.push({ x: r.x, y: r.y - 6, vx: Math.cos(a) * s, vy: Math.sin(a) * s, z: 6, vz: 20 + Math.random() * 30, life: 0.7, col: Math.random() < 0.5 ? "#6a7a2a" : "#8a9a3a" });
      }
      window.SFX?.cue29?.("inchado_estouro", r.x / T, r.y / T, 30, 1);
      if (Math.hypot(r.x - player.x, r.y - player.y) < 14 * T) toast("The bloated one bursts — don't breathe the miasma!");
    }
    if (r.zed && r.byPlayer && r.nc && typeof window.ncGanharXP === "function") window.ncGanharXP(NC_XP[r.nc] || 6, r.nc);
    _killRaiderT(r, ang);
  };
}

// nuvem pestilenta: fere e adoece quem fica dentro; desenhada com partículas
{
  const _lifeTickT = lifeTick;
  lifeTick = function (dt) {
    _lifeTickT(dt);
    if (!ncNuvens.length) return;
    for (const n of ncNuvens) {
      n.t -= dt;
      const R = 2.2 * T * Math.min(1, 0.5 + n.t / 7);
      if (Math.random() < dt * 45)
        for (let k = 0; k < 2; k++) {
          const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * R;
          particles.push({ x: n.x + Math.cos(a) * d, y: n.y + Math.sin(a) * d * 0.7, vx: (Math.random() - 0.5) * 6, vy: -3, z: 3 + Math.random() * 8, vz: 40, life: 0.35, col: Math.random() < 0.5 ? "#7a8a3a" : "#5e6e2a" });
        }
      if (player && player.health > 0 && Math.hypot(player.x - n.x, player.y - n.y) < R) {
        hurtPlayer(4 * dt, null, null, true);
        player.sick = Math.max(player.sick || 0, 4);
        if (!n.avisou) { n.avisou = true; tip("miasma", "Miasma! The burst of a bloated necrotic sickens anyone who breathes it. Step out of the green cloud."); }
        if (player.health <= 0) player.cause = "zeds";
      }
      for (const z of raiders) if (!z.zed && Math.hypot(z.x - n.x, z.y - n.y) < R) z.hp -= 3 * dt;
    }
    ncNuvens = ncNuvens.filter((n) => n.t > 0);
  };
}

// desenho: barriga do inchado, olhos vermelhos do noturno, boca do arauto
{
  const _drawZedT = drawZed;
  drawZed = function (g, r, x, y) {
    const t = r.nc;
    if (t === "inchado") {
      const P = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
      _drawZedT(g, r, x, y);
      if (r.face !== "up") {
        P(-5, -12, 10, 5, r.look.skin); P(-4, -7, 8, 1, darkHex(r.look.skin, 0.8));
        P(-3, -11, 2, 1, "#a8b884"); P(1, -9, 2, 2, "#5a6a2a"); P(-2, -8, 1, 1, "#6a3a20");
      } else P(-5, -12, 10, 4, r.look.jacket);
      return;
    }
    _drawZedT(g, r, x, y);
    if (r.hurtT > 0) return;
    const P = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
    if (t === "noturno") {
      if (r.face === "down") { P(-2, -17, 1, 1, "#ff2a1a"); P(1, -17, 1, 1, "#ff2a1a"); }
      else if (r.face !== "up") P(r.face === "left" ? -3 : 2, -18, 1, 1, "#ff2a1a");
      if (darkness(time) > 0.45) { g.fillStyle = "rgba(255,40,20,0.25)"; g.fillRect(x - 3, y - 18, 6, 3); }
    }
    if (t === "arauto") {
      if (r.face === "down") { P(-2, -17, 1, 1, "#1a1a1a"); P(1, -17, 1, 1, "#1a1a1a"); P(-1, -15, 2, r.ncGritoT > 0 ? 3 : 1, "#1a0a0a"); }
      if (r.ncGritoT > 0) {
        g.strokeStyle = `rgba(230,220,200,${0.5 * r.ncGritoT})`;
        g.lineWidth = 1;
        for (let k = 0; k < 2; k++) { g.beginPath(); g.arc(x, y - 16, 6 + k * 5 + (1.2 - r.ncGritoT) * 14, 0, 6.28); g.stroke(); }
      }
    }
  };
}

