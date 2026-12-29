"use strict";
// =====================================================================
// AFTER LIGHT v1.0 — life in the world: difficulty, weather & cold,
// light diseases, food that spoils (fridges keep it), weapon wear,
// chest locks, loot that comes back, death & recovering your body,
// the Ridgeline Militia zone and one-time tips.
// Loaded after game.js; the hooks it fills are called from there.
// =====================================================================

// ---------------- Difficulty ----------------
const DIFFS = {
  casual: {
    name: "Casual",
    desc: "Relaxed. Hunger and thirst drop slowly, raiders hit softer, cold never hurts you. Loot comes back every 3 days.",
    needs: 0.6,
    dmg: 0.6,
    rhp: 0.8,
    raid: 1.6,
    cold: 0.5,
    coldHurt: 0,
    ill: 0.5,
    wear: 0.5,
    respawnDays: 3,
  },
  normal: {
    name: "Normal",
    desc: "The intended balance. Freezing slowly hurts you. Loot comes back every 5 days.",
    needs: 1,
    dmg: 1,
    rhp: 1,
    raid: 1,
    cold: 1,
    coldHurt: 0.04,
    ill: 1,
    wear: 1,
    respawnDays: 5,
  },
  survivor: {
    name: "Survivor",
    desc: "Harsh, DayZ-like. Everything drains faster, raiders hit hard, hordes are bigger. Loot comes back every 8 days.",
    needs: 1.3,
    dmg: 1.25,
    rhp: 1.15,
    raid: 0.8,
    cold: 1.3,
    coldHurt: 0.08,
    ill: 1.4,
    wear: 1.3,
    respawnDays: 8,
  },
};
let chosenDiff = "casual",
  gameDiff = "casual";
function diff(k) {
  const d = DIFFS[gameDiff] || DIFFS.normal;
  return d[k];
}
function setDiff(d) {
  chosenDiff = d;
  document.querySelectorAll("#diff-row .seg").forEach((b) => b.classList.toggle("on", b.dataset.d === d));
  document.getElementById("diff-desc").textContent = DIFFS[d].desc;
}
document.querySelectorAll("#diff-row .seg").forEach((b) => (b.onclick = () => setDiff(b.dataset.d)));
setDiff("casual");

// ---------------- Per-life state ----------------
function resetLife() {
  weather = { kind: "clear", hours: 5, int: 0, flash: 0, season: 0 };
  lifeHourAcc = 0;
  lastDay = day;
  deathMarks = 0;
}
function initPlayerLife() {
  player.wet = 0;
  player.cold = 0;
  player.vitT = 0;
  player.ill = { cold: 0 };
  player.coughT = 12;
  player.stats = { searched: 0, found: 0, walked: 0, start: day };
  player.lastPos = [player.x, player.y];
}
function lifeSave() {
  return {
    diff: gameDiff,
    weather,
    wet: player.wet,
    cold: player.cold,
    vitT: player.vitT,
    ill: player.ill,
    stats: player.stats,
    coat: player.equip.coat,
    tipsSeen: [...tipsSeen],
  };
}
function lifeLoad(L) {
  if (!player.stats) initPlayerLife();
  if (!L) {
    gameDiff = "normal";
    resetLife();
    return;
  }
  gameDiff = L.diff || "normal";
  if (L.weather) weather = L.weather;
  lastDay = day;
  Object.assign(player, {
    wet: L.wet || 0,
    cold: L.cold || 0,
    vitT: L.vitT || 0,
    ill: L.ill || { cold: 0 },
    stats: L.stats || player.stats,
  });
  if (L.coat) player.equip.coat = L.coat;
  player.lastPos = [player.x, player.y];
}

// ---------------- Weather ----------------
// kinds: clear, cloudy, rain, storm, snow (snow only in a cold spell)
const WX = {
  clear: { icon: "☀", name: "Clear", cloud: 0, rain: 0, snow: 0, temp: 0 },
  cloudy: { icon: "☁", name: "Cloudy", cloud: 0.45, rain: 0, snow: 0, temp: -2 },
  rain: { icon: "🌧", name: "Rain", cloud: 0.7, rain: 0.6, snow: 0, temp: -4 },
  storm: { icon: "⛈", name: "Storm", cloud: 0.9, rain: 1, snow: 0, temp: -6, storm: 1 },
  snow: { icon: "❄", name: "Snow", cloud: 0.6, rain: 0, snow: 0.8, temp: -14 },
};
let weather = { kind: "clear", hours: 5, int: 0, flash: 0, season: 0 },
  lifeHourAcc = 0,
  lastDay = 0,
  deathMarks = 0;
const COATS = {
  hoodie: { warm: 4, rain: 0.2, col: "#5e6268" },
  rain_jacket: { warm: 3, rain: 0.8, col: "#c8a028" },
  winter_coat: { warm: 11, rain: 0.45, col: "#2e4a6a" },
  camo_jacket: { warm: 6, rain: 0.5, col: "#4e5a38" },
};
function season() {
  return Math.sin(day / 9);
} // -1 cold spell … +1 warm spell
function pickWeather() {
  const cold = season() < -0.45;
  const w = cold
    ? [
        ["clear", 38],
        ["cloudy", 32],
        ["snow", 22],
        ["rain", 8],
      ]
    : [
        ["clear", 52],
        ["cloudy", 26],
        ["rain", 15],
        ["storm", 7],
      ];
  let r = Math.random() * w.reduce((a, b) => a + b[1], 0);
  for (const [k, v] of w) {
    if ((r -= v) < 0) return k;
  }
  return "clear";
}
function wx() {
  return WX[weather.kind] || WX.clear;
}
function rainAmount() {
  return wx().rain * weather.int;
}
function snowAmount() {
  return wx().snow * weather.int;
}
function temperature() {
  const base = 14 + 8 * Math.sin(((time - 9) / 24) * Math.PI * 2) + 6 * season();
  return Math.round(base + wx().temp * weather.int);
}
function weatherLabel() {
  return `${wx().icon} ${temperature()}°C`;
}
function tickWeather(dt, dh) {
  weather.hours -= dh;
  if (weather.hours <= 0) {
    const prev = weather.kind;
    weather.kind = pickWeather();
    weather.hours =
      weather.kind === "rain" || weather.kind === "storm" ? 1.5 + Math.random() * 3 : 2 + Math.random() * 5;
    if (weather.kind !== prev) weather.int = Math.min(weather.int, 0.15);
    if (weather.kind === "rain" || weather.kind === "storm") {
      toast(weather.kind === "storm" ? "A storm is rolling in." : "It starts to rain.");
      tip(
        "rain",
        "Rain soaks you when you're outside. Being wet and cold can give you a cold. Get under a roof, sit by a fire, or wear a rain jacket.",
      );
    }
    if (weather.kind === "snow") {
      toast("Snow is falling. It's going to be a cold one.");
      tip("snow", "Snow makes it very cold. A winter coat, a fire or a warm house will keep you going.");
    }
  }
  weather.int = Math.min(1, weather.int + dt / 25);
  if (wx().storm && Math.random() < dt / 14) weather.flash = 0.25;
  weather.flash = Math.max(0, weather.flash - dt);
}

// ---------------- Wet, cold & warmth ----------------
function sheltered() {
  if (driving) return !VEH_KINDS[driving.kind].water;
  return player.inB >= 0;
}
function nearFire() {
  for (const o of campObjs)
    if (
      o.type === "campfire" &&
      o.lit &&
      Math.hypot(o.x * T + 8 - player.x, o.y * T + 8 - player.y) < 3.2 * T
    )
      return true;
  const tx = Math.floor(player.x / T),
    ty = Math.floor(player.y / T);
  for (let y = ty - 2; y <= ty + 2; y++)
    for (let x = tx - 2; x <= tx + 2; x++) {
      if (!inB(x, y)) continue;
      const o = objGrid[idx(x, y)];
      if (o && o.type === "barrel" && o.light) return true;
    }
  return false;
}
function feltTemp() {
  const coat = COATS[player.equip.coat];
  let f = temperature() + (coat ? coat.warm : 0) - player.wet * 0.12;
  if (sheltered()) f += 6;
  if (player.inB >= 0 && poweredB.has(player.inB)) f += 4;
  if (nearFire()) f += 15;
  return f;
}
function tickExposure(dt) {
  const p = player,
    coat = COATS[p.equip.coat],
    block = coat ? coat.rain : 0,
    fire = nearFire();
  if (!sheltered() && (rainAmount() > 0 || snowAmount() > 0))
    p.wet = Math.min(100, p.wet + dt * (rainAmount() * 1.3 + snowAmount() * 0.5) * (1 - block));
  else p.wet = Math.max(0, p.wet - dt * (fire ? 2.5 : sheltered() ? 0.6 : darkness(time) > 0.5 ? 0.1 : 0.3));
  const f = feltTemp();
  if (f < 8) p.cold = Math.min(100, p.cold + dt * (8 - f) * 0.05 * diff("cold"));
  else p.cold = Math.max(0, p.cold - dt * ((f - 8) * 0.12 + 0.15));
  if (p.cold > 40)
    tip(
      "cold",
      "You're getting cold — stamina recovers slower. Find shelter, a fire, or wear a hoodie or coat.",
    );
  if (p.cold > 75 && diff("coldHurt")) {
    p.health -= dt * diff("coldHurt");
    if (p.health <= 0) p.cause = "cold";
  }
  if (p.wet > 15) tip("wet", "You're wet. Dry off indoors or next to a fire — wet clothes make you colder.");
}
function staminaRegenMul() {
  return player.cold > 40 ? 0.7 : 1;
}

// ---------------- Diseases (light) ----------------
function tickIllness(dt) {
  const p = player,
    ill = p.ill || (p.ill = { cold: 0 });
  if (p.vitT > 0) p.vitT -= dt;
  if (
    ill.cold <= 0 &&
    p.wet > 45 &&
    p.cold > 35 &&
    Math.random() < (dt / 200) * diff("ill") * (p.vitT > 0 ? 0.3 : 1)
  ) {
    ill.cold = 200 + Math.random() * 120;
    toast("You feel a cold coming on. *sniff*");
    tip(
      "ill",
      "You caught a cold: you'll cough now and then (raiders can hear it) and tire quicker. Stay warm and dry; vitamins help. It passes on its own.",
    );
  }
  if (ill.cold > 0) {
    const warm = p.cold < 10 && p.wet < 10;
    ill.cold -= dt * (warm ? 1.6 : 1) * (p.vitT > 0 ? 2 : 1);
    p.coughT -= dt;
    if (p.coughT <= 0) {
      p.coughT = 18 + Math.random() * 20;
      {
        const sn = Math.random() < 0.35;
        toast(sn ? "*ACHOO*" : "*cough cough*");
        window.SFX && SFX.cough(sn);
      }
      alertRaiders(p.x, p.y, 9 * T);
    }
    if (ill.cold <= 0) toast("Your cold has cleared up.");
  }
  if (p.sick > 0)
    tip(
      "food",
      "Food poisoning comes from raw meat, dirty water or rotten food. Charcoal tablets settle it; it also passes with time.",
    );
}

// ---------------- Food spoilage (fridges keep it fresh) ----------------
const PERISH = { meat_raw: 1.5, fish_raw: 1.2, meat_cooked: 3, fish_cooked: 2.5, berries: 3 };
function freshName(s) {
  const f = 1 - (s.age || 0) / PERISH[s.id];
  return f > 0.66 ? "fresh" : f > 0.33 ? "going stale" : "about to spoil";
}
function ageStack(arr, i, hours, cold) {
  const s = arr[i];
  if (!s || !PERISH[s.id]) return;
  s.age = (s.age || 0) + (hours / 24) * (cold ? 0 : 1);
  if (s.age >= PERISH[s.id]) {
    arr[i] = { id: "rotten", qty: s.qty };
    return true;
  }
}
function tickSpoil(hours) {
  let rot = false;
  for (let i = 0; i < inv.length; i++) if (ageStack(inv, i, hours, false)) rot = true;
  for (const o of objs)
    if (o.store) {
      const cold = o.type === "fridge" && isPowered(o);
      for (let i = 0; i < o.store.length; i++) ageStack(o.store, i, hours, cold);
    }
  for (const v of vehicles)
    if (v.store) for (let i = 0; i < v.store.length; i++) ageStack(v.store, i, hours, false);
  if (rot) {
    toast("Some of your food has gone rotten.");
    tip(
      "rot",
      "Raw and cooked meat, fish and berries spoil after a day or two. Keep them in a fridge in a house with power and they stay fresh.",
    );
    renderHotbar();
    if (invOpen) renderInvPanel();
  }
}
function openFridge(o) {
  if (!o.store) o.store = new Array(10).fill(null);
  if (!isPowered(o) && !o.store.some(Boolean)) {
    toast(
      "The fridge is dead. Power this house (generator, or solar + battery) and it keeps your food fresh.",
    );
    tip(
      "fridge",
      "Bring power to a house — a generator, or solar panels with a battery — and its fridge becomes storage that keeps food from spoiling.",
    );
    return;
  }
  if (!isPowered(o)) toast("No power — food in here will spoil.");
  openInventory(o);
}

// ---------------- Weapon wear ----------------
function weaponSlot() {
  if (!player || player.weapon === "fists") return null;
  return inv.find((s) => s && s.id === player.weapon) || null;
}
function condName(c) {
  return c <= 0 ? "ruined" : c < 25 ? "badly worn" : c < 60 ? "worn" : c < 90 ? "good" : "pristine";
}
function condMul() {
  const s = weaponSlot();
  if (!s || s.c === undefined) return 1;
  return s.c <= 0 ? 0.5 : s.c < 25 ? 0.8 : 1;
}
function wearWeapon(a) {
  const s = weaponSlot();
  if (!s) return;
  const before = s.c === undefined ? 100 : s.c;
  s.c = Math.max(0, before - a * diff("wear"));
  if (before >= 25 && s.c < 25) {
    toast(`Your ${ITEMS[s.id].name} is badly worn. A repair kit will fix it.`);
    tip(
      "wear",
      "Weapons wear out as you use them (the bar under the icon). Badly worn weapons hit softer. Repair kits — found or crafted — fix them.",
    );
  }
  if (before > 0 && s.c <= 0) toast(`Your ${ITEMS[s.id].name} is ruined — it barely works. Repair it.`);
  renderHotbarSoon();
}
let hbTimer = null;
function renderHotbarSoon() {
  if (hbTimer) return;
  hbTimer = setTimeout(() => {
    hbTimer = null;
    if (!buildMode) renderHotbar();
  }, 250);
}
function useRepairKit() {
  let s = weaponSlot();
  if (!s || s.c === undefined || s.c >= 100) {
    let worst = null;
    for (const x of inv)
      if (x && WEAPONS[x.id] && x.c !== undefined && x.c < 100 && (!worst || x.c < worst.c)) worst = x;
    s = worst;
  }
  if (!s) return { msg: "Nothing needs repairing.", consume: false };
  s.c = Math.min(100, (s.c || 0) + 60);
  return { msg: `Repaired your ${ITEMS[s.id].name} (${Math.round(s.c)}%).`, consume: true };
}
function lootProps(id) {
  return WEAPONS[id] && id !== "fists" ? { c: Math.round(35 + Math.random() * 65) } : {};
}

// ---------------- Chests: locks, raiders looting ----------------
const LOCKABLE = new Set(["storage", "stash"]); // placed chests; searched furniture is lockable too (see qol.js)
function openStorage(o) {
  if (o.code && !o.known) {
    askCode(`${OBJ_NAMES[o.type]} — enter the code`, (c) => {
      if (c === o.code) {
        o.known = true;
        openInventory(o);
      } else toast("Wrong code.");
    });
    return;
  }
  openInventory(o);
}
function storeExtras(sa) {
  // extra buttons under an open chest
  const o = openStore;
  if (!o || !canLock(o)) return;
  const b = document.createElement("button");
  if (!o.code) {
    b.textContent = `🔒 Add combination lock (${countItem("codelock")})`;
    b.onclick = () => {
      if (!hasItem("codelock")) {
        toast("You need a Combination Lock — craft one (3 scrap, 1 nail) or find one in hardware stores.");
        return;
      }
      const keep = o;
      askCode("Choose a 4-digit code", (c) => {
        takeItem("codelock", 1);
        keep.code = c;
        keep.known = true;
        toast(`Locked with ${c}. Don't forget it!`);
        openInventory(keep);
      });
    };
  } else {
    b.textContent = `🔓 Remove lock (code ${o.code})`;
    b.onclick = () => {
      o.code = null;
      addItem("codelock", 1);
      toast("Lock removed.");
      renderInvPanel();
    };
  }
  sa.appendChild(b);
}
let raidLootT = 0;
function tickRaidLoot(dt) {
  raidLootT += dt;
  if (raidLootT < 1) return;
  raidLootT = 0;
  for (const r of raiders) {
    if (r.state !== "raid" && r.camp !== -2) continue;
    const tx = Math.floor(r.x / T),
      ty = Math.floor((r.y - 3) / T);
    for (let y = ty - 1; y <= ty + 1; y++)
      for (let x = tx - 1; x <= tx + 1; x++) {
        if (!inB(x, y)) continue;
        const o = objGrid[idx(x, y)];
        if (!o || !canLock(o) || o.code || !o.store || !o.store.some(Boolean)) continue;
        if (Math.random() < 0.35) {
          const full = o.store.map((s, i) => (s ? i : -1)).filter((i) => i >= 0);
          const k = full[Math.floor(Math.random() * full.length)];
          const s = o.store[k];
          o.store[k] = null;
          if (!o.warned || performance.now() - o.warned > 20000) {
            o.warned = performance.now();
            toast(`A raider is looting your ${OBJ_NAMES[o.type].toLowerCase()}! (${ITEMS[s.id].name})`);
            tip("lock", "Raiders loot unlocked chests during raids. A Combination Lock keeps them out.");
          }
        }
      }
  }
}

// ---------------- Loot comes back ----------------
function respawnLoot() {
  const home = markers.find((m) => m.home);
  let n = 0;
  for (const o of objs) {
    if (o.id >= worldObjCount || !o.searched || !o.container || (o.store && o.store.some(Boolean))) continue;
    if (day - (o.sday || 0) < diff("respawnDays")) continue;
    if (Math.hypot(o.x * T - player.x, o.y * T - player.y) < 45 * T) continue;
    if (home && Math.hypot(o.x * T - home.x, o.y * T - home.y) < 20 * T) continue;
    o.searched = false;
    o.siphoned = false;
    n++;
  }
  chunkCache.clear();
  if (n > 40) {
    toast("Word is the towns have been restocked by drifters and the dead. Worth another look.");
    tip(
      "respawn",
      "Searched places fill up again after a few days — as long as you're not right next to them.",
    );
  }
}

// ---------------- Ridgeline Militia (a faction holding Eagle's Nest) ----------------
let factionCamp = null,
  inFactionZone = false;
const _placePeople = placePeople;
placePeople = function () {
  _placePeople();
  factionCamp = null;
  const ri = regions.findIndex((r) => r.name === FACTION_REGION);
  if (ri < 0) return;
  const r = regions[ri];
  r.faction = "Ridgeline Militia";
  for (const o of objs)
    if (o.container && regionId[idx(o.x, o.y)] === ri && o.id % 3 !== 2) o.container = "military";
  factionCamp = {
    id: camps.length,
    kind: "faction",
    ri,
    x: (r.x + r.w / 2) * T,
    y: (r.y + r.h / 2) * T,
    size: 10,
    left: -1,
    spawned: false,
    name: "Ridgeline Militia",
  };
  camps.push(factionCamp);
};
function factionAlive() {
  return factionCamp && factionCamp.left !== 0;
}
function militiaGear(r) {
  r.ammo = 30;
  r.max = r.hp = r.max * 1.35;
  r.militia = true;
  r.equip = {
    head: Math.random() < 0.8 ? "mil_helmet" : null,
    body: Math.random() < 0.5 ? "vest_heavy" : "vest_light",
  };
  r.look.jacket = "#4a5236";
  r.look.jacketD = "#363c26";
  r.look.pants = "#3e4030";
  r.look.mask = Math.random() < 0.5 ? "#2d2d2d" : null;
}
function tickFactionZone() {
  const reg = regionAt(player.x, player.y),
    inz = !!(reg && reg.faction && factionAlive());
  if (inz && !inFactionZone) {
    toast("Ridgeline Militia territory. They shoot on sight.");
    tip(
      "militia",
      "The Ridgeline Militia — ex-security contractors — hold this gated community. Their guards are well armed and armoured, but their stores are full of military gear.",
    );
  }
  inFactionZone = inz;
}

// ---------------- Death, your body, getting up again ----------------
function freeSpotNear(tx, ty) {
  for (let r = 0; r <= 6; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (groundOk(tx + dx, ty + dy)) return [tx + dx, ty + dy];
      }
  return null;
}
let deathInfo = null;
function lifeDie() {
  running = false;
  document.body.classList.remove("playing");
  aiming = false;
  leftHeld = false;
  attackHeld = false;
  if (driving) {
    player.x = driving.x;
    player.y = driving.y + 6;
  }
  driving = null;
  player.inVeh = null;
  player.onTower = null;
  const why =
    {
      raiders: "was killed by raiders",
      animal: "was killed by a wild animal",
      thirst: "died of thirst",
      bled: "bled out",
      sick: "died of a fever from bad food or water",
      starved: "starved",
      cold: "froze to death",
    }[player.cause] || "died";
  // everything you carried stays on your body
  const items = inv.filter(Boolean).map((s) => ({ ...s }));
  for (const k of ["head", "body", "back", "coat", "eyes"])
    if (player.equip[k]) items.push({ id: player.equip[k], qty: 1 });
  const tx = Math.floor(player.x / T),
    ty = Math.floor((player.y - 3) / T),
    sp = freeSpotNear(tx, ty);
  if (items.length && sp) {
    const o = placeObject("pcorpse", sp[0], sp[1], { pal: player.look });
    o.store = items;
    while (o.store.length < 12) o.store.push(null);
    markers.push({ x: sp[0] * T + 8, y: sp[1] * T + 8, home: false, corpse: true, label: "Your body" });
  }
  const st = player.stats || { searched: 0, found: 0, walked: 0, start: 4 },
    days = Math.max(1, day - (st.start || day) + 1);
  document.getElementById("dead-text").textContent = `${player.name} ${why} on day ${day}.`;
  document.getElementById("dead-stats").innerHTML = [
    ["Days survived", days],
    ["Raiders taken down", player.kills || 0],
    ["Places searched", st.searched],
    ["Items found", st.found],
    ["Distance walked", (st.walked / T / 1000).toFixed(1) + " km"],
    ["Difficulty", DIFFS[gameDiff].name],
  ]
    .map(([a, b]) => `<div>${a}<b>${b}</b></div>`)
    .join("");
  const home = markers.find((m) => m.home);
  document.getElementById("dead-note").textContent = items.length
    ? `Your gear is on your body, marked ✕ on the map${gameDiff === "casual" ? "" : " — get there before someone else does"}. ` +
      (gameDiff === "survivor"
        ? "You'll wake up somewhere random."
        : home
          ? "You'll wake up at home."
          : gameDiff === "casual"
            ? "You'll wake up in the nearest town."
            : "You'll wake up in a random town.")
    : "";
  document.getElementById("dead").style.display = "flex";
}
function respawn() {
  const home = markers.find((m) => m.home);
  let x, y;
  const towns = regions.filter((r) => r.kind === "city" || r.kind === "town");
  const townSpot = (r) => {
    spawnChoice = r.name;
    const [a, b] = findSpawn();
    return [a * T + 8, b * T + 12];
  };
  if (gameDiff !== "survivor" && home) {
    const [a, b] = freeSpotNear(Math.floor(home.x / T), Math.floor(home.y / T)) || [
      Math.floor(home.x / T),
      Math.floor(home.y / T),
    ];
    x = a * T + 8;
    y = b * T + 12;
  } else if (gameDiff === "casual") {
    const r = towns
      .slice()
      .sort(
        (a, b) =>
          Math.hypot(...regionCenter(a).map((v, i) => v * T - [player.x, player.y][i])) -
          Math.hypot(...regionCenter(b).map((v, i) => v * T - [player.x, player.y][i])),
      )[0];
    [x, y] = townSpot(r);
  } else [x, y] = townSpot(towns[Math.floor(Math.random() * towns.length)]);
  const keepStats = player.stats;
  const kills = player.kills;
  Object.assign(player, {
    x,
    y,
    health: 100,
    hunger: 85,
    thirst: 85,
    stamina: player.maxStamina,
    sick: 0,
    painkill: 0,
    ...freshBody(),
    weapon: "fists",
    lanternOn: false,
    cause: "starved",
    hurtT: 0,
    swing: null,
    atkCd: 0,
    equip: { head: null, body: null, back: null, coat: null, eyes: null },
  });
  initPlayerLife();
  player.stats.walked = keepStats.walked;
  player.kills = kills;
  inv = new Array(SLOTS).fill(null);
  search = null;
  if (gameDiff !== "survivor") {
    player.equip.back = "pack_small";
    addItem("knife", 1, { c: 70 });
    addItem("water", 1);
    addItem("beans", 1);
    player.weapon = "knife";
  }
  addItem("bandage", 1);
  raiders = raiders.filter((r) => Math.hypot(r.x - x, r.y - y) > 40 * T);
  cam.x = x;
  cam.y = y;
  enterGame(
    gameDiff === "survivor"
      ? "You wake up somewhere you don't recognise, with nothing."
      : "You come to, aching all over. Your things are still out there — check the map.",
  );
  setTimeout(
    () =>
      tip(
        "corpse",
        "Your body is marked with a red ✕ on the map (M). Go back and press E/USE on it to take your gear back.",
      ),
    3000,
  );
  saveGame(true);
}
document.getElementById("btn-respawn").onclick = respawn;

// ---------------- Main tick (called from sharedTick) ----------------
function lifeTick(dt) {
  if (!player.stats) initPlayerLife();
  const dh = dt * 0.05 * (OPTS.dayLen === "long" ? 0.5 : 1);
  tickWeather(dt, dh);
  tickExposure(dt);
  tickIllness(dt);
  tickRaidLoot(dt);
  tickFactionZone();
  lifeHourAcc += dh;
  if (lifeHourAcc >= 1) {
    tickSpoil(lifeHourAcc);
    lifeHourAcc = 0;
  }
  if (day !== lastDay) {
    lastDay = day;
    respawnLoot();
  }
  if (!driving) {
    const [lx, ly] = player.lastPos || [player.x, player.y];
    const d = Math.hypot(player.x - lx, player.y - ly);
    if (d < 40) player.stats.walked += d;
    player.lastPos = [player.x, player.y];
  } else player.lastPos = [player.x, player.y];
  // situational tips
  if (darkness(time) > 0.5)
    tip(
      "night",
      "Night is dark and dangerous. Matches, a lantern or a lit house help — and sleeping in a bed after 20:00 skips to morning (and saves).",
    );
  if (day >= 5 && hasItem("planks"))
    tip("build", "Press B (BUILD) to make walls, doors, a campfire or a Wooden Chest to stash your loot.");
  if (raiders.some((r) => Math.hypot(r.x - player.x, r.y - player.y) < 10 * T))
    tip(
      "raider",
      "Raiders! Hold right mouse / ATTACK to fight, or break line of sight and run. Ranged weapons are loud.",
    );
  if (player.equip.back === "pack_small" && invCap() - inv.slice(0, invCap()).filter(Boolean).length <= 2)
    tip(
      "full",
      "Your bags are nearly full. Stash things in a chest (BUILD → Storage) or find a bigger backpack.",
    );
}

// ---------------- HUD & panel bits ----------------
function hudLife(cs) {
  const p = player;
  if (!p.ill) return;
  if (p.wet > 60) cs.push("Soaked");
  else if (p.wet > 20) cs.push("Wet");
  if (p.cold > 75) cs.push('<span style="color:#8ac0ff">Freezing</span>');
  else if (p.cold > 40) cs.push('<span style="color:#8ac0ff">Cold</span>');
  if (p.ill.cold > 0) cs.push("Common cold");
  if (nvgActive()) cs.push(`<span style="color:#7aff8a">NV ${Math.round(p.nvgCharge)}%</span>`);
}
function lifeConds(st) {
  const p = player;
  if (!p.ill) return;
  if (p.wet > 20)
    st.push(
      `<i${p.wet > 60 ? ' class="bad"' : ""}>${p.wet > 60 ? "Soaked" : "Wet"} (${Math.round(p.wet)}%)</i>`,
    );
  if (p.cold > 40)
    st.push(
      `<i class="bad">${p.cold > 75 ? "Freezing" : "Cold"} — feels like ${Math.round(feltTemp())}°C</i>`,
    );
  if (p.ill.cold > 0) st.push('<i class="bad">Common cold</i>');
  if (p.vitT > 0) st.push("<i>Vitamins</i>");
}

// ---------------- Weather drawing ----------------
let drops = null;
function drawWeather(g, bw, bh, now, cx, cy) {
  const W_ = wx(),
    k = weather.int;
  if (k && W_.cloud) {
    g.fillStyle = `rgba(30,38,48,${W_.cloud * 0.28 * k})`;
    g.fillRect(0, 0, bw, bh);
  }
  const inside = player.inB >= 0 && !driving;
  const n = Math.round((W_.rain * 260 + W_.snow * 180) * k * (inside ? 0 : 1));
  if (n > 0) {
    if (!drops)
      drops = Array.from({ length: 400 }, () => ({
        x: Math.random(),
        y: Math.random(),
        s: 0.6 + Math.random() * 0.6,
      }));
    const t = now / 1000;
    if (W_.rain) {
      g.strokeStyle = "rgba(170,195,220,.45)";
      g.lineWidth = 1;
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const d = drops[i];
        const x = (((d.x * bw + t * 40 * d.s - cx * 0.3) % bw) + bw) % bw,
          y = (((d.y * bh + t * 260 * d.s) % bh) + bh) % bh;
        g.moveTo(x, y);
        g.lineTo(x - 2, y - 6 * d.s);
      }
      g.stroke();
    } else {
      g.fillStyle = "rgba(240,244,250,.85)";
      for (let i = 0; i < n; i++) {
        const d = drops[i];
        const x = (((d.x * bw + Math.sin(t * 1.3 + i) * 6 + t * 8) % bw) + bw) % bw,
          y = (((d.y * bh + t * 28 * d.s) % bh) + bh) % bh;
        g.fillRect(x, y, d.s > 1 ? 2 : 1, d.s > 1 ? 2 : 1);
      }
    }
  }
  if (k && W_.snow) {
    g.fillStyle = `rgba(235,240,248,${0.12 * k})`;
    g.fillRect(0, 0, bw, bh);
  }
  if (nvgActive()) {
    g.globalCompositeOperation = "multiply";
    g.fillStyle = "rgb(110,255,130)";
    g.fillRect(0, 0, bw, bh);
    g.globalCompositeOperation = "source-over";
    g.fillStyle = "rgba(120,255,140,.06)";
    for (let i = 0; i < 60; i++) g.fillRect((Math.random() * bw) | 0, (Math.random() * bh) | 0, 1, 1);
  }
  if (weather.flash > 0) {
    g.fillStyle = `rgba(230,235,255,${weather.flash * 1.6})`;
    g.fillRect(0, 0, bw, bh);
  }
}

// ---------------- Tips (one time each, can be switched off) ----------------
const tipsSeen = new Set(
  JSON.parse(
    (() => {
      try {
        return alStorage.getItem("afterlight_tips") || "[]";
      } catch (e) {
        return "[]";
      }
    })(),
  ),
);
if (OPTS.tips === undefined) OPTS.tips = true;
let tipT = null;
function tip(id, text) {
  if (!OPTS.tips || tipsSeen.has(id) || !running) return;
  tipsSeen.add(id);
  try {
    alStorage.setItem("afterlight_tips", JSON.stringify([...tipsSeen]));
  } catch (e) {}
  const el = document.getElementById("tip");
  document.getElementById("tip-text").textContent = text;
  el.style.display = "flex";
  clearTimeout(tipT);
  tipT = setTimeout(() => {
    el.style.display = "none";
  }, 11000);
}
document.getElementById("tip-x").addEventListener("pointerdown", (e) => {
  e.stopPropagation();
  document.getElementById("tip").style.display = "none";
});
{
  const cb = document.getElementById("o-tips");
  cb.checked = OPTS.tips;
  cb.onchange = () => {
    OPTS.tips = cb.checked;
    saveOpts();
    if (cb.checked) {
      tipsSeen.clear();
      try {
        alStorage.removeItem("afterlight_tips");
      } catch (e) {}
    }
  };
}

// ---------------- Wrap startGame / makePlayer so every new life gets its state ----------------
const _makePlayer = makePlayer;
makePlayer = function (...a) {
  _makePlayer(...a);
  initPlayerLife();
};
