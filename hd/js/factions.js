"use strict";
// =====================================================================
// AFTER LIGHT v1.9 — factions you can join (or found), ranks, missions
// and raids.
//  · Every faction has an envoy waiting outside its stronghold. Talk to
//    them to join. Members aren't shot at by their own side.
//  · Orders from the envoy (supply runs, recon, clearing bandit camps,
//    hunting a rival faction) earn XP. Eight ranks: Recruit → General.
//  · Lieutenant and up lead strikes on bandit camps with a small squad;
//    a General leads the full raid on a rival stronghold. Win it and the
//    stronghold changes hands — its guards are now yours.
//  · Or found your own faction: name it, pick its colours, arm your
//    community and take the strongholds yourself.
// Loaded after island3.js.
// =====================================================================
const RANKS = ["Recruit", "Scout", "Soldier", "Sergeant", "Lieutenant", "Captain", "Major", "General"];
const RANK_XP = [0, 100, 250, 450, 700, 1000, 1400, 1900];
const LEADER_TITLES = ["Founder", "Chief", "Warlord", "Overlord"];
const FAC_INFO = {
  "Iron Covenant": {
    lead: "Commander Hale",
    pitch:
      "Order, discipline, a roof and three meals. We rebuild what the flare broke — by force if we must.",
  },
  "Red Hand": {
    lead: "Mama Rook",
    pitch: "Nobody owns anything anymore. We take what we need and we look after our own. Simple.",
  },
  "Ravenmoor Order": {
    lead: "Lord-Marshal Ashcombe",
    pitch:
      "The old castle stood for six hundred years. It will stand for six hundred more, with the worthy inside its walls.",
  },
  "Ridgeline Militia": {
    lead: "Major Kessler",
    pitch:
      "We were security contractors before the lights went out. We still are. The pay is just different now.",
  },
};
FAC_LOOK["Ridgeline Militia"] = { jacket: "#4a5236", pants: "#3e4030", head: "mil_helmet" };
const OWN_COLORS = [
  ["#2e5a8a", "Blue"],
  ["#8a6a1e", "Gold"],
  ["#2e6a3e", "Green"],
  ["#5a2e6a", "Purple"],
  ["#7a7a7a", "Grey"],
];
const theF = (f) => (/^the /i.test(f) ? f : "the " + f),
  TheF = (f) => {
    const t = theF(f);
    return t[0].toUpperCase() + t.slice(1);
  };
const freshFac = () => ({
  member: null,
  own: null,
  xp: 0,
  rep: {},
  mission: null,
  owned: {},
  strikes: 0,
  done: 0,
});
let FAC = freshFac(),
  RAID = null,
  ENVOYS = [];
const rankOf = (xp) => {
  let r = 0;
  for (let k = 0; k < RANK_XP.length; k++) if (xp >= RANK_XP[k]) r = k;
  return r;
};
function facRank() {
  return FAC.own ? LEADER_TITLES[Math.min(3, heldSites(FAC.member).length)] : RANKS[rankOf(FAC.xp)];
}
function rep(f) {
  return FAC.rep[f] || 0;
}
function addRep(f, v) {
  FAC.rep[f] = Math.max(-100, Math.min(100, rep(f) + v));
  const e = ENVOYS.find((n) => n.fac === f);
  if (e && rep(f) <= -40 && FAC.member !== f) e.state = "hostile";
}
function heldSites(f) {
  return FAC_SITES.filter((s) => s.fac === f);
}
function siteAlive(s) {
  return s.camps.some((c) => c.left !== 0);
}
function hqOf(f) {
  return heldSites(f)[0] || null;
}
function allFactions() {
  return [...new Set(FAC_SITES.map((s) => s.fac).concat(FAC.own ? [FAC.own.name] : []))];
}

// ---------------- who is on whose side ----------------
const isR = (e) => e !== player && e.camp !== undefined && e.speed !== undefined;
function facOf(e) {
  if (!e) return null;
  if (e === player) return FAC.member;
  if (e.fac) return e.fac;
  if (e.role === "member" && FAC.member) return FAC.member;
  return null;
}
function facHostile(a, c) {
  if (a.zed || c.zed) return !!a.zed !== !!c.zed;
  const fa = facOf(a),
    fc = facOf(c);
  if (fa && fc) return fa !== fc;
  if (isR(a) && isR(c)) return !!fa !== !!fc; // faction guards and bandits fight each other
  if ((fa && isR(a) && !isR(c) && c !== player) || (fc && isR(c) && !isR(a) && a !== player)) return false; // guards leave traders and drifters alone
  return isHostile(a, c);
}
const _nearestFoeF = nearestFoe;
nearestFoe = function (a, range) {
  if (!a || a.zed || a.calm) return _nearestFoeF(a, range);
  let best = null,
    bd = range;
  const consider = (c) => {
    if (!c || c === a || c.dead) return;
    if (!facHostile(a, c)) return;
    if (c.role === "trader" && a !== player && typeof insideSafe === "function" && insideSafe(c)) return;
    const d = Math.hypot(c.x - a.x, c.y - a.y);
    if (c === player && player.equip && player.equip.coat === "camo_jacket" && d > range * 0.7) return;
    if (d < bd && los(a.x, a.y - 10, c.x, c.y - 10)) {
      bd = d;
      best = c;
    }
  };
  if (!driving) consider(player);
  for (const r of raiders) consider(r);
  for (const n of npcs) if (n.active) consider(n);
  return best;
};
const _damageRaiderF = damageRaider;
damageRaider = function (r, dmg, ang, knock, src) {
  const by = src || player;
  if (by === player && r.fac && FAC.member && r.fac === FAC.member && raiders.includes(r) && !r.ffWarned) {
    r.ffWarned = true;
    FAC.strikes++;
    if (FAC.strikes >= 3) {
      toast(`You opened fire on your own people. ${TheF(FAC.member)} cast you out.`);
      leaveFaction(true);
    } else toast(`Hold your fire — that's one of ours! (warning ${FAC.strikes}/3)`);
  }
  _damageRaiderF(r, dmg, ang, knock, src);
};
const _killRaiderF = killRaider;
killRaider = function (r, ang) {
  const f = r.fac,
    byP = r.byPlayer;
  _killRaiderF(r, ang);
  if (f && byP) {
    if (FAC.member !== f) addRep(f, -6);
    const m = FAC.mission;
    if (m && m.type === "hunt" && m.target === f) {
      m.count = (m.count || 0) + 1;
      if (m.count >= m.n) toast(`Orders complete: ${m.n} ${f} fighters down. Report to your envoy.`);
    }
  }
  for (const fac of allFactions())
    if (
      fac !== FAC.member &&
      FAC_SITES.some((s) => s.fac === fac) &&
      !FAC_SITES.some((s) => s.fac === fac && siteAlive(s)) &&
      !FAC["broken_" + fac]
    ) {
      FAC["broken_" + fac] = true;
      toast(`${TheF(fac)} is broken — none of its strongholds still stand.`);
    }
};
const _damageNPCF = damageNPC;
damageNPC = function (n, dmg, ang, src) {
  _damageNPCF(n, dmg, ang, src);
  if (n.role === "envoy" && src === player && n.fac !== FAC.member) addRep(n.fac, -15);
};

// ---------------- envoys ----------------
function envoySpot(site) {
  const r = regions[site.ri];
  if (!r) return null;
  const g = site.camps[1] || site.camps[0],
    gx = Math.floor(g.x / T),
    gy = Math.floor(g.y / T);
  const out = (x, y) => x < r.x - 5 || y < r.y - 5 || x >= r.x + r.w + 5 || y >= r.y + r.h + 5;
  for (let rad = 0; rad < 60; rad++)
    for (let dy = -rad; dy <= rad; dy++)
      for (let dx = -rad; dx <= rad; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== rad) continue;
        const x = gx + dx,
          y = gy + dy;
        if (!inB(x, y) || !out(x, y)) continue;
        const i = idx(x, y);
        const t = map[i];
        if (
          t === TL.WALL ||
          t === TL.WINDOW ||
          t === TL.FENCE ||
          t === TL.WATER ||
          t === TL.SEA ||
          t === TL.ROCK ||
          t === TL.PIER ||
          bld[i] >= 0 ||
          objGrid[i] ||
          doors.has(i)
        )
          continue;
        if (regionId[i] !== 255 && regions[regionId[i]] && regions[regionId[i]].kind !== "farm") continue;
        return [x, y];
      }
  return null;
}
function placeEnvoys() {
  ENVOYS = [];
  const seen = new Set();
  FAC_SITES.forEach((s, k) => {
    if (seen.has(s.fac)) return;
    seen.add(s.fac);
    const sp = envoySpot(s);
    if (!sp) return;
    const F = FAC_LOOK[s.fac] || { jacket: "#555", pants: "#333" };
    const look = randomLookR(k % 2 ? "f" : "m", mulberry32(900 + k));
    look.jacket = F.jacket;
    look.jacketD = darkHex(F.jacket, 0.75);
    look.pants = F.pants;
    const n = {
      id: 3700000 + k,
      role: "envoy",
      fac: s.fac,
      site: s.name,
      name: (FAC_INFO[s.fac] || {}).lead || "Envoy",
      x: sp[0] * T + 8,
      y: sp[1] * T + 12,
      hx: sp[0] * T + 8,
      hy: sp[1] * T + 12,
      look,
      face: "down",
      phase: 0,
      moving: false,
      hp: 160,
      max: 160,
      weapon: "rifle",
      equip: { head: F.head || null, body: "vest_light" },
      state: "idle",
      t: 0,
      cd: 0,
      wind: 0,
      swingT: 0,
      hurtT: 0,
      alive: true,
      guard: true,
      path: null,
      pathT: 0,
      dead: false,
    };
    npcs.push(n);
    ENVOYS.push(n);
  });
}
const _placePeopleF = placePeople;
placePeople = function () {
  _placePeopleF();
  if (!isExpanded() && typeof factionCamp !== "undefined" && factionCamp) {
    factionCamp.fac = "Ridgeline Militia";
    FAC_SITES = [
      { fac: "Ridgeline Militia", name: FACTION_REGION, ri: factionCamp.ri, camps: [factionCamp] },
    ];
  } else if (!isExpanded()) FAC_SITES = [];
  for (const s of FAC_SITES) {
    s.orig = s.fac;
    const r = regions[s.ri];
    if (r) {
      r.fac = s.fac;
    }
  }
  placeEnvoys();
};
function applyOwnership() {
  for (const s of FAC_SITES) {
    const f = FAC.owned[s.name];
    if (!f) continue;
    s.fac = f;
    const r = regions[s.ri];
    if (r) {
      r.fac = f;
      if (r.faction) r.faction = f;
    }
    for (const c of s.camps) {
      c.fac = f;
      c.name = f;
    }
  }
  if (FAC.own) FAC_LOOK[FAC.own.name] = { jacket: FAC.own.color, pants: "#2a2a30", head: "mil_helmet" };
  for (const e of ENVOYS) {
    if (FAC.member !== e.fac && rep(e.fac) <= -40) e.state = "hostile";
    if (!heldSites(e.fac).length) e.dead = true;
  }
}

// ---------------- missions ----------------
const SUPPLY = [
  ["beans", 4, "canned food"],
  ["water", 4, "bottles of clean water"],
  ["bandage", 4, "bandages"],
  ["ammo", 24, "9mm rounds"],
  ["shells", 12, "shotgun shells"],
  ["scrap", 6, "scrap metal"],
  ["gascan", 2, "full gas cans"],
  ["firstaid", 1, "first aid kit"],
];
function rivals() {
  return allFactions().filter((f) => f !== FAC.member && heldSites(f).some(siteAlive));
}
function banditCamps() {
  return camps.filter((c) => c.kind !== "faction" && c.kind !== "base" && c.left !== 0);
}
function newMission() {
  const rk = rankOf(FAC.xp),
    opts = ["supply", "recon"];
  if (banditCamps().length) opts.push("clear", "clear");
  if (rivals().length && rk >= 2) opts.push("hunt");
  const t = opts[Math.floor(Math.random() * opts.length)];
  if (t === "supply") {
    const [id, n, what] = SUPPLY[Math.floor(Math.random() * SUPPLY.length)];
    const k = Math.ceil(n * (1 + rk * 0.15));
    return {
      type: "supply",
      id,
      n: k,
      what,
      xp: 55 + rk * 8,
      cash: 20 + rk * 6,
      text: `Bring ${k} ${what} to the stores.`,
    };
  }
  if (t === "recon") {
    const pool = [];
    for (const s of FAC_SITES)
      if (s.fac !== FAC.member) {
        const r = regions[s.ri];
        if (r) pool.push([s.name, r.x + r.w / 2, r.y + r.h / 2]);
      }
    for (const b of typeof milBases !== "undefined" ? milBases : [])
      pool.push([b.name, b.x0 + b.w / 2, b.y0 + b.h / 2]);
    for (const B of BUNKERS) pool.push([B.name, B.x, B.y]);
    for (const c of banditCamps()) pool.push([c.name, c.x / T, c.y / T]);
    if (!pool.length) return newMissionFallback();
    const p = pool[Math.floor(Math.random() * pool.length)];
    return {
      type: "recon",
      name: p[0],
      x: Math.round(p[1]),
      y: Math.round(p[2]),
      xp: 70 + rk * 8,
      cash: 25 + rk * 6,
      text: `Scout ${p[0]} — get within sight of it, then come back and report.`,
    };
  }
  if (t === "clear") {
    const cs = banditCamps().sort(
      (a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y),
    );
    const c = cs[Math.min(cs.length - 1, Math.floor(Math.random() * 3))];
    return {
      type: "clear",
      camp: c.id,
      name: c.name,
      x: Math.round(c.x / T),
      y: Math.round(c.y / T),
      xp: 130 + rk * 12,
      cash: 50 + rk * 10,
      text: `Wipe out the ${c.name}.`,
    };
  }
  const f = rivals()[Math.floor(Math.random() * rivals().length)],
    n = 3 + Math.floor(rk / 2);
  return {
    type: "hunt",
    target: f,
    n,
    count: 0,
    xp: 120 + rk * 12,
    cash: 45 + rk * 10,
    text: `Take down ${n} ${f} fighters.`,
  };
}
function newMissionFallback() {
  const [id, n, what] = SUPPLY[0];
  return { type: "supply", id, n, what, xp: 55, cash: 20, text: `Bring ${n} ${what} to the stores.` };
}
function missionDone(m) {
  if (!m) return false;
  if (m.type === "supply") return countItem(m.id) >= m.n;
  if (m.type === "recon") return !!m.reached;
  if (m.type === "clear") return !camps[m.camp] || camps[m.camp].left === 0;
  if (m.type === "hunt") return (m.count || 0) >= m.n;
  return false;
}
function missionProgress(m) {
  if (!m) return "";
  if (m.type === "supply") return ` (${Math.min(countItem(m.id), m.n)}/${m.n} in your bag)`;
  if (m.type === "recon") return m.reached ? " — done, report back" : "";
  if (m.type === "clear") return missionDone(m) ? " — done, report back" : "";
  if (m.type === "hunt") return ` (${m.count || 0}/${m.n})`;
  return "";
}
function setMissionMarker(m) {
  markers = markers.filter((k) => !k.mission);
  if (m && m.x !== undefined)
    markers.push({ x: m.x * T + 8, y: m.y * T + 8, home: false, mission: true, label: "Orders: " + m.name });
}
function addXP(v) {
  const before = rankOf(FAC.xp);
  FAC.xp += v;
  const after = rankOf(FAC.xp);
  if (!FAC.own && after > before) {
    toast(`Promoted to ${RANKS[after]}!`);
    window.SFX && SFX.ui && SFX.ui();
    if (after === 4)
      tip(
        "strike",
        "As a Lieutenant you can lead a strike on a bandit camp: ask your envoy to plan a raid. You get a squad of soldiers.",
      );
    if (after === 7)
      tip(
        "general",
        "General. You can now lead the full raid on a rival stronghold — win it and the place is yours.",
      );
  }
}
function payReward(m) {
  addXP(m.xp);
  addItem("cash", m.cash);
  const extra = rpick(["ammo", "shells", "bandage", "beans", "firstaid", "rifle_ammo"]);
  addItem(extra, extra === "ammo" ? 12 : extra === "shells" ? 6 : extra === "rifle_ammo" ? 6 : 1);
  addRep(FAC.member, 4);
  FAC.done++;
  toast(`Orders complete: +${m.xp} XP, $${m.cash} and some supplies.`);
}

// ---------------- raids ----------------
function squadSize(kind) {
  if (FAC.own) return 0;
  const rk = rankOf(FAC.xp);
  return kind === "site" ? 8 : rk >= 6 ? 5 : rk >= 5 ? 4 : 3;
}
function raidTargets() {
  const out = [],
    rk = rankOf(FAC.xp),
    leader = !!FAC.own;
  if (leader || rk >= 7)
    for (const s of FAC_SITES)
      if (s.fac !== FAC.member && siteAlive(s)) {
        const r = regions[s.ri];
        if (r)
          out.push({
            kind: "site",
            site: s,
            name: `${s.name} (${s.fac})`,
            x: r.x + r.w / 2,
            y: r.y + r.h / 2,
          });
      }
  if (leader || rk >= 4)
    for (const c of banditCamps()
      .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))
      .slice(0, 4))
      out.push({ kind: "camp", camp: c, name: c.name, x: c.x / T, y: c.y / T });
  return out;
}
function soldier(x, y, k) {
  const F = FAC_LOOK[FAC.member] || { jacket: "#4a4e40", pants: "#333" },
    look = randomLook(Math.random() < 0.75 ? "m" : "f");
  look.jacket = F.jacket;
  look.jacketD = darkHex(F.jacket, 0.75);
  look.pants = F.pants;
  const n = {
    id: 3800000 + Math.floor(Math.random() * 90000) * 10 + k,
    role: "member",
    squad: true,
    temp: true,
    name: rpick(["Pvt. ", "Cpl. ", "Pvt. ", "Sgt. "]) + rpick(FIRST),
    x,
    y,
    hx: x,
    hy: y,
    look,
    face: "down",
    phase: 0,
    moving: false,
    hp: 110,
    max: 110,
    weapon: rpick(["ak47", "rifle", "shotgun", "ak47", "pistol"]),
    equip: { head: F.head || "mil_helmet", body: "vest_light" },
    state: "follow",
    t: 0,
    cd: 0,
    wind: 0,
    swingT: 0,
    hurtT: 0,
    alive: true,
    path: null,
    pathT: 0,
    dead: false,
  };
  npcs.push(n);
  return n;
}
function startRaid(t) {
  if (RAID) {
    toast("A raid is already under way.");
    return;
  }
  let squad = [];
  if (FAC.own) {
    squad = npcs.filter((n) => n.role === "member" && !n.dead);
    squad.forEach((n) => (n.state = "follow"));
    const extra = heldSites(FAC.member).length * 3;
    for (let k = 0; k < extra; k++) {
      const sp = openSpot(player.x, player.y, 4);
      if (sp) squad.push(soldier(sp[0], sp[1], k));
    }
    if (!squad.length) {
      toast("You have nobody to lead. Recruit survivors into your community first.");
      return;
    }
  } else {
    const n = squadSize(t.kind);
    for (let k = 0; k < n; k++) {
      const sp = openSpot(player.x, player.y, 4);
      if (sp) squad.push(soldier(sp[0], sp[1], k));
    }
  }
  RAID = { t, squad, start: day * 24 + time, phase: "march" };
  window.SFX?.say31("radio_go",false);
  markers = markers.filter((k) => !k.raid);
  markers.push({ x: t.x * T + 8, y: t.y * T + 8, home: false, raid: true, label: "Raid: " + t.name });
  toast(`${squad.length} fighters fall in behind you. Target: ${t.name}. It's marked on your map.`);
  tip(
    "raid",
    "Your squad follows you and fights on its own. Get them to the target and wipe out every defender. If the whole squad falls, the raid fails.",
  );
}
function endRaid(win) {
  window.SFX?.say31(win?"radio_win":"radio_loss",false);
  const t = RAID.t;
  markers = markers.filter((k) => !k.raid);
  if (win) {
    if (t.kind === "site") {
      const s = t.site,
        old = s.fac;
      s.fac = FAC.member;
      FAC.owned[s.name] = FAC.member;
      const r = regions[s.ri];
      if (r) {
        r.fac = FAC.member;
        if (r.faction) r.faction = FAC.member;
      }
      for (const c of s.camps) {
        c.fac = FAC.member;
        c.name = FAC.member;
        c.left = -1;
        c.spawned = false;
      }
      for (const n of RAID.squad)
        if (!n.dead && n.squad) {
          n.dead = true;
          n.gone = true;
        }
      if (!FAC.own) {
        addXP(450);
        addItem("cash", 300);
      }
      addRep(FAC.member, 15);
      addRep(old, -40);
      toast(`${s.name} is taken! ${TheF(FAC.member)} flag flies over it now — the garrison is yours.`);
      if (!heldSites(old).length) {
        for (const e of ENVOYS) if (e.fac === old) e.dead = true;
      }
    } else {
      for (const n of RAID.squad)
        if (!n.dead && n.squad) {
          n.gone = true;
          n.dead = true;
        }
      if (!FAC.own) {
        addXP(200);
        addItem("cash", 120);
      }
      addRep(FAC.member, 6);
      toast(`The ${t.name} is wiped out. The squad heads home. +200 XP, $120.`);
    }
  } else {
    for (const n of RAID.squad)
      if (!n.dead && n.squad) {
        n.gone = true;
        n.dead = true;
      }
    toast("The raid has failed.");
  }
  RAID = null;
}
function tickRaid() {
  if (!RAID) return;
  const t = RAID.t;
  const alive = RAID.squad.filter((n) => !n.dead);
  if (!alive.length) {
    endRaid(false);
    return;
  }
  if (RAID.phase === "march" && Math.hypot(t.x * T - player.x, t.y * T - player.y) < 45 * T) {
    RAID.phase = "assault";
    toast("Target in sight. Squad — weapons free!");
  }
  const done = t.kind === "site" ? t.site.camps.every((c) => c.left === 0) : t.camp.left === 0;
  if (done) endRaid(true);
}

// ---------------- talking to an envoy ----------------
function joinFaction(f) {
  if (FAC.member) {
    toast("Leave your current faction first.");
    return;
  }
  FAC.member = f;
  FAC.xp = 0;
  FAC.strikes = 0;
  FAC.mission = null;
  addRep(f, 10);
  for (const o of allFactions()) if (o !== f) addRep(o, -10);
  toast(`You're one of ${theF(f)} now. Rank: Recruit. Their guards won't shoot you.`);
  tip(
    "joined",
    "Ask your envoy for orders to earn XP and climb the ranks. From Lieutenant you can lead strikes on bandit camps; as General you lead the full raid on a rival stronghold. The ⚑ button shows your faction status.",
  );
  for (const r of raiders)
    if (r.fac === f && r.foe === player) {
      r.foe = null;
      r.state = "guard";
    }
}
function leaveFaction(kicked) {
  const f = FAC.member;
  if (!f) return;
  if (RAID) endRaid(false);
  FAC.member = null;
  FAC.xp = 0;
  FAC.mission = null;
  FAC.strikes = 0;
  setMissionMarker(null);
  if (FAC.own) {
    FAC.own = null;
    toast(`${TheF(f)} is no more.`);
    for (const s of FAC_SITES)
      if (s.fac === f) {
        s.fac = s.orig;
        delete FAC.owned[s.name];
        const r = regions[s.ri];
        if (r) r.fac = s.orig;
        for (const c of s.camps) {
          c.fac = s.orig;
          c.name = s.orig;
        }
      }
  }
  addRep(f, kicked ? -60 : -25);
}
function envoyTalk(n) {
  const f = n.fac,
    I = FAC_INFO[f] || {},
    title = `${n.name} — ${f}`;
  if (n.state === "hostile") {
    openActions(title, [['"You\'ve spilled enough of our blood. Walk away while you still can."', null]]);
    return;
  }
  if (!heldSites(f).length) {
    openActions(title, [['"It\'s over. We lost everything."', null]]);
    return;
  }
  if (FAC.member && FAC.member !== f) {
    openActions(title, [
      [`"You wear the colours of ${theF(FAC.member)}. We have nothing to talk about."`, null],
    ]);
    return;
  }
  if (FAC.member !== f) {
    openActions(title, [
      [`"${I.pitch || "We hold this ground."}"`, null],
      [`Your standing with them: ${rep(f)}`, null],
      ...(rep(f) <= -20
        ? [['"Not after what you did. Earn it back first."', null]]
        : [[`Join ${theF(f)}`, () => joinFaction(f)]]),
      ["Leave", () => {}],
    ]);
    return;
  }
  const rk = rankOf(FAC.xp),
    m = FAC.mission,
    acts = [
      [
        `Rank: ${RANKS[rk]} · ${FAC.xp} XP${rk < 7 ? ` · next: ${RANKS[rk + 1]} at ${RANK_XP[rk + 1]}` : ""}`,
        null,
      ],
    ];
  if (m) {
    acts.push([`Orders: ${m.text}${missionProgress(m)}`, null]);
    if (missionDone(m))
      acts.push([
        m.type === "supply" ? `Hand over ${m.n} ${m.what}` : "Report: orders complete",
        () => {
          if (FAC.mission !== m || !missionDone(m)) return;
          if (m.type === "supply") takeItem(m.id, m.n);
          FAC.mission = null;
          setMissionMarker(null);
          payReward(m);
        },
      ]);
    acts.push([
      "Abandon these orders",
      () => {
        FAC.mission = null;
        setMissionMarker(null);
        addRep(f, -3);
        toast("Orders dropped.");
      },
    ]);
  } else
    acts.push([
      "Ask for orders",
      () => {
        const nm = newMission();
        FAC.mission = nm;
        setMissionMarker(nm);
        toast(`New orders: ${nm.text}`);
      },
    ]);
  const tg = raidTargets();
  if (tg.length && !RAID) acts.push(["Plan a raid", () => raidMenu(tg)]);
  if (RAID) acts.push([`Call off the raid on ${RAID.t.name}`, () => endRaid(false)]);
  acts.push([
    `Leave ${theF(f)}`,
    () =>
      openActions("Leave the faction?", [
        ["You lose your rank and they won't forget it.", null],
        ["Yes, leave", () => leaveFaction(false)],
        ["Stay", () => {}],
      ]),
  ]);
  openActions(title, acts);
}
function raidMenu(tg) {
  openActions("Plan a raid", [
    ["Pick a target. Your squad musters right here.", null],
    ...tg.map((t) => [`${t.kind === "site" ? "⚔ Full raid" : "✦ Strike"}: ${t.name}`, () => startRaid(t)]),
    ["Not now", () => {}],
  ]);
}
const _talkToF = talkTo;
talkTo = function (n) {
  if (n && n.role === "envoy") {
    envoyTalk(n);
    return;
  }
  _talkToF(n);
};

// ---------------- founding your own faction ----------------
function foundFaction() {
  if (FAC.member) {
    toast("Leave your current faction first.");
    return;
  }
  const members = npcs.filter((n) => n.role === "member" && !n.dead && !n.squad).length;
  if (members < 2) {
    openActions("Found a faction", [
      ["You need at least 2 people in your community to found a faction. Recruit survivors first.", null],
      ["OK", () => {}],
    ]);
    return;
  }
  let color = OWN_COLORS[0][0];
  const pickColor = () =>
    openActions("Faction colours", [
      ...OWN_COLORS.map(([c, n]) => [
        n,
        () => {
          color = c;
          askName();
        },
      ]),
    ]);
  const askName = () => {
    openActions("Name your faction", [
      ["Type a name, then confirm.", null],
      [
        "Found it",
        () => {
          const v = (document.getElementById("fac-name") || {}).value || "";
          const nm = v.trim().replace(/[<>]/g, "").slice(0, 24) || `${player.name}'s Band`;
          if (allFactions().includes(nm)) {
            toast("That name is taken.");
            return;
          }
          FAC.own = { name: nm, color };
          FAC.member = nm;
          FAC_LOOK[nm] = { jacket: color, pants: "#2a2a30", head: "mil_helmet" };
          for (const n of npcs)
            if (n.role === "member" && !n.dead) {
              n.look.jacket = color;
              n.look.jacketD = darkHex(color, 0.75);
            }
          toast(`${TheF(nm)} is founded. You lead it. Take a stronghold to make it count.`);
          tip(
            "own",
            "Your faction is your community. Use ⚑ → Plan a raid to lead everyone who follows you against a stronghold or a bandit camp. Each stronghold you hold adds 3 soldiers to every raid and raises your title.",
          );
        },
      ],
      ["Cancel", () => {}],
    ]);
    const inp = document.createElement("input");
    inp.id = "fac-name";
    inp.maxLength = 24;
    inp.placeholder = "e.g. The Lanterns";
    inp.style.cssText =
      "width:100%;padding:8px;margin:4px 0 8px;background:#0f0d0b;border:2px solid #3a322a;color:#e8dcc8;font-family:inherit;font-size:15px;box-sizing:border-box";
    const L = document.getElementById("act-list");
    L.insertBefore(inp, L.children[1]);
    setTimeout(() => inp.focus(), 50);
  };
  pickColor();
}

// ---------------- the ⚑ status panel ----------------
function factionMenu() {
  if (!running) return;
  const acts = [];
  if (!FAC.member) {
    acts.push([
      "You belong to no faction. Every faction has an envoy waiting outside its stronghold — talk to one to join.",
      null,
    ]);
    for (const f of allFactions()) {
      const e = ENVOYS.find((n) => n.fac === f && !n.dead);
      acts.push([
        `${f}: standing ${rep(f)}${
          heldSites(f).length
            ? ` · holds ${heldSites(f)
                .map((s) => s.name)
                .join(", ")}`
            : " · broken"
        }`,
        null,
      ]);
    }
    acts.push(["Found your own faction", foundFaction]);
    if (ENVOYS.length)
      acts.push([
        "Mark the envoys on my map",
        () => {
          markers = markers.filter((k) => !k.envoy);
          for (const e of ENVOYS)
            if (!e.dead)
              markers.push({ x: e.hx, y: e.hy, home: false, envoy: true, label: "Envoy: " + e.fac });
          toast("Envoys marked on your map.");
        },
      ]);
  } else {
    const held = heldSites(FAC.member);
    acts.push([`${FAC.member} · ${facRank()}${FAC.own ? " (leader)" : ` · ${FAC.xp} XP`}`, null]);
    if (!FAC.own) {
      const rk = rankOf(FAC.xp);
      acts.push([
        rk < 7 ? `Next rank: ${RANKS[rk + 1]} at ${RANK_XP[rk + 1]} XP` : "Highest rank reached.",
        null,
      ]);
    }
    acts.push([
      held.length ? `Holds: ${held.map((s) => s.name).join(", ")}` : "Holds no stronghold yet.",
      null,
    ]);
    if (FAC.mission) acts.push([`Orders: ${FAC.mission.text}${missionProgress(FAC.mission)}`, null]);
    if (RAID)
      acts.push([
        `Raid under way: ${RAID.t.name} · ${RAID.squad.filter((n) => !n.dead).length} fighters left`,
        null,
      ]);
    for (const f of allFactions())
      if (f !== FAC.member)
        acts.push([`${f}: standing ${rep(f)}${heldSites(f).length ? "" : " · broken"}`, null]);
    if (FAC.own) {
      const tg = raidTargets();
      if (!RAID && tg.length) acts.push(["Plan a raid", () => raidMenu(tg)]);
      if (RAID) acts.push(["Call off the raid", () => endRaid(false)]);
      acts.push([
        "Disband your faction",
        () =>
          openActions("Disband?", [
            ["Your strongholds go back to their old owners.", null],
            ["Disband", () => leaveFaction(false)],
            ["Keep it", () => {}],
          ]),
      ]);
    } else {
      const e = ENVOYS.find((n) => n.fac === FAC.member && !n.dead);
      if (e)
        acts.push([
          "Mark my envoy on the map",
          () => {
            markers = markers.filter((k) => !k.envoy);
            markers.push({ x: e.hx, y: e.hy, home: false, envoy: true, label: "Envoy: " + e.fac });
            toast("Your envoy is marked on the map.");
          },
        ]);
    }
  }
  acts.push(["Close", () => {}]);
  openActions("⚑ Factions", acts);
}
{
  const hb = document.querySelector(".hudbtns");
  if (hb) {
    const b = document.createElement("button");
    b.id = "btn-fac";
    b.textContent = "⚑";
    b.title = "Factions";
    hb.insertBefore(b, document.getElementById("btn-menu"));
    tap("btn-fac", () => factionMenu());
  }
}

// ---------------- per-frame bits ----------------
const _lifeTickF = lifeTick;
lifeTick = function (dt) {
  _lifeTickF(dt);
  const m = FAC.mission;
  if (m && m.type === "recon" && !m.reached && Math.hypot(m.x * T - player.x, m.y * T - player.y) < 18 * T) {
    m.reached = true;
    toast(`You've seen enough of ${m.name}. Report back to your envoy.`);
    setMissionMarker(null);
  }
  if (m && m.type === "clear" && !m.toldDone && missionDone(m)) {
    m.toldDone = true;
    toast("Orders complete. Report back to your envoy.");
    setMissionMarker(null);
  }
  tickRaid();
};
const _tickFacZoneF = tickFacZone;
tickFacZone = function () {
  const reg = regionAt(player.x, player.y),
    f = reg && reg.fac;
  if (f && FAC.member === f) {
    if (facZone !== f) toast(`${reg.name} — ${f} ground. Welcome back, ${facRank()}.`);
    facZone = f;
    return;
  }
  _tickFacZoneF();
};
const _tickFactionZoneF = tickFactionZone;
tickFactionZone = function () {
  if (
    FAC.member === "Ridgeline Militia" ||
    (factionCamp && factionCamp.fac && factionCamp.fac !== "Ridgeline Militia")
  ) {
    inFactionZone = true;
    return;
  }
  _tickFactionZoneF();
};
const _dmlF = drawMilitaryLabels;
drawMilitaryLabels = function (g, ox, oy, s) {
  _dmlF(g, ox, oy, s);
  if (!isExpanded()) {
    for (const S of FAC_SITES) {
      const r = regions[S.ri];
      if (!r) continue;
      const own = S.fac === FAC.member;
      if (!own && S.fac === "Ridgeline Militia") continue;
      g.font = `${Math.round(11 * dpr)}px 'Pixelify Sans', monospace`;
      g.textAlign = "center";
      g.fillStyle = own ? "#8ae08a" : "#ff7a6a";
      g.fillText((own ? "⚑ " : "☠ ") + S.fac, ox + (r.x + r.w / 2) * s, oy + (r.y + r.h) * s + 10 * dpr);
    }
  }
};

// ---------------- save / load / new game / death ----------------
const _serializeF = serialize;
serialize = function () {
  const s = _serializeF();
  s.fac9 = {
    member: FAC.member,
    own: FAC.own,
    xp: FAC.xp,
    rep: FAC.rep,
    mission: FAC.mission,
    owned: FAC.owned,
    strikes: FAC.strikes,
    done: FAC.done,
  };
  return s;
};
const _applySaveF = applySave;
applySave = function (s) {
  RAID = null;
  FAC = freshFac();
  _applySaveF(s);
  if (s.fac9) Object.assign(FAC, s.fac9);
  applyOwnership();
  markers = markers.filter((m) => !m.raid);
  setMissionMarker(FAC.mission);
};
const _startGameF = startGame;
startGame = function () {
  FAC = freshFac();
  RAID = null;
  _startGameF();
  markers = markers.filter((k) => !k.raid && !k.mission && !k.envoy);
};
document.getElementById("btn-start").onclick = () => startGame();
const _lifeDieF = lifeDie;
lifeDie = function () {
  if (RAID) endRaid(false);
  _lifeDieF();
};
