"use strict";
// =====================================================================
// AFTER LIGHT v1.11 — more weapons (damage hidden, like DayZ), the ghillie
// suit, and random helicopter crashes with the best loot on the island.
// Loaded after base.js.
// =====================================================================

// ---------------- new weapons ----------------
// Numbers stay in the code: the game never shows them. Players learn a gun by using it.
const NEW_W = {
  machete: {
    item: { name: "Machete", desc: "Long blade. Quick, and it cuts deep." },
    w: { name: "Machete", dmg: 24, range: 23, arc: 1.3, cd: 0.5, st: 9, knock: 6, len: 9, col: "#b8bcc0" },
  },
  sledge: {
    item: { name: "Sledgehammer", desc: "Slow and heavy. Whatever it hits stays down." },
    w: {
      name: "Sledgehammer",
      dmg: 40,
      range: 25,
      arc: 1.5,
      cd: 1.05,
      st: 18,
      knock: 14,
      len: 11,
      col: "#5a5e62",
    },
  },
  golf_club: {
    item: { name: "Golf Club", desc: "Long reach, light swing." },
    w: {
      name: "Golf Club",
      dmg: 15,
      range: 27,
      arc: 1.6,
      cd: 0.55,
      st: 9,
      knock: 7,
      len: 11,
      col: "#c8ccd0",
    },
  },
  revolver: {
    item: { name: "Revolver .357", desc: "Six heavy rounds. Hits hard, slow to fire." },
    w: {
      name: "Revolver .357",
      dmg: 52,
      range: 290,
      cd: 0.7,
      spread: 0.1,
      noise: 24,
      ranged: true,
      ammo: "ammo_357",
      len: 5,
      col: "#6a6a6e",
    },
  },
  smg: {
    item: { name: "SMG-9", desc: "Compact 9mm submachine gun. Hold to fire full-auto. Eats ammo." },
    w: {
      name: "SMG-9",
      dmg: 19,
      range: 230,
      cd: 0.075,
      spread: 0.14,
      noise: 26,
      ranged: true,
      ammo: "ammo",
      len: 7,
      col: "#26282a",
      auto: true,
    },
  },
  dbshotgun: {
    item: { name: "Double-Barrel Shotgun", desc: "Two barrels, wide spread. Devastating up close." },
    w: {
      name: "Double-Barrel Shotgun",
      dmg: 15,
      pellets: 7,
      range: 140,
      cd: 0.55,
      spread: 0.32,
      noise: 30,
      ranged: true,
      ammo: "shells",
      len: 10,
      col: "#4a3626",
    },
  },
  sks: {
    item: { name: "SKS Carbine", desc: "Old semi-auto carbine. Takes 7.62mm." },
    w: {
      name: "SKS Carbine",
      dmg: 48,
      range: 400,
      cd: 0.42,
      spread: 0.045,
      noise: 34,
      ranged: true,
      ammo: "ammo_762",
      len: 11,
      col: "#5a3e28",
    },
  },
  mosin: {
    item: { name: "Mosin Rifle", desc: "A century-old bolt-action. Still kills at long range. Takes .308." },
    w: {
      name: "Mosin Rifle",
      dmg: 88,
      range: 520,
      cd: 1.6,
      spread: 0.025,
      noise: 38,
      ranged: true,
      ammo: "rifle_ammo",
      len: 13,
      col: "#5a4030",
    },
  },
  svd: {
    item: { name: "SVD Marksman Rifle", desc: "Semi-automatic marksman rifle. Takes 7.62mm." },
    w: {
      name: "SVD Marksman Rifle",
      dmg: 72,
      range: 620,
      cd: 0.55,
      spread: 0.03,
      noise: 38,
      ranged: true,
      ammo: "ammo_762",
      len: 14,
      col: "#3a3020",
    },
  },
  battle: {
    item: { name: "Battle Rifle .308", desc: "Heavy automatic rifle. Hold to fire full-auto. Takes .308." },
    w: {
      name: "Battle Rifle .308",
      dmg: 44,
      range: 420,
      cd: 0.11,
      spread: 0.07,
      noise: 38,
      ranged: true,
      ammo: "rifle_ammo",
      len: 11,
      col: "#2e2c26",
      auto: true,
    },
  },
  m82: {
    item: {
      name: ".50 Anti-Materiel Rifle",
      desc: "Enormous. Deafening. Nothing walks away from it. Takes .50 rounds.",
    },
    w: {
      name: ".50 Anti-Materiel Rifle",
      dmg: 240,
      range: 900,
      cd: 2.2,
      spread: 0.02,
      noise: 60,
      ranged: true,
      ammo: "ammo_50",
      len: 16,
      col: "#2a2c2a",
    },
  },
  crossbow: {
    item: { name: "Crossbow", desc: "Almost silent. Slow to reload. Shoots bolts." },
    w: {
      name: "Crossbow",
      dmg: 65,
      range: 260,
      cd: 1.8,
      spread: 0.04,
      noise: 3,
      ranged: true,
      ammo: "bolts",
      len: 7,
      col: "#6a4a2a",
    },
  },
};
for (const [id, d] of Object.entries(NEW_W)) {
  ITEMS[id] = { name: d.item.name, stack: 1, weapon: true, desc: d.item.desc };
  WEAPONS[id] = d.w;
}
ITEMS.ammo_357 = {
  name: ".357 Rounds",
  stack: 30,
  use() {
    return { msg: "Ammo for the revolver.", consume: false };
  },
};
ITEMS.ammo_50 = {
  name: ".50 Rounds",
  stack: 10,
  use() {
    return { msg: "Ammo for the .50 rifle.", consume: false };
  },
};
ITEMS.bolts = {
  name: "Crossbow Bolts",
  stack: 20,
  use() {
    return { msg: "Bolts for the crossbow.", consume: false };
  },
};
ITEMS.ghillie = {
  name: "Ghillie Suit",
  stack: 1,
  wear: "coat",
  desc: "Shaggy camouflage. Lie still in grass or trees and you're almost invisible. Moving, running and shooting give you away.",
};
COATS.ghillie = { warm: 3, rain: 0.3, col: "#4a5a2e" };
Object.assign(PRICE, {
  machete: 30,
  sledge: 35,
  golf_club: 15,
  revolver: 160,
  smg: 260,
  dbshotgun: 150,
  sks: 300,
  mosin: 320,
  svd: 650,
  battle: 700,
  m82: 1400,
  crossbow: 220,
  ammo_357: 6,
  ammo_50: 30,
  bolts: 8,
  ghillie: 450,
});
if (typeof BM_POOL !== "undefined")
  BM_POOL.push("svd", "battle", "crossbow", "ghillie", "ammo_50", "ammo_357", "m82");
// sprites in hand
Object.assign(GUNS, {
  revolver: {
    L: 6,
    parts: [
      [0, 6, 0, "#6a6a6e"],
      [1, 3, -1, "#5a5a5e"],
      [1, 2, 1, "#3a3a3e"],
      [0, 0, 1, "#4a3020"],
      [0, 0, 2, "#4a3020"],
    ],
  },
  smg: {
    L: 8,
    parts: [
      [-2, 0, 0, "#1e1e1e"],
      [0, 5, 0, "#26282a"],
      [5, 8, 0, "#1a1a1a"],
      [1, 4, -1, "#333"],
      [3, 3, 1, "#1e1e1e"],
      [3, 3, 2, "#1e1e1e"],
      [3, 3, 3, "#1e1e1e"],
    ],
  },
  dbshotgun: {
    L: 12,
    parts: [
      [-3, 0, 0, "#5a3e28"],
      [-3, -2, 1, "#5a3e28"],
      [0, 3, 0, "#3a2e24"],
      [3, 12, 0, "#2a2a2a"],
      [3, 12, -1, "#333"],
      [0, 0, 1, "#3a2e24"],
    ],
  },
  sks: {
    L: 12,
    parts: [
      [-4, 0, 0, "#6a4424"],
      [-4, -2, 1, "#6a4424"],
      [0, 7, 0, "#6a4424"],
      [5, 12, 0, "#2a2a2a"],
      [1, 4, -1, "#3a3a3a"],
      [2, 2, 1, "#2a2a2a"],
    ],
  },
  mosin: {
    L: 14,
    parts: [
      [-4, 0, 0, "#5a4030"],
      [-4, -2, 1, "#5a4030"],
      [0, 8, 0, "#6a4a30"],
      [6, 14, 0, "#2e2e2e"],
      [2, 2, -1, "#8a8a8a"],
      [2, 3, -2, "#6a6a6a"],
    ],
  },
  svd: {
    L: 15,
    parts: [
      [-4, 0, 0, "#5a4020"],
      [-4, -3, 1, "#5a4020"],
      [0, 6, 0, "#3a3020"],
      [6, 15, 0, "#1e1e1e"],
      [1, 4, -1, "#2a2a2a"],
      [2, 2, 1, "#2a2a2a"],
      [2, 2, 2, "#2a2a2a"],
    ],
  },
  battle: {
    L: 12,
    parts: [
      [-4, 0, 0, "#2e2c26"],
      [-4, -2, 1, "#2e2c26"],
      [0, 6, 0, "#2e2c26"],
      [6, 12, 0, "#1a1a1a"],
      [1, 5, -1, "#3a3a36"],
      [3, 3, 1, "#1e1e1e"],
      [3, 3, 2, "#1e1e1e"],
      [3, 3, 3, "#1e1e1e"],
    ],
  },
  m82: {
    L: 17,
    parts: [
      [-5, 0, 0, "#2a2c2a"],
      [-5, -3, 1, "#2a2c2a"],
      [0, 8, 0, "#2a2c2a"],
      [0, 8, -1, "#353735"],
      [8, 17, 0, "#1a1a1a"],
      [16, 17, -1, "#1a1a1a"],
      [16, 17, 1, "#1a1a1a"],
      [4, 4, 1, "#222"],
      [4, 4, 2, "#222"],
    ],
  },
  crossbow: {
    L: 7,
    parts: [
      [-3, 0, 0, "#6a4a2a"],
      [0, 7, 0, "#6a4a2a"],
      [6, 6, -3, "#3a3a3a"],
      [6, 6, -2, "#3a3a3a"],
      [6, 6, -1, "#3a3a3a"],
      [6, 6, 1, "#3a3a3a"],
      [6, 6, 2, "#3a3a3a"],
      [6, 6, 3, "#3a3a3a"],
      [1, 6, -1, "#c8c0a0"],
    ],
  },
});
for (const a of ["sup_rifle", "scope_4x"]) ATTACH[a].fits.push("sks", "svd", "battle", "mosin");
ATTACH.scope_8x.fits.push("svd", "mosin", "m82");
ATTACH.scope_12x.fits.push("svd", "m82");
ATTACH.red_dot.fits.push("smg", "battle", "dbshotgun");
ATTACH.sup_pistol.fits.push("smg");
ATTACH.gun_light.fits.push("smg");
// icons
{
  const mk = (f) => {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 16;
    const g = c.getContext("2d");
    f((x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    });
    return c.toDataURL();
  };
  const long = (stock, body, barrel, mag, scope) =>
    mk((p) => {
      p(0, 8, 4, 2, stock);
      p(0, 10, 2, 2, stock);
      p(4, 7, 6, 3, body);
      p(10, 8, 6, 1, barrel);
      if (mag) p(7, 10, 2, 3, mag);
      if (scope) {
        p(5, 5, 5, 2, "#141414");
      }
    });
  ICONS.machete = mk((p) => {
    for (let i = 0; i < 10; i++) p(4 + i, 12 - i, 2, 2, "#b8bcc0");
    p(1, 13, 4, 2, "#3b2a1c");
    p(13, 2, 2, 1, "#d8dce0");
  });
  ICONS.sledge = mk((p) => {
    for (let i = 0; i < 10; i++) p(2 + i, 14 - i, 1, 1, "#7a5a38");
    p(9, 1, 6, 5, "#5a5e62");
    p(9, 1, 6, 1, "#7a7e82");
  });
  ICONS.golf_club = mk((p) => {
    for (let i = 0; i < 12; i++) p(2 + i, 1 + i, 1, 1, "#c8ccd0");
    p(12, 12, 3, 3, "#9a9ea2");
    p(1, 0, 2, 3, "#2a2a2a");
  });
  ICONS.revolver = mk((p) => {
    p(3, 6, 10, 2, "#6a6a6e");
    p(5, 8, 4, 2, "#5a5a5e");
    p(3, 8, 2, 5, "#4a3020");
    p(12, 5, 1, 1, "#555");
  });
  ICONS.smg = mk((p) => {
    p(2, 6, 11, 3, "#26282a");
    p(13, 7, 2, 1, "#1a1a1a");
    p(7, 9, 2, 5, "#1e1e1e");
    p(1, 7, 2, 2, "#333");
    p(4, 9, 2, 2, "#333");
  });
  ICONS.dbshotgun = long("#5a3e28", "#3a2e24", "#2a2a2a", null, false);
  ICONS.sks = long("#6a4424", "#6a4424", "#2a2a2a", "#2a2a2a", false);
  ICONS.mosin = long("#5a4030", "#6a4a30", "#2e2e2e", null, false);
  ICONS.svd = long("#5a4020", "#3a3020", "#1e1e1e", "#2a2a2a", true);
  ICONS.battle = long("#2e2c26", "#2e2c26", "#1a1a1a", "#1e1e1e", false);
  ICONS.m82 = mk((p) => {
    p(0, 7, 4, 3, "#2a2c2a");
    p(4, 6, 7, 4, "#353735");
    p(11, 7, 5, 2, "#1a1a1a");
    p(14, 6, 2, 4, "#1a1a1a");
    p(5, 4, 5, 2, "#141414");
    p(7, 10, 2, 3, "#222");
  });
  ICONS.crossbow = mk((p) => {
    p(2, 7, 11, 2, "#6a4a2a");
    p(11, 2, 2, 12, "#3a3a3a");
    p(4, 6, 8, 1, "#c8c0a0");
    p(2, 9, 2, 3, "#6a4a2a");
  });
  const box = (c, t) =>
    mk((p) => {
      p(2, 5, 12, 9, c);
      p(2, 5, 12, 2, "#2a2a22");
      p(4, 8, 8, 3, t);
    });
  ICONS.ammo_357 = box("#5a4a3a", "#c8a040");
  ICONS.ammo_50 = box("#3a3e30", "#e0c060");
  ICONS.bolts = mk((p) => {
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < 10; i++) p(3 + i + k, 12 - i + k * 0, 1, 1, "#8a6a44");
      p(12 + k, 2, 2, 2, "#c8ccd0");
      p(3 + k, 12, 2, 2, "#c83a2a");
    }
  });
  ICONS.ghillie = mk((p) => {
    p(3, 2, 10, 12, "#4a5a2e");
    for (let i = 0; i < 14; i++)
      p(2 + ((i * 5) % 12), 1 + ((i * 7) % 13), 2, 2, i % 2 ? "#5e6e36" : "#3a4624");
    p(1, 5, 2, 6, "#4a5a2e");
    p(13, 5, 2, 6, "#4a5a2e");
  });
}
// sounds: new guns borrow the nearest real sound; the crossbow just thunks
if (window.SFX) {
  const g0 = SFX.gun,
    map = {
      revolver: "pistol",
      smg: "pistol",
      dbshotgun: "shotgun",
      sks: "rifle",
      mosin: "rifle",
      svd: "sniper",
      battle: "ak47",
      m82: "sniper",
      crossbow: "pistol",
    };
  SFX.gun = function (id, x, y, supp) {
    lastShotAt = performance.now();
    g0(id,x,y,supp,map[id]||id);
  };
}
let lastShotAt = 0;
// loot: spread the new guns through the world
const addLoot = (k, rows) => {
  if (LOOT[k]) LOOT[k].table.push(...rows);
};
addLoot("hardware", [
  ["machete", 2],
  ["sledge", 2],
]);
addLoot("kitchen", [["machete", 1]]);
addLoot("cabinet", [["golf_club", 1]]);
addLoot("gunsafe", [
  ["revolver", 2],
  ["ammo_357", 3],
  ["dbshotgun", 2],
  ["mosin", 2],
  ["sks", 1],
  ["crossbow", 1],
  ["bolts", 2],
]);
addLoot("cabinet_rich", [
  ["revolver", 1],
  ["ammo_357", 1],
  ["golf_club", 2],
]);
addLoot("raider", [
  ["revolver", 1],
  ["ammo_357", 2],
  ["machete", 1],
  ["dbshotgun", 1],
]);
addLoot("military", [
  ["sks", 2],
  ["svd", 1],
  ["smg", 1],
  ["battle", 1],
]);
addLoot("milarms", [
  ["svd", 1],
  ["battle", 1],
  ["smg", 2],
  ["sks", 2],
]);
addLoot("milcrate", [["ammo_50", 1]]);
for (const k of ["police", "cop", "policelocker"])
  addLoot(k, [
    ["smg", 1],
    ["revolver", 1],
    ["ammo_357", 2],
  ]);
// ---------------- the ghillie suit (and staying hidden) ----------------
function playerVisibility() {
  let v = 1;
  const e = player.equip || {},
    still = !player.moving,
    run = player.moving && (keys.shift || runHeld);
  if (e.coat === "ghillie") {
    v = still ? 0.32 : run ? 0.85 : 0.55;
    const t = map[idx(Math.floor(player.x / T), Math.floor(player.y / T))];
    if (t === TL.FOREST || t === TL.GRASS || t === TL.FIELD) v *= 0.75;
  }
  if (typeof skillLv === "function") v *= 1 - 0.06 * skillLv("stealth");
  if (performance.now() - lastShotAt < 3000) v = Math.max(v, 0.9);
  return v;
}
const _nearestFoeA = nearestFoe;
nearestFoe = function (a, range) {
  const f = _nearestFoeA(a, range);
  if (f !== player) return f;
  const v = playerVisibility();
  if (v >= 0.99) return f;
  const d = Math.hypot(player.x - a.x, player.y - a.y);
  if (d < 2.2 * T || d <= range * v) return f;
  player.dead = true;
  try {
    return _nearestFoeA(a, range);
  } finally {
    delete player.dead;
  }
};
const _raiderSeesA = raiderSees;
raiderSees = function (r, d) {
  const v = playerVisibility();
  if (v < 0.99 && d > 2.2 * T) {
    const dk = darkness(time);
    let range = (9 * (1 - dk) + 3.5 * dk) * T;
    if (d > range * v) return false;
  }
  return _raiderSeesA(r, d);
};
// a few tufts over the body so you can tell it's on
const _drawPlayerA = drawPlayer;
drawPlayer = function (g, x, y) {
  _drawPlayerA(g, x, y);
  if (player.equip && player.equip.coat === "ghillie") {
    const s = Math.floor(x * 7 + y * 3) & 7;
    for (let i = 0; i < 14; i++) {
      const dx = ((i * 5 + s) % 11) - 5,
        dy = -24 + ((i * 7) % 18);
      g.fillStyle = i % 3 ? "#4e5e30" : "#3a4624";
      g.fillRect(x + dx, y + dy, 2, 1 + (i % 2));
    }
  }
};
addLoot("milcrate", [["ghillie", 1]]);
addLoot("military", [["ghillie", 1]]);

// ---------------- helicopter crashes ----------------
// Every couple of days a military helicopter comes down somewhere on the island.
// You hear it (if you're within earshot) and get a rough marker. Smoke rises for a day.
// The wreck holds military crates with the rarest gear; it's guarded (bandits, or the
// infected crew in The Dead Arise). Wrecks burn out after 3 days.
LOOT.helicrash = {
  rolls: 3,
  chance: 0.9,
  table: [
    ["m82", 1],
    ["ammo_50", 3],
    ["svd", 3],
    ["battle", 3],
    ["m4", 3],
    ["ak47", 2],
    ["ghillie", 3],
    ["nvg", 2],
    ["vest_heavy", 2],
    ["mil_helmet", 3],
    ["pack_tac", 2],
    ["scope_12x", 1],
    ["scope_8x", 2],
    ["sup_rifle", 2],
    ["ammo_762", 4],
    ["ammo_556", 4],
    ["rifle_ammo", 4],
    ["mre", 4],
    ["firstaid", 3],
    ["batteries", 2],
  ]
    .concat(ITEMS.antibiotics ? [["antibiotics", 2]] : [])
    .filter((r) => ITEMS[r[0]]),
};
OBJ_NAMES.hccrate = "Military Crate";
OBJ_NAMES.hcwreck = "Helicopter Wreck";
let HC = null,
  hcNextDay = null;
function hcSiteOk(tx, ty) {
  if (ty > H - 75 || ty < 4 || tx < 4 || tx > W - 10) return false;
  for (let y = ty - 1; y < ty + 5; y++)
    for (let x = tx - 1; x < tx + 8; x++) {
      if (!inB(x, y)) return false;
      const i = idx(x, y),
        t = map[i];
      if (
        !walk[i] ||
        bld[i] >= 0 ||
        objGrid[i] ||
        t === TL.WATER ||
        t === TL.SEA ||
        t === TL.PIER ||
        t === TL.RAIL ||
        doors.has(i)
      )
        return false;
    }
  if (typeof radLevel === "function" && radLevel(tx * T, ty * T) > 0) return false;
  return true;
}
function hcBuild(st) {
  // st: {tx,ty,day,searched:[...], spawned}
  const o = addObj({ type: "hcwreck", x: st.tx, y: st.ty, w: 6, h: 3, solid: true, hc: true });
  for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 6; dx++) refreshWalk(st.tx + dx, st.ty + dy);
  st.objs = [o];
  const spots = [
    [st.tx - 1, st.ty + 3],
    [st.tx + 6, st.ty],
    [st.tx + 3, st.ty + 4],
  ];
  spots.forEach(([x, y], k) => {
    if (!inB(x, y) || objGrid[idx(x, y)]) return;
    const c = addObj({ type: "hccrate", x, y, solid: true, container: "helicrash", hc: true });
    if (st.searched && st.searched[k]) {
      c.searched = true;
      c.sday = day;
    }
    refreshWalk(x, y);
    st.objs.push(c);
  });
  HC = st;
}
function hcClear() {
  if (!HC) return;
  for (const o of HC.objs || []) if (objs.includes(o)) removeObj(o);
  markers = markers.filter((m) => !m.hc);
  HC = null;
}
function hcCrash(force) {
  hcClear();
  const ptx = Math.floor(player.x / T),
    pty = Math.floor(player.y / T);
  for (let a = 0; a < 400; a++) {
    const ang = Math.random() * 6.283,
      d = 90 + Math.random() * 260,
      tx = Math.round(ptx + Math.cos(ang) * d),
      ty = Math.round(pty + Math.sin(ang) * d);
    if (!hcSiteOk(tx, ty)) continue;
    hcBuild({ tx, ty, day, t0: day * 24 + time, searched: [], spawned: false });
    window.SFX?.cue29("helicrash",tx*T,ty*T,520,1);
    const dist = Math.hypot(tx - ptx, ty - pty),
      dir = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"][
        Math.round(Math.atan2(ty - pty, tx - ptx) / (Math.PI / 4) + 8) % 8
      ];
    const jx = (Math.random() - 0.5) * 40,
      jy = (Math.random() - 0.5) * 40;
    markers.push({
      x: (tx + 3 + jx) * T,
      y: (ty + 1 + jy) * T,
      home: false,
      hc: true,
      label: "✈ Crash (rough)",
    });
    toast(
      dist < 160
        ? `A helicopter screams overhead and goes down to the ${dir}. Black smoke rises. (rough spot marked on your map)`
        : `A distant boom to the ${dir} — a helicopter went down. (rough spot marked on your map)`,
    );
    tip(
      "heli",
      "Helicopter crash! Military crates with the best gear on the island — but you won't be the only one going for it. The wreck smokes for a day and burns out after three.",
    );
    return true;
  }
  return false;
}
function hcGuards() {
  if (!HC || HC.spawned) return;
  const cx = (HC.tx + 3) * T,
    cy = (HC.ty + 1.5) * T;
  if (Math.hypot(player.x - cx, player.y - cy) > 65 * T) return;
  HC.spawned = true;
  const n = 3 + Math.floor(Math.random() * 3);
  for (let i = 0; i < (TDA ? n + 3 : n); i++) {
    const sp = openSpot(cx, cy, 9);
    if (!sp) continue;
    if (TDA) {
      const z = spawnZed(sp[0], sp[1], { kind: "soldier", keep: true });
      z.hp *= 1.3;
      z.max = z.hp;
    } else {
      const r = raiderAt(sp[0], sp[1], {
        state: "guard",
        weapon: rpick(["ak47", "m4", "shotgun", "sks", "smg", "pistol"]),
      });
      r.hx = sp[0];
      r.hy = sp[1];
      r.ammo = 40;
      r.equip = { head: rpick(["mil_helmet", null]), body: rpick(["vest_light", "tac_vest", null]) };
    }
  }
}
const _drawObjA = drawObj;
drawObj = function (g, o, sx, sy, now) {
  const P = (a, b, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(sx + a, sy + b, w, h);
  };
  if (o.type === "hcwreck") {
    // scorched ground, burnt fuselage, broken tail boom, bent rotor
    g.fillStyle = "rgba(20,16,12,.75)";
    g.beginPath();
    g.ellipse(sx + 48, sy + 28, 58, 22, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(40,30,22,.6)";
    g.beginPath();
    g.ellipse(sx + 40, sy + 26, 40, 15, 0, 0, Math.PI * 2);
    g.fill();
    P(48, 14, 38, 7, "#6e7458");
    P(48, 14, 38, 2, "#8a9070");
    P(82, 4, 7, 18, "#6e7458");
    P(82, 4, 7, 3, "#8a9070");
    P(84, 20, 4, 6, "#2a2a2a");
    P(6, 4, 44, 30, "#6a7254");
    P(6, 4, 44, 5, "#8e9672");
    P(6, 30, 44, 4, "#464c38");
    P(10, 10, 14, 10, "#22282e");
    P(11, 11, 6, 4, "#5a7a8a");
    P(28, 10, 9, 8, "#22282e");
    P(16, 16, 22, 14, "#1c1a18");
    P(20, 20, 10, 8, "#0e0c0a");
    P(40, 12, 8, 18, "#3a3a32");
    P(-8, 10, 60, 3, "#2a2a2a");
    P(26, -8, 3, 44, "#2a2a2a");
    P(23, 8, 9, 7, "#3a3a3a");
    P(4, 36, 10, 4, "#2a2a2a");
    P(34, 36, 12, 4, "#2a2a2a");
    for (let k = 0; k < 6; k++) P(56 + k * 7, 26 + (k % 2) * 4, 4, 3, k % 2 ? "#5a4a36" : "#6a6a5a");
    const age = (day * 24 + time - (HC.t0 ?? HC.day * 24)) / 24;
    if (HC && age < 1.2) {
      const t = now / 1000;
      for (let k = 0; k < 9; k++) {
        const ph = (t * 0.25 + k / 9) % 1,
          x = 34 + Math.sin(t * 0.7 + k) * 6 * ph + ph * 20,
          y = 10 - ph * 160,
          r = 6 + ph * 22;
        g.fillStyle = `rgba(${(40 + ph * 60) | 0},${(40 + ph * 60) | 0},${(40 + ph * 60) | 0},${(1 - ph) * 0.55})`;
        g.beginPath();
        g.arc(sx + x, sy + y, r, 0, Math.PI * 2);
        g.fill();
      }
      if (age < 0.4) {
        const f = (Math.sin(now / 80) + 1) / 2;
        P(18, 18, 10, 8, `rgba(255,${(140 + f * 60) | 0},40,.9)`);
        P(42, 16, 5, 5, "rgba(255,190,60,.85)");
        P(60, 22, 4, 3, "rgba(255,160,50,.8)");
      }
    }
    return;
  }
  if (o.type === "hccrate") {
    P(1, 0, 14, 14, "#4a5236");
    P(1, 0, 14, 2, "#5e6844");
    P(1, 6, 14, 1, "#363c28");
    P(6, 3, 4, 2, "#c8b040");
    if (o.searched) P(2, 2, 12, 3, "#1e1e1a");
    return;
  }
  _drawObjA(g, o, sx, sy, now);
};
const _lifeTickA = lifeTick;
lifeTick = function (dt) {
  _lifeTickA(dt);
  if (hcNextDay === null) hcNextDay = day + 1 + Math.floor(Math.random() * 2);
  if (day >= hcNextDay && time > 8 && time < 20) {
    hcNextDay = day + 2 + Math.floor(Math.random() * 2);
    hcCrash();
  }
  if (HC) {
    hcGuards();
    if (
      day * 24 + time - (HC.t0 ?? HC.day * 24) >= 72 &&
      Math.hypot(player.x - (HC.tx + 3) * T, player.y - (HC.ty + 1) * T) > 50 * T
    ) {
      hcClear();
    }
  }
};
const _serializeA = serialize;
serialize = function () {
  const s = _serializeA();
  s.hc = HC
    ? {
        tx: HC.tx,
        ty: HC.ty,
        day: HC.day,
        t0: HC.t0,
        spawned: HC.spawned,
        searched: (HC.objs || []).filter((o) => o.type === "hccrate").map((o) => !!o.searched),
      }
    : null;
  s.hcNext = hcNextDay;
  return s;
};
const _applySaveA = applySave;
applySave = function (s) {
  HC = null;
  _applySaveA(s);
  hcNextDay = s.hcNext ?? null;
  if (s.hc) {
    try {
      hcBuild({ ...s.hc });
    } catch (e) {}
  }
};
const _startGameA = startGame;
startGame = function () {
  HC = null;
  hcNextDay = null;
  _startGameA();
};
document.getElementById("btn-start").onclick = () => startGame();
// ---------------- medevac helicopters on hospital roofs ----------------
// One hospital always had one; now most hospitals with a helipad keep one on the roof.
// (Added last so older saves keep their vehicle order.)
const _placePeopleA = placePeople;
placePeople = function () {
  _placePeopleA();
  const first = TOWERS.find((b) => b.t === "hospital" && b.levels[b.floors - 1].pad);
  for (const b of TOWERS) {
    if (b === first || b.t !== "hospital") continue;
    const R = b.levels[b.floors - 1];
    if (!R.pad) continue;
    const r = mulberry32(b.id * 977 + 13);
    if (r() > 0.7) continue;
    const v = vehAt("heli", R.pad[0], R.pad[1], r() * 0.6 - 0.3, {
      col: r() < 0.5 ? "#d8d6ce" : "#e8e4dc",
      fuel: Math.round(15 + r() * 30),
    });
    v.medevac = true;
    v.flying = false;
    v.alt = 0;
    v.hp = Math.round(55 + r() * 45);
  }
};
