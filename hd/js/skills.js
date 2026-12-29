"use strict";
// =====================================================================
// AFTER LIGHT v1.11 — the skill tree, learned from books.
//  · 10 branches, 5 tiers each. Every branch has 5 books (Vol. I–V) hidden
//    in bookshelves, desks, schools, offices and homes. Reading a volume
//    you haven't read (1 hour, needs light) unlocks the next tier.
//  · Give a book to one of your people (their bag) and they'll read it
//    overnight and pick up that skill for their base job.
// Loaded after arms.js.
// =====================================================================
const SKILLTREE = {
  farming: {
    name: "Farming",
    col: "#6a9a3a",
    vols: ["Soil & Seeds", "Crop Rotation", "Irrigation", "Greenhouses", "Feeding a Town"],
    tiers: [
      "Garden yields +20%",
      "Garden yields +40%",
      "Garden yields +60% · each farmer grows 1 more",
      "Garden yields +80%",
      "Garden yields +100% · farmers grow 1 more again",
    ],
  },
  medicine: {
    name: "Medicine",
    col: "#c8484a",
    vols: ["First Aid", "Wound Care", "Pharmacology", "Field Surgery", "The Physician"],
    tiers: [
      "Healing items work 12% better",
      "Healing +24% · use fewer meds",
      "Healing +36% · the infirmary treats 1 more for free",
      "Healing +48%",
      "Healing +60% · the infirmary treats 2 more for free",
    ],
  },
  cooking: {
    name: "Cooking",
    col: "#d89a3a",
    vols: ["Camp Cooking", "Preserving Food", "Stretching Rations", "Butchery", "Feeding the Many"],
    tiers: [
      "Food fills you 8% more",
      "Food fills +16% · your base eats 5% less",
      "Food fills +24% · base eats 10% less",
      "Food fills +32% · base eats 15% less",
      "Food fills +40% · base eats 20% less",
    ],
  },
  mechanics: {
    name: "Mechanics",
    col: "#8a8e92",
    vols: ["Basic Repairs", "Small Engines", "Reloading Ammo", "Metalwork", "The Machinist"],
    tiers: [
      "Facilities cost 8% less",
      "Facilities −16% · workshop +3 rounds/day",
      "Facilities −24% · workshop +6",
      "Facilities −32% · workshop +9",
      "Facilities −40% · workshop +12",
    ],
  },
  firearms: {
    name: "Firearms",
    col: "#5a6a7a",
    vols: ["Marksmanship", "Breathing & Trigger", "Recoil", "Moving Targets", "The Long Shot"],
    tiers: [
      "Aim 8% steadier",
      "Aim +16% · recoil easier",
      "Aim +24%",
      "Aim +32%",
      "Aim +40% · recoil much easier",
    ],
  },
  melee: {
    name: "Close Combat",
    col: "#9a5a3a",
    vols: ["Street Fighting", "Blades", "Heavy Weapons", "Footwork", "The Brawler"],
    tiers: ["Melee hits 7% harder", "+14%", "+21%", "+28%", "+35%"],
  },
  fitness: {
    name: "Fitness",
    col: "#3a8a8a",
    vols: ["Running", "Endurance", "Strength Training", "Long Marches", "Peak Condition"],
    tiers: ["Stamina +8%", "Stamina +16%", "Stamina +24%", "Stamina +32%", "Stamina +40%"],
  },
  scavenging: {
    name: "Scavenging",
    col: "#a88a4a",
    vols: ["Where Things Hide", "Fast Hands", "Reading a Room", "Urban Survival", "The Scrounger"],
    tiers: [
      "Search 10% faster",
      "Search +20% · find a bit more",
      "Search +30% · scavengers you send bring more",
      "Search +40%",
      "Search +50% · find more",
    ],
  },
  stealth: {
    name: "Stealth",
    col: "#4a5a2e",
    vols: ["Moving Quietly", "Cover & Shadow", "Camouflage", "The Hunter's Patience", "Ghost"],
    tiers: ["Seen from 6% closer", "12% · stacks with a ghillie suit", "18%", "24%", "30%"],
  },
  leadership: {
    name: "Leadership",
    col: "#b8963a",
    vols: ["Talking People Round", "Keeping Morale", "Running a Camp", "Command", "The Founder"],
    tiers: [
      "Persuasion +10% · base morale +1/day",
      "+20% · morale +2/day",
      "+30% · morale +3/day · faction XP +10%",
      "+40% · morale +4/day · faction XP +20%",
      "+50% · morale +5/day · faction XP +30%",
    ],
  },
};
const ROMAN = ["I", "II", "III", "IV", "V"];
const SKILL_TO_CREW = {
  farming: "Gardening",
  medicine: "Medicine",
  cooking: "Cooking",
  mechanics: "Mechanics",
  firearms: "Shooting",
  fitness: "Cardio",
  scavenging: "Scavenging",
  leadership: "Leadership",
};
function skillLv(k) {
  return (player && player.skills && player.skills[k]) || 0;
}
function bookId(k, n) {
  return `book_${k}_${n}`;
}
// items + icons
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
  for (const [k, S] of Object.entries(SKILLTREE))
    S.vols.forEach((v, i) => {
      const id = bookId(k, i + 1);
      ITEMS[id] = {
        name: `${S.name} Vol. ${ROMAN[i]}: ${v}`,
        stack: 1,
        book: k,
        vol: i + 1,
        desc: `A ${S.name.toLowerCase()} book. Read it (1 hour, needs light) to learn: ${S.tiers[i]}. Single use — reading it wears it out. Or give it to one of your people to teach them.`,
        use() {
          return readBook(k, i + 1);
        },
      };
      ICONS[id] = mk((p) => {
        p(3, 2, 10, 12, S.col);
        p(3, 2, 2, 12, "#2a2420");
        p(5, 13, 8, 1, "#e8e0c8");
        p(6, 5, 5, 1, "#e8e0c8");
        p(6, 7, 4, 1, "#e8e0c8");
        for (let j = 0; j <= i; j++) p((6 + j * 1.5) | 0, 10, 1, 1, "#f0d070");
      });
      PRICE[id] = 25 + i * 10;
    });
  const W8 = [];
  for (const k in SKILLTREE) for (let i = 1; i <= 5; i++) W8.push([bookId(k, i), 6 - i]);
  const add = (key, mul) => {
    if (LOOT[key]) LOOT[key].table.push(...W8.map(([id, w]) => [id, w * mul]));
  };
  add("books", 3);
  add("desk", 0.6);
  add("church", 0.4);
  add("cabinet", 0.12);
  add("cabinet_rich", 0.3);
  add("junk", 0.15);
  if (LOOT.books) {
    LOOT.books.rolls = 2;
    LOOT.books.chance = Math.max(LOOT.books.chance || 0.55, 0.7);
  }
}
function readBook(k, n) {
  if (!player.skills) player.skills = {};
  if (!player.readBooks) player.readBooks = [];
  const id = bookId(k, n),
    S = SKILLTREE[k];
  if (player.readBooks.includes(id))
    return {
      msg: `You already know this one by heart (${S.name} ${skillLv(k)}/5). Give it to one of your people, sell it, or stash it.`,
      consume: false,
    };
  if (darkness(time) > 0.45 && !(player.lanternOn && hasItem("lantern")) && !gunLightOn())
    return { msg: "Too dark to read. Light a lantern or wait for daylight.", consume: false };
  if (raiders.some((r) => r.state === "chase" && r.foe === player))
    return { msg: "Not now — something is after you.", consume: false };
  player.readBooks.push(id);
  player.skills[k] = Math.min(5, skillLv(k) + 1);
  time += 1;
  if (time >= 24) {
    time -= 24;
    day++;
  }
  player.hunger = Math.max(0, player.hunger - 2);
  recalcSkillMods();
  tip(
    "books",
    "Skill books are spread across the island — bookshelves, desks, schools and churches. Each volume you read unlocks a tier in its branch — and is used up. A book you already know is still worth something: give it to one of your people or sell it. 📖 shows your skill tree. Give a book to one of your people and they'll learn the skill for their base job.",
  );
  return {
    msg: `An hour with the book. ${S.name} ${skillLv(k)}/5 — ${S.tiers[Math.min(4, skillLv(k) - 1)]}. The pages are worn out — you leave it behind.`,
    consume: true,
  };
}
// skills feed the existing modifiers on top of your professions
function recalcSkillMods() {
  if (!player) return;
  const m = {};
  for (const id of player.professions || [])
    if (PROFESSIONS[id]) for (const [k, v] of Object.entries(PROFESSIONS[id].bonuses)) m[k] = (m[k] || 1) * v;
  const L = skillLv,
    mul = (k, v) => {
      m[k] = (m[k] || 1) * v;
    };
  mul("healPower", 1 + 0.12 * L("medicine"));
  mul("medCost", Math.max(0.55, 1 - 0.07 * Math.floor(L("medicine") / 2) * 2));
  mul("accuracy", 1 + 0.08 * L("firearms"));
  mul("recoilControl", 1 + 0.06 * L("firearms") + (L("firearms") >= 5 ? 0.1 : 0));
  mul("strength", 1 + 0.07 * L("melee"));
  mul("maxStamina", 1 + 0.08 * L("fitness"));
  mul("searchSpeed", 1 + 0.1 * L("scavenging"));
  mul("lootChance", 1 + 0.025 * L("scavenging") + (L("scavenging") >= 5 ? 0.05 : 0));
  mul("persuasion", 1 + 0.1 * L("leadership"));
  player.mods = m;
}
// food fills more with Cooking
for (const id of [
  "beans",
  "chips",
  "soda",
  "meat_cooked",
  "fish_cooked",
  "mre",
  "berries",
  "rabbit",
  "apple",
  "bread",
])
  if (ITEMS[id] && ITEMS[id].use) {
    const u = ITEMS[id].use;
    ITEMS[id].use = function () {
      const h = player.hunger,
        r = u.apply(this, arguments);
      const L = skillLv("cooking");
      if (L && player.hunger > h)
        player.hunger = Math.min(100, player.hunger + (player.hunger - h) * 0.08 * L);
      return r;
    };
  }
// your people read books in their bag overnight
function crewReadBooks(rep) {
  for (const n of members()) {
    const c = crewOf(n);
    if (c.away) continue;
    for (const s of c.pack) {
      if (!s || !ITEMS[s.id] || !ITEMS[s.id].book) continue;
      const sk = SKILL_TO_CREW[ITEMS[s.id].book];
      if (sk && !c.skills.includes(sk)) {
        c.skills.push(sk);
        rep.push(`${n.name} read ${ITEMS[s.id].name} and picked up ${sk}.`);
        const k = c.pack.indexOf(s);
        s.qty--;
        if (s.qty <= 0) c.pack[k] = null;
        break;
      }
    }
  }
}
// ---------------- the skill tree panel ----------------
function skillMenu() {
  if (!running) return;
  const read = (player.readBooks || []).length;
  const acts = [
    [`Books read: ${read}/50. Find them on shelves and desks — each volume unlocks a tier.`, null],
  ];
  for (const [k, S] of Object.entries(SKILLTREE)) {
    const L = skillLv(k);
    acts.push([
      `${S.name}  ${"★".repeat(L)}${"☆".repeat(5 - L)}${L ? " — " + S.tiers[L - 1] : ""}`,
      () => skillBranch(k),
    ]);
  }
  acts.push(["Close", () => {}]);
  openActions("📖 Skills", acts);
}
function skillBranch(k) {
  const S = SKILLTREE[k],
    L = skillLv(k),
    rb = player.readBooks || [];
  openActions(`📖 ${S.name}`, [
    ...S.tiers.map((t, i) => [
      `${i < L ? "✓" : "·"} Tier ${i + 1}: ${t}  —  Vol. ${ROMAN[i]} "${S.vols[i]}"${rb.includes(bookId(k, i + 1)) ? " (read)" : ""}`,
      null,
    ]),
    ["Any volume counts — read them in any order.", null],
    ["Back", skillMenu],
  ]);
}
{
  const hb = document.querySelector(".hudbtns");
  if (hb) {
    const b = document.createElement("button");
    b.id = "btn-skills";
    b.textContent = "📖";
    b.title = "Skills";
    hb.insertBefore(b, document.getElementById("btn-base") || document.getElementById("btn-menu"));
    tap("btn-skills", skillMenu);
  }
}
// ---------------- save / load ----------------
const _serializeK = serialize;
serialize = function () {
  const s = _serializeK();
  s.skills = player.skills || {};
  s.readBooks = player.readBooks || [];
  return s;
};
const _applySaveK = applySave;
applySave = function (s) {
  _applySaveK(s);
  player.skills = s.skills || {};
  player.readBooks = s.readBooks || [];
  recalcSkillMods();
};
const _startGameK = startGame;
startGame = function () {
  _startGameK();
  if (player) {
    player.skills = {};
    player.readBooks = [];
    recalcSkillMods();
  }
};
document.getElementById("btn-start").onclick = () => startGame();
