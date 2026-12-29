"use strict";
// =====================================================================
// AFTER LIGHT — military bases. Three abandoned army sites out in the
// countryside (always in the same places): fenced compound, watchtowers,
// army tents, sandbags, crates, ammo boxes, weapon racks and an army
// pickup. A handful of armed deserters still guard each one.
// Also: night vision goggles (battery powered).
// Loaded after life.js.
// =====================================================================
const BASE_NAMES = ["Camp Hollis", "Checkpoint Bravo", "Fort Garrow"];
let milBases = [];

function milBaseAt(tx, ty) {
  return milBases.find((b) => tx >= b.x0 && tx < b.x0 + b.w && ty >= b.y0 && ty < b.y0 + b.h) || null;
}
function milBaseNear(tx, ty, r) {
  return milBases.some((b) => Math.hypot(b.x0 + b.w / 2 - tx, b.y0 + b.h / 2 - ty) < r);
}

const _placePeopleMil = placePeople;
placePeople = function () {
  _placePeopleMil();
  milBases = [];
  const rr = mulberry32(5150),
    BW = 26,
    BH = 20;
  const natural = (t) => t === TL.GRASS || t === TL.FOREST || t === TL.FIELD;
  const tileOk = (x, y) => {
    if (!inB(x, y)) return false;
    const i = idx(x, y);
    return natural(map[i]) && regionId[i] === 255 && bld[i] < 0 && !reserved[i] && !doors.has(i);
  };
  const areaOk = (x0, y0) => {
    for (const [x, y] of [
      [x0, y0],
      [x0 + BW, y0],
      [x0, y0 + BH],
      [x0 + BW, y0 + BH],
      [x0 + BW / 2, y0 + BH / 2],
    ])
      if (!tileOk(x, y)) return false;
    for (let y = y0 - 3; y <= y0 + BH + 3; y++)
      for (let x = x0 - 3; x <= x0 + BW + 3; x++) if (!tileOk(x, y)) return false;
    return true;
  };
  const nearestRoad = (cx, cy) => {
    let best = null,
      bd = 1e9;
    for (let y = cy - 45; y <= cy + 45; y += 2)
      for (let x = cx - 45; x <= cx + 45; x += 2) {
        if (!inB(x, y) || map[idx(x, y)] !== TL.ASPH) continue;
        const d = Math.hypot(x - cx, y - cy);
        if (d < bd) {
          bd = d;
          best = [x, y];
        }
      }
    return best;
  };
  for (let band = 0; band < 3; band++) {
    const hb = SW && SW.hints && SW.hints.bases && SW.hints.bases[band];
    let hdone = false;
    if (hb)
      for (let r = 0; r < 40 && !hdone; r += 2)
        for (let a = 0; a < 12 && !hdone; a++) {
          const x0 = Math.round(hb[0] + Math.cos(a * 0.52) * r),
            y0 = Math.round(hb[1] + Math.sin(a * 0.52) * r);
          if (!areaOk(x0, y0)) continue;
          const road = nearestRoad(x0 + 13, y0 + 10);
          if (!road) continue;
          buildBase(x0, y0, BW, BH, hb[2] || BASE_NAMES[band], road, rr);
          hdone = true;
        }
    if (hdone) continue;
    for (let tries = 0; tries < 8000; tries++) {
      const x0 = 20 + Math.floor(rr() * (W - BW - 40)),
        y0 = Math.floor((H * band) / 3) + 20 + Math.floor(rr() * (Math.floor(H / 3) - BH - 40));
      if (!areaOk(x0, y0)) continue;
      const cx = x0 + BW / 2,
        cy = y0 + BH / 2;
      if (
        regions.some((r) => {
          const [rx, ry] = regionCenter(r);
          return Math.hypot(rx - cx, ry - cy) < 60;
        })
      )
        continue;
      if (camps.some((c) => Math.hypot(c.x / T - cx, c.y / T - cy) < 50)) continue;
      const road = nearestRoad(Math.floor(cx), Math.floor(cy));
      if (!road) continue;
      buildBase(x0, y0, BW, BH, BASE_NAMES[band], road, rr);
      break;
    }
  }
};

function buildBase(x0, y0, BW, BH, name, road, rr) {
  const clearTile = (x, y, t) => {
    if (!inB(x, y)) return;
    const i = idx(x, y);
    const o = objGrid[i];
    if (o) removeObjRaw(o);
    map[i] = t;
    fden[i] = 0;
  };
  // ground and perimeter fence
  for (let y = y0 - 1; y <= y0 + BH; y++) for (let x = x0 - 1; x <= x0 + BW; x++) clearTile(x, y, TL.DIRT);
  for (let y = y0 + 7; y < y0 + 13; y++) for (let x = x0 + 16; x < x0 + 22; x++) map[idx(x, y)] = TL.CONC; // helipad / parade ground
  // gate on the side facing the road
  const cx = x0 + BW / 2,
    cy = y0 + BH / 2,
    dx = road[0] - cx,
    dy = road[1] - cy;
  const side = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "E" : "W") : dy > 0 ? "S" : "N";
  const gateAt = (x, y) => {
    if (side === "N" || side === "S") {
      const gy = side === "N" ? y0 : y0 + BH - 1;
      return y === gy && Math.abs(x - cx) < 2.5;
    }
    const gx = side === "W" ? x0 : x0 + BW - 1;
    return x === gx && Math.abs(y - cy) < 2.5;
  };
  for (let x = x0; x < x0 + BW; x++)
    for (const y of [y0, y0 + BH - 1]) if (!gateAt(x, y)) map[idx(x, y)] = TL.FENCE;
  for (let y = y0; y < y0 + BH; y++)
    for (const x of [x0, x0 + BW - 1]) if (!gateAt(x, y)) map[idx(x, y)] = TL.FENCE;
  // a dirt track out to the road
  let gx = side === "W" ? x0 - 1 : side === "E" ? x0 + BW : Math.round(cx),
    gy = side === "N" ? y0 - 1 : side === "S" ? y0 + BH : Math.round(cy);
  const carve = (x, y) => {
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const X = x + a,
          Y = y + b;
        if (!inB(X, Y)) continue;
        const t = map[idx(X, Y)];
        if (t === TL.GRASS || t === TL.FOREST || t === TL.FIELD || t === TL.SAND) {
          clearTile(X, Y, TL.DIRT);
        } else if (t !== TL.DIRT) return false;
      }
    return true;
  };
  let steps = 0;
  carve(gx, gy);
  while ((gx !== road[0] || gy !== road[1]) && steps++ < 200) {
    if (map[idx(gx, gy)] === TL.ASPH) break;
    if (side === "N" || side === "S" ? gy !== road[1] : gx === road[0]) gy += Math.sign(road[1] - gy);
    else gx += Math.sign(road[0] - gx);
    if (!carve(gx, gy)) break;
  }
  // structures
  const A = (o) => {
    o.x += x0;
    o.y += y0;
    for (let yy = 0; yy < (o.h || 1); yy++)
      for (let xx = 0; xx < (o.w || 1); xx++) if (objGrid[idx(o.x + xx, o.y + yy)]) return null;
    return addObj(o);
  };
  A({ type: "tower", x: 2, y: 2, w: 2, h: 2, solid: true });
  A({ type: "tower", x: BW - 4, y: BH - 4, w: 2, h: 2, solid: true });
  for (const ty of [3, 7, 11, 15]) A({ type: "miltent", x: 5, y: ty, w: 2, solid: true });
  for (const ty of [3, 7, 11]) A({ type: "miltent", x: 9, y: ty, w: 2, solid: true });
  A({ type: "shipping", x: BW - 6, y: 2, w: 2, solid: true, c: "#4a5236", container: "milcrate" });
  A({ type: "shipping", x: BW - 6, y: 4, w: 2, solid: true, c: "#5a5a48", container: "milcrate" });
  A({ type: "gunrack", x: BW - 9, y: 2, solid: true, container: "milarms" });
  A({ type: "gunrack", x: BW - 10, y: 2, solid: true, container: "milarms" });
  const crates = [
    [13, 3],
    [14, 3],
    [13, 5],
    [13, 15],
    [14, 15],
    [BW - 3, 8],
    [BW - 3, 10],
    [2, 15],
  ];
  crates.forEach(([x, y], k) =>
    A({
      type: k % 3 === 2 ? "ammobox" : "milcrate",
      x,
      y,
      solid: true,
      container: k % 3 === 2 ? "ammobox" : "milcrate",
    }),
  );
  A({ type: "ammobox", x: BW - 9, y: 5, solid: true, container: "ammobox" });
  A({ type: "barrel", x: 12, y: 10, solid: true, light: true, seed: 5 });
  // sandbags beside the gate, inside
  const sb = [];
  if (side === "N" || side === "S") {
    const y = side === "N" ? 2 : BH - 3;
    sb.push([Math.round(BW / 2) - 5, y], [Math.round(BW / 2) + 3, y]);
  } else {
    const x = side === "W" ? 2 : BW - 4;
    sb.push([x, Math.round(BH / 2) - 4], [x, Math.round(BH / 2) + 3]);
  }
  for (const [x, y] of sb) A({ type: "sandbag", x, y, w: 2, solid: true });
  // an army pickup that might still run
  const vx = (x0 + 18) * T + 8,
    vy = (y0 + 16) * T;
  if (vy < (y0 + BH - 1) * T)
    vehAt("pickup", vx, vy, Math.PI / 2, { col: "#4a5236", fuel: Math.round(25 + rr() * 40) });
  const base = { name, x0, y0, w: BW, h: BH, side };
  milBases.push(base);
  camps.push({
    id: camps.length,
    kind: "base",
    x: (x0 + BW / 2) * T,
    y: (y0 + BH / 2) * T,
    size: 3 + Math.floor(rr() * 3),
    left: -1,
    spawned: false,
    name: `${name} deserters`,
    base: name,
  });
}

function baseAlive(name) {
  const c = camps.find((c) => c.kind === "base" && c.base === name);
  return c && c.left !== 0;
}
function drawMilitaryLabels(g, ox, oy, s) {
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (const b of milBases) {
    let x = ox + (b.x0 + b.w / 2) * s,
      y = oy + (b.y0 + b.h / 2) * s,
      fs = 11;
    g.font = `${Math.round(fs * dpr)}px 'Pixelify Sans', monospace`;
    const nm = `★ ${b.name}${baseAlive(b.name) ? " (guarded)" : ""}`,
      tw = g.measureText(nm).width + 8 * dpr;
    [x, y] = mapSpot59(x, y, tw, fs * dpr * 1.5);
    g.fillStyle = "rgba(10,8,7,.75)";
    g.fillRect(x - tw / 2, y - fs * dpr * 0.75, tw, fs * dpr * 1.5);
    g.fillStyle = "#b8d070";
    g.fillText(nm, x, y);
  }
}

// ---------------- Entering a base ----------------
let inBase = null;
function tickMilitary(dt) {
  const b = milBaseAt(Math.floor(player.x / T), Math.floor(player.y / T));
  if (b && b !== inBase) {
    toast(`${b.name} — abandoned army base.${baseAlive(b.name) ? " Armed deserters still hold it." : ""}`);
    tip(
      "base",
      "Military bases hold the best gear: assault rifles, tactical vests, night vision and big backpacks. The deserters guarding them are well armed — come prepared.",
    );
  }
  inBase = b;
  tickNVG(dt);
}
const _lifeTickMil = lifeTick;
lifeTick = function (dt) {
  _lifeTickMil(dt);
  tickMilitary(dt);
};

// ---------------- Night vision ----------------
function nvgActive() {
  return !!(
    player &&
    player.equip &&
    player.equip.eyes === "nvg" &&
    (player.nvgCharge || 0) > 0 &&
    darkness(time) > 0.2
  );
}
function tickNVG(dt) {
  const p = player;
  if (p.equip.eyes !== "nvg") {
    return;
  }
  if (darkness(time) <= 0.2) return;
  if (!(p.nvgCharge > 0)) {
    if (hasItem("batteries")) {
      takeItem("batteries", 1);
      p.nvgCharge = 100;
      toast("Fresh batteries in the night vision.");
    } else {
      if (!p.nvgWarned) {
        p.nvgWarned = true;
        toast("Your night vision needs batteries.");
      }
      return;
    }
  }
  p.nvgWarned = false;
  p.nvgCharge = Math.max(0, p.nvgCharge - dt * 0.05 * (OPTS.dayLen === "long" ? 0.5 : 1) * 12.5); // one battery ≈ 8 hours of night
  if (p.nvgCharge <= 0) toast("The night vision batteries died.");
}
const _lifeSaveMil = lifeSave,
  _lifeLoadMil = lifeLoad;
lifeSave = function () {
  return { ..._lifeSaveMil(), nvg: player.nvgCharge || 0 };
};
lifeLoad = function (L) {
  _lifeLoadMil(L);
  player.nvgCharge = (L && L.nvg) || 0;
};
