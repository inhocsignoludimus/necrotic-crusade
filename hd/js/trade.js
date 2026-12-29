"use strict";
// =====================================================================
// AFTER LIGHT v1.7 — trade that survives the apocalypse. Both modes.
//  · Safe houses: every town trader works from a barricaded building with two
//    armed guards. Nothing gets in except you; dead traders and guards are
//    replaced after a day or two.
//  · The black market: a dealer and his muscle in an old city warehouse. Rare
//    gear at steep prices — traders will tell you where it is.
//  · Caravans: three armed convoys (a merchant, a pack mule and three guards)
//    walk the roads between towns. Trade with them anywhere.
//  · Dead Arise: every hospital keeps a pharmacy cabinet that may hold the cure.
// Loaded after towers.js.
// =====================================================================
Object.assign(LINES, {
  sguard: [
    "Trader's inside. Keep your weapon down and we'll get along.",
    "Nobody gets through this door we don't want through it.",
    "Quiet day. Let's keep it that way.",
  ],
  bmguard: [
    "You're here to buy, or you're here to leave.",
    "Boss doesn't like questions.",
    "Cash on the table, friend.",
  ],
  caravan: [
    "Roads are long and the guards are expensive. Let's trade.",
    "Fresh stock from the last town. Prices are what they are.",
    "We keep moving. Moving keeps us alive.",
  ],
  cguard: [
    "Talk to the boss if you're buying.",
    "Eyes on the treeline. Always.",
    "We get paid when the mule gets there.",
  ],
});
const SAFE = [],
  CARAVANS = [],
  TOWNS = [];
let BM = null,
  bmKnown = false;
function gearedLook(rr, sex, jacket, pants) {
  const L = randomLookR(sex, rr);
  if (jacket) {
    L.jacket = jacket;
    L.jacketD = darkHex(jacket, 0.75);
  }
  if (pants) L.pants = pants;
  delete L.mask;
  return L;
}
function guardNPC(id, role, x, y, rr, o = {}) {
  const sex = rr() < 0.75 ? "m" : "f";
  return Object.assign(
    {
      id,
      role,
      name:
        o.name ||
        rpickR(rr, [
          "Hank",
          "Rosa",
          "Dmitri",
          "Kofi",
          "Jess",
          "Marco",
          "Ines",
          "Tariq",
          "Wade",
          "Lena",
          "Bo",
          "Yuki",
        ]),
      x,
      y,
      hx: x,
      hy: y,
      look: gearedLook(rr, sex, o.jacket || "#5a4e3a", o.pants || "#3a3a32"),
      face: "down",
      phase: 0,
      moving: false,
      hp: 110,
      max: 110,
      weapon: o.weapon || rpickR(rr, ["ak47", "shotgun", "m4", "shotgun"]),
      state: "idle",
      t: rr() * 3,
      cd: 0,
      wind: 0,
      swingT: 0,
      hurtT: 0,
      alive: true,
      recruitable: false,
      path: null,
      pathT: 0,
      dead: false,
      guard: true,
      gear: o.gear || { head: rr() < 0.5 ? "mil_helmet" : null, body: "vest_light" },
    },
    o.extra || {},
  );
}
function rpickR(rr, a) {
  return a[Math.floor(rr() * a.length)];
}
function freeInside(b, rr, avoidDoor = 2) {
  const free = (x, y) => inB(x, y) && !solidTile(x, y) && !objGrid[idx(x, y)] && !doors.has(idx(x, y));
  for (let a = 0; a < 80; a++) {
    const x = b.x + 1 + Math.floor(rr() * (b.w - 2)),
      y = b.y + 1 + Math.floor(rr() * (b.h - 2));
    if (!free(x, y)) continue;
    if (b.doors.some(([dx, dy]) => Math.abs(dx - x) + Math.abs(dy - y) < avoidDoor)) continue;
    return [x * T + 8, y * T + 12];
  }
  return null;
}
function nearDoorInside(b, rr) {
  const free = (x, y) =>
    inB(x, y) && !solidTile(x, y) && !objGrid[idx(x, y)] && !doors.has(idx(x, y)) && bld[idx(x, y)] === b.id;
  const [dx, dy] = b.doors[0];
  const c = [];
  for (let y = dy - 3; y <= dy + 3; y++)
    for (let x = dx - 3; x <= dx + 3; x++)
      if (free(x, y) && Math.abs(x - dx) + Math.abs(y - dy) >= 2) c.push([x, y]);
  if (!c.length) return freeInside(b, rr, 1);
  const p = c[Math.floor(rr() * c.length)];
  return [p[0] * T + 8, p[1] * T + 12];
}

// ---------------- safe houses ----------------
function setupSafeHouses() {
  SAFE.length = 0;
  const rr = mulberry32(6061);
  const OK = new Set([
    "shop",
    "conv",
    "kiosk",
    "supermarket",
    "gunstore",
    "firestation",
    "warehouse",
    "house_m",
    "house_s",
    "church",
  ]);
  for (const n of npcs) {
    if (n.role !== "trader" || n.bm) continue;
    let best = null,
      bd = 1e9;
    for (const b of buildings) {
      if (!b || b.tower || b.safe || !OK.has(b.t) || !b.doors || !b.doors.length || b.w * b.h < 35) continue;
      const d = Math.hypot((b.x + b.w / 2) * T - n.x, (b.y + b.h / 2) * T - n.y);
      if (d < bd && d < 34 * T) {
        bd = d;
        best = b;
      }
    }
    if (!best) continue;
    const p = freeInside(best, rr, 3);
    if (!p) continue;
    n.x = n.hx = n.safeX = p[0];
    n.y = n.hy = n.safeY = p[1];
    n.safeB = best.id;
    best.safe = true;
    best.safeTrader = n;
    for (const [dx, dy] of best.doors) {
      const d = doors.get(idx(dx, dy));
      if (d) {
        d.safe = true;
        d.open = false;
      }
    }
    const gs = [];
    for (let k = 0; k < 2; k++) {
      const q = nearDoorInside(best, rr);
      if (!q) continue;
      const gd = guardNPC(3000000 + n.id * 10 + k, "sguard", q[0], q[1], rr, {
        extra: { safeB: best.id, safeX: q[0], safeY: q[1] },
      });
      npcs.push(gd);
      gs.push(gd);
    }
    SAFE.push({ b: best, trader: n, guards: gs });
  }
}
function insideSafe(n) {
  if (n.safeB === undefined || n.safeB < 0) return false;
  const i = idx(Math.floor(n.x / T), Math.floor((n.y - 3) / T));
  return bld[i] === n.safeB;
}

// ---------------- the black market ----------------
const BM_POOL = [
  "ak47",
  "m4",
  "sniper",
  "sup_pistol",
  "sup_rifle",
  "scope_4x",
  "scope_8x",
  "red_dot",
  "nvg",
  "batteries",
  "tac_vest",
  "pack_tac",
  "pack_mil",
  "mil_helmet",
  "ammo_762",
  "ammo_556",
  "rifle_ammo",
  "mre",
  "codelock",
  "repair_kit",
  "firstaid",
  "camo_jacket",
];
const BM_TDA = ["serum", "antibiotics", "antibiotics", "gasmask", "hazmat", "geiger", "iodine", "prussian"];
function bmStock(rr) {
  const pool = BM_POOL.concat(typeof TDA !== "undefined" && TDA ? BM_TDA : []).filter((id) => ITEMS[id]);
  const st = [];
  for (let k = 0; k < 11; k++) {
    const id = pool[Math.floor(rr() * pool.length)];
    const q = /^ammo|rifle_ammo|batteries/.test(id) ? 20 + Math.floor(rr() * 30) : 1;
    const s = st.find((x) => x.id === id);
    if (s) s.qty += q;
    else st.push({ id, qty: q });
  }
  if (typeof TDA !== "undefined" && TDA && !st.find((s) => s.id === "serum"))
    st.push({ id: "serum", qty: 1 });
  return st;
}
function setupBlackMarket() {
  BM = null;
  const rr = mulberry32(6666);
  const cand = buildings.filter(
    (b) =>
      b &&
      b.t === "warehouse" &&
      !b.safe &&
      b.doors &&
      b.doors.length &&
      (() => {
        const r = regionId[idx(b.x, b.y)];
        return r !== 255 && regions[r].kind === "city";
      })(),
  );
  if (!cand.length) return;
  const b = cand[Math.floor(rr() * cand.length)],
    p = freeInside(b, rr, 4);
  if (!p) return;
  const dealer = {
    id: 3900000,
    role: "trader",
    bm: true,
    name: 'Vic "Ledger" Moreau',
    x: p[0],
    y: p[1],
    hx: p[0],
    hy: p[1],
    look: gearedLook(rr, "m", "#2a2a2e", "#1e1e22"),
    face: "down",
    phase: 0,
    moving: false,
    hp: 140,
    max: 140,
    weapon: "sup_pistol" in WEAPONS ? "pistol" : "pistol",
    state: "idle",
    t: 0,
    cd: 0,
    wind: 0,
    swingT: 0,
    hurtT: 0,
    alive: true,
    recruitable: false,
    path: null,
    pathT: 0,
    dead: false,
    stock: bmStock(rr),
    priceMul: 1.6,
    safeB: b.id,
  };
  npcs.push(dealer);
  b.safe = true;
  b.bm = true;
  for (const [dx, dy] of b.doors) {
    const d = doors.get(idx(dx, dy));
    if (d) {
      d.safe = true;
      d.open = false;
    }
  }
  const gs = [];
  for (let k = 0; k < 3; k++) {
    const q = k < 2 ? nearDoorInside(b, rr) : freeInside(b, rr, 3);
    if (!q) continue;
    const gd = guardNPC(3900001 + k, "bmguard", q[0], q[1], rr, {
      jacket: "#26262a",
      pants: "#1c1c20",
      gear: {
        head: null,
        body: k === 2 ? ("vest_heavy" in WEAR ? "vest_heavy" : "vest_light") : "vest_light",
      },
      extra: { safeB: b.id },
    });
    npcs.push(gd);
    gs.push(gd);
  }
  const rg = regionAt((b.x + b.w / 2) * T, (b.y + b.h / 2) * T);
  BM = { b, dealer, guards: gs, town: rg ? rg.name : "the city" };
}
const _priceOfC = priceOf;
priceOf = function (id) {
  const p = _priceOfC(id);
  return typeof tradeWith !== "undefined" && tradeWith && tradeWith.priceMul ? p * tradeWith.priceMul : p;
};

// ---------------- caravans ----------------
let CGRID = null;
function coarseGrid() {
  const cw = W >> 2,
    chh = H >> 2,
    g = new Uint8Array(cw * chh);
  for (let y = 0; y < chh; y++)
    for (let x = 0; x < cw; x++) {
      let best = 0;
      for (const [dx, dy] of [
        [2, 2],
        [1, 1],
        [3, 3],
        [1, 3],
        [3, 1],
      ]) {
        const tx = x * 4 + dx,
          ty = y * 4 + dy;
        if (!inB(tx, ty)) continue;
        const i = idx(tx, ty);
        if (!walk[i] || bld[i] >= 0 || (typeof inPocketT === "function" && inPocketT(tx, ty))) continue;
        const t = map[i];
        const c = t === TL.ASPH || t === TL.DIRT || t === TL.WALK || t === TL.CONC ? 1 : 3;
        if (!best || c < best) best = c;
      }
      g[y * cw + x] = best;
    }
  CGRID = { g, cw, chh };
}
function coarsePath(ax, ay, bx, by) {
  if (!CGRID) coarseGrid();
  const { g, cw, chh } = CGRID;
  const cl = (v, m) => Math.max(0, Math.min(m - 1, v)),
    snap = (cx, cy) => {
      if (g[cy * cw + cx]) return [cx, cy];
      for (let r = 1; r < 6; r++)
        for (let dy = -r; dy <= r; dy++)
          for (let dx = -r; dx <= r; dx++) {
            const x = cx + dx,
              y = cy + dy;
            if (x >= 0 && y >= 0 && x < cw && y < chh && g[y * cw + x]) return [x, y];
          }
      return null;
    };
  const s = snap(cl(Math.floor(ax / T / 4), cw), cl(Math.floor(ay / T / 4), chh)),
    e = snap(cl(Math.floor(bx / T / 4), cw), cl(Math.floor(by / T / 4), chh));
  if (!s || !e) return null;
  const N = cw * chh,
    gs = new Float32Array(N).fill(1e9),
    from = new Int32Array(N).fill(-1),
    closed = new Uint8Array(N);
  const heap = [];
  const push = (i, f) => {
    heap.push([f, i]);
    let k = heap.length - 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (heap[p][0] <= heap[k][0]) break;
      [heap[p], heap[k]] = [heap[k], heap[p]];
      k = p;
    }
  };
  const pop = () => {
    const top = heap[0],
      last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1,
          r = l + 1;
        let m = k;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]];
        k = m;
      }
    }
    return top;
  };
  const si = s[1] * cw + s[0],
    ei = e[1] * cw + e[0];
  gs[si] = 0;
  push(si, 0);
  let it = 0;
  while (heap.length && it++ < 120000) {
    const [, i] = pop();
    if (closed[i]) continue;
    closed[i] = 1;
    if (i === ei) break;
    const x = i % cw,
      y = (i / cw) | 0;
    for (const [dx, dy, dd] of [
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
      [1, 1, 1.41],
      [-1, 1, 1.41],
      [1, -1, 1.41],
      [-1, -1, 1.41],
    ]) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cw || ny >= chh) continue;
      const j = ny * cw + nx,
        c = g[j];
      if (!c || closed[j]) continue;
      if (dx && dy && (!g[y * cw + nx] || !g[ny * cw + x])) continue;
      const ng = gs[i] + c * dd;
      if (ng < gs[j]) {
        gs[j] = ng;
        from[j] = i;
        push(j, ng + Math.hypot(nx - e[0], ny - e[1]));
      }
    }
  }
  if (from[ei] < 0 && ei !== si) return null;
  const out = [];
  for (let i = ei; i >= 0; i = from[i]) {
    out.push([((i % cw) * 4 + 2) * T + 8, (((i / cw) | 0) * 4 + 2) * T + 12]);
    if (i === si) break;
  }
  out.reverse();
  out.push([bx, by]);
  return out;
}
function townSpots() {
  TOWNS.length = 0;
  regions.forEach((r) => {
    if (r.kind !== "city" && r.kind !== "town") return;
    const [cx, cy] = regionCenter(r);
    let best = null,
      bd = 1e9;
    for (let y = Math.floor(cy) - 25; y <= cy + 25; y++)
      for (let x = Math.floor(cx) - 25; x <= cx + 25; x++) {
        if (!inB(x, y)) continue;
        const t = map[idx(x, y)];
        if (t !== TL.ASPH && t !== TL.WALK) continue;
        if (objGrid[idx(x, y)]) continue;
        const d = Math.hypot(x - cx, y - cy);
        if (d < bd) {
          bd = d;
          best = [x, y];
        }
      }
    if (best) TOWNS.push({ name: r.name, x: best[0] * T + 8, y: best[1] * T + 12 });
  });
}
const FORM = [
  [0, 0],
  [-22, -16],
  [22, -16],
  [0, 26],
];
function setupCaravans() {
  CARAVANS.length = 0;
  townSpots();
  if (TOWNS.length < 3) return;
  const rr = mulberry32(5577);
  const names = ["Old Mae's Caravan", "The Dust Runners", "Calloway & Sons"];
  for (let ci = 0; ci < 3; ci++) {
    const order = TOWNS.map((t, i) => i)
        .sort(() => rr() - 0.5)
        .slice(0, 5),
      start = TOWNS[order[0]];
    const members = [];
    const lead = {
      id: 2000000 + ci * 10,
      role: "caravan",
      name: ["Mae", "Ezra", "Calloway"][ci],
      cvName: names[ci],
      x: start.x,
      y: start.y,
      hx: start.x,
      hy: start.y,
      look: gearedLook(rr, ci === 0 ? "f" : "m", "#7a5a34", "#4a3e2c"),
      face: "down",
      phase: 0,
      moving: false,
      hp: 90,
      max: 90,
      weapon: "shotgun",
      state: "idle",
      t: 0,
      cd: 0,
      wind: 0,
      swingT: 0,
      hurtT: 0,
      alive: true,
      recruitable: false,
      path: null,
      pathT: 0,
      dead: false,
      stock: caravanStock(rr),
      cv: ci,
      priceMul: 1.1,
      gear: { head: null, body: null },
    };
    members.push(lead);
    for (let k = 1; k < 4; k++) {
      const g = guardNPC(2000000 + ci * 10 + k, "cguard", start.x + FORM[k][0], start.y + FORM[k][1], rr, {
        jacket: "#6a5a3a",
        pants: "#3a3426",
        extra: { cv: ci },
      });
      g.guard = false;
      members.push(g);
    }
    for (const m of members) npcs.push(m);
    CARAVANS.push({
      ci,
      name: names[ci],
      members,
      route: order,
      leg: 1,
      ax: start.x,
      ay: start.y,
      path: null,
      pi: 0,
      wait: 20 + rr() * 60,
      hostile: false,
      deadDay: -1,
      near: false,
      head: 0,
    });
  }
}
function caravanStock(rr) {
  const st = traderStock(rr);
  for (const id of ["gascan", "gascan", "mre", "ammo_556", "batteries", "repair_kit", "vest_light"])
    if (ITEMS[id] && rr() < 0.5) {
      const s = st.find((x) => x.id === id);
      const q = /^ammo/.test(id) ? 20 : 1;
      if (s) s.qty += q;
      else st.push({ id, qty: q });
    }
  return st;
}
function tickCaravans(dt) {
  for (const cv of CARAVANS) {
    const lead = cv.members[0],
      alive = cv.members.filter((m) => !m.dead);
    if (lead.dead || !alive.length) {
      if (cv.deadDay < 0) cv.deadDay = day;
      if (day - cv.deadDay >= 2 && Math.hypot(cv.ax - player.x, cv.ay - player.y) > 60 * T) {
        const t = TOWNS[cv.route[Math.floor(Math.random() * cv.route.length)]];
        cv.ax = t.x;
        cv.ay = t.y;
        cv.path = null;
        cv.wait = 30;
        cv.hostile = false;
        cv.deadDay = -1;
        for (const m of cv.members) {
          Object.assign(m, { dead: false, alive: true, hp: m.max, state: "idle", x: t.x, y: t.y, foe: null });
        }
        lead.stock = caravanStock(Math.random);
      }
      for (const m of alive) {
        m.active = Math.hypot(m.x - player.x, m.y - player.y) < 70 * T;
        if (m.active) npcFight(m, cv, dt);
      }
      continue;
    }
    if (cv.members.some((m) => !m.dead && m.state === "hostile")) {
      cv.hostile = true;
      for (const m of cv.members) if (!m.dead) m.state = "hostile";
    }
    const dP = Math.hypot(cv.ax - player.x, cv.ay - player.y),
      near = dP < 75 * T;
    if (near && !cv.near) {
      for (const m of alive) {
        if (!boxFree(m.x, m.y)) {
          const s = openSpot(cv.ax, cv.ay, 4);
          if (s) {
            m.x = s[0];
            m.y = s[1];
          }
        }
      }
    }
    cv.near = near;
    let fighting = false;
    if (near)
      for (const m of alive) {
        if (npcFight(m, cv, dt)) fighting = true;
      }
    // the anchor walks the road
    if (cv.wait > 0) cv.wait -= dt;
    else if (!fighting && (!near || Math.hypot(lead.x - cv.ax, lead.y - cv.ay) < 2.5 * T)) {
      const town = TOWNS[cv.route[cv.leg % cv.route.length]];
      if (!cv.path) {
        cv.path = coarsePath(cv.ax, cv.ay, town.x, town.y);
        cv.pi = 0;
        if (!cv.path) {
          cv.leg++;
          cv.wait = 5;
          continue;
        }
      }
      const pt = cv.path[cv.pi];
      if (pt) {
        const dx = pt[0] - cv.ax,
          dy = pt[1] - cv.ay,
          L = Math.hypot(dx, dy),
          sp = 24 * dt * (near ? 1 : 1.6);
        if (L <= sp) {
          cv.ax = pt[0];
          cv.ay = pt[1];
          cv.pi++;
        } else {
          cv.ax += (dx / L) * sp;
          cv.ay += (dy / L) * sp;
          cv.head = Math.atan2(dy, dx);
        }
      }
      if (cv.pi >= cv.path.length) {
        cv.path = null;
        cv.leg++;
        cv.wait = 45;
      }
    }
    // members follow in formation (or are carried along when nobody is watching)
    const c = Math.cos(cv.head + Math.PI / 2),
      s = Math.sin(cv.head + Math.PI / 2);
    cv.members.forEach((m, k) => {
      if (m.dead) return;
      const ox = FORM[k][0] * c - FORM[k][1] * s,
        oy = FORM[k][0] * s + FORM[k][1] * c,
        tx = cv.ax + ox,
        ty = cv.ay + oy;
      if (!near) {
        m.x = tx;
        m.y = ty;
        m.active = false;
        return;
      }
      m.active = true;
      if (m.foe) return;
      const d = Math.hypot(tx - m.x, ty - m.y);
      if (d > 5) {
        npcMove(m, tx, ty, dt, d > 3 * T ? 1.3 : 0.75);
      } else {
        m.moving = false;
        if (k === 0 && cv.wait > 0 && Math.hypot(player.x - m.x, player.y - m.y) < 5 * T)
          m.face = faceFromAng(Math.atan2(player.y - m.y, player.x - m.x));
      }
      if (m.hurtT > 0) m.hurtT -= dt;
      if (m.swingT > 0) m.swingT -= dt;
      m.cd = Math.max(0, m.cd - dt);
    });
  }
}
function npcFight(m, cv, dt) {
  if (m.hurtT > 0) m.hurtT -= dt;
  if (m.swingT > 0) m.swingT -= dt;
  m.cd = Math.max(0, m.cd - dt);
  let foe = nearestFoe(m, 9 * T);
  if (!foe && cv.hostile && !driving && Math.hypot(player.x - m.x, player.y - m.y) < 12 * T) foe = player;
  if (!foe) {
    m.foe = null;
    return false;
  }
  m.foe = foe;
  const busy = personWeaponAttack(m, foe, dt);
  if (!busy && m.role === "cguard" && Math.hypot(foe.x - cv.ax, foe.y - cv.ay) < 12 * T)
    npcMove(m, foe.x, foe.y, dt, 1);
  else if (!busy) m.moving = false;
  return true;
}
const _updateNPCsC = updateNPCs;
updateNPCs = function (dt) {
  const hide = [];
  for (const cv of CARAVANS)
    for (const m of cv.members)
      if (!m.dead) {
        m.dead = true;
        hide.push(m);
      }
  try {
    _updateNPCsC(dt);
  } finally {
    for (const m of hide) m.dead = false;
  }
  tickCaravans(dt);
  tickTrade(dt);
};

// ---------------- protection, replacements, talk ----------------
const _nearestFoeC = nearestFoe;
nearestFoe = function (a, range) {
  let f = _nearestFoeC(a, range),
    tries = 0;
  const hidden = [];
  while (f && f !== player && a !== player && f.role === "trader" && insideSafe(f) && tries++ < 3) {
    f.dead = true;
    hidden.push(f);
    f = _nearestFoeC(a, range);
  }
  for (const h of hidden) h.dead = false;
  return f;
};
const _damageNPCC = damageNPC;
damageNPC = function (n, dmg, ang, src) {
  if (src !== player && insideSafe(n)) {
    if (n.role === "trader") return;
    dmg *= 0.5;
  }
  const was = n.dead;
  _damageNPCC(n, dmg, ang, src);
  if (n.dead && !was) n.deadDay = day;
};
let tradeDay = -1;
function tickTrade(dt) {
  if (day === tradeDay) return;
  tradeDay = day;
  for (const S of SAFE) {
    for (const m of [S.trader, ...S.guards]) {
      if (!m.dead || m.deadDay === undefined || day - m.deadDay < (m === S.trader ? 1 : 2)) continue;
      if (Math.hypot(m.hx - player.x, m.hy - player.y) < 40 * T) continue;
      Object.assign(m, { dead: false, alive: true, hp: m.max, state: "idle", x: m.hx, y: m.hy, foe: null });
      if (m === S.trader) m.stock = traderStock(Math.random);
    }
  }
  if (BM) {
    if (day % 2 === 0) BM.dealer.stock = bmStock(Math.random);
    for (const m of [BM.dealer, ...BM.guards])
      if (
        m.dead &&
        m.deadDay !== undefined &&
        day - m.deadDay >= 3 &&
        Math.hypot(m.hx - player.x, m.hy - player.y) > 40 * T
      )
        Object.assign(m, { dead: false, alive: true, hp: m.max, state: "idle", x: m.hx, y: m.hy });
  }
}
const _talkToC = talkTo;
talkTo = function (n) {
  if (n.role === "caravan" && n.state !== "hostile") {
    const cv = CARAVANS[n.cv],
      next = cv && TOWNS[cv.route[cv.leg % cv.route.length]];
    openActions(`${n.name} — ${cv ? cv.name : "caravan"}`, [
      [`"${rpickR(Math.random, LINES.caravan)}"`, null],
      ["Trade", () => openTrade(n)],
      [
        "Where are you headed?",
        () =>
          toast(
            `${n.name}: "${next ? next.name : "The next town"}${cv && cv.wait > 0 ? ", once we've rested a bit" : ""}. Roads permitting."`,
          ),
      ],
      ["Leave", () => {}],
    ]);
    return;
  }
  if (n.bm && n.state !== "hostile") {
    bmKnown = true;
    openActions(`${n.name} — black market`, [
      [`"Everything has a price. Mine are higher."`, null],
      ["Trade", () => openTrade(n)],
      ["Leave", () => {}],
    ]);
    return;
  }
  _talkToC(n);
  if (n.role === "trader" && !n.bm && BM && !bmKnown) {
    bmKnown = true;
    setTimeout(
      () =>
        toast(
          `${n.name}: "Looking for the hard stuff? There's a black market in an old warehouse in ${BM.town}. Bring cash." — marked on your map`,
        ),
      400,
    );
  }
};
// guards and dealers wear their gear; caravan merchants walk a pack mule
const _drawNPCC = drawNPC;
drawNPC = function (g, n, sx, sy) {
  if (n.role === "caravan") {
    const f = n.face === "left" ? -1 : 1,
      mx = sx - f * 16,
      my = sy + 2;
    g.fillStyle = "rgba(0,0,0,.3)";
    g.fillRect(mx - 8, my - 1, 16, 3);
    g.fillStyle = "#6a4e34";
    g.fillRect(mx - 7, my - 11, 14, 7);
    g.fillStyle = "#4e3826";
    g.fillRect(mx - 6, my - 4, 2, 4);
    g.fillRect(mx + 4, my - 4, 2, 4);
    g.fillRect(mx + (f > 0 ? 6 : -9), my - 13, 3, 5);
    g.fillStyle = "#8a6a40";
    g.fillRect(mx - 5, my - 14, 10, 4);
    g.fillStyle = "#a88a5a";
    g.fillRect(mx - 4, my - 15, 4, 2);
    g.fillStyle = "#3a2a1a";
    g.fillRect(mx + (f > 0 ? 8 : -9), my - 14, 1, 2);
  }
  if (!n.gear || (!n.gear.head && !n.gear.body)) {
    _drawNPCC(g, n, sx, sy);
    return;
  }
  let a;
  if (n.wind > 0) a = n.aimAng - 1.3;
  else if (n.swingT > 0) a = n.aimAng - 1.3 + 2.6 * (1 - n.swingT / 0.2);
  else if (n.foe && WEAPONS[n.weapon] && WEAPONS[n.weapon].ranged) a = n.aimAng || 0;
  else a = FACE_ANG[n.face] + 0.9;
  drawHuman(g, sx, sy, {
    face: n.face,
    phase: n.phase,
    moving: n.moving,
    look: n.look,
    flash: n.hurtT > 0,
    act: n,
    weapon: n.weapon,
    wAng: a,
    head: n.gear.head,
    body: n.gear.body,
  });
  const col = n.state === "hostile" ? "#e05a3a" : n.role === "bmguard" ? "#b08ad0" : "#e8c050";
  g.fillStyle = col;
  g.fillRect(sx - 1, sy - 28, 3, 2);
  if (n.hp < n.max) {
    g.fillStyle = "#000";
    g.fillRect(sx - 6, sy - 32, 12, 3);
    g.fillStyle = "#6ad06a";
    g.fillRect(sx - 5, sy - 31, Math.max(0, Math.round((10 * n.hp) / n.max)), 1);
  }
};
// map: safe houses, the black market (once you know), caravans
const _dmlC = drawMilitaryLabels;
drawMilitaryLabels = function (g, ox, oy, s) {
  _dmlC(g, ox, oy, s);
  const fs = 10;
  g.font = `${Math.round(fs * dpr)}px 'Pixelify Sans', monospace`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const tag = (x, y, txt, col) => {
    const tw = g.measureText(txt).width + 8 * dpr;
    [x, y] = mapSpot59(x, y, tw, fs * dpr * 1.5);
    g.fillStyle = "rgba(10,8,7,.82)";
    g.fillRect(x - tw / 2, y - fs * dpr * 0.75, tw, fs * dpr * 1.5);
    g.fillStyle = col;
    g.fillText(txt, x, y);
  };
  for (const S of SAFE)
    if (!S.trader.dead)
      tag(
        ox + (S.b.x + S.b.w / 2) * s,
        oy + (S.b.y + S.b.h) * s + 8 * dpr,
        s > 1.2 * dpr ? "⌂ Safe house" : "⌂",
        "#e8c050",
      );
  if (BM && bmKnown)
    tag(ox + (BM.b.x + BM.b.w / 2) * s, oy + (BM.b.y + BM.b.h / 2) * s, "$ Black Market", "#c8a0f0");
  for (const cv of CARAVANS)
    if (!cv.members[0].dead)
      tag(
        ox + (cv.ax / T) * s,
        oy + (cv.ay / T) * s,
        s > 1.2 * dpr ? "◆ " + cv.name : "◆",
        cv.hostile ? "#ff6a5a" : "#f0d890",
      );
};
// proximity reveals the black market
const _lifeTickC = lifeTick;
lifeTick = function (dt) {
  _lifeTickC(dt);
  if (
    BM &&
    !bmKnown &&
    Math.hypot((BM.b.x + BM.b.w / 2) * T - player.x, (BM.b.y + BM.b.h / 2) * T - player.y) < 16 * T
  ) {
    bmKnown = true;
    toast("A guarded warehouse — the black market. Marked on your map.");
  }
};
// Dead Arise: the hospital pharmacy cabinets may hold the cure
const _finishSearchC = finishSearch;
finishSearch = function (o) {
  _finishSearchC(o);
  if (!o || o.container !== "medsafe" || typeof TDA === "undefined" || !TDA) return;
  if (o.serumDay !== undefined && day - o.serumDay < 3) return;
  o.serumDay = day;
  if (Math.random() < 0.45) {
    const left = addItem("serum", 1);
    if (left) dropToGround([{ id: "serum", qty: 1 }]);
    toast("Behind the pills: a sealed vial. Antiviral Serum!");
  }
};

// ---------------- world hook, saves ----------------
const _placePeopleC = placePeople;
placePeople = function () {
  _placePeopleC();
  CGRID = null;
  setupBlackMarket();
  setupSafeHouses();
  setupCaravans();
};
const _serializeC = serialize;
serialize = function () {
  const s = _serializeC();
  s.bm = bmKnown;
  s.cv = CARAVANS.map((cv) => [Math.round(cv.ax), Math.round(cv.ay), cv.leg, Math.round(cv.wait)]);
  return s;
};
const _applySaveC = applySave;
applySave = function (s) {
  bmKnown = false;
  _applySaveC(s);
  bmKnown = !!s.bm;
  (s.cv || []).forEach((r, i) => {
    const cv = CARAVANS[i];
    if (!cv) return;
    [cv.ax, cv.ay, cv.leg, cv.wait] = r;
    cv.path = null;
    cv.near = false;
  });
  // saves from before v1.7 had traders out on the sidewalk: put them back in their safe house
  for (const S of SAFE)
    for (const m of [S.trader, ...S.guards]) {
      if (m.safeX === undefined) continue;
      m.hx = m.safeX;
      m.hy = m.safeY;
      if (!insideSafe(m)) {
        m.x = m.safeX;
        m.y = m.safeY;
      }
    }
};
const _startGameC = startGame;
startGame = function () {
  bmKnown = false;
  _startGameC();
};
document.getElementById("btn-start").onclick = () => startGame();
