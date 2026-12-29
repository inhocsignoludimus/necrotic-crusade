"use strict";
// =====================================================================
// AFTER LIGHT v1.11 — bases under attack, and bases for the factions.
//  · Your base draws attention. Every day the threat grows with its size;
//    sooner or later bandits, a horde (The Dead Arise) or a rival faction
//    come for it. A Watch Post warns you two hours ahead. If you're near,
//    you fight it out with your guards; if you're away, your people hold
//    the line on their own — or lose supplies, facilities and lives.
//  · Every faction runs its stronghold the same way: stores, facilities,
//    morale, and raids on each other. Members can work for it.
//  · Joining a faction you pick a role: Soldier and Scout fight; Farmer,
//    Medic, Cook, Mechanic and Quartermaster don't. Peaceful members work
//    shifts in the stronghold, take supply orders, and rival guards leave
//    them be (until they shoot someone).
//  · A faction you found makes your base its HQ.
// Loaded after skills.js.
// =====================================================================

// ---------------- attacks on your base ----------------
let SIEGE = null;
function builtNear(x, y, r) {
  return built.filter((b) => Math.hypot(b.x * T + 8 - x, b.y * T + 8 - y) < r * T).length;
}
function baseDefense() {
  const here = members().filter((n) => !crewOf(n).away && crewOf(n).job!=="plant52");
  let d = 2 + (BASE.fac.watch || 0) * 3 + Math.min(8, builtNear(BASE.x, BASE.y, 16) / 6);
  for (const n of here) {
    const g = crewOf(n).job === "guard",
      rg = WEAPONS[n.weapon] && WEAPONS[n.weapon].ranged;
    d +=
      (g ? 2 : 0.8) *
      (1 + (rg ? 1 : 0) + armorOf(n.equip) * 2) *
      (hasSkill(n, "Shooting") ? 1.25 : 1) *
      (n.hp / n.max);
  }
  return d * (0.7 + BASE.morale / 200);
}
function attackKind() {
  const enemies =
    typeof rivals === "function" && FAC.member ? rivals().filter((f) => rep(f) <= 0 || FAC.own) : [];
  if (TDA && Math.random() < 0.65) return { kind: "horde" };
  if (enemies.length && Math.random() < 0.45) return { kind: "faction", fac: rpick(enemies) };
  return { kind: "raiders" };
}
function attackSize(a) {
  const big = Math.min(1.8, 1 + day / 40);
  return Math.round(
    (a.kind === "horde"
      ? 7 + Math.random() * 7
      : a.kind === "faction"
        ? 5 + Math.random() * 3
        : 3 + Math.random() * 4) * big,
  );
}
function scheduleAttack() {
  const a = attackKind();
  a.n = attackSize(a);
  a.day = day;
  a.hour = Math.random() < 0.65 ? 20 + Math.random() * 6 : 9 + Math.random() * 9;
  if (a.hour >= 24) {
    a.hour -= 24;
    a.day = day + 1;
  }
  a.warned = false;
  a.dir = Math.random() * 6.283;
  BASE.attack = a;
}
function attackWho(a) {
  return a.kind === "horde"
    ? "a horde of the infected"
    : a.kind === "faction"
      ? theF(a.fac)
      : "a bandit war party";
}
function dirWord(ang) {
  return ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"][
    Math.round(ang / (Math.PI / 4) + 8) % 8
  ];
}
const _baseDayS = baseDay;
baseDay = function () {
  _baseDayS();
  const B = BASE;
  if (!B) return;
  const here = members().filter((n) => !crewOf(n).away).length;
  if (!B.attack) {
    B.threat =
      (B.threat || 0) +
      6 +
      here * 2 +
      Object.keys(B.fac).length * 2 +
      Math.min(10, day / 4) -
      (B.fac.watch || 0) * 3;
    if (day >= 3 && Math.random() * 100 < B.threat) {
      B.threat = 0;
      scheduleAttack();
    }
  }
};
function siegeSpawn() {
  const a = BASE.attack,
    cx = BASE.x,
    cy = BASE.y,
    list = [];
  for (let i = 0; i < a.n; i++) {
    let sp = null;
    for (let t = 0; t < 30 && !sp; t++) {
      const d = (30 + Math.random() * 10) * T,
        an = a.dir + (Math.random() - 0.5) * 0.9,
        x = cx + Math.cos(an) * d,
        y = cy + Math.sin(an) * d,
        tx = Math.floor(x / T),
        ty = Math.floor(y / T);
      if (inB(tx, ty) && walk[idx(tx, ty)] && bld[idx(tx, ty)] < 0) sp = [tx * T + 8, ty * T + 12];
    }
    if (!sp) continue;
    if (a.kind === "horde") {
      const z = spawnZed(sp[0], sp[1], { state: "search", tx: cx, ty: cy, keep: true });
      z.siege = true;
      list.push(z);
    } else {
      const w =
        a.kind === "faction"
          ? rpick(["ak47", "m4", "sks", "shotgun", "smg", "rifle"])
          : rpick(["pistol", "shotgun", "bat", "machete", "pipe", "revolver", "dbshotgun", "sks"]);
      const r = raiderAt(sp[0], sp[1], { state: "raid", tx: cx, ty: cy, weapon: w });
      r.ammo = 40;
      r.siege = true;
      if (a.kind === "faction") {
        r.fac = a.fac;
        const F = FAC_LOOK[a.fac];
        if (F) {
          r.look.jacket = F.jacket;
          r.look.jacketD = darkHex(F.jacket, 0.75);
          r.look.pants = F.pants;
          r.equip = { head: F.head || null, body: "vest_light" };
        }
        r.hp *= 1.3;
        r.max = r.hp;
      }
      list.push(r);
    }
  }
  SIEGE = { list, kind: a.kind, fac: a.fac, t: 0, stolen: {}, n: list.length };
  markers = markers.filter((m) => !m.siege);
  markers.push({
    x: cx + Math.cos(a.dir) * 34 * T,
    y: cy + Math.sin(a.dir) * 34 * T,
    home: false,
    siege: true,
    label: "⚔ Attack",
  });
  toast(
    `⚔ ${attackWho(a)[0].toUpperCase() + attackWho(a).slice(1)} is coming for your base from the ${dirWord(a.dir)}! (${list.length})`,
  );
  tip(
    "siege",
    "Your base is under attack. Your guards fight on their own; anyone who reaches the stockpile grabs what they can and runs. Kill them all to hold the base.",
  );
}
function siegeTick(dt) {
  const S = SIEGE;
  S.t += dt;
  S.list = S.list.filter((e) => raiders.includes(e) && !e.dead && e.hp > 0);
  for (const e of S.list) {
    const d = Math.hypot(e.x - BASE.x, e.y - BASE.y);
    if (e.sBest === undefined || d < e.sBest - T) {
      e.sBest = d;
      e.sT = 0;
    } else if (e.state !== "chase") {
      e.sT = (e.sT || 0) + dt;
      if (e.sT > 25 && d > 8 * T && Math.hypot(e.x - player.x, e.y - player.y) > 18 * T) {
        const k = raiders.indexOf(e);
        if (k >= 0) raiders.splice(k, 1);
        continue;
      }
    }
    if (e.zed) {
      if (e.state === "idle") {
        e.state = "search";
        e.lastX = BASE.x + (Math.random() - 0.5) * 4 * T;
        e.lastY = BASE.y + (Math.random() - 0.5) * 4 * T;
        e.seenT = 0;
      }
    } else if (e.state !== "chase") {
      if (e.loot) {
        if (d > 45 * T) {
          raiders.splice(raiders.indexOf(e), 1);
        }
        continue;
      }
      e.state = "raid";
      e.tx = BASE.x;
      e.ty = BASE.y;
    }
    if (d < 5 * T && e.state !== "chase") {
      e.atBase = (e.atBase || 0) + dt;
      if (e.zed) {
        if (e.atBase > 8) {
          e.atBase = 0;
          BASE.morale = Math.max(0, BASE.morale - 2);
        }
      } else if (e.atBase > 4 && !e.loot) {
        e.loot = true;
        const took = [];
        for (const k of ["food", "meds", "ammo", "mats", "fuel"]) {
          const v = Math.min(BASE.res[k], 2 + Math.floor(Math.random() * 5));
          if (v > 0) {
            BASE.res[k] -= v;
            S.stolen[k] = (S.stolen[k] || 0) + v;
            took.push(k);
          }
        }
        e.state = "raid";
        e.tx = e.x + Math.cos(BASE.attack ? BASE.attack.dir : 0) * 60 * T;
        e.ty = e.y + Math.sin(BASE.attack ? BASE.attack.dir : 0) * 60 * T;
        if (took.length) toast("Someone is running off with supplies from your stockpile!");
      }
    }
  }
  const left = S.list.filter((e) => !e.loot).length,
    far = Math.hypot(player.x - BASE.x, player.y - BASE.y) > 110 * T;
  if (!left || S.t > 420 || far) {
    const lost = Object.entries(S.stolen)
      .map(([k, v]) => `${v} ${RES[k].toLowerCase()}`)
      .join(", ");
    let msg;
    if (far && left) {
      siegeAbstract(left);
      msg = null;
    } else if (!lost) {
      BASE.morale = Math.min(100, BASE.morale + 8);
      msg = `⚔ The attack is beaten off! Your people cheer.`;
    } else {
      BASE.morale = Math.max(0, BASE.morale - 4);
      msg = `⚔ The attack is over. They got away with ${lost}.`;
    }
    for (const e of S.list) if (e.zed) e.keep = false;
    if (msg) {
      BASE.log.push(`Day ${day}: ${msg.slice(2)}`);
      toast(msg);
    }
    markers = markers.filter((m) => !m.siege);
    SIEGE = null;
    BASE.attack = null;
  }
}
function siegeAbstract(nLeft) {
  const a = BASE.attack || { kind: "raiders", n: nLeft },
    n = nLeft ?? a.n;
  const att = n * (a.kind === "horde" ? 1.2 : a.kind === "faction" ? 3 : 2.2),
    def = baseDefense() * (0.8 + Math.random() * 0.4),
    rep = [];
  const here = members().filter((m) => !crewOf(m).away);
  if (def >= att) {
    BASE.morale = Math.min(100, BASE.morale + 5);
    rep.push(`Your people fought off ${attackWho(a)} while you were away.`);
    if (here.length && Math.random() < 0.35) {
      const v = rpick(here);
      v.hp = Math.max(8, v.hp - 30);
      rep.push(`${v.name} was wounded.`);
    }
  } else {
    const heavy = att > def * 1.6;
    if (a.kind !== "horde") {
      const took = [];
      for (const k of ["food", "meds", "ammo", "fuel", "mats"]) {
        const v = Math.floor(BASE.res[k] * (heavy ? 0.5 : 0.3));
        if (v > 0) {
          BASE.res[k] -= v;
          took.push(`${v} ${RES[k].toLowerCase()}`);
        }
      }
      if (took.length) rep.push(`They took ${took.join(", ")}.`);
    }
    if (here.length && Math.random() < (heavy ? 0.6 : 0.3)) {
      const v = rpick(here);
      v.dead = true;
      v.alive = false;
      delete CREW[v.id];
      rep.push(`${v.name} was killed.`);
    } else if (here.length) {
      const v = rpick(here);
      v.hp = Math.max(8, v.hp - 40);
      rep.push(`${v.name} was badly hurt.`);
    }
    const fk = Object.keys(BASE.fac);
    if (fk.length && Math.random() < (heavy ? 0.6 : 0.3)) {
      const k = rpick(fk);
      BASE.fac[k]--;
      if (!BASE.fac[k]) delete BASE.fac[k];
      rep.push(`The ${FACS[k].name} was ${BASE.fac[k] ? "damaged" : "wrecked"}.`);
    }
    BASE.morale = Math.max(0, BASE.morale - (heavy ? 18 : 10));
    rep.unshift(
      `${attackWho(a)[0].toUpperCase() + attackWho(a).slice(1)} hit your base while you were away.`,
    );
  }
  BASE.log.push(`Day ${day}: ${rep.join(" ")}`);
  toast("🏠 " + rep.join(" "));
  BASE.attack = null;
}
function attackTick(dt) {
  if (!BASE) return;
  if (SIEGE) {
    siegeTick(dt);
    return;
  }
  const a = BASE.attack;
  if (!a) return;
  const now = day * 24 + time,
    at = a.day * 24 + a.hour;
  if (!a.warned && BASE.fac.watch && now >= at - 2 && now < at) {
    a.warned = true;
    toast(
      `🏠 Your lookout spots movement to the ${dirWord(a.dir)} of the base — ${attackWho(a)}. About two hours out.`,
    );
  }
  if (now >= at) {
    if (Math.hypot(player.x - BASE.x, player.y - BASE.y) < 80 * T && !player.inPocket) siegeSpawn();
    else siegeAbstract();
  }
}
// make sure attackers fight your people even if they're "drifters" to the faction code
const _facHostileS = facHostile;
facHostile = function (a, c) {
  if (
    (a.siege && (c === player || c.role === "member")) ||
    (c.siege && (a === player || a.role === "member"))
  )
    return true;
  if ((a.facAtk && c.facDef) || (c.facAtk && a.facDef)) return true;
  // peaceful faction members: rival guards leave you alone while your standing holds
  if (FAC.member && isPeaceful() && !(FAC.civBroken !== undefined && day - FAC.civBroken < 3)) {
    const other = a === player ? c : c === player ? a : null;
    if (
      other &&
      other.fac &&
      other.fac !== FAC.member &&
      !other.facAtk &&
      !other.siege &&
      rep(other.fac) > -20 &&
      other.foe !== player
    )
      return false;
  }
  return _facHostileS(a, c);
};

// ---------------- faction roles ----------------
const ROLES = {
  soldier: { name: "Soldier", fight: true, desc: "Combat orders, raids, the ranks of war." },
  scout: { name: "Scout", fight: true, desc: "Recon and supply runs. Fights when it has to." },
  farmer: { name: "Farmer", desc: "Works the fields: grows food for the faction." },
  medic: { name: "Medic", desc: "Treats the garrison in the infirmary." },
  cook: { name: "Cook", desc: "Keeps the stronghold fed and its morale up." },
  mechanic: { name: "Mechanic", desc: "Turns scrap into ammo and keeps things running." },
  quartermaster: { name: "Quartermaster", desc: "Runs the stores and the supply orders." },
};
const CIV_RANKS = ["Hand", "Worker", "Skilled", "Senior", "Foreman", "Overseer", "Steward", "Elder"];
function isPeaceful() {
  return FAC.member && !FAC.own && FAC.role && !ROLES[FAC.role].fight;
}
const _facRankS = facRank;
facRank = function () {
  if (isPeaceful()) return `${CIV_RANKS[rankOf(FAC.xp)]} ${ROLES[FAC.role].name}`;
  return _facRankS();
};
function roleMenu(after) {
  openActions(`Your role in ${theF(FAC.member)}`, [
    [
      "How do you want to serve? Peaceful roles never have to fight: rival guards leave you alone unless you shoot first.",
      null,
    ],
    ...Object.entries(ROLES).map(([k, R]) => [
      `${R.name}${R.fight ? " ⚔" : " ☮"} — ${R.desc}${FAC.role === k ? " ✓" : ""}`,
      () => {
        FAC.role = k;
        FAC.mission = null;
        setMissionMarker(null);
        toast(
          R.fight
            ? `You serve as a ${R.name.toLowerCase()}.`
            : `You serve as a ${R.name.toLowerCase()}. Work shifts at the stronghold (⚑) and take supply orders from your envoy.`,
        );
        if (after) after();
      },
    ]),
  ]);
}
const _joinFactionS = joinFaction;
joinFaction = function (f) {
  _joinFactionS(f);
  if (FAC.member === f) {
    FAC.role = null;
    setTimeout(() => roleMenu(), 120);
  }
};
const _leaveFactionS = leaveFaction;
leaveFaction = function (k) {
  _leaveFactionS(k);
  FAC.role = null;
};
// peaceful roles get peaceful orders
const CIV_SUPPLY = {
  farmer: [
    ["beans", 5, "canned food"],
    ["berries", 8, "handfuls of berries"],
    ["water", 5, "bottles of clean water"],
  ],
  medic: [
    ["bandage", 5, "bandages"],
    ["pills", 4, "painkillers"],
    ["firstaid", 1, "first aid kit"],
    ["vitamins", 3, "vitamins"],
  ],
  cook: [
    ["meat_cooked", 3, "cooked meat"],
    ["fish_cooked", 3, "cooked fish"],
    ["beans", 4, "canned food"],
  ],
  mechanic: [
    ["scrap", 8, "scrap metal"],
    ["nails", 8, "nails"],
    ["planks", 6, "planks"],
    ["repair_kit", 1, "repair kit"],
  ],
  quartermaster: [
    ["ammo", 20, "9mm rounds"],
    ["gascan", 2, "full gas cans"],
    ["water", 5, "bottles of clean water"],
    ["shells", 10, "shotgun shells"],
  ],
};
const _newMissionS = newMission;
newMission = function () {
  if (!isPeaceful() && FAC.role !== "scout") return _newMissionS();
  const rk = rankOf(FAC.xp);
  if (FAC.role === "scout") {
    for (let t = 0; t < 6; t++) {
      const m = _newMissionS();
      if (m.type === "recon" || m.type === "supply") return m;
    }
    return newMissionFallback();
  }
  const pool = CIV_SUPPLY[FAC.role] || SUPPLY,
    [id, n, what] = rpick(pool.filter((p) => ITEMS[p[0]])),
    k = Math.ceil(n * (1 + rk * 0.12));
  return {
    type: "supply",
    id,
    n: k,
    what,
    xp: 60 + rk * 8,
    cash: 22 + rk * 6,
    text: `Bring ${k} ${what} to the stores.`,
  };
};
const _raidTargetsS = raidTargets;
raidTargets = function () {
  return isPeaceful() ? [] : _raidTargetsS();
};
const _addXPS = addXP;
addXP = function (v) {
  const L = skillLv("leadership");
  _addXPS(Math.round(v * (1 + 0.1 * Math.max(0, L - 2))));
};
// shooting a rival as a peaceful member breaks your protection for a few days
const _damageRaiderS = damageRaider;
damageRaider = function (r, dmg, ang, knock, src) {
  if ((src || player) === player && r.fac && r.fac !== FAC.member && isPeaceful() && !r.facAtk && !r.siege) {
    if (FAC.civBroken === undefined || day - FAC.civBroken >= 3)
      toast("You fired on them. Their people won't treat you as a civilian for a while.");
    FAC.civBroken = day;
  }
  _damageRaiderS(r, dmg, ang, knock, src);
};

// ---------------- faction strongholds run like bases ----------------
let FBASES = {};
function siteCenter(s) {
  const r = regions[s.ri];
  return r ? [(r.x + r.w / 2) * T, (r.y + r.h / 2) * T] : s.camps[0] ? [s.camps[0].x, s.camps[0].y] : [0, 0];
}
function fbOf(f) {
  if (!f) return null;
  if (FAC.own && f === FAC.member) return BASE;
  let B = FBASES[f];
  if (!B) {
    const hq = hqOf(f);
    if (!hq) return null;
    const [x, y] = siteCenter(hq);
    B = FBASES[f] = {
      x,
      y,
      res: { food: 40, meds: 12, mats: 40, ammo: 120, fuel: 8 },
      fac: { watch: 1, bunks: 1 },
      morale: 65,
      log: [],
      lastDay: day,
      garrison: 8,
    };
  }
  const hq = hqOf(f);
  if (hq) {
    const [x, y] = siteCenter(hq);
    B.x = x;
    B.y = y;
  }
  return B;
}
function fbCap(B, k) {
  return Math.round(CAP0[k] * 3 * (1 + 0.5 * (B.fac.storage || 0)));
}
function nearHQ(f, r = 40) {
  const hq = hqOf(f);
  if (!hq) return false;
  const [x, y] = siteCenter(hq);
  return Math.hypot(player.x - x, player.y - y) < r * T;
}
function fbDay(f) {
  const B = fbOf(f);
  if (!B || B === BASE) return;
  const R = B.res,
    rep = [];
  // the faction runs itself: gathering, the garden, the workshop, meals
  const g = B.garrison || 8;
  R.food = Math.min(fbCap(B, "food"), R.food + 3 + 4 * (B.fac.garden || 0) + Math.floor(Math.random() * 4));
  R.mats = Math.min(fbCap(B, "mats"), R.mats + 2 + Math.floor(Math.random() * 4));
  R.ammo = Math.min(fbCap(B, "ammo"), R.ammo + 4 + (B.fac.workshop ? 12 : 0));
  R.meds = Math.min(fbCap(B, "meds"), R.meds + (Math.random() < 0.4 ? 1 : 0));
  const eat = Math.ceil((g / 2) * (B.fac.kitchen ? 0.75 : 1));
  if (R.food >= eat) {
    R.food -= eat;
    B.morale = Math.min(100, B.morale + 1 + (B.fac.kitchen ? 1 : 0));
  } else {
    R.food = 0;
    B.morale = Math.max(0, B.morale - 8);
    rep.push("Rations ran out.");
  }
  if (B.fac.watch) B.morale = Math.min(100, B.morale + 1);
  // they build what they can afford
  if (Math.random() < 0.5) {
    const want = Object.keys(FACS).filter(
      (k) => (B.fac[k] || 0) < 2 && (B.fac[k] || Object.keys(B.fac).length < FAC_SLOTS),
    );
    const k = want.length && rpick(want);
    if (k) {
      const c = FACS[k].cost[B.fac[k] || 0];
      if (R.mats >= c + 10) {
        R.mats -= c;
        B.fac[k] = (B.fac[k] || 0) + 1;
        rep.push(
          `They ${B.fac[k] > 1 ? "upgraded the" : /^[AEIOU]/.test(FACS[k].name) ? "built an" : "built a"} ${FACS[k].name}.`,
        );
      }
    }
  }
  B.garrison = 6 + 2 * (B.fac.bunks || 0);
  if (rep.length) {
    B.log.push(`Day ${day}: ${rep.join(" ")}`);
    if (B.log.length > 12) B.log.shift();
  }
}
// rival raids between factions
let FWAR = null; // live defence of a stronghold you belong to
function facWarDay() {
  const live = allFactions().filter((f) => heldSites(f).some(siteAlive));
  if (live.length < 2) return;
  if (Math.random() > 0.35) return;
  const att = rpick(live),
    def = rpick(live.filter((f) => f !== att));
  const Ba = fbOf(att),
    Bd = fbOf(def);
  if (!Ba || !Bd) return;
  const mine = FAC.member === def,
    hq = hqOf(def);
  if (!hq) return;
  if (mine && nearHQ(def, 90) && !FWAR && !SIEGE && !RAID) {
    facWarLive(att, def);
    return;
  }
  const aS =
      (Ba.garrison || 8) *
      (0.6 + Ba.morale / 200) *
      (1 + (Ba.res.ammo > 60 ? 0.2 : 0)) *
      (0.7 + Math.random() * 0.6),
    dS =
      ((Bd.garrison || 8) * (0.6 + Bd.morale / 200) + (Bd.fac.watch || 0) * 3) *
      (0.8 + Math.random() * 0.4) *
      1.15;
  let msg;
  if (aS > dS) {
    const took = Math.floor(Bd.res.food * 0.3),
      am = Math.floor(Bd.res.ammo * 0.3);
    Bd.res.food -= took;
    Bd.res.ammo -= am;
    Ba.res.food = Math.min(fbCap(Ba, "food"), Ba.res.food + took);
    Ba.res.ammo = Math.min(fbCap(Ba, "ammo"), Ba.res.ammo + am);
    Bd.morale = Math.max(0, Bd.morale - 12);
    Ba.morale = Math.min(100, Ba.morale + 6);
    msg = `${TheF(att)} raided ${hq.name} and carried off supplies.`;
  } else {
    Ba.morale = Math.max(0, Ba.morale - 8);
    Bd.morale = Math.min(100, Bd.morale + 5);
    msg = `${TheF(def)} beat back a raid by ${theF(att)} on ${hq.name}.`;
  }
  Bd.log.push(`Day ${day}: ${msg}`);
  Ba.log.push(`Day ${day}: ${msg}`);
  if (FAC.member === att || FAC.member === def) toast(`⚑ News: ${msg}`);
  if (FAC.own && def === FAC.member && BASE && !BASE.attack) {
    BASE.attack = {
      kind: "faction",
      fac: att,
      n: 5 + Math.floor(Math.random() * 4),
      day,
      hour: Math.min(23.5, time + 2 + Math.random() * 4),
      dir: Math.random() * 6.283,
      warned: false,
    };
  }
}
function facWarLive(att, def) {
  const hq = hqOf(def),
    [cx, cy] = siteCenter(hq),
    dir = Math.random() * 6.283,
    list = [],
    F = FAC_LOOK[att];
  const n = 7 + Math.floor(Math.random() * 5);
  for (let i = 0; i < n; i++) {
    let sp = null;
    for (let t = 0; t < 30 && !sp; t++) {
      const d = (34 + Math.random() * 10) * T,
        an = dir + (Math.random() - 0.5) * 0.8,
        x = cx + Math.cos(an) * d,
        y = cy + Math.sin(an) * d,
        tx = Math.floor(x / T),
        ty = Math.floor(y / T);
      if (inB(tx, ty) && walk[idx(tx, ty)] && bld[idx(tx, ty)] < 0) sp = [tx * T + 8, ty * T + 12];
    }
    if (!sp) continue;
    const r = raiderAt(sp[0], sp[1], {
      state: "raid",
      tx: cx,
      ty: cy,
      weapon: rpick(["ak47", "m4", "sks", "shotgun", "rifle", "smg"]),
    });
    r.ammo = 40;
    r.fac = att;
    r.facAtk = true;
    r.hp *= 1.3;
    r.max = r.hp;
    if (F) {
      r.look.jacket = F.jacket;
      r.look.jacketD = darkHex(F.jacket, 0.75);
      r.look.pants = F.pants;
      r.equip = { head: F.head || null, body: "vest_light" };
    }
    list.push(r);
  }
  FWAR = { att, def, list, cx, cy, t: 0, n: list.length, site: hq.name };
  markers = markers.filter((m) => !m.fwar);
  markers.push({
    x: cx + Math.cos(dir) * 36 * T,
    y: cy + Math.sin(dir) * 36 * T,
    home: false,
    fwar: true,
    label: `⚔ ${att}`,
  });
  toast(`⚔ ${TheF(att)} is attacking ${hq.name} from the ${dirWord(dir)}! Help defend it.`);
}
function fwarTick(dt) {
  const W_ = FWAR;
  W_.t += dt;
  W_.list = W_.list.filter((e) => raiders.includes(e) && e.hp > 0);
  for (const e of W_.list) {
    const d = Math.hypot(e.x - W_.cx, e.y - W_.cy);
    if (e.sBest === undefined || d < e.sBest - T) {
      e.sBest = d;
      e.sT = 0;
    } else if (e.state !== "chase") {
      e.sT = (e.sT || 0) + dt;
      if (e.sT > 25 && Math.hypot(e.x - player.x, e.y - player.y) > 18 * T) {
        e.hp = 0;
        const k = raiders.indexOf(e);
        if (k >= 0) raiders.splice(k, 1);
        continue;
      }
    }
    if (e.state !== "chase") {
      e.state = "raid";
      e.tx = W_.cx;
      e.ty = W_.cy;
    }
  }
  if (!W_.list.length || W_.t > 480 || Math.hypot(player.x - W_.cx, player.y - W_.cy) > 130 * T) {
    const won = !W_.list.length,
      Bd = fbOf(W_.def);
    if (won) {
      addXP(90);
      addRep(W_.def, 8);
      if (Bd) Bd.morale = Math.min(100, Bd.morale + 8);
      toast(`⚔ ${W_.site} holds! ${TheF(W_.att)} is beaten back. (+XP)`);
    } else {
      if (Bd) {
        Bd.res.food = Math.floor(Bd.res.food * 0.7);
        Bd.morale = Math.max(0, Bd.morale - 10);
      }
      for (const e of W_.list) {
        const k = raiders.indexOf(e);
        if (k >= 0) raiders.splice(k, 1);
      }
      toast(`⚔ The fight for ${W_.site} is over. ${TheF(W_.att)} got into the stores.`);
    }
    markers = markers.filter((m) => !m.fwar);
    FWAR = null;
  }
}
const _killRaiderS = killRaider;
killRaider = function (r, ang) {
  const fa = r.facAtk,
    byP = r.byPlayer;
  _killRaiderS(r, ang);
  if (fa && byP) addXP(12);
};
// shifts at the stronghold
function workShift() {
  const f = FAC.member,
    B = fbOf(f);
  if (!B) return;
  if (FAC.shiftDay !== day) {
    FAC.shifts = 0;
    FAC.shiftDay = day;
  }
  if ((FAC.shifts || 0) >= 2) {
    toast("You've worked two shifts today. Rest.");
    return;
  }
  const role = FAC.role,
    R = B.res;
  let out = "";
  if (role === "farmer") {
    const v = 6 + 2 * skillLv("farming") + (B.fac.garden ? 3 * B.fac.garden : 0);
    R.food = Math.min(fbCap(B, "food"), R.food + v);
    out = `You work the fields: +${v} food for the stores.`;
  } else if (role === "cook") {
    const v = Math.min(R.food, 4);
    R.food -= v;
    B.morale = Math.min(100, B.morale + 4 + skillLv("cooking"));
    out = `You cook for the garrison. Morale rises.`;
  } else if (role === "medic") {
    const used = R.meds > 0 ? 1 : 0;
    R.meds -= used;
    B.morale = Math.min(100, B.morale + 3 + skillLv("medicine"));
    for (const r of raiders)
      if (r.fac === f && Math.hypot(r.x - player.x, r.y - player.y) < 40 * T) r.hp = r.max;
    out = `You treat the wounded${used ? "" : " with what little there is"}.`;
  } else if (role === "mechanic") {
    if (R.mats < 3) {
      toast("Not enough materials in the stores (3).");
      return;
    }
    R.mats -= 3;
    const v = 15 + 3 * skillLv("mechanics");
    R.ammo = Math.min(fbCap(B, "ammo"), R.ammo + v);
    out = `You press ${v} rounds in the workshop.`;
  } else if (role === "quartermaster") {
    const k = rpick(["food", "meds", "mats", "ammo"]);
    const v = k === "ammo" ? 15 : 4;
    R[k] = Math.min(fbCap(B, k), R[k] + v);
    out = `You sort the stores and find ${v} more ${RES[k].toLowerCase()} than anyone knew about.`;
  } else {
    out = "You stand watch on the walls.";
    B.morale = Math.min(100, B.morale + 2);
  }
  FAC.shifts = (FAC.shifts || 0) + 1;
  FAC.shiftDay = day;
  time += 4;
  if (time >= 24) {
    time -= 24;
    day++;
  }
  player.hunger = Math.max(0, player.hunger - 8);
  player.thirst = Math.max(0, player.thirst - 10);
  addXP(
    30 +
      3 *
        skillLv(
          role === "farmer"
            ? "farming"
            : role === "medic"
              ? "medicine"
              : role === "cook"
                ? "cooking"
                : role === "mechanic"
                  ? "mechanics"
                  : "leadership",
        ),
  );
  addRep(f, 2);
  toast(out + " (4 hours, +XP)");
}
function fbMenu() {
  const f = FAC.member,
    B = fbOf(f);
  if (!B) {
    toast("Your faction holds no stronghold.");
    return;
  }
  const near = nearHQ(f),
    R = B.res,
    rk = rankOf(FAC.xp);
  const acts = [
    [
      `${hqOf(f).name} · morale ${Math.round(B.morale)} (${moraleWord(B.morale)}) · garrison ${B.garrison || 8}`,
      null,
    ],
    [
      Object.keys(RES)
        .map((k) => `${RES[k]} ${Math.floor(R[k])}`)
        .join(" · "),
      null,
    ],
    [
      `Facilities: ${
        Object.entries(B.fac)
          .map(([k, v]) => `${FACS[k].name}${v > 1 ? " II" : ""}`)
          .join(", ") || "none"
      }`,
      null,
    ],
  ];
  if (near) {
    acts.push([
      "Donate supplies from your bag (XP + standing)",
      () => {
        let got = 0;
        for (let i = 0; i < inv.length; i++) {
          const s = inv[i];
          if (!s) continue;
          for (const k in DEPOSIT) {
            const per = DEPOSIT[k][s.id];
            if (!per || s.id === player.weapon) continue;
            const n = s.qty;
            R[k] = Math.min(fbCap(B, k), R[k] + n * per);
            got += n * per;
            inv[i] = null;
            break;
          }
        }
        renderHotbar();
        if (got) {
          const D = (FAC.doa = FAC.doa && FAC.doa.day === day ? FAC.doa : { day, got: 0 }),
            xp = (v) => Math.min(80, Math.round(v * 1.5)),
            rep = (v) => Math.min(6, Math.ceil(v / 10)),
            antes = D.got;
          D.got += got;
          if (xp(D.got) > xp(antes)) addXP(xp(D.got) - xp(antes));
          if (rep(D.got) > rep(antes)) addRep(f, rep(D.got) - rep(antes));
          toast(`You hand over ${got} worth of supplies.`);
        } else toast("Nothing in your bag the stores take.");
      },
    ]);
    if (isPeaceful())
      acts.push([`Work a shift as ${ROLES[FAC.role].name.toLowerCase()} (4 hours)`, workShift]);
    else acts.push(["Stand a watch shift (4 hours)", workShift]);
    const canBuild = rk >= 3 || FAC.role === "mechanic";
    for (const [k, F] of Object.entries(FACS)) {
      const lv = B.fac[k] || 0;
      if (lv >= 2) continue;
      if (!lv && Object.keys(B.fac).length >= FAC_SLOTS) continue;
      const c = F.cost[lv];
      acts.push([
        `${lv ? "Upgrade" : "Build"} ${F.name} — ${c} materials from the stores${canBuild ? "" : " (Sergeant+, or Mechanic)"}`,
        canBuild
          ? () => {
              if (R.mats < c) {
                toast(`The stores have ${Math.floor(R.mats)} materials.`);
                return;
              }
              R.mats -= c;
              B.fac[k] = lv + 1;
              B.garrison = 6 + 2 * (B.fac.bunks || 0);
              addXP(40);
              toast(`${F.name} ${lv ? "upgraded" : "built"} for ${theF(f)}.`);
              fbMenu();
            }
          : null,
      ]);
    }
  } else acts.push(["Go to the stronghold to donate, work a shift or build.", null]);
  if (B.log.length)
    acts.push([
      "Faction news…",
      () =>
        openActions("News", [
          ...B.log
            .slice(-6)
            .reverse()
            .map((l) => [l, null]),
          ["Back", fbMenu],
        ]),
    ]);
  acts.push(["Back", factionMenu]);
  openActions(`⚑ ${f} — stronghold`, acts);
}
// add the new entries to the ⚑ panel and the envoy
const _factionMenuS = factionMenu;
factionMenu = function () {
  const oa = openActions;
  openActions = function (t, acts) {
    openActions = oa;
    if (FAC.member) {
      const k = acts.findIndex((a) => a[0] === "Close");
      const add = [];
      if (FAC.own) {
        add.push([BASE ? "Your base (HQ)…" : "Set up your HQ (🏠)", baseMenu]);
      } else {
        add.push([
          `Role: ${FAC.role ? ROLES[FAC.role].name : "none"} — change…`,
          () => roleMenu(factionMenu),
        ]);
        add.push(["Stronghold & stores…", fbMenu]);
      }
      if (FWAR) add.unshift([`⚔ ${FWAR.site} is under attack — ${FWAR.list.length} attackers left`, null]);
      acts.splice(k < 0 ? acts.length : k, 0, ...add);
    }
    oa(t, acts);
  };
  try {
    _factionMenuS();
  } finally {
    openActions = oa;
  }
};
const _envoyTalkS = envoyTalk;
envoyTalk = function (n) {
  if (FAC.member === n.fac && !FAC.role) {
    roleMenu(() => envoyTalk(n));
    return;
  }
  _envoyTalkS(n);
};
// your own faction's HQ is your base
const _foundFactionS = foundFaction;
foundFaction = function () {
  if (!BASE && !FAC.member) {
    openActions("Found a faction", [
      ["A faction needs a home. Set up your base first (🏠) — it becomes your HQ.", null],
      ["OK", () => {}],
    ]);
    return;
  }
  _foundFactionS();
};
const _baseMenuS = baseMenu;
baseMenu = function () {
  const oa = openActions;
  openActions = function (t, acts) {
    openActions = oa;
    if (BASE) {
      if (FAC.own) t = `🏠 ${FAC.member} HQ`;
      const a = BASE.attack;
      if (SIEGE)
        acts.splice(1, 0, [
          `⚔ Under attack — ${SIEGE.list.filter((e) => !e.loot).length} attackers left`,
          null,
        ]);
      else if (a && BASE.fac.watch && a.warned)
        acts.splice(1, 0, [`⚔ ${attackWho(a)} approaching from the ${dirWord(a.dir)}`, null]);
      acts.splice(2, 0, [
        `Defense ${Math.round(baseDefense())} · threat ${Math.round(BASE.threat || 0)}% (grows with the base; guards, walls and a Watch Post help)`,
        null,
      ]);
    }
    oa(t, acts);
  };
  try {
    _baseMenuS();
  } finally {
    openActions = oa;
  }
};
// ---------------- ticking, saving ----------------
let lastFacDay = null;
const _lifeTickS = lifeTick;
lifeTick = function (dt) {
  _lifeTickS(dt);
  try {
    attackTick(dt);
  } catch (e) {
    console.error(e);
  }
  if (FWAR)
    try {
      fwarTick(dt);
    } catch (e) {
      console.error(e);
      FWAR = null;
    }
  if (lastFacDay === null) lastFacDay = day;
  if (lastFacDay !== day && typeof allFactions === "function") {
    lastFacDay = day;
    try {
      for (const f of allFactions()) fbDay(f);
      facWarDay();
    } catch (e) {
      console.error(e);
    }
  }
};
const _serializeS = serialize;
serialize = function () {
  const s = _serializeS();
  if (SIEGE && BASE && BASE.attack) {
    const left = SIEGE.list.filter((e) => raiders.includes(e) && !e.loot && e.hp > 0).length;
    s.base = { ...BASE, attack: left ? { ...BASE.attack, n: left } : null };
  }
  s.fbases = FBASES;
  s.fac9.role = FAC.role || null;
  s.fac9.civBroken = FAC.civBroken;
  s.fac9.shifts = FAC.shifts || 0;
  s.fac9.shiftDay = FAC.shiftDay;
  s.fac9.doa = FAC.doa;
  s.lastFacDay = lastFacDay;
  return s;
};
const _applySaveS = applySave;
applySave = function (s) {
  SIEGE = null;
  FWAR = null;
  FBASES = {};
  _applySaveS(s);
  FBASES = s.fbases || {};
  lastFacDay = s.lastFacDay ?? null;
  if (FAC.member && !FAC.own && FAC.role === undefined) FAC.role = "soldier";
  if (BASE && BASE.attack && day * 24 + time > BASE.attack.day * 24 + BASE.attack.hour)
    ((BASE.attack.day = day), (BASE.attack.hour = Math.min(23.9, time + 0.5)));
  markers = markers.filter((m) => !m.siege && !m.fwar);
};
const _startGameS2 = startGame;
startGame = function () {
  SIEGE = null;
  FWAR = null;
  FBASES = {};
  lastFacDay = null;
  _startGameS2();
};
document.getElementById("btn-start").onclick = () => startGame();
