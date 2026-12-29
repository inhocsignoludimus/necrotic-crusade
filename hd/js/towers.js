"use strict";
// =====================================================================
// AFTER LIGHT v1.7 — tall buildings you can climb, rooftops, the airfield
// and a helicopter. Both modes.
//  · Offices, city apartment blocks and hospitals now have several floors.
//    Stairs inside lead up floor by floor to the roof. Heights show on the map
//    view: taller buildings stand taller.
//  · Upper floors are real places (rooms, loot, the odd infected in Dead Arise).
//    They live in an unused strip of open sea at the bottom of the map that is
//    masked off while you are on the street.
//  · Some roofs have a helipad (H). A helicopter waits at the airfield, another
//    on a hospital roof. It lands on open ground or on any rooftop helipad.
//  · Vehicles burn 5x less fuel.
// Loaded after zombies.js / lawyer.js.
// =====================================================================
VEH_KINDS.heli = {
  name: "Helicopter",
  w: 30,
  h: 62,
  max: 210,
  acc: 120,
  turn: 3,
  fuelUse: 0.02,
  trunk: 8,
  air: true,
};
for (const k in VEH_KINDS) {
  const K = VEH_KINDS[k];
  if (K.fuelUse) K.fuelUse /= 5;
} // fuel lasts 5x longer

const POCKET = { x0: 4, y0: 1377, x1: 368, y1: 1437 };
let LEVELS = [],
  TOWERS = [],
  AIRFIELD = null;
function inPocketT(tx, ty) {
  return tx >= POCKET.x0 - 3 && tx <= POCKET.x1 + 3 && ty >= POCKET.y0 - 4 && ty <= POCKET.y1 + 2;
}
function inPocket(x, y) {
  return inPocketT(Math.floor(x / T), Math.floor((y - 3) / T));
}
function levelAt(x, y) {
  const tx = Math.floor(x / T),
    ty = Math.floor((y - 3) / T);
  for (const L of LEVELS)
    if (tx >= L.x0 - 1 && tx <= L.x0 + L.w && ty >= L.y0 - 1 && ty <= L.y0 + L.h) return L;
  return null;
}
const EMPTY_CV = document.createElement("canvas");
EMPTY_CV.width = 1;
EMPTY_CV.height = 1;
Object.assign(OBJ_NAMES, {
  stairs: "Stairs",
  helipad: "Helipad",
  acunit: "AC Unit",
  wtank: "Water Tank",
  medcab: "Pharmacy Cabinet",
  rwy: "Runway",
  toolbox: "Toolbox",
});
ACT_TYPES.add("stairs");
Object.assign(LOOT, {
  medsafe: {
    rolls: 2,
    chance: 0.9,
    table: [
      ["antibiotics", 3],
      ["firstaid", 3],
      ["pills", 3],
      ["bandage", 2],
      ["splint", 1],
      ["vitamins", 1],
    ],
  },
  airfield: {
    rolls: 2,
    chance: 0.75,
    table: [
      ["gascan", 5],
      ["scrap", 3],
      ["batteries", 2],
      ["repair_kit", 1],
      ["mre", 2],
      ["water", 2],
      ["flare", 0],
      ["firstaid", 1],
      ["matches", 1],
    ].filter((r) => ITEMS[r[0]] && r[1] > 0),
  },
});

// ---------------- building the towers and their floors ----------------
function towerSetup() {
  LEVELS = [];
  TOWERS = [];
  const rr = mulberry32(1717);
  const inCity = (b) => {
    const r = regionId[idx(b.x, b.y)];
    return r !== 255 && regions[r] && regions[r].kind === "city";
  };
  const hosp = buildings.filter((b) => b && b.t === "hospital"),
    off = buildings.filter((b) => b && b.t === "office"),
    apt = buildings.filter((b) => b && b.t === "apartment" && inCity(b) && !b.forceTower);
  const plan = [
    ...buildings.filter((b) => b && b.forceTower).map((b) => [b, b.forceTower]),
    ...hosp.map((b) => [b, 3]),
    ...off.map((b) => [b, 4 + Math.floor(rr() * 2)]),
    ...apt.filter(() => rr() < 0.55).map((b) => [b, 3]),
  ];
  let cx = POCKET.x0,
    cy = POCKET.y0 + 2,
    rowH = 0;
  const alloc = (w, h) => {
    if (cx + w > POCKET.x1) {
      cx = POCKET.x0;
      cy += rowH + 5;
      rowH = 0;
    }
    if (cy + h > POCKET.y1) return null;
    const r = [cx, cy];
    cx += w + 4;
    rowH = Math.max(rowH, h);
    return r;
  };
  for (const [b, F0] of plan) {
    const st = groundStairs(b);
    if (!st) continue;
    let F = F0;
    const levels = [];
    for (let k = 1; k <= F; k++) {
      const p = alloc(b.w, b.h);
      if (!p) {
        F = k - 1;
        break;
      }
      levels.push({ b, k, x0: p[0], y0: p[1], w: b.w, h: b.h, roof: false });
    }
    if (F < 2) {
      continue;
    } // needs at least one floor and a roof
    levels.length = F;
    levels[F - 1].roof = true;
    b.tower = true;
    b.floors = F;
    b.E = (F - 1) * 20;
    b.roofCv = EMPTY_CV;
    b.levels = levels;
    b.stairsRel = [st[0] - b.x, st[1] - b.y];
    b.heli = (b.t === "hospital" || (b.t === "office" && F >= 5)) && b.w >= 9 && b.h >= 9;
    b.stairs0 = addObj({
      type: "stairs",
      x: st[0],
      y: st[1],
      solid: false,
      lv: 0,
      tb: b.id,
      b: b.id,
      sortY: st[1] * T,
    });
    for (const L of levels) {
      L.idx = LEVELS.length;
      LEVELS.push(L);
      genLevel(b, L, rr);
    }
    TOWERS.push(b);
  }
}
function groundStairs(b) {
  let best = null,
    bs = -1;
  for (let y = b.y + 1; y < b.y + b.h - 1; y++)
    for (let x = b.x + 1; x < b.x + b.w - 1; x++) {
      const i = idx(x, y),
        t = map[i];
      if (t === TL.WALL || t === TL.WINDOW || objGrid[i] || doors.has(i)) continue;
      let wall = false,
        freeN = 0;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const j = idx(x + dx, y + dy),
          tj = map[j];
        if (tj === TL.WALL || tj === TL.WINDOW) wall = true;
        else if (!objGrid[j] && !doors.has(j)) freeN++;
      }
      if (!wall || freeN < 1) continue;
      if ((x - b.x < 2 && y - b.y < 2) || (b.x + b.w - 1 - x < 2 && b.y + b.h - 1 - y < 2)) {
      } // corners are fine
      if (x < b.x + 2 && y < b.y + 2 && false) continue;
      let dd = 1e9;
      for (const [dx, dy] of b.doors) dd = Math.min(dd, Math.abs(dx - x) + Math.abs(dy - y));
      if (dd < 3) continue;
      // the stairs tile and its ring must stay inside the shell on upper floors
      if (x - b.x < 1 || y - b.y < 1 || b.x + b.w - 1 - x < 1 || b.y + b.h - 1 - y < 1) continue;
      const s =
        dd + (x - b.x > 1 && b.x + b.w - 1 - x > 1 ? 1 : 0) + (y - b.y > 1 && b.y + b.h - 1 - y > 1 ? 1 : 0);
      if (s > bs) {
        bs = s;
        best = [x, y];
      }
    }
  return best;
}
// every part of a floor must be reachable from its stairs: knock through walls / move furniture where needed
function connectLevel(L, fl) {
  const { x0, y0, w, h } = L,
    inside = (u, v) => u > 0 && v > 0 && u < w - 1 && v < h - 1,
    I = (u, v) => idx(x0 + u, y0 + v);
  const blocked = (u, v) => {
    const i = I(u, v),
      t = map[i];
    if (t === TL.WALL || t === TL.WINDOW) return 1;
    const o = objGrid[i];
    return o && o.solid && o.type !== "stairs" ? 1 : 0;
  };
  const su = L.stairs.x - x0,
    sv = L.stairs.y - y0,
    N = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
  for (let it = 0; it < 12; it++) {
    const comp = new Set([su + "," + sv]),
      q = [[su, sv]];
    while (q.length) {
      const [u, v] = q.pop();
      for (const [du, dv] of N) {
        const a = u + du,
          b = v + dv,
          k = a + "," + b;
        if (!inside(a, b) || comp.has(k) || blocked(a, b)) continue;
        comp.add(k);
        q.push([a, b]);
      }
    }
    let free = 0;
    for (let v = 1; v < h - 1; v++) for (let u = 1; u < w - 1; u++) if (!blocked(u, v)) free++;
    if (comp.size >= free) return;
    // cheapest way out: 0-1 BFS where walls/furniture cost 1
    const dist = new Map(),
      prev = new Map(),
      dq = [];
    for (const k of comp) {
      dist.set(k, 0);
      dq.push(k);
    }
    let goal = null;
    while (dq.length) {
      const k = dq.shift(),
        [u, v] = k.split(",").map(Number),
        d = dist.get(k);
      if (!comp.has(k) && !blocked(u, v)) {
        goal = k;
        break;
      }
      for (const [du, dv] of N) {
        const a = u + du,
          b = v + dv,
          k2 = a + "," + b;
        if (!inside(a, b)) continue;
        const c = d + blocked(a, b);
        if (dist.has(k2) && dist.get(k2) <= c) continue;
        dist.set(k2, c);
        prev.set(k2, k);
        if (c === d) dq.unshift(k2);
        else dq.push(k2);
      }
    }
    if (!goal) return;
    for (let k = prev.get(goal); k && !comp.has(k); k = prev.get(k)) {
      const [u, v] = k.split(",").map(Number),
        i = I(u, v);
      if (map[i] === TL.WALL || map[i] === TL.WINDOW) map[i] = fl;
      const o = objGrid[i];
      if (o && o.solid && o.type !== "stairs") removeObjRaw(o);
    }
  }
}
function genLevel(b, L, rr) {
  const { x0, y0, w, h, roof } = L,
    [rx, ry] = b.stairsRel;
  const I = (u, v) => idx(x0 + u, y0 + v);
  const fl = roof ? TL.CONC : b.t === "hospital" ? TL.LINO : b.t === "office" ? TL.CARPET : TL.WOOD;
  const res = new Set(),
    key = (u, v) => u + "," + v;
  for (let v = -2; v < h + 2; v++)
    for (let u = -2; u < w + 2; u++) {
      const X = x0 + u,
        Y = y0 + v;
      if (!inB(X, Y)) continue;
      const i = idx(X, Y);
      const o = objGrid[i];
      if (o) removeObjRaw(o);
    }
  for (let v = 0; v < h; v++)
    for (let u = 0; u < w; u++) {
      const i = I(u, v),
        edge = u === 0 || v === 0 || u === w - 1 || v === h - 1;
      map[i] = edge ? (roof ? TL.FENCE : TL.WALL) : fl;
      if (edge && !roof) mat[i] = b.mat;
      bld[i] = b.id;
      fden[i] = 0;
    }
  if (!roof)
    for (let v = 0; v < h; v++)
      for (let u = 0; u < w; u++) {
        const edge = u === 0 || v === 0 || u === w - 1 || v === h - 1,
          corner = (u === 0 || u === w - 1) && (v === 0 || v === h - 1);
        if (edge && !corner && (u + v) % 3 === 0) map[I(u, v)] = TL.WINDOW;
      }
  for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) res.add(key(rx + du, ry + dv));
  const inside = (u, v) => u > 0 && v > 0 && u < w - 1 && v < h - 1;
  const freeAt = (u, v) =>
    inside(u, v) &&
    map[I(u, v)] !== TL.WALL &&
    map[I(u, v)] !== TL.WINDOW &&
    !objGrid[I(u, v)] &&
    !res.has(key(u, v));
  const put = (type, u, v, o = {}) => {
    const ww = o.w || 1,
      hh = o.h || 1;
    for (let dv = 0; dv < hh; dv++) for (let du = 0; du < ww; du++) if (!freeAt(u + du, v + dv)) return null;
    return addObj({
      type,
      x: x0 + u,
      y: y0 + v,
      w: ww,
      h: hh,
      solid: o.solid !== false,
      container: o.c || null,
      kind: o.kind,
      b: b.id,
    });
  };
  L.stairs = addObj({
    type: "stairs",
    x: x0 + rx,
    y: y0 + ry,
    solid: false,
    lv: L.idx,
    tb: b.id,
    b: b.id,
    roof,
    sortY: (y0 + ry) * T,
  });
  if (roof) {
    if (b.heli && w >= 9 && h >= 9) {
      const pu = Math.floor(w / 2) - 1,
        pv = Math.floor(h / 2) - 1;
      // keep the pad away from the stair hut
      let px = pu,
        pv2 = pv;
      if (Math.abs(px + 1 - rx) < 4 && Math.abs(pv2 + 1 - ry) < 4) {
        px = rx < w / 2 ? w - 5 : 2;
      }
      for (let dv = -1; dv <= 3; dv++) for (let du = -1; du <= 3; du++) res.add(key(px + du, pv2 + dv));
      addObj({
        type: "helipad",
        x: x0 + px,
        y: y0 + pv2,
        w: 3,
        h: 3,
        solid: false,
        sortY: (y0 + pv2) * T - 30,
      });
      L.pad = [(x0 + px + 1.5) * T, (y0 + pv2 + 1.5) * T];
    }
    for (let k = 0; k < 4; k++) {
      for (let a = 0; a < 20; a++) {
        const u = 1 + Math.floor(rr() * (w - 3)),
          v = 1 + Math.floor(rr() * (h - 2));
        if (put(k < 3 ? "acunit" : "wtank", u, v, { w: 2, h: k < 3 ? 1 : 2 })) break;
      }
    }
    return;
  }
  // corridor along the long side, rooms either side with open doorways
  const horiz = w >= h,
    len = horiz ? w : h,
    depth = horiz ? h : w,
    mid = Math.floor(depth / 2);
  const P = (a, c) => (horiz ? [a, c] : [c, a]); // (along, across) -> (u,v)
  const wallAt = (a, c) => {
    const [u, v] = P(a, c);
    if (!inside(u, v) || res.has(key(u, v))) return;
    map[I(u, v)] = TL.WALL;
    mat[I(u, v)] = b.mat;
  };
  const gap = (a, c) => {
    const [u, v] = P(a, c);
    res.add(key(u, v));
    const [u2, v2] = P(a, c - 1),
      [u3, v3] = P(a, c + 1);
    res.add(key(u2, v2));
    res.add(key(u3, v3));
  };
  const openPlan = b.t === "office";
  if (depth >= 9) {
    const cA = mid - 1,
      cB = mid + 1; // corridor = row "mid"
    const step = b.t === "hospital" ? 6 : 5;
    const rooms = [];
    for (const side of [-1, 1]) {
      const c0 = side < 0 ? 1 : cB + 1,
        c1 = side < 0 ? cA - 1 : depth - 2,
        wallC = side < 0 ? cA : cB;
      if (openPlan && side < 0) {
        for (let a = 1; a < len - 1; a++) if (a % 7 !== 3) wallAt(a, wallC);
        rooms.push({ a0: 1, a1: len - 2, c0, c1, open: true });
        continue;
      }
      let a = 1;
      while (a < len - 1) {
        const a1 = Math.min(len - 2, a + step - 1);
        rooms.push({ a0: a, a1, c0, c1 });
        for (let x = a; x <= a1; x++) if (x !== Math.floor((a + a1) / 2)) wallAt(x, wallC);
        gap(Math.floor((a + a1) / 2), wallC);
        if (a1 < len - 2) for (let c = c0; c <= c1; c++) wallAt(a1 + 1, c);
        a = a1 + 2;
      }
    }
    // furniture
    const kit =
      b.t === "hospital"
        ? [
            ["hbed", { h: 2 }],
            ["hbed", { h: 2 }],
            ["shelf", { c: "med", kind: "med" }],
            ["cabinet", { c: "cabinet" }],
            ["trash", { c: "trash" }],
          ]
        : b.t === "office"
          ? [
              ["desk", { w: 2, c: "desk" }],
              ["cabinet", { c: "cabinet" }],
              ["desk", { w: 2, c: "desk" }],
              ["trash", { c: "trash" }],
              ["table"],
            ]
          : [
              ["bed", { h: 2 }],
              ["fridge", { c: "fridge" }],
              ["cabinet", { c: "cabinet" }],
              ["sofa", { w: 2 }],
              ["dresser", { c: "cabinet" }],
              ["toilet"],
              ["tv"],
            ];
    for (const R of rooms) {
      const n = R.open ? Math.max(4, Math.floor((R.a1 - R.a0) / 2.5)) : 3 + Math.floor(rr() * 2);
      for (let k = 0; k < n; k++) {
        const [t, o] = R.open ? ["desk", { w: 2, c: "desk" }] : kit[Math.floor(rr() * kit.length)];
        for (let tries = 0; tries < 30; tries++) {
          const a = R.a0 + Math.floor(rr() * (R.a1 - R.a0 + 1)),
            c = R.c0 + Math.floor(rr() * (R.c1 - R.c0 + 1));
          const [u, v] = P(a, c);
          if (put(t, u, v, o)) break;
        }
      }
    }
  } else {
    for (let k = 0; k < 4; k++)
      for (let tries = 0; tries < 14; tries++) {
        const u = 1 + Math.floor(rr() * (w - 2)),
          v = 1 + Math.floor(rr() * (h - 2));
        if (
          put(
            ["cabinet", "table", "desk"][k % 3],
            u,
            v,
            k % 3 === 2 ? { w: 2, c: "desk" } : { c: k % 3 === 0 ? "cabinet" : null },
          )
        )
          break;
      }
  }
  // specials: a pharmacy cabinet on the first hospital floor, a safe in the top office
  if (b.t === "hospital" && L.k === 1)
    for (let tries = 0; tries < 60; tries++) {
      const u = 1 + Math.floor(rr() * (w - 2)),
        v = 1 + Math.floor(rr() * (h - 2));
      if (put("medcab", u, v, { c: "medsafe" })) break;
    }
  if (b.t === "office" && L.k === b.levels.length - 1)
    for (let tries = 0; tries < 60; tries++) {
      const u = 1 + Math.floor(rr() * (w - 2)),
        v = 1 + Math.floor(rr() * (h - 2));
      if (put("safe", u, v, { c: "safe" })) break;
    }
  if (rr() < 0.35)
    for (let tries = 0; tries < 20; tries++) {
      const u = 1 + Math.floor(rr() * (w - 2)),
        v = 1 + Math.floor(rr() * (h - 2));
      if (freeAt(u, v)) {
        addObj({
          type: "body",
          x: x0 + u,
          y: y0 + v,
          solid: false,
          container: "body",
          drop: null,
          gear: [],
          pal: randomLookR(rr() < 0.5 ? "m" : "f", rr),
          dir: 1,
          sortY: (y0 + v) * T + 1,
        });
        break;
      }
    }
  connectLevel(L, fl);
}

// ---------------- the airfield ----------------
function buildAirfield() {
  const rr = mulberry32(3303),
    BW = 78,
    BH = 30;
  const natural = (t) => t === TL.GRASS || t === TL.FOREST || t === TL.FIELD;
  const tileOk = (x, y) => {
    if (!inB(x, y)) return false;
    const i = idx(x, y);
    return natural(map[i]) && regionId[i] === 255 && bld[i] < 0 && !reserved[i] && !doors.has(i);
  };
  const areaOk = (x0, y0) => {
    for (let y = y0 - 2; y <= y0 + BH + 2; y += 2)
      for (let x = x0 - 2; x <= x0 + BW + 2; x += 2) if (!tileOk(x, y)) return false;
    return true;
  };
  const nearestRoad = (cx, cy) => {
    let best = null,
      bd = 1e9;
    for (let y = cy - 60; y <= cy + 60; y += 2)
      for (let x = cx - 60; x <= cx + 60; x += 2) {
        if (!inB(x, y) || map[idx(x, y)] !== TL.ASPH) continue;
        const d = Math.hypot(x - cx, y - cy);
        if (d < bd) {
          bd = d;
          best = [x, y];
        }
      }
    return best;
  };
  let site = null;
  {
    const h = SW && SW.hints && SW.hints.airfield;
    if (h)
      for (let r = 0; r < 40 && !site; r += 2)
        for (let a = 0; a < 12 && !site; a++) {
          const x0 = Math.round(h[0] + Math.cos(a * 0.52) * r),
            y0 = Math.round(h[1] + Math.sin(a * 0.52) * r);
          if (!areaOk(x0, y0)) continue;
          const road = nearestRoad(x0 + 39, y0 + 15);
          if (road) site = { x0, y0, road };
        }
  }
  for (const minReg of site ? [] : [60, 45, 32]) {
    for (let tries = 0; tries < 14000 && !site; tries++) {
      const x0 = 20 + Math.floor(rr() * (W - BW - 40)),
        y0 = 20 + Math.floor(rr() * (H - BH - 120));
      if (!tileOk(x0, y0) || !tileOk(x0 + BW, y0 + BH) || !tileOk(x0 + BW / 2, y0 + BH / 2)) continue;
      if (!areaOk(x0, y0)) continue;
      const cx = x0 + BW / 2,
        cy = y0 + BH / 2;
      if (
        regions.some((r) => {
          const [rx, ry] = regionCenter(r);
          return Math.hypot(rx - cx, ry - cy) < minReg;
        })
      )
        continue;
      if (
        typeof milBases !== "undefined" &&
        milBases.some((b) => Math.hypot(b.x0 + b.w / 2 - cx, b.y0 + b.h / 2 - cy) < 60)
      )
        continue;
      if (typeof plant !== "undefined" && plant && Math.hypot(plant.cx - cx, plant.cy - cy) < 90) continue;
      if (camps.some((c) => Math.hypot(c.x / T - cx, c.y / T - cy) < 45)) continue;
      const road = nearestRoad(Math.floor(cx), Math.floor(cy));
      if (!road) continue;
      site = { x0, y0, road };
    }
    if (site) break;
  }
  if (!site) return;
  const { x0, y0, road } = site;
  const clearTile = (x, y, t) => {
    if (!inB(x, y)) return;
    const i = idx(x, y);
    const o = objGrid[i];
    if (o) removeObjRaw(o);
    map[i] = t;
    fden[i] = 0;
  };
  for (let y = y0; y < y0 + BH; y++)
    for (let x = x0; x < x0 + BW; x++) {
      const lx = x - x0,
        ly = y - y0;
      clearTile(
        x,
        y,
        ly >= 18 && ly <= 22
          ? TL.ASPH
          : lx < 30 && ly >= 1 && ly < 17
            ? TL.CONC
            : lx >= 8 && lx <= 11 && ly >= 17 && ly < 18
              ? TL.ASPH
              : TL.GRASS,
      );
    }
  // a dirt road to the nearest highway
  let gx = x0 + 10,
    gy = y0;
  const carve = (x, y) => {
    for (let a = -1; a <= 1; a++)
      for (let c = -1; c <= 1; c++) {
        const X = x + a,
          Y = y + c;
        if (!inB(X, Y)) continue;
        const t = map[idx(X, Y)];
        if (t === TL.GRASS || t === TL.FOREST || t === TL.FIELD || t === TL.SAND) clearTile(X, Y, TL.DIRT);
        else if (t !== TL.DIRT && t !== TL.CONC && t !== TL.ASPH) return false;
      }
    return true;
  };
  let steps = 0;
  while ((gx !== road[0] || gy !== road[1]) && steps++ < 300) {
    if (map[idx(gx, gy)] === TL.ASPH && !(gx >= x0 && gx < x0 + BW && gy >= y0 && gy < y0 + BH)) break;
    if (gy !== road[1] && (steps % 3 || gx === road[0])) gy += Math.sign(road[1] - gy);
    else gx += Math.sign(road[0] - gx);
    if (!carve(gx, gy)) break;
  }
  const A = (o) => {
    o.x += x0;
    o.y += y0;
    for (let yy = 0; yy < (o.h || 1); yy++)
      for (let xx = 0; xx < (o.w || 1); xx++) {
        if (objGrid[idx(o.x + xx, o.y + yy)]) return null;
      }
    return addObj(o);
  };
  const big = (spr, x, y, w, h) => {
    for (let py = 0; py < h; py++)
      for (let px = 0; px < w; px++) A({ type: "bigpart", spr, px, py, x: x + px, y: y + py, solid: true });
  };
  big("hangar", 2, 2, 12, 8);
  big("atctower", 17, 2, 4, 4);
  big("fueltank", 23, 2, 3, 3);
  big("fueltank", 23, 7, 3, 3);
  big("plane", 40, 6, 8, 7);
  big("plane2", 58, 24, 5, 4);
  for (let x = 4; x < BW - 2; x += 5)
    A({ type: "rwy", x, y: 20, w: 2, solid: false, sortY: (y0 + 20) * T - 40 });
  A({ type: "helipad", x: 7, y: 12, w: 3, h: 3, solid: false, sortY: (y0 + 12) * T - 30 });
  for (const [x, y] of [
    [3, 11],
    [5, 11],
    [15, 11],
    [16, 8],
    [27, 13],
  ])
    A({ type: "crate", x, y, solid: true, container: "airfield" });
  for (const [x, y] of [
    [14, 3],
    [14, 5],
  ])
    A({ type: "seclocker", x, y, solid: true, container: "airfield" });
  for (const [x, y] of [
    [21, 6],
    [22, 11],
    [26, 11],
    [28, 3],
  ])
    A({ type: "barrel", x, y, solid: true });
  const v = vehAt("heli", (x0 + 8.5) * T, (y0 + 13.5) * T, 0, { col: "#4e5a3c", fuel: 60 });
  v.flying = false;
  v.alt = 0;
  AIRFIELD = { x0, y0, w: BW, h: BH, cx: x0 + BW / 2, cy: y0 + BH / 2, name: "Kestrel Airfield" };
}

// big sprites for the airfield (bigpart objects draw slices of these)
(function makeAirSprites() {
  const mk = (w, h) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return [c, c.getContext("2d")];
  };
  const P = (g, x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  {
    const [c, g] = mk(192, 128); // hangar: arched corrugated roof, open front
    for (let y = 0; y < 100; y++) {
      const v = y / 100,
        l = 0.55 + 0.45 * Math.sin(v * Math.PI);
      const s = Math.round(70 + l * 80);
      P(g, 0, y, 192, 1, `rgb(${s},${s + 2},${s + 6})`);
      if (y % 6 === 0) P(g, 0, y, 192, 1, "rgba(0,0,0,.18)");
    }
    for (let k = 0; k < 7; k++)
      P(
        g,
        10 + Math.floor(th(k, 1, 4) * 170),
        10 + Math.floor(th(k, 2, 4) * 80),
        6 + Math.floor(th(k, 3, 4) * 12),
        3,
        "rgba(120,70,35,.45)",
      );
    P(g, 0, 100, 192, 28, "#4a4c4e");
    P(g, 0, 100, 192, 2, "#5c5e60");
    P(g, 24, 104, 144, 24, "#121314");
    P(g, 24, 104, 40, 24, "#6a6c6e");
    P(g, 24, 104, 40, 1, "#8a8c8e");
    for (let x = 24; x < 64; x += 4) P(g, x, 105, 1, 23, "#5a5c5e");
    BIG.hangar = c;
  }
  {
    const [c, g] = mk(64, 64); // control tower: concrete base, glass cab
    P(g, 8, 20, 48, 44, "#7a7a74");
    P(g, 8, 20, 48, 3, "#8e8e86");
    P(g, 8, 56, 48, 8, "#5a5a56");
    P(g, 4, 2, 56, 26, "#3a3c3e");
    P(g, 6, 4, 52, 22, "#1e2a34");
    for (let x = 8; x < 56; x += 8) P(g, x, 4, 1, 22, "#4a4c4e");
    P(g, 10, 6, 10, 3, "#5a7a8a");
    P(g, 4, 2, 56, 2, "#5a5c5e");
    P(g, 30, 0, 2, 4, "#2a2a2a");
    P(g, 30, 0, 2, 1, "#e04030");
    BIG.atctower = c;
  }
  {
    const [c, g] = mk(48, 48); // fuel tank seen from above
    for (let y = 0; y < 48; y++)
      for (let x = 0; x < 48; x++) {
        const d = Math.hypot(x - 24, y - 24);
        if (d > 22) continue;
        const l = 0.6 - (x - 24) / 60 - (y - 24) / 80;
        const s = Math.round(150 + l * 80);
        P(g, x, y, 1, 1, d > 20 ? "#7a7a74" : `rgb(${s},${s},${s - 8})`);
      }
    P(g, 22, 2, 4, 20, "#5a5a56");
    for (let y = 4; y < 22; y += 3) P(g, 22, y, 4, 1, "#3a3a36");
    P(g, 10, 30, 10, 4, "rgba(120,70,35,.5)");
    BIG.fueltank = c;
  }
  const plane = (w, h, body, stripe, broken) => {
    const [c, g] = mk(w, h),
      cy = Math.floor(h / 2);
    P(g, 4, cy - 4, w - 14, 8, body);
    P(g, 2, cy - 3, 4, 6, "#2a3440");
    P(g, 4, cy - 1, w - 16, 2, stripe); // fuselage + nose glass
    const wx = Math.floor(w * 0.38);
    P(g, wx, 4, Math.floor(w * 0.12), h - 8, body);
    P(g, wx, 4, Math.floor(w * 0.12), 2, vshade(body, 1.1));
    if (broken) {
      P(g, wx, h - 22, Math.floor(w * 0.12), 18, "rgba(0,0,0,0)");
      g.clearRect(wx, h - 20, Math.floor(w * 0.12), 16);
      P(g, wx, h - 22, Math.floor(w * 0.12), 2, "#3a3a3a");
    }
    P(g, w - 14, cy - 12, 8, 24, body);
    P(g, w - 12, cy - 2, 10, 4, vshade(body, 0.8)); // tail
    P(g, wx - 4, cy - 2, 3, 4, "#1a1a1a");
    for (let k = 0; k < 6; k++)
      P(
        g,
        8 + Math.floor(th(k, w, 5) * (w - 30)),
        cy - 3 + Math.floor(th(k, h, 5) * 6),
        3,
        2,
        "rgba(30,25,20,.55)",
      );
    return c;
  };
  BIG.plane = plane(128, 112, "#d8d6ce", "#a03a2a", true);
  BIG.plane2 = plane(80, 64, "#c8c2a8", "#2a4a7a", false);
})();
// small objects of v1.7
const _drawObjT = drawObj;
drawObj = function (g, o, sx, sy, now) {
  const P = (a, b, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(sx + a, sy + b, w, h);
  };
  switch (o.type) {
    case "stairs":
      if (o.roof) {
        P(0, -10, 16, 24, "#5a5c5e");
        P(0, -10, 16, 2, "#7a7c7e");
        P(3, 0, 10, 14, "#1a1a1a");
        P(4, 1, 8, 1, "#3a3a3a");
        P(4, 5, 8, 1, "#3a3a3a");
        P(4, 9, 8, 1, "#3a3a3a");
        return;
      }
      P(1, 1, 14, 14, "#2a2622");
      for (let k = 0; k < 5; k++) P(2, 2 + k * 3, 12, 2, k % 2 ? "#6a5a48" : "#7a6a54");
      P(1, 1, 1, 14, "#1a1612");
      P(14, 1, 1, 14, "#1a1612");
      P(6, 6, 4, 1, "#e8d8b0");
      P(7, 5, 2, 1, "#e8d8b0");
      return;
    case "helipad": {
      g.strokeStyle = "#d8c048";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(sx + 24, sy + 24, 21, 0, Math.PI * 2);
      g.stroke();
      P(14, 14, 3, 20, "#e8e4dc");
      P(31, 14, 3, 20, "#e8e4dc");
      P(14, 22, 20, 3, "#e8e4dc");
      return;
    }
    case "acunit":
      P(1, 2, 30, 12, "#6a6e72");
      P(1, 2, 30, 3, "#8a8e92");
      P(4, 6, 10, 6, "#3a3e42");
      P(18, 6, 10, 6, "#3a3e42");
      P(8, 7, 2, 4, "#5a5e62");
      P(22, 7, 2, 4, "#5a5e62");
      return;
    case "wtank":
      P(2, -6, 28, 36, "#6a5a4a");
      P(2, -6, 28, 4, "#8a7a64");
      for (let y = 0; y < 30; y += 6) P(2, y, 28, 1, "#4a3e32");
      return;
    case "medcab":
      P(1, -6, 14, 20, "#e4e2dc");
      P(1, -6, 14, 2, "#fafaf6");
      P(14, -6, 1, 20, "#b4b2ac");
      P(6, -2, 4, 8, "#c82a2a");
      P(4, 0, 8, 4, "#c82a2a");
      P(12, 6, 1, 3, "#7a7a7a");
      if (o.searched) P(2, -5, 5, 18, "#3a3a3a");
      return;
    case "rwy":
      P(2, 6, 28, 4, "rgba(230,226,215,.85)");
      return;
  }
  _drawObjT(g, o, sx, sy, now);
};

// ---------------- tower facades (taller buildings stand taller) ----------------
function makeTowerCv(b) {
  const roof = makeRoof(b),
    E = b.E,
    w = roof.width,
    rh = roof.height;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = rh + E;
  const g = c.getContext("2d");
  g.drawImage(roof, 0, 0);
  if (b.heli && b.t !== "hospital") {
    const cx = Math.floor(w / 2),
      cy = Math.floor(rh / 2);
    g.strokeStyle = "#d8c048";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(cx, cy, 16, 0, Math.PI * 2);
    g.stroke();
    drawText(g, "H", cx, cy, 3, "#e8e4dc");
  }
  const M = MATS[b.mat] || MATS[0];
  g.fillStyle = M.face;
  g.fillRect(0, rh, w, E);
  for (let f = 0; f < b.floors - 1; f++) {
    const y0 = rh + f * 20;
    g.fillStyle = M.cap;
    g.fillRect(0, y0, w, 2);
    for (let x = 4; x < w - 7; x += 9) {
      const broken = th(b.id * 31 + f, x, 3) < 0.12,
        boarded = !broken && th(b.id * 17 + f, x, 5) < 0.08;
      g.fillStyle = M.line;
      g.fillRect(x - 1, y0 + 5, 7, 11);
      g.fillStyle = broken ? "#0c0d0f" : boarded ? "#6a4e30" : "#2c3946";
      g.fillRect(x, y0 + 6, 5, 9);
      if (!broken && !boarded) {
        g.fillStyle = "#4e6274";
        g.fillRect(x, y0 + 6, 2, 1);
      }
    }
  }
  g.fillStyle = "rgba(0,0,0,.18)";
  g.fillRect(w - 3, rh, 3, E);
  g.fillStyle = "rgba(255,255,255,.06)";
  g.fillRect(0, rh, 2, E);
  return c;
}
const _drawFacadeT = drawFacade;
drawFacade = function (g, b, cx, cy) {
  if (b.tower && b.alpha > 0.01) {
    if (!b.towerCv) b.towerCv = makeTowerCv(b);
    const sx = b.x * T - 2 - cx,
      sy = b.y * T - 6 - HW - cy - b.E;
    let a = Math.min(1, b.alpha * 1.1);
    const px = player.x,
      py = player.y;
    if (
      !driving &&
      px > b.x * T - 6 &&
      px < (b.x + b.w) * T + 6 &&
      py < b.y * T + 6 &&
      py > b.y * T - HW - b.E - 12
    )
      a *= 0.35;
    else a *= roofOcclude(b, sx + cx, sy + cy, b.towerCv.width, b.towerCv.height);
    g.globalAlpha = a;
    g.drawImage(b.towerCv, sx, sy);
    g.globalAlpha = 1;
  }
  _drawFacadeT(g, b, cx, cy);
};

// ---------------- stairs ----------------
function levelName(b, k) {
  return k === 0 ? "ground floor" : k === b.floors ? "roof" : `floor ${k}`;
}
function stairsTile(b, k) {
  return k === 0 ? b.stairs0 : b.levels[k - 1].stairs;
}
function gotoLevel(b, k) {
  const st = stairsTile(b, k);
  if (!st) return;
  const free = (x, y) =>
    inB(x, y) &&
    !solidTile(x, y) &&
    !(objGrid[idx(x, y)] && objGrid[idx(x, y)].solid) &&
    !doors.has(idx(x, y));
  let spot = null;
  for (const [dx, dy] of [
    [0, 1],
    [1, 0],
    [-1, 0],
    [0, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
    [0, 2],
    [2, 0],
    [-2, 0],
  ])
    if (free(st.x + dx, st.y + dy)) {
      spot = [st.x + dx, st.y + dy];
      break;
    }
  if (!spot) spot = [st.x, st.y];
  player.x = spot[0] * T + 8;
  player.y = spot[1] * T + 12;
  cam.x = player.x;
  cam.y = player.y - 8;
  search = null;
  toast(`${buildingName(b)} — ${levelName(b, k)}${k === b.floors && b.heli ? " · helipad" : ""}`);
  if (k > 0) onArriveLevel(b.levels[k - 1]);
}
function onArriveLevel(L) {
  if (typeof TDA === "undefined" || !TDA || L.roof) return;
  if (L.zDay === day) return;
  L.zDay = day;
  const n =
    L.b.t === "hospital"
      ? 2 + Math.floor(Math.random() * 3)
      : L.b.t === "apartment"
        ? 1 + Math.floor(Math.random() * 3)
        : Math.floor(Math.random() * 3);
  for (let k = 0; k < n; k++)
    for (let a = 0; a < 30; a++) {
      const x = L.x0 + 1 + Math.floor(Math.random() * (L.w - 2)),
        y = L.y0 + 1 + Math.floor(Math.random() * (L.h - 2)),
        i = idx(x, y);
      if (solidTile(x, y) || objGrid[i]) continue;
      if (Math.hypot(x * T + 8 - player.x, y * T + 12 - player.y) < 6 * T) continue;
      spawnZed(x * T + 8, y * T + 12, {
        kind: L.b.t === "hospital" ? (Math.random() < 0.6 ? "gown" : "doctor") : "civ",
      });
      break;
    }
}
const _useDeviceT = useDevice;
useDevice = function (o) {
  if (o.type !== "stairs") {
    _useDeviceT(o);
    return;
  }
  const b = buildings[o.tb];
  if (!b || !b.tower) return;
  const k = o.lv === 0 ? 0 : LEVELS[o.lv].k,
    acts = [];
  if (k < b.floors) acts.push([`Go up — ${levelName(b, k + 1)}`, () => gotoLevel(b, k + 1)]);
  if (k > 0) acts.push([`Go down — ${levelName(b, k - 1)}`, () => gotoLevel(b, k - 1)]);
  if (k === 0 && b.floors > 2) acts.push([`Straight to the roof`, () => gotoLevel(b, b.floors)]);
  if (k > 1) acts.push([`All the way down`, () => gotoLevel(b, 0)]);
  acts.push(["Stay here", () => {}]);
  openActions(`${buildingName(b)} — ${levelName(b, k)} (${b.floors - 1} floors)`, acts);
};

// ---------------- keeping the pocket hidden and unspawnable ----------------
const _zSpotT = typeof zSpot === "function" ? zSpot : null;
if (_zSpotT)
  zSpot = function (cx, cy, minD, maxD) {
    if (inPocket(player.x, player.y)) return null;
    const p = _zSpotT(cx, cy, minD, maxD);
    return p && inPocket(p[0], p[1]) ? null : p;
  };
const _spawnRaiderT = spawnRaider;
spawnRaider = function (a, b) {
  if (inPocket(player.x, player.y)) return;
  return _spawnRaiderT(a, b);
};
const _spawnAnimalT = spawnAnimal;
spawnAnimal = function () {
  if (inPocket(player.x, player.y)) return;
  return _spawnAnimalT();
};
const _buildMinimapT = buildMinimap;
buildMinimap = function () {
  _buildMinimapT();
  const g = minimap.getContext("2d");
  g.fillStyle = "rgb(27,46,66)";
  g.fillRect(POCKET.x0 - 4, POCKET.y0 - 5, POCKET.x1 - POCKET.x0 + 9, POCKET.y1 - POCKET.y0 + 8);
};
// on the world map you show up where the building is
const _renderMapT = renderMap;
renderMap = function (now) {
  const L = player && levelAt(player.x, player.y),
    keep = L ? [player.x, player.y] : null;
  if (L) {
    player.x = (L.b.x + L.b.w / 2) * T;
    player.y = (L.b.y + L.b.h / 2) * T;
  }
  try {
    _renderMapT(now);
  } finally {
    if (keep) {
      player.x = keep[0];
      player.y = keep[1];
    }
  }
};
const _dmlT = drawMilitaryLabels;
drawMilitaryLabels = function (g, ox, oy, s) {
  _dmlT(g, ox, oy, s);
  const fs = 11;
  g.font = `${Math.round(fs * dpr)}px 'Pixelify Sans', monospace`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const tag = (x, y, txt, col) => {
    const tw = g.measureText(txt).width + 8 * dpr;
    [x, y] = mapSpot59(x, y, tw, fs * dpr * 1.5);
    g.fillStyle = "rgba(10,8,7,.8)";
    g.fillRect(x - tw / 2, y - fs * dpr * 0.75, tw, fs * dpr * 1.5);
    g.fillStyle = col;
    g.fillText(txt, x, y);
  };
  for (const b of TOWERS)
    if (b.heli && s > 1.2 * dpr) tag(ox + (b.x + b.w / 2) * s, oy + (b.y + b.h / 2) * s, "H", "#e8d050");
  if (AIRFIELD) tag(ox + AIRFIELD.cx * s, oy + AIRFIELD.cy * s, "✈ " + AIRFIELD.name, "#d8e0e8");
  for (const v of vehicles)
    if (v.kind === "heli" && !inPocket(v.x, v.y) && s > 1.2 * dpr)
      tag(ox + (v.x / T) * s, oy + (v.y / T) * s - 10 * dpr, "🚁", "#e8e4dc");
};

// ---------------- helicopter ----------------
function towerUnder(x, y) {
  for (const b of TOWERS)
    if (
      b.heli &&
      x >= b.x * T - 8 &&
      x <= (b.x + b.w) * T + 8 &&
      y >= b.y * T - 8 - b.E &&
      y <= (b.y + b.h) * T + 8
    )
      return b;
  return null;
}
function heliGroundOk(v) {
  const tx = Math.floor(v.x / T),
    ty = Math.floor(v.y / T);
  if (!inB(tx, ty) || bld[idx(tx, ty)] >= 0 || inPocket(v.x, v.y)) return false;
  return !vehBlockedAt(v, v.x, v.y, v.ang);
}
function heliLand(v) {
  if (!v.flying || v.landing) return;
  if ((v.alt || 0) < 0.85) {
    toast("Still climbing…");
    return;
  }
  const b = towerUnder(v.x, v.y);
  if (b) {
    const R = b.levels[b.floors - 1];
    if (!R.pad) {
      toast("That roof has no helipad.");
      return;
    }
    if (vehicles.some((o) => o !== v && Math.hypot(o.x - R.pad[0], o.y - R.pad[1]) < 30)) {
      toast("Another helicopter is on that pad.");
      return;
    }
    v.landing = true;
    v.landTo = { b, pad: R.pad };
    toast(`Landing on the roof of ${buildingName(b)}…`);
    return;
  }
  if (!heliGroundOk(v)) {
    toast("Can't land here — find open ground, or a rooftop helipad (H on the map).");
    return;
  }
  v.landing = true;
  v.landTo = null;
  toast("Landing…");
}
function updateHeli(v, dt, inp) {
  const K = VEH_KINDS.heli;
  v.rotA = (v.rotA || 0) + dt * (v.rotor || 0) * 28;
  if (!v.flying) {
    v.rotor = Math.max(0, (v.rotor || 0) - dt * 0.5);
    v.sp = 0;
    if (inp && Math.hypot(inp.x, inp.y) > 0.35) {
      if (v.fuel <= 0) {
        if (!v.outWarned) {
          v.outWarned = true;
          toast("No fuel. Pour in a gas can first.");
        }
        return;
      }
      if (v.hp <= 0) {
        toast("The rotor is wrecked.");
        return;
      }
      v.flying = true;
      v.alt = 0;
      v.landing = false;
      v.vx = 0;
      v.vy = 0;
      v.fromRoof = levelAt(v.x, v.y);
      toast("Rotor spinning up…");
    }
    return;
  }
  v.rotor = Math.min(1, (v.rotor || 0) + dt * 0.8);
  if (v.landing) {
    v.alt = Math.max(0, (v.alt || 0) - dt * 0.55);
    v.vx *= 1 - dt * 3;
    v.vy *= 1 - dt * 3;
    if (v.landTo && v.alt < 0.5 && !inPocket(v.x, v.y)) {
      v.x = v.landTo.pad[0];
      v.y = v.landTo.pad[1];
      v.ang = 0;
      cam.x = v.x;
      cam.y = v.y;
    }
    if (v.alt <= 0) {
      v.flying = false;
      v.landing = false;
      v.landTo = null;
      v.vx = v.vy = 0;
      v.sp = 0;
      window.SFX && SFX.crash && SFX.crash(v.x, v.y, 0.3);
      toast("Touchdown. E to get out — or move to take off again.");
    }
  } else if (v.rotor > 0.75) {
    v.alt = Math.min(1, (v.alt || 0) + dt * 0.5);
  }
  // leaving a rooftop: once clear of the roof, you're up above the building in the real world
  if (v.fromRoof && v.alt > 0.55) {
    const b = v.fromRoof.b;
    v.x = (b.x + b.w / 2) * T;
    v.y = (b.y + b.h / 2) * T;
    v.fromRoof = null;
    cam.x = v.x;
    cam.y = v.y;
  }
  if (v.alt > 0.5 && !v.landing && !v.fromRoof) {
    const ix = inp ? inp.x : 0,
      iy = inp ? -inp.y : 0,
      L = Math.hypot(ix, iy),
      sc = L > 1 ? 1 / L : 1;
    const tvx = ix * sc * K.max,
      tvy = iy * sc * K.max;
    v.vx = (v.vx || 0) + (tvx - (v.vx || 0)) * Math.min(1, dt * 1.6);
    v.vy = (v.vy || 0) + (tvy - (v.vy || 0)) * Math.min(1, dt * 1.6);
    if (v.fuel <= 0) {
      v.vx *= 1 - dt;
      v.vy *= 1 - dt;
    }
    v.x = Math.max(40, Math.min(W * T - 40, v.x + v.vx * dt));
    v.y = Math.max(40, Math.min((POCKET.y0 - 12) * T, v.y + v.vy * dt));
    const sp = Math.hypot(v.vx, v.vy);
    v.sp = sp;
    if (sp > 15) {
      const ta = Math.atan2(v.vx, -v.vy);
      v.ang += angDiff(ta, v.ang) * Math.min(1, dt * 3);
    }
    v.fuel = Math.max(0, v.fuel - sp * dt * K.fuelUse - dt * 0.02);
    if (v.fuel <= 0 && !v.outWarned) {
      v.outWarned = true;
      toast("Out of fuel! Autorotating — find somewhere to put down (E).");
    }
    if (v.fuel > 0) v.outWarned = false;
  }
  v.noiseT = (v.noiseT || 0) + dt;
  if (v.noiseT > 2 && v.rotor > 0.3) {
    v.noiseT = 0;
    alertRaiders(v.x, v.y, (v.alt > 0.5 ? 30 : 20) * T);
  }
}
function heliDrive(dt) {
  const v = driving;
  let ix = 0,
    iy = 0;
  if (keys.w || keys.arrowup) iy += 1;
  if (keys.s || keys.arrowdown) iy -= 1;
  if (keys.a || keys.arrowleft) ix -= 1;
  if (keys.d || keys.arrowright) ix += 1;
  if (joy.active) {
    ix += joy.x;
    iy -= joy.y;
  }
  player.moving = false;
  player.hurtT = Math.max(0, player.hurtT - dt);
  updateHeli(v, dt, { x: Math.max(-1, Math.min(1, ix)), y: Math.max(-1, Math.min(1, iy)) });
  player.x = v.x;
  player.y = v.y + 6;
  player.inB = -1;
  player.stamina = Math.min(player.maxStamina, player.stamina + 11 * dt);
  tickBody(dt, false);
  sharedTick(dt);
  target = null;
  ghost = null;
  if (player.health <= 0) {
    die();
    return;
  }
  const lift = (v.alt || 0) * 36;
  cam.x += (v.x + (v.vx || 0) * 0.35 - cam.x) * Math.min(1, dt * 4);
  cam.y += (v.y - lift + (v.vy || 0) * 0.35 - cam.y) * Math.min(1, dt * 4);
  for (const ci of visibleChunks(1))
    for (const b of chunkBlds[ci]) b.alpha += (1 - b.alpha) * Math.min(1, dt * 9);
}
const _updateDrivingT = updateDriving;
updateDriving = function (dt) {
  if (driving && driving.kind === "heli") heliDrive(dt);
  else _updateDrivingT(dt);
};
const _updateVehicleT = updateVehicle;
updateVehicle = function (v, dt, input) {
  if (v.kind === "heli") {
    updateHeli(v, dt, null);
    return;
  }
  _updateVehicleT(v, dt, input);
};
const _exitVehicleT = exitVehicle;
exitVehicle = function () {
  const v = driving;
  if (v && v.kind === "heli") {
    if (v.flying) {
      heliLand(v);
      return;
    }
    if (levelAt(v.x, v.y)) {
      // stepping out on a roof
      for (const [dx, dy] of [
        [-28, 6],
        [28, 6],
        [0, 44],
        [0, -40],
      ]) {
        const x = v.x + dx,
          y = v.y + dy;
        if (boxFree(x, y) && levelAt(x, y)) {
          player.x = x;
          player.y = y;
          driving = null;
          player.inVeh = null;
          return;
        }
      }
    }
  }
  _exitVehicleT();
};
const _enterVehicleT = enterVehicle;
enterVehicle = function (v) {
  if (v.kind !== "heli") {
    _enterVehicleT(v);
    return;
  }
  if (v.hp <= 0) {
    toast("The rotor is wrecked.");
    return;
  }
  driving = v;
  player.inVeh = v;
  search = null;
  aiming = false;
  leftHeld = false;
  {
    {
      toast(
        `Helicopter: move (WASD / joystick) to take off and fly · E to land or get out · lands on open ground or rooftop helipads (H on the map) · fuel ${Math.round(v.fuel)}%`,
      );
      tip(
        "heli",
        "Helicopters are loud — everything for a long way hears them. Land on open ground or on a rooftop helipad (H on the map), then take the stairs down. Refuel with gas cans.",
      );
    }
  }
};
const _vehicleActionsT = vehicleActions;
vehicleActions = function (v) {
  const a = _vehicleActionsT(v);
  if (v.kind === "heli" && a[0] && a[0][0] === "Drive") a[0][0] = "Fly";
  return a;
};
// drawing: on the ground it sorts with everything else; in the air it's drawn above the world
function drawHeli(g, v, sx, sy) {
  const alt = v.alt || 0,
    lift = Math.round(alt * 36),
    body = v.col || "#4e5a3c",
    dk = vshade(body, 0.7),
    lt = vshade(body, 1.22);
  g.save();
  g.translate(Math.round(sx), Math.round(sy));
  g.rotate(v.ang);
  g.fillStyle = `rgba(0,0,0,${0.3 - alt * 0.14})`;
  g.fillRect(-7, -20 + lift * 0.25, 14, 30);
  g.fillRect(-1, 10 + lift * 0.25, 3, 22);
  g.restore();
  g.save();
  g.translate(Math.round(sx), Math.round(sy) - lift);
  g.rotate(v.ang);
  if (alt < 0.6) {
    g.fillStyle = "#262626";
    g.fillRect(-10, -14, 2, 26);
    g.fillRect(8, -14, 2, 26);
    g.fillRect(-10, -6, 20, 1);
    g.fillRect(-10, 6, 20, 1);
  }
  g.fillStyle = dk;
  g.fillRect(-2, 8, 4, 24);
  g.fillStyle = body;
  g.fillRect(-1, 8, 2, 24);
  g.fillStyle = dk;
  g.fillRect(-6, 28, 12, 3);
  g.fillStyle = (v.rotor || 0) > 0.5 ? "rgba(30,30,30,.45)" : "#222";
  g.fillRect(3, 24 + (Math.floor((v.rotA || 0) * 3) % 2 ? 0 : 3), 1, 8);
  g.fillStyle = body;
  g.fillRect(-6, -18, 12, 28);
  g.fillRect(-7, -14, 14, 20);
  g.fillRect(-5, -21, 10, 3);
  g.fillStyle = lt;
  g.fillRect(-6, -17, 2, 25);
  g.fillStyle = dk;
  g.fillRect(5, -14, 2, 20);
  g.fillStyle = "#2e4654";
  g.fillRect(-5, -21, 10, 6);
  g.fillStyle = "#7aa0b0";
  g.fillRect(-4, -20, 3, 2);
  if (v.medevac) {
    g.fillStyle = "#c42a2a";
    g.fillRect(-1, -5, 2, 9);
    g.fillRect(-4, -2, 8, 3);
  }
  if (driving === v) {
    g.fillStyle = player.look.hair || "#222";
    g.fillRect(-3, -16, 3, 3);
  }
  g.fillStyle = "#161616";
  g.fillRect(-1, -5, 3, 3);
  g.restore();
  const rx = Math.round(sx),
    ry = Math.round(sy) - lift - 3,
    spin = v.rotor || 0;
  if (spin > 0.55) {
    g.fillStyle = `rgba(30,30,30,${0.12 + 0.08 * spin})`;
    g.beginPath();
    g.arc(rx, ry, 31, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = spin > 0.55 ? "rgba(20,20,20,.3)" : "rgba(28,28,28,.85)";
  g.lineWidth = 1;
  for (const k of [0, Math.PI / 2]) {
    const a = (v.rotA || 0) + k + (v.ang || 0) * 0.0;
    g.beginPath();
    g.moveTo(rx - Math.cos(a) * 31, ry - Math.sin(a) * 31 * 0.9);
    g.lineTo(rx + Math.cos(a) * 31, ry + Math.sin(a) * 31 * 0.9);
    g.stroke();
  }
  if (darkness(time) > 0.3 && spin > 0.1 && Math.floor(performance.now() / 500) % 2) {
    g.fillStyle = "#ff3a2a";
    g.fillRect(rx - 1, ry + 30, 2, 2);
  }
}
const _drawVehicleT = drawVehicle;
drawVehicle = function (g, v, sx, sy) {
  if (v.kind !== "heli") {
    _drawVehicleT(g, v, sx, sy);
    return;
  }
  if ((v.alt || 0) > 0.15) return;
  drawHeli(g, v, sx, sy);
};
// rotor sound: low thumps that speed up with the rotor
let heliThumpAcc = 0;
function heliSound(dt) {
  const v = vehicles.find(
    (o) => o.kind === "heli" && (o.rotor || 0) > 0.05 && Math.hypot(o.x - player.x, o.y - player.y) < 45 * T,
  );
  if (!v || !window.SFX || !SFX.ready) return;
  const t = SFX.tap();
  if (!t || !t.ac) return;
  heliThumpAcc += dt * (3 + v.rotor * 11);
  if (heliThumpAcc < 1) return;
  heliThumpAcc = 0;
  const ac = t.ac,
    t0 = ac.currentTime,
    d = Math.hypot(v.x - player.x, v.y - player.y) / T,
    vol = (driving === v ? 0.5 : 0.6 * Math.max(0, 1 - d / 45)) * (0.4 + 0.6 * v.rotor);
  if (vol < 0.01) return;
  const o = ac.createOscillator();
  o.type = "triangle";
  o.frequency.setValueAtTime(70, t0);
  o.frequency.exponentialRampToValueAtTime(42, t0 + 0.09);
  const gn = ac.createGain();
  gn.gain.setValueAtTime(vol, t0);
  gn.gain.exponentialRampToValueAtTime(0.001, t0 + 0.11);
  const f = ac.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = driving === v ? 900 : 600;
  o.connect(gn);
  gn.connect(f);
  f.connect(t.master);
  o.start(t0);
  o.stop(t0 + 0.13);
}
// drawn after the world: the mask that hides everything outside the floor you're on, then anything airborne
const _drawWeatherT = drawWeather;
drawWeather = function (g, bw, bh, now, cx, cy) {
  const L = player && levelAt(player.x, player.y);
  if (L) {
    const x = L.x0 * T - cx + 5,
      y = L.y0 * T - HW - cy + 6,
      w = L.w * T - 10,
      h = L.h * T + HW - 6;
    g.fillStyle = L.roof ? "#0a0e18" : "#050506";
    g.fillRect(0, 0, bw, Math.max(0, y));
    g.fillRect(0, y + h, bw, bh);
    g.fillRect(0, y, Math.max(0, x), h);
    g.fillRect(x + w, y, bw, h);
    if (L.roof) {
      g.fillStyle = "rgba(232,200,120,.5)";
      for (let k = 0; k < 40; k++) {
        const px = (th(k, L.idx, 3) * bw) | 0,
          py = (th(k, L.idx, 4) * bh) | 0;
        if (px > x && px < x + w && py > y && py < y + h) continue;
        g.fillRect(px, py, 1, 1);
      }
    }
  } else if (player) {
    const x = (POCKET.x0 - 3) * T - cx,
      y = (POCKET.y0 - 4) * T - cy - HW;
    if (x < bw && y < bh && x + (POCKET.x1 - POCKET.x0 + 7) * T > 0) {
      g.fillStyle = "#1b2e42";
      g.fillRect(x, y, (POCKET.x1 - POCKET.x0 + 7) * T, (POCKET.y1 - POCKET.y0 + 8) * T + HW);
    }
  }
  if (L && !L.roof) {
    /* indoors: no rain on upper floors */ const wx = window.WX;
  }
  for (const v of vehicles)
    if (v.kind === "heli" && (v.alt || 0) > 0.15) {
      const sx = v.x - cx,
        sy = v.y - cy;
      if (sx > -80 && sx < bw + 80 && sy > -80 && sy < bh + 120) drawHeli(g, v, sx, sy);
    }
  _drawWeatherT(g, bw, bh, now, cx, cy);
};
const _lifeTickT = lifeTick;
lifeTick = function (dt) {
  _lifeTickT(dt);
  heliSound(dt);
  for (const v of vehicles)
    if (v.kind === "heli" && v !== driving && v.flying) {
      v.landing = true;
      if (!heliGroundOk(v) && !levelAt(v.x, v.y)) {
        const s = openSpot(v.x, v.y, 6);
        if (s) {
          v.x = s[0];
          v.y = s[1];
        }
      }
      v.alt = 0;
      v.flying = false;
      v.landing = false;
      v.rotor = 0;
    }
};

// ---------------- world hook, saves ----------------
const _placePeopleT = placePeople;
placePeople = function () {
  _placePeopleT();
  AIRFIELD = null;
  towerSetup();
  buildAirfield();
  // a medevac helicopter on one hospital roof
  const hb = TOWERS.find((b) => b.t === "hospital" && b.levels[b.floors - 1].pad);
  if (hb) {
    const p = hb.levels[hb.floors - 1].pad;
    const v = vehAt("heli", p[0], p[1], 0, { col: "#d8d6ce", fuel: 45 });
    v.medevac = true;
    v.flying = false;
    v.alt = 0;
  }
};
const _serializeT = serialize;
serialize = function () {
  const s = _serializeT();
  s.heli = vehicles.map((v, i) => (v.kind === "heli" && v.flying ? [i, v.alt || 0] : null)).filter(Boolean);
  return s;
};
const _applySaveT = applySave;
applySave = function (s) {
  _applySaveT(s);
  for (const [i, alt] of s.heli || []) {
    const v = vehicles[i];
    if (!v) continue;
    if (driving === v) {
      v.flying = true;
      v.alt = alt;
      v.rotor = 1;
    }
  }
};
