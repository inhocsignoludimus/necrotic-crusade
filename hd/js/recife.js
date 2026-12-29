"use strict";
// =====================================================================
// AFTER LIGHT — map "Recife: Boa Vista" (New Game → Map).
// Built from OpenStreetMap data (© OpenStreetMap contributors, ODbL) for
// Boa Vista, Soledade, Paissandu, Ilha do Leite and Coelhos. The Capibaribe
// closes it to the west, south and east; barricades close the north.
// You wake up in the Edifício Rita de Cássia, Rua Dom Bosco 632.
// =====================================================================
let RECIFE_WORLD = null;
function recifeWorld() {
  if (RECIFE_WORLD) return RECIFE_WORLD;
  const R = window.RECIFE_DATA,
    rr = (a, k) => a.map(([x, y, w]) => ({ k, x, y, w, h: 1 }));
  const X = {
    version: 5,
    W: R.W,
    H: R.H,
    spawn: "Boa Vista",
    expanded: true,
    mapId: "r",
    coast: R.coast,
    coastExtra: [],
    regions: R.regions,
    roads: rr(R.roads, "road"),
    walks: R.walks.map(([x, y, w]) => ({ x, y, w, h: 1 })),
    lots: (R.paved || [])
      .map(([x, y, w]) => ({ k: "conc", x, y, w, h: 1 }))
      .concat(R.parks.map(([x, y, w]) => ({ k: "park", x, y, w, h: 1 }))),
    lakes: R.canal.map(([x, y, r]) => ({ x, y, rx: r, ry: r, stream: true })),
    forests: [],
    buildings: R.buildings,
    fences: [],
    walls: R.walls.map(([x, y, w]) => ({ x, y, w, h: 1 })),
    pools: [],
    props: R.props.slice(),
    cars: R.cars,
    boats: [],
    extra: R.extra,
    facSites: [],
    farmFields: [],
    hints: {},
    p2: { x0: 400, y0: 1380, x1: 1150, y1: 1436 },
    river: {
      w: 1,
      pts: [
        [2, 1436],
        [3, 1436],
      ],
    },
  };
  for (const b of X.buildings) if (b.pumps) for (const [x, y] of b.pumps) X.props.push({ t: "pump", x, y });
  RECIFE_WORLD = X;
  return X;
}
// fixed names on the landmarks
const _assignNameR = assignName;
// names that belong to someone get a look-alike instead
const REC_RENAME = {
  "REAL HOSPITAL PORTUGUES": "REAL HOSPITAL HOLANDES",
  "HOSP. MEMORIAL SAO JOSE": "HOSP. MEMORIAL SAO JOAO",
  "HOSPITAL UNIMED RECIFE I": "HOSPITAL ONEMEDIC RECIFE I",
  "HOSPITAL UNIMED RECIFE III": "HOSPITAL ONEMEDIC RECIFE III",
  "HOSPITAL DA UNIMED": "HOSPITAL DA ONEMEDIC",
  "HOSPITAL ILHA DO LEITE": "HOSPITAL ILHA DA NATA",
  IMIP: "IMPI",
  "HOSPITAL ALBERT SABIN": "HOSPITAL ALBERTO SABINO",
  "CLINICA SOLEDADE": "HAPPYVIDA SOLEDADE",
  "COLEGIO SALESIANO": "COLEGIO SALVIANO",
  "SHOPPING BOA VISTA": "SHOPPING BELA VISTA",
  SUPERMERCADO: "EXTRO SUPERMERCADO",
  "HOSPITAL ESPERANCA": "HOSPITAL ESPERANTO",
  "HOSPITAL SAO MARCOS": "HOSPITAL SAO MARCIO",
  "COLEGIO SAO JOSE": "COLEGIO SAO JOSUE",
  "CINEMA DA FUNDACAO": "CINEMA DA FUNDICAO",
  "FUNDACAO LEONEL BRIZOLA": "FUNDACAO LEONIDAS BRISA",
  "ILHA CENTER": "ILHA CENTRO",
  "HOTEL BOA VISTA": "HOTEL BOA VISTINHA",
  "EGAS MONIZ": "CLINICA EGAS",
  "EMPRESARIAL PROGRESSO": "EMPRESARIAL PROGRESSIVO",
};
const REC_SHOPS = {
  bank: ["BANCO ITAI", "BRADASCO", "KAIXA"],
  diner: ["QUEEN BURGER", "MC DONALDO'S", "BOB'Z", "HABIBES"],
  clothes: ["C&E MODAS", "PERNAMBUQUINAS", "RENEGADA"],
  pharmacy: ["PAGUE MAIS", "DROGALIL", "FARMACIA DO TRABALHO"],
  bar: ["BAR DO BRAHMO", "CHOPP DO ANTARCTICO"],
  hardware: ["FERREIRA COSTA E SILVA"],
};
const isRecife = () => typeof SW !== "undefined" && SW && SW.mapId === "r";
assignName = function (b) {
  if (isRecife() && !b.fixedName && b.t === "shop" && REC_SHOPS[b.kind]) {
    const L = REC_SHOPS[b.kind],
      h = Math.imul(b.id + 7, 2654435761) >>> 0;
    if (b.kind === "bank" ? h % 2 === 0 : h % 6 === 0) b.fixedName = L[(h >>> 4) % L.length];
  }
  if (b.fixedName && REC_RENAME[b.fixedName]) b.fixedName = REC_RENAME[b.fixedName];
  if (b.fixedName) {
    b.name = b.fixedName;
    b.signKind = businessKind(b) || (b.t === "apartment" ? "office" : "office");
    return;
  }
  _assignNameR(b);
};
// wake up inside the Edifício Rita de Cássia
function recifeSpawn() {
  const b = buildings.find((b) => b && b.spawn);
  if (!b) return;
  const [dx, dy] = (b.doors && b.doors[0]) || b.ldoors[0];
  const ins = [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ]
    .map(([ax, ay]) => [dx + ax, dy + ay])
    .find(
      ([x, y]) =>
        bld[idx(x, y)] === b.id && !solidTile(x, y) && !(objGrid[idx(x, y)] && objGrid[idx(x, y)].solid),
    );
  const [x, y] = ins || [dx, dy + 1];
  player.x = x * T + 8;
  player.y = y * T + 12;
  cam.x = player.x;
  cam.y = player.y;
  toast("Edifício Rita de Cássia, Rua Dom Bosco 632 — Boa Vista. The city went dark three days ago.");
}
const _startGameR = startGame;
startGame = function () {
  _startGameR();
  if (
    window.WORLD &&
    window.WORLD.mapId === "r" &&
    chosenMode !== "tda" &&
    !(
      spawnChoice === "random_town" ||
      (spawnChoice !== "Boa Vista" && regions.some((r) => r.name === spawnChoice))
    )
  )
    recifeSpawn();
};
document.getElementById("btn-start").onclick = () => startGame();
// diagonal streets: fill the stair steps with half-tile triangles so they read as straight lines
const _drawTileRec = drawTile;
drawTile = function (g, x, y, px, py) {
  _drawTileRec(g, x, y, px, py);
  if (!SW || SW.mapId !== "r") return;
  const t = map[idx(x, y)];
  if (t === TL.ASPH || t === TL.WALL || t === TL.WINDOW || bld[idx(x, y)] >= 0) return;
  const at = (xx, yy) => (inB(xx, yy) ? map[idx(xx, yy)] : -1);
  const tri = (col, cx, cy) => {
    g.fillStyle = col;
    for (let r = 0; r < T; r++) {
      const w = T - r; // right-angle triangle in the (cx,cy) corner
      const yy = cy ? py + T - 1 - r : py + r;
      const xx = cx ? px + T - w : px;
      g.fillRect(xx, yy, w, 1);
    }
  };
  const corners = [
    [0, -1, 1, 0, 1, 0],
    [1, 0, 0, 1, 1, 1],
    [0, 1, -1, 0, 0, 1],
    [-1, 0, 0, -1, 0, 0],
  ]; // n1, n2, which corner (cx,cy)
  for (const pass of [
    [TL.WALK, "#4b4d50", [TL.WALK, TL.ASPH]],
    [TL.ASPH, "#2a2c2f", [TL.ASPH]],
  ]) {
    const [kind, col, ok] = pass;
    if (t === kind) continue;
    for (const [ax, ay, bx, by, cx, cy] of corners) {
      const a = at(x + ax, y + ay),
        b = at(x + bx, y + by),
        oa = at(x - ax, y - ay),
        ob = at(x - bx, y - by);
      if (ok.includes(a) && ok.includes(b) && !ok.includes(oa) && !ok.includes(ob)) tri(col, cx, cy);
    }
  }
};
// street names: on the HUD when you're on one, and on the world map
function streetNameAt(wx, wy) {
  const S_ = SW && SW.mapId === "r" && window.RECIFE_DATA.streets;
  if (!S_) return null;
  const x = wx / T,
    y = wy / T;
  for (const [name, P] of S_)
    for (let k = 0; k + 1 < P.length; k++) {
      const [ax, ay] = P[k],
        [bx, by] = P[k + 1],
        dx = bx - ax,
        dy = by - ay;
      let u = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy);
      u = Math.max(0, Math.min(1, u));
      if (Math.hypot(x - ax - dx * u, y - ay - dy * u) < 5) return name;
    }
  return null;
}
const _dmlRec = drawMilitaryLabels;
drawMilitaryLabels = function (g, ox, oy, s) {
  _dmlRec(g, ox, oy, s);
  if (!SW || SW.mapId !== "r") return;
  g.font = `${Math.round(10 * dpr)}px 'Pixelify Sans', monospace`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (const [name, x, y] of window.RECIFE_DATA.places || []) {
    g.fillStyle = "#9ad88a";
    g.fillText("♣ " + name, ox + x * s, oy + y * s);
  }
  if (s < 0.9 * dpr) return;
  for (const [name, P] of window.RECIFE_DATA.streets) {
    const k = Math.floor((P.length - 1) / 2),
      [ax, ay] = P[k],
      [bx, by] = P[k + 1];
    let a = Math.atan2(by - ay, bx - ax);
    if (a > Math.PI / 2) a -= Math.PI;
    if (a < -Math.PI / 2) a += Math.PI;
    g.save();
    g.translate(ox + ((ax + bx) / 2) * s, oy + ((ay + by) / 2) * s);
    g.rotate(a);
    g.fillStyle = "rgba(10,8,7,.75)";
    const tw = g.measureText(name).width + 6 * dpr;
    g.fillRect(-tw / 2, -7 * dpr, tw, 14 * dpr);
    g.fillStyle = "#e8dcc8";
    g.fillText(name, 0, 0);
    g.restore();
  }
  const b = buildings.find((b) => b && b.spawn);
  if (b) {
    g.fillStyle = "#ffb35a";
    g.fillText("★ Edf. Rita de Cássia", ox + (b.x + b.w / 2) * s, oy + (b.y - 3) * s);
  }
};
// armed checkpoints on the bridges: the far ends are barricaded and held by raiders
const _placePeopleRec = placePeople;
placePeople = function () {
  _placePeopleRec();
  if (!SW || SW.mapId !== "r") return;
  for (const b of window.RECIFE_DATA.bridges || []) {
    const [x, y] = b.post;
    camps.push({
      id: camps.length,
      kind: "base",
      x: x * T + 8,
      y: y * T + 12,
      size: 4,
      left: -1,
      spawned: false,
      name: "Bridge Checkpoint",
    });
  }
};
