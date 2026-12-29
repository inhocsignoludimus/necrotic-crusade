"use strict";
// =====================================================================
// AFTER LIGHT v1.8 — the expanded island (chosen at New Game; the classic
// map stays exactly as it was, and so do classic saves).
//  · The island grows east by ~770 tiles: new towns built from new city
//    models (double avenues with tree-lined medians, plazas with fountains
//    and statues, a football stadium, open-air markets, parking lots, a
//    harbour with piers and boats, a farming village).
//  · A mountain range (rock you can't cross, scree you can) with a pass.
//  · Bunkers hidden in the forests — hatches lead down to underground
//    complexes with military loot (and whatever is still down there).
//  · Ravenmoor Castle on its own islet, reachable only over a bridge.
//  · Towns held by factions (Iron Covenant, Red Hand, the Ravenmoor Order):
//    walls, gates, watchtowers and guards who shoot on sight. In v1.9 they
//    become factions you can join.
// Loaded after trade.js.
// =====================================================================
TL.ROCK = 19;
TL.SCREE = 20;
TL.RAIL = 21;
MATS[9] = { face: "#4e5e44", line: "#3c4a34", cap: "#262c22", pat: "siding" };
MATS[10] = { face: "#6a3a30", line: "#522c24", cap: "#2c1e1a", pat: "siding" };
MATS[11] = { face: "#46586a", line: "#364452", cap: "#20262c", pat: "siding" };
BUILDING_NAMES.station = "Train Station";
BUILDING_NAMES.train = "Train Car";
let RDIR = null;
const CLASSIC_WORLD = window.WORLD;
let EXPANDED_WORLD = null,
  chosenMap = "x",
  HGT = null,
  BUNKERS = [],
  FAC_SITES = [];
const P2_DEF = { x0: 1100, y0: 1380, x1: 1770, y1: 1436 };
let P2 = P2_DEF;
function isExpanded() {
  return !!(window.WORLD && window.WORLD.expanded);
}
function expandedWorld() {
  if (!EXPANDED_WORLD) EXPANDED_WORLD = genExpanded(CLASSIC_WORLD);
  return EXPANDED_WORLD;
}
function useMap(m) {
  const want =
    m === "x"
      ? expandedWorld()
      : m === "s" && typeof island3World === "function"
        ? island3World()
        : m === "r" && typeof recifeWorld === "function"
          ? recifeWorld()
          : CLASSIC_WORLD;
  if (window.WORLD !== want) {
    window.WORLD = want;
    SW = null;
    spawnBase = null;
  }
}
const _scaledWorldX = scaledWorld;
scaledWorld = function (D) {
  const o = _scaledWorldX(D);
  for (const k of [
    "coastExtra",
    "mountains",
    "extra",
    "castle",
    "facSites",
    "expanded",
    "farmFields",
    "rails",
    "stations",
    "trains",
    "netStats",
    "hints",
    "p2",
    "mapId",
  ])
    if (D[k] !== undefined) o[k] = D[k];
  return o;
};

// ---------------- the generator (deterministic) ----------------
function makeKit(X, rr, pick, nid0) {
  const occ = [];
  const free = (x, y, w, h, m = 0) =>
    !occ.some((o) => x - m < o[0] + o[2] && x + w + m > o[0] && y - m < o[1] + o[3] && y + h + m > o[1]);
  const take = (x, y, w, h) => occ.push([x, y, w, h]);
  let nid = nid0;
  const ROOFS = {
    res: ["#4d3a3a", "#454a52", "#3c3f46", "#6a4a3a", "#5b3a2c", "#4a4a3a"],
    flat: ["#55585b", "#5a5c5e", "#4e5052", "#605a50"],
  };
  const MAT = {
    house_s: [0, 1, 2, 3, 4],
    house_m: [0, 1, 2, 3, 4],
    apartment: [0, 1, 5],
    shop: [0, 1, 4, 5],
    conv: [4, 5],
    supermarket: [5, 7],
    hospital: [7],
    police: [5, 7],
    firestation: [0, 5],
    clinic: [7, 4],
    gunstore: [5],
    office: [5, 7],
    mall: [7],
    church: [6],
    warehouse: [5, 7],
    mansion: [6],
  };
  const B = (t, x, y, w, h, door, o = {}) => {
    const b = {
      id: nid++,
      t,
      x,
      y,
      w,
      h,
      doors: [door],
      mat: o.mat ?? pick(MAT[t] || [5]),
      roof:
        o.roof ||
        (t === "house_s" || t === "house_m" || t === "church" || t === "mansion"
          ? pick(ROOFS.res)
          : pick(ROOFS.flat)),
      ...(o.extra || {}),
    };
    X.buildings.push(b);
    return b;
  };
  const road = (k, x, y, w, h) => X.roads.push({ k, x, y, w, h });
  const lot = (k, x, y, w, h) => X.lots.push({ k, x, y, w, h });
  const walk = (x, y, w, h) => X.walks.push({ x, y, w, h });
  const prop = (t, x, y, o = {}) => X.props.push({ t, x, y, ...o });
  const ext = (o) => X.extra.push(o);
  const SHOPS = ["diner", "bank", "hardware", "books", "clothes", "pharmacy", "bar"];
  // building pickers: [type,w,h,extra]
  const pRes = (room, depth) => {
    const r = rr();
    if (room >= 12 && depth >= 8 && r < 0.5) return ["house_m", 12, Math.min(9, depth)];
    if (room >= 8 && depth >= 7) return ["house_s", 8, Math.min(8, depth)];
    return null;
  };
  const pApt = (room, depth) =>
    room >= 13 && depth >= 11 ? ["apartment", 13, Math.min(14, depth)] : pRes(room, depth);
  const pCom = (room, depth) => {
    const r = rr();
    if (room >= 10 && depth >= 9 && r < 0.18) return ["conv", 10, 9, { sign: "24/7" }];
    if (room >= 12 && depth >= 10 && r < 0.26) return ["gunstore", 12, 10, { sign: "GUNS" }];
    if (room >= 15 && depth >= 10 && r < 0.36) return ["office", 15, 10];
    if (room >= 8 && depth >= 8) {
      const k = pick(SHOPS);
      return ["shop", 8, Math.min(10, depth), { kind: k }];
    }
    return null;
  };
  const rowBuild = (ix, iy, iw, ih, side, picker, depth) => {
    let x = ix + (rr() < 0.5 ? 0 : 1);
    while (true) {
      const room = ix + iw - x;
      const p = picker(room, depth);
      if (!p) break;
      const [t, w, h, ex] = p;
      if (w > room) break;
      const y = side === "top" ? iy : iy + ih - h;
      const dx = x + 1 + Math.floor(rr() * (w - 2));
      B(t, x, y, w, h, [dx, side === "top" ? y : y + h - 1], { extra: ex });
      x += w + 1 + (rr() < 0.35 ? 1 : 0);
    }
  };
  // ---- blocks ----
  const fillBlock = (type, X0, Y0, BW, BH, town) => {
    walk(X0, Y0, BW, 1);
    walk(X0, Y0 + BH - 1, BW, 1);
    walk(X0, Y0, 1, BH);
    walk(X0 + BW - 1, Y0, 1, BH);
    const ix = X0 + 1,
      iy = Y0 + 1,
      iw = BW - 2,
      ih = BH - 2,
      depth = Math.floor((ih - 1) / 2);
    const trees = (n) => {
      for (let k = 0; k < n; k++)
        prop(
          "tree",
          ix + 2 + Math.floor(rr() * (iw - 4)),
          iy + depth + Math.floor(rr() * Math.max(1, ih - 2 * depth)),
        );
    };
    switch (type) {
      case "res":
        rowBuild(ix, iy, iw, ih, "top", pRes, Math.min(9, depth));
        rowBuild(ix, iy, iw, ih, "bottom", pRes, Math.min(9, depth));
        trees(3);
        break;
      case "apts":
        rowBuild(ix, iy, iw, ih, "top", pApt, depth);
        rowBuild(ix, iy, iw, ih, "bottom", pRes, Math.min(9, depth));
        break;
      case "com":
        rowBuild(ix, iy, iw, ih, "top", pCom, Math.min(10, depth));
        rowBuild(ix, iy, iw, ih, "bottom", pCom, Math.min(10, depth));
        prop("dumpster", ix + Math.floor(iw / 2), iy + Math.floor(ih / 2));
        break;
      case "civic": {
        const opts = town.civic.shift() || [];
        let x = ix;
        for (const [t, w, h, ex] of opts) {
          if (x + w > ix + iw || h > ih) continue;
          const y = iy;
          B(t, x, y, w, h, [x + Math.floor(w / 2), y], { extra: ex });
          x += w + 2;
        }
        if (x < ix + iw - 6) lot("parking", x, iy + ih - 8, ix + iw - x - 1, 7);
        break;
      }
      case "plaza": {
        lot("park", ix, iy, iw, ih);
        const cx = ix + Math.floor(iw / 2),
          cy = iy + Math.floor(ih / 2);
        lot("conc", cx - 1, iy, 2, ih);
        lot("conc", ix, cy - 1, iw, 2);
        lot("conc", cx - 4, cy - 4, 8, 8);
        prop("fountain", cx - 1, cy - 1);
        for (const [bx, by] of [
          [cx - 4, cy - 6],
          [cx + 2, cy - 6],
          [cx - 4, cy + 5],
          [cx + 2, cy + 5],
          [cx - 8, cy - 3],
          [cx + 6, cy + 2],
        ])
          prop("bench", bx, by);
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2;
          prop(
            "tree",
            Math.round(cx + Math.cos(a) * (iw / 2 - 3)),
            Math.round(cy + Math.sin(a) * (ih / 2 - 3)),
          );
        }
        ext({ type: "statue", x: cx - 1, y: iy + 2, w: 2, h: 2, solid: true });
        ext({ type: "statue", x: cx - 1, y: iy + ih - 4, w: 2, h: 2, solid: true, v: 1 });
        break;
      }
      case "stadium": {
        lot("park", ix, iy, iw, ih);
        const pw = Math.min(28, iw - 6) | 0,
          ph = Math.min(16, ih - 6) | 0,
          px = ix + Math.floor((iw - pw) / 2),
          py = iy + Math.floor((ih - ph) / 2);
        ext({ type: "pitch", x: px, y: py, w: pw, h: ph });
        ext({ type: "goal", x: px, y: py + Math.floor(ph / 2) - 1, w: 1, h: 3, solid: true });
        ext({ type: "goal", x: px + pw - 1, y: py + Math.floor(ph / 2) - 1, w: 1, h: 3, solid: true, v: 1 });
        for (let x = px; x < px + pw - 1; x += 3) {
          prop("bench", x, py - 2);
          prop("bench", x, py + ph + 1);
        }
        for (const [lx, ly] of [
          [px - 2, py - 2],
          [px + pw + 1, py - 2],
          [px - 2, py + ph + 1],
          [px + pw + 1, py + ph + 1],
        ])
          ext({ type: "lamp", x: lx, y: ly, solid: true });
        break;
      }
      case "market": {
        lot("conc", ix, iy, iw, ih);
        for (let y = iy + 2; y < iy + ih - 2; y += 4)
          for (let x = ix + 2; x < ix + iw - 2; x += 4) ext({ type: "stall", x, y, solid: true });
        for (let k = 0; k < 5; k++)
          prop("crate", ix + 1 + Math.floor(rr() * (iw - 2)), iy + 1 + Math.floor(rr() * (ih - 2)));
        prop("trash", ix, iy);
        break;
      }
      case "parking": {
        lot("parking", ix, iy, iw, ih);
        for (let k = 0; k < 6; k++) {
          const x = ix + 1 + 3 * Math.floor((rr() * (iw - 3)) / 3),
            y = iy + ih - 3 - Math.floor(rr() * 3) * 5;
          if (y > iy) X.cars.push({ x, y, v: 1, c: pick(VCOLS) });
        }
        break;
      }
      case "church": {
        const w = 12,
          h = Math.min(16, ih - 1);
        const x = ix + Math.floor((iw - w) / 2);
        B("church", x, iy, w, h, X.mapId === "x" ? [x+6, iy+h-1] : [x+5, iy], { extra: { sign: "+" } });
        lot("park", ix, iy + h + 1, iw, ih - h - 1);
        trees(2);
        break;
      }
      case "park": {
        lot("park", ix, iy, iw, ih);
        for (let k = 0; k < 12; k++)
          prop("tree", ix + 1 + Math.floor(rr() * (iw - 2)), iy + 1 + Math.floor(rr() * (ih - 2)));
        X.pools.push({ x: ix + Math.floor(iw / 2) - 3, y: iy + Math.floor(ih / 2) - 2, w: 7, h: 5 });
        prop("bench", ix + 2, iy + 2);
        prop("bench", ix + iw - 4, iy + ih - 3);
        break;
      }
      case "gas": {
        lot("conc", ix, iy, iw, ih);
        const kx = ix + Math.floor((iw - 8) / 2);
        B("kiosk", kx, iy, 8, 7, [kx + 3, iy + 6], { extra: { sign: "GAS" } });
        for (let x = ix + 3; x < ix + iw - 3; x += 4) {
          prop("pump", x, iy + 10);
        }
        prop("trash", ix + 1, iy + ih - 2);
        if (ih > 14) lot("parking", ix, iy + 13, iw, ih - 13);
        break;
      }
      case "factory": {
        lot("conc", ix, iy, iw, ih);
        const w = Math.min(24, iw - 2),
          h = Math.min(12, ih - 6);
        B("warehouse", ix + 1, iy + 1, w, h, [ix + 1 + Math.floor(w / 2), iy + h], {
          extra: { metal: true, sign: "FACTORY" },
        });
        for (let k = 0; k < 4; k++)
          prop(
            k % 2 ? "barrel" : "crate",
            ix + 2 + Math.floor(rr() * (iw - 4)),
            iy + h + 3 + Math.floor(rr() * Math.max(1, ih - h - 5)),
          );
        break;
      }
      case "yard": {
        lot("conc", ix, iy, iw, ih);
        rowBuild(
          ix,
          iy,
          iw,
          ih,
          "top",
          (room, d) =>
            room >= 16 ? ["warehouse", 16, Math.min(9, d), { metal: true, sign: "STORAGE" }] : null,
          depth,
        );
        for (let k = 0; k < 6; k++)
          prop("container", ix + 2 + Math.floor(rr() * (iw - 5)), iy + ih - 3 - Math.floor(rr() * 3), {
            c: pick(["#7a3a2a", "#2a4a6a", "#4a6a3a", "#8a7a3a"]),
          });
        break;
      }
    }
  };
  // ---- towns ----
  const genTown = (s) => {
    const { name, kind, x0, y0, cols, rows, bw, bh } = s,
      AV = 11;
    const vW = [],
      hW = [];
    for (let c = 0; c <= cols; c++) vW.push(s.avCol === c ? AV : 4);
    for (let r = 0; r <= rows; r++) hW.push(s.avRow === r ? AV : 4);
    const bx = [],
      by = [];
    let x = x0;
    for (let c = 0; c < cols; c++) {
      x += vW[c];
      bx.push(x);
      x += bw;
    }
    const x1 = x + vW[cols];
    let y = y0;
    for (let r = 0; r < rows; r++) {
      y += hW[r];
      by.push(y);
      y += bh;
    }
    const y1 = y + hW[rows];
    const reg = { name, kind, x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    if (s.fac) reg.fac = s.fac;
    X.regions.push(reg);
    take(x0 - 3, y0 - 3, x1 - x0 + 6, y1 - y0 + 6);
    const hRows = [];
    {
      let yy = y0;
      for (let r = 0; r <= rows; r++) {
        hRows.push([yy, hW[r]]);
        yy += hW[r] + (r < rows ? bh : 0);
      }
    }
    const vCols = [];
    {
      let xx = x0;
      for (let c = 0; c <= cols; c++) {
        vCols.push([xx, vW[c]]);
        xx += vW[c] + (c < cols ? bw : 0);
      }
    }
    const dual = (vert, p, L0, L) => {
      if (vert) {
        road("avenue", p, L0, 4, L);
        lot("park", p + 4, L0, 3, L);
        road("avenue", p + 7, L0, 4, L);
        for (let t = L0 + 3; t < L0 + L - 2; t += 3)
          if (!hRows.some(([yy, w]) => t >= yy - 1 && t < yy + w + 1)) prop("tree", p + 5, t);
      } else {
        road("avenue", L0, p, L, 4);
        lot("park", L0, p + 4, L, 3);
        road("avenue", L0, p + 7, L, 4);
        for (let t = L0 + 3; t < L0 + L - 2; t += 3)
          if (!vCols.some(([xx, w]) => t >= xx - 1 && t < xx + w + 1)) prop("tree", t, p + 5);
      }
    };
    vCols.forEach(([xx, w]) => {
      if (w === AV) dual(true, xx, y0, y1 - y0);
      else road("street", xx, y0, 4, y1 - y0);
    });
    hRows.forEach(([yy, w]) => {
      if (w === AV) dual(false, yy, x0, x1 - x0);
      else road("street", x0, yy, x1 - x0, 4);
    });
    s.civic = (s.civic || []).slice();
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const t = s.plan(c, r);
        fillBlock(t, bx[c], by[r], bw, bh, s);
      }
    // a few parked cars on the streets
    for (let k = 0; k < cols * rows * 2; k++) {
      const [yy] = hRows[Math.floor(rr() * hRows.length)];
      const xx = x0 + 4 + Math.floor(rr() * (x1 - x0 - 8));
      if (!vCols.some(([vx, w]) => xx + 3 > vx && xx < vx + w))
        X.cars.push({ x: xx, y: yy + (rr() < 0.5 ? 0 : 2), v: 0, c: pick(VCOLS) });
    }
    return { reg, x0, y0, x1, y1, hRows, vCols };
  };
  const wallTown = (T) => {
    const g = 4,
      x0 = T.x0 - g,
      y0 = T.y0 - g,
      x1 = T.x1 + g,
      y1 = T.y1 + g;
    const gy = T.hRows[Math.floor(T.hRows.length / 2)][0] + 2,
      gx = T.vCols[Math.floor(T.vCols.length / 2)][0] + 2;
    const isRoad = (x, y) =>
      ((x === x0 || x === x1) && Math.abs(y - gy) <= 5) ||
      ((y === y0 || y === y1) && Math.abs(x - gx) <= 5) ||
      X.roads.some((r) => x >= r.x - 1 && x < r.x + r.w + 1 && y >= r.y - 1 && y < r.y + r.h + 1);
    const seg = (x, y, w, h) => {
      let run = null;
      const flush = () => {
        if (run) X.walls.push(run);
        run = null;
      };
      if (w > 1) {
        for (let xx = x; xx < x + w; xx++) {
          if (isRoad(xx, y)) {
            flush();
            continue;
          }
          if (!run) run = { x: xx, y, w: 0, h: 1 };
          run.w++;
        }
      } else {
        for (let yy = y; yy < y + h; yy++) {
          if (isRoad(x, yy)) {
            flush();
            continue;
          }
          if (!run) run = { x, y: yy, w: 1, h: 0 };
          run.h++;
        }
      }
      flush();
    };
    seg(x0, y0, x1 - x0, 1);
    seg(x0, y1, x1 - x0 + 1, 1);
    seg(x0, y0, 1, y1 - y0);
    seg(x1, y0, 1, y1 - y0);
    for (const [tx, ty] of [
      [x0 + 2, y0 + 2],
      [x1 - 3, y0 + 2],
      [x0 + 2, y1 - 3],
      [x1 - 3, y1 - 3],
    ])
      ext({ type: "tower", x: tx, y: ty, w: 2, h: 2, solid: true });
    for (const r of X.roads) {
      for (const [ex, ey] of [
        [r.x, r.y],
        [r.x + r.w - 1, r.y + r.h - 1],
      ]) {
        if ((Math.abs(ex - x0) < 3 || Math.abs(ex - x1) < 3) && ey >= y0 && ey <= y1) {
          ext({ type: "sandbag", x: ex < T.x0 ? x0 + 2 : x1 - 3, y: ey - 3, w: 2, solid: true });
        }
      }
    }
    return { x0, y0, x1, y1 };
  };
  return { occ, free, take, B, road, lot, walk, prop, ext, fillBlock, genTown, wallTown, nextId: () => nid };
}

function genExpanded(D) {
  const rr = mulberry32(18018),
    R = (a, b) => a + Math.floor(rr() * (b - a + 1)),
    pick = (a) => a[Math.floor(rr() * a.length)];
  const X = { ...D, W: 1792, expanded: true, mapId: "x" };
  for (const k of [
    "regions",
    "roads",
    "walks",
    "lots",
    "lakes",
    "forests",
    "buildings",
    "fences",
    "walls",
    "pools",
    "props",
    "cars",
    "boats",
  ])
    X[k] = (D[k] || []).map((o) => ({ ...o }));
  X.extra = [];
  X.facSites = [];
  X.farmFields = [];
  // river now runs on east to the new coast
  X.river = {
    w: D.river.w,
    pts: D.river.pts.concat([
      [1090, 756],
      [1160, 744],
      [1240, 768],
      [1320, 796],
      [1400, 786],
      [1480, 806],
      [1560, 798],
      [1640, 812],
      [1792, 822],
    ]),
  };
  // the new land
  const eastX = (y) =>
    1690 + 26 * Math.sin(y * 0.011) + 12 * Math.sin(y * 0.031 + 1) - 74 * Math.exp(-(((y - 915) / 40) ** 2));
  const topY = (x) => 60 + 20 * Math.sin(x * 0.013) + 9 * Math.sin(x * 0.041);
  const botY = (x) => 1344 + 7 * Math.sin(x * 0.02);
  const land = [];
  for (let x = 975; x <= 1680; x += 20) land.push([x, topY(x)]);
  for (let y = Math.round(topY(1700)); y <= 1340; y += 14) land.push([eastX(y), y]);
  for (let x = 1680; x >= 975; x -= 20) land.push([x, botY(x)]);
  const icx = Math.round(eastX(1190)) + 40,
    icy = 1190,
    isle = [];
  for (let a = 0; a < 24; a++) {
    const t = (a / 24) * Math.PI * 2,
      r = 27 + 3 * Math.sin(a * 1.7);
    isle.push([icx + Math.cos(t) * r, icy + Math.sin(t) * r * 0.92]);
  }
  X.coastExtra = [land, isle];
  const K = makeKit(X, rr, pick, Math.max(...D.buildings.map((b) => b.id)) + 1);
  const { free, take, B, road, lot, walk, prop, ext, genTown, wallTown } = K;
  // hwy spine through the new land, plus links back west
  const HX = 1040;
  road("hwy", HX, 110, 4, 1215);
  const blocked = (x0, y0, w, h) =>
    D.buildings.some(
      (b) => x0 < b.x + b.w + 1 && x0 + w > b.x - 1 && y0 < b.y + b.h + 1 && y0 + h > b.y - 1,
    ) ||
    D.regions.some(
      (r) => r.kind === "condo" && x0 < r.x + r.w && x0 + w > r.x && y0 < r.y + r.h && y0 + h > r.y,
    ) ||
    D.lakes.some(
      (l) => x0 < l.x + l.rx + 2 && x0 + w > l.x - l.rx - 2 && y0 < l.y + l.ry + 2 && y0 + h > l.y - l.ry - 2,
    ) ||
    D.walls.some((q) => x0 < q.x + q.w && x0 + w > q.x && y0 < q.y + q.h && y0 + h > q.y) ||
    D.fences.some((q) => x0 < q.x + q.w && x0 + w > q.x && y0 < q.y + q.h && y0 + h > q.y);
  const linkWest = (yc) => {
    // find a clear row from the old road network to the new highway
    for (let dy = 0; dy <= 70; dy += 2)
      for (const sg of [1, -1]) {
        const y = yc + dy * sg;
        let edge = -1;
        for (const r of D.roads) {
          if (r.y <= y && r.y + r.h >= y + 4 && r.x + r.w < HX && r.x + r.w > edge) edge = r.x + r.w;
        }
        if (edge < 700) continue;
        if (blocked(edge, y, HX - edge, 4)) continue;
        road("hwy", edge - 1, y, HX - edge + 5, 4);
        return y;
      }
    return null;
  };
  linkWest(230);
  linkWest(650);
  linkWest(1100);
  const spur = (y, x2, k = "road") => road(k, HX + 4, y, x2 - HX - 4, k === "road" ? 3 : 4);
  // 1) Kingsbridge — city: boulevard, central plaza, stadium, civic block
  const KB = genTown({
    name: "Kingsbridge",
    kind: "city",
    x0: 1100,
    y0: 470,
    cols: 5,
    rows: 3,
    bw: 38,
    bh: 26,
    avCol: 3,
    avRow: null,
    civic: [
      [["hospital", 26, 14, { sign: "HOSPITAL" }]],
      [
        ["police", 12, 10, { sign: "POLICE" }],
        ["firestation", 22, 14, { sign: "FIRE" }],
      ],
      [
        ["clinic", 13, 10, { sign: "CLINIC" }],
        ["supermarket", 16, 10, { sign: "MARKET" }],
      ],
    ],
    plan: (c, r) =>
      ({
        "2,1": "plaza",
        "1,1": "church",
        "4,1": "stadium",
        "0,0": "civic",
        "4,0": "civic",
        "4,2": "civic",
        "2,0": "com",
        "3,0": "com",
        "2,2": "com",
        "3,1": "market",
        "1,0": "apts",
        "0,1": "apts",
        "3,2": "apts",
        "1,2": "park",
        "0,2": "res",
      })[c + "," + r] || "res",
  });
  spur(KB.hRows[1][0], 1100, "hwy");
  // 2) Saltmarsh — harbour town on the bay
  const smY = 860,
    smX0 = Math.round(eastX(915)) - 150;
  const SM = genTown({
    name: "Saltmarsh",
    kind: "town",
    x0: smX0,
    y0: smY,
    cols: 4,
    rows: 3,
    bw: 28,
    bh: 20,
    avRow: null,
    avCol: null,
    civic: [
      [
        ["clinic", 13, 10, { sign: "CLINIC" }],
        ["conv", 10, 9, { sign: "24/7" }],
      ],
    ],
    plan: (c, r) =>
      ({
        "3,0": "yard",
        "0,1": "church",
        "3,1": "yard",
        "3,2": "yard",
        "1,1": "plaza",
        "0,0": "com",
        "1,0": "com",
        "2,0": "civic",
        "2,1": "market",
        "0,2": "park",
      })[c + "," + r] || "res",
  });
  spur(SM.hRows[1][0], SM.x0, "hwy");
  // harbour: piers into the bay with boats, a waterfront quay
  {
    const qx = SM.x1;
    for (let y = SM.y0 + 4; y < SM.y1 - 4; y++) {
      const ex = Math.floor(eastX(y));
      if (ex > qx) lot("conc", qx, y, ex - qx + 1, 1);
    }
    for (let k = 0; k < 4; k++) {
      const py = SM.y0 + 8 + k * 13,
        ex = Math.floor(eastX(py));
      lot("pier", ex - 1, py, 22, 3);
      X.boats.push({ x: ex + 6, y: py + 4 });
      if (k % 2) X.boats.push({ x: ex + 14, y: py - 3 });
    }
    B("warehouse", SM.x1 + 2, SM.y0 + 2, 16, 8, [SM.x1 + 9, SM.y0 + 9], {
      extra: { metal: true, sign: "PORT" },
    });
  }
  // 3) Elmstead — farming village
  const EL = genTown({
    name: "Elmstead",
    kind: "town",
    x0: 1110,
    y0: 150,
    cols: 3,
    rows: 2,
    bw: 26,
    bh: 20,
    plan: (c, r) => ({ "0,1": "church", "1,0": "plaza", "2,1": "com" })[c + "," + r] || "res",
  });
  spur(EL.hRows[1][0], 1110);
  for (let k = 0; k < 6; k++) {
    const fx = EL.x1 + 6 + (k % 3) * 30,
      fy = EL.y0 + (k > 2 ? 40 : 0);
    if (fx + 26 > 1330) continue;
    lot("field", fx, fy, 26, 32);
    X.farmFields.push([fx, fy]);
    take(fx, fy, 26, 32);
  }
  B("warehouse", EL.x1 + 6, EL.y0 + 76, 16, 8, [EL.x1 + 13, EL.y0 + 76], { extra: { barn: true } });
  B("house_m", EL.x1 + 26, EL.y0 + 76, 12, 9, [EL.x1 + 30, EL.y0 + 76]);
  road("road", EL.x1, EL.hRows[1][0], 60, 3);
  // 4) Highcrest — mountain town held by the Iron Covenant
  const HC = genTown({
    name: "Highcrest",
    kind: "fortress",
    fac: "Iron Covenant",
    x0: 1440,
    y0: 230,
    cols: 3,
    rows: 2,
    bw: 26,
    bh: 20,
    plan: (c, r) => ({ "1,0": "market", "1,1": "civic" })[c + "," + r] || "res",
    civic: [
      [
        ["police", 12, 10, { sign: "POLICE" }],
        ["gunstore", 12, 10, { sign: "GUNS" }],
      ],
    ],
  });
  road("road", HX + 4, HC.hRows[1][0], HC.x0 - HX - 4, 3);
  // 5) Redwater — held by the Red Hand
  const RW = genTown({
    name: "Redwater",
    kind: "fortress",
    fac: "Red Hand",
    x0: 1100,
    y0: 990,
    cols: 4,
    rows: 2,
    bw: 28,
    bh: 22,
    plan: (c, r) => ({ "1,0": "plaza", "2,1": "yard", "3,0": "com" })[c + "," + r] || "res",
  });
  spur(RW.hRows[1][0], 1100);
  // walls around faction towns, open where roads go through
  const hcW = wallTown(HC),
    rwW = wallTown(RW);
  X.facSites.push({
    fac: "Iron Covenant",
    name: "Highcrest",
    camps: [
      [HC.x0 + (HC.x1 - HC.x0) / 2, HC.y0 + (HC.y1 - HC.y0) / 2, 10],
      [HC.x0 + 6, HC.hRows[1][0], 4],
    ],
  });
  X.facSites.push({
    fac: "Red Hand",
    name: "Redwater",
    camps: [
      [RW.x0 + (RW.x1 - RW.x0) / 2, RW.y0 + (RW.y1 - RW.y0) / 2, 10],
      [RW.x0 + 6, RW.hRows[1][0], 4],
    ],
  });
  // 6) Ravenmoor Castle on its islet, over the bridge
  {
    const bx0 = Math.floor(eastX(icy)) - 26,
      bridgeY = icy - 2,
      ix0 = Math.round(icx - 27);
    road("road", HX + 4, bridgeY, bx0 - HX - 4, 3);
    road("road", bx0, bridgeY, ix0 - bx0 + 4, 3);
    const cx = icx,
      cy = icy,
      hw = 17,
      hh = 14,
      L = cx - hw,
      T = cy - hh,
      Rr = cx + hw,
      Bt = cy + hh;
    const gate = (x, y) => y >= bridgeY - 1 && y <= bridgeY + 3 && x === L;
    for (let x = L; x <= Rr; x++) {
      X.walls.push({ x, y: T, w: 1, h: 1 });
      X.walls.push({ x, y: Bt, w: 1, h: 1 });
    }
    for (let y = T; y <= Bt; y++) {
      if (!gate(L, y)) X.walls.push({ x: L, y, w: 1, h: 1 });
      X.walls.push({ x: Rr, y, w: 1, h: 1 });
    }
    for (const [tx, ty] of [
      [L - 1, T - 1],
      [Rr - 2, T - 1],
      [L - 1, Bt - 2],
      [Rr - 2, Bt - 2],
    ])
      X.walls.push({ x: tx, y: ty, w: 4, h: 4 });
    X.walls.push({ x: L - 3, y: bridgeY - 4, w: 3, h: 3 });
    X.walls.push({ x: L - 3, y: bridgeY + 4, w: 3, h: 3 });
    const keep = B("mansion", cx - 2, T + 3, 14, 10, [cx + 4, T + 12], { mat: 6, roof: "#34343c" });
    B("warehouse", L + 3, Bt - 10, 14, 8, [L + 9, Bt - 10], {
      mat: 6,
      roof: "#4a3e34",
      extra: { barn: true },
    });
    for (let k = 0; k < 4; k++) ext({ type: "stall", x: L + 4 + k * 3, y: T + 4, solid: true });
    ext({ type: "well", x: cx - 6, y: cy + 2, w: 2, h: 2, solid: true });
    for (let k = 0; k < 6; k++)
      prop(
        k % 2 ? "barrel" : "crate",
        L + 3 + Math.floor(rr() * (hw * 2 - 6)),
        cy + 4 + Math.floor(rr() * (hh - 6)),
      );
    X.regions.push({
      name: "Ravenmoor Castle",
      kind: "fortress",
      fac: "Ravenmoor Order",
      x: L - 4,
      y: T - 4,
      w: hw * 2 + 9,
      h: hh * 2 + 9,
    });
    X.castle = { cx, cy, L, T, R: Rr, B: Bt, icx, icy, bridgeY, isle };
    X.facSites.push({
      fac: "Ravenmoor Order",
      name: "Ravenmoor Castle",
      camps: [
        [cx, cy, 10],
        [L - 6, bridgeY, 4],
      ],
    });
    take(icx - 35, icy - 35, 70, 70);
  }
  // 6) more towns: Ashgrove (market square + church), Fairview (suburb with a park and a pond)
  const AG = genTown({
    name: "Ashgrove",
    kind: "town",
    x0: 1390,
    y0: 500,
    cols: 3,
    rows: 3,
    bw: 26,
    bh: 20,
    avRow: 1,
    plan: (c, r) =>
      ({ "1,1": "market", "1,0": "church", "0,1": "com", "2,1": "com", "1,2": "park" })[c + "," + r] || "res",
  });
  road("road", KB.x1, KB.hRows[1][0], AG.x0 - KB.x1, 3);
  const FV = genTown({
    name: "Fairview",
    kind: "town",
    x0: 1340,
    y0: 1070,
    cols: 3,
    rows: 2,
    bw: 30,
    bh: 22,
    plan: (c, r) => ({ "0,1": "church", "1,0": "park", "2,1": "com", "0,0": "apts" })[c + "," + r] || "res",
  });
  road("road", HX + 4, FV.hRows[1][0], FV.x0 - HX - 4, 3);
  // gas stations and farms along the highway
  for (const gy of [360, 840, 1270]) {
    const x = HX + 9;
    lot("conc", x - 2, gy - 2, 16, 13);
    B("kiosk", x + 4, gy, 8, 7, [x + 7, gy + 6], { extra: { sign: "GAS" } });
    prop("pump", x, gy + 9);
    prop("pump", x + 3, gy + 9);
    prop("trash", x + 13, gy + 9);
    take(x - 3, gy - 3, 18, 15);
  }
  for (let k = 0, a = 0; k < 6 && a < 200; a++) {
    const fx = R(1080, 1560),
      fy = R(320, 1300);
    if (Math.abs(fy - 790) < 40) continue;
    if (!free(fx - 4, fy - 4, 44, 40, 6)) continue;
    if (fx + 44 > eastX(fy) - 8) continue;
    take(fx - 4, fy - 4, 44, 40);
    B("house_m", fx, fy, 12, 9, [fx + 5, fy + 8]);
    B("warehouse", fx + 16, fy, 16, 8, [fx + 23, fy + 7], { extra: { barn: true } });
    lot("field", fx, fy + 12, 32, 22);
    X.farmFields.push([fx, fy + 12]);
    for (let t = 0; t < 4; t++) prop("tree", fx - 2, fy + 2 + t * 3);
    k++;
  }
  // mountains (carved into the map at build time)
  X.mountains = [
    {
      x: 1560,
      y: 250,
      rx: 215,
      ry: 175,
      seed: 7,
      keep: [[HC.x0 - 6, HC.y0 - 6, HC.x1 - HC.x0 + 12, HC.y1 - HC.y0 + 12]],
    },
    { x: 1420, y: 1270, rx: 110, ry: 60, seed: 11, keep: [] },
  ];
  take(1345, 75, 430, 350);
  // lakes and forests on the new land
  for (const L of [
    { x: 1330, y: 420, rx: 24, ry: 14 },
    { x: 1620, y: 1060, rx: 20, ry: 13 },
    { x: 1520, y: 620, rx: 16, ry: 11 },
  ])
    if (free(L.x - L.rx, L.y - L.ry, L.rx * 2, L.ry * 2, 6)) {
      X.lakes.push(L);
      take(L.x - L.rx, L.y - L.ry, L.rx * 2, L.ry * 2);
    }
  let nf = 0;
  for (let a = 0; a < 600 && nf < 34; a++) {
    const x = R(1070, 1680),
      y = R(110, 1320),
      rx = R(10, 30),
      ry = R(9, 24);
    if (x + rx > eastX(y) - 6) continue;
    if (Math.abs(y - 790) < rx + 30) continue;
    if (!free(x - rx, y - ry, rx * 2, ry * 2, 4)) continue;
    if (
      X.roads.some(
        (r) => r.k === "hwy" && x - rx < r.x + r.w && x + rx > r.x && y - ry < r.y + r.h && y + ry > r.y,
      )
    )
      continue;
    X.forests.push({ x, y, rx, ry, d: +(0.14 + rr() * 0.14).toFixed(2) });
    nf++;
  }
  genNetwork(X, rr, pick, B, lot, prop, ext);
  return X;
}

// ---------------- v1.8.1: road network + railways (expanded map) ----------------
// Everything is planned on a 4x4-tile grid with A* (turns cost extra, so roads and
// tracks run in long straight stretches), over a raster of what's already on the map.
function genNetwork(X, rr, pick, B, lot, prop, ext) {
  const W_ = X.W,
    H_ = X.H,
    G = 4,
    CW = Math.ceil(W_ / G),
    CH_ = Math.ceil(H_ / G);
  const R = new Uint8Array(W_ * H_),
    REG = new Uint8Array(W_ * H_); // R: 0 open,1 hard,2 road,3 river,4 forest,5 soft,6 field,7 mountain,8 rail
  const I = (x, y) => y * W_ + x;
  const fillRect = (x, y, w, h, v, arr = R, only = null) => {
    for (let yy = Math.max(0, y); yy < Math.min(H_, y + h); yy++)
      for (let xx = Math.max(0, x); xx < Math.min(W_, x + w); xx++) {
        const i = I(xx, yy);
        if (only && !only(arr[i])) continue;
        arr[i] = v;
      }
  };
  const fillEll = (e, v, k = 1) => {
    for (let y = Math.max(0, Math.floor(e.y - e.ry * k)); y <= Math.min(H_ - 1, e.y + e.ry * k); y++)
      for (let x = Math.max(0, Math.floor(e.x - e.rx * k)); x <= Math.min(W_ - 1, e.x + e.rx * k); x++)
        if (((x - e.x) / e.rx) ** 2 + ((y - e.y) / e.ry) ** 2 < k * k) {
          const i = I(x, y);
          if (R[i] !== 1) R[i] = v;
        }
  };
  // land
  R.fill(1);
  for (const P of [X.coast, ...(X.coastExtra || [])])
    for (let y = 0; y < H_; y++) {
      const xs = [],
        yc = y + 0.5;
      for (let a = 0, b = P.length - 1; a < P.length; b = a++) {
        const [x1, y1] = P[a],
          [x2, y2] = P[b];
        if (y1 > yc !== y2 > yc) xs.push(x1 + ((yc - y1) * (x2 - x1)) / (y2 - y1));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (
          let x = Math.max(0, Math.ceil(xs[k] - 0.5));
          x <= Math.min(W_ - 1, Math.floor(xs[k + 1] - 0.5));
          x++
        )
          R[I(x, y)] = 0;
    }
  // keep away from the beach
  {
    const sea = R.slice();
    for (let y = 2; y < H_ - 2; y++)
      for (let x = 2; x < W_ - 2; x++) {
        const i = I(x, y);
        if (sea[i]) continue;
        if (sea[i - 2] || sea[i + 2] || sea[i - 2 * W_] || sea[i + 2 * W_]) R[i] = 1;
      }
  }
  for (const M of X.mountains || []) {
    if (!M.line) {
      fillEll(M, 7, 0.95);
      continue;
    }
    const P = M.line,
      wd = M.width;
    for (let s = 0; s + 1 < P.length; s++) {
      const [ax, ay] = P[s],
        [bx, by] = P[s + 1],
        L = Math.hypot(bx - ax, by - ay);
      for (let t = 0; t <= L; t += 6)
        fillEll({ x: ax + ((bx - ax) * t) / L, y: ay + ((by - ay) * t) / L, rx: wd * 0.8, ry: wd * 0.8 }, 7);
    }
  }
  for (const f of X.forests) fillEll(f, 4);
  for (const r of X.regions) {
    fillRect(r.x, r.y, r.w, r.h, 1, REG);
    if (r.kind === "condo" || r.kind === "fortress") fillRect(r.x, r.y, r.w, r.h, 1);
    else fillRect(r.x, r.y, r.w, r.h, 5, R, (v) => v !== 1);
  }
  {
    const rv = X.river,
      rad = (rv.w * 1.3) / 2 + 2;
    for (let s = 0; s < rv.pts.length - 1; s++) {
      const [x1, y1] = rv.pts[s],
        [x2, y2] = rv.pts[s + 1],
        L = Math.hypot(x2 - x1, y2 - y1);
      for (let t = 0; t <= L; t++) {
        const cx = x1 + ((x2 - x1) * t) / L,
          cy = y1 + ((y2 - y1) * t) / L;
        for (let y = Math.floor(cy - rad); y <= cy + rad; y++)
          for (let x = Math.floor(cx - rad); x <= cx + rad; x++)
            if (x >= 0 && y >= 0 && x < W_ && y < H_ && R[I(x, y)] !== 1 && Math.hypot(x - cx, y - cy) <= rad)
              R[I(x, y)] = 3;
      }
    }
  }
  for (const l of X.lakes) fillEll(l, 1, 1.15);
  for (const l of X.lots) {
    if (l.k === "field") fillRect(l.x, l.y, l.w, l.h, 6);
    else fillRect(l.x, l.y, l.w, l.h, 1);
  }
  for (const w of X.walks) fillRect(w.x, w.y, w.w, w.h, 5);
  for (const r of X.roads) fillRect(r.x, r.y, r.w, r.h, 2);
  for (const q of [...X.walls, ...X.fences, ...X.pools]) fillRect(q.x, q.y, q.w, q.h, 1);
  for (const b of X.buildings) {
    fillRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2, 5, R, (v) => v !== 1 && v !== 2);
    fillRect(b.x, b.y, b.w, b.h, 1);
  }
  for (const o of X.extra) fillRect(o.x, o.y, o.w || 1, o.h || 1, 1);
  if (X.castle) {
    const C = X.castle,
      rx = (C.rx || 36) + 4,
      ry = (C.ry || 36) + 4;
    fillRect(C.icx - rx, C.icy - ry, rx * 2, ry * 2, 1, R, (v) => v !== 2);
  }
  // ---- A* on the coarse grid ----
  const cellInfo = (cx, cy, mode) => {
    let hard = 0,
      road = 0,
      rail = 0,
      reg = 0,
      mx = 0,
      n = 0;
    for (let y = cy * G; y < cy * G + G; y++)
      for (let x = cx * G; x < cx * G + G; x++) {
        if (x >= W_ || y >= H_) {
          hard = 1;
          continue;
        }
        const v = R[I(x, y)];
        n++;
        if (v === 1) hard = 1;
        else if (v === 2) road++;
        else if (v === 8) rail++;
        else {
          const c =
            { 0: 0, 3: mode === "rail" ? 3.5 : 3, 4: 0.35, 5: 1.6, 6: 2, 7: mode === "rail" ? 3 : 2.5 }[v] ||
            0;
          if (c > mx) mx = c;
        }
        if (REG[I(x, y)]) reg = 1;
      }
    if (hard) return Infinity;
    if (mode === "road") {
      if (road === n) return 0.3;
      if (rail) mx = Math.max(mx, 1.2);
      return 1 + mx;
    }
    if (reg) return Infinity;
    if (rail === n) return 0.35;
    if (road) mx = Math.max(mx, 4);
    return 1 + mx;
  };
  const cost = { road: new Float32Array(CW * CH_), rail: new Float32Array(CW * CH_) };
  const recost = (x0, y0, x1, y1) => {
    for (let cy = Math.max(0, ((y0 / G) | 0) - 1); cy <= Math.min(CH_ - 1, ((y1 / G) | 0) + 1); cy++)
      for (let cx = Math.max(0, ((x0 / G) | 0) - 1); cx <= Math.min(CW - 1, ((x1 / G) | 0) + 1); cx++) {
        cost.road[cy * CW + cx] = cellInfo(cx, cy, "road");
        cost.rail[cy * CW + cx] = cellInfo(cx, cy, "rail");
      }
  };
  recost(0, 0, W_ - 1, H_ - 1);
  const DX = [1, 0, -1, 0],
    DY = [0, 1, 0, -1];
  let fresh = false;
  function astar(sx, sy, gx, gy, mode, turn) {
    const C = cost[mode],
      NS = CW * CH_ * 4,
      g = new Float32Array(NS).fill(Infinity),
      from = new Int32Array(NS).fill(-1),
      closed = new Uint8Array(NS);
    const heap = [],
      push = (s, f) => {
        heap.push([f, s]);
        let i = heap.length - 1;
        while (i) {
          const p = (i - 1) >> 1;
          if (heap[p][0] <= heap[i][0]) break;
          [heap[p], heap[i]] = [heap[i], heap[p]];
          i = p;
        }
      };
    const pop = () => {
      const top = heap[0],
        last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1,
            r = l + 1;
          let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
      return top;
    };
    const hh = (x, y) => (Math.abs(x - gx) + Math.abs(y - gy)) * 0.75;
    for (let d = 0; d < 4; d++) {
      const s = (sy * CW + sx) * 4 + d;
      g[s] = 0;
      push(s, hh(sx, sy));
    }
    let it = 0;
    while (heap.length && it++ < 900000) {
      const [, s] = pop();
      if (closed[s]) continue;
      closed[s] = 1;
      const c = s >> 2,
        d = s & 3,
        x = c % CW,
        y = (c / CW) | 0;
      if (x === gx && y === gy) {
        const path = [];
        let k = s;
        while (k >= 0) {
          path.push(k >> 2);
          k = from[k];
        }
        return path.reverse().map((c) => [c % CW, (c / CW) | 0]);
      }
      for (let nd = 0; nd < 4; nd++) {
        if (nd === ((d + 2) & 3)) continue;
        const nx = x + DX[nd],
          ny = y + DY[nd];
        if (nx < 0 || ny < 0 || nx >= CW || ny >= CH_) continue;
        let cc = C[ny * CW + nx];
        if (fresh && cc < 0.31) cc = 0.95;
        if (cc === Infinity && !(nx === gx && ny === gy)) continue;
        const ns = (ny * CW + nx) * 4 + nd,
          ng = g[s] + (cc === Infinity ? 1 : cc) + (nd !== d ? turn : 0);
        if (ng < g[ns]) {
          g[ns] = ng;
          from[ns] = s;
          push(ns, ng + hh(nx, ny));
        }
      }
    }
    return null;
  }
  // turn a path into straight runs of new cells (cells that are already fully road/rail are reused)
  const runs = (path, isOld) => {
    const out = [];
    let cur = null;
    for (let k = 0; k < path.length; k++) {
      const [x, y] = path[k];
      if (isOld(x, y)) {
        cur = null;
        continue;
      }
      const dir =
        k + 1 < path.length
          ? path[k + 1][1] === y
            ? "h"
            : "v"
          : k > 0
            ? path[k - 1][1] === y
              ? "h"
              : "v"
            : "h";
      if (cur && cur.d === dir && ((dir === "h" && cur.y === y) || (dir === "v" && cur.x === x))) {
        cur.x0 = Math.min(cur.x0, x);
        cur.x1 = Math.max(cur.x1, x);
        cur.y0 = Math.min(cur.y0, y);
        cur.y1 = Math.max(cur.y1, y);
      } else {
        if (cur && k > 0) {
          const [px, py] = path[k - 1];
          if (!isOld(px, py)) {
            cur.x0 = Math.min(cur.x0, x);
            cur.x1 = Math.max(cur.x1, x);
            cur.y0 = Math.min(cur.y0, y);
            cur.y1 = Math.max(cur.y1, y);
          }
        }
        cur = { d: dir, x: x, y: y, x0: x, x1: x, y0: y, y1: y };
        if (k > 0) {
          const [px, py] = path[k - 1];
          if (!isOld(px, py)) {
            cur.x0 = Math.min(cur.x0, px);
            cur.x1 = Math.max(cur.x1, px);
            cur.y0 = Math.min(cur.y0, py);
            cur.y1 = Math.max(cur.y1, py);
          }
        }
        out.push(cur);
      }
    }
    return out;
  };
  const allIs = (cx, cy, v) => {
    for (let y = cy * G; y < cy * G + G; y++)
      for (let x = cx * G; x < cx * G + G; x++) if (R[I(x, y)] !== v) return false;
    return true;
  };
  const nearestCell = (px, py, mode, rad = 40) => {
    let best = null,
      bd = 1e9;
    const cx0 = (px / G) | 0,
      cy0 = (py / G) | 0;
    for (let cy = cy0 - rad; cy <= cy0 + rad; cy++)
      for (let cx = cx0 - rad; cx <= cx0 + rad; cx++) {
        if (cx < 0 || cy < 0 || cx >= CW || cy >= CH_) continue;
        const c = cost[mode][cy * CW + cx];
        if (c === Infinity) continue;
        const d = Math.hypot(cx - cx0, cy - cy0) + (mode === "road" && c > 0.31 ? 6 : 0);
        if (d < bd) {
          bd = d;
          best = [cx, cy];
        }
      }
    return best;
  };
  const buildRoad = (a, b, k) => {
    const p = astar(a[0], a[1], b[0], b[1], "road", 6);
    if (!p) return 0;
    let n = 0;
    for (const r of runs(p, (x, y) => allIs(x, y, 2))) {
      const x = r.x0 * G,
        y = r.y0 * G,
        w = (r.x1 - r.x0 + 1) * G,
        h = (r.y1 - r.y0 + 1) * G;
      X.roads.push({ k, x, y, w, h });
      fillRect(x, y, w, h, 2);
      recost(x, y, x + w, y + h);
      n++;
    }
    return n;
  };
  // ---- 1) stations next to towns ----
  X.rails = [];
  X.stations = [];
  const NP = X.netPlan || {};
  const STN = NP.stations || [
    "Westbrook",
    "Oakridge",
    "Kingsbridge",
    "Ashgrove",
    "Elmstead",
    "Saltmarsh",
    "Fairview",
    "Ironvale",
    "Riverside",
    "Brookhaven",
    "Harlow",
  ];
  const zoneOK = (x, y, w, h, allowRoad) => {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) {
        if (xx < 0 || yy < 0 || xx >= W_ || yy >= H_) return false;
        const v = R[I(xx, yy)];
        if (v === 1 || v === 3 || v === 8 || REG[I(xx, yy)]) return false;
        if (v === 2 && !allowRoad) return false;
      }
    return true;
  };
  for (const name of STN) {
    const r = X.regions.find((q) => q.name === name);
    if (!r) continue;
    let done = false;
    for (const side of ["S", "N"])
      for (const off of [0, 24, -24, 48, -48, 72, -72, 96, -96])
        for (const gap of [6, 10, 16, 24]) {
          if (done) break;
          const sw = 22,
            sh = 10,
            L = 64,
            cxm = Math.round(r.x + r.w / 2 + off);
          // station building, platform (3), track (2) — away from the town
          const by = side === "S" ? r.y + r.h + gap : r.y - gap - sh,
            ty = side === "S" ? by + sh + 3 : by - 5,
            py = side === "S" ? by + sh : ty + 2;
          const tx = Math.round((cxm - L / 2) / G) * G,
            bx = (cxm - sw / 2) | 0;
          if (!zoneOK(bx - 2, side === "S" ? by - 1 : by, sw + 4, sh + 1, false)) continue;
          if (!zoneOK(tx, py, L, 3, false)) continue;
          if (!zoneOK(tx - 4, ty - 2, L + 8, 6, true)) continue;
          const tyG = Math.round((ty - 1) / G) * G + 1;
          const pY = side === "S" ? by + sh : tyG + 2,
            pH = side === "S" ? tyG - pY : by - pY;
          if (pH < 2 || pH > 4) continue;
          const dTown = side === "S" ? [bx + 8, by] : [bx + 8, by + sh - 1],
            dPlat = side === "S" ? [bx + 13, by + sh - 1] : [bx + 13, by];
          const b = B("station", bx, by, sw, sh, dTown, {
            mat: pick([0, 1, 6]),
            roof: pick(["#4a3a34", "#3c4048", "#5a3a2c"]),
            extra: { name: `${name} Station` },
          });
          b.doors.push(dPlat);
          lot("conc", tx + 6, pY, L - 12, pH);
          fillRect(tx + 6, pY, L - 12, pH, 1);
          fillRect(bx - 1, by - 1, sw + 2, sh + 2, 1);
          for (let x = tx + 9; x < tx + L - 10; x += 9) {
            const by2 = side === "S" ? pY : pY + pH - 1;
            prop("bench", x, by2);
            ext({ type: "lamp", x: x + 4, y: by2, solid: true });
          }
          const rail = { x: tx, y: tyG, w: L, h: 2, d: "h", st: true };
          X.rails.push(rail);
          fillRect(tx - 2, tyG - 1, L + 4, 4, 8, R, (v) => v !== 2);
          recost(tx - 8, tyG - 8, tx + L + 8, tyG + 8);
          X.stations.push({
            name,
            town: r,
            b,
            rail,
            side,
            ends: [
              [(tx / G) | 0, ((tyG - 1) / G) | 0],
              [((tx + L - 1) / G) | 0, ((tyG - 1) / G) | 0],
            ],
            door: dTown,
          });
          done = true;
        }
  }
  // ---- 2) roads: every town to its nearest neighbours, stations to their town ----
  const towns = X.regions.filter(
    (r) => r.kind === "city" || r.kind === "town" || (r.kind === "fortress" && r.name !== "Ravenmoor Castle"),
  );
  const ctr = (r) => [r.x + r.w / 2, r.y + r.h / 2];
  const tcell = new Map();
  for (const t of towns) {
    const [x, y] = ctr(t);
    tcell.set(t, nearestCell(x, y, "road", 30));
  }
  const pairs = new Set(),
    plist = [];
  for (const a of towns) {
    const near = towns
      .filter((b) => b !== a)
      .map((b) => [b, Math.hypot(ctr(a)[0] - ctr(b)[0], ctr(a)[1] - ctr(b)[1])])
      .sort((p, q) => p[1] - q[1]);
    for (const [b, d] of near.slice(0, 3)) {
      if (d > 420) continue;
      const key = [a.name, b.name].sort().join("|");
      if (pairs.has(key)) continue;
      pairs.add(key);
      plist.push([a, b, d]);
    }
  }
  plist.sort((p, q) => p[2] - q[2]);
  let built = 0;
  for (const [a, b] of plist) {
    const ca = tcell.get(a),
      cb = tcell.get(b);
    if (ca && cb) built += buildRoad(ca, cb, "hwy");
  }
  // extra routes that must be new roads (so towns get a second and third way in)
  fresh = true;
  for (const [a, b] of NP.fresh || [
    ["Highcrest", "Ashgrove"],
    ["Ashgrove", "Saltmarsh"],
    ["Saltmarsh", "Fairview"],
    ["Fairview", "Redwater"],
    ["Elmstead", "Kingsbridge"],
    ["Elmstead", "Highcrest"],
    ["Kingsbridge", "Redwater"],
    ["Oakridge", "Kingsbridge"],
    ["Harlow", "Redwater"],
    ["Kingsbridge", "Saltmarsh"],
  ]) {
    const A = towns.find((t) => t.name === a),
      Bt = towns.find((t) => t.name === b);
    if (!A || !Bt) continue;
    const ca = tcell.get(A),
      cb = tcell.get(Bt);
    if (ca && cb) built += buildRoad(ca, cb, "hwy");
  }
  fresh = false;
  // farms, industrial parks, condos and landmarks: one road to the nearest town
  for (const r of X.regions.filter((r) => (NP.spurKinds || []).includes(r.kind))) {
    const [x, y] = ctr(r);
    const a = nearestCell(x, y, "road", Math.max(6, ((Math.max(r.w, r.h) / G) | 0) + 4));
    if (!a) continue;
    let best = null,
      bd = 1e9;
    for (const t of towns) {
      const c = tcell.get(t);
      if (!c) continue;
      const d = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    if (best) buildRoad(a, best, "street");
  }
  for (const [x, y, tn] of NP.pointLinks || []) {
    const a = nearestCell(x, y, "road", 8),
      t = towns.find((q) => q.name === tn);
    if (a && t && tcell.get(t)) buildRoad(a, tcell.get(t), "street");
  }
  for (const S of X.stations) {
    const c = nearestCell(S.door[0], S.door[1] + (S.side === "S" ? -3 : 3), "road", 6),
      t = tcell.get(S.town);
    if (c && t) buildRoad(c, t, "street");
  }
  // ---- 3) railway lines between the stations ----
  const st = (n) => X.stations.find((s) => s.name === n);
  const LINES = NP.lines || [
    ["Westbrook", "Brookhaven", "Oakridge", "Kingsbridge", "Ashgrove"],
    ["Riverside", "Ironvale", "Harlow", "Fairview", "Saltmarsh"],
    ["Elmstead", "Kingsbridge", "Saltmarsh"],
  ];
  for (const line of LINES) {
    const ss = line.map(st).filter(Boolean);
    for (let k = 0; k + 1 < ss.length; k++) {
      const A = ss[k],
        Bs = ss[k + 1];
      // leave from the station end facing the next one
      const ea = A.ends[ctr(Bs.town)[0] > ctr(A.town)[0] ? 1 : 0],
        eb = Bs.ends[ctr(A.town)[0] > ctr(Bs.town)[0] ? 1 : 0];
      const p = astar(ea[0], ea[1], eb[0], eb[1], "rail", 30);
      if (!p) continue;
      for (const r of runs(p, (x, y) => allIs(x, y, 8))) {
        const rect =
          r.d === "h"
            ? { x: r.x0 * G, y: r.y0 * G + 1, w: (r.x1 - r.x0 + 1) * G, h: 2, d: "h" }
            : { x: r.x0 * G + 1, y: r.y0 * G, w: 2, h: (r.y1 - r.y0 + 1) * G, d: "v" };
        X.rails.push(rect);
        fillRect(r.x0 * G, r.y0 * G, (r.x1 - r.x0 + 1) * G, (r.y1 - r.y0 + 1) * G, 8, R, (v) => v !== 2);
        recost(rect.x, rect.y, rect.x + rect.w, rect.y + rect.h);
      }
    }
  }
  for (const r of X.rails) X.lots.push({ k: "rail", x: r.x, y: r.y, w: r.w, h: r.h });
  // ---- 4) abandoned trains on long straight stretches ----
  X.trains = [];
  const used = [];
  const cand = X.rails.filter((r) => r.d === "h" && !r.st && r.w >= 72).sort((a, b) => b.w - a.w);
  const CARS = [
    ["loco", 12],
    ["pass", 14],
    ["sleep", 14],
    ["freight", 14],
  ];
  for (const r of cand) {
    if (X.trains.length >= 5) break;
    const len = 12 + 3 * 14 + 3;
    for (const off of [0, -16, 16, -32, 32]) {
      const x0 = r.x + Math.floor((r.w - len) / 2) + off;
      if (x0 < r.x + 2 || x0 + len > r.x + r.w - 2) continue;
      if (used.some((u) => Math.abs(u[0] - x0) < 120 && Math.abs(u[1] - r.y) < 40)) break;
      let ok = true;
      for (let y = r.y - 1; y <= r.y + 3 && ok; y++)
        for (let x = x0; x < x0 + len; x++) {
          const v = R[I(x, y)];
          if (v !== 0 && v !== 4 && v !== 8 && v !== 6 && v !== 7) {
            ok = false;
            break;
          }
        }
      if (!ok) continue;
      used.push([x0, r.y]);
      const tmat = pick([9, 10, 11]),
        order =
          X.trains.length % 2 ? [CARS[0], CARS[3], CARS[3], CARS[1]] : [CARS[0], CARS[1], CARS[2], CARS[3]];
      let x = x0;
      const tr = { x: x0, y: r.y, cars: [] };
      for (const [kind, w] of order) {
        const door = kind === "loco" ? [x + w - 3, r.y + 3] : [x + Math.floor(w / 2), r.y + 3];
        const b = B("train", x, r.y - 1, w, 5, door, {
          mat: tmat,
          roof: kind === "loco" ? "#3a3c40" : kind === "freight" ? "#5a4a3a" : "#4a4e52",
          extra: { car: kind, dead: true },
        });
        tr.cars.push(b.id);
        x += w + 1;
      }
      X.trains.push(tr);
      break;
    }
  }
  X.netStats = { roads: built, stations: X.stations.length, rails: X.rails.length, trains: X.trains.length };
}

// ---------------- new tiles: rock and scree ----------------
const ROCKC = ["#4a4743", "#57534d", "#625e57", "#6e6a62", "#7a766d", "#86827a"];
const _drawTileX = drawTile;
drawTile = function (g, x, y, px, py) {
  const i = idx(x, y),
    t = map[i];
  if (t !== TL.ROCK && t !== TL.SCREE) {
    _drawTileX(g, x, y, px, py);
    return;
  }
  const h = HGT ? HGT[i] / 255 : 0.5;
  if (t === TL.SCREE) {
    g.fillStyle = "#5e5a52";
    g.fillRect(px, py, T, T);
    for (let k = 0; k < 7; k++) {
      g.fillStyle = th(x, y, k + 30) > 0.5 ? "#6e6a60" : "#4a4640";
      g.fillRect(px + Math.floor(th(x, y, k) * 14), py + Math.floor(th(x, y, k + 9) * 14), 2, 2);
    }
    return;
  }
  const c = ROCKC[Math.min(ROCKC.length - 1, Math.floor(h * ROCKC.length))];
  g.fillStyle = c;
  g.fillRect(px, py, T, T);
  for (let k = 0; k < 6; k++) {
    g.fillStyle = th(x, y, k + 40) > 0.5 ? shade(c, 1.12) : shade(c, 0.85);
    g.fillRect(px + Math.floor(th(x, y, k + 3) * 13), py + Math.floor(th(x, y, k + 12) * 13), 3, 2);
  }
  if (h > 0.8) {
    g.fillStyle = "#d4d9de";
    g.fillRect(px, py, T, T);
    for (let k = 0; k < 5; k++) {
      g.fillStyle = th(x, y, k + 60) > 0.5 ? "#e8ecef" : "#b6bcc4";
      g.fillRect(px + Math.floor(th(x, y, k + 61) * 12), py + Math.floor(th(x, y, k + 70) * 13), 4, 2);
    }
  } else if (h > 0.7 && th(x, y, 52) < (h - 0.7) * 8) {
    g.fillStyle = "rgba(220,226,232,.85)";
    g.fillRect(
      px + Math.floor(th(x, y, 53) * 6),
      py + Math.floor(th(x, y, 54) * 6),
      8 + Math.floor(th(x, y, 55) * 6),
      6,
    );
  }
  const below = inB(x, y + 1) ? map[idx(x, y + 1)] : TL.SEA,
    above = inB(x, y - 1) ? map[idx(x, y - 1)] : TL.SEA;
  if (below !== TL.ROCK) {
    g.fillStyle = "#2c2a27";
    g.fillRect(px, py + 10, T, 6);
    g.fillStyle = "#3a3733";
    for (let k = 0; k < 4; k++) g.fillRect(px + k * 4 + 1, py + 10, 1, 6);
  }
  if (above !== TL.ROCK) {
    g.fillStyle = "rgba(255,255,255,.12)";
    g.fillRect(px, py, T, 2);
  }
  if (inB(x - 1, y) && map[idx(x - 1, y)] !== TL.ROCK) {
    g.fillStyle = "rgba(255,255,255,.08)";
    g.fillRect(px, py, 2, T);
  }
  if (inB(x + 1, y) && map[idx(x + 1, y)] !== TL.ROCK) {
    g.fillStyle = "rgba(0,0,0,.25)";
    g.fillRect(px + 13, py, 3, T);
  }
};
const _solidTileX = solidTile;
solidTile = function (tx, ty) {
  if (inB(tx, ty) && map[idx(tx, ty)] === TL.ROCK) return true;
  return _solidTileX(tx, ty);
};
const _vehBlockedAtX = vehBlockedAt;
vehBlockedAt = function (v, x, y, a) {
  if (_vehBlockedAtX(v, x, y, a)) return true;
  if (VEH_KINDS[v.kind].air) return false;
  for (const [px, py] of vehCorners(v, x, y, a)) {
    const tx = Math.floor(px / T),
      ty = Math.floor(py / T);
    if (inB(tx, ty) && map[idx(tx, ty)] === TL.ROCK) return true;
  }
  return false;
};

// ---------------- carving the map (expanded only) ----------------
function snoise(x, y, sc, k) {
  const fx = x / sc,
    fy = y / sc,
    x0 = Math.floor(fx),
    y0 = Math.floor(fy),
    tx = fx - x0,
    ty = fy - y0,
    sx = tx * tx * (3 - 2 * tx),
    sy = ty * ty * (3 - 2 * ty);
  const a = th(x0, y0, k),
    b = th(x0 + 1, y0, k),
    c = th(x0, y0 + 1, k),
    d = th(x0 + 1, y0 + 1, k);
  return a + (b - a) * sx + (c + (d - c) * sx - (a + (b - a) * sx)) * sy;
}
function carveRidge(M) {
  const P = M.line,
    wd = M.width;
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  for (const [x, y] of P) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  for (let y = Math.max(1, y0 - wd); y < Math.min(H - 1, y1 + wd); y++)
    for (let x = Math.max(1, x0 - wd); x < Math.min(W - 1, x1 + wd); x++) {
      let d = 1e9;
      for (let s = 0; s + 1 < P.length; s++) {
        const [ax, ay] = P[s],
          [bx, by] = P[s + 1],
          dx = bx - ax,
          dy = by - ay;
        let t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy);
        t = Math.max(0, Math.min(1, t));
        d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t));
      }
      const w = wd * (0.75 + 0.5 * snoise(x, y, 60, 71));
      if (d >= w) continue;
      if (M.keep.some(([kx, ky, kw, kh]) => x >= kx && x < kx + kw && y >= ky && y < ky + kh)) continue;
      const n = 0.55 * snoise(x, y, 22, 72) + 0.3 * snoise(x, y, 9, 73) + 0.15 * snoise(x, y, 4, 74);
      let h = Math.pow(1 - d / w, 0.7) * (0.45 + 0.8 * n);
      const i = idx(x, y),
        t = map[i];
      if (t !== TL.GRASS && t !== TL.FOREST && t !== TL.FIELD) continue;
      if (regionId[i] !== 255 || bld[i] >= 0 || reserved[i]) continue;
      if (h > 0.46) {
        map[i] = TL.ROCK;
        HGT[i] = Math.min(255, Math.round(Math.min(1, (h - 0.46) / 0.62) * 255));
        fden[i] = 0;
        const o = objGrid[i];
        if (o) removeObjRaw(o);
      } else if (h > 0.3) {
        map[i] = TL.SCREE;
        HGT[i] = 60;
        fden[i] = 0;
        const o = objGrid[i];
        if (o && o.type === "tree" && th(x, y, 93) < 0.6) removeObjRaw(o);
      }
    }
}
function carveMountains(WD) {
  HGT = new Uint8Array(N);
  for (const M of WD.mountains || []) if (M.line) carveRidge(M);
  for (const M of (WD.mountains || []).filter((M) => !M.line)) {
    const rr = mulberry32(M.seed * 977);
    const peaks = [];
    for (let k = 0; k < (M.peaks || 16); k++)
      peaks.push([M.x + (rr() - 0.5) * M.rx * 1.5, M.y + (rr() - 0.5) * M.ry * 1.4, 34 + rr() * 60]);
    for (let y = Math.max(1, M.y - M.ry - 4); y < Math.min(H - 1, M.y + M.ry + 4); y++)
      for (let x = Math.max(1, M.x - M.rx - 4); x < Math.min(W - 1, M.x + M.rx + 4); x++) {
        const e = ((x - M.x) / M.rx) ** 2 + ((y - M.y) / M.ry) ** 2;
        if (e > 1) continue;
        if (M.keep.some(([kx, ky, kw, kh]) => x >= kx && x < kx + kw && y >= ky && y < ky + kh)) continue;
        let h = 0;
        for (const [px, py, r] of peaks) {
          const d = Math.hypot(x - px, y - py) / r;
          if (d < 1) h = Math.max(h, 1 - d * d);
        }
        h = h * (1 - e * 0.6) + (th(x >> 2, y >> 2, 91) - 0.5) * 0.18 + (th(x, y, 92) - 0.5) * 0.05;
        const i = idx(x, y),
          t = map[i];
        if (t !== TL.GRASS && t !== TL.FOREST && t !== TL.FIELD) continue;
        if (regionId[i] !== 255 || bld[i] >= 0 || reserved[i]) continue;
        if (h > 0.42) {
          map[i] = TL.ROCK;
          HGT[i] = Math.min(255, Math.round(Math.min(1, (h - 0.42) / 0.5) * 255));
          fden[i] = 0;
          const o = objGrid[i];
          if (o) removeObjRaw(o);
        } else if (h > 0.25) {
          map[i] = TL.SCREE;
          HGT[i] = 60;
          fden[i] = 0;
          const o = objGrid[i];
          if (o && o.type === "tree" && th(x, y, 93) < 0.7) removeObjRaw(o);
        }
      }
  }
  // no cliff right on top of a road: keep a 1-tile shoulder
  for (let i = 0; i < N; i++)
    if (map[i] === TL.ROCK) {
      const x = i % W,
        y = (i / W) | 0;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const j = idx(x + dx, y + dy);
        if (map[j] === TL.ASPH || map[j] === TL.DIRT || map[j] === TL.WALK || map[j] === TL.RAIL) {
          map[i] = TL.SCREE;
          break;
        }
      }
    }
}
function carveCastle(WD) {
  const C = WD.castle;
  if (!C) return;
  // the islet's shore is sheer rock: only the bridge gets you in
  const RX = C.rx || 36,
    RY = C.ry || 36;
  for (let y = C.icy - RY; y <= C.icy + RY; y++)
    for (let x = C.icx - RX; x <= C.icx + RX; x++) {
      if (!inB(x, y)) continue;
      const i = idx(x, y),
        t = map[i];
      if (t === TL.SEA || t === TL.ASPH || t === TL.WALL) continue;
      let nearSea = false;
      for (let dy = -2; dy <= 2 && !nearSea; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const j = idx(x + dx, y + dy);
          if (inB(x + dx, y + dy) && map[j] === TL.SEA) {
            nearSea = true;
            break;
          }
        }
      if (nearSea && !(Math.abs(y - (C.bridgeY + 1)) <= 2 && x < C.L)) {
        map[i] = TL.ROCK;
        HGT[i] = 110;
        const o = objGrid[i];
        if (o) removeObjRaw(o);
      } else if (
        x > C.L &&
        x < C.R &&
        y > C.T &&
        y < C.B &&
        (t === TL.GRASS || t === TL.SAND || t === TL.FOREST)
      )
        map[i] = TL.DIRT;
    }
  for (let y = C.T - 2; y <= C.B + 2; y++)
    for (let x = C.L - 4; x <= C.R + 2; x++) {
      if (inB(x, y) && map[idx(x, y)] === TL.WALL) mat[idx(x, y)] = 6;
    }
}
function placeExtras(WD) {
  for (const o of WD.extra || []) {
    const w = o.w || 1,
      h = o.h || 1;
    if (o.type === "pitch") {
      for (let py = 0; py < h; py++)
        for (let px = 0; px < w; px++) {
          const i = idx(o.x + px, o.y + py);
          if (objGrid[i]) removeObjRaw(objGrid[i]);
          addObj({
            type: "bigflat",
            spr: `pitch_${w}x${h}`,
            px,
            py,
            x: o.x + px,
            y: o.y + py,
            solid: false,
            sortY: o.y * T - 200,
          });
        }
      continue;
    }
    if (!areaFree(o.x, o.y, w, h)) continue;
    addObj({ ...o });
  }
}
// bunkers: a hatch in the woods, a complex underground
function placeBunkers(WD) {
  BUNKERS = [];
  const rr = mulberry32(4471);
  const cands = WD.forests
    .filter((f) => f.rx * f.ry >= 180)
    .sort((a, b) => th(a.x, a.y, 5) - th(b.x, b.y, 5));
  let cx = P2.x0,
    cy = P2.y0 + 2,
    rowH = 0;
  for (const f of cands) {
    if (BUNKERS.length >= 9) break;
    if (BUNKERS.some((b) => Math.hypot(b.x - f.x, b.y - f.y) < 110)) continue;
    // a spot near the middle of the wood
    let spot = null;
    for (let a = 0; a < 60 && !spot; a++) {
      const x = Math.round(f.x + (rr() - 0.5) * f.rx * 0.8),
        y = Math.round(f.y + (rr() - 0.5) * f.ry * 0.8);
      let ok = true;
      for (let dy = -2; dy <= 2 && ok; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const t = inB(x + dx, y + dy) ? map[idx(x + dx, y + dy)] : TL.SEA;
          if (t !== TL.FOREST && t !== TL.GRASS) {
            ok = false;
            break;
          }
        }
      if (ok) spot = [x, y];
    }
    if (!spot) continue;
    const w = 24,
      h = 14;
    if (cx + w > P2.x1) {
      cx = P2.x0;
      cy += rowH + 5;
      rowH = 0;
    }
    if (cy + h > P2.y1) break;
    const L = { x0: cx, y0: cy, w, h, roof: false, bunker: true, k: 1 };
    cx += w + 4;
    rowH = Math.max(rowH, h);
    const [hx, hy] = spot;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const i = idx(hx + dx, hy + dy);
        const o = objGrid[i];
        if (o) removeObjRaw(o);
        map[i] = Math.abs(dx) <= 1 && Math.abs(dy) <= 1 ? TL.CONC : TL.DIRT;
        fden[i] = 0;
      }
    const rec = {
      id: buildings.length,
      t: "bunker",
      x: hx,
      y: hy,
      w: 1,
      h: 1,
      doors: [],
      mat: 5,
      roof: "#3a3a3a",
      bunker: true,
      name: `Bunker ${String.fromCharCode(65 + BUNKERS.length)}-${10 + BUNKERS.length * 7}`,
    };
    buildings.push(rec);
    L.b = rec;
    const hatch = addObj({ type: "hatch", x: hx, y: hy, solid: false, bk: BUNKERS.length, sortY: hy * T });
    addObj({ type: "vent", x: hx + 2, y: hy - 1, solid: true });
    genBunker(L, rec, rr);
    L.idx = LEVELS.length;
    LEVELS.push(L);
    BUNKERS.push({ x: hx, y: hy, L, rec, hatch, name: rec.name });
  }
}
function genBunker(L, rec, rr) {
  const { x0, y0, w, h } = L,
    I = (u, v) => idx(x0 + u, y0 + v);
  for (let v = -2; v < h + 2; v++)
    for (let u = -2; u < w + 2; u++) {
      const i = idx(x0 + u, y0 + v);
      const o = objGrid[i];
      if (o) removeObjRaw(o);
    }
  for (let v = 0; v < h; v++)
    for (let u = 0; u < w; u++) {
      const i = I(u, v),
        edge = u === 0 || v === 0 || u === w - 1 || v === h - 1;
      map[i] = edge ? TL.WALL : TL.CONC;
      if (edge) mat[i] = 5;
      bld[i] = rec.id;
      fden[i] = 0;
    }
  const cv = 6; // corridor rows 6-7
  const wall = (u, v) => {
    map[I(u, v)] = TL.WALL;
    mat[I(u, v)] = 5;
  };
  for (let u = 1; u < w - 1; u++) {
    wall(u, cv - 1);
    wall(u, cv + 2);
  }
  const rooms = [
    [1, 7],
    [8, 15],
    [16, 22],
  ];
  for (const [a, b] of rooms) {
    if (b < w - 1) {
      for (let v = 1; v < cv - 1; v++) wall(b, v);
      for (let v = cv + 3; v < h - 1; v++) wall(b, v);
    }
    const m = Math.floor((a + b - 1) / 2);
    map[I(m, cv - 1)] = TL.CONC;
    map[I(m, cv + 2)] = TL.CONC;
  }
  const put = (type, u, v, o = {}) => {
    const ww = o.w || 1,
      hh = o.h || 1;
    for (let dv = 0; dv < hh; dv++)
      for (let du = 0; du < ww; du++) {
        const i = I(u + du, v + dv);
        if (map[i] === TL.WALL || objGrid[i]) return null;
      }
    return addObj({
      type,
      x: x0 + u,
      y: y0 + v,
      w: ww,
      h: hh,
      solid: o.solid !== false,
      container: o.c || null,
      kind: o.kind,
    });
  };
  L.ladder = put("ladder", 1, cv, { solid: false });
  if (L.ladder) {
    L.ladder.bk = BUNKERS.length;
    L.ladder.sortY = (y0 + cv) * T;
  }
  // armory, dormitory, stores (north) — command, medbay, generator (south)
  put("gunrack", 2, 1, { c: "milarms" });
  put("gunrack", 3, 1, { c: "milarms" });
  put("ammobox", 5, 1, { c: "ammobox" });
  put("milcrate", 2, 3, { c: "milcrate" });
  put("bed", 9, 1, { h: 2 });
  put("bed", 11, 1, { h: 2 });
  put("bed", 13, 1, { h: 2 });
  put("locker", 14, 3, { c: "military" });
  put("shelf", 17, 1, { c: "shelf_food", kind: "food" });
  put("shelf", 18, 1, { c: "shelf_food", kind: "food" });
  put("milcrate", 20, 1, { c: "milcrate" });
  put("crate", 21, 3, { c: "crate" });
  put("desk", 2, 10, { w: 2, c: "desk" });
  put("desk", 5, 10, { w: 2, c: "desk" });
  put("safe", 6, 12, { c: "safe" });
  put("shelf", 9, 10, { c: "med", kind: "med" });
  put("hbed", 11, 10, { h: 2 });
  put("cabinet", 14, 12, { c: "cabinet" });
  put("barrel", 17, 10);
  put("barrel", 18, 10);
  put("milcrate", 21, 12, { c: "military" });
  if (rr() < 0.5) {
    const u = rr() < 0.5 ? 8 : 15;
    addObj({
      type: "body",
      x: x0 + u,
      y: y0 + cv + 1,
      solid: false,
      container: "body",
      drop: null,
      gear: ["mil_helmet"],
      pal: randomLookR("m", rr),
      dir: 1,
      sortY: (y0 + cv + 1) * T + 1,
    });
  }
}
function enterBunker(B) {
  const L = B.L,
    ld = L.ladder;
  if (!ld) return;
  player.x = (ld.x + 1) * T + 8;
  player.y = ld.y * T + 12;
  cam.x = player.x;
  cam.y = player.y - 8;
  search = null;
  toast(`${B.name} — it's dark down here.`);
  tip(
    "bunker",
    "Bunkers were stocked by the military before the collapse: weapons, ammo and food. It's pitch dark — bring a light. The ladder by the entrance takes you back up.",
  );
  if (L.spawnDay !== undefined && day - L.spawnDay < 2) return;
  L.spawnDay = day;
  const spots = [];
  for (let v = 1; v < L.h - 1; v++)
    for (let u = 6; u < L.w - 1; u++) {
      const x = L.x0 + u,
        y = L.y0 + v;
      if (!solidTile(x, y) && !objGrid[idx(x, y)]) spots.push([x, y]);
    }
  const n =
    typeof TDA !== "undefined" && TDA
      ? 1 + Math.floor(Math.random() * 4)
      : Math.random() < 0.45
        ? 2 + Math.floor(Math.random() * 2)
        : 0;
  for (let k = 0; k < n && spots.length; k++) {
    const [x, y] = spots.splice(Math.floor(Math.random() * spots.length), 1)[0];
    if (typeof TDA !== "undefined" && TDA) spawnZed(x * T + 8, y * T + 12, { kind: "soldier" });
    else {
      const r = raiderAt(x * T + 8, y * T + 12, {
        state: "guard",
        weapon: rpick(["pistol", "shotgun", "ak47"]),
      });
      r.equip = { head: "mil_helmet", body: "vest_light" };
      r.look.jacket = "#4e5a38";
      r.look.jacketD = "#3a4428";
      r.look.pants = "#4a4e3a";
    }
  }
}
function leaveBunker(B) {
  const h = B.hatch;
  for (const [dx, dy] of [
    [0, 1],
    [1, 0],
    [-1, 0],
    [0, -1],
    [1, 1],
    [-1, 1],
  ]) {
    const x = h.x + dx,
      y = h.y + dy;
    if (!solidTile(x, y) && !(objGrid[idx(x, y)] && objGrid[idx(x, y)].solid)) {
      player.x = x * T + 8;
      player.y = y * T + 12;
      break;
    }
  }
  cam.x = player.x;
  cam.y = player.y;
  toast("Daylight.");
}
ACT_TYPES.add("hatch");
ACT_TYPES.add("ladder");
Object.assign(OBJ_NAMES, {
  hatch: "Bunker Hatch",
  ladder: "Ladder",
  vent: "Air Vent",
  statue: "Statue",
  goal: "Goal",
  well: "Well",
  bigflat: "Ground",
});
const _useDeviceX = useDevice;
useDevice = function (o) {
  if (o.type === "hatch") {
    const B = BUNKERS[o.bk];
    if (B)
      openActions(B.name, [
        ["A heavy steel hatch, half buried in the leaves.", null],
        ["Climb down", () => enterBunker(B)],
        ["Leave it", () => {}],
      ]);
    return;
  }
  if (o.type === "ladder") {
    const B = BUNKERS[o.bk];
    if (B) leaveBunker(B);
    return;
  }
  _useDeviceX(o);
};
const _inPocketTX = inPocketT;
inPocketT = function (tx, ty) {
  if (_inPocketTX(tx, ty)) return true;
  return isExpanded() && tx >= P2.x0 - 3 && tx <= P2.x1 + 3 && ty >= P2.y0 - 4 && ty <= P2.y1 + 2;
};
// drawing the new objects
const BIGF = {};
function pitchSprite(key) {
  if (BIGF[key]) return BIGF[key];
  const [w, h] = key.slice(6).split("x").map(Number),
    W_ = w * 16,
    H_ = h * 16;
  const c = document.createElement("canvas");
  c.width = W_;
  c.height = H_;
  const g = c.getContext("2d");
  for (let x = 0; x < W_; x += 16) {
    g.fillStyle = (x / 16) % 2 ? "#3e5a2a" : "#46642e";
    g.fillRect(x, 0, 16, H_);
  }
  for (let k = 0; k < (W_ * H_) / 40; k++) {
    g.fillStyle = "rgba(30,40,20,.25)";
    g.fillRect((Math.random() * W_) | 0, (Math.random() * H_) | 0, 1, 1);
  }
  g.fillStyle = "rgba(236,236,226,.9)";
  const L = (x, y, ww, hh) =>
    g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(ww)), Math.max(1, Math.round(hh)));
  L(4, 4, W_ - 8, 2);
  L(4, H_ - 6, W_ - 8, 2);
  L(4, 4, 2, H_ - 8);
  L(W_ - 6, 4, 2, H_ - 8);
  L(W_ / 2 - 1, 4, 2, H_ - 8);
  g.strokeStyle = "rgba(236,236,226,.9)";
  g.lineWidth = 2;
  g.beginPath();
  g.arc(W_ / 2, H_ / 2, Math.min(H_ * 0.18, 40), 0, Math.PI * 2);
  g.stroke();
  const bw = Math.min(52, W_ * 0.16),
    bh = H_ * 0.55;
  L(4, (H_ - bh) / 2, bw, 2);
  L(4, (H_ + bh) / 2 - 2, bw, 2);
  L(4 + bw, (H_ - bh) / 2, 2, bh);
  L(W_ - 4 - bw, (H_ - bh) / 2, bw, 2);
  L(W_ - 4 - bw, (H_ + bh) / 2 - 2, bw, 2);
  L(W_ - 6 - bw, (H_ - bh) / 2, 2, bh);
  g.fillRect(W_ / 2 - 2, H_ / 2 - 2, 4, 4);
  return (BIGF[key] = c);
}
const _drawObjX = drawObj;
drawObj = function (g, o, sx, sy, now) {
  const P = (a, b, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(sx + a, sy + b, w, h);
  };
  switch (o.type) {
    case "bigflat": {
      const s = pitchSprite(o.spr);
      g.drawImage(s, o.px * 16, o.py * 16, 16, 16, sx, sy, 16, 16);
      return;
    }
    case "hatch":
      P(-2, -2, 20, 20, "#5a5c5e");
      P(-2, -2, 20, 2, "#7a7c7e");
      P(1, 1, 14, 14, "#3e4a3a");
      P(2, 2, 12, 12, "#4e5a48");
      P(2, 7, 12, 2, "#3a4434");
      P(7, 2, 2, 12, "#3a4434");
      P(5, 5, 6, 6, "#2a2e28");
      P(6, 6, 4, 4, "#6a6e64");
      P(3, 13, 10, 1, "#2a2e26");
      if (o.open) P(1, 1, 14, 14, "#0a0a0a");
      return;
    case "ladder":
      P(2, -8, 2, 24, "#6a6c6e");
      P(12, -8, 2, 24, "#6a6c6e");
      for (let k = 0; k < 5; k++) P(2, -6 + k * 5, 12, 1, "#8a8c8e");
      g.fillStyle = "rgba(220,230,255,.08)";
      g.fillRect(sx - 4, sy - 14, 24, 30);
      return;
    case "vent":
      P(5, -6, 6, 18, "#5a5c5e");
      P(3, -8, 10, 4, "#4a4c4e");
      P(4, -7, 8, 1, "#2a2c2e");
      return;
    case "statue":
      P(0, 8, 32, 24, "#7a786e");
      P(0, 8, 32, 2, "#9a988e");
      P(10, -14, 12, 24, o.v ? "#5a7a6a" : "#6a6458");
      P(12, -22, 8, 9, o.v ? "#5a7a6a" : "#6a6458");
      P(6, -8, 4, 10, o.v ? "#4e6a5e" : "#5a5448");
      P(22, -12, 4, 4, o.v ? "#4e6a5e" : "#5a5448");
      P(11, -14, 2, 24, "rgba(255,255,255,.15)");
      return;
    case "goal":
      for (let k = 0; k < 3; k++) P(o.v ? 0 : 12, k * 16, 4, 16, "#e8e8e0");
      P(o.v ? 4 : 2, 0, 10, 48, "rgba(230,230,230,.25)");
      return;
    case "well":
      P(2, 4, 28, 24, "#6a645a");
      P(2, 4, 28, 3, "#8a8478");
      P(6, 8, 20, 16, "#141c22");
      P(4, -12, 3, 18, "#5a4028");
      P(25, -12, 3, 18, "#5a4028");
      P(2, -14, 28, 4, "#6a4a2c");
      P(14, -10, 4, 10, "#4a3a28");
      return;
  }
  _drawObjX(g, o, sx, sy, now);
};
// minimap colours for rock
const _buildMinimapX = buildMinimap;
buildMinimap = function () {
  _buildMinimapX();
  if (!isExpanded()) return;
  const g = minimap.getContext("2d"),
    img = g.getImageData(0, 0, W, H),
    d = img.data;
  for (let i = 0; i < N; i++) {
    const t = map[i];
    if (t !== TL.ROCK && t !== TL.SCREE) continue;
    const hi = HGT ? HGT[i] : 100;
    const c =
      t === TL.SCREE
        ? [96, 92, 84]
        : hi > 210
          ? [214, 218, 222]
          : [(110 + hi * 0.2) | 0, (106 + hi * 0.2) | 0, (98 + hi * 0.2) | 0];
    d[i * 4] = c[0];
    d[i * 4 + 1] = c[1];
    d[i * 4 + 2] = c[2];
  }
  if (RDIR)
    for (let i = 0; i < N; i++)
      if (RDIR[i] && bld[i] < 0) {
        d[i * 4] = 118;
        d[i * 4 + 1] = 96;
        d[i * 4 + 2] = 78;
      }
  g.putImageData(img, 0, 0);
  g.fillStyle = "rgb(27,46,66)";
  g.fillRect(P2.x0 - 4, P2.y0 - 5, P2.x1 - P2.x0 + 9, P2.y1 - P2.y0 + 8);
};

// ---------------- railways at runtime ----------------
function layRails(WD) {
  RDIR = new Uint8Array(N);
  if (!WD.rails) return;
  for (const b of buildings)
    if (b && b.t === "train")
      for (const [dx, dy] of b.doors) {
        for (let k = 1; k < 75; k++) {
          const i = idx(dx, dy + k);
          if (map[i] !== TL.DIRT) break;
          map[i] = TL.GRASS;
        }
      }
  const rv = WD.river,
    rad = rv.w / 2 + 1.6,
    nearRiver = (x, y) => {
      for (let s = 0; s < rv.pts.length - 1; s++) {
        const [x1, y1] = rv.pts[s],
          [x2, y2] = rv.pts[s + 1],
          dx = x2 - x1,
          dy = y2 - y1,
          L2 = dx * dx + dy * dy;
        let t = ((x - x1) * dx + (y - y1) * dy) / L2;
        t = Math.max(0, Math.min(1, t));
        if (Math.hypot(x - x1 - dx * t, y - y1 - dy * t) <= rad) return true;
      }
      return false;
    };
  const lakeAt = (x, y) => WD.lakes.some((l) => ((x - l.x) / l.rx) ** 2 + ((y - l.y) / l.ry) ** 2 < 1);
  for (const r of WD.rails)
    for (let y = r.y; y < r.y + r.h; y++)
      for (let x = r.x; x < r.x + r.w; x++) {
        if (!inB(x, y)) continue;
        const i = idx(x, y);
        if (bld[i] >= 0) continue;
        RDIR[i] |= r.d === "h" ? (y === r.y ? 1 : 2) : x === r.x ? 4 : 8;
        if (map[i] === TL.CONC || map[i] === TL.DIRT) {
          map[i] = TL.RAIL;
          if (nearRiver(x, y) || lakeAt(x, y)) RDIR[i] |= 16;
          const o = objGrid[i];
          if (o && !o.b) removeObjRaw(o);
        }
      }
}
const _drawTileR = drawTile;
drawTile = function (g, x, y, px, py) {
  const i = idx(x, y),
    t = map[i],
    R_ = RDIR ? RDIR[i] : 0;
  if (t !== TL.RAIL) {
    _drawTileR(g, x, y, px, py);
    if (R_ && t === TL.ASPH) railsOn(g, R_, px, py, false);
    return;
  }
  if (R_ & 16) {
    g.fillStyle = "#2a4a5e";
    g.fillRect(px, py, T, T);
    const hz = R_ & 3;
    g.fillStyle = "#5a4632";
    if (hz) g.fillRect(px, py + (R_ & 1 ? 2 : 0), T, 14);
    else g.fillRect(px + (R_ & 4 ? 2 : 0), py, 14, T);
    g.fillStyle = "#3a2c20";
    if (hz) {
      g.fillRect(px, R_ & 1 ? py + 2 : py + 14, T, 2);
    } else g.fillRect(R_ & 4 ? px + 2 : px + 14, py, 2, T);
    railsOn(g, R_, px, py, true);
    return;
  }
  g.fillStyle = "#57514a";
  g.fillRect(px, py, T, T);
  for (let k = 0; k < 8; k++) {
    g.fillStyle = th(x, y, k + 20) > 0.5 ? "#6a645a" : "#47423c";
    g.fillRect(px + Math.floor(th(x, y, k) * 15), py + Math.floor(th(x, y, k + 8) * 15), 1, 1);
  }
  railsOn(g, R_, px, py, true);
};
function railsOn(g, R_, px, py, sleepers) {
  const hz = R_ & 3,
    vt = R_ & 12;
  if (sleepers) {
    g.fillStyle = "#4a3828";
    if (hz) for (let k = 0; k < 3; k++) g.fillRect(px + 1 + k * 6, R_ & 1 ? py + 3 : py, 3, 13);
    if (vt) for (let k = 0; k < 3; k++) g.fillRect(R_ & 4 ? px + 3 : px, py + 1 + k * 6, 13, 3);
  }
  const steel = (x, y, w, h) => {
    g.fillStyle = "#3e4246";
    g.fillRect(x, y, w, h);
    g.fillStyle = "#9ea4aa";
    g.fillRect(x, y, w > h ? w : 1, w > h ? 1 : h);
  };
  if (R_ & 1) steel(px, py + 7, T, 2);
  if (R_ & 2) steel(px, py + 7, T, 2);
  if (R_ & 4) steel(px + 7, py, 2, T);
  if (R_ & 8) steel(px + 7, py, 2, T);
}
// trains and stations: windows, furniture and roofs
const _buildInteriorR = buildInterior;
buildInterior = function (b) {
  _buildInteriorR(b);
  if (b.t === "train") fitTrain(b);
  else if (b.t === "station") fitStation(b);
};
function fitTrain(b) {
  const y0 = b.y,
    y1 = b.y + b.h - 1,
    dx = b.doors[0] ? b.doors[0][0] : -9,
    P = (type, x, y, o = {}) => {
      const w = o.w || 1,
        h = o.h || 1;
      for (let yy = y; yy < y + h; yy++)
        for (let xx = x; xx < x + w; xx++) {
          const i = idx(xx, yy);
          if (objGrid[i] || (map[i] !== TL.LINO && map[i] !== TL.WOOD && map[i] !== TL.CONC)) return null;
        }
      return addObj({
        type,
        x,
        y,
        w,
        h,
        solid: o.solid !== false,
        container: o.c || null,
        kind: o.kind,
        b: b.id,
      });
    };
  const fl = b.car === "freight" ? TL.WOOD : TL.LINO;
  for (let y = y0 + 1; y < y1; y++) for (let x = b.x + 1; x < b.x + b.w - 1; x++) map[idx(x, y)] = fl;
  for (const yy of [y0, y1])
    for (let x = b.x + 2; x < b.x + b.w - 2; x++) {
      if (Math.abs(x - dx) <= 1) continue;
      if (b.car === "loco" && x < b.x + b.w - 5) continue;
      if (b.car === "freight") continue;
      if ((x - b.x) % 2 === 1) map[idx(x, yy)] = TL.WINDOW;
    }
  const far = (x) => Math.abs(x - dx) > 1;
  if (b.car === "loco") {
    P("desk", b.x + b.w - 4, y0 + 1, { w: 2, c: "desk" });
    P("cabinet", b.x + 1, y0 + 1, { c: "cabinet" });
    P("locker", b.x + 1, y0 + 3, { c: "junk" });
    P("barrel", b.x + 3, y0 + 1);
    P("barrel", b.x + 4, y0 + 1);
  } else if (b.car === "pass") {
    for (let x = b.x + 1; x < b.x + b.w - 2; x += 3) {
      P("bench", x, y0 + 1, { w: 2 });
      if (far(x) && far(x + 1)) P("bench", x, y0 + 3, { w: 2 });
    }
    P("trash", b.x + b.w - 2, y0 + 3, { c: "trash" });
  } else if (b.car === "sleep") {
    for (let x = b.x + 1; x < b.x + b.w - 1; x += 2) if (far(x)) P("bed", x, y0 + 1, { h: 2 });
    P("locker", b.x + b.w - 2, y0 + 3, { c: "junk" });
    P("cabinet", b.x + 1, y0 + 3, { c: "cabinet" });
  } else {
    for (let x = b.x + 1; x < b.x + b.w - 1; x++) {
      if (th(x, y0, 7) < 0.7)
        P(th(x, y0, 8) < 0.15 ? "milcrate" : "crate", x, y0 + 1, {
          c: th(x, y0, 8) < 0.15 ? "milcrate" : "crate",
        });
      if (far(x) && th(x, y0, 9) < 0.45) P("crate", x, y0 + 3, { c: "warehouse" });
    }
  }
}
function fitStation(b) {
  const P = (type, x, y, o = {}) => {
    const w = o.w || 1,
      h = o.h || 1;
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) {
        const i = idx(xx, yy);
        if (objGrid[i] || doors.has(i) || map[i] === TL.WALL || map[i] === TL.WINDOW) return null;
      }
    return addObj({ type, x, y, w, h, solid: true, container: o.c || null, kind: o.kind, b: b.id });
  };
  for (const yy of [b.y, b.y + b.h - 1])
    for (let x = b.x + 2; x < b.x + b.w - 2; x += 3)
      if (!b.doors.some(([dx]) => Math.abs(dx - x) <= 1)) map[idx(x, yy)] = TL.WINDOW;
  for (let x = b.x + 3; x < b.x + b.w - 10; x += 3) {
    P("bench", x, b.y + 3, { w: 2 });
    P("bench", x, b.y + 6, { w: 2 });
  }
  P("counter", b.x + b.w - 6, b.y + 2, { c: "register" });
  P("counter", b.x + b.w - 5, b.y + 2);
  P("counter", b.x + b.w - 4, b.y + 2);
  P("cabinet", b.x + b.w - 2, b.y + 1, { c: "desk" });
  P("desk", b.x + b.w - 5, b.y + 1, { w: 2, c: "desk" });
  for (let y = b.y + 4; y < b.y + b.h - 1; y++) P("locker", b.x + b.w - 2, y, { c: "junk" });
  P("trash", b.x + 1, b.y + 1, { c: "trash" });
  P("shelf", b.x + 1, b.y + b.h - 2, { c: "shelf_conv", kind: "food" });
}
const _makeRoofR = makeRoof;
makeRoof = function (b) {
  if (b.t !== "train") return _makeRoofR(b);
  const w = b.w * T + 4,
    h = (b.h - 1) * T + 22,
    c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  const base = b.roof,
    top = 4,
    bot = h - 6;
  g.fillStyle = shade(base, 0.55);
  g.fillRect(2, top - 2, w - 4, bot - top + 4);
  for (let y = top; y < bot; y++) {
    const t = (y - top) / (bot - top),
      f = 1.25 - Math.abs(t - 0.35) * 1.1;
    g.fillStyle = shade(base, f);
    g.fillRect(4, y, w - 8, 1);
  }
  for (let x = 10; x < w - 8; x += 12) {
    g.fillStyle = "rgba(0,0,0,.22)";
    g.fillRect(x, top, 1, bot - top);
    g.fillStyle = "rgba(255,255,255,.08)";
    g.fillRect(x + 1, top, 1, bot - top);
  }
  for (let i = 0; i < 5; i++) {
    g.fillStyle = "rgba(120,60,30,.35)";
    g.fillRect(
      6 + Math.floor(th(b.id, i, 1) * (w - 30)),
      top + Math.floor(th(b.id, i, 2) * (bot - top - 8)),
      8 + Math.floor(th(b.id, i, 3) * 14),
      4,
    );
  }
  if (b.car === "loco") {
    g.fillStyle = "#24262a";
    g.fillRect(16, top + 8, w - 70, bot - top - 16);
    for (let x = 20; x < w - 58; x += 6) {
      g.fillStyle = "#4a4d52";
      g.fillRect(x, top + 10, 3, bot - top - 20);
    }
    g.fillStyle = "#1a1a1c";
    g.beginPath();
    g.arc(w - 46, (top + bot) / 2, 6, 0, 7);
    g.fill();
    g.fillStyle = "#d8b030";
    g.fillRect(w - 22, top + 2, 8, bot - top - 4);
    g.fillStyle = "#8a2a22";
    g.fillRect(4, top + 2, 6, bot - top - 4);
  } else if (b.car === "freight") {
    g.fillStyle = "rgba(0,0,0,.25)";
    g.fillRect(Math.floor(w / 2) - 14, top, 28, bot - top);
  } else {
    for (let x = 24; x < w - 24; x += 40) {
      g.fillStyle = "#55585c";
      g.fillRect(x, top + 6, 14, 10);
      g.fillStyle = "#2e3033";
      g.fillRect(x + 3, top + 9, 8, 4);
    }
  }
  return c;
};
const _buildingNameR = buildingName;
buildingName = function (b) {
  if (b && b.t === "train")
    return (
      { loco: "Locomotive", pass: "Passenger Car", sleep: "Sleeper Car", freight: "Freight Car" }[b.car] ||
      "Train Car"
    );
  return _buildingNameR(b);
};
let trainTipT = 0;
function tickTrains() {
  if (!player) return;
  const i = idx(Math.floor(player.x / T), Math.floor(player.y / T)),
    bi = bld[i];
  if (bi < 0) return;
  const b = buildings[bi];
  if (!b) return;
  if (b.t === "train")
    tip(
      "train",
      "This train has been dead on the tracks since the flare. Its cars lock, you can build inside them and store your gear — a decent place to set up a base.",
    );
  else if (b.t === "station")
    tip(
      "station",
      "Train stations sit on the rail lines between towns. Follow the tracks: abandoned trains wait along the way.",
    );
}

// ---------------- factions holding ground (they become joinable in v1.9) ----------------
const FAC_LOOK = {
  "Iron Covenant": { jacket: "#4a4e56", pants: "#33363c", head: "mil_helmet" },
  "Red Hand": { jacket: "#6a2a24", pants: "#3a2a26", head: null, mask: "#2a1414" },
  "Ravenmoor Order": { jacket: "#2e2e3a", pants: "#26262e", head: "mil_helmet" },
};
function placeFactions(WD) {
  FAC_SITES = [];
  for (const S of WD.facSites || []) {
    const ri = regions.findIndex((r) => r.name === S.name);
    const site = { ...S, ri, camps: [] };
    for (const [x, y, size] of S.camps) {
      const c = {
        id: camps.length,
        kind: "faction",
        fac: S.fac,
        ri,
        x: x * T + 8,
        y: y * T + 12,
        size,
        left: -1,
        spawned: false,
        name: S.fac,
      };
      camps.push(c);
      site.camps.push(c);
    }
    if (ri >= 0)
      for (const o of objs)
        if (o.container && regionId[idx(o.x, o.y)] === ri && o.id % 3 !== 2) o.container = "military";
    FAC_SITES.push(site);
  }
}
const _raiderAtX = raiderAt;
raiderAt = function (x, y, o = {}) {
  const r = _raiderAtX(x, y, o);
  const c = o.camp >= 0 ? camps[o.camp] : null;
  if (c && c.fac && FAC_LOOK[c.fac]) {
    const F = FAC_LOOK[c.fac];
    r.fac = c.fac;
    r.ammo = 30;
    r.max = r.hp = r.max * 1.35;
    r.look.jacket = F.jacket;
    r.look.jacketD = darkHex(F.jacket, 0.75);
    r.look.pants = F.pants;
    if (F.mask !== undefined) r.look.mask = Math.random() < 0.6 ? F.mask : null;
    r.equip = {
      head: F.head && Math.random() < 0.7 ? F.head : null,
      body: Math.random() < 0.6 ? "vest_heavy" : "vest_light",
    };
    if (c.fac === "Ravenmoor Order" && Math.random() < 0.4)
      r.weapon = "crossbow" in WEAPONS ? "crossbow" : r.weapon;
  }
  return r;
};
let facZone = null;
function tickFacZone() {
  const reg = regionAt(player.x, player.y),
    f = reg && reg.fac;
  if (f && f !== facZone) {
    const alive = FAC_SITES.some((s) => s.fac === f && s.camps.some((c) => c.left !== 0));
    if (alive) {
      toast(`${f} territory — ${reg.name}. They shoot on sight.`);
      tip(
        "factions",
        "Iron Covenant, Red Hand and the Ravenmoor Order hold their ground with walls, towers and armed guards. Their stores are full of military gear — if you can get in. (Joining a faction comes in a later update.)",
      );
    }
  }
  facZone = f || null;
}
// ---------------- world hooks ----------------
const _placePeopleX = placePeople;
placePeople = function () {
  const WD = SW;
  BUNKERS = [];
  FAC_SITES = [];
  P2 = (WD && WD.p2) || P2_DEF;
  if (WD && WD.expanded) {
    layRails(WD);
    carveMountains(WD);
    carveCastle(WD);
    placeExtras(WD);
  } else {
    HGT = null;
    RDIR = null;
  }
  _placePeopleX();
  if (WD && WD.expanded) {
    placeBunkers(WD);
    placeFactions(WD);
  }
};
const _lifeTickX = lifeTick;
lifeTick = function (dt) {
  _lifeTickX(dt);
  if (isExpanded()) {
    tickFacZone();
    tickTrains();
  }
};
const _drawWeatherX = drawWeather;
drawWeather = function (g, bw, bh, now, cx, cy) {
  if (isExpanded() && player && !inPocket(player.x, player.y)) {
    const x = (P2.x0 - 3) * T - cx,
      y = (P2.y0 - 4) * T - cy - HW;
    if (x < bw && y < bh && x + (P2.x1 - P2.x0 + 7) * T > 0) {
      g.fillStyle = "#1b2e42";
      g.fillRect(x, y, (P2.x1 - P2.x0 + 7) * T, (P2.y1 - P2.y0 + 8) * T + HW);
    }
  }
  _drawWeatherX(g, bw, bh, now, cx, cy);
};
const _dmlX = drawMilitaryLabels;
drawMilitaryLabels = function (g, ox, oy, s) {
  _dmlX(g, ox, oy, s);
  if (!isExpanded()) return;
  const fs = 11;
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
  for (const S of FAC_SITES) {
    const r = regions[S.ri];
    if (!r) continue;
    const alive = S.camps.some((c) => c.left !== 0);
    const own = typeof FAC !== "undefined" && FAC.member === S.fac;
    tag(
      ox + (r.x + r.w / 2) * s,
      oy + (r.y + r.h) * s + 10 * dpr,
      own ? `⚑ ${S.fac}` : alive ? `☠ ${S.fac}` : `${S.fac} (broken)`,
      own ? "#8ae08a" : alive ? "#ff7a6a" : "#9a8a7a",
    );
  }
  if (blackridge50.site) {
    const status=typeof blackridge52!=='undefined'?blackridge52.info():null;
    tag(ox+(blackridge50.site.x+24)*s,oy+(blackridge50.site.y+33)*s,
      status?.attack?'⚠ BLACKRIDGE / CONTESTED':status?.warned?'⚠ BLACKRIDGE / WARNING':status?.occupier?'BLACKRIDGE / OCCUPIED':status?.active.length?'⚡ BLACKRIDGE / ONLINE':'⚡ BLACKRIDGE',
      status?.attack||status?.warned||status?.occupier?'#f1855c':status?.active.length?'#8ae0a8':'#e2ba76');
  }
  if (s > 1.2 * dpr) for (const B of BUNKERS) tag(ox + B.x * s, oy + B.y * s, "▣", "#b8c8a0");
  if (s > 1.2 * dpr && typeof ENVOYS !== "undefined")
    for (const e of ENVOYS) if (!e.dead) tag(ox + (e.hx / T) * s, oy + (e.hy / T) * s, "✉", "#e8d8a8");
  for (const S of (SW && SW.stations) || []) {
    const b = S.b;
    tag(ox + (b.x + b.w / 2) * s, oy + (b.y + b.h / 2) * s, s > 1.2 * dpr ? `🚉 ${S.name}` : "🚉", "#e8d8a8");
  }
};
// saves remember which map they belong to
const _serializeX = serialize;
serialize = function () {
  const s = _serializeX();
  s.map = (window.WORLD && window.WORLD.mapId) || (isExpanded() ? "x" : "c");
  return s;
};
const _applySaveX = applySave;
applySave = function (s) {
  useMap(s.map === "x" || s.map === "s" || s.map === "r" ? s.map : "c");
  _applySaveX(s);
};
const _refreshContinueX = refreshContinue;
refreshContinue = function () {
  _refreshContinueX();
  const s = newestSave();
  if (!s || !s.map || s.map === "c") return;
  const b = document.getElementById("btn-continue");
  if (b && !/🗺/.test(b.textContent)) b.textContent += " 🗺";
};
const _startGameX = startGame;
startGame = function () {
  useMap(chosenMap);
  _startGameX();
};
document.getElementById("btn-start").onclick = () => startGame();

// ---------------- New Game: choose the map ----------------
{
  const st = document.createElement("style");
  st.textContent = `
  #map-row{display:flex;gap:8px;margin:2px 0 10px;flex-wrap:wrap}
  #map-row button{flex:1;min-width:150px;text-align:left;padding:8px 10px;background:#0f0d0b;border:2px solid #3a322a;color:#e8dcc8;font-family:var(--ui);cursor:pointer}
  #map-row button b{display:block;font-size:15px} #map-row button span{font-size:12px;color:#a89a86}
  #map-row button.on{border-color:var(--accent);background:#221a12}`;
  document.head.appendChild(st);
}
function setupMapRow() {
  const ex = document.getElementById("map-row");
  if (ex) {
    ex.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.m === chosenMap));
    return;
  }
  const row = document.querySelector("#screen-create .spawn-row");
  if (!row) return;
  const lab = document.createElement("label");
  lab.textContent = "Map";
  lab.id = "map-label";
  const box = document.createElement("div");
  box.id = "map-row";
  box.innerHTML = `<button data-m="x"><b>Expanded island</b><span>New: twice the size, mountains, bunkers, a castle, faction towns, new cities</span></button><button data-m="s"><b>Serpent Isle</b><span>New: a whole new island — six cities, a central mountain range, Serpent Bay, the castle and three rail lines</span></button><button data-m="r"><b>Recife: Boa Vista</b><span>New: the real streets of Boa Vista, Soledade, Paissandu, Ilha do Leite and Coelhos, closed in by the Capibaribe</span></button><button data-m="c"><b>Classic island</b><span>The original map</span></button>`;
  const anchor =
    row.previousElementSibling && row.previousElementSibling.tagName === "LABEL"
      ? row.previousElementSibling
      : row;
  anchor.before(lab);
  anchor.before(box);
  const upd = () => {
    box.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.m === chosenMap));
  };
  box.querySelectorAll("button").forEach(
    (b) =>
      (b.onclick = () => {
        chosenMap = b.dataset.m;
        useMap(chosenMap);
        spawnChoice = null;
        initSpawnPicker();
        upd();
      }),
  );
  upd();
}
const _showScreenX = showScreen;
showScreen = function (id) {
  _showScreenX(id);
  if (id === "screen-create") {
    setupMapRow();
    useMap(chosenMap);
    spawnBase = null;
    initSpawnPicker();
  }
};
window.showScreen = showScreen;
