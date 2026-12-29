"use strict";
// =====================================================================
// AFTER LIGHT v1.10 — your people and your base (State of Decay style).
//  · Every member of your community carries their own bag (16 slots) and
//    gear: open it to hand them a weapon, a vest, a helmet, a backpack, or
//    to take the loot they're carrying.
//  · Establish a base and run it: a stockpile (food, meds, materials, ammo,
//    fuel), facilities you build from materials (bunks, kitchen, garden,
//    infirmary, workshop, storage, watch post, radio room), jobs for your
//    people (guard, farmer, cook, medic, mechanic, scavenger), skills,
//    morale, and a report every morning.
// Loaded after saves.js.
// =====================================================================
const CREW = {};
const SKILLS = [
  "Cardio",
  "Shooting",
  "Medicine",
  "Gardening",
  "Cooking",
  "Mechanics",
  "Scavenging",
  "Leadership",
];
const JOBS = {
  guard: "Guard",
  farmer: "Farmer",
  cook: "Cook",
  medic: "Medic",
  mechanic: "Mechanic",
  scavenger: "Scavenger",
  follow: "Follows you",
};
const JOB_NEEDS = { farmer: "garden", cook: "kitchen", medic: "infirmary", mechanic: "workshop" };
const JOB_SKILL = {
  farmer: "Gardening",
  cook: "Cooking",
  medic: "Medicine",
  mechanic: "Mechanics",
  scavenger: "Scavenging",
  guard: "Shooting",
};
const FACS = {
  bunks: { name: "Bunks", cost: [15, 30], desc: "Beds for 2 more people per level." },
  kitchen: {
    name: "Kitchen",
    cost: [15, 30],
    desc: "Meals stretch the food: 25% less eaten (40% at level 2), and people are happier.",
  },
  garden: { name: "Garden", cost: [12, 25], desc: "Grows 3 food a day per level. Each farmer adds 2 more." },
  infirmary: {
    name: "Infirmary",
    cost: [20, 40],
    desc: "Patches up the injured every morning (1 med each). You can rest there to heal.",
  },
  workshop: {
    name: "Workshop",
    cost: [25, 45],
    desc: "Mechanics turn 2 materials into 10 rounds of ammo a day (level 2: also a repair kit).",
  },
  storage: { name: "Storage", cost: [10, 25], desc: "+50% stockpile space per level." },
  watch: {
    name: "Watch Post",
    cost: [20, 40],
    desc: "Guards spot trouble early: morale holds and raiders hesitate.",
  },
  radio: {
    name: "Radio Room",
    cost: [30, 50],
    desc: "Other survivors hear you: now and then someone turns up wanting to join, or a trader drops by.",
  },
};
const FAC_SLOTS = 6;
const RES = { food: "Food", meds: "Meds", mats: "Materials", ammo: "Ammo", fuel: "Fuel" };
const CAP0 = { food: 60, meds: 40, mats: 120, ammo: 300, fuel: 20 };
const DEPOSIT = {
  food: { beans: 2, chips: 1, soda: 1, water: 1, meat_cooked: 2, fish_cooked: 2, berries: 1, rabbit: 2 },
  meds: { bandage: 1, pills: 1, firstaid: 3, antibiotics: 2, vitamins: 1, charcoal: 1, splint: 1 },
  mats: { planks: 1, nails: 1, scrap: 1, cloth: 1, logs: 1, hide: 1 },
  ammo: { ammo: 1, shells: 1, rifle_ammo: 1, ammo_762: 1, ammo_556: 1 },
  fuel: { gascan: 5 },
};
let BASE = null;
const SK = (k) => (typeof skillLv === "function" ? skillLv(k) : 0);
function facCost(k, lv) {
  return Math.round(FACS[k].cost[lv] * (1 - 0.08 * SK("mechanics")));
}
const freshBase = (x, y) => ({
  x,
  y,
  res: { food: 6, meds: 2, mats: 10, ammo: 0, fuel: 0 },
  fac: {},
  morale: 60,
  log: [],
  lastDay: day,
});
function members() {
  return npcs.filter((n) => n.role === "member" && !n.squad && (!n.dead || crewOf(n).away));
}
function crewOf(n) {
  let c = CREW[n.id];
  if (!c) {
    const r = mulberry32(n.id * 31 + 7),
      s = SKILLS.slice();
    for (let i = s.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [s[i], s[j]] = [s[j], s[i]];
    }
    c = CREW[n.id] = {
      pack: Array(16).fill(null),
      job: "guard",
      skills: s.slice(0, 2),
      back: null,
      away: false,
    };
  }
  if (!n.equip) n.equip = { head: null, body: null };
  return c;
}
function bedCount() {
  return 3 + 2 * ((BASE && BASE.fac.bunks) || 0);
}
function capOf(k) {
  return Math.round(CAP0[k] * (1 + 0.5 * ((BASE && BASE.fac.storage) || 0)));
}
function nearBase(r = 30) {
  return BASE && Math.hypot(player.x - BASE.x, player.y - BASE.y) < r * T;
}
function moraleWord(m) {
  return m >= 80 ? "Thriving" : m >= 60 ? "Content" : m >= 40 ? "Uneasy" : m >= 20 ? "Miserable" : "Breaking";
}
function hasSkill(n, s) {
  return crewOf(n).skills.includes(s);
}
function basePost(k) {
  const a = k * 2.4,
    r = 3 + (k % 3) * 2;
  return [BASE.x + Math.cos(a) * r * T, BASE.y + Math.sin(a) * r * T];
}
function sendToJob(n) {
  const c = crewOf(n);
  if(c.job==="store45" && typeof community45!=="undefined" && community45.post(n))return;
  if (c.job === "follow") {
    n.state = "follow";
    return;
  }
  if (!BASE) {
    n.state = "follow";
    return;
  }
  const k = members().indexOf(n);
  const [x, y] = basePost(k < 0 ? 0 : k);
  n.state = "guard";
  n.hx = x;
  n.hy = y;
}

// ---------------- their bag and gear ----------------
function openCrewInv(n) {
  const c = crewOf(n),
    key = "crew_" + n.id;
  OBJ_NAMES[key] = `${n.name}'s bag`;
  openInventory({ type: key, store: c.pack, crew: n });
}
const isWear = (id, slot) => ITEMS[id] && ITEMS[id].wear === slot;
const isGun = (id) => WEAPONS[id] && id !== "fists";
function giveBack(n, id) {
  const c = crewOf(n);
  const k = c.pack.indexOf(null);
  if (k >= 0) {
    c.pack[k] = { id, qty: 1 };
    return;
  }
  if (addItem(id, 1)) {
    dropToGround([{ id, qty: 1 }]);
    toast(`No room — ${ITEMS[id].name} dropped.`);
  }
}
function crewEquip(n, i) {
  const c = crewOf(n),
    s = c.pack[i];
  if (!s) return;
  const id = s.id;
  if (isGun(id)) {
    c.pack[i] = null;
    if (n.weapon && n.weapon !== "fists") giveBack(n, n.weapon);
    n.weapon = id;
    toast(`${n.name} takes the ${ITEMS[id].name}.`);
  } else
    for (const slot of ["head", "body", "back"])
      if (isWear(id, slot)) {
        c.pack[i] = null;
        const old = slot === "back" ? c.back : n.equip[slot];
        if (old) giveBack(n, old);
        if (slot === "back") c.back = id;
        else n.equip[slot] = id;
        toast(`${n.name} puts on the ${ITEMS[id].name}.`);
        break;
      }
  renderInvPanel();
}
function crewUnequip(n, slot) {
  const c = crewOf(n);
  const id = slot === "weapon" ? n.weapon : slot === "back" ? c.back : n.equip[slot];
  if (!id || id === "fists") return;
  if (slot === "weapon") n.weapon = "fists";
  else if (slot === "back") c.back = null;
  else n.equip[slot] = null;
  giveBack(n, id);
  renderInvPanel();
}
const _storeExtrasB = storeExtras;
storeExtras = function (sa) {
  const o = openStore;
  if (!o || !o.crew) {
    _storeExtrasB(sa);
    return;
  }
  const n = o.crew,
    c = crewOf(n);
  const box = document.createElement("div");
  box.style.cssText = "font-size:12px;color:#c8b89a;margin:4px 0;line-height:1.5";
  const nm = (id) => (id && id !== "fists" ? (ITEMS[id] ? ITEMS[id].name : id) : "—");
  box.innerHTML = `<b style="color:#e8dcc8">${n.name}</b> · ${JOBS[c.job]} · ${c.skills.join(", ")} · health ${Math.round(n.hp)}/${n.max}<br>Weapon: ${nm(n.weapon)} · Head: ${nm(n.equip.head)} · Vest: ${nm(n.equip.body)} · Pack: ${nm(c.back)}`;
  sa.appendChild(box);
  const B = (t, fn) => {
    const b = document.createElement("button");
    b.textContent = t;
    b.onclick = fn;
    sa.appendChild(b);
  };
  c.pack.forEach((s, i) => {
    if (s && (isGun(s.id) || isWear(s.id, "head") || isWear(s.id, "body") || isWear(s.id, "back")))
      B(`Equip ${ITEMS[s.id].name}`, () => crewEquip(n, i));
  });
  for (const [slot, lab] of [
    ["weapon", "weapon"],
    ["head", "helmet"],
    ["body", "vest"],
    ["back", "pack"],
  ]) {
    const id = slot === "weapon" ? n.weapon : slot === "back" ? c.back : n.equip[slot];
    if (id && id !== "fists") B(`Take their ${lab} (${ITEMS[id].name})`, () => crewUnequip(n, slot));
  }
};
// a bigger pack = more slots in their bag
setInterval(() => {
  for (const id in CREW) {
    const c = CREW[id],
      want = 16 + (c.back ? ((PACK_SLOTS[c.back] || 8) / 2) | 0 : 0);
    while (c.pack.length < want) c.pack.push(null);
  }
}, 2000);
// their bag drops where they fall
const _damageNPCB = damageNPC;
damageNPC = function (n, dmg, ang, src) {
  const was = n.dead;
  _damageNPCB(n, dmg, ang, src);
  if (!was && n.dead && CREW[n.id]) {
    const c = CREW[n.id],
      items = c.pack
        .filter(Boolean)
        .concat(
          [n.equip && n.equip.head, n.equip && n.equip.body, c.back]
            .filter(Boolean)
            .map((id) => ({ id, qty: 1 })),
        );
    if (items.length) {
      const px = player.x,
        py = player.y;
      player.x = n.x;
      player.y = n.y;
      try {
        dropToGround(items);
      } finally {
        player.x = px;
        player.y = py;
      }
    }
    delete CREW[n.id];
  }
};

// ---------------- talking to a member ----------------
const _talkToB = talkTo;
talkTo = function (n) {
  if (!(n && n.role === "member" && !n.squad)) {
    _talkToB(n);
    return;
  }
  const oa = openActions;
  const c = crewOf(n);
  openActions = function (t, acts) {
    openActions = oa;
    const extra = [
      [`${JOBS[c.job]} · ${c.skills.join(", ")} · health ${Math.round(n.hp)}/${n.max}`, null],
      ["Open their bag and gear", () => openCrewInv(n)],
      ["Give them a job…", () => jobMenu(n)],
    ];
    const k = acts.findIndex((a) => /Part ways/.test(a[0]));
    acts.splice(k < 0 ? acts.length : k, 0, ...extra);
    oa(`${n.name} — community`, acts);
  };
  try {
    _talkToB(n);
  } finally {
    openActions = oa;
  }
};
function jobMenu(n) {
  const c = crewOf(n);
  openActions(`${n.name} — job`, [
    [`Skills: ${c.skills.join(", ")}`, null],
    ...Object.entries(JOBS).map(([k, v]) => {
      const need = JOB_NEEDS[k],
        miss = need && !(BASE && BASE.fac[need]);
      const tag = JOB_SKILL[k] && c.skills.includes(JOB_SKILL[k]) ? " ★" : "";
      return [
        `${v}${tag}${miss ? ` (needs a ${FACS[need].name})` : ""}${k === "scavenger" ? " — out for a day, brings back supplies" : ""}${c.job === k ? " ✓" : ""}`,
        miss
          ? null
          : () => {
              if (k !== "follow" && !BASE) {
                toast("Set up a base first (🏠 button).");
                return;
              }
              delete c.site45;delete c.prev45;delete c.plant52;delete c.plantPrev52;
              c.job = k;
              sendToJob(n);
              toast(
                k === "scavenger"
                  ? `${n.name} will head out at first light.`
                  : `${n.name}: ${v.toLowerCase()}.`,
              );
            },
      ];
    }),
    ["Back", () => {}],
  ]);
}

// ---------------- the base panel ----------------
function resLine() {
  const r = BASE.res;
  return Object.keys(RES)
    .map((k) => `${RES[k]} ${Math.floor(r[k])}/${capOf(k)}`)
    .join(" · ");
}
function dailyNeed() {
  const here = members().filter((n) => !crewOf(n).away).length,
    k = BASE.fac.kitchen || 0;
  return Math.ceil(here * (k >= 2 ? 0.6 : k ? 0.75 : 1) * (1 - 0.05 * Math.max(0, SK("cooking") - 1)));
}
function baseMenu() {
  if (!running) return;
  if (!BASE) {
    openActions("🏠 Base", [
      [
        "You have no base yet. Pick a defensible spot — a house, a walled yard, a rooftop — and set it up here. Your people will gather, the stockpile lives here, and you can build facilities.",
        null,
      ],
      [
        "Establish the base here",
        () => {
          BASE = freshBase(player.x, player.y);
          markers = markers.filter((m) => !m.home);
          markers.push({ x: player.x, y: player.y, home: true, label: "Base" });
          for (const n of members()) sendToJob(n);
          toast("Base established. Bring supplies back here and build it up.");
          tip(
            "base",
            "Deposit food, meds, materials, ammo and fuel into the stockpile. Every morning your people eat, work their jobs and report. Build facilities with materials; give people jobs from the base panel or by talking to them.",
          );
        },
      ],
      ["Not now", () => {}],
    ]);
    return;
  }
  const mem = members(),
    here = mem.filter((n) => !crewOf(n).away),
    used = Object.keys(BASE.fac).length;
  const acts = [
    [
      `Morale ${Math.round(BASE.morale)} (${moraleWord(BASE.morale)}) · People ${here.length}${mem.length > here.length ? ` (+${mem.length - here.length} away)` : ""} · Beds ${bedCount()} · Eats ${dailyNeed()} food/day`,
      null,
    ],
    [resLine(), null],
  ];
  if (nearBase()) {
    acts.push(["Deposit supplies from your bag", depositAll]);
    acts.push(["Take supplies…", withdrawMenu]);
  } else
    acts.push([
      `You're ${Math.round(Math.hypot(player.x - BASE.x, player.y - BASE.y) / T)} tiles from the base. Go back to deposit or take supplies.`,
      null,
    ]);
  if (window.WORLD?.mapId==="x") acts.push(["Community businesses  [F7]", commerce44.menu]);
  acts.push([`Facilities (${used}/${FAC_SLOTS})…`, facMenu]);
  acts.push([`Your people (${mem.length})…`, peopleMenu]);
  if (nearBase() && BASE.fac.infirmary)
    acts.push([
      "Rest in the infirmary (1 med, 3 hours)",
      () => {
        if (BASE.res.meds < 1) {
          toast("No meds in the stockpile.");
          return;
        }
        BASE.res.meds--;
        time += 3;
        if (time >= 24) {
          time -= 24;
          day++;
        }
        player.health = 100;
        if (player.limbs) for (const k in player.limbs) player.limbs[k] = 100;
        for (const k in player.bleed) player.bleed[k] = 0;
        toast("Patched up and rested.");
      },
    ]);
  if (BASE.log.length)
    acts.push([
      "Last reports…",
      () =>
        openActions("Reports", [
          ...BASE.log
            .slice(-6)
            .reverse()
            .map((l) => [l, null]),
          ["Back", baseMenu],
        ]),
    ]);
  acts.push([
    "Move the base here",
    () => {
      BASE.x = player.x;
      BASE.y = player.y;
      markers = markers.filter((m) => !m.home);
      markers.push({ x: player.x, y: player.y, home: true, label: "Base" });
      for (const n of members()) sendToJob(n);
      toast("Base moved. The stockpile comes with you.");
    },
  ]);
  acts.push(["Close", () => {}]);
  openActions("🏠 Base", acts);
}
function depositAll() {
  const got = {};
  let any = false;
  for (let i = 0; i < inv.length; i++) {
    const s = inv[i];
    if (!s) continue;
    for (const k in DEPOSIT) {
      const per = DEPOSIT[k][s.id];
      if (!per) continue;
      if (s.id === player.weapon) continue;
      const room = Math.max(0, capOf(k) - BASE.res[k]);
      const n = Math.min(s.qty, Math.floor(room / per));
      if (n <= 0) continue;
      BASE.res[k] += n * per;
      got[k] = (got[k] || 0) + n * per;
      s.qty -= n;
      if (s.qty <= 0) inv[i] = null;
      any = true;
      if (s.id === "gascan") addItem("gascan_e", n);
    }
  }
  renderHotbar();
  toast(
    any
      ? "Stockpile: " +
          Object.entries(got)
            .map(([k, v]) => `+${v} ${RES[k].toLowerCase()}`)
            .join(", ")
      : "Nothing in your bag the stockpile takes (or it's full).",
  );
}
function withdrawMenu() {
  const r = BASE.res,
    W = (lab, k, per, id, q = 1) => [
      `${lab} (${per} ${RES[k].toLowerCase()})`,
      () => {
        if (r[k] < per) {
          toast(`Not enough ${RES[k].toLowerCase()}.`);
          return;
        }
        const left = addItem(id, q); // devolve o que NÃO coube
        if (left) {
          if (left < q) takeItem(id, q - left);
          toast("No room in your bag.");
          return;
        }
        r[k] -= per;
        withdrawMenu();
      },
    ];
  openActions("Take supplies", [
    [resLine(), null],
    W("Canned beans", "food", 2, "beans"),
    W("Clean water", "food", 1, "water"),
    W("Bandage", "meds", 1, "bandage"),
    W("Painkillers", "meds", 1, "pills"),
    W("First aid kit", "meds", 3, "firstaid"),
    W("Planks ×3", "mats", 3, "planks", 3),
    W("Nails ×3", "mats", 3, "nails", 3),
    W("Scrap ×3", "mats", 3, "scrap", 3),
    W("9mm ×10", "ammo", 10, "ammo", 10),
    W("Shells ×6", "ammo", 6, "shells", 6),
    W(".308 ×5", "ammo", 5, "rifle_ammo", 5),
    W("7.62 ×10", "ammo", 10, "ammo_762", 10),
    W("5.56 ×10", "ammo", 10, "ammo_556", 10),
    [
      "Fill a gas can (5 fuel)",
      () => {
        if (r.fuel < 5) {
          toast("Not enough fuel.");
          return;
        }
        if (!hasItem("gascan_e")) {
          toast("Bring an empty gas can.");
          return;
        }
        takeItem("gascan_e", 1);
        addItem("gascan", 1);
        r.fuel -= 5;
        withdrawMenu();
      },
    ],
    ["Back", baseMenu],
  ]);
}
function facMenu() {
  const used = Object.keys(BASE.fac).length,
    acts = [[`Materials ${Math.floor(BASE.res.mats)} · slots ${used}/${FAC_SLOTS}`, null]];
  for (const [k, f] of Object.entries(FACS)) {
    const lv = BASE.fac[k] || 0;
    if (lv >= 2) {
      acts.push([`${f.name} (level 2) — ${f.desc}`, null]);
      continue;
    }
    const cost = facCost(k, lv),
      full = !lv && used >= FAC_SLOTS;
    acts.push([
      `${lv ? "Upgrade" : "Build"} ${f.name}${lv ? " to level 2" : ""} — ${cost} materials${full ? " (no free slot)" : ""} · ${f.desc}`,
      full
        ? null
        : () => {
            if (BASE.res.mats < cost) {
              toast(`Needs ${cost} materials — you have ${Math.floor(BASE.res.mats)}.`);
              return;
            }
            BASE.res.mats -= cost;
            BASE.fac[k] = lv + 1;
            BASE.morale = Math.min(100, BASE.morale + 3);
            placeFacProp(k);
            toast(`${f.name} ${lv ? "upgraded" : "built"}.`);
            facMenu();
          },
    ]);
  }
  acts.push(["Back", baseMenu]);
  openActions("Facilities", acts);
}
function placeFacProp(k) {
  // a visible piece at the base for each facility
  const type = {
    bunks: "bed",
    kitchen: "campfire",
    garden: "collector",
    infirmary: "bedroll",
    workshop: "storage",
    storage: "stash",
    watch: "tower",
    radio: "battery",
  }[k];
  if (!type) return;
  const tx = Math.floor(BASE.x / T),
    ty = Math.floor(BASE.y / T);
  for (let r = 2; r < 12; r++)
    for (let a = 0; a < 16; a++) {
      const x = tx + Math.round(Math.cos(a * 0.39) * r),
        y = ty + Math.round(Math.sin(a * 0.39) * r);
      if (
        typeof groundOk === "function" &&
        groundOk(x, y) &&
        groundOk(x + 1, y) &&
        groundOk(x, y + 1) &&
        groundOk(x + 1, y + 1)
      ) {
        try {
          placeObject(type, x, y, {});
        } catch (e) {}
        return;
      }
    }
}
function peopleMenu() {
  const mem = members();
  const acts = mem.map((n) => {
    const c = crewOf(n);
    return [
      `${n.name} — ${JOBS[c.job]}${c.away ? " (away)" : ""} · ${c.skills.join(", ")} · ${Math.round(n.hp)}/${n.max}`,
      c.away
        ? null
        : () =>
            openActions(n.name, [
              ["Give them a job…", () => jobMenu(n)],
              [
                "Open their bag and gear",
                () => {
                  if (Math.hypot(n.x - player.x, n.y - player.y) > 8 * T) {
                    toast(`${n.name} is too far away.`);
                    return;
                  }
                  openCrewInv(n);
                },
              ],
              ["Back", peopleMenu],
            ]),
    ];
  });
  if (!mem.length) acts.push(["Nobody yet. Recruit survivors you meet (talk to them).", null]);
  acts.push([`Beds: ${mem.length}/${bedCount()} — build Bunks for more.`, null]);
  acts.push(["Back", baseMenu]);
  openActions("Your people", acts);
}

// ---------------- the morning report ----------------
function baseDay() {
  const B = BASE,
    R = B.res,
    rep = [],
    mem = members();
  // scavengers come home
  for (const n of mem) {
    const c = crewOf(n);
    if (!c.away || (c.maintenance55 && BASE.community45?.mission55?.serial===c.maintenance55)) continue;
    c.away = false;
    n.dead = false;
    n.alive = true;
    const [x, y] = basePost(mem.indexOf(n));
    n.x = x;
    n.y = y;
    n.hx = x;
    n.hy = y;
    n.state = "guard";
    const sk = (hasSkill(n, "Scavenging") ? 1.6 : 1) * (SK("scavenging") >= 3 ? 1.3 : 1),
      rnd = (a) => Math.floor(Math.random() * a * sk);
    const got = { food: 1 + rnd(6), mats: 1 + rnd(7), meds: rnd(3), ammo: rnd(14), fuel: rnd(3) };
    const parts = [];
    for (const k in got) {
      const v = Math.min(got[k], capOf(k) - R[k]);
      if (v > 0) {
        R[k] += v;
        parts.push(`${v} ${RES[k].toLowerCase()}`);
      }
    }
    if (Math.random() < 0.12 && !hasSkill(n, "Cardio")) {
      n.hp = Math.max(10, n.hp - 35);
      parts.push("but came back hurt");
    }
    rep.push(`${n.name} came back from scavenging with ${parts.join(", ") || "nothing"}.`);
  }
  const here = mem.filter((n) => !crewOf(n).away),
    job = (j) => here.filter((n) => crewOf(n).job === j);
  // production
  if (B.fac.garden) {
    const FL = SK("farming");
    let f = 3 * B.fac.garden;
    for (const n of job("farmer"))
      f += 2 + (hasSkill(n, "Gardening") ? 1 : 0) + Math.floor(Math.max(0, FL - 1) / 2);
    f = Math.round(f * (1 + 0.2 * FL));
    f = Math.min(f, capOf("food") - R.food);
    if (f > 0) {
      R.food += f;
      rep.push(`The garden gave ${f} food.`);
    }
  }
  if (B.fac.workshop)
    for (const n of job("mechanic")) {
      if (R.mats < 2) break;
      R.mats -= 2;
      const a = 10 + (hasSkill(n, "Mechanics") ? 5 : 0) + 3 * Math.max(0, SK("mechanics") - 1);
      R.ammo = Math.min(capOf("ammo"), R.ammo + a);
      rep.push(`${n.name} made ${a} rounds in the workshop.`);
      if (B.fac.workshop >= 2 && R.mats >= 3) {
        R.mats -= 3;
        pendingKits = (pendingKits || 0) + 1;
        rep.push(`${n.name} also put together a repair kit (collect it from the base).`);
      }
    }
  // meals
  const need = dailyNeed();
  if (need) {
    if (R.food >= need) {
      R.food -= need;
      B.morale += 2 + (B.fac.kitchen ? 2 : 0) + job("cook").length;
      rep.push(`Everyone ate (${need} food).`);
    } else {
      const miss = need - R.food;
      R.food = 0;
      B.morale -= 6 * miss;
      for (const n of here) n.hp = Math.max(10, n.hp - 10);
      rep.push(`Not enough food — ${miss} went hungry.`);
    }
  }
  // healing
  const hurt = here.filter((n) => n.hp < n.max * 0.75);
  if (hurt.length) {
    if (B.fac.infirmary) {
      let free =
        job("medic").reduce((a, n) => a + (hasSkill(n, "Medicine") ? 2 : 1), 0) +
        (SK("medicine") >= 5 ? 2 : SK("medicine") >= 3 ? 1 : 0);
      let healed = 0;
      for (const n of hurt) {
        if (free > 0) {
          free--;
        } else if (R.meds >= 1) {
          R.meds--;
        } else break;
        n.hp = n.max;
        healed++;
      }
      if (healed) rep.push(`The infirmary patched up ${healed}.`);
      if (healed < hurt.length) B.morale -= 3;
    } else {
      for (const n of hurt) n.hp = Math.min(n.max, n.hp + 10);
    }
  }
  // crowding, watch, leadership
  const over = here.length - bedCount();
  if (over > 0) {
    B.morale -= 5 * over;
    rep.push(`${over} ${over > 1 ? "people are" : "person is"} sleeping on the floor.`);
  }
  if (B.fac.watch) B.morale += 1 + B.fac.watch;
  B.morale += SK("leadership");
  try {
    crewReadBooks(rep);
  } catch (e) {}
  if (here.some((n) => hasSkill(n, "Leadership"))) B.morale += 2;
  B.morale = Math.max(0, Math.min(100, B.morale));
  // the radio
  if (B.fac.radio && Math.random() < 0.2 * B.fac.radio) {
    const sp = openSpot(B.x + 60, B.y + 40, 6);
    if (sp && typeof spawnLoner === "function") {
      spawnLoner(sp[0], sp[1]);
      rep.push("Someone answered the radio — a survivor is waiting outside the base.");
    } else if (sp) {
      rep.push("Someone answered the radio, but never showed up.");
    }
  }
  // morale breaks people
  if (B.morale < 20 && here.length && Math.random() < 0.5) {
    const n = here[Math.floor(Math.random() * here.length)];
    n.role = "loner";
    n.recruitable = true;
    n.state = "idle";
    delete CREW[n.id];
    rep.push(`${n.name} couldn't take it any more and left.`);
  }
  // scavengers head out
  for (const n of here) {
    const c = crewOf(n);
    if (c.job === "scavenger") {
      c.away = true;
      n.dead = true;
      n.alive = false;
      rep.push(`${n.name} heads out to scavenge.`);
    }
  }
  const head = `Day ${day} — morale ${Math.round(B.morale)} (${moraleWord(B.morale)}).`;
  B.log.push(head + " " + rep.join(" "));
  if (B.log.length > 20) B.log.shift();
  toast(`🏠 ${head} ${rep.slice(0, 2).join(" ")}${rep.length > 2 ? " (more in the base reports)" : ""}`);
}
let pendingKits = 0;
function spawnLoner(px, py) {
  const sex = Math.random() < 0.5 ? "m" : "f";
  npcs.push({
    id: 1e6 + Math.floor(Math.random() * 1e6),
    role: "wanderer",
    name: rpick(FIRST),
    x: px,
    y: py,
    hx: px,
    hy: py,
    look: randomLook(sex),
    face: "down",
    phase: 0,
    moving: false,
    hp: 60,
    max: 60,
    weapon: rpick(["knife", "bat", "pipe", "pistol"]),
    state: "idle",
    t: 0,
    cd: 0,
    wind: 0,
    swingT: 0,
    hurtT: 0,
    alive: true,
    active: true,
    recruitable: true,
    temp: true,
    tx: px,
    ty: py,
  });
}
const _lifeTickB = lifeTick;
lifeTick = function (dt) {
  _lifeTickB(dt);
  if (BASE && BASE.lastDay !== day) {
    BASE.lastDay = day;
    try {
      baseDay();
    } catch (e) {
      console.error(e);
    }
  }
  if (pendingKits && nearBase(10)) {
    const left = addItem("repair_kit", pendingKits),
      got = pendingKits - left;
    if (got) toast(`Picked up ${got} repair kit${got > 1 ? "s" : ""} from the workshop.`);
    pendingKits = left;
  }
};
{
  const hb = document.querySelector(".hudbtns");
  if (hb) {
    const b = document.createElement("button");
    b.id = "btn-base";
    b.textContent = "🏠";
    b.title = "Base";
    hb.insertBefore(b, document.getElementById("btn-fac") || document.getElementById("btn-menu"));
    tap("btn-base", () => baseMenu());
  }
}

// ---------------- save / load ----------------
const _serializeB = serialize;
serialize = function () {
  const s = _serializeB();
  const cr = {};
  for (const id in CREW) {
    const n = npcs.find((n) => n.id == id);
    cr[id] = Object.assign({}, CREW[id], { equip: n && n.equip ? { ...n.equip } : null });
  }
  s.crew = cr;
  s.base = BASE;
  s.kits = pendingKits;
  return s;
};
const _applySaveB = applySave;
applySave = function (s) {
  for (const k in CREW) delete CREW[k];
  BASE = null;
  _applySaveB(s);
  Object.assign(CREW, s.crew || {});
  BASE = s.base || null;
  pendingKits = s.kits || 0;
  for (const n of npcs) {
    const c = CREW[n.id];
    if (!c) continue;
    if (c.equip) {
      n.equip = c.equip;
      delete c.equip;
    }
    if (c.away) {
      n.dead = true;
      n.alive = false;
    }
  }
};
const _startGameB = startGame;
startGame = function () {
  for (const k in CREW) delete CREW[k];
  BASE = null;
  pendingKits = 0;
  _startGameB();
};
document.getElementById("btn-start").onclick = () => startGame();
