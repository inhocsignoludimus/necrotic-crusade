"use strict";
// =====================================================================
// AFTER LIGHT — Prototype v0.4
// Fixed hand-laid world (js/world.js), chunked renderer, building types
// =====================================================================

// ---------------- Options (kept in this browser) ----------------
const OPTS = (() => {
  const d = { shake: true, blood: true, dayLen: "normal", loot: 100 };
  try {
    return Object.assign(d, JSON.parse(alStorage.getItem("afterlight_opts") || "{}"));
  } catch (e) {
    return d;
  }
})();
function saveOpts() {
  try {
    alStorage.setItem("afterlight_opts", JSON.stringify(OPTS));
  } catch (e) {}
}

// ---------------- Professions ----------------
const PROFESSIONS = {
  engineer: {
    name: "Engineer",
    desc: "Cheaper builds; scraps faster and gets more back. Starts with materials",
    bonuses: { buildSpeed: 1.4, materialCost: 0.7 },
  },
  medic: {
    name: "Medic",
    desc: "Heals better and uses fewer medical items",
    bonuses: { healPower: 1.5, medCost: 0.6 },
  },
  police: {
    name: "Police",
    desc: "Starts armed. Better firearm accuracy and fire rate",
    bonuses: { accuracy: 1.3, recoilControl: 1.4 },
  },
  athlete: {
    name: "Athlete",
    desc: "Runs faster, higher stamina and strength",
    bonuses: { speed: 1.25, maxStamina: 1.4, strength: 1.3 },
  },
  lawyer: {
    name: "Lawyer",
    desc: "Better dialogue options and trading prices",
    soon: true,
    bonuses: { persuasion: 1.4, tradePrice: 0.8 },
  },
  scavenger: {
    name: "Scavenger",
    desc: "Finds more and better loot, searches faster",
    bonuses: { lootChance: 1.35, lootQuality: 1.25, searchSpeed: 1.4 },
  },
};

// ---------------- Items ----------------
const MATERIAL = () => ({ msg: "Crafting material — building comes in a later version.", consume: false });
const eat =
  (h, msg, stam = 0) =>
  () => {
    if (player.hunger > 97 && !stam) return { msg: "Not hungry.", consume: false };
    player.hunger = Math.min(100, player.hunger + h);
    if (stam) player.stamina = Math.min(player.maxStamina, player.stamina + stam);
    return { msg, consume: true };
  };
const heal =
  (hp, msg, med = true) =>
  () => {
    if (player.health >= player.maxHealth) return { msg: "You are not hurt.", consume: false };
    player.health = Math.min(player.maxHealth, player.health + hp * mod("healPower"));
    const saved = med && Math.random() > mod("medCost");
    return { msg: saved ? msg + " (supplies saved)" : msg, consume: !saved };
  };
const valuable = (v) =>
  function () {
    return { msg: `${this.name}: worth about $${v} to a trader — trading comes later.`, consume: false };
  };
const ITEMS = {
  beans: { name: "Canned Beans", stack: 5, use: eat(30, "Cold beans. Still food.") },
  chips: { name: "Potato Chips", stack: 5, use: eat(12, "Stale, salty, perfect.") },
  soda: {
    name: "Soda",
    stack: 5,
    use() {
      player.thirst = Math.min(100, player.thirst + 20);
      player.stamina = Math.min(player.maxStamina, player.stamina + 40);
      return { msg: "Warm sugar rush.", consume: true };
    },
  },
  water: {
    name: "Clean Water",
    stack: 5,
    desc: "Safe to drink. Leaves an empty bottle.",
    use() {
      if (player.thirst > 97) return { msg: "Not thirsty.", consume: false };
      drink(45, true, "Clean, cool water.");
      player.stamina = Math.min(player.maxStamina, player.stamina + 25);
      addItem("bottle", 1);
      return { msg: "", consume: true };
    },
  },
  dirty_water: {
    name: "Dirty Water",
    stack: 5,
    desc: "River or lake water. Boil it at a campfire — or risk getting sick.",
    use() {
      if (player.thirst > 97) return { msg: "Not thirsty.", consume: false };
      drink(40, false, "You gulp the murky water.");
      addItem("bottle", 1);
      return { msg: "", consume: true };
    },
  },
  bottle: {
    name: "Empty Bottle",
    stack: 10,
    desc: "Fill it at a river, lake or pool (use it at the water's edge).",
    use() {
      const w = waterNear(2);
      if (!w) return { msg: "Stand at a river, lake or pool to fill it.", consume: false };
      if (w.sea) return { msg: "Salt water — undrinkable.", consume: false };
      addItem("dirty_water", 1);
      return { msg: "Filled. Boil it before drinking.", consume: true };
    },
  },
  bandage: {
    name: "Bandage",
    stack: 5,
    desc: "Stops bleeding on one body part, or heals a little.",
    use() {
      return applyMedical("bandage", invOpen ? bodySel : null);
    },
  },
  splint: {
    name: "Splint",
    stack: 3,
    desc: "Sets a broken arm or leg.",
    use() {
      return applyMedical("splint", invOpen ? bodySel : null);
    },
  },
  pills: {
    name: "Painkillers",
    stack: 8,
    desc: "Dulls the effect of injuries for a while.",
    use() {
      return applyMedical("pills");
    },
  },
  firstaid: {
    name: "First Aid Kit",
    stack: 2,
    desc: "Stops all bleeding and heals every body part.",
    use() {
      return applyMedical("firstaid");
    },
  },
  meat_raw: {
    name: "Raw Meat",
    stack: 8,
    desc: "Cook it at a campfire. Eating it raw is a gamble.",
    use() {
      player.hunger = Math.min(100, player.hunger + 15);
      if (Math.random() < 0.5) player.sick = Math.max(player.sick, 90);
      return { msg: "You choke down raw meat.", consume: true };
    },
  },
  meat_cooked: { name: "Cooked Meat", stack: 8, use: eat(40, "Hot, greasy, wonderful.") },
  fish_raw: {
    name: "Raw Fish",
    stack: 8,
    desc: "Cook it at a campfire.",
    use() {
      player.hunger = Math.min(100, player.hunger + 10);
      if (Math.random() < 0.4) player.sick = Math.max(player.sick, 80);
      return { msg: "Raw fish. Bold.", consume: true };
    },
  },
  fish_cooked: { name: "Cooked Fish", stack: 8, use: eat(28, "Flaky and smoky.") },
  berries: {
    name: "Wild Berries",
    stack: 10,
    use() {
      player.hunger = Math.min(100, player.hunger + 6);
      player.thirst = Math.min(100, player.thirst + 4);
      return { msg: "Tart and sweet.", consume: true };
    },
  },
  hide: { name: "Animal Hide", stack: 10, use: MATERIAL },
  logs: {
    name: "Logs",
    stack: 10,
    desc: "Firewood and building timber. Chop trees with an axe.",
    use: MATERIAL,
  },
  rod: {
    name: "Fishing Rod",
    stack: 1,
    desc: "Use it at the water's edge, on a pier or from a boat.",
    use() {
      return startFishing();
    },
  },
  gascan: {
    name: "Gas Can (full)",
    stack: 2,
    desc: "Refuel a vehicle from its menu (E next to it).",
    use() {
      return { msg: "Stand next to a vehicle and press E to refuel it.", consume: false };
    },
  },
  gascan_e: {
    name: "Gas Can (empty)",
    stack: 2,
    desc: "Search a wrecked car while carrying it to siphon fuel.",
    use() {
      return { msg: "Search a wrecked car to siphon what's left in its tank.", consume: false };
    },
  },
  hatchet: { name: "Hatchet", stack: 1, weapon: true, desc: "Chops trees for logs. Decent weapon." },
  matches: {
    name: "Matches",
    stack: 10,
    use() {
      player.matchT = 10;
      return { msg: "You strike a match. It won't last.", consume: true };
    },
  },
  lantern: {
    name: "Oil Lantern",
    stack: 1,
    use() {
      player.lanternOn = !player.lanternOn;
      renderHotbar();
      return {
        msg: player.lanternOn ? "Lantern lit. Anyone out there can see it too." : "Lantern off.",
        consume: false,
      };
    },
  },
  scrap: { name: "Scrap Metal", stack: 20, use: MATERIAL },
  nails: { name: "Nails", stack: 30, use: MATERIAL },
  planks: { name: "Planks", stack: 20, use: MATERIAL },
  cloth: { name: "Cloth", stack: 20, use: MATERIAL },
  spiked_bat: { name: "Spiked Bat", stack: 1, weapon: true },
  spear: { name: "Spear", stack: 1, weapon: true },
  fire_axe: { name: "Fire Axe", stack: 1, weapon: true },
  helmet_bike: { name: "Bike Helmet", stack: 1, wear: "head" },
  hardhat: { name: "Hard Hat", stack: 1, wear: "head" },
  fire_helmet: { name: "Firefighter Helmet", stack: 1, wear: "head" },
  mil_helmet: { name: "Military Helmet", stack: 1, wear: "head" },
  vest_light: { name: "Ballistic Vest", stack: 1, wear: "body" },
  vest_heavy: { name: "Plate Carrier", stack: 1, wear: "body" },
  pack_small: {
    name: "Daypack",
    stack: 1,
    wear: "back",
    desc: "Small school-style backpack. +8 backpack slots.",
  },
  pack_hiking: {
    name: "Hiking Backpack",
    stack: 1,
    wear: "back",
    desc: "Big framed pack. +16 backpack slots.",
  },
  pack_mil: {
    name: "Military Rucksack",
    stack: 1,
    wear: "back",
    desc: "Huge army ruck. +24 backpack slots.",
  },
  hoodie: { name: "Hoodie", stack: 1, wear: "coat", desc: "A little warmth. Soaks up rain." },
  rain_jacket: { name: "Rain Jacket", stack: 1, wear: "coat", desc: "Keeps most of the rain off you." },
  winter_coat: { name: "Winter Coat", stack: 1, wear: "coat", desc: "Very warm. Sheds some rain." },
  vitamins: {
    name: "Vitamins",
    stack: 10,
    desc: "Boosts your immune system for a while. Helps you shake off a cold faster.",
    use() {
      player.vitT = 900;
      if (player.ill && player.ill.cold > 0) player.ill.cold = Math.min(player.ill.cold, 60);
      return { msg: "You swallow a couple of vitamins.", consume: true };
    },
  },
  charcoal: {
    name: "Charcoal Tablets",
    stack: 10,
    desc: "Settles food poisoning.",
    use() {
      if (!(player.sick > 0)) return { msg: "Your stomach is fine.", consume: false };
      player.sick = Math.min(player.sick, 8);
      return { msg: "The cramps ease off.", consume: true };
    },
  },
  rotten: {
    name: "Rotten Food",
    stack: 10,
    desc: "It went off. Eating it will probably make you sick — just drop it.",
    use() {
      player.hunger = Math.min(100, player.hunger + 8);
      if (Math.random() < 0.8) player.sick = Math.max(player.sick, 110 * diff("ill"));
      return { msg: "That was a mistake.", consume: true };
    },
  },
  repair_kit: {
    name: "Repair Kit",
    stack: 3,
    desc: "Fixes up your equipped weapon (or the most worn one).",
    use() {
      return useRepairKit();
    },
  },
  codelock: {
    name: "Combination Lock",
    stack: 3,
    desc: "Lock a storage box or wooden chest with a 4-digit code. Raiders can't loot a locked chest.",
    use() {
      return { msg: 'Open a storage box or chest, then tap "Add combination lock".', consume: false };
    },
  },
  ak47: { name: "AK-47", stack: 1, weapon: true, desc: "Assault rifle. Hold to fire full-auto. Loud." },
  m4: { name: "M4 Carbine", stack: 1, weapon: true, desc: "Accurate assault rifle. Hold to fire full-auto." },
  ammo_762: {
    name: "7.62mm Rounds",
    stack: 30,
    use() {
      return { msg: "Ammo for the AK-47.", consume: false };
    },
  },
  ammo_556: {
    name: "5.56mm Rounds",
    stack: 30,
    use() {
      return { msg: "Ammo for the M4 Carbine.", consume: false };
    },
  },
  nvg: {
    name: "Night Vision Goggles",
    stack: 1,
    wear: "eyes",
    desc: "Wear them to see in the dark. Runs on batteries (one lasts a night).",
  },
  batteries: {
    name: "Batteries",
    stack: 10,
    desc: "Powers night vision goggles.",
    use() {
      return {
        msg: "Keep them with you — your night vision goggles use them automatically.",
        consume: false,
      };
    },
  },
  tac_vest: {
    name: "Tactical Vest",
    stack: 1,
    wear: "body",
    desc: "Armoured plate carrier with pouches: good protection and +6 slots.",
  },
  camo_jacket: {
    name: "Camo Jacket",
    stack: 1,
    wear: "coat",
    desc: "Warm field jacket. Raiders spot you from closer in.",
  },
  pack_tac: {
    name: "Tactical Backpack",
    stack: 1,
    wear: "back",
    desc: "Large military assault pack. +30 backpack slots.",
  },
  mre: {
    name: "MRE Ration",
    stack: 3,
    desc: "Military meal: food and a drink in one.",
    use() {
      if (player.hunger > 95 && player.thirst > 95) return { msg: "Not hungry.", consume: false };
      player.hunger = Math.min(100, player.hunger + 50);
      player.thirst = Math.min(100, player.thirst + 15);
      return { msg: "Chili mac. Not bad at all.", consume: true };
    },
  },
  sniper: {
    name: "M24 Sniper Rifle",
    stack: 1,
    weapon: true,
    desc: "Bolt-action sniper rifle (.308). Put a scope on it and aim to look far away.",
  },
  sup_pistol: {
    name: "Pistol Suppressor",
    stack: 1,
    desc: "Fits the pistol. Much quieter shots, no muzzle flash.",
  },
  sup_rifle: {
    name: "Rifle Suppressor",
    stack: 1,
    desc: "Fits the AK-47, M4, hunting rifle and sniper. Much quieter, no muzzle flash.",
  },
  red_dot: { name: "Red Dot Sight", stack: 1, desc: "Fits the AK-47, M4 and shotgun. Tighter aim." },
  scope_4x: {
    name: "4x Scope",
    stack: 1,
    desc: "Fits the AK-47, M4, hunting rifle and sniper. Aim to look about 12 tiles ahead.",
  },
  scope_8x: {
    name: "8x Scope",
    stack: 1,
    desc: "Fits the hunting rifle and sniper. Aim to look about 24 tiles ahead.",
  },
  scope_12x: {
    name: "12x Sniper Scope",
    stack: 1,
    desc: "Fits the sniper only. Aim to look about 36 tiles ahead.",
  },
  gun_light: {
    name: "Weapon Light",
    stack: 1,
    desc: "Fits the pistol, AK-47, M4 and shotgun. Lights up where you point at night — but raiders see it too.",
  },
  shovel: {
    name: "Shovel",
    stack: 1,
    weapon: true,
    desc: "Digs a buried stash (BUILD → Storage). Clumsy weapon.",
  },
  ammo: {
    name: "9mm Rounds",
    stack: 30,
    use() {
      return { msg: "Ammo for a pistol.", consume: false };
    },
  },
  shells: {
    name: "Shotgun Shells",
    stack: 20,
    use() {
      return { msg: "Ammo for a shotgun.", consume: false };
    },
  },
  rifle_ammo: {
    name: ".308 Rounds",
    stack: 20,
    use() {
      return { msg: "Ammo for a hunting rifle.", consume: false };
    },
  },
  knife: { name: "Kitchen Knife", stack: 1, weapon: true },
  bat: { name: "Baseball Bat", stack: 1, weapon: true },
  crowbar: { name: "Crowbar", stack: 1, weapon: true },
  pipe: { name: "Lead Pipe", stack: 1, weapon: true },
  pistol: { name: "Pistol", stack: 1, weapon: true },
  shotgun: { name: "Shotgun", stack: 1, weapon: true },
  rifle: { name: "Hunting Rifle", stack: 1, weapon: true },
  ring: { name: "Gold Ring", stack: 5, value: 250 },
  necklace: { name: "Necklace", stack: 5, value: 400 },
  watch: { name: "Luxury Watch", stack: 3, value: 600 },
  gold: { name: "Gold Bar", stack: 3, value: 1500 },
  cash: { name: "Cash ($)", stack: 9999, value: 1, desc: "Still accepted by traders — for now." },
};
for (const it of Object.values(ITEMS)) if (it.value) it.use = valuable(it.value);
const WEAPONS = {
  hatchet: {
    name: "Hatchet",
    dmg: 19,
    range: 22,
    arc: 1.2,
    cd: 0.55,
    st: 9,
    knock: 6,
    len: 8,
    col: "#8a8e92",
  },
  fists: { name: "Fists", dmg: 6, range: 15, arc: 1.1, cd: 0.4, st: 4, knock: 3, len: 0 },
  knife: {
    name: "Kitchen Knife",
    dmg: 14,
    range: 19,
    arc: 1.0,
    cd: 0.38,
    st: 6,
    knock: 3,
    len: 5,
    col: "#c8ccd0",
  },
  bat: {
    name: "Baseball Bat",
    dmg: 22,
    range: 25,
    arc: 1.7,
    cd: 0.7,
    st: 12,
    knock: 9,
    len: 10,
    col: "#9a7448",
  },
  crowbar: {
    name: "Crowbar",
    dmg: 20,
    range: 23,
    arc: 1.4,
    cd: 0.6,
    st: 10,
    knock: 7,
    len: 9,
    col: "#8a3b30",
  },
  pipe: {
    name: "Lead Pipe",
    dmg: 18,
    range: 23,
    arc: 1.4,
    cd: 0.6,
    st: 10,
    knock: 7,
    len: 9,
    col: "#71777c",
  },
  spiked_bat: {
    name: "Spiked Bat",
    dmg: 30,
    range: 25,
    arc: 1.7,
    cd: 0.72,
    st: 12,
    knock: 9,
    len: 10,
    col: "#8a6a44",
  },
  fire_axe: {
    name: "Fire Axe",
    dmg: 30,
    range: 24,
    arc: 1.3,
    cd: 0.8,
    st: 14,
    knock: 8,
    len: 10,
    col: "#7a4a2a",
  },
  shovel: {
    name: "Shovel",
    dmg: 16,
    range: 26,
    arc: 1.3,
    cd: 0.75,
    st: 12,
    knock: 8,
    len: 11,
    col: "#7a7e82",
  },
  spear: { name: "Spear", dmg: 20, range: 32, arc: 0.6, cd: 0.55, st: 8, knock: 5, len: 13, col: "#7a5a38" },
  pistol: {
    name: "Pistol",
    dmg: 34,
    range: 280,
    cd: 0.38,
    spread: 0.13,
    noise: 20,
    ranged: true,
    ammo: "ammo",
    len: 4,
    col: "#2b2d2f",
  },
  shotgun: {
    name: "Shotgun",
    dmg: 13,
    pellets: 6,
    range: 150,
    cd: 0.95,
    spread: 0.3,
    noise: 28,
    ranged: true,
    ammo: "shells",
    len: 7,
    col: "#3a2e24",
  },
  ak47: {
    name: "AK-47",
    dmg: 32,
    range: 330,
    cd: 0.13,
    spread: 0.1,
    noise: 36,
    ranged: true,
    ammo: "ammo_762",
    len: 9,
    col: "#3a2a1e",
    auto: true,
  },
  m4: {
    name: "M4 Carbine",
    dmg: 27,
    range: 360,
    cd: 0.1,
    spread: 0.06,
    noise: 34,
    ranged: true,
    ammo: "ammo_556",
    len: 9,
    col: "#2a2c2e",
    auto: true,
  },
  sniper: {
    name: "M24 Sniper Rifle",
    dmg: 100,
    range: 740,
    cd: 1.5,
    spread: 0.025,
    noise: 40,
    ranged: true,
    ammo: "rifle_ammo",
    len: 15,
    col: "#2e3228",
  },
  rifle: {
    name: "Hunting Rifle",
    dmg: 75,
    range: 420,
    cd: 1.3,
    spread: 0.03,
    noise: 36,
    ranged: true,
    ammo: "rifle_ammo",
    len: 9,
    col: "#4a3a2a",
  },
};
// loot tables — rolls × chance, weighted picks
const LOOT = {
  cabinet: {
    rolls: 2,
    table: [
      ["beans", 4],
      ["chips", 2],
      ["bandage", 2],
      ["matches", 3],
      ["nails", 2],
      ["pills", 2],
      ["lantern", 1],
      ["knife", 1],
      ["ammo", 1],
      ["cloth", 2],
      ["water", 2],
      ["bottle", 2],
      ["rod", 1],
      ["vitamins", 1],
      ["hoodie", 1],
    ],
  },
  raider: {
    rolls: 3,
    chance: 0.75,
    table: [
      ["ammo", 4],
      ["shells", 2],
      ["pistol", 1],
      ["shotgun", 1],
      ["beans", 3],
      ["water", 3],
      ["cash", 3],
      ["bandage", 2],
      ["gascan", 2],
      ["vest_light", 1],
      ["ring", 1],
      ["watch", 1],
      ["pack_small", 1],
      ["pack_hiking", 1],
      ["hoodie", 1],
      ["repair_kit", 1],
      ["ammo_762", 1],
      ["mre", 1],
    ],
  },
  kitchen: {
    rolls: 2,
    table: [
      ["beans", 3],
      ["knife", 2],
      ["matches", 2],
      ["bottle", 2],
      ["water", 2],
      ["chips", 1],
    ],
  },
  mail: {
    rolls: 1,
    chance: 0.35,
    table: [
      ["cash", 3],
      ["matches", 1],
    ],
  },
  berries: { rolls: 2, chance: 0.9, table: [["berries", 1]] },
  deadwood: { rolls: 2, chance: 0.95, table: [["logs", 1]] },
  clothes: {
    rolls: 1,
    table: [
      ["cloth", 5],
      ["bandage", 1],
      ["pack_small", 2],
      ["hoodie", 3],
      ["rain_jacket", 2],
      ["winter_coat", 1],
    ],
  },
  fire: {
    rolls: 2,
    chance: 0.7,
    table: [
      ["fire_axe", 3],
      ["fire_helmet", 3],
      ["firstaid", 1],
      ["bandage", 2],
    ],
  },
  firetruck: {
    rolls: 2,
    chance: 0.7,
    table: [
      ["fire_axe", 2],
      ["fire_helmet", 2],
      ["firstaid", 2],
      ["water", 1],
    ],
  },
  bar: {
    rolls: 2,
    table: [
      ["soda", 4],
      ["water", 2],
      ["cash", 2],
      ["chips", 2],
    ],
  },
  hardware: {
    rolls: 2,
    table: [
      ["planks", 3],
      ["nails", 4],
      ["scrap", 3],
      ["crowbar", 1],
      ["pipe", 1],
      ["hardhat", 2],
      ["fire_axe", 1],
      ["hatchet", 2],
      ["gascan_e", 2],
      ["rod", 1],
      ["bottle", 1],
      ["shovel", 2],
      ["repair_kit", 2],
      ["codelock", 2],
      ["batteries", 2],
    ],
  },
  books: {
    rolls: 1,
    table: [
      ["matches", 2],
      ["cloth", 1],
      ["cash", 1],
    ],
  },
  cabinet_rich: {
    rolls: 2,
    chance: 0.7,
    table: [
      ["beans", 2],
      ["soda", 2],
      ["firstaid", 1],
      ["pills", 2],
      ["watch", 1],
      ["ring", 2],
      ["cash", 3],
      ["ammo", 2],
      ["pistol", 1],
    ],
  },
  dresser_rich: {
    rolls: 2,
    chance: 0.75,
    table: [
      ["ring", 3],
      ["necklace", 3],
      ["watch", 2],
      ["cash", 3],
      ["gold", 1],
    ],
  },
  safe: {
    rolls: 3,
    chance: 0.8,
    table: [
      ["cash", 4],
      ["gold", 3],
      ["ring", 2],
      ["necklace", 2],
      ["watch", 2],
      ["pistol", 1],
      ["ammo", 2],
    ],
  },
  gunsafe: {
    rolls: 3,
    chance: 0.8,
    table: [
      ["rifle", 2],
      ["shotgun", 2],
      ["shells", 3],
      ["rifle_ammo", 3],
      ["pistol", 1],
      ["ammo", 2],
      ["vest_heavy", 1],
      ["vest_light", 1],
      ["scope_8x", 1],
      ["sup_pistol", 1],
    ],
  },
  fridge: {
    rolls: 2,
    table: [
      ["beans", 2],
      ["water", 4],
      ["soda", 2],
      ["meat_raw", 1],
    ],
  },
  fridge_drinks: {
    rolls: 2,
    table: [
      ["soda", 4],
      ["water", 4],
    ],
  },
  shelf_food: {
    rolls: 2,
    table: [
      ["beans", 4],
      ["chips", 3],
      ["soda", 2],
      ["water", 3],
    ],
  },
  shelf_conv: {
    rolls: 2,
    table: [
      ["chips", 3],
      ["soda", 3],
      ["water", 3],
      ["matches", 2],
      ["beans", 2],
      ["batteries", 1],
    ],
  },
  med: {
    rolls: 2,
    table: [
      ["bandage", 4],
      ["pills", 4],
      ["firstaid", 2],
      ["vitamins", 3],
      ["charcoal", 3],
    ],
  },
  bath: {
    rolls: 1,
    table: [
      ["pills", 3],
      ["bandage", 2],
      ["vitamins", 1],
      ["charcoal", 2],
    ],
  },
  junk: {
    rolls: 1,
    table: [
      ["scrap", 3],
      ["nails", 1],
      ["lantern", 1],
    ],
  },
  sports: {
    rolls: 2,
    table: [
      ["bat", 3],
      ["ammo", 1],
      ["shells", 1],
      ["water", 1],
      ["helmet_bike", 2],
      ["rod", 2],
      ["hatchet", 1],
      ["pack_small", 2],
      ["pack_hiking", 1],
      ["rain_jacket", 1],
      ["repair_kit", 1],
    ],
  },
  jewelry: {
    rolls: 2,
    chance: 0.7,
    table: [
      ["ring", 3],
      ["necklace", 3],
      ["watch", 3],
      ["gold", 1],
    ],
  },
  police: {
    rolls: 2,
    table: [
      ["pistol", 2],
      ["ammo", 4],
      ["shells", 2],
      ["shotgun", 1],
      ["bandage", 1],
      ["vest_light", 2],
      ["mil_helmet", 1],
      ["vest_heavy", 1],
      ["pack_mil", 1],
      ["repair_kit", 1],
      ["rain_jacket", 1],
      ["batteries", 1],
      ["gun_light", 2],
      ["sup_pistol", 1],
    ],
  },
  guns: {
    rolls: 2,
    table: [
      ["pistol", 2],
      ["shotgun", 2],
      ["rifle", 1],
      ["ammo", 3],
      ["shells", 3],
      ["rifle_ammo", 2],
      ["vest_light", 1],
      ["mil_helmet", 1],
      ["pack_mil", 1],
      ["repair_kit", 2],
      ["ammo_762", 1],
      ["ammo_556", 1],
      ["sup_pistol", 1],
      ["red_dot", 1],
      ["scope_4x", 1],
      ["gun_light", 1],
    ],
  },
  desk: {
    rolls: 1,
    table: [
      ["pills", 1],
      ["matches", 2],
      ["nails", 1],
      ["cash", 1],
      ["ammo", 1],
    ],
  },
  register: { rolls: 1, chance: 0.7, table: [["cash", 1]] },
  church: {
    rolls: 1,
    table: [
      ["matches", 3],
      ["water", 2],
      ["beans", 1],
    ],
  },
  booth: {
    rolls: 2,
    table: [
      ["ammo", 2],
      ["pistol", 1],
      ["water", 2],
      ["cash", 1],
      ["vest_light", 2],
      ["pack_mil", 1],
    ],
  },
  warehouse: {
    rolls: 2,
    table: [
      ["planks", 3],
      ["nails", 3],
      ["scrap", 3],
      ["crowbar", 1],
      ["hardhat", 1],
      ["gascan_e", 1],
      ["gascan", 1],
      ["hatchet", 1],
      ["shovel", 1],
      ["pack_hiking", 1],
      ["repair_kit", 1],
      ["codelock", 1],
    ],
  },
  car: {
    rolls: 2,
    table: [
      ["scrap", 4],
      ["water", 2],
      ["bandage", 1],
      ["lantern", 1],
      ["pills", 1],
      ["matches", 1],
      ["crowbar", 1],
      ["ammo", 2],
      ["pistol", 1],
      ["gascan_e", 1],
      ["rod", 1],
      ["pack_small", 1],
    ],
  },
  trash: {
    rolls: 1,
    table: [
      ["scrap", 3],
      ["beans", 1],
      ["nails", 2],
      ["pipe", 1],
      ["chips", 1],
      ["bottle", 3],
    ],
  },
  crate: {
    rolls: 2,
    table: [
      ["planks", 4],
      ["nails", 3],
      ["scrap", 2],
      ["beans", 1],
      ["bat", 1],
      ["crowbar", 1],
    ],
  },
  milcrate: {
    rolls: 3,
    chance: 0.85,
    table: [
      ["ak47", 2],
      ["m4", 2],
      ["ammo_762", 5],
      ["ammo_556", 5],
      ["mre", 5],
      ["nvg", 1],
      ["batteries", 3],
      ["tac_vest", 2],
      ["camo_jacket", 3],
      ["pack_tac", 1],
      ["mil_helmet", 3],
      ["firstaid", 2],
      ["repair_kit", 2],
      ["pack_mil", 2],
      ["sniper", 1],
      ["sup_rifle", 2],
      ["scope_4x", 2],
      ["scope_8x", 1],
      ["red_dot", 2],
      ["gun_light", 1],
    ],
  },
  ammobox: {
    rolls: 3,
    chance: 0.9,
    table: [
      ["ammo_762", 4],
      ["ammo_556", 4],
      ["ammo", 3],
      ["shells", 2],
      ["rifle_ammo", 2],
      ["batteries", 1],
      ["sup_pistol", 1],
    ],
  },
  milarms: {
    rolls: 2,
    chance: 0.8,
    table: [
      ["ak47", 3],
      ["m4", 3],
      ["rifle", 2],
      ["shotgun", 2],
      ["pistol", 2],
      ["ammo_762", 2],
      ["ammo_556", 2],
      ["sniper", 2],
      ["sup_rifle", 1],
      ["scope_8x", 1],
      ["scope_12x", 1],
    ],
  },
  military: {
    rolls: 3,
    chance: 0.8,
    table: [
      ["ak47", 2],
      ["m4", 1],
      ["ammo_762", 3],
      ["ammo_556", 2],
      ["nvg", 1],
      ["tac_vest", 1],
      ["camo_jacket", 2],
      ["mre", 2],
      ["batteries", 1],
      ["rifle", 2],
      ["shotgun", 2],
      ["pistol", 2],
      ["rifle_ammo", 4],
      ["shells", 3],
      ["ammo", 4],
      ["vest_heavy", 2],
      ["vest_light", 2],
      ["mil_helmet", 3],
      ["pack_mil", 2],
      ["firstaid", 2],
      ["repair_kit", 2],
      ["winter_coat", 1],
      ["codelock", 1],
      ["sniper", 1],
      ["sup_rifle", 1],
      ["scope_4x", 1],
    ],
  },
  body: {
    rolls: 3,
    table: [
      ["beans", 3],
      ["ammo", 3],
      ["bandage", 2],
      ["pills", 1],
      ["water", 2],
      ["matches", 1],
      ["shells", 1],
      ["pack_small", 1],
      ["hoodie", 1],
    ],
  },
};
const OBJ_NAMES = {
  firetruck: "Fire Truck",
  fountain: "Fountain",
  shipping: "Shipping Container",
  boat: "Boat",
  cabinet: "Cabinet",
  fridge: "Fridge",
  car: "Wrecked Car",
  trash: "Trash Can",
  crate: "Crate",
  body: "Body",
  shelf: "Shelf",
  counter: "Register",
  desk: "Desk",
  safe: "Safe",
  gunsafe: "Gun Safe",
  dresser: "Dresser",
  locker: "Locker",
  rack: "Rack",
  display: "Display Case",
  dumpster: "Dumpster",
  storage: "Storage Box",
  generator: "Generator",
  battery: "Battery",
  solar: "Solar Panel",
  lamp: "Lamp",
  bed: "Bed",
  hbed: "Bed",
  tree: "Tree",
  sofa: "Sofa",
  tv: "TV",
  table: "Table",
  toilet: "Toilet",
  pew: "Pew",
  altar: "Altar",
  bench: "Bench",
  pump: "Gas Pump",
  barrel: "Fire Barrel",
  chair: "Chair",
  armchair: "Armchair",
  ctable: "Coffee Table",
  bookcase: "Bookcase",
  nightstand: "Nightstand",
  wardrobe: "Wardrobe",
  stove: "Stove",
  sink: "Sink",
  bathtub: "Bathtub",
  washer: "Washing Machine",
  plant: "Plant",
  flamp: "Floor Lamp",
  filing: "Filing Cabinet",
  cooler: "Water Cooler",
  pallet: "Pallet",
  drum: "Drum",
  bin: "Bin",
  mailbox: "Mailbox",
  hedge: "Hedge",
  rug: "Rug",
  brush: "Brush",
  berry: "Berry Bush",
  log: "Fallen Log",
  carcass: "Carcass",
  campfire: "Campfire",
  tent: "Tent",
  bedroll: "Bedroll",
  collector: "Rain Collector",
  stash: "Wooden Chest",
  cache: "Buried Stash",
  pile: "Dropped Items",
  pcorpse: "Your Body",
  milcrate: "Military Crate",
  ammobox: "Ammo Box",
  gunrack: "Weapon Rack",
  sandbag: "Sandbags",
  miltent: "Army Tent",
};

// ---------------- Building & crafting recipes ----------------
const BUILD = [
  { cat: "Structure", id: "wall", name: "Wood Wall", cost: { planks: 3, nails: 3 }, tile: true },
  {
    cat: "Structure",
    id: "window",
    name: "Window Wall",
    cost: { planks: 2, nails: 3, scrap: 1 },
    tile: true,
  },
  {
    cat: "Structure",
    id: "door",
    name: "Door",
    cost: { planks: 4, nails: 4, scrap: 1 },
    tile: true,
    desc: "Can be code-locked",
  },
  { cat: "Structure", id: "floor", name: "Wood Floor", cost: { planks: 1 }, tile: true },
  {
    id: "pier",
    name: "Pier Planks",
    cost: { planks: 3, nails: 2 },
    tile: true,
    cat: "Structure",
    desc: "Build over water from the shore — dock boats, fish",
  },
  {
    id: "fence",
    name: "Fence",
    cost: { planks: 2, nails: 2 },
    tile: true,
    cat: "Defense",
    desc: "Close off a perimeter",
  },
  {
    id: "gate",
    name: "Code-lock Gate",
    cost: { planks: 3, nails: 3, scrap: 3 },
    tile: true,
    cat: "Defense",
    desc: "Locked with a 4-digit code; raiders must smash it",
  },
  {
    id: "tower",
    name: "Watchtower",
    cost: { planks: 10, nails: 8, logs: 4 },
    w: 2,
    h: 2,
    cat: "Defense",
    desc: "Climb it to shoot in safety, or post a guard",
  },
  { id: "campfire", name: "Campfire", cost: { logs: 2 }, cat: "Camp", desc: "Light, cooking, boiling water" },
  { id: "tent", name: "Tent", cost: { cloth: 6, logs: 2 }, w: 2, cat: "Camp", desc: "Sleep anywhere" },
  { id: "bedroll", name: "Bedroll", cost: { cloth: 3 }, h: 2, cat: "Camp", desc: "Sleep anywhere" },
  {
    id: "collector",
    name: "Rain Collector",
    cost: { planks: 2, scrap: 2 },
    cat: "Camp",
    desc: "Slowly collects clean water",
  },
  { cat: "Storage", id: "storage", name: "Storage Box", cost: { planks: 3, nails: 2 }, desc: "12 slots" },
  {
    cat: "Storage",
    id: "stash",
    name: "Wooden Chest",
    cost: { planks: 6, nails: 4, scrap: 1 },
    w: 2,
    desc: "30 slots — place it anywhere, DayZ style",
  },
  {
    cat: "Storage",
    id: "cache",
    name: "Buried Stash",
    cost: { cloth: 2 },
    desc: "16 slots, hidden underground. Needs a shovel and bare ground",
  },
  { cat: "Furniture", id: "bed", name: "Bed", cost: { planks: 3, nails: 2, cloth: 2 }, h: 2 },
  {
    cat: "Furniture",
    id: "lamp",
    name: "Lamp",
    cost: { scrap: 2, nails: 1 },
    desc: "Lights up when powered",
  },
  {
    cat: "Power",
    id: "generator",
    name: "Generator",
    cost: { scrap: 12, nails: 4 },
    desc: "One fuel can powers the area for 8 hours. Noisy.",
  },
  {
    cat: "Power",
    id: "solar",
    name: "Solar Panel",
    cost: { scrap: 6, nails: 2 },
    desc: "Charges batteries by day (outdoors)",
  },
  {
    cat: "Power",
    id: "battery",
    name: "Battery",
    cost: { scrap: 8 },
    desc: "Stores solar power for the night",
  },
  {
    cat: "Scrap",
    id: "scrap",
    name: "Scrap",
    cost: {},
    desc: "Dismantle furniture, cars, trees and your builds",
  },
];
BUILD.push(
 {cat:"Defense",id:"barricade",name:"Barricade",tile:true,cost:{planks:3,nails:2},desc:"Blocks movement, shots pass through. Attackers have to break it down."},
 {cat:"Defense",id:"sandbags",name:"Sandbags",tile:true,cost:{cloth:4,logs:1},desc:"Blocks movement and bullets. Stand next to it to fire over the top."},
 {cat:"Defense",id:"steelgate",name:"Reinforced Gate",tile:true,cost:{planks:4,nails:5,scrap:7},desc:"Takes twice as long to breach. Accepts a code lock."},
 {cat:"Defense",id:"wire",name:"Barbed Wire",tile:true,cost:{scrap:3,nails:2},desc:"Slows and cuts anything that crosses it, you included. Wears out."},
 {cat:"Defense",id:"spikes",name:"Spike Boards",tile:true,cost:{planks:2,nails:6},desc:"Stab whoever steps on them. Good for a few steps, then they need repair."},
 {cat:"Defense",id:"cans",name:"Tin Can Line",tile:true,cost:{scrap:2,cloth:1},desc:"Rattles when an enemy crosses it. Guards nearby go and look."},
 {cat:"Defense",id:"floodlight",name:"Floodlight",cost:{scrap:8,nails:2,planks:1},desc:"Needs power. At night your guards see farther and hit more often around it."},
 {cat:"Defense",id:"repair62",name:"Repair",tile:true,cost:{planks:1,nails:1},desc:"Mends a damaged wall, fence or defence."}
);
const CRAFT = [
  { out: ["bandage", 1], cost: { cloth: 2 } },
  { out: ["firstaid", 1], cost: { bandage: 2, pills: 2 } },
  { out: ["spiked_bat", 1], cost: { bat: 1, nails: 6 } },
  { out: ["spear", 1], cost: { planks: 2, knife: 1 } },
  { out: ["lantern", 1], cost: { scrap: 3, cloth: 1 } },
  { out: ["splint", 1], cost: { planks: 1, cloth: 2 } },
  { out: ["rod", 1], cost: { planks: 1, cloth: 1, nails: 1 } },
  { out: ["hatchet", 1], cost: { planks: 1, scrap: 3 } },
  { out: ["bandage", 2], cost: { hide: 1 } },
  { out: ["repair_kit", 1], cost: { scrap: 2, cloth: 1, nails: 2 } },
  { out: ["codelock", 1], cost: { scrap: 3, nails: 1 } },
];
// what dismantling gives back
const SCRAP_YIELD = {
  cabinet: { planks: 2, nails: 1 },
  dresser: { planks: 2, nails: 1 },
  table: { planks: 2, nails: 1 },
  crate: { planks: 2, nails: 1 },
  pew: { planks: 3, nails: 1 },
  bench: { planks: 2, nails: 1 },
  counter: { planks: 2, nails: 1 },
  storage: { planks: 2, nails: 1 },
  desk: { planks: 2, nails: 2, scrap: 1 },
  altar: { planks: 2, cloth: 1 },
  sofa: { planks: 1, cloth: 3 },
  bed: { planks: 2, cloth: 2 },
  hbed: { scrap: 2, cloth: 2 },
  rack: { scrap: 1, cloth: 2 },
  shelf: { scrap: 2, nails: 1 },
  display: { scrap: 1 },
  locker: { scrap: 3 },
  safe: { scrap: 4 },
  gunsafe: { scrap: 4 },
  fridge: { scrap: 3 },
  tv: { scrap: 2 },
  toilet: { scrap: 1 },
  trash: { scrap: 1 },
  dumpster: { scrap: 4 },
  car: { scrap: 6, nails: 2 },
  firetruck: { scrap: 12, nails: 2 },
  shipping: { scrap: 8 },
  boat: { planks: 4, scrap: 3 },
  pump: { scrap: 3 },
  tree: { logs: 2, planks: 1 },
  generator: { scrap: 6, nails: 2 },
  battery: { scrap: 4 },
  solar: { scrap: 3, nails: 1 },
  lamp: { scrap: 1 },
  wall: { planks: 2, nails: 1 },
  window: { planks: 1, nails: 1 },
  barricade:{planks:1,nails:1}, sandbags:{cloth:2}, wire:{scrap:1}, spikes:{planks:1,nails:1}, cans:{scrap:1}, floodlight:{scrap:4}, steelgate:{planks:2,nails:2,scrap:3},
  gate: { planks: 2, nails: 2, scrap: 2 },
  tower: { planks: 6, nails: 4, logs: 2 },
  stall: { planks: 2 },
  door: { planks: 2, nails: 2 },
  floor: { planks: 1 },
  fence: { planks: 1 },
  pier: { planks: 2 },
  chair: { planks: 1 },
  armchair: { cloth: 2, planks: 1 },
  ctable: { planks: 2 },
  bookcase: { planks: 3 },
  nightstand: { planks: 1, nails: 1 },
  wardrobe: { planks: 3, nails: 1 },
  stove: { scrap: 4 },
  sink: { scrap: 2 },
  bathtub: { scrap: 3 },
  washer: { scrap: 4 },
  plant: {},
  flamp: { scrap: 1 },
  filing: { scrap: 3 },
  cooler: { scrap: 1 },
  pallet: { planks: 3 },
  drum: { scrap: 3 },
  bin: { scrap: 1 },
  mailbox: { scrap: 1 },
  hedge: { logs: 1 },
  berry: {},
  milcrate: { planks: 2, nails: 1 },
  ammobox: { scrap: 1 },
  gunrack: { scrap: 2, planks: 1 },
  stash: { planks: 4, nails: 2 },
  cache: { cloth: 1 },
  log: { logs: 2 },
  campfire: { logs: 1 },
  tent: { cloth: 4, logs: 1 },
  bedroll: { cloth: 2 },
  collector: { planks: 1, scrap: 1 },
  brush: {},
};
const POWER_TYPES = new Set(["generator", "battery", "solar", "lamp", "floodlight"]);
const POWERED_USERS = new Set(["tv", "fridge", "desk", "counter", "lamp"]);
const STORE_TYPES = { storage: 12, stash: 30, cache: 16, pile: 24, pcorpse: 12 };
const ACT_TYPES = new Set([
  "generator",
  "battery",
  "solar",
  "storage",
  "stash",
  "cache",
  "pile",
  "pcorpse",
  "bed",
  "hbed",
  "campfire",
  "collector",
  "toilet",
  "tent",
  "miltent",
  "bedroll",
  "tower",
]);
const BUILDING_NAMES = {
  house_s: "House",
  house_m: "House",
  mansion: "Mansion",
  apartment: "Apartments",
  supermarket: "Supermarket",
  mall: "Shopping Mall",
  hospital: "Hospital",
  police: "Police Station",
  gunstore: "Gun Store",
  conv: "Convenience Store",
  kiosk: "Gas Station",
  church: "Church",
  clinic: "Clinic",
  warehouse: "Warehouse",
  booth: "Guard Booth",
  office: "Office Building",
  shop: "Shop",
  firestation: "Fire Station",
};
const SHOP_NAMES = {
  diner: "Diner",
  bar: "Bar",
  hardware: "Hardware Store",
  pharmacy: "Pharmacy",
  clothes: "Clothing Store",
  bank: "Bank",
  books: "Bookstore",
};
function buildingName(b) {
  if (b.barn) return "Barn";
  if (b.name) return titleCase(b.name);
  if (b.t === "shop") return SHOP_NAMES[b.kind] || "Shop";
  return BUILDING_NAMES[b.t] || "Building";
}

// ---------------- RNG / helpers ----------------
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function th(x, y, k) {
  let h = (x * 374761393 + y * 668265263 + k * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}
function escapeHtml(s) {
  return s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}

// ---------------- Tiles / materials ----------------
const T = 16,
  CH = 32;
const TL = {
  GRASS: 0,
  DIRT: 1,
  ASPH: 2,
  WALK: 3,
  WOOD: 4,
  KTILE: 5,
  WALL: 6,
  WATER: 7,
  CONC: 8,
  LINO: 9,
  CARPET: 10,
  FOREST: 11,
  WINDOW: 12,
  FENCE: 13,
  PARK: 14,
  SEA: 15,
  SAND: 16,
  PIER: 17,
  FIELD: 18,
};
const MATS = [
  { face: "#6e4a3c", line: "#523428", cap: "#2c2420", pat: "brick" }, // 0 red brick
  { face: "#6d5c4c", line: "#54473b", cap: "#2c2622", pat: "brick" }, // 1 brown brick
  { face: "#8a8578", line: "#6b675e", cap: "#2e2c29", pat: "siding" }, // 2 white siding
  { face: "#56656a", line: "#434f52", cap: "#262b2c", pat: "siding" }, // 3 blue siding
  { face: "#8a7c66", line: "#776a56", cap: "#2f2a24", pat: "plain" }, // 4 stucco
  { face: "#686a6a", line: "#555757", cap: "#2a2b2c", pat: "block" }, // 5 concrete
  { face: "#6a645a", line: "#4f4a43", cap: "#2a2826", pat: "stone" }, // 6 stone
  { face: "#8c8a84", line: "#74726c", cap: "#33322f", pat: "block" }, // 7 light concrete
  { face: "#6e5236", line: "#4c3622", cap: "#2e2418", pat: "planks" }, // 8 player-built wood
];
const CARPETS = ["#5a3434", "#3a4658", "#5b5440", "#3f4d3f", "#4e3a52"];

let W, H, N, fden, map, mat, bld, mark, reserved, regionId, objGrid, walk, doors, objs, buildings, regions;
let NCX, NCY, chunkObjs, chunkDoors, chunkBlds, chunkDecals;
const idx = (x, y) => y * W + x,
  inB = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const cidx = (x, y) => Math.floor(y / CH) * NCX + Math.floor(x / CH);

let nextObjId = 0,
  worldObjCount = 0,
  objById = [],
  removedIds = new Set(),
  built = [];
let OBJ_BY_B = new Map(),
  BUILDING_WORLD = false;
function addObj(o) {
  o.id = nextObjId++;
  o.w = o.w || 1;
  o.h = o.h || 1;
  if (o.sortY === undefined) o.sortY = (o.y + o.h) * T - 2;
  objs.push(o);
  if (o.b !== undefined) {
    let L = OBJ_BY_B.get(o.b);
    if (!L) OBJ_BY_B.set(o.b, (L = []));
    L.push(o);
  }
  for (let dy = 0; dy < o.h; dy++) for (let dx = 0; dx < o.w; dx++) objGrid[idx(o.x + dx, o.y + dy)] = o;
  chunkObjs[cidx(o.x, o.y)].push(o);
  return o;
}
function removeObj(o) {
  for (let dy = 0; dy < o.h; dy++)
    for (let dx = 0; dx < o.w; dx++) {
      const i = idx(o.x + dx, o.y + dy);
      if (objGrid[i] === o) objGrid[i] = null;
      refreshWalk(o.x + dx, o.y + dy);
    }
  const L = chunkObjs[cidx(o.x, o.y)],
    k = L.indexOf(o);
  if (k >= 0) L.splice(k, 1);
  const j = objs.indexOf(o);
  if (j >= 0) objs.splice(j, 1);
  if (o.id < worldObjCount) removedIds.add(o.id);
  if (POWER_TYPES.has(o.type)) recomputePower();
}
function refreshWalk(x, y) {
  if (!walk || !inB(x, y)) return;
  const i = idx(x, y),
    t = map[i];
  walk[i] =
    t !== TL.WALL &&
    t !== TL.WINDOW &&
    (t !== TL.FENCE || piso62(i)) &&
    t !== TL.WATER &&
    t !== TL.SEA &&
    !(objGrid[i] && objGrid[i].solid)
      ? 1
      : 0;
}
function dirtyChunks(x, y) {
  for (const yy of [y - 1, y, y + 1]) if (inB(x, yy)) chunkCache.delete(cidx(x, yy));
}
function areaFree(x, y, w, h) {
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) {
      if (!inB(xx, yy)) return false;
      const i = idx(xx, yy);
      if (objGrid[i] || reserved[i] || doors.has(i)) return false;
      const t = map[i];
      if (t === TL.WALL || t === TL.WINDOW || t === TL.FENCE || t === TL.WATER || t === TL.SEA) return false;
    }
  return true;
}

// ---------------- World construction ----------------
// The world is authored on a coarse design grid; the game runs it at WS x that size so
// houses, rooms, streets and rivers have room around the (unchanged) characters.
const WS = 1;
const WORLD_VERSION = () => (window.WORLD.version || 1) * 10 + WS;
function scaledWorld(D) {
  const s = WS,
    R = (r) => ({ ...r, x: r.x * s, y: r.y * s, w: r.w * s, h: r.h * s });
  const thin = (r) => {
    const o = R(r);
    if (r.w === 1) o.w = 1;
    if (r.h === 1) o.h = 1;
    return o;
  };
  const P = (pts) => pts.map(([x, y]) => [x * s, y * s]);
  return {
    version: D.version,
    W: D.W * s,
    H: D.H * s,
    spawn: D.spawn,
    coast: D.coast ? P(D.coast) : null,
    regions: D.regions.map((r) => {
      const o = R(r);
      if (r.poly) o.poly = P(r.poly);
      return o;
    }),
    roads: D.roads.map(R),
    walks: D.walks.map(R),
    lots: D.lots.filter((l) => l.k !== "path").map(R),
    lakes: D.lakes.map((l) => ({ ...l, x: l.x * s, y: l.y * s, rx: l.rx * s, ry: l.ry * s })),
    river: { w: D.river.w * 1.3, pts: P(D.river.pts) },
    forests: D.forests.map((f) => ({ ...f, x: f.x * s, y: f.y * s, rx: f.rx * s, ry: f.ry * s })),
    buildings: D.buildings.map((b) => ({
      ...b,
      lx: b.x,
      ly: b.y,
      lw: b.w,
      lh: b.h,
      ldoors: b.doors,
      x: b.x * s,
      y: b.y * s,
      w: b.w * s,
      h: b.h * s,
      doors: [],
    })),
    fences: D.fences.map(thin),
    walls: D.walls.map(thin),
    pools: D.pools.map(R),
    props: D.props.map((p) => ({ ...p, x: p.x * s, y: p.y * s })),
    cars: D.cars.map((c) => ({ ...c, x: c.x * s, y: c.y * s })),
    boats: (D.boats || []).map((b) => ({ ...b, x: b.x * s, y: b.y * s })),
  };
}
let SW = null;
function buildWorld() {
  if (!SW) SW = scaledWorld(window.WORLD);
  const WD = SW;
  W = WD.W;
  H = WD.H;
  N = W * H;
  map = new Uint8Array(N);
  mat = new Uint8Array(N);
  bld = new Int16Array(N).fill(-1);
  mark = new Uint8Array(N);
  reserved = new Uint8Array(N);
  regionId = new Uint8Array(N).fill(255);
  objGrid = new Array(N).fill(null);
  BUILDING_WORLD = true;
  doors = new Map();
  objs = [];
  OBJ_BY_B = new Map();
  buildings = [];
  regions = WD.regions;
  nextObjId = 0;
  removedIds = new Set();
  built = [];
  walk = null;
  NCX = Math.ceil(W / CH);
  NCY = Math.ceil(H / CH);
  chunkObjs = Array.from({ length: NCX * NCY }, () => []);
  chunkDoors = Array.from({ length: NCX * NCY }, () => []);
  chunkBlds = Array.from({ length: NCX * NCY }, () => []);
  chunkDecals = Array.from({ length: NCX * NCY }, () => []);
  chunkCache.clear();
  const rect = (r, fn) => {
    for (let y = Math.max(0, r.y); y < Math.min(H, r.y + r.h); y++)
      for (let x = Math.max(0, r.x); x < Math.min(W, r.x + r.w); x++) fn(idx(x, y), x, y);
  };
  const ell = (e, fn) => {
    for (let y = Math.max(0, e.y - e.ry - 1); y <= Math.min(H - 1, e.y + e.ry + 1); y++)
      for (let x = Math.max(0, e.x - e.rx - 1); x <= Math.min(W - 1, e.x + e.rx + 1); x++) {
        const d = ((x - e.x) / e.rx) ** 2 + ((y - e.y) / e.ry) ** 2;
        if (d < 1 - th(x, y, 5) * 0.12) fn(idx(x, y), x, y);
      }
  };
  // sea outside the coastline (scanline fill of the authored polygon)
  fden = new Uint8Array(N);
  if (WD.coast) {
    const P = WD.coast;
    map.fill(TL.SEA);
    for (let y = 0; y < H; y++) {
      const xs = [];
      const yc = y + 0.5;
      for (let a = 0, b = P.length - 1; a < P.length; b = a++) {
        const [x1, y1] = P[a],
          [x2, y2] = P[b];
        if (y1 > yc !== y2 > yc) xs.push(x1 + ((yc - y1) * (x2 - x1)) / (y2 - y1));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (
          let x = Math.max(0, Math.ceil(xs[k] - 0.5));
          x <= Math.min(W - 1, Math.floor(xs[k + 1] - 0.5));
          x++
        )
          map[idx(x, y)] = TL.GRASS;
    }
  }
  // extra land masses (expanded map)
  for (const P of WD.coastExtra || [])
    for (let y = 0; y < H; y++) {
      const xs = [];
      const yc = y + 0.5;
      for (let a = 0, b = P.length - 1; a < P.length; b = a++) {
        const [x1, y1] = P[a],
          [x2, y2] = P[b];
        if (y1 > yc !== y2 > yc) xs.push(x1 + ((yc - y1) * (x2 - x1)) / (y2 - y1));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (
          let x = Math.max(0, Math.ceil(xs[k] - 0.5));
          x <= Math.min(W - 1, Math.floor(xs[k + 1] - 0.5));
          x++
        )
          map[idx(x, y)] = TL.GRASS;
    }
  // Necrotic Crusade: chão vindo do mapa do Necrotic, tile a tile (no lugar de costa/rio/lagos)
  if (WD.base) WD.base(map, fden, mat, W, H);
  // nature
  for (const f of WD.forests)
    ell(f, (i) => {
      if (map[i] === TL.SEA) return;
      map[i] = TL.FOREST;
      fden[i] = Math.max(fden[i], Math.round((f.d || 0.15) * 255));
    });
  for (const l of WD.lakes)
    ell(l, (i) => {
      map[i] = TL.WATER;
    });
  const rv = WD.river,
    rr = rv.w / 2;
  for (let s = 0; s < rv.pts.length - 1; s++) {
    const [x1, y1] = rv.pts[s],
      [x2, y2] = rv.pts[s + 1],
      L = Math.hypot(x2 - x1, y2 - y1);
    for (let t = 0; t <= L; t += 1) {
      const cx = x1 + ((x2 - x1) * t) / L,
        cy = y1 + ((y2 - y1) * t) / L,
        r = rr + Math.sin((cx + cy) * 0.05) * 1.5;
      for (let y = Math.floor(cy - r); y <= cy + r; y++)
        for (let x = Math.floor(cx - r); x <= cx + r; x++)
          if (inB(x, y) && Math.hypot(x - cx, y - cy) <= r) map[idx(x, y)] = TL.WATER;
    }
  }
  // beaches: land within 2 tiles of the sea
  if (WD.coast) {
    const dist = new Uint8Array(N);
    let q = [];
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = idx(x, y);
        if (map[i] !== TL.SEA) continue;
        for (const j of [i - 1, i + 1, i - W, i + W])
          if ((map[j] === TL.GRASS || map[j] === TL.FOREST) && !dist[j]) {
            dist[j] = 1;
            q.push(j);
          }
      }
    for (let d = 1; d <= 4 && q.length; d++) {
      const nq = [];
      for (const i of q) {
        const x = i % W,
          y = (i / W) | 0;
        if (d > 2 + (th(x, y, 21) > 0.5 ? 1 : 0) + (th(x >> 3, y >> 3, 22) > 0.6 ? 1 : 0)) continue;
        map[i] = TL.SAND;
        fden[i] = 0;
        for (const j of [i - 1, i + 1, i - W, i + W])
          if (j >= 0 && j < N && (map[j] === TL.GRASS || map[j] === TL.FOREST) && !dist[j]) {
            dist[j] = d + 1;
            nq.push(j);
          }
      }
      q = nq;
    }
  }
  // settlements: clear ground
  const polyFill = (P, fn) => {
    let y0 = 1e9,
      y1 = -1e9;
    for (const [, y] of P) {
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(H - 1, Math.ceil(y1)); y++) {
      const xs = [],
        yc = y + 0.5;
      for (let a = 0, b = P.length - 1; a < P.length; b = a++) {
        const [xa, ya] = P[a],
          [xb, yb] = P[b];
        if (ya > yc !== yb > yc) xs.push(xa + ((yc - ya) * (xb - xa)) / (yb - ya));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (
          let x = Math.max(0, Math.ceil(xs[k] - 0.5));
          x <= Math.min(W - 1, Math.floor(xs[k + 1] - 0.5));
          x++
        )
          fn(idx(x, y), x, y);
    }
  };
  regions.forEach((r, ri) => {
    if (r.poly)
      polyFill(r.poly, (i) => {
        regionId[i] = ri;
        if (map[i] === TL.FOREST) map[i] = TL.GRASS;
      });
    else
      rect(r, (i) => {
        map[i] = TL.GRASS;
        regionId[i] = ri;
      });
  });
  // lots
  for (const l of WD.lots) {
    if (l.k === "path")
      rect(l, (i) => {
        map[i] = TL.DIRT;
        reserved[i] = 1;
      });
    else if (l.k === "pier")
      rect(l, (i) => {
        map[i] = TL.PIER;
      });
    else if (l.k === "field")
      rect(l, (i) => {
        map[i] = TL.FIELD;
      });
    else if (l.k === "park")
      rect(l, (i) => {
        map[i] = TL.PARK;
      });
    else
      rect(l, (i, x, y) => {
        map[i] = TL.CONC;
        if (l.k === "parking" && (x - l.x) % 3 === 0 && y >= l.y + l.h - 2) mark[i] |= 4;
      });
  }
  // roads
  for (const r of WD.roads)
    rect(r, (i) => {
      map[i] = TL.ASPH;
    });
  for (const r of WD.walks)
    rect(r, (i) => {
      if (map[i] !== TL.ASPH) map[i] = TL.WALK;
    });
  // centre lines (skip intersections)
  const isA = (x, y) => inB(x, y) && map[idx(x, y)] === TL.ASPH;
  for (const r of WD.roads) {
    if (r.k === "road") continue;
    if (r.w > r.h && r.h >= 4) {
      const yy = r.y + Math.floor(r.h / 2) - 1;
      for (let x = r.x; x < r.x + r.w; x++)
        if (inB(x, yy) && !isA(x, r.y - 1) && !isA(x, r.y + r.h)) mark[idx(x, yy)] |= 1;
    } else if (r.h > r.w && r.w >= 4) {
      const xx = r.x + Math.floor(r.w / 2) - 1;
      for (let y = r.y; y < r.y + r.h; y++)
        if (inB(xx, y) && !isA(r.x - 1, y) && !isA(r.x + r.w, y)) mark[idx(xx, y)] |= 2;
    }
  }
  for (const p of WD.pools)
    rect(p, (i, x, y) => {
      map[i] = x === p.x || y === p.y || x === p.x + p.w - 1 || y === p.y + p.h - 1 ? TL.CONC : TL.WATER;
    });
  for (const f of WD.fences)
    rect(f, (i) => {
      if (map[i] === TL.GRASS || map[i] === TL.PARK) map[i] = TL.FENCE;
    });
  for (const w of WD.walls)
    rect(w, (i) => {
      map[i] = TL.WALL;
      mat[i] = w.mat ?? 7;
    });
  // buildings
  for (const b0 of WD.buildings) {
    const b = { ...b0 };
    buildings[b.id] = b;
    buildInterior(b);
  }
  for (const b of buildings) if (b) carveDoorPaths(b);
  // props & cars
  for (const p of WD.props) {
    const w = p.w || 1;
    if (!areaFree(p.x, p.y, w, 1)) continue;
    if (p.t === "tree")
      addObj({ type: "tree", x: p.x, y: p.y, solid: true, v: Math.floor(th(p.x, p.y, 3) * 3) });
    else if (p.t === "barrel")
      addObj({ type: "barrel", x: p.x, y: p.y, solid: true, light: true, seed: th(p.x, p.y, 4) * 100 });
    else if (p.t === "bench") addObj({ type: "bench", x: p.x, y: p.y, w: 2, solid: true });
    else if (p.t === "dumpster")
      addObj({ type: "dumpster", x: p.x, y: p.y, w: 2, solid: true, container: "trash" });
    else if (p.t === "trash") addObj({ type: "trash", x: p.x, y: p.y, solid: true, container: "trash" });
    else if (p.t === "crate") addObj({ type: "crate", x: p.x, y: p.y, solid: true, container: "crate" });
    else if (p.t === "pump") addObj({ type: "pump", x: p.x, y: p.y, solid: true });
    else if (p.t === "fountain") {
      if (areaFree(p.x, p.y, 2, 2)) addObj({ type: "fountain", x: p.x, y: p.y, w: 2, h: 2, solid: true });
    } else if (p.t === "container")
      addObj({ type: "shipping", x: p.x, y: p.y, w: 2, solid: true, container: "warehouse", c: p.c });
  }
  for (const c of WD.cars) {
    const w = c.v ? 2 : 3,
      h = c.v ? 3 : 2;
    if (areaFree(c.x, c.y, w, h))
      addObj({
        type: "car",
        x: c.x,
        y: c.y,
        w,
        h,
        vert: !!c.v,
        c: c.c,
        flip: th(c.x, c.y, 9) < 0.5,
        solid: true,
        container: "car",
        kind: th(c.x, c.y, 11) < 0.62 ? "sedan" : th(c.x, c.y, 11) < 0.85 ? "pickup" : "van",
      });
  }
  // vegetation (forest tiles dense, open grass sparse)
  const nearB = (x, y) => {
    for (let yy = y - 2; yy <= y + 2; yy++)
      for (let xx = x - 2; xx <= x + 2; xx++)
        if (inB(xx, yy) && (bld[idx(xx, yy)] >= 0 || map[idx(xx, yy)] === TL.WALL)) return true;
    return false;
  };
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = idx(x, y),
        t = map[i];
      if (regionId[i] !== 255) continue;
      const p = t === TL.FOREST ? Math.min(0.55, (fden[i] / 255) * 2.4 + 0.06) : t === TL.GRASS ? 0.006 : 0;
      if (!p || th(x, y, 77) >= p) continue;
      let ok = true;
      for (let yy = y - 1; yy <= y + 1 && ok; yy++)
        for (let xx = x - 1; xx <= x + 1; xx++) {
          const j = idx(xx, yy),
            tt = map[j];
          if ((tt !== TL.GRASS && tt !== TL.FOREST) || objGrid[j] || reserved[j]) {
            ok = false;
            break;
          }
        }
      if (ok && !nearB(x, y)) addObj({ type: "tree", x, y, solid: true, v: Math.floor(th(x, y, 3) * 3) });
    }
  dressForest();
  // solar sites: battery inside, panels in the yard
  for (const b of WD.buildings) if (b.solar) placeSolarSite(buildings[b.id]);
  objs = objs.filter((o) => !o._gone);
  placeVehicles(WD);
  placePeople();
  {
    const byB = new Map();
    for (const o of objs)
      if (o.b !== undefined && o.b >= 0) {
        if (!byB.has(o.b)) byB.set(o.b, []);
        byB.get(o.b).push(o);
      }
    for (const b of buildings)
      if (b) {
        const L = byB.get(b.id) || [];
        if (b._accN === L.length) continue;
        ensureAccess(b, L);
      }
  }
  objs = objs.filter((o) => !o._gone);
  BUILDING_WORLD = false;
  walk = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const t = map[i];
    walk[i] =
      t !== TL.WALL &&
      t !== TL.WINDOW &&
      t !== TL.FENCE &&
      t !== TL.WATER &&
      t !== TL.SEA &&
      !(objGrid[i] && objGrid[i].solid)
        ? 1
        : 0;
  }
  worldObjCount = nextObjId;
  objById = [];
  for (const o of objs) objById[o.id] = o;
  buildMinimap();
  recomputePower();
}
function carveDoorPaths(b) {
  const good = (t) =>
    t === TL.ASPH || t === TL.WALK || t === TL.CONC || t === TL.DIRT || t === TL.PIER || t === TL.PARK ||
    t === TL.ROAD || t === TL.COBBLE;
  for (const [dx, dy] of b.doors) {
    const ox = dx === b.x ? -1 : dx === b.x + b.w - 1 ? 1 : 0,
      oy = dy === b.y ? -1 : dy === b.y + b.h - 1 ? 1 : 0;
    if (!ox && !oy) continue;
    let ok = -1;
    for (let k = 1; k <= 70; k++) {
      const x = dx + ox * k,
        y = dy + oy * k;
      if (!inB(x, y)) break;
      const i = idx(x, y),
        t = map[i];
      if (bld[i] >= 0 || t === TL.WALL || t === TL.WATER || t === TL.SEA || t === TL.WINDOW) break;
      if (good(t) && k > 1) {
        ok = k;
        break;
      }
      if (good(t) && k === 1) {
        ok = 1;
        break;
      }
    }
    const len = ok > 0 ? ok : 3;
    for (let k = 1; k < len; k++) {
      const x = dx + ox * k,
        y = dy + oy * k;
      const i = idx(x, y);
      map[i] = TL.DIRT;
      reserved[i] = 1;
      const o = objGrid[i];
      if (o && !o.b) removeObjRaw(o);
    }
    for (let k = 1; k <= 2; k++) {
      const x = dx + ox * k,
        y = dy + oy * k;
      if (inB(x, y)) reserved[idx(x, y)] = 1;
    }
  }
}
function placeSolarSite(b) {
  // battery: first free interior tile next to a wall
  let bat = null;
  for (let y = b.y + 1; y < b.y + b.h - 1 && !bat; y++)
    for (let x = b.x + 1; x < b.x + b.w - 1; x++) {
      const nearWall =
        isWallish(x - 1, y) || isWallish(x + 1, y) || isWallish(x, y - 1) || isWallish(x, y + 1);
      if (nearWall && areaFree(x, y, 1, 1) && !doorAdj(x, y)) {
        bat = addObj({ type: "battery", x, y, solid: true, charge: 60, b: b.id });
        break;
      }
    }
  // two panels on open ground beside the house
  let n = 0;
  for (let r = 1; r <= 3 && n < 2; r++)
    for (let x = b.x - r; x <= b.x + b.w - 1 + r && n < 2; x++)
      for (const y of [b.y - r, b.y + b.h - 1 + r]) {
        if (n >= 2) break;
        if (!inB(x, y)) continue;
        const t = map[idx(x, y)];
        if ((t === TL.GRASS || t === TL.PARK) && areaFree(x, y, 1, 1) && !reserved[idx(x, y)]) {
          addObj({ type: "solar", x, y, solid: true });
          n++;
        }
      }
}
function doorAdj(x, y) {
  return (
    doors.has(idx(x - 1, y)) ||
    doors.has(idx(x + 1, y)) ||
    doors.has(idx(x, y - 1)) ||
    doors.has(idx(x, y + 1))
  );
}

// ---------------- Building interiors (one template per building type) ----------------
function buildInterior(b) {
  // Templates are written for the design-size footprint (b.lw x b.lh). They fill a small logical
  // grid; rasterInterior() then stretches rooms to the real footprint, keeping walls one tile thin
  // and furniture at its real size (pushed against walls, rows of shelves/counters extended).
  const BW = b.lw,
    BH = b.lh,
    bx0 = b.lx,
    by0 = b.ly;
  const d0 = b.ldoors[0];
  b.front = d0[1] === by0 ? "N" : d0[1] === by0 + BH - 1 ? "S" : d0[0] === bx0 ? "W" : "E";
  const NS = b.front === "N" || b.front === "S";
  const LW = NS ? BW : BH,
    LD = NS ? BH : BW;
  const L =
    b.front === "S"
      ? (u, v) => [u, BH - 1 - v]
      : b.front === "N"
        ? (u, v) => [u, v]
        : b.front === "W"
          ? (u, v) => [v, u]
          : (u, v) => [BW - 1 - v, u];
  const toLocal = (x, y) =>
    b.front === "S"
      ? [x - bx0, by0 + BH - 1 - y]
      : b.front === "N"
        ? [x - bx0, y - by0]
        : b.front === "W"
          ? [y - by0, x - bx0]
          : [y - by0, bx0 + BW - 1 - x];
  const rb = mulberry32(b.id * 7919 + 13),
    RI = (a, c) => a + Math.floor(rb() * (c - a + 1)),
    chance = (p) => rb() < p;
  const LN = BW * BH,
    map = new Uint8Array(LN),
    mat = new Uint8Array(LN),
    reserved = new Uint8Array(LN),
    objGrid = new Array(LN).fill(null),
    doorsL = new Set(),
    lobjs = [];
  const I = (u, v) => {
    const [x, y] = L(u, v);
    return y * BW + x;
  };
  const inside = (u, v) => u > 0 && v > 0 && u < LW - 1 && v < LD - 1;
  const resv = (u, v) => {
    if (inside(u, v)) reserved[I(u, v)] = 1;
  };
  const setF = (u0, v0, u1, v1, t) => {
    for (let v = v0; v <= v1; v++)
      for (let u = u0; u <= u1; u++) {
        if (!inside(u, v)) continue;
        const i = I(u, v);
        if (map[i] !== TL.WALL) map[i] = t;
      }
  };
  const wallAt = (u, v) => {
    if (!inside(u, v)) return;
    const i = I(u, v);
    if (reserved[i]) return;
    map[i] = TL.WALL;
    mat[i] = b.mat;
  };
  const vw = (u, v0, v1, gaps = []) => {
    for (const g of gaps) {
      resv(u - 1, g);
      resv(u, g);
      resv(u + 1, g);
    }
    for (let v = v0; v <= v1; v++) if (!gaps.includes(v)) wallAt(u, v);
  };
  const hw = (v, u0, u1, gaps = []) => {
    for (const g of gaps) {
      resv(g, v - 1);
      resv(g, v);
      resv(g, v + 1);
    }
    for (let u = u0; u <= u1; u++) if (!gaps.includes(u)) wallAt(u, v);
  };
  const put = (type, u, v, o = {}) => {
    const lw = o.w || 1,
      lh = o.h || 1;
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1,
      y1 = -1;
    const cells = [];
    for (let dv = 0; dv < lh; dv++)
      for (let du = 0; du < lw; du++) {
        if (!inside(u + du, v + dv)) return null;
        const i = I(u + du, v + dv);
        if (
          map[i] === TL.WALL ||
          map[i] === TL.WINDOW ||
          map[i] === TL.FENCE ||
          reserved[i] ||
          objGrid[i] ||
          doorsL.has(i)
        )
          return null;
        const [x, y] = L(u + du, v + dv);
        cells.push(i);
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
    const ww = x1 - x0 + 1,
      hh = y1 - y0 + 1;
    if ((type === "bed" || type === "hbed") && hh !== 2) return null;
    if (
      (type === "sofa" || type === "desk" || type === "pew" || type === "altar" || type === "bench") &&
      ww !== 2
    )
      return null;
    const ob = { type, x: x0, y: y0, w: ww, h: hh, container: o.c || null, kind: o.kind };
    for (const i of cells) objGrid[i] = ob;
    lobjs.push(ob);
    return ob;
  };
  // shell
  const floor0 =
    {
      house_s: TL.WOOD,
      house_m: TL.WOOD,
      mansion: TL.WOOD,
      apartment: TL.LINO,
      church: TL.WOOD,
      warehouse: TL.CONC,
      booth: TL.CONC,
      police: TL.LINO,
      office: TL.LINO,
      shop: TL.LINO,
      firestation: TL.CONC,
    }[b.t] ?? TL.LINO;
  for (let y = 0; y < BH; y++)
    for (let x = 0; x < BW; x++) {
      const i = y * BW + x;
      if (x === 0 || y === 0 || x === BW - 1 || y === BH - 1) {
        map[i] = TL.WALL;
        mat[i] = b.mat;
      } else map[i] = floor0;
    }
  const dl = [];
  for (const [dx, dy] of b.ldoors) {
    const i = (dy - by0) * BW + (dx - bx0);
    map[i] = floor0;
    doorsL.add(i);
    const [u, v] = toLocal(dx, dy);
    dl.push([u, v]);
    const iu = u === 0 ? 1 : u === LW - 1 ? -1 : 0,
      iv = v === 0 ? 1 : v === LD - 1 ? -1 : 0;
    resv(u + iu, v + iv);
    resv(u + 2 * iu, v + 2 * iv);
  }
  const du = dl[0][0];
  const nearDoor = (u, v) => dl.some(([a, c]) => Math.abs(a - u) + Math.abs(c - v) <= 1);
  const windows = (every, { front = true, back = true, sides = true } = {}) => {
    const off = RI(0, every - 1);
    const tryW = (u, v) => {
      if (nearDoor(u, v)) return;
      const i = I(u, v);
      if (map[i] === TL.WALL) map[i] = TL.WINDOW;
    };
    for (let u = 1; u < LW - 1; u++) {
      if ((u + off) % every) continue;
      if (front) tryW(u, 0);
      if (back) tryW(u, LD - 1);
    }
    if (sides)
      for (let v = 1; v < LD - 1; v++) {
        if ((v + off) % every) continue;
        tryW(0, v);
        tryW(LW - 1, v);
      }
  };
  // chunk registration for roofs
  for (let cy = Math.floor(b.y / CH); cy <= Math.floor((b.y + b.h - 1) / CH); cy++)
    for (let cx = Math.floor(b.x / CH); cx <= Math.floor((b.x + b.w - 1) / CH); cx++)
      chunkBlds[cy * NCX + cx].push(b);
  b.alpha = 1;
  assignName(b);

  const row = (types, v, u0, u1) => {
    let k = 0;
    for (let u = u0; u <= u1 && k < types.length; u++) {
      const t = types[k];
      if (!t) {
        k++;
        continue;
      }
      if (put(t[0], u, v, t[1] || {})) {
        k++;
        u += ((t[1] && t[1].w) || 1) - 1;
      }
    }
  };

  switch (b.t) {
    case "house_s":
    case "house_m": {
      windows(3);
      let sx = Math.floor(LW * (b.t === "house_m" ? 0.5 : 0.55));
      if (sx === du) sx = du + 1 < LW - 2 ? du + 1 : du - 1;
      vw(sx, 1, LD - 2, [RI(2, LD - 3)]);
      const liv = du < sx ? [1, sx - 1] : [sx + 1, LW - 2],
        prv = du < sx ? [sx + 1, LW - 2] : [1, sx - 1];
      setF(liv[0], LD - 3, liv[1], LD - 2, TL.KTILE);
      const kitchenU = du < sx ? liv[0] : liv[1],
        step = du < sx ? 1 : -1;
      put("fridge", kitchenU, LD - 2, { c: "fridge" });
      put("cabinet", kitchenU + step, LD - 2, { c: "cabinet" });
      put("cabinet", kitchenU + 2 * step, LD - 2, { c: "cabinet" });
      put("sofa", liv[0], 1, { w: 2 }) || put("sofa", liv[1] - 1, 1, { w: 2 });
      put("tv", du < sx ? liv[1] : liv[0], Math.max(1, LD - 5));
      if (b.t === "house_s") {
        setF(prv[0], 1, prv[1], LD - 2, TL.CARPET);
        put("bed", prv[0], LD - 3, { h: 2 }) || put("bed", prv[1], LD - 3, { h: 2 });
        put("cabinet", prv[1], 1, { c: "cabinet" }) || put("cabinet", prv[0], 1, { c: "cabinet" });
      } else {
        const mid = Math.floor(LD / 2);
        hw(mid, prv[0], prv[1], [RI(prv[0], prv[1])]);
        setF(prv[0], mid + 1, prv[1], LD - 2, TL.CARPET);
        setF(prv[0], 1, prv[1], mid - 1, TL.LINO);
        put("bed", prv[0], LD - 3, { h: 2 }) || put("bed", prv[1], LD - 3, { h: 2 });
        put("dresser", prv[1], LD - 2, { c: "cabinet" }) || put("dresser", prv[0], LD - 2, { c: "cabinet" });
        put("toilet", prv[0], 1) || put("toilet", prv[1], 1);
        put("cabinet", prv[1], 1, { c: "bath" }) || put("cabinet", prv[0] + 1, 1, { c: "bath" });
        put("table", liv[0] + 1, Math.max(2, LD - 5));
      }
      break;
    }
    case "mansion": {
      windows(3);
      let sx = Math.floor(LW / 2);
      if (sx === du) sx++;
      const mid = Math.floor(LD / 2);
      vw(sx, 1, LD - 2, [RI(2, mid - 1), RI(mid + 1, LD - 3)]);
      hw(mid, 1, sx - 1, [RI(2, sx - 2)]);
      hw(mid, sx + 1, LW - 2, [RI(sx + 2, LW - 3)]);
      const A = du < sx ? [1, sx - 1] : [sx + 1, LW - 2],
        Bs = du < sx ? [sx + 1, LW - 2] : [1, sx - 1];
      setF(A[0], mid + 1, A[1], LD - 2, TL.KTILE);
      setF(Bs[0], mid + 1, Bs[1], LD - 2, TL.CARPET);
      // living
      put("sofa", A[0], 1, { w: 2 });
      put("tv", A[1], 1);
      put("table", A[0] + 2, mid - 2);
      // kitchen
      put("fridge", A[0], LD - 2, { c: "fridge" });
      put("cabinet", A[0] + 1, LD - 2, { c: "cabinet_rich" });
      put("cabinet", A[0] + 2, LD - 2, { c: "cabinet_rich" });
      put("table", A[1] - 1, mid + 2);
      // office
      put("desk", Bs[0], 1, { w: 2, c: "desk" }) || put("desk", Bs[1] - 1, 1, { w: 2, c: "desk" });
      put("gunsafe", Bs[1], mid - 1, { c: "gunsafe" }) || put("gunsafe", Bs[0], mid - 1, { c: "gunsafe" });
      // master bedroom
      put("bed", Bs[0], LD - 3, { h: 2 });
      put("dresser", Bs[0] + 1, LD - 2, { c: "dresser_rich" });
      put("safe", Bs[1], LD - 2, { c: "safe" });
      put("dresser", Bs[1], mid + 1, { c: "dresser_rich" });
      break;
    }
    case "apartment": {
      windows(2);
      const units = [
        [3, 6],
        [8, 11],
        [13, LD - 2],
      ];
      vw(
        5,
        3,
        LD - 2,
        units.map((u) => u[0] + 1),
      );
      vw(
        7,
        3,
        LD - 2,
        units.map((u) => u[0] + 1),
      );
      hw(7, 1, 4);
      hw(7, 8, LW - 2);
      hw(12, 1, 4);
      hw(12, 8, LW - 2);
      units.forEach(([v0, v1], k) => {
        for (const [u0, u1] of [
          [1, 4],
          [8, LW - 2],
        ]) {
          setF(u0, v0, u1, v1, (k + u0) % 2 ? TL.WOOD : TL.CARPET);
          put("bed", u0, v1 - 1, { h: 2 });
          put("fridge", u1, v0, { c: "fridge" });
          put("cabinet", u1, v1, { c: "cabinet" });
        }
      });
      put("trash", 1, 1, { c: "trash" });
      break;
    }
    case "supermarket": {
      windows(2, { back: false, sides: false });
      const big = LD >= 12,
        sv = big ? LD - 5 : LD;
      if (big) {
        hw(sv, 1, LW - 2, [2]);
        setF(1, sv + 1, LW - 2, LD - 2, TL.CONC);
        for (let u = 1; u <= LW - 2; u += 2) if (chance(0.7)) put("crate", u, LD - 2, { c: "crate" });
      }
      const far = (u) => dl.every(([a]) => Math.abs(a - u) > 2);
      for (let u = 2; u <= LW - 3; u += 3) {
        if (!far(u)) continue;
        for (let v = 4; v <= (big ? sv - 2 : LD - 3); v++)
          put("shelf", u, v, { c: "shelf_food", kind: "food" });
      }
      for (let u = 1; u <= LW - 2; u++) {
        if (!far(u)) continue;
        put("counter", u, 2, { c: u % 4 === 1 ? "register" : null });
      }
      break;
    }
    case "mall": {
      windows(3, { sides: false });
      vw(11, 1, LD - 2, [3, 4, 8, 9, 13, 14]);
      vw(16, 1, LD - 2, [3, 4, 8, 9, 13, 14]);
      hw(6, 1, 10);
      hw(11, 1, 10);
      hw(6, 17, LW - 2);
      hw(11, 17, LW - 2);
      const shops = [
        ["clothes", 1, 10, 1, 5],
        ["jewelry", 1, 10, 7, 10],
        ["food", 1, 10, 12, LD - 2],
        ["pharmacy", 17, LW - 2, 1, 5],
        ["sports", 17, LW - 2, 7, 10],
        ["electronics", 17, LW - 2, 12, LD - 2],
      ];
      for (const [k, u0, u1, v0, v1] of shops) {
        const fl = {
          clothes: TL.CARPET,
          jewelry: TL.CARPET,
          food: TL.KTILE,
          pharmacy: TL.LINO,
          sports: TL.WOOD,
          electronics: TL.CARPET,
        }[k];
        setF(u0, v0, u1, v1, fl);
        const back = u0 === 1 ? u0 : u1,
          front = u0 === 1 ? u1 - 1 : u0 + 1;
        if (k === "clothes") {
          for (let v = v0; v <= v1; v += 2)
            for (let u = Math.min(back, front); u <= Math.max(back, front); u += 3)
              put("rack", u, v, { c: "clothes" });
          put("counter", front, v0, { c: "register" });
        }
        if (k === "jewelry") {
          for (let u = u0; u <= u1; u += 2) {
            put("display", u, v0, { c: "jewelry" });
            put("display", u, v1, { c: "jewelry" });
          }
          put("counter", back, v0 + 2, { c: "register" });
        }
        if (k === "food") {
          for (let u = u0 + 1; u <= u1 - 1; u += 3) put("table", u, v0 + 2);
          put("counter", back, v0, { c: "register" });
          put("fridge", back, v1, { c: "fridge_drinks" });
          put("fridge", back, v1 - 1, { c: "fridge" });
        }
        if (k === "pharmacy") {
          for (let v = v0; v <= v1; v += 2)
            for (let u = u0 + 1; u <= u1 - 1; u += 2) put("shelf", u, v, { c: "med", kind: "med" });
        }
        if (k === "sports") {
          for (let u = u0; u <= u1; u++) put("rack", u, v0, { c: "sports", kind: "sports" });
          for (let u = u0 + 1; u <= u1 - 1; u += 2) put("shelf", u, v1, { c: "sports", kind: "sports" });
        }
        if (k === "electronics") {
          for (let u = u0 + 1; u <= u1 - 1; u += 2) {
            put("shelf", u, v0, { c: "junk", kind: "junk" });
            put("shelf", u, v1, { c: "junk", kind: "junk" });
          }
        }
      }
      put("bench", 12, 7, { w: 2 });
      put("bench", 14, 12, { w: 2 });
      put("trash", 12, 4, { c: "trash" });
      break;
    }
    case "hospital": {
      windows(3);
      hw(4, 1, LW - 2, [12, 13]);
      const wards = [
        [1, 5],
        [7, 11],
        [13, 18],
        [20, LW - 2],
      ];
      hw(
        7,
        1,
        LW - 2,
        wards.map((w) => Math.floor((w[0] + w[1]) / 2)),
      );
      vw(6, 8, LD - 2);
      vw(12, 8, LD - 2);
      vw(19, 8, LD - 2);
      for (const [u0, u1] of wards) {
        for (let u = u0; u <= u1; u += 2) put("hbed", u, LD - 3, { h: 2 });
        put("cabinet", u1, 8, { c: "med" });
      }
      vw(6, 1, 3, [2]);
      for (let u = 1; u <= 5; u++) put("shelf", u, 3, { c: "med", kind: "med" });
      put("desk", 16, 2, { w: 2, c: "desk" });
      put("bench", 8, 1, { w: 2 });
      put("bench", 19, 1, { w: 2 });
      setF(1, 5, LW - 2, 6, TL.LINO);
      break;
    }
    case "clinic": {
      windows(3);
      hw(4, 1, LW - 2, [3, 9]);
      vw(6, 5, LD - 2);
      for (const [u0, u1] of [
        [1, 5],
        [7, LW - 2],
      ]) {
        put("hbed", u0, LD - 3, { h: 2 });
        put("cabinet", u1, LD - 2, { c: "med" });
        put("shelf", u1, 5, { c: "med", kind: "med" });
      }
      put("desk", du + 1, 2, { w: 2, c: "desk" });
      put("bench", 1, 1, { w: 2 });
      break;
    }
    case "police": {
      windows(3);
      for (let u = 1; u <= LW - 2; u++) if (Math.abs(u - du) > 1) put("counter", u, 3);
      hw(4, 1, LW - 2, [du]);
      if (LW >= 18) {
        const g1 = RI(6, LD - 3),
          g2 = RI(6, LD - 3);
        vw(7, 5, LD - 2, [g1]);
        vw(14, 5, LD - 2, [g2]);
        for (let u = 1; u <= 6; u++) put("locker", u, LD - 2, { c: "police" });
        put("locker", 1, 6, { c: "police" });
        put("desk", 9, 6, { w: 2, c: "desk" });
        put("desk", 9, 9, { w: 2, c: "desk" });
        put("desk", 11, 6, { w: 2, c: "desk" });
        for (let u = 15; u <= LW - 2; u++)
          if (u !== 17) {
            const i = I(u, 8);
            if (!reserved[i]) map[i] = TL.FENCE;
          }
        put("bed", 16, LD - 3, { h: 2 });
        put("bed", 19, LD - 3, { h: 2 });
      } else {
        vw(5, 5, LD - 2, [RI(6, LD - 3)]);
        for (let u = 1; u <= 4; u++) put("locker", u, LD - 2, { c: "police" });
        put("desk", 7, 6, { w: 2, c: "desk" });
        put("cabinet", LW - 2, LD - 2, { c: "desk" });
      }
      break;
    }
    case "gunstore": {
      windows(2, { back: false, sides: false });
      for (let u = 1; u <= LW - 3; u++) put("counter", u, 4, { c: u === 2 ? "register" : null });
      resv(LW - 2, 4);
      for (let u = 1; u <= LW - 2; u++) put("rack", u, LD - 2, { c: "guns", kind: "guns" });
      for (let v = 5; v <= LD - 3; v++) {
        put("rack", 1, v, { c: "guns", kind: "guns" });
      }
      put("display", 3, 2, { c: "guns" });
      put("display", LW - 3, 2, { c: "guns" });
      break;
    }
    case "conv":
    case "kiosk": {
      windows(2, { back: false, sides: false });
      put("counter", du + 2 < LW - 1 ? du + 2 : du - 2, 2, { c: "register" });
      put("counter", du + 3 < LW - 1 ? du + 3 : du - 3, 2);
      for (let u = 1; u <= LW - 2; u += 3) {
        if (Math.abs(u - du) <= 1) continue;
        for (let v = 4; v <= LD - 3; v++) put("shelf", u, v, { c: "shelf_conv", kind: "food" });
      }
      for (let u = 1; u <= LW - 2; u += 2) put("fridge", u, LD - 2, { c: "fridge_drinks" });
      break;
    }
    case "church": {
      windows(2, { front: false });
      for (let v = 3; v <= LD - 6; v += 2) {
        for (const u of [1, 3, du + 2, du + 4])
          if (Math.abs(u - du) > 1 && Math.abs(u + 1 - du) > 1) put("pew", u, v, { w: 2 });
      }
      put("altar", du, LD - 3, { w: 2 }) || put("altar", du - 1, LD - 3, { w: 2 });
      put("cabinet", 1, LD - 2, { c: "church" });
      put("cabinet", LW - 2, LD - 2, { c: "church" });
      break;
    }
    case "warehouse": {
      windows(6, { front: false });
      for (let v = 3; v <= LD - 3; v += 3)
        for (let u = 2; u <= LW - 3; u++) {
          if (dl.some(([a]) => Math.abs(a - u) <= 1)) continue;
          if (chance(0.75))
            put(chance(0.5) ? "crate" : "shelf", u, v, {
              c: chance(0.5) ? "warehouse" : "crate",
              kind: "box",
            });
        }
      break;
    }
    case "shop": {
      windows(2, { back: false, sides: false });
      const k = b.kind,
        far = (u) => Math.abs(u - du) > 1;
      setF(
        1,
        1,
        LW - 2,
        LD - 2,
        {
          diner: TL.KTILE,
          bar: TL.WOOD,
          hardware: TL.CONC,
          pharmacy: TL.LINO,
          clothes: TL.CARPET,
          bank: TL.LINO,
          books: TL.WOOD,
        }[k] || TL.LINO,
      );
      if (k === "bank") {
        for (let u = 1; u <= LW - 2; u++) if (far(u)) put("counter", u, 3, { c: u % 2 ? "register" : null });
        hw(LD - 4, 1, LW - 2, [RI(2, LW - 3)]);
        for (let u = 1; u <= LW - 2; u += 2) put("safe", u, LD - 2, { c: "safe" });
      } else if (k === "diner" || k === "bar") {
        resv(LW - 2, LD - 3);
        for (let u = 1; u <= LW - 3; u++) put("counter", u, LD - 3, { c: u === 2 ? "register" : null });
        for (let u = 1; u <= LW - 2; u += 2) put("fridge", u, LD - 2, { c: k === "bar" ? "bar" : "fridge" });
        for (let u = 2; u <= LW - 3; u += 3) if (far(u)) put("table", u, 2);
      } else {
        const c =
            { hardware: "hardware", pharmacy: "med", clothes: "clothes", books: "books" }[k] || "shelf_conv",
          kind = { hardware: "box", pharmacy: "med", books: "books" }[k];
        for (let u = 1; u <= LW - 2; u += 2)
          if (far(u))
            for (let v = 3; v <= LD - 2; v += 2) put(k === "clothes" ? "rack" : "shelf", u, v, { c, kind });
        put("counter", du + 2 < LW - 1 ? du + 2 : du - 2, 1, { c: "register" });
      }
      break;
    }
    case "office": {
      windows(2);
      const mid = Math.floor(LD / 2);
      hw(mid, 1, LW - 2, [du, RI(2, LW - 3)]);
      const sx = Math.floor(LW / 2);
      vw(sx, mid + 1, LD - 2, [RI(mid + 1, LD - 2)]);
      setF(1, mid + 1, LW - 2, LD - 2, TL.CARPET);
      for (let u = 1; u <= LW - 3; u += 3) put("desk", u, LD - 2, { w: 2, c: "desk" });
      put("cabinet", 1, mid + 1, { c: "desk" });
      put("cabinet", LW - 2, mid + 1, { c: "desk" });
      put("counter", du + 2 < LW - 1 ? du + 2 : du - 2, 2);
      put("bench", 1, 1, { w: 2 });
      put("desk", LW - 3, 1, { w: 2, c: "desk" });
      break;
    }
    case "firestation": {
      windows(3, { front: false });
      const gEnd = Math.floor(LW * 0.55);
      vw(gEnd, 1, LD - 2, [RI(3, LD - 3)]);
      setF(1, 1, gEnd - 1, LD - 2, TL.CONC);
      setF(gEnd + 1, 1, LW - 2, LD - 2, TL.LINO);
      // fire trucks parked in the bays, nose towards the doors
      const bays = dl
        .filter(([u, v]) => v === 0 && u < gEnd)
        .map(([u]) => u)
        .filter((u, k, arr) => !arr.includes(u - 1));
      for (const u of bays) put("firetruck", u, 3, { w: 2, h: 5, c: "firetruck" });
      for (let u = gEnd + 1; u <= LW - 2; u++) put("locker", u, LD - 2, { c: "fire" });
      put("bed", gEnd + 1, 1, { h: 2 });
      put("bed", gEnd + 3, 1, { h: 2 });
      put("table", LW - 3, 4);
      put("fridge", LW - 2, 1, { c: "fridge" });
      for (let v = 2; v <= LD - 3; v += 3) put("rack", 1, v, { c: "fire", kind: "sports" });
      break;
    }
    case "booth": {
      windows(1);
      put("cabinet", 1, LD - 2, { c: "booth" }) || put("cabinet", LW - 2, LD - 2, { c: "booth" });
      break;
    }
  }
  rasterInterior(b, { map, mat, reserved, lobjs, doorsL, BW, BH, floor0 });
  decorate(b);
  ensureAccess(b);
}

// logical cells -> physical tile ranges along one axis (border cells stay one tile wide)
function axisRanges(nl, np) {
  const st = new Int32Array(nl),
    sz = new Int32Array(nl);
  st[0] = 0;
  sz[0] = 1;
  st[nl - 1] = np - 1;
  sz[nl - 1] = 1;
  const inner = nl - 2,
    tot = np - 2;
  if (inner <= 0) return [st, sz];
  const base = Math.floor(tot / inner),
    rem = tot - base * inner;
  for (let k = 1; k <= inner; k++) sz[k] = base;
  for (let r = 0; r < rem; r++) sz[1 + Math.min(inner - 1, Math.floor(((r + 0.5) * inner) / rem))]++;
  let p = 1;
  for (let k = 1; k <= inner; k++) {
    st[k] = p;
    p += sz[k];
  }
  return [st, sz];
}
const FILL_TYPES = new Set(["shelf", "counter", "rack", "display", "locker", "cabinet", "fridge"]);
function rasterInterior(b, G) {
  const { BW, BH } = G,
    Lm = G.map,
    [xs, xw] = axisRanges(BW, b.w),
    [ys, yw] = axisRanges(BH, b.h);
  const wallish = (t) => t === TL.WALL || t === TL.WINDOW || t === TL.FENCE;
  const at = (x, y) => (x >= 0 && y >= 0 && x < BW && y < BH ? Lm[y * BW + x] : 255);
  const isW = (x, y) => {
    const t = at(x, y);
    return t !== 255 && wallish(t) && !G.doorsL.has(y * BW + x);
  };
  const isDoor = (x, y) => x >= 0 && y >= 0 && x < BW && y < BH && G.doorsL.has(y * BW + x);
  // floors
  for (let ly = 0; ly < BH; ly++)
    for (let lx = 0; lx < BW; lx++) {
      const li = ly * BW + lx;
      let t = Lm[li];
      if (wallish(t)) {
        t = G.floor0;
        for (const [ax, ay] of [
          [lx + 1, ly],
          [lx, ly + 1],
          [lx - 1, ly],
          [lx, ly - 1],
        ]) {
          const n = at(ax, ay);
          if (n !== 255 && !wallish(n)) {
            t = n;
            break;
          }
        }
      }
      for (let y = b.y + ys[ly]; y < b.y + ys[ly] + yw[ly]; y++)
        for (let x = b.x + xs[lx]; x < b.x + xs[lx] + xw[lx]; x++) {
          const i = idx(x, y);
          bld[i] = b.id;
          map[i] = t;
          if (G.reserved[li]) reserved[i] = 1;
        }
    }
  // walls, one tile thin, along the start row/column of each logical cell
  for (let ly = 0; ly < BH; ly++)
    for (let lx = 0; lx < BW; lx++) {
      const li = ly * BW + lx,
        t = Lm[li];
      if (!wallish(t) || G.doorsL.has(li)) continue;
      const Lf = isW(lx - 1, ly) || isDoor(lx - 1, ly),
        Rt = isW(lx + 1, ly) || isDoor(lx + 1, ly),
        Up = isW(lx, ly - 1) || isDoor(lx, ly - 1),
        Dn = isW(lx, ly + 1) || isDoor(lx, ly + 1);
      const X0 = b.x + xs[lx],
        Y0 = b.y + ys[ly],
        ex = X0 + xw[lx] - 1,
        ey = Y0 + yw[ly] - 1,
        cells = [];
      if (Up || Dn) for (let y = Y0; y <= (Dn ? ey : Y0); y++) cells.push([X0, y]);
      if (Lf || Rt) for (let x = X0; x <= (Rt ? ex : X0); x++) cells.push([x, Y0]);
      if (!cells.length) cells.push([X0, Y0]);
      for (const [x, y] of cells) {
        const i = idx(x, y);
        map[i] = t;
        mat[i] = G.mat[li] || b.mat;
      }
    }
  // doors: a lone door stays one tile; runs of doors (garages, shop fronts) keep their full width
  b.doors = [];
  for (const li of G.doorsL) {
    const lx = li % BW,
      ly = (li / BW) | 0,
      horiz = ly === 0 || ly === BH - 1;
    const X0 = b.x + xs[lx],
      Y0 = b.y + ys[ly],
      cells = [];
    const runPrev = horiz ? isDoor(lx - 1, ly) : isDoor(lx, ly - 1),
      runNext = horiz ? isDoor(lx + 1, ly) : isDoor(lx, ly + 1);
    if (horiz) {
      if (runPrev || runNext) for (let x = X0; x < X0 + xw[lx]; x++) cells.push([x, Y0]);
      else cells.push([X0 + Math.floor((xw[lx] - 1) / 2), Y0]);
    } else {
      if (runPrev || runNext) for (let y = Y0; y < Y0 + yw[ly]; y++) cells.push([X0, y]);
      else cells.push([X0, Y0 + Math.floor((yw[ly] - 1) / 2)]);
    }
    for (const [x, y] of cells) {
      const i = idx(x, y);
      map[i] = G.floor0;
      const d = { x, y, open: false, b: b.id };
      doors.set(i, d);
      chunkDoors[cidx(x, y)].push(d);
      b.doors.push([x, y]);
      // keep the tiles just inside free
      const ix = x === b.x ? 1 : x === b.x + b.w - 1 ? -1 : 0,
        iy = y === b.y ? 1 : y === b.y + b.h - 1 ? -1 : 0;
      for (let k = 1; k <= 2; k++) reserved[idx(x + ix * k, y + iy * k)] = 1;
    }
  }
  b.doors.sort((p, q) => p[1] - q[1] || p[0] - q[0]);
  // furniture
  const cellObj = new Map();
  for (const o of G.lobjs)
    for (let dy = 0; dy < o.h; dy++)
      for (let dx = 0; dx < o.w; dx++) cellObj.set((o.y + dy) * BW + o.x + dx, o);
  const same = (x, y, t) => {
    const o = cellObj.get(y * BW + x);
    return !!(o && o.type === t);
  };
  const free = (x, y, w, h) => {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) {
        if (xx <= b.x || yy <= b.y || xx >= b.x + b.w - 1 || yy >= b.y + b.h - 1) return false;
        const i = idx(xx, yy);
        if (objGrid[i] || doors.has(i) || map[i] === TL.WALL || map[i] === TL.WINDOW || map[i] === TL.FENCE)
          return false;
      }
    return true;
  };
  for (const o of G.lobjs) {
    const Xs = b.x + xs[o.x],
      Xe = b.x + xs[o.x + o.w - 1] + xw[o.x + o.w - 1] - 1,
      Ys = b.y + ys[o.y],
      Ye = b.y + ys[o.y + o.h - 1] + yw[o.y + o.h - 1] - 1;
    let wl = false,
      wr = false,
      wu = false,
      wd = false;
    for (let k = 0; k < o.h; k++) {
      if (isW(o.x - 1, o.y + k)) wl = true;
      if (isW(o.x + o.w, o.y + k)) wr = true;
    }
    for (let k = 0; k < o.w; k++) {
      if (isW(o.x + k, o.y - 1)) wu = true;
      if (isW(o.x + k, o.y + o.h)) wd = true;
    }
    const pw = o.w,
      ph = o.h;
    let px = wl ? Xs : wr ? Xe - pw + 1 : Xs + Math.floor((Xe - Xs + 1 - pw) / 2);
    let py = wu ? Ys : wd ? Ye - ph + 1 : Ys + Math.floor((Ye - Ys + 1 - ph) / 2);
    const spots = [[px, py]];
    if (FILL_TYPES.has(o.type) && o.w === 1 && o.h === 1) {
      const hz = same(o.x - 1, o.y, o.type) || same(o.x + 1, o.y, o.type),
        vt = same(o.x, o.y - 1, o.type) || same(o.x, o.y + 1, o.type);
      if (hz) {
        spots.length = 0;
        for (let x = Xs; x <= Xe; x++) spots.push([x, py]);
      } else if (vt) {
        spots.length = 0;
        for (let y = Ys; y <= Ye; y++) spots.push([px, y]);
      }
    }
    let first = true;
    for (const [x, y] of spots) {
      if (!free(x, y, pw, ph)) continue;
      addObj({
        type: o.type,
        x,
        y,
        w: pw,
        h: ph,
        solid: true,
        container: first ? o.container : o.type === "counter" ? null : o.container,
        kind: o.kind,
        b: b.id,
      });
      first = false;
    }
  }
}

// Every container / bed / device inside a building must be reachable from a door.
// If furniture blocks the way, the cheapest blocking pieces are removed (plain furniture first).
function ensureAccess(b, list) {
  const inside = (x, y) => x > b.x && y > b.y && x < b.x + b.w - 1 && y < b.y + b.h - 1;
  const open = (x, y) => {
    if (!inB(x, y)) return false;
    const i = idx(x, y),
      t = map[i];
    if (doors.has(i)) return true;
    if (t === TL.WALL || t === TL.WINDOW || t === TL.FENCE || t === TL.WATER || t === TL.SEA) return false;
    const o = objGrid[i];
    return !(o && o.solid);
  };
  const passable = (x, y) => {
    if (!inB(x, y)) return false;
    const i = idx(x, y),
      t = map[i];
    if (doors.has(i)) return true;
    return !(t === TL.WALL || t === TL.WINDOW || t === TL.FENCE || t === TL.WATER || t === TL.SEA);
  };
  const seeds = b.doors.map(([x, y]) => [x, y]);
  const reach = () => {
    const seen = new Set(),
      q = [];
    for (const [x, y] of seeds) {
      seen.add(idx(x, y));
      q.push([x, y]);
    }
    while (q.length) {
      const [x, y] = q.pop();
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx,
          ny = y + dy,
          i = idx(nx, ny);
        if (seen.has(i) || !(inside(nx, ny) || doors.has(i)) || !open(nx, ny)) continue;
        seen.add(i);
        q.push([nx, ny]);
      }
    }
    return seen;
  };
  const targets = () =>
    (list
      ? list.filter((o) => objGrid[idx(o.x, o.y)] === o)
      : (OBJ_BY_B.get(b.id) || []).filter((o) => objGrid[idx(o.x, o.y)] === o)
    ).filter(
      (o) =>
        o.b === b.id &&
        o.x >= b.x - 1 &&
        o.y >= b.y - 1 &&
        o.x <= b.x + b.w &&
        o.y <= b.y + b.h &&
        (o.container || ACT_TYPES.has(o.type)),
    );
  for (let guard = 0; guard < 90; guard++) {
    const R_ = reach();
    let blocked = null;
    for (const o of targets()) {
      let ok = false;
      for (let dy = 0; dy < o.h && !ok; dy++)
        for (let dx = 0; dx < o.w && !ok; dx++)
          for (const [ex, ey] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ])
            if (R_.has(idx(o.x + dx + ex, o.y + dy + ey))) {
              ok = true;
              break;
            }
      if (!ok) {
        blocked = o;
        break;
      }
    }
    if (!blocked) {
      b._accN = (list || OBJ_BY_B.get(b.id) || []).filter((o) => objGrid[idx(o.x, o.y)] === o).length;
      return;
    }
    // 0-1 BFS: free tiles cost 0, tiles with furniture cost 1 (containers 3), find cheapest way to a tile next to the target
    const goal = new Set();
    for (let dy = 0; dy < blocked.h; dy++)
      for (let dx = 0; dx < blocked.w; dx++)
        for (const [ex, ey] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const gx = blocked.x + dx + ex,
            gy = blocked.y + dy + ey;
          if (inside(gx, gy) && objGrid[idx(gx, gy)] !== blocked && passable(gx, gy)) goal.add(idx(gx, gy));
        }
    const dist = new Map(),
      prev = new Map(),
      dq = [];
    for (const i of R_) {
      dist.set(i, 0);
      dq.push(i);
    }
    let hit = null;
    const B = [dq.slice()];
    let cur = 0;
    dq.length = 0;
    while (cur < B.length) {
      const bucket = B[cur];
      if (!bucket || !bucket.length) {
        cur++;
        continue;
      }
      const c = bucket.pop();
      if (dist.get(c) !== cur) continue;
      if (goal.has(c)) {
        hit = c;
        break;
      }
      const cx = c % W,
        cy = (c / W) | 0;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = cx + dx,
          ny = cy + dy,
          n = idx(nx, ny);
        if (!inside(nx, ny) || !passable(nx, ny)) continue;
        const o = objGrid[n];
        if (o === blocked) continue;
        const w8 = o && o.solid ? (o.container || ACT_TYPES.has(o.type) ? 3 : 1) : 0;
        const nd = cur + w8;
        if (!dist.has(n) || nd < dist.get(n)) {
          dist.set(n, nd);
          prev.set(n, c);
          (B[nd] || (B[nd] = [])).push(n);
        }
      }
    }
    if (hit === null) {
      removeObjRaw(blocked);
      continue;
    } // walled in: drop it
    for (let c = hit; prev.has(c); c = prev.get(c)) {
      const o = objGrid[c];
      if (o && o.solid) removeObjRaw(o);
    }
  }
}
function removeObjRaw(o) {
  // used while building the world (before walk/power exist)
  for (let dy = 0; dy < o.h; dy++)
    for (let dx = 0; dx < o.w; dx++) {
      const i = idx(o.x + dx, o.y + dy);
      if (objGrid[i] === o) objGrid[i] = null;
    }
  const L = chunkObjs[cidx(o.x, o.y)],
    k = L.indexOf(o);
  if (k >= 0) L.splice(k, 1);
  if (BUILDING_WORLD) {
    o._gone = true;
    return;
  }
  const j = objs.lastIndexOf(o);
  if (j >= 0) objs.splice(j, 1);
}

// ---------------- Chunk renderer ----------------
const chunkCache = new Map();
const CHUNK_MAX = 30;
function getChunk(ci) {
  let c = chunkCache.get(ci);
  if (c) {
    chunkCache.delete(ci);
    chunkCache.set(ci, c);
    return c;
  }
  c = document.createElement("canvas");
  c.width = CH * T;
  c.height = CH * T;
  const g = c.getContext("2d"),
    cx0 = (ci % NCX) * CH,
    cy0 = Math.floor(ci / NCX) * CH;
  for (let y = cy0; y < Math.min(H, cy0 + CH); y++)
    for (let x = cx0; x < Math.min(W, cx0 + CH); x++) drawTile(g, x, y, (x - cx0) * T, (y - cy0) * T);
  // drop shadows of buildings that touch this chunk
  g.fillStyle = "rgba(0,0,0,.28)";
  for (const b of chunkBlds[ci]) {
    g.fillRect((b.x - cx0) * T + 4, (b.y + b.h - cy0) * T, b.w * T, 5);
    g.fillRect((b.x + b.w - cx0) * T, (b.y - cy0) * T + 8, 4, b.h * T - 3);
  }
  for (const b of buildingsBelow(ci, cx0, cy0)) {
    g.fillRect((b.x - cx0) * T + 4, (b.y + b.h - cy0) * T, b.w * T, 5);
  }
  for (const d of chunkDecals[ci]) {
    g.fillStyle = d.c;
    g.fillRect(d.x - cx0 * T, d.y - cy0 * T, d.w, 1);
  }
  chunkCache.set(ci, c);
  while (chunkCache.size > CHUNK_MAX) chunkCache.delete(chunkCache.keys().next().value);
  return c;
}
function buildingsBelow(ci, cx0, cy0) {
  // buildings in the chunk above whose shadow spills into this one
  if (ci < NCX) return [];
  return chunkBlds[ci - NCX].filter((b) => b.y + b.h === cy0 && !chunkBlds[ci].includes(b));
}
function addDecal(x, y, c, w = 1) {
  const ci = cidx(Math.floor(x / T), Math.floor(y / T));
  if (ci < 0 || ci >= chunkDecals.length) return;
  const L = chunkDecals[ci];
  L.push({ x: Math.round(x), y: Math.round(y), c, w });
  if (L.length > 500) L.shift();
  const cv = chunkCache.get(ci);
  if (cv) {
    const g = cv.getContext("2d");
    g.fillStyle = c;
    g.fillRect(Math.round(x) - (ci % NCX) * CH * T, Math.round(y) - Math.floor(ci / NCX) * CH * T, w, 1);
  }
}
function speck(g, px, py, cols, n, x, y, k = 0) {
  for (let i = 0; i < n; i++) {
    const a = th(x, y, k + i * 3 + 1),
      b = th(x, y, k + i * 3 + 2),
      c = th(x, y, k + i * 3 + 3);
    g.fillStyle = cols[Math.floor(c * cols.length)];
    g.fillRect(px + Math.floor(a * T), py + Math.floor(b * T), 1, c > 0.85 ? 2 : 1);
  }
}
function tileAt(x, y) {
  return inB(x, y) ? map[idx(x, y)] : TL.GRASS;
}
function isWallish(x, y) {
  if (!inB(x, y)) return false;
  const t = map[idx(x, y)];
  return t === TL.WALL || t === TL.WINDOW || doors.has(idx(x, y));
}
function drawGrass(g, px, py, x, y, base = "#38432a", cols = ["#435032", "#2e3822", "#4d5b35", "#55633a"]) {
  g.fillStyle = base;
  g.fillRect(px, py, T, T);
  speck(g, px, py, cols, 24, x, y);
  if (th(x, y, 99) > 0.62) {
    g.fillStyle = "#6b6a3c";
    const bx = px + Math.floor(th(x, y, 98) * 12);
    g.fillRect(bx, py + 6, 1, 3);
    g.fillRect(bx + 2, py + 5, 1, 4);
    g.fillRect(bx + 4, py + 7, 1, 2);
  }
}
function drawTile(g, x, y, px, py) {
  const i = idx(x, y),
    t = map[i];
  switch (t) {
    case TL.GRASS:
      drawGrass(g, px, py, x, y);
      break;
    case TL.PARK:
      drawGrass(g, px, py, x, y, "#3c4b2b", ["#47582f", "#34422a", "#52643a", "#5c6e3e"]);
      if (th(x, y, 61) > 0.93) {
        g.fillStyle = th(x, y, 62) > 0.5 ? "#b8a24a" : "#a05a5a";
        g.fillRect(px + Math.floor(th(x, y, 63) * 13), py + Math.floor(th(x, y, 64) * 13), 2, 2);
      }
      break;
    case TL.FOREST:
      g.fillStyle = "#29331f";
      g.fillRect(px, py, T, T);
      speck(g, px, py, ["#34401f", "#222b19", "#46402a", "#3a4426", "#4f4428"], 26, x, y);
      break;
    case TL.DIRT:
      g.fillStyle = "#53442f";
      g.fillRect(px, py, T, T);
      speck(g, px, py, ["#4a3c29", "#615038", "#3d3223", "#6b5a40"], 20, x, y);
      break;
    case TL.ASPH: {
      g.fillStyle = "#2a2c2f";
      g.fillRect(px, py, T, T);
      speck(g, px, py, ["#323539", "#232527", "#36383b"], 18, x, y);
      if (th(x, y, 7) > 0.88) {
        g.fillStyle = "#1b1c1e";
        let cx = px + Math.floor(th(x, y, 8) * 10),
          cy = py + 3;
        for (let k = 0; k < 9; k++) {
          g.fillRect(cx, cy, 1, 1);
          cx += th(x, y, 20 + k) > 0.5 ? 1 : 0;
          cy++;
        }
      }
      const m = mark[i];
      if (m & 1 && x % 3 !== 0 && th(x, y, 9) > 0.15) {
        g.fillStyle = "#7a6b3a";
        g.fillRect(px + 2, py + 15, 12, 1);
      }
      if (m & 2 && y % 3 !== 0 && th(x, y, 10) > 0.15) {
        g.fillStyle = "#7a6b3a";
        g.fillRect(px + 15, py + 2, 1, 12);
      }
      if (
        tileAt(x, y - 1) === TL.WATER ||
        tileAt(x, y + 1) === TL.WATER ||
        tileAt(x - 1, y) === TL.WATER ||
        tileAt(x + 1, y) === TL.WATER
      ) {
        // bridge rails
        g.fillStyle = "#5a5a56";
        if (tileAt(x, y - 1) === TL.WATER) g.fillRect(px, py, T, 2);
        if (tileAt(x, y + 1) === TL.WATER) g.fillRect(px, py + 14, T, 2);
        if (tileAt(x - 1, y) === TL.WATER) g.fillRect(px, py, 2, T);
        if (tileAt(x + 1, y) === TL.WATER) g.fillRect(px + 14, py, 2, T);
      }
      break;
    }
    case TL.WALK:
      g.fillStyle = "#4b4d50";
      g.fillRect(px, py, T, T);
      g.fillStyle = "#3c3e41";
      g.fillRect(px, py, T, 1);
      g.fillRect(px, py, 1, T);
      speck(g, px, py, ["#55575a", "#434548"], 10, x, y);
      if (th(x, y, 11) > 0.8) {
        g.fillStyle = "#4a5634";
        g.fillRect(px + Math.floor(th(x, y, 12) * 14), py + 1, 1, 2);
      }
      break;
    case TL.CONC:
      g.fillStyle = "#565753";
      g.fillRect(px, py, T, T);
      g.fillStyle = "#4a4b47";
      g.fillRect(px, py, T, 1);
      g.fillRect(px, py, 1, T);
      speck(g, px, py, ["#5e5f5a", "#4c4d49", "#3f403c"], 12, x, y);
      if (th(x, y, 13) > 0.9) {
        g.fillStyle = "rgba(20,18,16,.35)";
        g.fillRect(px + 3, py + 5, 7, 4);
      }
      if (mark[i] & 4) {
        g.fillStyle = "#8a8a7c";
        g.fillRect(px, py, 1, T);
      }
      break;
    case TL.WOOD:
      g.fillStyle = "#563f2c";
      g.fillRect(px, py, T, T);
      g.fillStyle = "#45321f";
      for (let r = 0; r < 4; r++) {
        g.fillRect(px, py + r * 4 + 3, T, 1);
        g.fillRect(px + ((r * 5 + x * 7 + y * 3) % 16), py + r * 4, 1, 3);
      }
      speck(g, px, py, ["#61472f", "#4b3826"], 6, x, y);
      break;
    case TL.KTILE:
      for (let j = 0; j < 2; j++)
        for (let k = 0; k < 2; k++) {
          g.fillStyle = (j + k) % 2 ? "#5d5c55" : "#6c6b63";
          g.fillRect(px + k * 8, py + j * 8, 8, 8);
        }
      g.fillStyle = "#4a4943";
      g.fillRect(px, py, T, 1);
      g.fillRect(px, py, 1, T);
      break;
    case TL.LINO:
      g.fillStyle = "#86847b";
      g.fillRect(px, py, T, T);
      g.fillStyle = "#7c7a72";
      g.fillRect(px + 8, py, 8, 8);
      g.fillRect(px, py + 8, 8, 8);
      g.fillStyle = "#6c6a63";
      g.fillRect(px, py, T, 1);
      g.fillRect(px, py, 1, T);
      speck(g, px, py, ["#77756d", "#8e8c83"], 5, x, y);
      break;
    case TL.CARPET: {
      const c = CARPETS[(bld[i] >= 0 ? bld[i] : 0) % CARPETS.length];
      g.fillStyle = c;
      g.fillRect(px, py, T, T);
      speck(g, px, py, [shade(c, 1.12), shade(c, 0.88)], 18, x, y);
      break;
    }
    case TL.SEA: {
      g.fillStyle = "#1b2e42";
      g.fillRect(px, py, T, T);
      speck(g, px, py, ["#203650", "#172838", "#24405a"], 12, x, y);
      if (th(x, y, 15) > 0.8) {
        g.fillStyle = "#34587a";
        g.fillRect(px + Math.floor(th(x, y, 16) * 9), py + Math.floor(th(x, y, 17) * 14), 6, 1);
      }
      const shore =
        tileAt(x, y - 1) !== TL.SEA ||
        tileAt(x, y + 1) !== TL.SEA ||
        tileAt(x - 1, y) !== TL.SEA ||
        tileAt(x + 1, y) !== TL.SEA;
      if (shore) {
        g.fillStyle = "#6d8a98";
        if (tileAt(x, y - 1) !== TL.SEA) g.fillRect(px, py, T, 2);
        if (tileAt(x, y + 1) !== TL.SEA) g.fillRect(px, py + 14, T, 2);
        if (tileAt(x - 1, y) !== TL.SEA) g.fillRect(px, py, 2, T);
        if (tileAt(x + 1, y) !== TL.SEA) g.fillRect(px + 14, py, 2, T);
      }
      break;
    }
    case TL.FIELD:
      g.fillStyle = "#4e3f2a";
      g.fillRect(px, py, T, T);
      for (let r = 0; r < 4; r++) {
        g.fillStyle = "#3e3220";
        g.fillRect(px, py + r * 4 + 3, T, 1);
        for (let k = 0; k < 8; k++) {
          if (th(x, y, 30 + r * 8 + k) < 0.25) continue;
          g.fillStyle = th(x, y, 60 + r * 8 + k) > 0.7 ? "#7a7a3a" : "#4a6a2a";
          g.fillRect(px + k * 2, py + r * 4, 1 + (th(x, y, 90 + k) > 0.5 ? 1 : 0), 2);
        }
      }
      break;
    case TL.SAND:
      g.fillStyle = "#8a7a56";
      g.fillRect(px, py, T, T);
      speck(g, px, py, ["#968660", "#7c6d4c", "#a0906a", "#6e6248"], 22, x, y);
      if (th(x, y, 23) > 0.93) {
        g.fillStyle = "#d8d0c0";
        g.fillRect(px + Math.floor(th(x, y, 24) * 13), py + Math.floor(th(x, y, 25) * 13), 2, 1);
      }
      break;
    case TL.PIER:
      g.fillStyle = "#1b2e42";
      g.fillRect(px, py, T, T);
      g.fillStyle = "#5e4630";
      for (let r = 0; r < 4; r++) g.fillRect(px, py + r * 4, T, 3);
      g.fillStyle = "#46321f";
      g.fillRect(px + ((x * 5 + y * 3) % 14), py, 1, T);
      g.fillStyle = "#3a2a1a";
      if (x % 4 === 0 && y % 4 === 0) g.fillRect(px + 1, py + 1, 3, 3);
      break;
    case TL.WATER: {
      g.fillStyle = "#22364a";
      g.fillRect(px, py, T, T);
      speck(g, px, py, ["#2a4058", "#1c2e40", "#2f4a62"], 14, x, y);
      if (th(x, y, 15) > 0.85) {
        g.fillStyle = "#3b5a72";
        g.fillRect(px + Math.floor(th(x, y, 16) * 10), py + Math.floor(th(x, y, 17) * 14), 4, 1);
      }
      g.fillStyle = "#5a7484";
      if (tileAt(x, y - 1) !== TL.WATER) g.fillRect(px, py, T, 1);
      if (tileAt(x - 1, y) !== TL.WATER) g.fillRect(px, py, 1, T);
      break;
    }
    case TL.WALL:
    case TL.WINDOW: {
      let done = false;
      for (const [nx, ny] of [
        [x, y + 1],
        [x, y - 1],
        [x + 1, y],
        [x - 1, y],
      ]) {
        if (!inB(nx, ny)) continue;
        const nt = map[idx(nx, ny)];
        if (nt === TL.WALL || nt === TL.WINDOW || nt === TL.FENCE) continue;
        drawTile(g, nx, ny, px, py);
        done = true;
        break;
      }
      if (!done) {
        g.fillStyle = "#1c1816";
        g.fillRect(px, py, T, T);
      }
      break;
    }
    case TL.FENCE: {
      const under = regionId[i] !== 255 && bld[i] < 0 ? "#38432a" : "#38432a";
      if (bld[i] >= 0) {
        g.fillStyle = "#565753";
        g.fillRect(px, py, T, T);
        g.fillStyle = "#3a3c3e";
        for (let k = 1; k < T; k += 3) g.fillRect(px + k, py, 1, T);
        g.fillRect(px, py + 2, T, 1);
        g.fillRect(px, py + 12, T, 1);
        break;
      }
      drawGrass(g, px, py, x, y, under);
      const horiz = tileAt(x - 1, y) === TL.FENCE || tileAt(x + 1, y) === TL.FENCE;
      g.fillStyle = "#6a5236";
      if (horiz) {
        g.fillRect(px, py + 7, T, 2);
        g.fillRect(px, py + 11, T, 1);
        for (let k = 1; k < T; k += 4) {
          g.fillStyle = "#7d6342";
          g.fillRect(px + k, py + 4, 2, 9);
          g.fillStyle = "#4a3824";
          g.fillRect(px + k, py + 13, 2, 1);
        }
      } else {
        g.fillRect(px + 7, py, 2, T);
        g.fillStyle = "#7d6342";
        for (let k = 1; k < T; k += 4) g.fillRect(px + 6, py + k, 4, 2);
      }
      break;
    }
  }
}
// ---------------- Tall walls (3/4 view) ----------------
// A wall tile is drawn as a sprite HW px taller than its footprint: a thin cap on top and, where
// nothing stands south of it, a full-height face. Walls are depth-sorted with people and objects.
const HW = 24,
  WALL_CACHE = new Map();
function wallFlags(x, y) {
  return (
    (isWallish(x, y - 1) ? 1 : 0) |
    (isWallish(x + 1, y) ? 2 : 0) |
    (isWallish(x, y + 1) ? 4 : 0) |
    (isWallish(x - 1, y) ? 8 : 0)
  );
}
function wallFacePattern(g, M, x0, x1, par, y0, h) {
  const P = (a, b, w, hh, c) => {
    g.fillStyle = c;
    g.fillRect(a, b, w, hh);
  };
  P(x0, y0, x1 - x0, h, M.face);
  g.fillStyle = M.line;
  if (M.pat === "brick") {
    for (let r = 0; r * 4 < h; r++) {
      const yy = y0 + r * 4;
      P(x0, yy, x1 - x0, 1, M.line);
      const off = (r + par) % 2 ? 0 : 4;
      for (let k = off; k < 16; k += 8) if (k >= x0 && k < x1) P(k, yy, 1, 4, M.line);
    }
  } else if (M.pat === "siding") {
    for (let r = 0; r * 3 < h; r++) {
      P(x0, y0 + r * 3 + 2, x1 - x0, 1, M.line);
      P(x0, y0 + r * 3, x1 - x0, 1, shade(M.face, 1.08));
    }
  } else if (M.pat === "block") {
    for (let r = 0; r * 6 < h; r++) {
      P(x0, y0 + r * 6, x1 - x0, 1, M.line);
      const k = (r + par) % 2 ? 4 : 12;
      if (k >= x0 && k < x1) P(k, y0 + r * 6, 1, 6, M.line);
    }
  } else if (M.pat === "planks") {
    for (let k = 0; k < 4; k++) {
      if (k * 4 + 3 < x1 && k * 4 + 3 >= x0) P(k * 4 + 3, y0, 1, h, M.line);
      if (k * 4 >= x0 && k * 4 < x1) P(k * 4, y0, 1, h, shade(M.face, 1.1));
    }
    P(Math.max(x0, 1), y0 + 3, 1, 1, "#b8b8b0");
    P(Math.min(x1 - 2, 13), y0 + 3, 1, 1, "#b8b8b0");
    P(Math.max(x0, 1), y0 + h - 5, 1, 1, "#b8b8b0");
    P(Math.min(x1 - 2, 13), y0 + h - 5, 1, 1, "#b8b8b0");
  } else if (M.pat === "stone") {
    for (let k = 0; k < 12; k++) {
      g.fillStyle = shade(M.face, 0.8 + th(par, k, 40) * 0.4);
      g.fillRect(
        x0 + Math.floor(th(par, k, 50) * (x1 - x0 - 3)),
        y0 + Math.floor(th(par, k, 60) * (h - 3)),
        3 + Math.floor(th(par, k, 70) * 3),
        2 + Math.floor(th(par, k, 80) * 2),
      );
    }
  } else if (M.pat === "timber") {
    // enxaimel: taipa clara com vigas escuras (montantes, travessa e mão-francesa)
    for (let k = 0; k < 10; k++) {
      g.fillStyle = shade(M.face, 0.94 + th(par, k, 31) * 0.1);
      g.fillRect(x0 + Math.floor(th(par, k, 32) * (x1 - x0)), y0 + Math.floor(th(par, k, 33) * h), 2, 1);
    }
    for (const bx of [0, 8]) if (bx >= x0 && bx + 2 <= x1) P(bx, y0, 2, h, M.line);
    P(x0, y0 + Math.floor(h / 2), x1 - x0, 2, M.line);
    for (let k = 0; k < Math.min(6, h / 2); k++) {
      const ux = ((par % 2 ? 2 + k : 7 - k) + 0) | 0;
      if (ux >= x0 && ux < x1) P(ux, y0 + Math.floor(h / 2) + 2 + k, 1, 1, M.line);
    }
  } else {
    for (let k = 0; k < 14; k++) {
      g.fillStyle = k % 2 ? M.line : shade(M.face, 1.06);
      g.fillRect(x0 + Math.floor(th(par, k, 3) * (x1 - x0)), y0 + Math.floor(th(par, k, 4) * h), 1, 1);
    }
  }
  P(x0, y0, x1 - x0, 2, "rgba(0,0,0,.35)");
  P(x0, y0 + h - 3, x1 - x0, 3, shade(M.face, 0.62));
  P(x0, y0 + h - 3, x1 - x0, 1, shade(M.face, 0.8));
  P(x0, y0 + 2, x1 - x0, 1, "rgba(255,230,200,.06)");
}
function wallSprite(m, f, win, par) {
  const key = m * 1000 + f * 10 + (win ? 1 : 0) * 5 + (par & 1);
  let c = WALL_CACHE.get(key);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = T;
  c.height = T + HW;
  const g = c.getContext("2d");
  const M = MATS[m] || MATS[1],
    P = (a, b, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(a, b, w, h);
    };
  const N = f & 1,
    E = f & 2,
    S = f & 4,
    Wf = f & 8,
    x0 = Wf ? 0 : 3,
    x1 = E ? 16 : 13;
  const capC = M.cap,
    capL = shade(M.cap, 1.35),
    capD = shade(M.cap, 0.7);
  // cap
  P(x0, 8, x1 - x0, 8, capC);
  if (N) P(3, 0, 10, 8, capC);
  if (!N) P(Math.max(x0, 3) - (Wf ? 3 : 0), 8, x1 - x0, 1, capL);
  P(3, N ? 0 : 8, 1, N ? 16 : 8, capL);
  P(12, N ? 0 : 8, 1, N ? 16 : 8, capD);
  if (!Wf) P(3, 8, 1, 8, capL);
  if (!E) P(12, 8, 1, 8, capD);
  if (Wf) P(0, 8, 3, 1, capL);
  if (E) P(13, 8, 3, 1, capL);
  if (win && S) {
    P(6, 1, 4, 14, "#2a2218");
    P(7, 2, 1, 6, "#a8884a");
  }
  if (!S) {
    wallFacePattern(g, M, x0, x1, par, 16, HW);
    if (win) {
      const wx = Math.max(x0 + 2, 3),
        ww = Math.min(x1 - 2, 13) - wx;
      P(wx - 1, 19, ww + 2, 13, "#231f1c");
      P(wx, 20, ww, 11, "#3a3020");
      P(wx + 1, 21, 2, 1, "#a8884a");
      P(wx + 1, 22, 1, 2, "#a8884a");
      P(wx + ww - 3, 27, 2, 1, "#7a6438");
      P(wx + Math.floor(ww / 2), 20, 1, 11, "#231f1c");
      P(wx, 25, ww, 1, "#231f1c");
      P(wx - 2, 32, ww + 4, 2, "#9a948a");
      P(wx - 2, 33, ww + 4, 1, "#6a645a");
    }
  }
  WALL_CACHE.set(key, c);
  return c;
}
function doorSprite(m, f, open) {
  const key = "d" + m + "|" + f + "|" + (open ? 1 : 0);
  let c = WALL_CACHE.get(key);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = T;
  c.height = T + HW;
  const g = c.getContext("2d");
  const M = MATS[m] || MATS[8],
    P = (a, b, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(a, b, w, h);
    };
  const side = (f & 1 || f & 4) && !(f & 2 || f & 8);
  if (side) {
    // door in a north-south wall, seen from above
    if (!open) {
      P(4, 0, 8, 16, "#664629");
      P(4, 0, 1, 16, "#7d5a36");
      P(11, 0, 1, 16, "#4e3420");
      P(7, 0, 1, 16, "#523822");
      P(9, 9, 2, 1, "#c4a35e");
    } else {
      P(3, 0, 10, 2, M.cap);
      P(3, 14, 10, 2, M.cap);
      P(4, 2, 2, 12, "#5a3e24");
    }
  } else {
    P(0, 8, 16, 8, M.cap);
    P(0, 8, 16, 1, shade(M.cap, 1.35)); // lintel cap
    P(0, 16, 2, HW, shade(M.face, 0.85));
    P(14, 16, 2, HW, shade(M.face, 0.85)); // frame posts
    P(0, 16, 16, 3, shade(M.face, 0.75));
    if (!open) {
      P(2, 19, 12, HW - 3, "#664629");
      P(2, 19, 12, 1, "#7d5a36");
      P(3, 21, 4, 7, "#5a3c22");
      P(9, 21, 4, 7, "#5a3c22");
      P(3, 30, 4, 8, "#5a3c22");
      P(9, 30, 4, 8, "#5a3c22");
      P(11, 30, 1, 2, "#d4b36e");
      P(2, HW + 15, 12, 1, "#3a2614");
    } else {
      P(2, 19, 2, HW - 3, "#4e3420");
      P(2, 19, 1, HW - 3, "#6a4a2c");
    }
  }
  WALL_CACHE.set(key, c);
  return c;
}
function drawWallTile(g, x, y, px, py, win) {
  const M = MATS[mat[idx(x, y)]] || MATS[1];
  const face = !isWallish(x, y + 1);
  g.fillStyle = M.cap;
  g.fillRect(px, py, T, T);
  if (face) {
    g.fillStyle = shade(M.face, 0.7);
    g.fillRect(px, py, T, 1);
    g.fillStyle = M.face;
    g.fillRect(px, py + 5, T, 11);
    g.fillStyle = M.line;
    if (M.pat === "brick") {
      for (let r = 0; r < 3; r++) {
        const yy = py + 5 + r * 4;
        g.fillRect(px, yy, T, 1);
        const off = (r + x) % 2 ? 0 : 4;
        g.fillRect(px + off, yy, 1, 4);
        g.fillRect(px + off + 8, yy, 1, 4);
      }
    } else if (M.pat === "siding") {
      for (let r = 0; r < 4; r++) {
        g.fillStyle = M.line;
        g.fillRect(px, py + 7 + r * 3, T, 1);
        g.fillStyle = shade(M.face, 1.08);
        g.fillRect(px, py + 5 + r * 3, T, 1);
      }
    } else if (M.pat === "block") {
      g.fillRect(px, py + 9, T, 1);
      g.fillRect(px, py + 13, T, 1);
      g.fillRect(px + ((y + x) % 2 ? 4 : 12), py + 5, 1, 4);
      g.fillRect(px + ((y + x) % 2 ? 12 : 4), py + 10, 1, 3);
    } else if (M.pat === "planks") {
      for (let k = 0; k < 4; k++) {
        g.fillStyle = M.line;
        g.fillRect(px + k * 4 + 3, py + 5, 1, 11);
        g.fillStyle = shade(M.face, 1.1);
        g.fillRect(px + k * 4, py + 5, 1, 11);
      }
      g.fillStyle = "#b8b8b0";
      g.fillRect(px + 1, py + 7, 1, 1);
      g.fillRect(px + 13, py + 7, 1, 1);
      g.fillRect(px + 1, py + 13, 1, 1);
      g.fillRect(px + 13, py + 13, 1, 1);
    } else if (M.pat === "stone") {
      for (let k = 0; k < 7; k++) {
        g.fillStyle = shade(M.face, 0.8 + th(x, y, 40 + k) * 0.4);
        g.fillRect(
          px + Math.floor(th(x, y, 50 + k) * 12),
          py + 5 + Math.floor(th(x, y, 60 + k) * 8),
          3 + Math.floor(th(x, y, 70 + k) * 3),
          2 + Math.floor(th(x, y, 80 + k) * 2),
        );
      }
    } else if (M.pat === "timber") {
      speck(g, px, py + 5, [shade(M.face, 0.92), shade(M.face, 1.05)], 8, x, y, 3);
      g.fillStyle = M.line;
      g.fillRect(px + (x % 2 ? 0 : 14), py + 5, 2, 11);
      g.fillRect(px, py + 9, T, 2);
      for (let k = 0; k < 5; k++) g.fillRect(px + (x % 2 ? 2 + k * 2 : 12 - k * 2), py + 11 + k, 2, 1);
    } else {
      speck(g, px, py + 5, [M.line, shade(M.face, 1.06)], 8, x, y, 3);
    }
    g.fillStyle = "rgba(0,0,0,.35)";
    g.fillRect(px, py + 15, T, 1);
    g.fillStyle = "rgba(255,230,200,.06)";
    g.fillRect(px, py + 5, T, 1);
    if (win) {
      g.fillStyle = "#231f1c";
      g.fillRect(px + 3, py + 6, 10, 8);
      g.fillStyle = "#3a3020";
      g.fillRect(px + 4, py + 7, 8, 6);
      g.fillStyle = "#a8884a";
      g.fillRect(px + 5, py + 8, 1, 1);
      g.fillRect(px + 6, py + 7, 1, 1);
      g.fillRect(px + 9, py + 10, 2, 1);
      g.fillStyle = "#231f1c";
      g.fillRect(px + 7, py + 7, 1, 6);
      g.fillStyle = "#9a948a";
      g.fillRect(px + 2, py + 14, 12, 1);
    } else if (!bld || bld[idx(x, y)] < 0 ? false : th(x, y, 30) > 0.85) {
      g.fillStyle = "#3f4a2c";
      g.fillRect(px + Math.floor(th(x, y, 31) * 12), py + 13, 3, 2);
    }
  } else {
    g.fillStyle = shade(M.face, 0.55);
    g.fillRect(px + 3, py, 10, T);
    g.fillStyle = M.cap;
    g.fillRect(px + 4, py, 8, T);
    if (win) {
      g.fillStyle = "#4f6878";
      g.fillRect(px + 5, py + 2, 6, 12);
      g.fillStyle = "#7d97a6";
      g.fillRect(px + 6, py + 3, 1, 4);
    }
  }
}

// ---------------- Pixel font for roof signs ----------------
const FONT = {
  A: ["010", "101", "111", "101", "101"],
  C: ["011", "100", "100", "100", "011"],
  E: ["111", "100", "110", "100", "111"],
  G: ["011", "100", "101", "101", "011"],
  H: ["101", "101", "111", "101", "101"],
  I: ["111", "010", "010", "010", "111"],
  K: ["101", "101", "110", "101", "101"],
  L: ["100", "100", "100", "100", "111"],
  M: ["101", "111", "111", "101", "101"],
  N: ["110", "101", "101", "101", "101"],
  O: ["010", "101", "101", "101", "010"],
  P: ["110", "101", "110", "100", "100"],
  R: ["110", "101", "110", "101", "101"],
  S: ["011", "100", "010", "001", "110"],
  T: ["111", "010", "010", "010", "010"],
  U: ["101", "101", "101", "101", "111"],
  B: ["110", "101", "110", "101", "110"],
  D: ["110", "101", "101", "101", "110"],
  F: ["111", "100", "110", "100", "100"],
  J: ["001", "001", "001", "101", "010"],
  Q: ["010", "101", "101", "110", "011"],
  V: ["101", "101", "101", "101", "010"],
  W: ["101", "101", "111", "111", "101"],
  X: ["101", "101", "010", "101", "101"],
  Y: ["101", "101", "010", "010", "010"],
  Z: ["111", "001", "010", "100", "111"],
  0: ["010", "101", "101", "101", "010"],
  1: ["010", "110", "010", "010", "111"],
  3: ["110", "001", "010", "001", "110"],
  5: ["111", "100", "110", "001", "110"],
  6: ["011", "100", "110", "101", "010"],
  8: ["010", "101", "010", "101", "010"],
  9: ["010", "101", "011", "001", "110"],
  "'": ["010", "010", "000", "000", "000"],
  ".": ["000", "000", "000", "000", "010"],
  "&": ["010", "101", "010", "101", "011"],
  "-": ["000", "000", "111", "000", "000"],
  ":": ["000", "010", "000", "010", "000"],
  "!": ["010", "010", "010", "000", "010"],
  2: ["110", "001", "010", "100", "111"],
  4: ["101", "101", "111", "001", "001"],
  7: ["111", "001", "010", "010", "010"],
  "/": ["001", "001", "010", "100", "100"],
  " ": ["000", "000", "000", "000", "000"],
};
function drawText(g, txt, cx, cy, s, col) {
  const wpx = txt.length * 4 * s - s;
  let x = Math.round(cx - wpx / 2);
  const y = Math.round(cy - 2.5 * s);
  g.fillStyle = col;
  for (const ch of txt) {
    const gl = FONT[ch] || FONT[" "];
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 3; c++) if (gl[r][c] === "1") g.fillRect(x + c * s, y + r * s, s, s);
    x += 4 * s;
  }
}

// ---------------- Business names & storefront signs ----------------
const NAMES = {
  diner: [
    "ROSIE'S DINER",
    "BLUE MOON CAFE",
    "SUNNY SIDE DINER",
    "MEL'S DINER",
    "CORNER CAFE",
    "JOE'S GRILL",
    "THE COFFEE CUP",
    "DAILY BREAD",
  ],
  bar: [
    "THE RUSTY ANCHOR",
    "LAST CALL",
    "IRON HORSE PUB",
    "THE LANTERN",
    "O'MALLEY'S",
    "BLACK DOG BAR",
    "DUSK TAVERN",
    "THE OLD OAK",
  ],
  hardware: ["MILLER HARDWARE", "FIX-IT DEPOT", "TRUE TOOLS", "NAILS & BOLTS", "HAMMER TIME"],
  pharmacy: ["MAIN ST. PHARMACY", "CAREWELL DRUGS", "RITE PHARMACY", "GOOD HEALTH RX", "CITY DRUGS"],
  clothes: ["THREADS", "BELLA MODA", "DENIM & CO.", "URBAN WEAR", "STYLE HOUSE", "LITTLE STEPS"],
  bank: ["FIRST NATIONAL BANK", "{C} SAVINGS", "ISLAND TRUST", "UNION BANK"],
  books: ["PAPER MOON BOOKS", "CHAPTER ONE", "OLD PAGES", "THE BOOK NOOK"],
  conv: ["QUICKSTOP 24/7", "KWIK MART", "CORNER STORE", "STOP & GO", "NITE OWL 24H"],
  kiosk: ["SUN OIL", "GAS & GO", "ISLAND FUEL", "{C} GAS"],
  supermarket: ["FRESHMART", "VALUE FOODS", "{C} MARKET", "GREEN BASKET", "PRICE KING"],
  gunstore: ["LIBERTY ARMS", "IRONSIDE GUNS", "PATRIOT GUNS", "BULLSEYE ARMS"],
  mall: ["{C} MALL", "PLAZA CENTER", "ISLAND MALL"],
  hospital: ["{C} GENERAL HOSPITAL", "{C} HOSPITAL"],
  clinic: ["{C} CLINIC", "FAMILY CLINIC"],
  police: ["{C} POLICE", "POLICE"],
  firestation: ["{C} FIRE DEPT.", "FIRE DEPT."],
  church: ["ST. MARY'S", "ST. JOSEPH'S", "HOLY CROSS", "ST. PETER'S"],
  office: ["{C} OFFICES", "MERIDIAN BLDG.", "ATLAS CORP.", "SUMMIT TOWER"],
  warehouse: ["{C} STORAGE", "ISLAND FREIGHT", "DEPOT 7"],
  docks: ["PORT OF HALDEN", "DOCK WAREHOUSE"],
  factory: ["{C} STEEL WORKS", "IRON WORKS"],
};
const SIGN_COL = {
  diner: ["#8a2a22", "#f4e4c4"],
  bar: ["#20301f", "#e8c070"],
  hardware: ["#c08a20", "#1a1a1a"],
  pharmacy: ["#e8e8e0", "#2a7a3a"],
  clothes: ["#5a2a5a", "#f6e0f0"],
  bank: ["#16243e", "#e8d8a0"],
  books: ["#3a2a1a", "#ead8b0"],
  conv: ["#c83a2a", "#ffffff"],
  kiosk: ["#d8a020", "#1a1a1a"],
  supermarket: ["#2a6a3a", "#ffffff"],
  gunstore: ["#262626", "#d8b040"],
  mall: ["#34365a", "#ffffff"],
  hospital: ["#ececec", "#c0302a"],
  clinic: ["#ececec", "#2a6a9a"],
  police: ["#16243e", "#ffffff"],
  firestation: ["#a02a20", "#ffffff"],
  church: ["#efe8d8", "#4a3a2a"],
  office: ["#3a3e44", "#dcdcdc"],
  warehouse: ["#4a4e52", "#e6e6e6"],
  docks: ["#2a4a62", "#ffffff"],
  factory: ["#5a3a2a", "#f0e0c8"],
};
function textW(t, s = 1) {
  return t.length * 4 * s - s;
}
// a roof or tall facade drawn over the player turns see-through (any building, not just the one you're in)
function roofOcclude(b, wx, wy, w, h) {
  if (driving || !player) return 1;
  const px = player.x,
    py = player.y;
  if (px + 7 < wx || px - 7 > wx + w || py + 2 < wy || py - 24 > wy + h) return 1;
  if (py >= (b.y + b.h) * T + 4) return 1;
  if (player.inB === b.id) return 1;
  return 0.3;
}
function businessKind(b) {
  if (b.barn) return null;
  if (b.t === "shop") return b.kind;
  if (b.t === "warehouse")
    return b.sign === "PORT" ? "docks" : b.sign === "FACTORY" ? "factory" : "warehouse";
  return NAMES[b.t] ? b.t : null;
}
function assignName(b) {
  const k = businessKind(b);
  if (!k) return;
  const ri = regionId[idx(b.x + (b.w >> 1), b.y + (b.h >> 1))],
    city = (ri !== 255 && regions[ri] ? regions[ri].name : "ISLAND").toUpperCase();
  const list = NAMES[k].map((n) => n.replace("{C}", city)),
    max = b.w * T - 8,
    start = b.id % list.length;
  let name = null;
  for (let k2 = 0; k2 < list.length; k2++) {
    const n = list[(start + k2) % list.length];
    if (textW(n) <= max) {
      name = n;
      break;
    }
  }
  if (!name) {
    name = list[start];
    while (textW(name) > max && name.includes(" ")) name = name.slice(0, name.lastIndexOf(" "));
    if (textW(name) > max) name = name.slice(0, Math.max(3, Math.floor(max / 4)));
  }
  b.name = k === "docks" && b.x > 1024 && window.WORLD.mapId === "x" ? "PORT OF SALTMARSH" : name;
  b.signKind = k;
}
function titleCase(s) {
  return s
    .toLowerCase()
    .replace(/(^|[\s.&-])([a-z])/g, (m, a, c) => a + c.toUpperCase())
    .replace(/'S\b/g, "'s");
}
function makeSign(b) {
  const [bg, fg] = SIGN_COL[b.signKind] || ["#2a2a2a", "#eeeeee"],
    tw = textW(b.name),
    w = tw + 8,
    h = 11,
    c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  g.fillStyle = darkHex(bg, 0.55);
  g.fillRect(0, 0, w, h);
  g.fillStyle = bg;
  g.fillRect(1, 1, w - 2, h - 2);
  g.fillStyle = "rgba(255,255,255,.12)";
  g.fillRect(1, 1, w - 2, 1);
  drawText(g, b.name, w / 2, h / 2 + 0.5, 1, fg);
  if (b.signKind === "conv" || b.signKind === "kiosk" || b.signKind === "bar") {
    g.fillStyle = "rgba(255,255,255,.25)";
    g.fillRect(1, h - 2, w - 2, 1);
  }
  return c;
}

// ---------------- Roofs ----------------
const FLAT = new Set([
  "firestation",
  "apartment",
  "supermarket",
  "mall",
  "hospital",
  "police",
  "gunstore",
  "conv",
  "kiosk",
  "clinic",
  "booth",
  "shop",
  "office",
]);
function makeRoof(b) {
  const w = b.w * T + 4,
    h = (b.h - 1) * T + 22,
    c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (b.metal) {
    for (let x = 0; x < w; x += 4) {
      g.fillStyle = shade(b.roof, 1.1);
      g.fillRect(x, 0, 2, h);
      g.fillStyle = shade(b.roof, 0.85);
      g.fillRect(x + 2, 0, 2, h);
    }
    for (let i = 0; i < 6; i++) {
      g.fillStyle = "rgba(110,60,30,.35)";
      g.fillRect(
        Math.floor(th(b.id, i, 1) * (w - 20)),
        Math.floor(th(b.id, i, 2) * (h - 12)),
        10 + Math.floor(th(b.id, i, 3) * 14),
        5,
      );
    }
  } else if (FLAT.has(b.t)) {
    g.fillStyle = b.roof;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < (w * h) / 22; i++) {
      const a = th(b.id, i, 7),
        d = th(b.id, i, 8);
      g.fillStyle = d > 0.5 ? shade(b.roof, 1.12) : shade(b.roof, 0.86);
      g.fillRect(Math.floor(a * w), Math.floor(th(b.id, i, 9) * h), 1, 1);
    }
    g.fillStyle = shade(b.roof, 1.3);
    g.fillRect(0, 0, w, 2);
    g.fillRect(0, 0, 2, h);
    g.fillStyle = shade(b.roof, 0.6);
    g.fillRect(w - 2, 0, 2, h);
    g.fillRect(0, h - 3, w, 3);
    const ac = b.t === "booth" ? 0 : Math.max(1, Math.floor((b.w * b.h) / 90));
    for (let i = 0; i < ac; i++) {
      const ax = 6 + Math.floor(th(b.id, i, 11) * (w - 24)),
        ay = 6 + Math.floor(th(b.id, i, 12) * (h - 24));
      g.fillStyle = "#55585a";
      g.fillRect(ax, ay, 12, 10);
      g.fillStyle = "#6d7073";
      g.fillRect(ax, ay, 12, 3);
      g.fillStyle = "#333";
      g.fillRect(ax + 3, ay + 5, 6, 3);
      g.fillStyle = "rgba(0,0,0,.3)";
      g.fillRect(ax + 12, ay + 2, 2, 10);
    }
  } else {
    const mid = Math.floor(h / 2);
    for (let y = 0; y < h; y += 4) {
      const f = y < mid ? 1.12 : 0.86;
      for (let x = ((y / 4) % 2) * -4; x < w; x += 8) {
        g.fillStyle = shade(b.roof, f * (0.9 + th(x, y, b.id) * 0.2));
        g.fillRect(x, y, 7, 3);
      }
      g.fillStyle = shade(b.roof, f * 0.6);
      g.fillRect(0, y + 3, w, 1);
    }
    g.fillStyle = shade(b.roof, 0.45);
    g.fillRect(0, mid - 1, w, 2);
    g.fillStyle = shade(b.roof, 1.35);
    g.fillRect(0, mid - 2, w, 1);
    const holes = Math.floor(th(b.id, 1, 5) * 4);
    for (let i = 0; i < holes; i++) {
      g.fillStyle = "#120e0b";
      const hx = 4 + Math.floor(th(b.id, i, 6) * (w - 14)),
        hy = 4 + Math.floor(th(b.id, i, 7) * (h - 12));
      g.fillRect(hx, hy, 6, 3);
      g.fillRect(hx + 1, hy + 3, 3, 2);
    }
    g.fillStyle = shade(b.roof, 0.4);
    g.fillRect(0, 0, w, 1);
    g.fillRect(0, 0, 1, h);
    g.fillRect(w - 1, 0, 1, h);
    g.fillRect(0, h - 2, w, 2);
    if (b.t === "mansion") {
      g.fillStyle = "#4a4440";
      g.fillRect(w - 24, 4, 8, 10);
      g.fillStyle = "#2a2522";
      g.fillRect(w - 23, 4, 6, 2);
    }
  }
  {
    const cx = Math.floor(w / 2),
      cy = Math.floor(h / 2);
    if (b.t === "church") {
      g.fillStyle = "#d8cfbf";
      g.fillRect(cx - 2, cy - 12, 4, 24);
      g.fillRect(cx - 8, cy - 6, 16, 4);
    }
    if (b.t === "hospital" || b.t === "clinic") {
      g.fillStyle = "#e8e2d8";
      g.fillRect(cx - 11, cy - 11, 22, 22);
      g.fillStyle = "#c33";
      g.fillRect(cx - 3, cy - 8, 6, 16);
      g.fillRect(cx - 8, cy - 3, 16, 6);
    }
    if (b.t === "hospital") {
      g.strokeStyle = "#d8d0b0";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(cx + 60, cy, 18, 0, 7);
      g.stroke();
      drawText(g, "H", cx + 60, cy, 3, "#d8d0b0");
    }
  }
  return c;
}

// ---------------- Tree sprites ----------------
let treeSprites;
function makeTrees() {
  const pal = [
    ["#2b3a20", "#384a27", "#46592f", "#56693a"],
    ["#3a3a1f", "#4d4c27", "#605e30", "#77733c"],
    ["#26331f", "#314227", "#3d5230", "#4b6238"],
  ];
  treeSprites = pal.map((cols, v) => {
    const c = document.createElement("canvas");
    c.width = 36;
    c.height = 44;
    const g = c.getContext("2d");
    g.fillStyle = "#3e2c20";
    g.fillRect(16, 26, 4, 16);
    g.fillStyle = "#2d2018";
    g.fillRect(19, 28, 1, 14);
    g.fillRect(14, 40, 8, 2);
    for (let y = 0; y < 34; y += 2)
      for (let x = 0; x < 36; x += 2) {
        const d = Math.hypot(x + 1 - 18, (y + 1 - 16) * 1.1);
        const edge = 14 - th(x, y, v + 40) * 4;
        if (d < edge) {
          const light = 1 - (x - 18 + (y - 16)) / 40 - d / 40 + th(x, y, v + 50) * 0.35;
          g.fillStyle = cols[Math.max(0, Math.min(3, Math.floor(light * 2.6)))];
          g.fillRect(x, y, 2, 2);
        }
      }
    return c;
  });
}

// ---------------- Item icons ----------------
const ICONS = {};
function makeIcons() {
  const mk = (f) => {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 16;
    const g = c.getContext("2d");
    const p = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
    f(p);
    return c.toDataURL();
  };
  ICONS.beans = mk((p) => {
    p(4, 3, 8, 11, "#8a8f94");
    p(4, 6, 8, 5, "#a0402e");
    p(5, 7, 6, 1, "#d9b25a");
    p(4, 3, 8, 1, "#c3c8cc");
    p(4, 13, 8, 1, "#5d6166");
  });
  ICONS.chips = mk((p) => {
    p(3, 2, 10, 12, "#d8a630");
    p(3, 2, 10, 2, "#b0802a");
    p(5, 6, 6, 4, "#a02a22");
    p(6, 7, 4, 2, "#f0d070");
    p(3, 12, 10, 2, "#b0802a");
  });
  ICONS.soda = mk((p) => {
    p(5, 3, 6, 11, "#b02a2a");
    p(5, 3, 6, 1, "#c8c8c8");
    p(5, 7, 6, 3, "#e8e0d0");
    p(5, 13, 6, 1, "#7a1a1a");
  });
  ICONS.water = mk((p) => {
    p(6, 1, 4, 2, "#2f6fb0");
    p(5, 3, 6, 1, "#9fc9e8");
    p(4, 4, 8, 10, "#5ea3d6");
    p(5, 6, 6, 3, "#e8f2f8");
    p(4, 13, 8, 1, "#3d7fb5");
  });
  ICONS.bandage = mk((p) => {
    p(2, 5, 12, 7, "#e5dccb");
    p(2, 5, 12, 1, "#fff6e6");
    p(6, 5, 4, 7, "#cbbfa9");
    p(2, 11, 12, 1, "#a99c86");
  });
  ICONS.pills = mk((p) => {
    p(5, 2, 6, 3, "#d86a2e");
    p(5, 5, 6, 9, "#efe9df");
    p(6, 8, 4, 3, "#7aa0c4");
    p(5, 13, 6, 1, "#b8b0a2");
  });
  ICONS.firstaid = mk((p) => {
    p(2, 4, 12, 9, "#c8322a");
    p(2, 4, 12, 1, "#e05a4a");
    p(7, 6, 2, 5, "#fff");
    p(5, 8, 6, 1, "#fff");
    p(6, 2, 4, 2, "#7a1a14");
  });
  ICONS.matches = mk((p) => {
    p(3, 5, 10, 7, "#9a2f22");
    p(3, 5, 10, 2, "#c94a35");
    p(5, 8, 6, 2, "#e8d39a");
    p(11, 2, 1, 5, "#d8c08a");
    p(11, 1, 1, 2, "#c33");
  });
  ICONS.lantern = mk((p) => {
    p(6, 1, 4, 1, "#8a6a2c");
    p(5, 2, 6, 2, "#b08a3a");
    p(4, 4, 8, 8, "#7a5a24");
    p(5, 5, 6, 6, "#f2c25a");
    p(6, 6, 4, 4, "#fff0b0");
    p(4, 12, 8, 2, "#b08a3a");
  });
  ICONS.scrap = mk((p) => {
    p(3, 6, 7, 5, "#7d8287");
    p(7, 4, 6, 4, "#5f6469");
    p(5, 10, 8, 3, "#8e6a4a");
    p(3, 6, 7, 1, "#a9aeb2");
  });
  ICONS.nails = mk((p) => {
    for (let i = 0; i < 3; i++) {
      p(4 + i * 3, 3 + i, 3, 1, "#b9bec2");
      p(5 + i * 3, 4 + i, 1, 9, "#8d9297");
    }
  });
  ICONS.cloth = mk((p) => {
    p(2, 4, 12, 9, "#8a7a9a");
    p(2, 4, 12, 1, "#a89ab8");
    p(4, 6, 8, 1, "#6a5a7a");
    p(4, 9, 8, 1, "#6a5a7a");
    p(11, 10, 3, 4, "#7a6a8a");
  });
  ICONS.spiked_bat = mk((p) => {
    for (let i = 0; i < 11; i++) p(2 + i, 13 - i, i > 6 ? 3 : 2, i > 6 ? 3 : 2, "#8a6a44");
    p(1, 13, 3, 2, "#3b2a1c");
    p(10, 2, 1, 1, "#ccc");
    p(13, 4, 1, 1, "#ccc");
    p(12, 1, 1, 1, "#ccc");
    p(14, 6, 1, 1, "#ccc");
  });
  ICONS.spear = mk((p) => {
    for (let i = 0; i < 12; i++) p(2 + i, 14 - i, 1, 1, "#7a5a38");
    p(12, 1, 3, 3, "#c8ccd0");
    p(13, 0, 2, 1, "#c8ccd0");
    p(10, 4, 2, 2, "#5a4a3a");
  });
  ICONS.fire_axe = mk((p) => {
    for (let i = 0; i < 11; i++) p(3 + i, 13 - i, 1, 1, "#7a4a2a");
    p(10, 1, 4, 3, "#b8bcc0");
    p(12, 3, 2, 3, "#c8302a");
    p(9, 3, 2, 2, "#b8bcc0");
  });
  const helm = (c, extra) =>
    mk((p) => {
      p(3, 5, 10, 6, c);
      p(4, 4, 8, 1, c);
      p(3, 10, 10, 1, darkHex(c, 0.7));
      p(5, 5, 3, 1, darkHex(c, 1.25 > 1 ? 1 : 1));
      if (extra) extra(p);
    });
  ICONS.helmet_bike = helm("#3a6a9a", (p) => {
    p(6, 5, 1, 3, "#2a4a6a");
    p(9, 5, 1, 3, "#2a4a6a");
  });
  ICONS.hardhat = helm("#d8b030", (p) => {
    p(1, 10, 14, 2, "#b08a20");
    p(7, 4, 2, 6, "#c09a28");
  });
  ICONS.fire_helmet = helm("#b02a20", (p) => {
    p(1, 10, 14, 2, "#7a1a14");
    p(6, 6, 4, 3, "#e0c060");
  });
  ICONS.mil_helmet = helm("#4a5a3a", (p) => {
    p(2, 10, 12, 2, "#3a4a2a");
    p(5, 6, 1, 1, "#3a4a2a");
    p(10, 7, 1, 1, "#3a4a2a");
  });
  ICONS.vest_light = mk((p) => {
    p(3, 3, 10, 11, "#36404c");
    p(5, 1, 2, 3, "#36404c");
    p(9, 1, 2, 3, "#36404c");
    p(7, 3, 2, 4, "#14181c");
    p(3, 3, 1, 11, "#26303a");
    p(12, 3, 1, 11, "#26303a");
    p(6, 9, 4, 1, "#c8c8c0");
  });
  ICONS.vest_heavy = mk((p) => {
    p(2, 3, 12, 11, "#3a3e2e");
    p(4, 1, 3, 3, "#3a3e2e");
    p(9, 1, 3, 3, "#3a3e2e");
    p(7, 3, 2, 3, "#14181c");
    p(3, 9, 3, 3, "#2a2e20");
    p(7, 9, 2, 3, "#2a2e20");
    p(10, 9, 3, 3, "#2a2e20");
  });
  ICONS.b_wall = mk((p) => {
    p(1, 2, 14, 12, "#6e5236");
    for (let k = 0; k < 4; k++) p(1 + k * 4, 2, 1, 12, "#4c3622");
    p(1, 2, 14, 2, "#2e2418");
  });
  ICONS.b_window = mk((p) => {
    p(1, 2, 14, 12, "#6e5236");
    p(1, 2, 14, 2, "#2e2418");
    p(4, 5, 8, 6, "#38495a");
    p(7, 5, 1, 6, "#231f1c");
    p(5, 6, 1, 1, "#7d97a6");
  });
  ICONS.b_door = mk((p) => {
    p(1, 2, 14, 12, "#2e2418");
    p(3, 3, 10, 11, "#664629");
    p(6, 3, 1, 11, "#523822");
    p(10, 8, 1, 2, "#c4a35e");
  });
  ICONS.b_floor = mk((p) => {
    p(1, 1, 14, 14, "#563f2c");
    for (let r = 0; r < 4; r++) p(1, 1 + r * 4 + 3, 14, 1, "#45321f");
    p(6, 2, 1, 3, "#45321f");
    p(10, 6, 1, 3, "#45321f");
  });
  ICONS.b_storage = mk((p) => {
    p(2, 4, 12, 10, "#7a5a34");
    p(2, 4, 12, 3, "#8f6b40");
    p(7, 7, 3, 3, "#a8a8a0");
  });
  ICONS.b_bed = mk((p) => {
    p(4, 1, 8, 14, "#4a3423");
    p(5, 4, 6, 10, "#6f6a5e");
    p(5, 2, 6, 2, "#aaa391");
  });
  ICONS.b_lamp = mk((p) => {
    p(4, 2, 8, 5, "#f0d890");
    p(7, 7, 2, 6, "#3a3a3a");
    p(5, 13, 6, 2, "#2a2a2a");
  });
  ICONS.b_generator = mk((p) => {
    p(2, 4, 12, 10, "#c8a030");
    p(4, 6, 6, 6, "#3a3a3a");
    p(11, 1, 2, 4, "#2a2a2a");
    p(12, 8, 1, 2, "#5aff5a");
  });
  ICONS.b_solar = mk((p) => {
    p(1, 3, 14, 8, "#1e3a5a");
    for (let k = 0; k < 4; k++) p(1 + k * 4, 3, 1, 8, "#4a6a8a");
    p(1, 7, 14, 1, "#4a6a8a");
    p(3, 11, 2, 3, "#3a3a3a");
    p(11, 11, 2, 3, "#3a3a3a");
  });
  ICONS.b_battery = mk((p) => {
    p(3, 3, 10, 11, "#3a4048");
    p(4, 1, 2, 2, "#c8302a");
    p(10, 1, 2, 2, "#2a2a2a");
    p(5, 7, 6, 5, "#5ad05a");
  });
  ICONS.b_scrap = mk((p) => {
    for (let i = 0; i < 9; i++) p(3 + i, 12 - i, 2, 2, "#7a5a38");
    p(9, 2, 5, 3, "#8a8e92");
    p(12, 1, 2, 6, "#8a8e92");
  });
  ICONS.planks = mk((p) => {
    p(2, 4, 12, 3, "#8a6238");
    p(2, 8, 12, 3, "#7a5530");
    p(2, 12, 12, 2, "#6b4a2a");
    p(2, 4, 12, 1, "#a37848");
  });
  ICONS.ammo = mk((p) => {
    for (let i = 0; i < 3; i++) {
      p(3 + i * 4, 4, 3, 3, "#c9a24a");
      p(3 + i * 4, 7, 3, 6, "#b07a2e");
      p(3 + i * 4, 12, 3, 1, "#7a5420");
    }
  });
  ICONS.shells = mk((p) => {
    for (let i = 0; i < 3; i++) {
      p(3 + i * 4, 3, 3, 8, "#b8322a");
      p(3 + i * 4, 11, 3, 3, "#c9a24a");
    }
  });
  ICONS.rifle_ammo = mk((p) => {
    for (let i = 0; i < 3; i++) {
      p(3 + i * 4, 2, 3, 3, "#b07a2e");
      p(4 + i * 4, 1, 1, 1, "#b07a2e");
      p(3 + i * 4, 5, 3, 9, "#c9a24a");
    }
  });
  ICONS.knife = mk((p) => {
    for (let i = 0; i < 8; i++) p(3 + i, 12 - i, 2, 1, "#c8ccd0");
    for (let i = 0; i < 3; i++) p(1 + i, 13 - i + 1, 2, 2, "#3b2a1c");
  });
  ICONS.bat = mk((p) => {
    for (let i = 0; i < 11; i++) p(2 + i, 13 - i, i > 6 ? 3 : 2, i > 6 ? 3 : 2, "#9a7448");
    p(1, 13, 3, 2, "#3b2a1c");
  });
  ICONS.crowbar = mk((p) => {
    for (let i = 0; i < 10; i++) p(3 + i, 13 - i, 2, 1, "#8a3b30");
    p(12, 2, 2, 3, "#8a3b30");
  });
  ICONS.pipe = mk((p) => {
    for (let i = 0; i < 11; i++) p(2 + i, 13 - i, 2, 2, "#71777c");
    p(2, 12, 3, 3, "#4f5458");
    p(11, 2, 3, 3, "#4f5458");
  });
  ICONS.pistol = mk((p) => {
    p(3, 5, 10, 3, "#3a3d40");
    p(3, 5, 10, 1, "#55595d");
    p(4, 8, 3, 5, "#2b2d2f");
    p(7, 8, 2, 2, "#2b2d2f");
  });
  ICONS.shotgun = mk((p) => {
    p(1, 6, 14, 2, "#3a3d40");
    p(1, 8, 8, 2, "#5a3e28");
    p(1, 9, 4, 3, "#5a3e28");
    p(9, 8, 2, 1, "#2b2d2f");
  });
  ICONS.rifle = mk((p) => {
    p(0, 6, 15, 1, "#3a3d40");
    p(1, 7, 9, 2, "#6a4a2a");
    p(1, 8, 4, 4, "#6a4a2a");
    p(7, 4, 4, 2, "#222");
    p(9, 9, 1, 2, "#2b2d2f");
  });
  ICONS.ring = mk((p) => {
    p(5, 5, 6, 1, "#e8c050");
    p(4, 6, 1, 5, "#e8c050");
    p(11, 6, 1, 5, "#e8c050");
    p(5, 11, 6, 1, "#c8a040");
    p(6, 3, 4, 2, "#8ad8f0");
  });
  ICONS.necklace = mk((p) => {
    for (let i = 0; i < 6; i++) {
      p(3 + i, 3 + i, 1, 1, "#e8c050");
      p(12 - i, 3 + i, 1, 1, "#e8c050");
    }
    p(7, 9, 2, 3, "#c83a5a");
  });
  ICONS.watch = mk((p) => {
    p(6, 1, 4, 3, "#3a3a3a");
    p(6, 12, 4, 3, "#3a3a3a");
    p(4, 4, 8, 8, "#d0b060");
    p(5, 5, 6, 6, "#f0ece0");
    p(8, 6, 1, 3, "#222");
    p(8, 8, 2, 1, "#222");
  });
  ICONS.gold = mk((p) => {
    p(2, 7, 12, 6, "#c8a030");
    p(4, 5, 8, 2, "#f0d060");
    p(2, 7, 12, 1, "#f8e080");
    p(2, 12, 12, 1, "#8a6a20");
  });
  ICONS.dirty_water = mk((p) => {
    p(6, 1, 4, 2, "#5a5a3a");
    p(5, 3, 6, 1, "#8a8a6a");
    p(4, 4, 8, 10, "#6a6a4a");
    p(5, 7, 6, 2, "#8a8a5a");
    p(4, 13, 8, 1, "#4a4a2a");
  });
  ICONS.bottle = mk((p) => {
    p(6, 1, 4, 2, "#2f6fb0");
    p(5, 3, 6, 1, "#9fc9e8");
    p(4, 4, 8, 10, "#c8dce8");
    p(5, 5, 1, 8, "#e8f2f8");
    p(4, 13, 8, 1, "#8aa8b8");
  });
  ICONS.splint = mk((p) => {
    p(3, 2, 3, 12, "#9a7448");
    p(10, 2, 3, 12, "#9a7448");
    p(2, 4, 12, 2, "#e5dccb");
    p(2, 10, 12, 2, "#e5dccb");
  });
  ICONS.meat_raw = mk((p) => {
    p(3, 4, 10, 8, "#b83a3a");
    p(4, 5, 8, 2, "#d85a5a");
    p(10, 9, 3, 3, "#e8dcc8");
    p(3, 11, 10, 1, "#7a1a1a");
  });
  ICONS.meat_cooked = mk((p) => {
    p(3, 4, 10, 8, "#7a4a24");
    p(4, 5, 8, 2, "#9a6a34");
    p(10, 9, 3, 3, "#e8dcc8");
    p(5, 7, 4, 1, "#5a3418");
  });
  ICONS.fish_raw = mk((p) => {
    p(3, 6, 8, 5, "#8aa0b0");
    p(4, 6, 6, 1, "#b8c8d0");
    p(11, 5, 3, 7, "#6a8090");
    p(4, 8, 1, 1, "#111");
  });
  ICONS.fish_cooked = mk((p) => {
    p(3, 6, 8, 5, "#a0703a");
    p(4, 6, 6, 1, "#c8904a");
    p(11, 5, 3, 7, "#7a5028");
    p(4, 8, 1, 1, "#111");
  });
  ICONS.berries = mk((p) => {
    for (const [a, b] of [
      [4, 5],
      [8, 4],
      [6, 8],
      [10, 8],
      [5, 11],
      [9, 11],
    ]) {
      p(a, b, 3, 3, "#7a1a3a");
      p(a, b, 1, 1, "#c84a6a");
    }
    p(7, 2, 2, 3, "#3a5a2e");
  });
  ICONS.hide = mk((p) => {
    p(2, 3, 12, 10, "#8a6a44");
    p(1, 5, 2, 6, "#8a6a44");
    p(13, 5, 2, 6, "#8a6a44");
    p(4, 5, 8, 6, "#9a7a54");
    p(3, 13, 3, 2, "#7a5a34");
    p(10, 13, 3, 2, "#7a5a34");
  });
  ICONS.logs = mk((p) => {
    p(1, 4, 14, 4, "#6a4a2a");
    p(1, 9, 14, 4, "#5a3e22");
    p(13, 4, 2, 4, "#c8a070");
    p(13, 9, 2, 4, "#c8a070");
    p(1, 4, 14, 1, "#8a6a44");
  });
  ICONS.rod = mk((p) => {
    for (let i = 0; i < 12; i++) p(2 + i, 13 - i, 1, 1, "#7a5a38");
    p(3, 11, 3, 3, "#3a3a3a");
    p(14, 1, 1, 10, "#c8c8c8");
    p(13, 11, 3, 2, "#c83a2a");
  });
  ICONS.gascan = mk((p) => {
    p(3, 4, 10, 10, "#b8302a");
    p(3, 4, 10, 1, "#d8504a");
    p(9, 1, 3, 3, "#3a3a3a");
    p(5, 7, 6, 4, "#8a2018");
  });
  ICONS.gascan_e = mk((p) => {
    p(3, 4, 10, 10, "#6a4a44");
    p(3, 4, 10, 1, "#8a6a64");
    p(9, 1, 3, 3, "#3a3a3a");
    p(5, 7, 6, 4, "#4a3430");
  });
  ICONS.hatchet = mk((p) => {
    for (let i = 0; i < 10; i++) p(3 + i, 13 - i, 1, 1, "#7a5a38");
    p(10, 2, 4, 5, "#a8acb0");
    p(9, 3, 2, 2, "#a8acb0");
    p(13, 2, 1, 5, "#d8dcdf");
  });
  ICONS.b_pier = mk((p) => {
    p(0, 0, 16, 16, "#1b2e42");
    for (let r = 0; r < 4; r++) p(2, r * 4, 12, 3, "#7a5a3a");
    p(2, 0, 1, 16, "#46321f");
    p(13, 0, 1, 16, "#46321f");
  });
  ICONS.b_campfire = mk((p) => {
    p(2, 11, 12, 3, "#4a4440");
    p(4, 9, 8, 2, "#6a4a2a");
    p(6, 3, 4, 6, "#ffa340");
    p(7, 1, 2, 4, "#ffe08a");
    p(5, 6, 2, 3, "#e0552a");
  });
  ICONS.b_tent = mk((p) => {
    for (let k = 0; k < 7; k++) {
      p(8 - k, 3 + k, 1, 1, "#2a361f");
      p(7 + k, 3 + k, 1, 1, "#4e6040");
    }
    p(2, 10, 12, 4, "#3a4a2e");
    p(6, 9, 4, 5, "#1a1a14");
  });
  ICONS.b_bedroll = mk((p) => {
    p(3, 2, 10, 12, "#5a2a2a");
    p(4, 3, 8, 3, "#c8b898");
    p(3, 8, 10, 1, "#3a1a1a");
  });
  ICONS.b_collector = mk((p) => {
    p(2, 3, 12, 11, "#3a4a5a");
    p(3, 8, 10, 5, "#4a7a9a");
    p(1, 2, 14, 2, "#8a8a80");
  });
  ICONS.b_fence = mk((p) => {
    for (let k = 1; k < 16; k += 4) {
      p(k, 3, 2, 11, "#7d6342");
      p(k, 13, 2, 1, "#4a3824");
    }
    p(0, 6, 16, 2, "#6a5236");
    p(0, 10, 16, 1, "#6a5236");
  });
  ICONS.b_gate = mk((p) => {
    p(1, 3, 14, 2, "#3a3e42");
    p(1, 11, 14, 2, "#3a3e42");
    for (let k = 2; k < 15; k += 3) p(k, 3, 1, 10, "#5a6068");
    p(7, 6, 3, 4, "#2a2a2a");
    p(8, 7, 1, 1, "#d05a3a");
  });
  ICONS.b_tower = mk((p) => {
    p(2, 1, 12, 5, "#6e5232");
    p(2, 1, 12, 1, "#8a6a44");
    p(3, 6, 2, 9, "#5a4028");
    p(11, 6, 2, 9, "#5a4028");
    p(5, 9, 6, 1, "#4a3420");
    p(5, 12, 6, 1, "#4a3420");
  });
  ICONS.b_stash = mk((p) => {
    p(1, 4, 14, 10, "#6a4a2a");
    p(1, 4, 14, 3, "#8a6438");
    p(2, 4, 1, 10, "#3a3a36");
    p(13, 4, 1, 10, "#3a3a36");
    p(7, 7, 2, 2, "#a8a8a0");
    p(1, 13, 14, 1, "#3a2614");
  });
  ICONS.b_cache = mk((p) => {
    p(2, 8, 12, 6, "#4a3a26");
    p(4, 7, 8, 1, "#5a4830");
    p(7, 1, 2, 8, "#7a5a38");
    p(5, 1, 6, 2, "#8a8e92");
  });
  ICONS.b_storage = ICONS.b_storage || ICONS.b_stash;
  const pack = (c, d, big) =>
    mk((p) => {
      p(4, big ? 2 : 4, 8, big ? 12 : 10, c);
      p(5, big ? 1 : 3, 6, 2, d);
      p(5, big ? 7 : 8, 6, 4, d);
      p(6, big ? 8 : 9, 4, 2, c);
      p(3, big ? 5 : 6, 1, 6, d);
      p(12, big ? 5 : 6, 1, 6, d);
      if (big) p(4, 13, 8, 1, "#2a2a24");
    });
  ICONS.pack_small = pack("#2e5a8a", "#1e3e62", false);
  ICONS.pack_hiking = pack("#a8542a", "#7a3a1c", true);
  ICONS.pack_mil = pack("#5a6a3a", "#3e4a28", true);
  ICONS.shovel = mk((p) => {
    for (let i = 0; i < 10; i++) p(4 + i, 11 - i, 1, 1, "#7a5a38");
    p(12, 1, 3, 2, "#3b2a1c");
    p(2, 10, 4, 5, "#8a8e92");
    p(1, 11, 1, 3, "#8a8e92");
    p(2, 14, 3, 1, "#6a6e72");
  });
  const coat = (c, d, hood) =>
    mk((p) => {
      p(4, 3, 8, 11, c);
      p(2, 4, 2, 8, c);
      p(12, 4, 2, 8, c);
      p(7, 3, 2, 11, d);
      p(2, 12, 2, 2, "#c8a07a");
      p(12, 12, 2, 2, "#c8a07a");
      if (hood) p(5, 1, 6, 3, d);
    });
  ICONS.hoodie = coat("#6a6e74", "#4a4e54", true);
  ICONS.rain_jacket = coat("#d8b030", "#a8861e", true);
  ICONS.winter_coat = coat("#2e4a6a", "#1e3048", false);
  ICONS.vitamins = mk((p) => {
    p(5, 3, 6, 11, "#e8a030");
    p(5, 2, 6, 2, "#f0f0e8");
    p(6, 7, 4, 3, "#f8e0a0");
    p(5, 13, 6, 1, "#a86a18");
  });
  ICONS.charcoal = mk((p) => {
    p(3, 5, 10, 7, "#d8d8d0");
    p(4, 6, 3, 2, "#2a2a2a");
    p(9, 6, 3, 2, "#2a2a2a");
    p(4, 9, 3, 2, "#2a2a2a");
    p(9, 9, 3, 2, "#2a2a2a");
  });
  ICONS.rotten = mk((p) => {
    p(3, 6, 10, 7, "#5a6a3a");
    p(4, 7, 4, 3, "#7a7a3a");
    p(9, 9, 3, 2, "#3a4a2a");
    p(6, 3, 1, 2, "#8aa04a");
    p(10, 2, 1, 3, "#8aa04a");
  });
  ICONS.repair_kit = mk((p) => {
    p(2, 5, 12, 9, "#a8302a");
    p(2, 5, 12, 2, "#c8483a");
    p(6, 3, 4, 2, "#3a3a3a");
    p(7, 8, 2, 4, "#f0f0e8");
    p(6, 9, 4, 2, "#f0f0e8");
  });
  ICONS.codelock = mk((p) => {
    p(5, 2, 6, 2, "#9aa0a6");
    p(4, 3, 2, 5, "#9aa0a6");
    p(10, 3, 2, 5, "#9aa0a6");
    p(3, 7, 10, 8, "#c8a040");
    p(5, 9, 6, 4, "#2a2a2a");
    p(6, 10, 1, 1, "#e8e8e8");
    p(8, 10, 1, 1, "#e8e8e8");
  });
  const gun = (c, mag) =>
    mk((p) => {
      p(1, 7, 13, 2, c);
      p(10, 6, 4, 1, c);
      p(2, 9, 3, 3, "#5a3e28");
      p(7, 9, 2, 4, mag);
      p(10, 9, 2, 2, c);
      p(14, 7, 1, 1, "#555");
    });
  ICONS.ak47 = gun("#3a2a1e", "#2a2a2a");
  ICONS.m4 = gun("#2a2c2e", "#3a3a3a");
  const box = (c, t) =>
    mk((p) => {
      p(2, 5, 12, 9, c);
      p(2, 5, 12, 2, "#2a2a22");
      p(4, 8, 8, 3, t);
    });
  ICONS.ammo_762 = box("#4a5236", "#c8a040");
  ICONS.ammo_556 = box("#4a5236", "#d8c070");
  ICONS.nvg = mk((p) => {
    p(2, 6, 12, 5, "#2a2e2a");
    p(3, 7, 4, 3, "#3aff6a");
    p(9, 7, 4, 3, "#3aff6a");
    p(6, 4, 4, 2, "#3a3e3a");
    p(4, 8, 2, 1, "#c8ffd0");
  });
  ICONS.batteries = mk((p) => {
    p(3, 3, 4, 11, "#c8a030");
    p(9, 3, 4, 11, "#c8a030");
    p(4, 2, 2, 1, "#9a9a9a");
    p(10, 2, 2, 1, "#9a9a9a");
    p(3, 9, 4, 5, "#2a2a2a");
    p(9, 9, 4, 5, "#2a2a2a");
  });
  ICONS.tac_vest = mk((p) => {
    p(3, 3, 10, 11, "#4a5236");
    p(5, 1, 2, 3, "#4a5236");
    p(9, 1, 2, 3, "#4a5236");
    p(4, 8, 3, 4, "#3a4028");
    p(9, 8, 3, 4, "#3a4028");
    p(7, 4, 2, 8, "#363c26");
  });
  ICONS.camo_jacket = mk((p) => {
    p(4, 3, 8, 11, "#4e5a38");
    p(2, 4, 2, 8, "#4e5a38");
    p(12, 4, 2, 8, "#4e5a38");
    p(5, 5, 3, 2, "#3a3a24");
    p(9, 9, 2, 3, "#6a6a4a");
    p(3, 9, 1, 2, "#3a3a24");
    p(7, 3, 2, 11, "#3e4a2c");
  });
  ICONS.pack_tac = mk((p) => {
    p(3, 1, 10, 13, "#4e4a36");
    p(4, 2, 8, 2, "#3a3628");
    p(4, 7, 8, 4, "#3a3628");
    p(5, 8, 6, 2, "#4e4a36");
    p(2, 4, 1, 8, "#3a3628");
    p(13, 4, 1, 8, "#3a3628");
    p(3, 14, 10, 1, "#2a2820");
  });
  ICONS.mre = mk((p) => {
    p(2, 4, 12, 9, "#8a7a50");
    p(2, 4, 12, 2, "#6a5a38");
    p(5, 7, 6, 3, "#5a4a2a");
  });
  ICONS.cash = mk((p) => {
    p(2, 5, 12, 7, "#5a8a4a");
    p(3, 6, 10, 5, "#7aaa6a");
    p(7, 7, 2, 3, "#3a6a2a");
    p(2, 11, 12, 1, "#3a5a2a");
  });
}

// ---------------- Minimap ----------------
let minimap;
function buildMinimap() {
  minimap = document.createElement("canvas");
  minimap.width = W;
  minimap.height = H;
  const g = minimap.getContext("2d"),
    img = g.createImageData(W, H),
    d = img.data;
  const COL = {
    18: [96, 90, 50],
    15: [27, 46, 66],
    16: [138, 122, 86],
    17: [94, 70, 48],
    0: [58, 69, 41],
    1: [90, 74, 51],
    2: [48, 50, 53],
    3: [85, 87, 90],
    7: [42, 66, 86],
    8: [93, 94, 90],
    11: [34, 46, 28],
    13: [90, 74, 53],
    14: [67, 85, 50],
    6: [140, 138, 132],
  };
  const hex = (h) => {
    const n = parseInt(h.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  };
  const roofC = buildings.map((b) => (b ? hex(b.roof) : [100, 100, 100]));
  for (let i = 0; i < N; i++) {
    let c;
    if (bld[i] >= 0) c = roofC[bld[i]].map((v) => Math.min(255, v * 1.25));
    else c = COL[map[i]] || [58, 69, 41];
    d[i * 4] = c[0];
    d[i * 4 + 1] = c[1];
    d[i * 4 + 2] = c[2];
    d[i * 4 + 3] = 255;
  }
  for (const o of objs)
    if (o.type === "tree") {
      const i = idx(o.x, o.y);
      d[i * 4] = 28;
      d[i * 4 + 1] = 40;
      d[i * 4 + 2] = 22;
    }
  g.putImageData(img, 0, 0);
}

// ---------------- Game state ----------------
let selectedProfessions = [],
  player = null,
  running = false,
  chosenLook = null,
  chosenSex = "m";
const HOTBAR = 10,
  POCKETS = 6,
  MAXBAG = 42,
  SLOTS = HOTBAR + MAXBAG; // 0-9 hotbar, then pockets + backpack slots
const PACK_SLOTS = { pack_small: 8, pack_hiking: 16, pack_mil: 24, pack_tac: 30 },
  VEST_SLOTS = { tac_vest: 6 };
function bagCap() {
  const e = player && player.equip;
  if (!e) return POCKETS;
  return POCKETS + (PACK_SLOTS[e.back] || 0) + (VEST_SLOTS[e.body] || 0);
}
function invCap() {
  return HOTBAR + bagCap();
}
let inv = new Array(SLOTS).fill(null);
const BAG_FIRST = new Set([
  "scrap",
  "nails",
  "planks",
  "cloth",
  "ammo",
  "shells",
  "rifle_ammo",
  "ring",
  "necklace",
  "watch",
  "gold",
  "cash",
]);
let time = 17,
  day = 1,
  cam = { x: 0, y: 0 },
  search = null,
  target = null,
  lastTime = 0;
let raiders = [],
  particles = [],
  tracers = [],
  shake = 0,
  lastWave = 0,
  wanderSpawnT = 0,
  viewX = 0,
  viewY = 0,
  aimHintShown = false;
let mapOpen = false,
  mapZoom = 0,
  markers = [],
  mapView = null;
const keys = {};
function mod(k) {
  return player && player.mods[k] !== undefined ? player.mods[k] : 1;
}

// ---------------- Character creation ----------------
function initCreation() {
  initSpawnPicker();
  const box = document.getElementById("professions");
  box.innerHTML = "";
  for (const [id, p] of Object.entries(PROFESSIONS)) {
    const d = document.createElement("div");
    d.className = "prof";
    d.dataset.id = id;
    d.innerHTML = `<strong>${p.name}${p.soon ? "<em>soon</em>" : ""}</strong><span>${p.desc}</span>`;
    d.onclick = () => toggleProfession(id, d);
    box.appendChild(d);
  }
}
function rollLook() {
  chosenLook = randomLook(chosenSex);
  drawPreview();
}
function drawPreview() {
  const c = document.getElementById("preview");
  if (!c) return;
  const g = c.getContext("2d");
  g.clearRect(0, 0, c.width, c.height);
  ["down", "right", "up", "left"].forEach((f, k) => {
    g.fillStyle = "rgba(0,0,0,.35)";
    g.beginPath();
    g.ellipse(12 + k * 24, 33, 5, 2, 0, 0, 7);
    g.fill();
    drawHuman(g, 12 + k * 24, 33, {
      face: f,
      phase: 0,
      moving: false,
      look: chosenLook,
      weapon: "fists",
      wAng: 0,
    });
  });
  const L = chosenLook,
    skinNames = ["very fair", "fair", "light brown", "brown", "dark brown", "dark", "very dark"],
    hairNames = {
      "#17110e": "black",
      "#2e1e14": "dark brown",
      "#4a2e1a": "brown",
      "#6a4424": "chestnut",
      "#a8803a": "dark blonde",
      "#d8b860": "blonde",
      "#e8d090": "platinum blonde",
      "#8a3a1e": "red",
      "#8a8680": "grey",
    };
  const styleN = {
    short: "short hair",
    buzz: "buzz cut",
    bald: "bald",
    long: "long hair",
    ponytail: "long hair, ponytail",
    braid: "long braided hair",
  }[L.style];
  document.getElementById("look-desc").textContent =
    `${skinNames[SKINS.indexOf(L.skin)] || ""} skin · ${L.style === "bald" ? "bald" : (hairNames[L.hair] || "") + " " + styleN}${L.beard ? " · beard" : ""}`;
}
function setSex(sx) {
  chosenSex = sx;
  document.getElementById("sex-m").classList.toggle("on", sx === "m");
  document.getElementById("sex-f").classList.toggle("on", sx === "f");
  rollLook();
}
function toggleProfession(id, el) {
  const i = selectedProfessions.indexOf(id);
  if (i >= 0) {
    selectedProfessions.splice(i, 1);
    el.classList.remove("selected");
  } else {
    if (selectedProfessions.length >= 2) return;
    selectedProfessions.push(id);
    el.classList.add("selected");
  }
  document.getElementById("selected-count").textContent = `${selectedProfessions.length} / 2 selected`;
  document.getElementById("btn-start").disabled = selectedProfessions.length === 0;
}
// ---------------- Starting location ----------------
const FACTION_REGION = "Eagle's Nest"; // held by the Ridgeline Militia — never a starting place
let spawnChoice = null; // region name | 'random_town' | 'wild' | 'pt:x,y'
const KIND_LABEL = { city: "City", town: "Town", condo: "Gated community" };
function regionCenter(r) {
  if (r.poly) {
    let x = 0,
      y = 0;
    for (const [a, b] of r.poly) {
      x += a;
      y += b;
    }
    return [x / r.poly.length, y / r.poly.length];
  }
  return [r.x + r.w / 2, r.y + r.h / 2];
}
function initSpawnPicker() {
  const D = window.WORLD,
    sel = document.getElementById("spawn-sel");
  if (!sel) return;
  spawnChoice = spawnChoice || D.spawn;
  const grp = (label, items) => {
    const g = document.createElement("optgroup");
    g.label = label;
    for (const [v, t] of items) {
      const o = document.createElement("option");
      o.value = v;
      o.textContent = t;
      g.appendChild(o);
    }
    sel.appendChild(g);
  };
  sel.innerHTML = "";
  grp("Anywhere", [
    ["random_town", "🎲 Random town or city"],
    ["wild", "🌲 Wilderness (random spot)"],
  ]);
  for (const k of ["city", "town", "condo"])
    grp(
      { city: "Cities", town: "Towns", condo: "Gated communities" }[k],
      D.regions
        .filter((r) => r.kind === k && r.name !== FACTION_REGION)
        .map((r) => [r.name, r.name + (r.name === D.spawn ? " (classic start)" : "")]),
    );
  sel.onchange = () => {
    spawnChoice = sel.value;
    drawSpawnMap();
  };
  const cv = document.getElementById("spawn-map");
  cv.onpointerdown = (e) => {
    const r = cv.getBoundingClientRect(),
      wx = ((e.clientX - r.left) / r.width) * D.W,
      wy = ((e.clientY - r.top) / r.height) * D.H;
    let best = null,
      bd = 1e9;
    for (const rg of D.regions.filter(
      (r) => r.name !== FACTION_REGION && (r.kind === "city" || r.kind === "town" || r.kind === "condo"),
    )) {
      const [cx, cy] = regionCenter(rg);
      const inside = wx >= rg.x && wx < rg.x + rg.w && wy >= rg.y && wy < rg.y + rg.h;
      const d = inside ? 0 : Math.hypot(cx - wx, cy - wy);
      if (d < bd) {
        bd = d;
        best = rg;
      }
    }
    if (best && bd < 45) {
      spawnChoice = best.name;
    } else if (pointOnLand(wx, wy)) spawnChoice = `pt:${Math.round(wx)},${Math.round(wy)}`;
    else return;
    drawSpawnMap();
  };
  drawSpawnMap();
}
function pointOnLand(x, y) {
  const P = window.WORLD.coast;
  if (!P) return true;
  for (const PP of window.WORLD.coastExtra || []) {
    let c = false;
    for (let a = 0, b = PP.length - 1; a < PP.length; b = a++) {
      const [x1, y1] = PP[a],
        [x2, y2] = PP[b];
      if (y1 > y !== y2 > y && x < x1 + ((y - y1) * (x2 - x1)) / (y2 - y1)) c = !c;
    }
    if (c) return true;
  }
  let c = false;
  for (let a = 0, b = P.length - 1; a < P.length; b = a++) {
    const [x1, y1] = P[a],
      [x2, y2] = P[b];
    if (y1 > y !== y2 > y && x < x1 + ((y - y1) * (x2 - x1)) / (y2 - y1)) c = !c;
  }
  return c;
}
let spawnBase = null;
function drawSpawnMap() {
  const D = window.WORLD,
    cv = document.getElementById("spawn-map");
  if (!cv) return;
  const g = cv.getContext("2d"),
    sx = cv.width / D.W,
    sy = cv.height / D.H;
  if (!spawnBase) {
    spawnBase = document.createElement("canvas");
    spawnBase.width = cv.width;
    spawnBase.height = cv.height;
    const b = spawnBase.getContext("2d");
    b.fillStyle = "#14222e";
    b.fillRect(0, 0, cv.width, cv.height);
    if (D.coast) {
      b.fillStyle = "#3a4529";
      for (const PP of [D.coast, ...(D.coastExtra || [])]) {
        b.beginPath();
        PP.forEach(([x, y], k) => (k ? b.lineTo(x * sx, y * sy) : b.moveTo(x * sx, y * sy)));
        b.closePath();
        b.fill();
      }
    }
    b.fillStyle = "#26331c";
    for (const f of D.forests) {
      b.beginPath();
      b.ellipse(f.x * sx, f.y * sy, f.rx * sx, f.ry * sy, 0, 0, 7);
      b.fill();
    }
    b.fillStyle = "#2a4a66";
    for (const l of D.lakes) {
      b.beginPath();
      b.ellipse(l.x * sx, l.y * sy, l.rx * sx, l.ry * sy, 0, 0, 7);
      b.fill();
    }
    b.strokeStyle = "#2a4a66";
    b.lineWidth = Math.max(1, D.river.w * sx);
    b.beginPath();
    D.river.pts.forEach(([x, y], k) => (k ? b.lineTo(x * sx, y * sy) : b.moveTo(x * sx, y * sy)));
    b.stroke();
    for (const r of D.regions) {
      b.fillStyle =
        r.kind === "city"
          ? "rgba(170,160,145,.55)"
          : r.kind === "town"
            ? "rgba(150,135,110,.5)"
            : "rgba(232,192,112,.75)";
      if (r.poly) {
        b.beginPath();
        r.poly.forEach(([x, y], k) => (k ? b.lineTo(x * sx, y * sy) : b.moveTo(x * sx, y * sy)));
        b.closePath();
        b.fill();
      } else b.fillRect(r.x * sx, r.y * sy, Math.max(2, r.w * sx), Math.max(2, r.h * sy));
    }
    b.fillStyle = "rgba(90,90,90,.7)";
    for (const r of D.roads)
      if (r.k !== "street" || r.w > 3 || r.h > 3)
        b.fillRect(r.x * sx, r.y * sy, Math.max(0.6, r.w * sx), Math.max(0.6, r.h * sy));
  }
  g.drawImage(spawnBase, 0, 0);
  const sel = document.getElementById("spawn-sel"),
    desc = document.getElementById("spawn-desc");
  let px = null,
    py = null,
    text = "";
  if (spawnChoice === "random_town") {
    text = "A random town or city — you won't know where until you wake up.";
    sel.value = "random_town";
  } else if (spawnChoice === "wild") {
    text = "Somewhere out in the countryside, far from any town. Quiet, but supplies are scarce.";
    sel.value = "wild";
  } else if (spawnChoice.startsWith("pt:")) {
    [px, py] = spawnChoice.slice(3).split(",").map(Number);
    text = "Out in the wild, at the spot you picked on the map.";
    if (![...sel.options].some((o) => o.value === spawnChoice)) {
      const o = document.createElement("option");
      o.value = spawnChoice;
      o.textContent = "📍 Picked on the map";
      sel.querySelector("optgroup").appendChild(o);
    }
    sel.value = spawnChoice;
  } else {
    const r = D.regions.find((r) => r.name === spawnChoice);
    if (r) {
      [px, py] = regionCenter(r);
      text =
        `${KIND_LABEL[r.kind] || "Place"}. ` +
        (r.kind === "city"
          ? "Lots of loot — and lots of raiders."
          : r.kind === "town"
            ? "A balance of supplies and danger."
            : "Walled and gated. Rich houses, few ways in.");
    }
    sel.value = spawnChoice;
  }
  if (px !== null) {
    const x = px * sx,
      y = py * sy;
    g.strokeStyle = "#ffd25a";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, 7, 0, 7);
    g.stroke();
    g.fillStyle = "#ff4a3a";
    g.fillRect(x - 2, y - 2, 4, 4);
  }
  desc.textContent = text + " Tap the map to choose a place.";
}
function findSpawn() {
  let ch = spawnChoice || SW.spawn,
    label = null;
  const free = (x, y) => inB(x, y) && !objGrid[idx(x, y)] && !solidTile(x, y) && map[idx(x, y)] !== TL.PIER;
  if (ch === "random_town") {
    const rs = regions.filter((r) => r.kind === "city" || r.kind === "town");
    ch = rs[Math.floor(Math.random() * rs.length)].name;
  }
  if (ch === "wild" || ch.startsWith("pt:")) {
    const natural = (t) => t === TL.GRASS || t === TL.FOREST || t === TL.FIELD || t === TL.DIRT;
    if (ch.startsWith("pt:")) {
      const [x0, y0] = ch.slice(3).split(",").map(Number);
      for (let r = 0; r < 40; r++)
        for (let a = 0; a < Math.max(1, r * 6); a++) {
          const x = Math.round(x0 + Math.cos((a / (r * 6 || 1)) * Math.PI * 2) * r),
            y = Math.round(y0 + Math.sin((a / (r * 6 || 1)) * Math.PI * 2) * r);
          if (free(x, y) && bld[idx(x, y)] < 0) return [x, y, "the wilderness"];
        }
    }
    for (let k = 0; k < 4000; k++) {
      const x = 10 + Math.floor(Math.random() * (W - 20)),
        y = 10 + Math.floor(Math.random() * (H - 20)),
        i = idx(x, y);
      if (!natural(map[i]) || regionId[i] !== 255 || !free(x, y)) continue;
      if (
        regions.some((r) => {
          const [cx, cy] = regionCenter(r);
          return Math.hypot(cx - x, cy - y) < 70;
        })
      )
        continue;
      if (typeof milBaseNear === "function" && milBaseNear(x, y, 40)) continue;
      return [x, y, "the wilderness"];
    }
    ch = SW.spawn;
  }
  const r = regions.find((r) => r.name === ch) || regions.find((r) => r.name === SW.spawn) || regions[0];
  label = r.name;
  const [cx, cy] = regionCenter(r);
  let best = null,
    bd = 1e9,
    alt = null,
    ad = 1e9;
  for (let y = r.y; y < r.y + r.h; y++)
    for (let x = r.x; x < r.x + r.w; x++) {
      const i = idx(x, y);
      if (!free(x, y)) continue;
      const d = Math.hypot(x - cx, y - cy);
      if (map[i] === TL.WALK) {
        if (d < bd) {
          bd = d;
          best = [x, y];
        }
      } else if (bld[i] < 0 && d < ad) {
        ad = d;
        alt = [x, y];
      }
    }
  const p = best || alt || [Math.floor(cx), Math.floor(cy)];
  return [p[0], p[1], label];
}
let worldBuilt = false;
function makePlayer(name, mods, x, y) {
  markers = [];
  player = {
    name,
    professions: [...selectedProfessions],
    mods,
    x,
    y,
    face: "down",
    phase: 0,
    moving: false,
    health: 85,
    maxHealth: 100,
    maxStamina: 100 * (mods.maxStamina || 1),
    stamina: 0,
    hunger: 70,
    thirst: 75,
    sick: 0,
    painkill: 0,
    inVeh: null,
    ...freshBody(),
    speed: 46 * (mods.speed || 1),
    exhausted: false,
    lanternOn: false,
    matchT: 0,
    weapon: "knife",
    atkCd: 0,
    swing: null,
    aimAng: Math.PI / 2,
    hurtT: 0,
    flashT: 0,
    cause: "starved",
    kills: 0,
    inB: -1,
    look: chosenLook || randomLook(),
    equip: { head: null, body: null, back: null, coat: null, eyes: null },
  };
  player.stamina = player.maxStamina;
  inv = new Array(SLOTS).fill(null);
  search = null;
  buildMode = false;
  document.body.classList.remove("building");
  raiders = [];
  particles = [];
  tracers = [];
  shake = 0;
  wanderSpawnT = 0;
  animals = [];
  driving = null;
  campObjs = objs ? objs.filter((o) => o.type === "campfire" || o.type === "collector") : [];
}
function startGame() {
  buildWorld();
  gameDiff = chosenDiff;
  resetLife();
  if (!chosenLook) chosenLook = randomLook(chosenSex);
  const name = document.getElementById("char-name").value.trim() || "Survivor";
  const mods = {};
  for (const id of selectedProfessions)
    for (const [k, v] of Object.entries(PROFESSIONS[id].bonuses)) mods[k] = (mods[k] || 1) * v;
  const [sx, sy, place] = findSpawn();
  makePlayer(name, mods, sx * T + 8, sy * T + 12);
  time = 17;
  day = 4;
  lastWave = 0;
  player.stats.start = 4;
  lastDay = 4;
  player.equip.back = "pack_small";
  addItem("knife", 1);
  addItem("beans", 1);
  addItem("water", 2);
  addItem("matches", 3);
  addItem("bandage", 1);
  addItem("planks", 4);
  addItem("nails", 6);
  if (selectedProfessions.includes("engineer")) {
    addItem("planks", 8);
    addItem("nails", 10);
    addItem("scrap", 8);
  }
  if (selectedProfessions.includes("medic")) addItem("bandage", 2);
  if (selectedProfessions.includes("police")) {
    addItem("pistol", 1);
    addItem("ammo", 10);
    player.weapon = "pistol";
  }
  setTimeout(
    () =>
      tip(
        "start",
        isTouch
          ? "Drag the left side of the screen to walk. Stand next to furniture and press USE to search it. BAG opens your inventory."
          : "WASD to walk, Shift to run. Stand next to furniture and press E to search it. I opens your bag, M the map.",
      ),
    2500,
  );
  enterGame(
    `Day 4 after the flare. ${place === "the wilderness" ? "Somewhere in the wilderness" : place}, ${name}. The shelves are still full — for now. M map · I bag · B build · C craft · Esc menu.`,
  );
}
function enterGame(msg) {
  for (let i = 0; i < 3; i++) spawnRaider(22, 45);
  document.body.classList.add("playing");
  cam.x = player.x;
  cam.y = player.y;
  document.getElementById("who").innerHTML =
    `${escapeHtml(player.name)}<small>${player.professions.map((p) => PROFESSIONS[p].name).join(" · ")}</small>`;
  if (window.hideIntroScreens) hideIntroScreens();
  else document.getElementById("screen-create").style.display = "none";
  document.getElementById("dead").style.display = "none";
  document.getElementById("hud").style.display = "block";
  renderHotbar();
  const wasRunning = running;
  running = true;
  lastTime = performance.now();
  toast(msg);
  setSaveStatus("Not saved yet this session.");
  if (!wasRunning) requestAnimationFrame(loop);
}

// ---------------- Inventory ----------------
function addItem(id, qty, props) {
  const st = ITEMS[id].stack;
  for (let k = 0; k < invCap(); k++) {
    const s = inv[k];
    if (s && s.id === id && s.qty < st) {
      const m = Math.min(qty, st - s.qty);
      s.qty += m;
      qty -= m;
      if (!qty) break;
    }
  }
  const cap = invCap();
  const order = BAG_FIRST.has(id)
    ? [...Array(cap - HOTBAR).keys()].map((k) => k + HOTBAR).concat([...Array(HOTBAR).keys()])
    : [...Array(cap).keys()];
  for (const i of order) {
    if (qty <= 0) break;
    if (!inv[i]) {
      const m = Math.min(qty, st);
      inv[i] = { ...(props || {}), id, qty: m };
      qty -= m;
    }
  }
  renderHotbar();
  if (invOpen) renderInvPanel();
  return qty;
}
function itemProps(s) {
  const o = {};
  if (s.att) o.att = { ...s.att };
  if (s.c !== undefined) o.c = s.c;
  if (s.age !== undefined) o.age = s.age;
  return o;
}
function hasItem(id) {
  return inv.some((s) => s && s.id === id);
}
function countItem(id) {
  return inv.reduce((a, s) => a + (s && s.id === id ? s.qty : 0), 0);
}
function takeItem(id, n = 1) {
  for (let i = 0; i < inv.length && n > 0; i++) {
    const s = inv[i];
    if (s && s.id === id) {
      const m = Math.min(n, s.qty);
      s.qty -= m;
      n -= m;
      if (!s.qty) inv[i] = null;
    }
  }
  renderHotbar();
}
function useSlot(i) {
  if (!running) return;
  const s = inv[i];
  if (!s) return;
  if (ITEMS[s.id].wear) {
    wearSlot(i);
    return;
  }
  if (ITEMS[s.id].weapon) {
    quick20.list()[quick20.kind(s.id)]=s.id;
    player.weapon = player.weapon === s.id ? "fists" : s.id;
    toast(player.weapon === "fists" ? "Weapon put away. Fists only." : `Equipped: ${ITEMS[s.id].name}`);
    renderHotbar();
    return;
  }
  const r = ITEMS[s.id].use();
  if (r.msg) toast(r.msg);
  if (r.consume) {
    s.qty--;
    if (s.qty <= 0) inv[i] = null;
  }
  if (!hasItem("lantern")) player.lanternOn = false;
  renderHotbar();
  if (invOpen) renderInvPanel();
}
function wearSlot(i) {
  const s = inv[i],
    slot = ITEMS[s.id].wear,
    old = player.equip[slot];
  player.equip[slot] = s.id;
  inv[i] = old ? { id: old, qty: 1 } : null;
  if (slot === "back" || (slot === "body" && (VEST_SLOTS[s.id] || VEST_SLOTS[old]))) {
    fitToCapacity();
    toast(`Wearing ${ITEMS[s.id].name}: ${bagCap()} bag slots.`);
  } else toast(`Wearing ${ITEMS[s.id].name}. Armour now ${Math.round(armorOf(player.equip) * 100)}%.`);
  renderHotbar();
  if (invOpen) renderInvPanel();
}
function unwear(slot) {
  const id = player.equip[slot];
  if (!id) return;
  if (slot === "back" || VEST_SLOTS[id]) {
    player.equip[slot] = null;
    const n = fitToCapacity([{ id, qty: 1 }]);
    toast(`Took off ${ITEMS[id].name}.${n ? " Some things didn't fit and were dropped on the ground." : ""}`);
    renderHotbar();
    if (invOpen) renderInvPanel();
    return;
  }
  if (addItem(id, 1)) {
    toast("No room in your bags.");
    return;
  }
  player.equip[slot] = null;
  toast(`Took off ${ITEMS[id].name}.`);
  renderHotbar();
  if (invOpen) renderInvPanel();
}
// after the backpack changes: pull items from locked slots into free ones, drop what's left on the ground
function fitToCapacity(extra = []) {
  const cap = invCap(),
    over = [...extra];
  for (let i = cap; i < inv.length; i++)
    if (inv[i]) {
      over.push(inv[i]);
      inv[i] = null;
    }
  const left = [];
  for (const s of over) {
    const r = addItem(s.id, s.qty, itemProps(s));
    if (r) left.push({ ...s, qty: r });
  }
  if (left.length) dropToGround(left);
  if (player.weapon !== "fists" && !hasItem(player.weapon)) player.weapon = "fists";
  return left.length;
}
function dropSlot(i) {
  if (!running || !inv[i]) return;
  const s = inv[i];
  inv[i] = null;
  if (player.weapon === s.id && !hasItem(s.id)) player.weapon = "fists";
  dropToGround([s]);
  toast(`Dropped ${ITEMS[s.id].name}${s.qty > 1 ? " ×" + s.qty : ""} on the ground.`);
  renderHotbar();
  if (invOpen) renderInvPanel();
}
// ---------------- Ground piles (dropped items stay in the world) ----------------
function groundOk(x, y) {
  if (!inB(x, y)) return false;
  const i = idx(x, y),
    t = map[i];
  if (objGrid[i] || doors.has(i)) return false;
  return !(t === TL.WALL || t === TL.WINDOW || t === TL.FENCE || t === TL.WATER || t === TL.SEA);
}
function dropToGround(items) {
  if (!items.length) return null;
  const tx = Math.floor(player.x / T),
    ty = Math.floor((player.y - 3) / T);
  let pile = null;
  for (let r = 0; r <= 1 && !pile; r++)
    for (let dy = -r; dy <= r && !pile; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const o = inB(tx + dx, ty + dy) && objGrid[idx(tx + dx, ty + dy)];
        if (o && o.type === "pile") {
          pile = o;
          break;
        }
      }
  if (!pile) {
    let spot = null;
    for (let r = 0; r <= 4 && !spot; r++)
      for (let dy = -r; dy <= r && !spot; dy++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          if (groundOk(tx + dx, ty + dy)) {
            spot = [tx + dx, ty + dy];
            break;
          }
        }
    if (!spot) return null;
    pile = placeObject("pile", spot[0], spot[1], {});
  }
  for (const s of items) {
    let q = s.qty;
    const st = ITEMS[s.id].stack;
    for (const d of pile.store)
      if (q > 0 && d && d.id === s.id && d.qty < st) {
        const m = Math.min(q, st - d.qty);
        d.qty += m;
        q -= m;
      }
    while (q > 0) {
      let k = pile.store.indexOf(null);
      if (k < 0) {
        pile.store.push(null);
        k = pile.store.length - 1;
      }
      const m = Math.min(q, st);
      pile.store[k] = { ...s, qty: m };
      q -= m;
    }
  }
  return pile;
}
function cleanupPile(o) {
  if (o && (o.type === "pile" || o.type === "pcorpse") && !o.store.some(Boolean)) {
    removeObj(o);
    if (o.type === "pcorpse") {
      markers = markers.filter(
        (m) => !(m.corpse && Math.hypot(m.x - (o.x * T + 8), m.y - (o.y * T + 8)) < 2 * T),
      );
      toast("You got everything back.");
    }
  }
}
const quick20=(()=>{
 const food=new Set('beans chips soda water dirty_water bandage splint pills firstaid meat_raw meat_cooked fish_raw fish_cooked berries vitamins charcoal rotten antibiotics iodine serum'.split(' '));
 const kind=id=>ITEMS[id]?.weapon?(WEAPONS[id]?.ranged?0:1):food.has(id)?2:-1;
 const defaults=[null,null,'bandage','firstaid','pills','water','beans','antibiotics',null,null];
 function list(){
   if(!player)return defaults;
   if(!Array.isArray(player.quick20)||player.quick20.length!==10)
    player.quick20=defaults.slice();
   const a=player.quick20;
   for(let n=0;n<10;n++){
    if(kind(a[n])!==Math.min(n,2))a[n]=null;
    if(n<2 && !a[n])a[n]=kind(player.weapon)===n?player.weapon:inv.find(s=>s&&kind(s.id)===n)?.id||null;
   }
   return a
 }
 function assign(i,n){
   const id=inv[i]?.id;
   if(!id||kind(id)!==Math.min(n,2)){toast(['Ranged weapons only','Melee weapons only','Consumables only'][Math.min(n,2)]);return}
   const a=list(),prev=a.indexOf(id);
   if(prev>=0)a[prev]=a[n];
   a[n]=id; invSel=null;renderHotbar();renderInvPanel()
 }
 function use(n){
   if(!running||paused()||buildMode)return;
   const id=list()[n],i=inv.findIndex(s=>s&&s.id===id);
   if(i<0){toast(id?ITEMS[id].name+' · out of stock':'Assign a shortcut in the bag');return}
   useSlot(i)
 }
 function bind(d,i){
   d.draggable=true;
   d.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain','quick20-'+i);e.dataTransfer.effectAllowed='copy'})
 }
 function panel(){
   const row=document.getElementById('quick20');row.replaceChildren();
   list().forEach((id,n)=>{
    const b=document.createElement('button');
    b.className='slot';b.title=id?ITEMS[id].name:'Assign item';
    b.innerHTML='<span class="k">'+(n+1)%10+'</span>'+(id?'<img src="'+ICONS[id]+'" alt="" style="opacity:'+(hasItem(id)?1:.35)+'">':'+');
    b.onclick=()=>{if(invSel?.k==='inv')assign(invSel.i,n);else toast('Select an item in your bag first')};
    b.ondragover=e=>e.preventDefault();
    b.ondrop=e=>{e.preventDefault();const m=/^quick20-(\d+)$/.exec(e.dataTransfer.getData('text/plain'));if(m)assign(+m[1],n)};
    b.oncontextmenu=e=>{e.preventDefault();if(n>=2){list()[n]=null;renderHotbar();panel()}};
    row.append(b)
   })
 }
 let last=-Infinity;
 document.getElementById('game').addEventListener('wheel',e=>{
   if(!running||paused()||mapOpen||buildMode||driving||e.ctrlKey||!e.deltaY)return;
   e.preventDefault();if(performance.now()-last<250)return;last=performance.now();
   const a=list(),n=kind(player.weapon)===0?1:0;
   if(a[n]&&hasItem(a[n]))use(n);
   else if(kind(player.weapon)<0)use(1-n)
 },{passive:false});
 return {list,assign,use,bind,panel,kind}
})();

function renderHotbar() {
  const hb = document.getElementById("hotbar");
  hb.innerHTML = "";
  if (buildMode) {
    renderBuildBar(hb);
    return;
  }
  inv.slice(0, HOTBAR).forEach((s, i) => {
    const d = document.createElement("div");
    d.className = "slot";
    d.title = s
      ? ITEMS[s.id].name + (ITEMS[s.id].value ? ` ($${ITEMS[s.id].value})` : "") + " — right-click to drop"
      : "";
    if (s && s.id === "lantern" && player && player.lanternOn) d.classList.add("lit");
    if (s && player && s.id === player.weapon) d.classList.add("eq");
    d.innerHTML =
      `<span class="k">${(i + 1) % 10}</span>` +
      (s
        ? `<img src="${ICONS[s.id]}" alt=""><span class="q">${s.qty > 1 ? s.qty : ""}</span>${condBar(s)}${attBadge(s)}`
        : "");
    d.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      if (e.button === 2) dropSlot(i);
      else useSlot(i);
    });
    d.addEventListener("contextmenu", (e) => e.preventDefault());
    hb.appendChild(d);
  });
}

// ---------------- Toasts ----------------
function toast(text) {
  const box = document.getElementById("toasts");
  const d = document.createElement("div");
  d.className = "toast";
  d.textContent = text;
  box.appendChild(d);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => {
    d.style.opacity = 0;
    setTimeout(() => d.remove(), 500);
  }, 3400);
}

// ---------------- Collision & interaction ----------------
function solidTile(tx, ty) {
  if (!inB(tx, ty)) return true;
  const i = idx(tx, ty),
    t = map[i];
  if (t === TL.WALL || t === TL.WINDOW || (t === TL.FENCE && !piso62(i)) || t === TL.WATER || t === TL.SEA) return true;
  const d = doors.get(i);
  if (d && !d.open) return true;
  const o = objGrid[i];
  if (o && o.solid) return true;
  return false;
}
function boxFree(x, y, ignoreVeh) {
  const x0 = Math.floor((x - 4) / T),
    x1 = Math.floor((x + 3) / T),
    y0 = Math.floor((y - 5) / T),
    y1 = Math.floor((y - 1) / T);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (solidTile(tx, ty)) return false;
  if (!ignoreVeh)
    for (const v of vehicles) {
      if (v === driving) continue;
      if(v.kind==="boat" && under06(x,y-3)) continue;
      const K = VEH_KINDS[v.kind];
      if (Math.abs(v.x - x) > 40 || Math.abs(v.y - y) > 40) continue;
      const [fx, fy] = vdir(v.ang),
        dx = x - v.x,
        dy = y - 3 - v.y;
      if (Math.abs(dx * fx + dy * fy) < K.h / 2 + 1 && Math.abs(-dx * fy + dy * fx) < K.w / 2 + 2)
        return false;
    }
  return true;
}
const FACE = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
function findTarget() {
  const [fx, fy] = FACE[player.face];
  const ix = player.x + fx * 11,
    iy = player.y - 3 + fy * 11;
  let best = null,
    bd = 1e9;
  const cx = Math.floor(ix / T),
    cy = Math.floor(iy / T);
  for (let ty = cy - 1; ty <= cy + 1; ty++)
    for (let tx = cx - 1; tx <= cx + 1; tx++) {
      if (!inB(tx, ty)) continue;
      const i = idx(tx, ty);
      const o = objGrid[i];
      const cand = doors.get(i)
        ? { kind: "door", ref: doors.get(i) }
        : o && (o.container || ACT_TYPES.has(o.type))
          ? { kind: o.container ? "obj" : "act", ref: o }
          : null;
      if (!cand) continue;
      const d = Math.hypot(tx * T + 8 - ix, ty * T + 8 - iy);
      if (d < 14 && d < bd) {
        bd = d;
        best = cand;
      }
    }
  return best;
}
function interact() {
  if (!running) return;
  if (driving) {
    exitVehicle();
    return;
  }
  if (player.onTower) {
    const o = player.onTower;
    player.onTower = null;
    player.x = o.x * T + 8;
    player.y = (o.y + 2) * T + 12;
    if (!boxFree(player.x, player.y)) player.y += T;
    toast("You climb down.");
    return;
  }
  if (search) {
    search = null;
    return;
  }
  {
    const n = npcNear();
    if (n && !findTarget()) {
      talkTo(n);
      return;
    }
  }
  const t = findTarget();
  if (!t) {
    const v = vehNear();
    if (v) {
      openActions(VEH_KINDS[v.kind].name, vehicleActions(v));
      return;
    }
    const w = waterNear(1.4);
    if (w) {
      if (w.sea) {
        toast("Salt water. Drinking it would only make it worse.");
        return;
      }
      if (player.thirst > 97) {
        toast("Not thirsty.");
        return;
      }
      drink(25, w.pool, "You drink from the " + (w.pool ? "pool" : "water") + " with cupped hands.");
      return;
    }
    return;
  }
  if (t.kind === "door") {
    const d = t.ref;
    if (d.open) {
      const x0 = d.x * T,
        y0 = d.y * T;
      if (player.x + 4 > x0 && player.x - 4 < x0 + T && player.y > y0 && player.y - 5 < y0 + T) {
        toast("Step out of the doorway first.");
        return;
      }
    }
    if (!tryLockedDoor(d)) return;
    d.open = !d.open;
    window.SFX && SFX.door(d.open, d.x * T + 8, d.y * T + 8);
  } else if (t.kind === "act") {
    useDevice(t.ref);
  } else {
    const o = t.ref;
    if (o.searched && storableObj(o)) {
      openWorldStore(o);
      return;
    }
    if (o.searched) {
      toast(`${OBJ_NAMES[o.type] || "Container"}: already searched.`);
      return;
    }
    if (o.type === "carcass") {
      if (!hasBlade()) {
        toast("You need a knife or an axe to butcher it.");
        return;
      }
      search = { obj: o, t: 0, dur: 3, butcher: true };
      return;
    }
    search = { obj: o, t: 0, dur: 1.8 / mod("searchSpeed") };
    window.SFX && SFX.rustle();
  }
}
function finishSearch(o) {
  if (search && search.scrap) return; // handled elsewhere
  if (o.type === "car" && !o.siphoned && hasItem("gascan_e")) {
    o.siphoned = true;
    if (Math.random() < 0.6) {
      takeItem("gascan_e", 1);
      addItem("gascan", 1);
      toast("You siphon fuel into the gas can.");
    } else toast("The tank is bone dry.");
  }
  o.searched = true;
  o.sday = day;
  if (player.stats) player.stats.searched++;
  const L = LOOT[o.container] || LOOT.cabinet,
    found = [];
  const roll = () => {
    const tot = L.table.reduce((a, b) => a + b[1], 0);
    let r = Math.random() * tot;
    for (const [id, w] of L.table) {
      if ((r -= w) < 0) return id;
    }
    return L.table[0][0];
  };
  // loot amount option (10%–300%): scales the chance per roll, then adds extra rolls past ~95%
  const lm = Math.max(0.1, (OPTS.loot || 100) / 100),
    base = (L.chance || 0.55) * mod("lootChance");
  const pr = Math.min(0.95, base * lm),
    exp = L.rolls * base * lm,
    rolls = lm > 1 ? Math.floor(exp / pr) + (Math.random() < (exp / pr) % 1 ? 1 : 0) : L.rolls;
  for (let i = 0; i < rolls; i++) if (Math.random() < pr) found.push(roll());
  if (mod("lootQuality") > 1 && Math.random() < 0.25) found.push(roll());
  if (o.drop && Math.random() < 0.45) found.push(o.drop);
  if (o.gear) for (const gid of o.gear) if (Math.random() < 0.7) found.push(gid);
  const nm = OBJ_NAMES[o.type] || "Container";
  if (!found.length) {
    if(!window.lootPanel25)toast(`${nm}: nothing useful.`);
    return;
  }
  const got = {};
  for (const id of found) {
    let q = 1;
    if (["scrap", "nails", "planks"].includes(id)) q = 1 + Math.floor(Math.random() * 3 * mod("lootQuality"));
    if (["ammo", "shells", "rifle_ammo", "ammo_357", "bolts"].includes(id))
      q = 2 + Math.floor(Math.random() * 5 * mod("lootQuality"));
    if (["ammo_762", "ammo_556"].includes(id)) q = 3 + Math.floor(Math.random() * 8 * mod("lootQuality"));
    if (id === "ammo_50") q = 2 + Math.floor(Math.random() * 3);
    if (id === "cash") q = 10 + Math.floor(Math.random() * 90 * mod("lootQuality"));
    got[id] = (got[id] || 0) + q;
  }
  const parts = [],
    lost = [];
  for (const [id, q] of Object.entries(got)) {
    const left = addItem(id, q, lootProps(id));
    if (player.stats) player.stats.found += q - left;
    if (left < q) parts.push(`${ITEMS[id].name}${q - left > 1 ? " ×" + (q - left) : ""}`);
    if (left) lost.push({ id, qty: left });
  }
  if (parts.length) {
    if(!window.lootPanel25)toast(`Found: ${parts.join(", ")}`);
    window.SFX && SFX.pickup();
  }
  if (lost.length) {
    dropToGround(lost.map((l) => ({ ...lootProps(l.id), ...l })));
    if(!window.lootPanel25)toast(
      `Bags full — ${lost.map((l) => ITEMS[l.id].name).join(", ")} left on the ground. A bigger backpack helps.`,
    );
  }
}

// ---------------- Combat helpers ----------------
function angDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}
function faceFromAng(a) {
  const c = Math.cos(a),
    s = Math.sin(a);
  return Math.abs(c) > Math.abs(s) ? (c > 0 ? "right" : "left") : s > 0 ? "down" : "up";
}
const FACE_ANG = { down: Math.PI / 2, up: -Math.PI / 2, left: Math.PI, right: 0 };
function blocksSight(tx, ty) {
  if (!inB(tx, ty)) return true;
  const i = idx(tx, ty);
  if (map[i] === TL.WALL) return true;
  const d = doors.get(i);
  return !!(d && !d.open);
}
function blocksBullet(tx, ty) {
  if (blocksSight(tx, ty)) return true;
  const i = idx(tx, ty);
  if (map[i] === TL.WINDOW || (map[i]===TL.FENCE && type23(i)==="sandbags" && !(atira62 && Math.hypot(tx*T+8-atira62.x,ty*T+8-atira62.y)<26))) return true;
  const o = objGrid[i];
  return !!(o && o.solid && o.type !== "tree" && o.type !== "body");
}
function los(x1, y1, x2, y2) {
  const L = Math.hypot(x2 - x1, y2 - y1),
    n = Math.ceil(L / 4);
  for (let i = 1; i < n; i++) {
    const x = x1 + ((x2 - x1) * i) / n,
      y = y1 + ((y2 - y1) * i) / n;
    if (blocksSight(Math.floor(x / T), Math.floor(y / T))) return false;
  }
  return true;
}
function blood(x, y, ang, n) {
  if (!OPTS.blood) return;
  for (let i = 0; i < n; i++) {
    const a = ang + (Math.random() - 0.5) * 1.4,
      s = 20 + Math.random() * 50;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 10,
      z: 6 + Math.random() * 4,
      vz: 10 + Math.random() * 20,
      life: 0.6,
      col: Math.random() < 0.5 ? "#7a1712" : "#5a100c",
    });
  }
}
function slide(e, dx, dy) {
  const f62 = chao62(e);
  if (f62 !== 1) {
    dx *= f62;
    dy *= f62;
  }
  const nx = e.x + dx;
  if (boxFree(nx, e.y)) e.x = nx;
  const ny = e.y + dy;
  if (boxFree(e.x, ny)) e.y = ny;
}
function visibleChunks(margin = 1) {
  const out = [];
  const c0x = Math.max(0, Math.floor(viewX / T / CH) - margin),
    c1x = Math.min(NCX - 1, Math.floor((viewX + buf.width) / T / CH) + margin);
  const c0y = Math.max(0, Math.floor(viewY / T / CH) - margin),
    c1y = Math.min(NCY - 1, Math.floor((viewY + buf.height) / T / CH) + margin);
  for (let y = c0y; y <= c1y; y++) for (let x = c0x; x <= c1x; x++) out.push(y * NCX + x);
  return out;
}
function playerLit() {
  if (player.lanternOn && hasItem("lantern")) return true;
  if (player.matchT > 0 || player.flashT > 0 || gunLightOn()) return true;
  if (player.inB >= 0 && (poweredB.has(player.inB)||(typeof blackridge52!=="undefined"&&blackridge52.buildingPowered(buildings[player.inB])))) return true;
  const ci = cidx(Math.floor(player.x / T), Math.floor(player.y / T));
  for (const o of chunkObjs[ci] || [])
    if (o.light && Math.hypot(o.x * T + 8 - player.x, o.y * T + 8 - player.y) < 70) return true;
  return false;
}

// ---------------- Player attacks ----------------
function mouseWorld() {
  return { x: viewX + (mouse.x * dpr) / zoom, y: viewY + (mouse.y * dpr) / zoom };
}
function autoAimAngle() {
  const W_ = WEAPONS[player.weapon],
    reach = W_.ranged ? 11 * T : 3 * T;
  let best = null,
    bd = 1e9;
  for (const r of raiders.concat(
    animals,
    npcs.filter((n) => n.state === "hostile" && !n.dead),
  )) {
    const d = Math.hypot(r.x - player.x, r.y - player.y);
    if (d < reach && d < bd && los(player.x, player.y - 10, r.x, r.y - 10)) {
      bd = d;
      best = r;
    }
  }
  return best ? Math.atan2(best.y - 8 - (player.y - 10), best.x - player.x) : FACE_ANG[player.face];
}
function shootRay(a, range, dmg) {
  const ox = player.x + Math.cos(a) * 6,
    oy = player.y - 10 + Math.sin(a) * 4;
  let ex = ox,
    ey = oy,
    hit = null;
  atira62 = player; // sacos de areia encostados no atirador não seguram o próprio tiro
  for (let s = 0; s < range; s += 2) {
    ex = ox + Math.cos(a) * s;
    ey = oy + Math.sin(a) * s;
    if (blocksBullet(Math.floor(ex / T), Math.floor(ey / T))) {
      window.SFX?.impact29(ex,ey);
      break;
    }
    for (const r of raiders)
      if (Math.hypot(r.x - ex, r.y - 9 - ey) < 6) {
        hit = r;
        break;
      }
    if (!hit)
      for (const an of animals)
        if (Math.hypot(an.x - ex, an.y - 5 - ey) < ANIMALS[an.kind].w / 2 + 2) {
          hit = an;
          break;
        }
    if (!hit)
      for (const n of npcs)
        if (n.active && !n.dead && Math.hypot(n.x - ex, n.y - 9 - ey) < 6) {
          hit = n;
          break;
        }
    if (hit) break;
  }
  atira62 = null;
  tracers.push({ x1: ox, y1: oy, x2: ex, y2: ey, t: 0.07 });
  if (hit) {
    if (hit.kind && ANIMALS[hit.kind]) damageAnimal(hit, dmg * (0.85 + Math.random() * 0.3), a);
    else if (hit.role) damageNPC(hit, dmg * (0.85 + Math.random() * 0.3), a, player);
    else damageRaider(hit, dmg * (0.85 + Math.random() * 0.3), a, 5);
  }
}
// clique esquerdo ataca na hora, na direção do ponteiro. Botão direito: mira firme (tiro mais certeiro, passo lento).
// Sem mirar, o golpe não fere quem é amigo.
let ataqueRapido = false;
function ataqueDireto() {
  const m = mouseWorld();
  if (npcs.some((n) => n.active && !n.dead && n.state !== "hostile" && Math.hypot(n.x - m.x, n.y - 9 - m.y) < 11)) {
    if (!aimHintShown) {
      aimHintShown = true;
      toast("A friend. Press E to talk. To strike anyway, hold RIGHT mouse and click.");
    }
    return;
  }
  ataqueRapido = true;
  playerAttack(Math.atan2(m.y - (player.y - 10), m.x - player.x));
  ataqueRapido = false;
}
function playerAttack(ang) {
  if (!running || player.atkCd > 0) return;
  const Wp = WEAPONS[player.weapon];
  player.aimAng = ang;
  player.face = faceFromAng(ang);
  search = null;
  if (Wp.ranged) {
    if (!countItem(Wp.ammo)) {
      player.atkCd = 0.5;
      window.SFX && SFX.click();
      toast(`*click* — no ${ITEMS[Wp.ammo].name}.`);
      return;
    }
    takeItem(Wp.ammo, 1);
    window.SFX && SFX.gun(player.weapon, player.x, player.y, suppressed());
    player.atkCd = Wp.cd / mod("recoilControl");
    if (!suppressed()) player.flashT = 0.06;
    shake = Math.max(shake, Wp.pellets ? 4 : 2.5);
    const n = Wp.pellets || 1;
    const cm = condMul();
    wearWeapon(0.35);
    for (let k = 0; k < n; k++)
      shootRay(
        ang + ((Math.random() - 0.5) * 2 * Wp.spread * attSpreadMul() * (ataqueRapido ? 1.25 : 1)) / mod("accuracy") / armFactor(),
        Wp.range,
        Wp.dmg * cm * (suppressed() ? 0.92 : 1),
      );
    alertRaiders(player.x, player.y, Wp.noise * T * (suppressed() ? 0.25 : 1));
    animalAlert(player.x, player.y, Wp.noise * T * (suppressed() ? 0.4 : 1.5));
    return;
  }
  const tired = player.stamina < Wp.st;
  player.stamina = Math.max(0, player.stamina - Wp.st);
  player.atkCd = Wp.cd * (tired ? 1.4 : 1);
  player.swing = { t: 0, dur: 0.2, ang, arc: Wp.arc };
  window.SFX && SFX.swing();
  const dmg = Wp.dmg * mod("strength") * (tired ? 0.6 : 1) * armFactor() * condMul();
  if (player.weapon !== "fists") wearWeapon(0.5);
  let hitAny = false;
  for (const r of [...raiders]) {
    const dx = r.x - player.x,
      dy = r.y - 8 - (player.y - 10),
      d = Math.hypot(dx, dy);
    if (d < Wp.range + 6 && Math.abs(angDiff(Math.atan2(dy, dx), ang)) < Wp.arc / 2 + 0.25) {
      damageRaider(r, dmg * (0.85 + Math.random() * 0.3), ang, Wp.knock);
      hitAny = true;
    }
  }
  for (const n of npcs) {
    if (n.dead || !n.active) continue;
    const dx = n.x - player.x,
      dy = n.y - 8 - (player.y - 10),
      d = Math.hypot(dx, dy);
    if (d < Wp.range + 6 && Math.abs(angDiff(Math.atan2(dy, dx), ang)) < Wp.arc / 2 + 0.2) {
      damageNPC(n, dmg * (0.85 + Math.random() * 0.3), ang, player);
      hitAny = true;
    }
  }
  for (const an of [...animals]) {
    const dx = an.x - player.x,
      dy = an.y - 5 - (player.y - 10),
      d = Math.hypot(dx, dy);
    if (
      d < Wp.range + 6 + ANIMALS[an.kind].w / 3 &&
      Math.abs(angDiff(Math.atan2(dy, dx), ang)) < Wp.arc / 2 + 0.3
    ) {
      damageAnimal(an, dmg * (0.85 + Math.random() * 0.3), ang);
      hitAny = true;
    }
  }
  if (hitAny) shake = Math.max(shake, 1.5);
  alertRaiders(player.x, player.y, 3 * T);
}
function damageRaider(r, dmg, ang, knock, src) {
  window.SFX && SFX.hit(r.x, r.y);
  if (!raiders.includes(r)) return;
  const by = src || player;
  r.hp -= dmg * (1 - armorOf(r.equip));
  r.hurtT = 0.12;
  blood(r.x, r.y - 9, ang, 6);
  if (r.state !== "chase") {
    r.state = "chase";
    r.alertT = 0.8;
  }
  r.foe = by === player && driving ? null : by;
  r.lastX = by.x;
  r.lastY = by.y;
  r.seenT = 0;
  r.byPlayer = by === player;
  if (knock >= 7) {
    r.wind = 0;
    r.cd = Math.max(r.cd, 0.6);
  }
  slide(r, Math.cos(ang) * knock, Math.sin(ang) * knock);
  if (r.hp <= 0) killRaider(r, ang);
}
function killRaider(r, ang) {
  raiders.splice(raiders.indexOf(r), 1);
  if (r.byPlayer) player.kills++;
  if (r.camp >= 0) {
    const c = camps[r.camp];
    if (c && c.spawned && !raiders.some((o) => o.camp === c.id)) {
      c.left = 0;
      toast(`The ${c.name} is wiped out.`);
    }
  }
  blood(r.x, r.y - 6, ang, 14);
  let tx = Math.floor(r.x / T),
    ty = Math.floor((r.y - 3) / T);
  const free = (x, y) => inB(x, y) && walk[idx(x, y)] && !objGrid[idx(x, y)] && !doors.has(idx(x, y));
  if (!free(tx, ty)) {
    outer: for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        if (free(tx + dx, ty + dy)) {
          tx += dx;
          ty += dy;
          break outer;
        }
  }
  if (free(tx, ty))
    addObj({
      type: "body",
      x: tx,
      y: ty,
      solid: false,
      container: "body",
      drop: r.weapon,
      gear: [r.equip.head, r.equip.body].filter(Boolean),
      pal: r.look,
      dir: Math.cos(ang) >= 0 ? 1 : -1,
      sortY: ty * T + 1,
    });
  for (let i = 0; i < 10; i++)
    addDecal(
      r.x + (Math.random() - 0.5) * 14,
      r.y - 2 + (Math.random() - 0.5) * 8,
      Math.random() < 0.5 ? "#4a0f0b" : "#3a0c09",
      1 + ((Math.random() * 2) | 0),
    );
}

// ---------------- Raiders ----------------
const RAIDER_PALS_OLD = [
  {
    skin: "#b88a66",
    hair: "#1f1b18",
    jacket: "#3b3a32",
    jacketD: "#2c2b25",
    pants: "#2a2a2a",
    boot: "#151210",
    mask: "#7a2620",
  },
  {
    skin: "#8d6447",
    hair: "#2b2622",
    jacket: "#4a3b2c",
    jacketD: "#382c20",
    pants: "#32302c",
    boot: "#151210",
    mask: "#2d2d2d",
  },
  {
    skin: "#c49a78",
    hair: "#3a3530",
    jacket: "#38433a",
    jacketD: "#2a332c",
    pants: "#2b2f35",
    boot: "#151210",
    mask: "#7a2620",
  },
];
function spawnRaider(minD, maxD) {
  const ptx = Math.floor(player.x / T),
    pty = Math.floor(player.y / T);
  for (let a = 0; a < 200; a++) {
    const ang = Math.random() * Math.PI * 2,
      dist = minD + Math.random() * (maxD - minD);
    const tx = Math.round(ptx + Math.cos(ang) * dist),
      ty = Math.round(pty + Math.sin(ang) * dist);
    if (!inB(tx, ty)) continue;
    const i = idx(tx, ty);
    if (!walk[i] || bld[i] >= 0 || objGrid[i] || map[i] === TL.WATER || map[i] === TL.PIER) continue;
    const weapon = ["pipe", "knife", "bat", "crowbar"][Math.floor(Math.random() * 4)],
      hp = 40 + Math.random() * 25;
    raiders.push({
      x: tx * T + 8,
      y: ty * T + 12,
      hp,
      max: hp,
      face: "down",
      phase: 0,
      moving: false,
      state: "wander",
      wp: null,
      idle: Math.random() * 2,
      path: null,
      pathT: 0,
      seenT: 0,
      lastX: 0,
      lastY: 0,
      wind: 0,
      cd: 0,
      hurtT: 0,
      alertT: 0,
      swingT: 0,
      doorT: 0,
      aimAng: 0,
      weapon,
      speed: 34 + Math.random() * 10,
      look: raiderLook(),
      equip: {
        head: Math.random() < 0.18 ? rpick(["helmet_bike", "hardhat", "mil_helmet", "fire_helmet"]) : null,
        body: Math.random() < 0.12 ? rpick(["vest_light", "vest_light", "vest_heavy"]) : null,
      },
    });
    return true;
  }
  return false;
}
function alertRaiders(x, y, radius) {
  for (const r of raiders)
    if (Math.hypot(r.x - x, r.y - y) < radius && r.state !== "chase") {
      r.state = "search";
      r.lastX = x;
      r.lastY = y;
      r.seenT = 0;
      r.path = null;
    }
}
function raiderSees(r, d) {
  const dk = darkness(time);
  let range = (9 * (1 - dk) + 3.5 * dk) * T;
  if (dk > 0.3 && playerLit()) range = Math.max(range, 13 * T);
  if (d > range) return false;
  return los(r.x, r.y - 10, player.x, player.y - 10);
}
const BFS_R = 64,
  BFS_S = BFS_R * 2 + 1;
let bfsPrev,
  bfsSeen,
  bfsQ,
  bfsStamp = 0;
function bfs(sx, sy, gx, gy) {
  // breadth-first search inside a window around the start
  if (!bfsPrev) {
    bfsPrev = new Int32Array(BFS_S * BFS_S);
    bfsSeen = new Uint32Array(BFS_S * BFS_S);
    bfsQ = new Int32Array(BFS_S * BFS_S);
  }
  if (!inB(sx, sy) || !inB(gx, gy)) return null;
  if (Math.abs(sx - gx) > BFS_R - 1 || Math.abs(sy - gy) > BFS_R - 1) return null;
  const ox = sx - BFS_R,
    oy = sy - BFS_R,
    L = (x, y) => (y - oy) * BFS_S + (x - ox);
  const s = L(sx, sy),
    goal = L(gx, gy);
  if (s === goal) return [];
  bfsStamp++;
  bfsSeen[s] = bfsStamp;
  bfsPrev[s] = s;
  let h = 0,
    t = 0;
  bfsQ[t++] = s;
  let found = false;
  while (h < t && t < 14000) {
    const c = bfsQ[h++];
    if (c === goal) {
      found = true;
      break;
    }
    const cx = (c % BFS_S) + ox,
      cy = ((c / BFS_S) | 0) + oy;
    for (let k = 0; k < 4; k++) {
      const nx = cx + (k === 0 ? 1 : k === 1 ? -1 : 0),
        ny = cy + (k === 2 ? 1 : k === 3 ? -1 : 0);
      if (!inB(nx, ny) || nx < ox || ny < oy || nx >= ox + BFS_S || ny >= oy + BFS_S) continue;
      const n = L(nx, ny);
      if (bfsSeen[n] === bfsStamp || (!walk[idx(nx, ny)] && n !== goal)) continue;
      bfsSeen[n] = bfsStamp;
      bfsPrev[n] = c;
      bfsQ[t++] = n;
    }
  }
  if (!found && bfsSeen[goal] !== bfsStamp) return null;
  const path = [];
  for (let c = goal; c !== s; c = bfsPrev[c]) path.push({ x: (c % BFS_S) + ox, y: ((c / BFS_S) | 0) + oy });
  return path.reverse();
}
function moveRaiderTo(r, gx, gy, dt, spMul) {
  const rtx = Math.floor(r.x / T),
    rty = Math.floor((r.y - 3) / T);
  r.pathT -= dt;
  if (r.pathT <= 0 || !r.path) {
    r.path = bfs(rtx, rty, Math.floor(gx / T), Math.floor((gy - 3) / T));
    r.pathT = 0.4 + Math.random() * 0.2;
  }
  let tx = gx,
    ty = gy;
  if (r.path && r.path.length) {
    if (r.path[0].x === rtx && r.path[0].y === rty) r.path.shift();
    if (r.path.length) {
      tx = r.path[0].x * T + 8;
      ty = r.path[0].y * T + 12;
    }
  }
  const di = idx(Math.floor(tx / T), Math.floor((ty - 3) / T)),
    door = doors.get(di);
  if (door && !door.open && Math.hypot(tx - r.x, ty - r.y) < 24) {
    r.moving = false;
    r.face = faceFromAng(Math.atan2(ty - r.y, tx - r.x));
    r.doorT += dt;
    if (!door.safe && r.doorT > (door.code ? 10 : 1.4)*(door.reinforced?2:1)) {
      door.open = true;
      window.SFX?.cue29("break_in",tx,ty,29,.7);
      r.doorT = 0;
      if (door.code) {
        door.code = null;
        if (Math.hypot(r.x - player.x, r.y - player.y) < 25 * T)
          toast("Raiders smashed through a locked " + (door.gate ? "gate" : "door") + "!");
      } else if (Math.hypot(r.x - player.x, r.y - player.y) < 12 * T) toast("A raider forces a door open!");
    }
    return;
  }
  let vx = tx - r.x,
    vy = ty - r.y;
  const L = Math.hypot(vx, vy);
  if (L < 0.6) {
    r.moving = false;
    return;
  }
  vx /= L;
  vy /= L;
  const sp = Math.min(L, r.speed * spMul * dt);
  slide(r, vx * sp, vy * sp);
  r.moving = true;
  r.phase += dt * 9 * spMul;
  r.face = faceFromAng(Math.atan2(vy, vx));
}
function updateSpawns(dt) {
  if (time >= 21 && lastWave !== day) {
    lastWave = day;
    let n = Math.min(2 + day, 10 - raiders.length);
    for (let i = 0; i < n; i++) spawnRaider(20, 40);
    if (n > 0) toast("Voices in the dark. Raiders are out tonight.");
  }
  wanderSpawnT += dt;
  if (wanderSpawnT > 60) {
    wanderSpawnT = 0;
    if (raiders.length < 4) spawnRaider(25, 45);
  }
}

// =====================================================================
// POWER — very simple: devices within 10 tiles of each other (or in the
// same building) form a network. A running generator powers the whole
// network; otherwise batteries do, as long as they hold charge. Solar
// panels (outdoors) charge batteries by day. Every building that holds
// a device of a powered network is powered: lights, TV, fridge, PCs.
// =====================================================================
let networks = [],
  poweredB = new Set(),
  poweredLamps = new Set(),
  genNoiseT = 0;
function recomputePower() {
  const dev = objs.filter((o) => POWER_TYPES.has(o.type));
  const parent = dev.map((_, i) => i),
    find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let a = 0; a < dev.length; a++) {
    const A = dev[a],
      ba = bld[idx(A.x, A.y)];
    for (let b = a + 1; b < dev.length; b++) {
      const B = dev[b],
        bb = bld[idx(B.x, B.y)];
      if (ba !== bb && (buildings[ba]?.private42 || buildings[bb]?.private42)) continue;
      if ((ba >= 0 && ba === bb) || Math.max(Math.abs(A.x - B.x), Math.abs(A.y - B.y)) <= 10)
        parent[find(a)] = find(b);
    }
  }
  const groups = new Map();
  dev.forEach((o, i) => {
    const r = find(i);
    if (!groups.has(r)) groups.set(r, { gens: [], bats: [], solars: [], lamps: [], blds: new Set() });
    const n = groups.get(r);
    if (o.type === "generator") n.gens.push(o);
    else if (o.type === "battery") n.bats.push(o);
    else if (o.type === "solar") n.solars.push(o);
    else n.lamps.push(o);
    const bi = bld[idx(o.x, o.y)];
    if (bi >= 0 && o.type !== "solar") n.blds.add(bi);
  });
  networks = [...groups.values()].filter((n) => n.gens.length || n.bats.length);
  updatePowerFlags();
}
function updatePowerFlags() {
  poweredB = new Set();
  poweredLamps = new Set();
  for (const n of networks) {
    n.on = n.gens.some((g) => g.on) || n.bats.some((b) => b.charge > 0.5);
    if (n.on) {
      n.blds.forEach((b) => poweredB.add(b));
      n.lamps.forEach((l) => poweredLamps.add(l));
    }
  }
}
function isPowered(o) {
  if (o.type === "lamp" || o.type === "floodlight") return poweredLamps.has(o);
  const b = bld[idx(o.x, o.y)];
  return b >= 0 && poweredB.has(b);
}
function tickPower(dt) {
  if (dt > 5) {
    while (dt > 5) {
      tickPower(5);
      dt -= 5;
    }
  }
  const dh = dt * 0.05,
    night = darkness(time) > 0.25;
  for (const n of networks) {
    const genOn = n.gens.some((g) => g.on);
    for (const gen of n.gens)
      if (gen.on) {
        gen.fuel = Math.max(0, (gen.fuel || 0) - dh);
        if (!gen.fuel) {
          gen.on = false;
          if (Math.hypot(gen.x * T - player.x, gen.y * T - player.y) < T * 18)
            toast("Generator out of fuel.");
        }
      }
    if (n.bats.length) {
      let gain = 0;
      if (darkness(time) < 0.2) gain += n.solars.filter((s) => bld[idx(s.x, s.y)] < 0).length * 9 * dh;
      if (genOn) gain += 6 * dh;
      let loss = !genOn && night ? (n.blds.size * 4 + n.lamps.length * 0.8) * dh : 0;
      const delta = gain - loss;
      if (delta > 0) {
        let left = delta;
        for (const b of [...n.bats].sort((a, c) => a.charge - c.charge)) {
          const m = Math.min(left, 100 - b.charge);
          b.charge += m;
          left -= m;
          if (left <= 0) break;
        }
      } else if (delta < 0) {
        let left = -delta;
        for (const b of [...n.bats].sort((a, c) => c.charge - a.charge)) {
          const m = Math.min(left, b.charge);
          b.charge -= m;
          left -= m;
          if (left <= 0) break;
        }
      }
    }
  }
  updatePowerFlags();
  // a running generator is loud
  genNoiseT += dt;
  if (genNoiseT > 8) {
    genNoiseT = 0;
    for (const n of networks)
      for (const g of n.gens) if (g.on) alertRaiders(g.x * T + 8, g.y * T + 8, 13 * T);
  }
}
function useDevice(o) {
  if (o.type === "generator") {
    if (!o.on && !(o.fuel > 0)) {
      if (!countItem("gascan")) {
        toast("Generator empty. Bring a full fuel can.");
        return;
      }
      takeItem("gascan");
      addItem("gascan_e", 1);
      o.fuel = 8;
    }
    o.on = !o.on;
    recomputePower();
    toast((o.on ? "Generator on · " : "Generator off · ") + o.fuel.toFixed(1) + " h of fuel");
  } else if (o.type === "battery") {
    const n = networks.find((n) => n.bats.includes(o));
    toast(
      `Battery ${Math.round(o.charge)}% · ${n ? n.solars.length : 0} solar panel(s) · powering ${n && n.on ? n.blds.size + " building(s)" : "nothing right now"}`,
    );
  } else if (o.type === "solar") {
    const n = networks.find((n) => n.solars.includes(o));
    toast(
      bld[idx(o.x, o.y)] >= 0
        ? "A solar panel indoors does nothing — it needs open sky."
        : !n || !n.bats.length
          ? "No battery within 10 tiles to charge."
          : darkness(time) < 0.2
            ? "Charging the battery."
            : "Waiting for the sun.",
    );
  } else if (STORE_TYPES[o.type]) {
    openStorage(o);
  } else if (
    o.type === "bed" ||
    o.type === "hbed" ||
    o.type === "tent" ||
    o.type === "miltent" ||
    o.type === "bedroll"
  ) {
    sleep();
  } else if (o.type === "campfire") {
    openActions("Campfire", campfireActions(o));
  } else if (o.type === "tower") {
    if (npcs.some((n) => n.tower === o && n.state === "tower")) {
      toast("Someone is already up there.");
      return;
    }
    player.onTower = o;
    player.x = o.x * T + 16;
    player.y = o.y * T + 22;
    search = null;
    toast("On the watchtower. Raiders can't reach you up here — E to climb down.");
  } else if (o.type === "toilet") {
    if (o.tank === undefined) o.tank = 2;
    if (o.tank <= 0) {
      toast("The tank is empty.");
      return;
    }
    o.tank--;
    drink(30, true, "You drink the water from the toilet tank. It's clean — just don't think about it.");
  } else if (o.type === "collector") {
    const n = Math.floor(o.water || 0);
    if (n < 1) {
      toast(`Collecting... ${Math.round(((o.water || 0) * 100) / 1)}% of a bottle so far.`);
      return;
    }
    openActions("Rain Collector", [
      [
        `Drink (${n} bottle${n > 1 ? "s" : ""} worth)`,
        () => {
          o.water -= 1;
          drink(45, true, "Rainwater. Clean.");
        },
      ],
      [
        `Fill empty bottles (${countItem("bottle")})`,
        () => {
          let k = 0;
          while (o.water >= 1 && hasItem("bottle")) {
            takeItem("bottle", 1);
            addItem("water", 1);
            o.water -= 1;
            k++;
          }
          toast(k ? `Filled ${k} bottle(s).` : "No empty bottles.");
        },
      ],
    ]);
  }
}
function sleep() {
  if (!(time >= 20 || time < 6)) {
    toast("You can only sleep at night (after 20:00).");
    return;
  }
  if (raiders.some((r) => r.state === "chase" || Math.hypot(r.x - player.x, r.y - player.y) < 12 * T)) {
    toast("Not with raiders this close.");
    return;
  }
  const hours = time >= 20 ? 24 - time + 7 : 7 - time;
  if(typeof grid53!=="undefined")grid53.onTimeJump();
  for (let h = 0; h < hours; h += 0.25) {
    let delta = Math.min(0.25, hours - h);
    tickPower(delta * 20);
    time += delta;
    if (time >= 24) {
      time -= 24;
      day++;
    }
    if(typeof grid53!=="undefined")grid53.onTimeJump();
  }
  time = 7;
  if(typeof grid53!=="undefined")grid53.sync();
  player.hunger = Math.max(0, player.hunger - hours * 2);
  player.thirst = Math.max(0, player.thirst - hours * 2.5);
  player.health = Math.min(player.maxHealth, player.health + 20);
  player.stamina = player.maxStamina;
  // let batteries/solar catch up roughly
  lastWave = day;
  raiders = raiders.filter((r) => Math.hypot(r.x - player.x, r.y - player.y) < 30 * T);
  const f = document.getElementById("fade");
  f.style.opacity = 1;
  setTimeout(() => (f.style.opacity = 0), 700);
  toast(`You sleep until morning. Day ${day}.`);
  saveGame(true);
}

// =====================================================================
// BUILD MODE (Fallout-4 style: pick a piece, green ghost = valid, place)
// =====================================================================
let buildMode = false,
  buildSel = 0,
  ghost = null;
function buildCost(p) {
  const c = {};
  for (const [k, v] of Object.entries(p.cost))
    c[k] = Math.max(1, Math.ceil(v * (player.mods.materialCost || 1)));
  return c;
}
function canAfford(cost) {
  return Object.entries(cost).every(([k, v]) => countItem(k) >= v);
}
function payCost(cost) {
  for (const [k, v] of Object.entries(cost)) takeItem(k, v);
}
function costText(cost) {
  return (
    Object.entries(cost)
      .map(([k, v]) => `${v} ${ITEMS[k].name} (${countItem(k)})`)
      .join(", ") || "free"
  );
}
function toggleBuild(force) {
  buildMode = force !== undefined ? force : !buildMode;
  search = null;
  document.body.classList.toggle("building", buildMode);
  if (buildMode) toast("BUILD MODE — pick a piece below. Left-click / USE to place. B to exit.");
  renderHotbar();
}
const BUILD_CATS = ["Structure", "Defense", "Furniture", "Storage", "Camp", "Power", "Scrap"];
let buildCat = "Structure";
function buildList() {
  return BUILD.filter((p) => p.cat === buildCat);
}
function renderBuildBar(hb) {
  if (!BUILD[buildSel] || BUILD[buildSel].cat !== buildCat) {
    const f = buildList()[0];
    buildSel = BUILD.indexOf(f);
  }
  buildList().forEach((p, k) => {
    const i = BUILD.indexOf(p);
    const d = document.createElement("div");
    d.className =
      "slot build" +
      (i === buildSel ? " eq" : "") +
      (p.id !== "scrap" && !canAfford(buildCost(p)) ? " poor" : "");
    d.title = `${p.name} — ${p.id === "scrap" ? p.desc : costText(buildCost(p))}`;
    d.innerHTML = `<span class="k">${k < 10 ? (k + 1) % 10 : ""}</span><img src="${ICONS["b_" + p.id] || ICONS.b_storage}" alt="">`;
    d.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      buildSel = i;
      renderHotbar();
    });
    hb.appendChild(d);
  });
  const x = document.createElement("div");
  x.className = "slot exit";
  x.textContent = "✕";
  x.title = "Exit build mode (B)";
  x.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    toggleBuild(false);
  });
  hb.appendChild(x);
  const p = BUILD[buildSel],
    bi = document.getElementById("build-info");
  bi.innerHTML = `<div class="tabs">${BUILD_CATS.filter((c) => BUILD.some((q) => q.cat === c))
    .map((c) => `<button class="tab${c === buildCat ? " on" : ""}" data-c="${c}">${c}</button>`)
    .join(
      "",
    )}</div><div class="bdesc"><b>${p.name}</b>: ${p.id === "scrap" ? p.desc : costText(buildCost(p))}${p.desc && p.id !== "scrap" ? " · " + p.desc : ""} <small>(Q switches category)</small></div><div id="build-why"></div>`;
  lastWhy = null;
  bi.querySelectorAll(".tab").forEach((t) =>
    t.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      buildCat = t.dataset.c;
      renderHotbar();
    }),
  );
}
function ghostTile() {
  let tx, ty;
  if (!isTouch && mouse.seen) {
    const m = mouseWorld();
    tx = Math.floor(m.x / T);
    ty = Math.floor(m.y / T);
  } else {
    const [fx, fy] = FACE[player.face];
    tx = Math.floor(player.x / T) + fx;
    ty = Math.floor((player.y - 3) / T) + fy;
    if (fy < 0) ty = Math.floor((player.y - 6) / T) - 1;
  }
  return [tx, ty];
}
function playerOnTile(x, y) {
  return player.x + 4 > x * T && player.x - 4 < x * T + T && player.y > y * T && player.y - 5 < y * T + T;
}
function updateGhost() {
  if (!buildMode) {
    ghost = null;
    return;
  }
  const p = BUILD[buildSel];
  const [tx, ty] = ghostTile();
  const far = Math.hypot(tx * T + 8 - player.x, ty * T + 8 - player.y) > 6 * T;
  if (p.id === "scrap") {
    let tgt = null;
    if (inB(tx, ty)) {
      const i = idx(tx, ty),
        o = objGrid[i];
      const b = built.find((b) => b.x === tx && b.y === ty);
      if (b && b.t !== "_fence")
        tgt = { kind: "built", ref: b, name: BUILD.find((q) => q.id === b.t).name, yield: SCRAP_YIELD[b.t] };
      else if (o && SCRAP_YIELD[o.type] && o.type !== "body" && o.type !== "carcass")
        tgt = { kind: "obj", ref: o, name: OBJ_NAMES[o.type] || o.type, yield: SCRAP_YIELD[o.type] };
      else if (map[i] === TL.FENCE && bld[i] < 0)
        tgt = { kind: "fence", x: tx, y: ty, name: "Fence", yield: SCRAP_YIELD.fence };
    }
    let why = !tgt
      ? "Nothing to scrap here"
      : far
        ? "Too far"
        : tgt.kind === "obj" && tgt.ref.container && !tgt.ref.searched
          ? "Search it first"
          : "";
    ghost = {
      p,
      tx,
      ty,
      ok: !why,
      why,
      tgt,
      w: (tgt && tgt.ref && tgt.ref.w) || 1,
      h: (tgt && tgt.ref && tgt.ref.h) || 1,
      gx: tgt && tgt.ref && tgt.ref.x !== undefined && tgt.kind === "obj" ? tgt.ref.x : tx,
      gy: tgt && tgt.kind === "obj" ? tgt.ref.y : ty,
    };
    return;
  }
  const w = p.w || 1,
    h = p.h || 1;
  let why = "",
    replace = null;
  for (let dy = 0; dy < h && !why; dy++)
    for (let dx = 0; dx < w && !why; dx++) {
      const x = tx + dx,
        y = ty + dy;
      if (!inB(x, y)) {
        why = "Out of bounds";
        break;
      }
      const i = idx(x, y),
        t = map[i];
      if (p.id === "pier") {
        const wat = t === TL.WATER || t === TL.SEA;
        const nb = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(([a, b]) => {
          const tt = tileAt(x + a, y + b);
          return tt !== TL.WATER && tt !== TL.SEA;
        });
        if (!wat) why = "Piers go over water";
        else if (!nb) why = "Start from the shore or another pier";
        else if (vehicles.some((v) => Math.hypot(v.x - x * T - 8, v.y - y * T - 8) < 30))
          why = "A boat is in the way";
        continue;
      }
      const bw_ =
        (t === TL.WALL || t === TL.WINDOW) && ["door", "window", "gate","steelgate"].includes(p.id) && builtAt(x, y);
      if (bw_ && bw_.t !== p.id) {
        replace = bw_;
        continue;
      }
      if (t === TL.WALL || t === TL.WINDOW || t === TL.WATER || t === TL.FENCE || t === TL.SEA)
        why =
          t === TL.WALL && ["door", "window"].includes(p.id)
            ? "Only walls you built can take a door"
            : "Blocked";
      else if (objGrid[i] || doors.has(i)) why = "Something is in the way";
      else if (
        playerOnTile(x, y) ||
        raiders.some((r) => Math.floor(r.x / T) === x && Math.floor((r.y - 3) / T) === y)
      )
        why = "Someone is standing there";
      else if (p.id === "floor" && (bld[i] >= 0 || t === TL.WOOD)) why = "Already has a floor";
      else if (
        p.id === "cache" &&
        (bld[i] >= 0 || ![TL.GRASS, TL.FOREST, TL.DIRT, TL.FIELD, TL.PARK, TL.SAND].includes(t))
      )
        why = "Dig in bare ground, outdoors";
      else if (p.id === "cache" && !hasItem("shovel")) why = "You need a shovel to dig";
    }
  if (!why && far) why = "Too far";
  if (!why && !canAfford(buildCost(p))) why = "Not enough materials";
  ghost = { p, tx, ty, gx: tx, gy: ty, w, h, ok: !why, why, replace };
}
function placeBuild() {if(ghost&&churchAt04(ghost.tx,ghost.ty)){toast("Keep the parish shelter clear.");return}
  if (!ghost) return;
  if (ghost.ok && ghost.p.tile && builtAt(ghost.tx, ghost.ty) && !ghost.replace) return;
  if (!ghost.ok) {
    toast(ghost.why);
    return;
  }
  const p = ghost.p,
    x = ghost.tx,
    y = ghost.ty,
    i = idx(x, y);
  if (p.id === "scrap") {
    const tree = ghost.tgt.ref && ghost.tgt.ref.type === "tree";
    if (tree && !hasAxe()) toast("No axe — you snap off what branches you can.");
    search = {
      scrap: true,
      tgt: ghost.tgt,
      t: 0,
      dur: (tree ? (hasAxe() ? 2.2 : 5) : 1.3) / (player.mods.buildSpeed || 1),
    };
    return;
  }
  payCost(buildCost(p));
  window.SFX && SFX.build(x * T + 8, y * T + 8);
  if (ghost.replace) removeBuiltRec(ghost.replace);
  if (p.tile) {
    const rec = placeTile(p.id, x, y, {});
    if (rec.door && hasItem("codelock"))
      tip("doorlock", "To lock a door, stand next to it and use a Combination Lock from your bag.");
  } else placeObject(p.id, x, y, {});
  renderHotbar();
}
const tileArt23=new WeakMap();
function type23(i){return tileArt23.get(map)?.get(i)}
// Cedar 62: arame, estacas e latas ficam no lugar de uma cerca, mas dá para pisar neles
let atira62=null,mira62=()=>.45;
function piso62(i){const k=tileArt23.get(map)?.get(i);return k==="wire"||k==="spikes"||k==="cans"}
function chao62(e){
  const i=idx(Math.floor(e.x/T),Math.floor((e.y-3)/T));
  if(map[i]!==TL.FENCE)return 1;
  const k=type23(i);return k==="wire"?.35:k==="spikes"?.6:1
}
function placeTile(kind, x, y, st) {
  const i = idx(x, y);
  const rec = {
    t: kind,
    x,
    y,
    prev: st.prev !== undefined ? st.prev : map[i],
    prevMat: st.prevMat !== undefined ? st.prevMat : mat[i],
  };
  if (kind === "wall") {
    map[i] = TL.WALL;
    mat[i] = 8;
  } else if (kind === "window") {
    map[i] = TL.WINDOW;
    mat[i] = 8;
  } else if (kind === "floor") {
    map[i] = TL.WOOD;
  } else if (kind === "pier") {
    map[i] = TL.PIER;
  } else if (["fence","wire","sandbags","barricade","spikes","cans"].includes(kind)) {
    map[i] = TL.FENCE;
  } else if (kind === "gate" || kind === "steelgate") {
    if (map[i] === TL.GRASS || map[i] === TL.FOREST || map[i] === TL.PARK) map[i] = TL.DIRT;
    const d = { x, y, open: !!st.open, b: -1, built: true, reinforced:kind==="steelgate", gate: true, code: st.code || null };
    doors.set(i, d);
    chunkDoors[cidx(x, y)].push(d);
    rec.door = d;
  } else if (kind === "door") {
    mat[i] = 8;
    const d = { x, y, open: !!st.open, b: -1, built: true, code: st.code || null };
    doors.set(i, d);
    chunkDoors[cidx(x, y)].push(d);
    rec.door = d;
  }
  if(!tileArt23.has(map))tileArt23.set(map,new Map());
  tileArt23.get(map).set(i,kind);
  built.push(rec);
  refreshWalk(x, y);
  dirtyChunks(x, y);
  return rec;
}
function placeObject(type, x, y, st) {
  const o = {
    type,
    x,
    y,
    solid: !["bedroll", "cache", "pile", "pcorpse"].includes(type),
    placed: true,
    b: bld[idx(x, y)],
  };
  const bp = BUILD.find((q) => q.id === type);
  if (bp) {
    if (bp.w) o.w = bp.w;
    if (bp.h) o.h = bp.h;
  }
  if (type === "campfire") {
    o.fuel = st.fuel || 0;
    o.lit = !!st.lit;
    o.light = o.lit;
    o.seed = 7;
  }
  if (type === "collector") o.water = st.water || 0;
  if (STORE_TYPES[type]) {
    o.store = st.store || new Array(STORE_TYPES[type]).fill(null);
    while (o.store.length < STORE_TYPES[type]) o.store.push(null);
  }
  if (type === "pile" || type === "pcorpse") o.sortY = y * T + 1;
  if (st.code) o.code = st.code;
  if (st.pal) o.pal = st.pal;
  if (type === "pcorpse") o.dir = 1;
  if (type === "generator") {
    o.fuel = st.fuel || 0;
    o.on = !!st.on && o.fuel > 0;
  }
  if (type === "battery") o.charge = st.charge || 0;
  addObj(o);
  for (let dy = 0; dy < o.h; dy++) for (let dx = 0; dx < o.w; dx++) refreshWalk(x + dx, y + dy);
  if (POWER_TYPES.has(type)) recomputePower();
  if (type === "campfire" || type === "collector") campObjs.push(o);
  return o;
}
function finishScrap(s) {
  const tg = s.tgt;
  let y = { ...tg.yield };
  if (tg.ref && tg.ref.type === "tree" && !hasAxe()) y = { logs: 1 };
  const mul = player.mods.buildSpeed ? 1.5 : 1;
  for (const k in y) y[k] = Math.max(1, Math.round(y[k] * mul * (0.75 + Math.random() * 0.5)));
  if (tg.kind === "built") {
    const b = tg.ref,
      i = idx(b.x, b.y);
    if (b.door) {
      doors.delete(i);
      const L = chunkDoors[cidx(b.x, b.y)];
      L.splice(L.indexOf(b.door), 1);
    }
    if(map[i]===TL.WINDOW)window.SFX?.cue29("shards",b.x*T,b.y*T,18,.45);
    tileArt23.get(map)?.delete(i);
    map[i] = b.prev;
    mat[i] = b.prevMat;
    built.splice(built.indexOf(b), 1);
    refreshWalk(b.x, b.y);
    dirtyChunks(b.x, b.y);
  } else if (tg.kind === "fence") {
    const i = idx(tg.x, tg.y);
    map[i] = TL.GRASS;
    refreshWalk(tg.x, tg.y);
    dirtyChunks(tg.x, tg.y);
    built.push({ t: "_fence", x: tg.x, y: tg.y, prev: TL.FENCE, prevMat: 0 });
  } else {
    if (tg.ref.store && tg.ref.store.some(Boolean)) {
      toast("Empty the storage box first.");
      return;
    }
    removeObj(tg.ref);
    const ci = campObjs.indexOf(tg.ref);
    if (ci >= 0) campObjs.splice(ci, 1);
  }
  const got = [];
  for (const [k, v] of Object.entries(y)) {
    addItem(k, v);
    got.push(`${ITEMS[k].name} ×${v}`);
  }
  toast(`Scrapped ${tg.name}: ${got.join(", ")}`);
  renderHotbar();
}

// =====================================================================
// INVENTORY PANEL (hotbar 10 + backpack 20, plus an open storage box)
// =====================================================================
let invOpen = false,
  invSel = null,
  openStore = null,
  invTab = "bag",
  lastTap = { k: null, i: -1, t: 0 };
function openInventory(store, tab) {
  if(!invOpen||store!==openStore)window.SFX?.cue29(store?"container":"pack",undefined,undefined,24,.31);
  openStore = store || null;
  invSel = null;
  invOpen = true;
  invTab = tab || "bag";
  closePanels("inv");
  document.getElementById("inv-panel").style.display = "flex";
  renderInvPanel();
}
function closeInventory() {
  cleanupPile(openStore);
  invOpen = false;
  openStore = null;
  invSel = null;
  bodySel = null;
  document.getElementById("inv-panel").style.display = "none";
  renderHotbar();
}
function setInvTab(t) {
  invTab = t;
  invSel = null;
  renderInvPanel();
}
function slotArr(k) {
  return k === "store" ? openStore.store : inv;
}
function condBar(s) {
  if (!s || s.c === undefined || s.c >= 100) return "";
  const c = Math.max(0, s.c);
  return `<i class="cond" style="width:${Math.max(4, c * 0.8)}%;background:${c <= 0 ? "#8a2a20" : c < 25 ? "#d0702a" : c < 60 ? "#d0b03a" : "#6ab04a"}"></i>`;
}
function slotHtml(s, label) {
  return (
    `<span class="k">${label}</span>` +
    (s
      ? `<img src="${ICONS[s.id]}" alt=""><span class="q">${s.qty > 1 ? s.qty : ""}</span>${condBar(s)}${attBadge(s)}`
      : "")
  );
}
// item categories, used for sorting the backpack
function itemCat(id) {
  const it = ITEMS[id];
  if (WEAPONS[id]) return 0;
  if (["ammo", "shells", "rifle_ammo"].includes(id)) return 1;
  if (["bandage", "splint", "pills", "firstaid"].includes(id)) return 2;
  if (
    [
      "water",
      "dirty_water",
      "soda",
      "beans",
      "chips",
      "berries",
      "meat_raw",
      "meat_cooked",
      "fish_raw",
      "fish_cooked",
    ].includes(id)
  )
    return 3;
  if (it.wear) return 5;
  if (it.value) return 7;
  if (BAG_FIRST.has(id) || ["logs", "hide"].includes(id)) return 6;
  return 4;
}
function sortBag() {
  const cap = invCap(),
    items = [];
  for (let i = HOTBAR; i < cap; i++)
    if (inv[i]) {
      items.push(inv[i]);
      inv[i] = null;
    }
  const merged = [];
  for (const s of items) {
    let q = s.qty;
    const st = ITEMS[s.id].stack;
    for (const m of merged)
      if (q > 0 && m.id === s.id && m.qty < st) {
        const k = Math.min(q, st - m.qty);
        m.qty += k;
        q -= k;
      }
    if (q > 0) merged.push({ ...s, qty: q });
  }
  merged.sort((a, b) => itemCat(a.id) - itemCat(b.id) || ITEMS[a.id].name.localeCompare(ITEMS[b.id].name));
  merged.forEach((s, k) => {
    inv[HOTBAR + k] = s;
  });
  invSel = null;
  renderInvPanel();
  renderHotbar();
}
function renderInvPanel() {
  const health = invTab === "health";
  document.getElementById("inv-tab-bag").classList.toggle("on", !health);
  document.getElementById("inv-tab-health").classList.toggle("on", health);
  const hc = document.getElementById("inv-health");
  hc.style.display = health ? "block" : "none";
  hc.classList.toggle("full", health);
  document.getElementById("inv-main").style.display = health ? "none" : "block";
  const st = document.getElementById("inv-store-wrap");
  if (health) {
    st.style.display = "none";
    renderBody();
    renderMedActs();
    return;
  }
  const mk = (arr, k, from, to, el, labelFn) => {
    el.innerHTML = "";
    for (let i = from; i < to; i++) {
      const s = arr[i];
      const d = document.createElement("div");
      d.className =
        "slot" +
        (invSel && invSel.k === k && invSel.i === i ? " sel" : "") +
        (s && k === "inv" && s.id === player.weapon ? " eq" : "");
      d.title = s ? ITEMS[s.id].name + (s.qty > 1 ? " ×" + s.qty : "") : "";
      d.innerHTML = slotHtml(s, labelFn(i));
      if(k==="inv"&&s)quick20.bind(d,i);
      d.addEventListener("click", (e) => {
        e.stopPropagation();
        clickSlot(k, i);
      });
      el.appendChild(d);
    }
  };
  // gear: head / body / back + capacity
  const wr = document.getElementById("inv-wear");
  wr.innerHTML = "";
  for (const [slot, lab, empty] of [
    ["head", "HEAD", "Helmet"],
    ["eyes", "EYES", "Goggles"],
    ["coat", "COAT", "Jacket or coat"],
    ["body", "VEST", "Vest"],
    ["back", "BACK", "Backpack"],
  ]) {
    const id = player.equip[slot];
    const box = document.createElement("div");
    box.className = "gear";
    const d = document.createElement("div");
    d.className = "slot wear";
    d.innerHTML = id ? `<img src="${ICONS[id]}" alt="">` : "";
    d.title = id ? `${ITEMS[id].name} — tap to take off` : empty;
    d.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      unwear(slot);
    });
    box.appendChild(d);
    box.insertAdjacentHTML("beforeend", `<span>${lab}</span>`);
    wr.appendChild(box);
  }
  const cap = bagCap(),
    used = inv.slice(HOTBAR, HOTBAR + cap).filter(Boolean).length;
  wr.insertAdjacentHTML(
    "beforeend",
    `<div class="cap">${player.equip.back ? ITEMS[player.equip.back].name : "No backpack — pockets only"} · ${used}/${cap} slots<div class="bar"><div style="width:${Math.round((used / cap) * 100)}%"></div></div><small>Armour: head ${Math.round(partArmor("head") * 100)}% · torso ${Math.round(partArmor("torso") * 100)}%</small></div>`,
  );
  quick20.panel();
  mk(inv, "inv", 0, HOTBAR, document.getElementById("inv-hot"), () => "");
  mk(inv, "inv", HOTBAR, HOTBAR + cap, document.getElementById("inv-bag"), () => "");
  document.getElementById("bag-label").textContent = player.equip.back
    ? `BACKPACK (${used}/${cap})`
    : `POCKETS (${used}/${cap})`;
  const next = !player.equip.back
    ? "Find a backpack for more room (Daypack +8, Hiking +16, Military +24)."
    : player.equip.back !== "pack_mil"
      ? "Bigger packs: Pilgrim's +16, Soldier's +24 slots."
      : "";
  document.getElementById("bag-note").textContent = next;
  // container side
  const sa = document.getElementById("inv-store-acts");
  sa.innerHTML = "";
  if (openStore) {
    st.style.display = "block";
    const nm =
      openStore.kind && VEH_KINDS[openStore.kind]
        ? VEH_KINDS[openStore.kind].name.toUpperCase()
        : (OBJ_NAMES[openStore.type] || "STORAGE").toUpperCase();
    const n = openStore.store.filter(Boolean).length;
    document.getElementById("inv-store-title").innerHTML =
      `<span>${nm}</span><span>${n}/${openStore.store.length}</span>`;
    mk(openStore.store, "store", 0, openStore.store.length, document.getElementById("inv-store"), () => "");
    const b = document.createElement("button");
    b.textContent = "Store all materials";
    b.onclick = () => {
      for (let i = 0; i < invCap(); i++)
        if (inv[i] && BAG_FIRST.has(inv[i].id)) moveAll("inv", i, "store", true);
      renderInvPanel();
    };
    sa.appendChild(b);
    const b3 = document.createElement("button");
    b3.textContent = "Store whole backpack";
    b3.onclick = () => {
      for (let i = HOTBAR; i < invCap(); i++) if (inv[i]) moveAll("inv", i, "store", true);
      renderInvPanel();
    };
    sa.appendChild(b3);
    storeExtras(sa);
    const b2 = document.createElement("button");
    b2.textContent = "Take all";
    b2.onclick = () => {
      for (let i = 0; i < openStore.store.length; i++)
        if (openStore.store[i]) moveAll("store", i, "inv", true);
      renderInvPanel();
    };
    sa.appendChild(b2);
  } else st.style.display = "none";
  // selected item
  const info = document.getElementById("inv-info"),
    acts = document.getElementById("inv-acts"),
    ic = document.getElementById("inv-icon");
  acts.innerHTML = "";
  ic.innerHTML = "";
  const sel = invSel && slotArr(invSel.k)[invSel.i];
  if (sel) {
    const it = ITEMS[sel.id],
      Wp = WEAPONS[sel.id];
    ic.innerHTML = `<img src="${ICONS[sel.id]}" alt="">`;
    let extra = "";
    if (Wp)
      extra = Wp.ranged
        ? ` · ${Wp.auto ? "Automatic firearm" : Wp.pellets ? "Shotgun" : Wp.range >= 500 ? "Long-range rifle" : Wp.range >= 380 ? "Rifle" : "Firearm"} · uses ${ITEMS[Wp.ammo].name}`
        : sel.id === "fists"
          ? ""
          : ` · Melee weapon${Wp.cd >= 0.9 ? " · heavy" : Wp.cd <= 0.5 ? " · quick" : ""}`;
    if (Wp && sel.c !== undefined)
      extra += ` · condition ${Math.round(Math.max(0, sel.c))}% (${condName(sel.c)})`;
    if (it.wear)
      extra =
        it.wear === "back"
          ? ` · +${PACK_SLOTS[sel.id]} backpack slots`
          : it.wear === "eyes"
            ? ` · battery ${Math.round(player.nvgCharge || 0)}% · ${countItem("batteries")} spare`
            : it.wear === "coat"
              ? ` · warmth +${COATS[sel.id].warm}°, rain ${Math.round(COATS[sel.id].rain * 100)}% blocked`
              : ` · protects the ${it.wear === "head" ? "head" : "torso"}`;
    if (sel.age !== undefined && PERISH[sel.id]) extra += ` · ${freshName(sel)}`;
    if (it.value) extra = ` · worth ~$${it.value} each`;
    info.innerHTML = `<b>${it.name}${sel.qty > 1 ? " ×" + sel.qty : ""}</b><small>${extra}</small><div class="desc">${it.desc || ""}</div>`;
    const btn = (t, f, main) => {
      const b = document.createElement("button");
      b.textContent = t;
      if (main) b.className = "main";
      b.onclick = f;
      acts.appendChild(b);
    };
    if (invSel.k === "inv") {
      const i = invSel.i;
      btn(
        it.wear ? "Wear" : it.weapon ? (player.weapon === sel.id ? "Unequip" : "Equip") : "Use",
        () => {
          useSlot(i);
          invSel = null;
          renderInvPanel();
        },
        true,
      );
      if (openStore)
        btn("Store →", () => {
          moveAll("inv", i, "store");
        });
      if (i < HOTBAR)
        btn("To backpack", () => {
          moveTo(i, HOTBAR, invCap());
        });
      else
        btn("To pockets", () => {
          moveTo(i, 0, HOTBAR);
        });
      if (sel.qty > 1)
        btn("Split", () => {
          splitSlot(i);
        });
      attachUI(acts, sel, i);
      btn("Drop", () => {
        dropSlot(i);
        invSel = null;
        renderInvPanel();
      });
    } else
      btn(
        "← Take",
        () => {
          moveAll("store", invSel.i, "inv");
        },
        true,
      );
  } else
    info.innerHTML = `<div class="desc">${openStore ? "Double-tap an item to move it across. Or tap it, then choose an action." : "Tap an item to see what you can do with it. Double-tap to use it straight away. Tap a slot after selecting to move it there."}</div>`;
}
function moveTo(i, from, to) {
  const s = inv[i];
  if (!s) return;
  const st = ITEMS[s.id].stack;
  for (let k = from; k < to && s.qty > 0; k++) {
    const d = inv[k];
    if (k !== i && d && d.id === s.id && d.qty < st) {
      const m = Math.min(s.qty, st - d.qty);
      d.qty += m;
      s.qty -= m;
    }
  }
  if (s.qty > 0) {
    const k = inv.slice(from, to).findIndex((x) => !x);
    if (k < 0) {
      toast("No free slot there.");
      renderInvPanel();
      return;
    }
    inv[from + k] = s;
    inv[i] = null;
  } else inv[i] = null;
  invSel = null;
  renderInvPanel();
  renderHotbar();
}
function splitSlot(i) {
  const s = inv[i];
  if (!s || s.qty < 2) return;
  const cap = invCap();
  let k = -1;
  for (let j = HOTBAR; j < cap; j++)
    if (!inv[j]) {
      k = j;
      break;
    }
  if (k < 0)
    for (let j = 0; j < HOTBAR; j++)
      if (!inv[j]) {
        k = j;
        break;
      }
  if (k < 0) {
    toast("No free slot to split into.");
    return;
  }
  const h = Math.floor(s.qty / 2);
  s.qty -= h;
  inv[k] = { ...s, qty: h };
  invSel = null;
  renderInvPanel();
  renderHotbar();
}
function renderMedActs() {
  const box = document.getElementById("med-acts");
  box.innerHTML = "";
  const meds = ["bandage", "splint", "firstaid", "pills"].filter(hasItem);
  if (!meds.length) {
    box.innerHTML =
      '<div class="none">No medical supplies. Craft bandages from cloth (C) or loot pharmacies, clinics and bathrooms.</div>';
    return;
  }
  for (const id of meds) {
    const b = document.createElement("button");
    let target=null;
    if(id==="splint"){
      const limbs=["lleg","rleg","larm","rarm"];
      target=limbs.includes(bodySel)&&crippled(bodySel)?bodySel:limbs.find(k=>crippled(k));
    }else if(id==="bandage"){
      const weakest=keys=>keys.sort((a,b)=>player.limbs[a]-player.limbs[b])[0];
      target=bodySel&&player.bleed[bodySel]?bodySel:weakest(PARTS.filter(k=>player.bleed[k]))||bodySel||weakest(PARTS.filter(k=>player.limbs[k]>0));
    }
    const part=target?" → "+PART_NAMES[target].toLowerCase():"";
    b.dataset.med=id;
    b.innerHTML = `<img src="${ICONS[id]}" alt="">${ITEMS[id].name} ×${countItem(id)}${part}`;
    b.onclick = () => {
      const i = inv.findIndex((s) => s && s.id === id);
      if (i >= 0) useSlot(i);
      renderInvPanel();
    };
    box.appendChild(b);
  }
}
function moveAll(fk, fi, tk, quiet) {
  const from = slotArr(fk),
    to = slotArr(tk),
    s = from[fi];
  if (!s) return;
  const st = ITEMS[s.id].stack,
    n = tk === "inv" ? invCap() : to.length;
  const order =
    tk === "inv"
      ? [...Array(n - HOTBAR).keys()].map((k) => k + HOTBAR).concat([...Array(HOTBAR).keys()])
      : [...Array(n).keys()];
  for (const i of order) {
    if (s.qty <= 0) break;
    const d = to[i];
    if (d && d.id === s.id && d.qty < st) {
      const m = Math.min(s.qty, st - d.qty);
      d.qty += m;
      s.qty -= m;
    }
  }
  for (const i of order) {
    if (s.qty <= 0) break;
    if (!to[i]) {
      to[i] = { ...s };
      s.qty = 0;
    }
  }
  if (s.qty <= 0) from[fi] = null;
  else if (!quiet) toast("No room.");
  if (fk === "inv" && player.weapon === s.id && !hasItem(s.id)) player.weapon = "fists";
  invSel = null;
  if (!quiet) renderInvPanel();
  renderHotbar();
}
function clickSlot(k, i) {
  const arr = slotArr(k),
    now = performance.now();
  const dbl = lastTap.k === k && lastTap.i === i && now - lastTap.t < 380;
  lastTap = { k, i, t: now };
  if (dbl && arr[i]) {
    lastTap.t = 0;
    invSel = null;
    if (openStore) moveAll(k, i, k === "store" ? "inv" : "store");
    else if (k === "inv") useSlot(i);
    renderInvPanel();
    return;
  }
  if (!invSel) {
    if (arr[i]) invSel = { k, i };
    renderInvPanel();
    return;
  }
  if (invSel.k === k && invSel.i === i) {
    invSel = null;
    renderInvPanel();
    return;
  }
  const A = slotArr(invSel.k),
    a = A[invSel.i],
    b = arr[i];
  if (!a) {
    invSel = arr[i] ? { k, i } : null;
    renderInvPanel();
    return;
  }
  if (b && a && b.id === a.id) {
    const st = ITEMS[a.id].stack,
      m = Math.min(a.qty, st - b.qty);
    b.qty += m;
    a.qty -= m;
    if (!a.qty) A[invSel.i] = null;
  } else {
    A[invSel.i] = b;
    arr[i] = a;
  }
  if (!hasItem(player.weapon) && player.weapon !== "fists") player.weapon = "fists";
  invSel = null;
  renderInvPanel();
  renderHotbar();
}

// =====================================================================
// CRAFTING
// =====================================================================
let craftOpen = false;
function openCraft() {
  craftOpen = true;
  closePanels("craft");
  document.getElementById("craft-panel").style.display = "flex";
  renderCraft();
}
function closeCraft() {
  craftOpen = false;
  document.getElementById("craft-panel").style.display = "none";
}
let craftTab = "All";
const CRAFT_CAT = (r) =>
  ["bandage", "firstaid", "splint"].includes(r.out[0])
    ? "Medical"
    : ["repair_kit", "codelock"].includes(r.out[0])
      ? "Weapons & tools"
      : WEAPONS[r.out[0]]
        ? "Weapons & tools"
        : r.out[0] === "rod" || r.out[0] === "lantern"
          ? "Survival"
          : "Survival";
function renderCraft() {
  const tabs = document.getElementById("craft-tabs");
  tabs.innerHTML = "";
  for (const t of ["All", "Survival", "Medical", "Weapons & tools"]) {
    const b = document.createElement("button");
    b.className = "tab" + (t === craftTab ? " on" : "");
    b.textContent = t;
    b.onclick = () => {
      craftTab = t;
      renderCraft();
    };
    tabs.appendChild(b);
  }
  const box = document.getElementById("craft-list");
  box.innerHTML = "";
  for (const r of CRAFT) {
    if (craftTab !== "All" && CRAFT_CAT(r) !== craftTab) continue;
    const ok = canAfford(r.cost),
      it = ITEMS[r.out[0]];
    const row = document.createElement("div");
    row.className = "craft-row" + (ok ? "" : " poor");
    const ings = Object.entries(r.cost)
      .map(
        ([k, v]) =>
          `<span class="ing${countItem(k) >= v ? "" : " miss"}"><img src="${ICONS[k]}" alt="">${ITEMS[k].name} ${countItem(k)}/${v}</span>`,
      )
      .join("");
    row.innerHTML = `<img src="${ICONS[r.out[0]]}" alt=""><div><b>${it.name}${r.out[1] > 1 ? " ×" + r.out[1] : ""}</b><div class="desc">${it.desc || ""}</div><div class="ings">${ings}</div></div>`;
    const b = document.createElement("button");
    b.textContent = "Craft";
    b.disabled = !ok;
    b.onclick = () => {
      if (!canAfford(r.cost)) return;
      payCost(r.cost);window.SFX?.cue29("craft",undefined,undefined,24,.34);
      const left = addItem(r.out[0], r.out[1]);
      toast(left ? "Crafted — but your bags are full." : `Crafted ${it.name}.`);
      renderCraft();
    };
    row.appendChild(b);
    box.appendChild(row);
  }
  const note = document.createElement("p");
  note.className = "craft-note";
  note.textContent =
    "Walls, fences, gates, piers, camp gear and power are built in BUILD mode (B). Chop trees with an axe for logs. Cook and boil water at a campfire.";
  box.appendChild(note);
}

// =====================================================================
// SAVE / LOAD — anywhere, any time. Kept in this browser and, when
// available, in your private cloud slot so it follows you between devices.
// =====================================================================
const SAVE_KEY = "afterlight_save_v1";
let cloud = { db: null, uid: null, downloads: null },
  cloudSave = null;
function encIds(ids) {
  ids.sort((a, b) => a - b);
  let p = 0;
  return ids
    .map((v) => {
      const d = v - p;
      p = v;
      return d.toString(36);
    })
    .join(",");
}
function decIds(s) {
  if (!s) return [];
  let p = 0;
  return s.split(",").map((t) => {
    p += parseInt(t, 36);
    return p;
  });
}
function serialize() {
  return {
    v: 1,
    world: WORLD_VERSION(),
    savedAt: Date.now(),
    name: player.name,
    professions: player.professions,
    look: player.look,
    equip: player.equip,
    p: {
      x: player.x,
      y: player.y,
      health: player.health,
      hunger: player.hunger,
      stamina: player.stamina,
      weapon: player.weapon,
      lanternOn: player.lanternOn, quick20: quick20.list().slice(),
      kills: player.kills,
      face: player.face,
      thirst: player.thirst,
      sick: player.sick,
      limbs: player.limbs,
      bleed: player.bleed,
      splint: player.splint,
    },
    veh: vehicles.map((v) => [
      Math.round(v.x),
      Math.round(v.y),
      Math.round(v.ang * 100) / 100,
      Math.round(v.fuel),
      Math.round(v.hp),
      v.store,
      v.hitch ? vehicles.indexOf(v.hitch) : -1,
    ]),
    drivingIdx: driving ? vehicles.indexOf(driving) : -1,
    inv,
    time,
    day,
    lastWave,
    doorsOpen: [...doors.entries()].filter(([i, d]) => d.open && !d.built).map(([i]) => i),
    searched: encIds(objs.filter((o) => o.id < worldObjCount && o.searched).map((o) => o.id)),
    sdays: objs
      .filter((o) => o.id < worldObjCount && o.searched)
      .sort((a, b) => a.id - b.id)
      .map((o) => (o.sday || 0).toString(36))
      .join(","),
    fridges: objs
      .filter((o) => o.id < worldObjCount && o.store && o.store.some(Boolean))
      .map((o) => [o.id, o.store]),
    locks: lockSave(),
    life: lifeSave(),
    removed: encIds([...removedIds]),
    built: built.map((b) => [
      b.t,
      b.x,
      b.y,
      b.prev,
      b.prevMat,
      b.door && b.door.open ? 1 : 0,
      (b.door && b.door.code) || null,
    ]),
    npcs: npcs
      .filter((n) => !n.squad && (!n.temp || n.role === "member"))
      .map((n) => ({
        id: n.id,
        dead: n.dead,
        role: n.role,
        parishDeath:n.parish04?n.deadDay:undefined,
        state: n.state,
        hx: Math.round(n.hx),
        hy: Math.round(n.hy),
        x: Math.round(n.x),
        y: Math.round(n.y),
        hp: Math.round(n.hp),
        weapon: n.weapon,
        stock: n.stock,
        rec: n.recruitable,
        ...(n.temp || n.id >= 1e6 ? { look: n.look, name: n.name, max: n.max } : {}),
        tower: n.tower ? [n.tower.x, n.tower.y] : null,
      })),
    camps: camps.map((c) => (c.spawned ? raiders.filter((r) => r.camp === c.id).length : c.left)),
    markers,
    placed: objs
      .filter((o) => o.placed)
      .map((o) => ({
        t: o.type,
        x: o.x,
        y: o.y,
        store: o.store,
        on: o.on,
        charge: o.charge,
        searched: o.searched,
        lit: o.lit,
        fuel: o.fuel,
        water: o.water,
        code: o.code,
        pal: o.type === "pcorpse" ? o.pal : undefined,
      })),
    dev: objs
      .filter((o) => o.id < worldObjCount && (o.type === "battery" || o.type === "generator"))
      .map((o) => [o.id, Math.round((o.charge || 0) * 10) / 10, o.on ? 1 : 0, o.fuel || 0]),
    bodies: objs
      .filter((o) => o.type === "body" && o.id >= worldObjCount) // os do mapa já voltam com buildWorld
      .map((o) => [o.x, o.y, o.searched ? 1 : 0, o.drop, o.pal, o.dir, o.gear || []]),
  };
}
async function saveGame(quiet) {
  if (!running) return;
  const data = serialize(),
    json = JSON.stringify(data);
  let local = false;
  try {
    alStorage.setItem(SAVE_KEY, json);
    local = true;
  } catch (e) {}
  const when = `Day ${day}, ${String(Math.floor(time)).padStart(2, "0")}:${String(Math.floor((time % 1) * 6) * 10).padStart(2, "0")}`;
  setSaveStatus(`Saving… (${when})`);
  let ok = false;
  if (cloud.db && cloud.uid) {
    try {
      await cloud.db
        .doc(`data/users/${cloud.uid}/save`)
        .set({ json, savedAt: data.savedAt, day, name: player.name });
      ok = true;
      cloudSave = { json, savedAt: data.savedAt };
    } catch (e) {
      if (e && e.code === "unavailable") {
        try {
          await new Promise((r) => setTimeout(r, 800 + Math.random() * 800));
          await cloud.db
            .doc(`data/users/${cloud.uid}/save`)
            .set({ json, savedAt: data.savedAt, day, name: player.name });
          ok = true;
        } catch (_) {}
      }
    }
  }
  const where = ok
    ? "saved to your account"
    : local
      ? "saved in this browser"
      : "could not be saved here — use Export";
  setSaveStatus(`${when} — ${where}`);
  if (!quiet || !(ok || local)) toast(`Game ${where} (${when}).`);
}
function setSaveStatus(t) {
  const el = document.getElementById("save-status");
  if (el) el.textContent = t;
}
function readLocal() {
  try {
    const s = alStorage.getItem(SAVE_KEY);
    return s ? JSON.parse(s) : null;
  } catch (e) {
    return null;
  }
}
function newestSave() {
  const a = readLocal();
  let b = null;
  try {
    b = cloudSave ? JSON.parse(cloudSave.json) : null;
  } catch (e) {}
  if (a && b) return a.savedAt >= b.savedAt ? a : b;
  return a || b;
}
function applySave(s) {
  if ((s.world || 1) !== WORLD_VERSION()) throw new Error("world");
  buildWorld();
  const mods = {};
  for (const id of s.professions)
    for (const [k, v] of Object.entries(PROFESSIONS[id].bonuses)) mods[k] = (mods[k] || 1) * v;
  selectedProfessions = [...s.professions];
  chosenLook = s.look || null;
  makePlayer(s.name, mods, s.p.x, s.p.y);
  if (s.equip)
    player.equip = {
      head: s.equip.head || null,
      body: s.equip.body || null,
      back: s.equip.back !== undefined ? s.equip.back : "pack_hiking",
      coat: s.equip.coat || null,
      eyes: s.equip.eyes || null,
    }; // older saves had 20 bag slots
  Object.assign(player, {
    health: s.p.health,
    hunger: s.p.hunger,
    stamina: s.p.stamina,
    weapon: s.p.weapon,
    lanternOn: s.p.lanternOn, quick20: s.p.quick20?.slice(),
    kills: s.p.kills || 0,
    face: s.p.face || "down",
    thirst: s.p.thirst ?? 75,
    sick: s.p.sick || 0,
  });
  if (s.p.limbs) {
    player.limbs = s.p.limbs;
    if (s.p.bleed && typeof s.p.bleed === "object") player.bleed = s.p.bleed;
    player.splint = s.p.splint;
  }
  (s.veh || []).forEach((r, i) => {
    const v = vehicles[i];
    if (!v) return;
    [v.x, v.y, v.ang, v.fuel, v.hp] = r;
    if (r[5]) v.store = r[5];
  });
  (s.veh || []).forEach((r, i) => {
    if (r[6] >= 0 && vehicles[i] && vehicles[r[6]]) {
      vehicles[i].hitch = vehicles[r[6]];
      vehicles[r[6]].towedBy = vehicles[i];
    }
  });
  if (s.drivingIdx >= 0 && vehicles[s.drivingIdx]) {
    driving = vehicles[s.drivingIdx];
    player.inVeh = driving;
  }
  inv = s.inv.slice(0, SLOTS);
  while (inv.length < SLOTS) inv.push(null);
  time = s.time;
  day = s.day;
  lastWave = s.lastWave || 0;
  for (const i of s.doorsOpen || []) {
    const d = doors.get(i);
    if (d) d.open = true;
  }
  {
    const sd = (s.sdays || "").split(",");
    decIds(s.searched).forEach((id, k) => {
      const o = objById[id];
      if (o) {
        o.searched = true;
        o.sday = sd[k] ? parseInt(sd[k], 36) : s.day || 0;
      }
    });
  }
  for (const [id, st] of s.fridges || []) {
    const o = objById[id];
    if (o) o.store = st;
  }
  lockLoad(s.locks);
  for (const id of decIds(s.removed)) {
    const o = objById[id];
    if (o && objs.includes(o)) removeObj(o);
  }
  for (const [t, x, y, prev, prevMat, open, code] of s.built || []) {
    if (t === "_fence") {
      const i = idx(x, y);
      map[i] = TL.GRASS;
      refreshWalk(x, y);
      built.push({ t, x, y, prev, prevMat });
      continue;
    }
    placeTile(t, x, y, { prev, prevMat, open, code });
  }
  for (const r of s.npcs || []) {
    let n = npcs.find((q) => q.id === r.id);
    if (!n) {
      if (!r.look) continue;
      n = {
        id: r.id,
        name: r.name,
        look: r.look,
        max: r.max || 80,
        face: "down",
        phase: 0,
        moving: false,
        cd: 0,
        wind: 0,
        swingT: 0,
        hurtT: 0,
        alive: true,
        t: 0,
      };
      npcs.push(n);
    }
    Object.assign(n, {
      dead: r.dead,
      role: r.role,
      state: r.state === "hostile" ? "idle" : r.state,
      hx: r.hx,
      hy: r.hy,
      x: r.x,
      y: r.y,
      hp: r.hp,
      weapon: r.weapon,
      recruitable: r.rec,
    });
    if(n.parish04){n.deadDay=r.parishDeath;n.name=r.name||n.name;n.look=r.look||n.look}
    if (r.stock) n.stock = r.stock;
    n.temp = false;
    n.alive = !r.dead;
    if (r.tower) {
      n.towerAt = r.tower;
    }
  }
  (s.camps || []).forEach((left, i) => {
    if (camps[i]) camps[i].left = left;
  });
  markers = s.markers || [];
  for (const p of s.placed || []) {
    const o = placeObject(p.t, p.x, p.y, p);
    if (p.searched) o.searched = true;
  }
  for (const n of npcs)
    if (n.towerAt) {
      n.tower = objs.find((o) => o.type === "tower" && o.x === n.towerAt[0] && o.y === n.towerAt[1]);
      if (!n.tower) n.state = "guard";
      delete n.towerAt;
    }
  for (const [id, charge, on, fuel] of s.dev || []) {
    const o = objById[id];
    if (o) {
      o.charge = charge;
      o.fuel = fuel || 0;
      o.on = !!on && o.fuel > 0;
    }
  }
  const corpos = new Set(objs.filter((o) => o.type === "body").map((o) => o.x + "," + o.y));
  for (const [x, y, sr, drop, pal, dir, gear] of s.bodies || []) {
    if (corpos.has(x + "," + y)) continue; // saves antigos: cópias de corpos do mapa
    addObj({
      type: "body",
      x,
      y,
      solid: false,
      container: "body",
      drop,
      gear,
      pal: pal && typeof pal === "object" ? pal : raiderLook(),
      dir,
      sortY: y * T + 1,
      searched: !!sr,
    });
  }
  chunkCache.clear();
  recomputePower();
  lifeLoad(s.life);
}
function continueGame() {
  const s = newestSave();
  if (!s) {
    toast("No saved game found.");
    return;
  }
  try {
    applySave(s);
  } catch (e) {
    alertBox(
      e.message === "world"
        ? "That save is from the old map — please start a new game."
        : "That save could not be loaded.",
    );
    return;
  }
  enterGame(`Welcome back, ${player.name}. Day ${day}.`);
}
function exportSave() {
  if (!running) return;
  const json = JSON.stringify(serialize());
  const fname = `after-light-day${day}.json`;
  if (cloud.downloads) {
    cloud.downloads
      .save({ filename: fname, data: json })
      .then(() => toast("Save file exported."))
      .catch((e) => {
        if (e && e.code !== "declined") showExportText(json);
      });
  } else showExportText(json);
}
function showExportText(json) {
  const ta = document.getElementById("export-text");
  ta.value = json;
  document.getElementById("export-box").style.display = "block";
  ta.select();
}
function parseSaveText(txt) {
  txt = String(txt || "")
    .replace(/^\uFEFF/, "")
    .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .trim();
  const a0 = txt.indexOf("{"),
    a1 = txt.lastIndexOf("}");
  if (a0 > 0 || a1 < txt.length - 1) txt = txt.slice(a0, a1 + 1);
  let s;
  try {
    s = JSON.parse(txt);
    if (!s || s.v !== 1 || !s.p) throw 0;
  } catch (e) {
    alertBox("That doesn't look like an After Light save.");
    return null;
  }
  return s;
}
function importSaveText(txt) {
  const s = parseSaveText(txt);
  if (!s) return;
  try {
    applySave(s);
  } catch (e) {
    alertBox(
      e.message === "world"
        ? "That save is from the old map — please start a new game."
        : "That save could not be loaded.",
    );
    return;
  }
  closePanels();
  enterGame(`Save imported. Day ${day}.`);
  return true;
}
function alertBox(t) {
  toast(t);
  setSaveStatus(t);
}
async function initCloud() {
  try {
    if (!window.claude || typeof window.claude.use !== "function") return;
    const [db, user, dl] = await Promise.all([
      window.claude.use("db"),
      window.claude.use("user"),
      window.claude.use("downloads"),
    ]);
    cloud.downloads = dl || null;
    if (!db || !user) return;
    const uid = await user.id();
    if (!uid) return;
    cloud.db = db;
    cloud.uid = uid;
    const snap = await Promise.race([
      db.doc(`data/users/${uid}/save`).get(),
      new Promise((r) => setTimeout(() => r(null), 10000)),
    ]);
    if (snap && snap.exists) {
      const d = snap.data();
      cloudSave = { json: d.json, savedAt: d.savedAt };
    }
    refreshContinue();
  } catch (e) {}
}
function refreshContinue() {
  let s = newestSave();
  const b = document.getElementById("btn-continue");
  if (s && (s.world || 1) !== WORLD_VERSION()) s = null;
  if (s) {
    b.style.display = "block";
    b.textContent = `Continue — ${s.name}, Day ${s.day}`;
  } else b.style.display = "none";
  const t = document.getElementById("t-saves");
  if (t) t.textContent = s ? `Saved Game — ${s.name}, Day ${s.day}` : "Saved Game";
}

// =====================================================================
// MENU / PANELS
// =====================================================================
let actOpen = false;
let actLast59 = { t: -1e9, label: "" };
function openActions(title, acts) {
  window.SFX?.stop31(true);
  actOpen = true;
  closePanels("act");
  document.getElementById("act-title").textContent = title;
  const L = document.getElementById("act-list");
  L.innerHTML = "";
  for (const [label, fn] of acts) {
    if (!fn) {
      const d = document.createElement("div");
      d.className = "info";
      d.textContent = label;
      L.appendChild(d);
      continue;
    }
    const b = document.createElement("button");
    b.textContent = label;
    const go = (e) => {
      e.stopPropagation();
      e.preventDefault();
      // o segundo clique de um duplo clique não pode acertar outra opção do menu que acabou de abrir
      const t = performance.now();
      const x = e.clientX, y = e.clientY;
      if (e.isTrusted && t - actLast59.t < 320 && actLast59.label !== label && Math.hypot(x - actLast59.x, y - actLast59.y) < 6) return;
      if (e.isTrusted) actLast59 = { t, label, x, y };
      closeActions();
      fn();
      renderHotbar();
    };
    b.addEventListener("pointerdown", go);
    b.addEventListener("click", (e) => {
      if (e.detail === 0) go(e); // Enter ou Espaço
    });
    L.appendChild(b);
  }
  document.getElementById("act-panel").style.display = "flex";
}
function closeActions() {
  window.SFX?.stop31(true);
  actOpen = false;
  document.getElementById("act-panel").style.display = "none";
}
let menuOpen = false;
function openMenu() {
  document.getElementById("m-sites44").style.display=window.WORLD?.mapId==="x"?"block":"none";
  menuOpen = true;
  closePanels("menu");
  document.getElementById("menu-panel").style.display = "flex";
  document.getElementById("export-box").style.display = "none";
}
function closeMenu() {
  menuOpen = false;
  document.getElementById("menu-panel").style.display = "none";
}
function closePanels(except) {
  if (except !== "trade" && tradeWith) closeTrade();
  if (except !== "act" && actOpen) closeActions();
  if (except !== "inv" && invOpen) closeInventory();
  if (except !== "craft" && craftOpen) closeCraft();
  if (except !== "menu" && menuOpen) closeMenu();
  if (mapOpen) toggleMap(false);
}
// lista de saves e caixa de colar: por cima de tudo, o jogo espera
function popup59() {
  for (const id of ["paste-pop", "slots-pop"]) {
    const el = document.getElementById(id);
    if (el && el.style.display === "flex") return el;
  }
  return null;
}
function paused() {
  return invOpen || craftOpen || menuOpen || actOpen || !!tradeWith || !!popup59();
}

// ---------------- Update ----------------
function update(dt) {
  if (driving) {
    updateDriving(dt);
    return;
  }
  let ix = 0,
    iy = 0;
  if (keys.w || keys.arrowup) iy -= 1;
  if (keys.s || keys.arrowdown) iy += 1;
  if (keys.a || keys.arrowleft) ix -= 1;
  if (keys.d || keys.arrowright) ix += 1;
  if (joy.active) {
    ix += joy.x;
    iy += joy.y;
  }
  let len = Math.hypot(ix, iy);
  if (len > 1) {
    ix /= len;
    iy /= len;
    len = 1;
  }
  if (player.onTower) {
    ix = 0;
    iy = 0;
    len = 0;
  }
  if (scoped()) {
    scopeSteer(ix, iy, dt);
    ix = 0;
    iy = 0;
    len = 0;
  }
  player.moving = len > 0.15;
  const wantRun = (keys.shift || runHeld) && player.moving && !aiming && !(leftHeld && !buildMode);
  if (player.stamina < 1) player.exhausted = true;
  if (player.exhausted && player.stamina > 25) player.exhausted = false;
  const running_ = wantRun && !player.exhausted && !(crippled("lleg") && crippled("rleg"));
  player.sprint03 = running_;
  player.maxStamina =
    100 * mod("maxStamina") * (crippled("torso") ? 0.6 : 1) * (player.ill && player.ill.cold > 0 ? 0.85 : 1);
  player.atkCd = Math.max(0, player.atkCd - dt);
  if (player.swing) {
    player.swing.t += dt;
    if (player.swing.t >= player.swing.dur) player.swing = null;
  }
  if (aiming && !buildMode) {
    const m = aimPoint();
    player.aimAng = Math.atan2(m.y - (player.y - 10), m.x - player.x);
    player.face = faceFromAng(player.aimAng);
    if (leftHeld && player.atkCd <= 0) playerAttack(player.aimAng);
  } else if (leftHeld && !buildMode && player.atkCd <= 0) ataqueDireto();
  if (buildMode) {
    buildDragTick();
    showBuildWhy();
  }
  if (attackHeld && player.atkCd <= 0 && !buildMode) playerAttack(scoped() ? scopeAngle() : autoAimAngle());
  if (player.moving) {
    if (search) search = null;
    if (!aiming && !player.swing && !(leftHeld && !buildMode)) {
      if (Math.abs(ix) > Math.abs(iy)) player.face = ix > 0 ? "right" : "left";
      else player.face = iy > 0 ? "down" : "up";
    }
    const sp = player.speed * (running_ ? 1.7 : 1) * (aiming ? 0.55 : leftHeld && !buildMode ? 0.75 : 1) * legFactor() * chao62(player) * dt;
    // if a vehicle ended up on top of you (a trailer snapping onto its hitch, say), you can still walk out of it
    const inVeh = !boxFree(player.x, player.y) && boxFree(player.x, player.y, true);
    const old03x = player.x,
      old03y = player.y;
    const nx = player.x + ix * sp;
    if (boxFree(nx, player.y, inVeh)) player.x = nx;
    const ny = player.y + iy * sp;
    if (boxFree(player.x, ny, inVeh)) player.y = ny;
    const moved = Math.hypot(player.x - old03x, player.y - old03y);
    player.phase += (moved * (running_ ? 14 / 1.7 : 9)) / player.speed;
    if (!moved) {
      player.moving = false;
      player.sprint03 = false;
    }
  }
  if (running_) player.stamina = Math.max(0, player.stamina - 20 * dt);
  else
    player.stamina = Math.min(
      player.maxStamina,
      player.stamina +
        11 * dt * (player.thirst < 15 ? 0.5 : 1) * (crippled("head") ? 0.6 : 1) * staminaRegenMul(),
    );
  tickBody(dt, running_);
  player.hunger = Math.max(0, player.hunger - dt * 0.16 * (running_ ? 1.6 : 1) * diff("needs"));
  if (player.hunger <= 0) {
    player.health -= dt * 0.5;
    if (player.health <= 0) player.cause = "starved";
  } else if (player.hunger > 65 && player.health < player.maxHealth)
    player.health = Math.min(player.maxHealth, player.health + dt * 0.12);
  if (player.matchT > 0) player.matchT = Math.max(0, player.matchT - dt);
  if (player.hurtT > 0) player.hurtT -= dt;
  if (player.flashT > 0) player.flashT -= dt;
  sharedTick(dt);
  if (player.health <= 0) {
    die();
    return;
  }
  if (search) {
    search.t += dt;
    if (search.t >= search.dur) {
      const sr = search;
      search = null;
      if (sr.scrap) finishScrap(sr);
      else if (sr.fish) finishFishing(sr);
      else if (sr.timed) sr.timed();
      else if (sr.butcher) butcher(sr.obj);
      else finishSearch(sr.obj);
    }
  }
  updateGhost();
  target = search || buildMode ? null : findTarget();
  if (!target && !search && !buildMode) {
    const n = npcNear();
    if (n) target = { kind: "npc", ref: n };
  }
  if (!target && !search && !buildMode) {
    const v = vehNear();
    if (v) target = { kind: "veh", ref: v };
    else {
      const w = waterNear(1.4);
      if (w) target = { kind: "water", sea: w.sea };
    }
  }
  // roofs: fade the one you are in
  const pi = idx(Math.floor(player.x / T), Math.floor((player.y - 3) / T)),
    inside = bld[pi];
  player.inB = inside;
  for (const ci of visibleChunks(1))
    for (const b of chunkBlds[ci]) {
      const tgt = b.id === inside ? 0 : 1;
      b.alpha += (tgt - b.alpha) * Math.min(1, dt * 9);
    }
  {
    const cp = scoped() ? scopePoint() : { x: player.x, y: player.y - 8 },
      k = Math.min(1, dt * (scoped() ? 14 : 7));
    cam.x += (cp.x - cam.x) * k;
    cam.y += (cp.y - cam.y) * k;
  }
}
// world things that keep running whether you walk or drive
function sharedTick(dt) {
  updateSpawns(dt);
  for (const r of [...raiders]) updateRaider(r, dt);
  updateAnimals(dt);
  tickCamp(dt);
  tickPower(dt * (OPTS.dayLen === "long" ? 0.5 : 1));
  updateCamps(dt);
  updateNPCs(dt);
  lifeTick(dt);
  for (const v of vehicles)
    if (v !== driving && !v.towedBy && Math.abs(v.sp) > 0.5) updateVehicle(v, dt, null);
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vz -= 120 * dt;
    p.z += p.vz * dt;
    p.life -= dt;
    if (p.z <= 0) {
      addDecal(p.x, p.y, p.col);
      p.life = 0;
    }
  }
  particles = particles.filter((p) => p.life > 0);
  for (const t of tracers) t.t -= dt;
  tracers = tracers.filter((t) => t.t > 0);
  shake = Math.max(0, shake - dt * 14);
  time += dt * 0.05 * (OPTS.dayLen === "long" ? 0.5 : 1);
  if (time >= 24) {
    time -= 24;
    day++;
    toast(`Day ${day}.`);
  }
}
function updateDriving(dt) {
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
  const inp =
    OPTS.steer === "classic"
      ? { x: Math.max(-1, Math.min(1, ix)), y: Math.max(-1, Math.min(1, iy)) }
      : easyDriveInput(driving, ...driveWorldInput());
  updateVehicle(driving, dt, inp);
  player.x = driving.x;
  player.y = driving.y + 6;
  player.inB = -1;
  player.stamina = Math.min(player.maxStamina, player.stamina + 11 * dt);
  tickBody(dt, false);
  sharedTick(dt);
  if (search) {
    search.t += dt;
    if (search.t >= search.dur) {
      const sr = search;
      search = null;
      if (sr.fish) finishFishing(sr);
    }
  }
  target = null;
  ghost = null;
  if (player.health <= 0) {
    die();
    return;
  }
  const [fx, fy] = vdir(driving.ang),
    look = Math.min(60, Math.abs(driving.sp) * 0.4) * Math.sign(driving.sp);
  cam.x += (driving.x + fx * look - cam.x) * Math.min(1, dt * 5);
  cam.y += (driving.y + fy * look - cam.y) * Math.min(1, dt * 5);
  for (const ci of visibleChunks(1))
    for (const b of chunkBlds[ci]) b.alpha += (1 - b.alpha) * Math.min(1, dt * 9);
}
function die() {
  if (window.lifeDie) {
    lifeDie();
    return;
  }
  running = false;
  if(typeof perf54!=="undefined")perf54.stop();
  document.body.classList.remove("playing");
  aiming = false;
  leftHeld = false;
  attackHeld = false;
  const k = player.kills ? ` Raiders taken down: ${player.kills}.` : "";
  const why =
    {
      raiders: `was killed by raiders`,
      animal: `was killed by a wild animal`,
      thirst: `died of thirst`,
      bled: `bled out`,
      sick: `died of a fever from bad food or water`,
      starved: `starved`,
    }[player.cause] || "died";
  document.getElementById("dead-text").textContent = `${player.name} ${why} on day ${day}.${k}`;
  driving = null;
  document.getElementById("dead").style.display = "flex";
}

// ---------------- Rendering ----------------
const canvas = document.getElementById("game"),
  ctx = canvas.getContext("2d");
const buf = document.createElement("canvas"),
  bctx = buf.getContext("2d");
const lcv = document.createElement("canvas"),
  lctx = lcv.getContext("2d");
let zoom = 3,
  dpr = 1;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  canvas.style.width = innerWidth + "px";
  canvas.style.height = innerHeight + "px";
  zoom = Math.max(2, Math.floor(Math.min(canvas.width, canvas.height) / (innerHeight < 520 ? 300 : 230)));
  buf.width = Math.ceil(canvas.width / zoom);
  buf.height = Math.ceil(canvas.height / zoom);
  lcv.width = buf.width;
  lcv.height = buf.height;
}
addEventListener("resize", resize);
resize();
function darkness(h) {
  if (h >= 7 && h < 17.5) return 0;
  if (h >= 17.5 && h < 20.5) return ((h - 17.5) / 3) * 0.9;
  if (h >= 20.5 || h < 4.5) return 0.9;
  return 0.9 * (1 - (h - 4.5) / 2.5);
}
function flick(now, s) {
  return 1 + 0.06 * Math.sin(now * 0.011 + s) + 0.04 * Math.sin(now * 0.029 + s * 2.3);
}

// ---------------- Characters: looks, gear and drawing ----------------
const SKINS = ["#f2cfb0", "#e0b48e", "#c8956a", "#a8754c", "#86583a", "#5e3c26", "#432a1a"];
const HAIRS = [
  "#17110e",
  "#2e1e14",
  "#4a2e1a",
  "#6a4424",
  "#a8803a",
  "#d8b860",
  "#e8d090",
  "#8a3a1e",
  "#8a8680",
];
const TOPS_M = ["#5a4a36", "#3e4a5a", "#4a5a3a", "#5a3a3a", "#3a3a3a", "#6a5a40", "#2e3e4e", "#5a5a52"];
const TOPS_F = ["#7a3a4a", "#3a6a6a", "#5a3a6a", "#8a5a3a", "#3a4a6a", "#6a6a3a", "#8a3a3a", "#4a6a4a"];
const PANTS = ["#2f3744", "#3a3a3a", "#4a3e30", "#2a3a4a", "#4a4a52", "#3a2e2a", "#2e3a2e"];
const darkHex = (h, f = 0.75) => {
  const n = parseInt(h.slice(1), 16),
    c = (v) =>
      Math.round(v * f)
        .toString(16)
        .padStart(2, "0");
  return "#" + c(n >> 16) + c((n >> 8) & 255) + c(n & 255);
};
const rpick = (a) => a[Math.floor(Math.random() * a.length)];
function randomLook(sex) {
  sex = sex || (Math.random() < 0.5 ? "m" : "f");
  const skin = rpick(SKINS);
  let hair = rpick(HAIRS);
  let style,
    beard = false;
  if (sex === "m") {
    style = rpick(["short", "short", "short", "buzz", "buzz", "bald", "long"]);
    beard = Math.random() < 0.35;
  } else style = rpick(["long", "long", "ponytail", "braid"]); // women always have long hair
  if (style === "bald") beard = beard || Math.random() < 0.3;
  const top = rpick(sex === "m" ? TOPS_M : TOPS_F);
  return {
    sex,
    skin,
    hair,
    style,
    beard,
    jacket: top,
    jacketD: darkHex(top),
    pants: rpick(PANTS),
    boot: "#1c1714",
  };
}
function raiderLook() {
  const l = randomLook();
  const top = rpick(["#3b3a32", "#4a3b2c", "#38433a", "#2e2e2e", "#4a2e2e"]);
  l.jacket = top;
  l.jacketD = darkHex(top);
  l.mask = rpick(["#7a2620", "#2d2d2d", "#3a4a2a"]);
  return l;
}
const FLASH_LOOK = {
  sex: "m",
  skin: "#fff",
  hair: "#f4f4f4",
  style: "short",
  jacket: "#fff",
  jacketD: "#e8e8e8",
  pants: "#fff",
  boot: "#ddd",
};
// wearable gear: armour = share of incoming damage it stops
const WEAR = {
  helmet_bike: { slot: "head", armor: 0.08, col: "#3a6a9a", name: "Bike Helmet" },
  hardhat: { slot: "head", armor: 0.1, col: "#d8b030", name: "Hard Hat" },
  fire_helmet: { slot: "head", armor: 0.15, col: "#b02a20", name: "Firefighter Helmet" },
  mil_helmet: { slot: "head", armor: 0.22, col: "#4a5a3a", name: "Military Helmet" },
  vest_light: { slot: "body", armor: 0.22, col: "#36404c", name: "Ballistic Vest" },
  vest_heavy: { slot: "body", armor: 0.38, col: "#3a3e2e", name: "Plate Carrier" },
  tac_vest: { slot: "body", armor: 0.32, col: "#4a5236", name: "Tactical Vest" },
  pack_tac: { slot: "back", armor: 0, col: "#4e4a36", name: "Tactical Backpack", big: 2 },
  pack_small: { slot: "back", armor: 0, col: "#2e5a8a", name: "Daypack", big: 0 },
  pack_hiking: { slot: "back", armor: 0, col: "#a8542a", name: "Hiking Backpack", big: 1 },
  pack_mil: { slot: "back", armor: 0, col: "#5a6a3a", name: "Military Rucksack", big: 2 },
};
function drawPack(g, x, y, id, f) {
  if (!id || !WEAR[id]) return;
  const c = WEAR[id].col,
    d = darkHex(c, 0.7),
    b = WEAR[id].big,
    P = (a, bb, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x + a, y + bb, w, h);
    };
  if (f === "up") {
    P(-4, -15 - b, 8, 8 + b * 2, c);
    P(-4, -15 - b, 8, 1, d);
    P(-4,-14-b,8,1,"#f5e5b84a");
    for(const a of [-3,2]){P(a,-14-b,1,6+b,"#202729");P(a,-12,1,1,"#cdb485")}
    P(-3, -11, 6, 3, d);
    P(-2, -10, 4, 1, c);
    if (b === 2) (P(-5, -9, 1, 4, d), P(4, -9, 1, 4, d));
  } else if (f === "left" || f === "right") {
    const bx = f === "left" ? 3 : -6 - b;
    P(bx, -15 - b, 3 + b, 8 + b * 2, c);
    P(bx, -15 - b, 3 + b, 1, d);
    P(bx, -10, 3 + b, 1, d);
    P(bx+1,-14-b,1,6+b,"#1f272b");
    P(bx+1,-12,1,1,"#ceb285");P(bx,-9,3+b,1,"#ead29b45");
  } else {
    P(-4, -14, 1, 5, d);
    P(3, -14, 1, 5, d);
    if (b) P(-5, -16, 10, 2, c);
  }
}
function armorOf(e) {
  return Math.min(0.65, (e && e.head ? WEAR[e.head].armor : 0) + (e && e.body ? WEAR[e.body].armor : 0));
}

function drawWeapon(g, x, y, id, ang) {
  const Wp = WEAPONS[id];
  if (!Wp || !Wp.len) return;
  const c = Math.cos(ang),
    s = Math.sin(ang);
  const hx = x + Math.round(c * 4),
    hy = y - 9 + Math.round(s * 3);
  for (let i = 0; i <= Wp.len; i++) {
    const px = Math.round(hx + c * i),
      py = Math.round(hy + s * i);
    g.fillStyle =
      i < 2 && !Wp.ranged && id !== "knife"
        ? "#3b2a1c"
        : Wp.ranged && i < Wp.len - 3 && id !== "pistol"
          ? "#5a3e28"
          : Wp.col;
    const thick = ((id === "bat" || id === "spiked_bat") && i > Wp.len - 4) || Wp.ranged;
    g.fillRect(px, py, thick ? 2 : 1, thick ? 2 : 1);
  }
  if (id === "fire_axe") {
    const ex = Math.round(hx + c * Wp.len),
      ey = Math.round(hy + s * Wp.len);
    g.fillStyle = "#b8bcc0";
    g.fillRect(ex - 1 + Math.round(-s * 2), ey - 1 + Math.round(c * 2), 3, 3);
    g.fillStyle = "#c8302a";
    g.fillRect(ex - 1, ey - 1, 2, 2);
  }
}
function drawHelmet(g, x, y, id, f) {
  if (!id) return;
  const W_ = WEAR[id],
    c = W_.col,
    d = darkHex(c, 0.7),
    P = (a, b, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x + a, y + b, w, h);
    };
  P(-4, -23, 8, 3, c);
  P(-3, -24, 6, 1, c);
  P(-3, -23, 6, 1, darkHex(c, 1.2 > 1 ? 1 : 1));
  if (id === "hardhat") {
    P(-5, -20, 10, 1, d);
    P(-1, -24, 2, 4, darkHex(c, 0.85));
  }
  if (id === "fire_helmet") {
    P(-5, -20, 10, 1, d);
    if (f === "down") {
      P(-2, -23, 4, 3, "#e0c060");
    } else if (f === "up") P(-5, -20, 10, 2, d);
  }
  if (id === "mil_helmet") {
    P(-4, -20, 8, 1, d);
    P(-2, -23, 1, 1, d);
    P(1, -22, 1, 1, d);
  }
  if (id === "helmet_bike") {
    P(-2, -24, 1, 2, "#2a4a6a");
    P(1, -24, 1, 2, "#2a4a6a");
  }
}
function drawVest(g, x, y, id, f, side) {
  if (!id) return;
  const c = WEAR[id].col,
    d = darkHex(c, 0.75),
    P = (a, b, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x + a, y + b, w, h);
    };
  if (side) {
    P(-3, -14, 7, 7, c);
    P(-3, -14, 7, 1, d);
    if (id === "vest_heavy") {
      P(-3, -11, 7, 2, d);
      P(f === "left" ? -4 : 3, -13, 1, 5, d);
    }
    return;
  }
  if (id === "vest_heavy") {
    P(-5, -14, 10, 7, c);
    P(-6, -14, 1, 3, c);
    P(5, -14, 1, 3, c);
    P(-4, -10, 2, 2, d);
    P(-1, -10, 2, 2, d);
    P(2, -10, 2, 2, d);
    P(-5, -14, 10, 1, d);
  } else {
    P(-4, -14, 8, 7, c);
    P(-4, -14, 1, 7, d);
    P(3, -14, 1, 7, d);
    if (f === "down") P(-1, -12, 2, 1, "#c8c8c0");
  }
}
// h: {face, phase, moving, look, flash, weapon, wAng, lantern, head, body}
let CUR_H = null,
  ARMS2 = true;
function armsOnWeapon(h) {
  return ARMS2 && h.weapon && h.weapon !== "fists" && WEAPONS[h.weapon] && WEAPONS[h.weapon].len;
}
function line2(g, x0, y0, x1, y1, col, w) {
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  x1 = Math.round(x1);
  y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0),
    dy = -Math.abs(y1 - y0),
    sx = x0 < x1 ? 1 : -1,
    sy = y0 < y1 ? 1 : -1;
  let e = dx + dy;
  g.fillStyle = col;
  for (let k = 0; k < 64; k++) {
    g.fillRect(x0, y0, w, w);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * e;
    if (e2 >= dy) {
      e += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      e += dx;
      y0 += sy;
    }
  }
}
function drawHuman(g, x, y, h) {
  const L = h.flash ? FLASH_LOOK : h.look,
    f = h.face,
    side = f === "left" || f === "right",
    m = f === "left" ? -1 : 1;
  const run = h.sprint ?? (h.act === player && player?.sprint03),
    stride = h.moving ? Math.sin(h.phase) : 0;
  const lift = h.moving ? Math.cos(h.phase) ** 2 : 0,
    raised = Math.round(lift * (run ? 1.55 : 0.68));
  const { skin, hair, jacket: j, jacketD: d, pants, boot, mask } = L;
  const fem = L.sex === "f",
    a = fem ? 4 : 5,
    long = L.style === "long" || L.style === "braid",
    armed = armsOnWeapon(h);
  const ink = "#191b1e",
    deep = darkHex(pants, 0.63),
    rim = "#fff2cb45";
  const X = Math.round(x),
    Y = Math.round(y);
  x = X + (side && run ? m : 0);
  y = Y - raised;
  const p = (i, k, w, z, c) => {
    g.fillStyle = c;
    g.fillRect(x + i, y + k, w, z);
  };
  CUR_H = h;
  if (f === "up") drawWeapon(g, x, y, h.weapon, h.wAng, h.att);
  // Each boot has a planted phase and a separate return arc.
  for (const r of [-1, 1]) {
    const stride18 = stride * (1.12 - .12 * stride * stride);
    const v = stride18 * r,
      q = h.moving ? Math.max(0, Math.cos(h.phase) * r) : 0;
    const hx = X + (side ? r - 1 : r < 0 ? -4 : 1),
      fx = hx + (side ? Math.round(m * v * (run ? 3.6 : 2.55)) : 0);
    const fy = Y - 1 - Math.round(q*q * (run ? 3.6 : 1.8)) + (side ? 0 : Math.round(v * (f === "up" ? -1 : 1)));
    const kx = Math.round((hx + fx) / 2) + (side ? m * Math.round(q * (run ? 3 : 2)) : 0),
      ky = Math.round((y - 7 + fy) / 2) - 1;
    const cloth = r < 0 ? deep : pants;
    line2(g, hx, y - 7, kx, ky, cloth, 3);
    line2(g, kx, ky, fx, fy - 1, cloth, 3);
    g.fillStyle = r < 0 ? "#ffffff20" : rim;
    g.fillRect(kx, ky, 2, 1);
    g.fillStyle = boot;
    g.fillRect(fx, fy - 1, 3, 2);
    if (q < .15 && h.moving) {
      g.fillStyle="#15151660";g.fillRect(fx-1,fy+1,5,1);
      g.fillStyle=boot;
    }
    g.fillRect(fx + (side && m < 0 ? -1 : 0), fy, 4, 1);
    g.fillStyle = "#857362";
    g.fillRect(fx + (side && m < 0 ? -1 : 2), fy, 2, 1);
  }
  let w = side ? 3 : a;
  p(-w, -13, w * 2, 7, d);
  p(1 - w, -14, w * 2 - 2, 7, j);
  p(1 - w, -14, w, 1, rim);
  p(-w, -7, 2 * w, 2, ink);
  p(-w + 1, -7, 2, 2, "#68503c");
  p(1, -7, 2, 2, "#534539");
  p(-1, -7, 2, 1, "#b59c74");
  // Necrotic Crusade: túnica até o meio da coxa
  p(-w, -5, 2 * w, 2, d);
  p(1 - w, -5, 2 * w - 2, 1, j);
  if (!side) {
    p(-1, -13, 1, 6, d);
    p(0, -13, 1, 6, rim);
    for (let r of [-1, 1]) {
      p(r < 0 ? -4 : 1, -11, 3, 2, d);
      p(r < 0 ? -4 : 1, -11, 3, 1, "#fff1cf44");
    }
  } else {
    p(-2, -13, 2, 4, rim);
    p(m === 1 ? 2 : -3, -12, 1, 5, d);
  }
  if (!h.flash) {
    const n=h.act, patch=side?(m>0?-3:1):-w;
    if (h.bandit) {
      p(-w,-14,w*2,2,"#78382e");p(patch,-12,2,3,"#ab5240");
    } else if(n?.pd09||n?.cop){
      p(patch,-13,2,3,"#253752");p(patch,-12,2,1,"#edc475");
    } else if(n?.guard||n?.fac||h.head==="mil_helmet"){
      for(let i=0;i<4;i++)p((i*3)%(2*w-1)-w,-13+i,2,1,i%2?"#383f30":"#908464");
    } else if(n?.role){
      p(patch,-12,2,2,"#b19c75");p(patch,-10,2,1,d);
    }
    if(n?.id===7800903)p(1-w,-9,w*2-2,1,"#f2ce80");
    if(n?.id===7800902)p(1-w,-12,2,5,"#4b3828");
  }
  if(!h.flash){
    p(-w,-9,2*w,1,"#0e12132e");
    p(1-w,-14,2,1,"#f7eac05c");
    if(!side){p(-w,-12,1,5,"#12161460");p(w-1,-12,1,5,"#13161766")}
  }
  drawVest(g, x, y, h.body, f, side);
  if (f !== "up") drawPack(g, x, y, h.back, f);
  if (!armed) {
    for (let r of [-1, 1]) {
      if (side && r === -1) continue;
      let ax = side ? -1 : r < 0 ? -a - 1 : a - 1,
        ex = ax + (side ? Math.round(m * stride * 2) : r),
        dx = ax + (side ? Math.round(m * stride * 4) + (run ? m * 2 : 0) : 0),
        dy = -7 - (run ? 2 : 0) - Math.round(Math.max(0, r * stride) * 2);
      line2(g, x + ax, y - 13, x + ex, y - 10, d, 2);
      line2(g, x + ex, y - 10, x + dx, y + dy, j, 2);
      p(dx, dy, 2, 1, ink);
      p(dx, dy + 1, 2, 2, skin);
    }
  }
  // Collar, temples, nose, hairline and profile.
  p(-3, -15, 6, 2, "#443a2b");
  p(-2, -14, 4, 1, "#8a6946");
  p(-3, -21, 6, 6, darkHex(skin, 0.67));
  p(-2, -21, 4, 7, darkHex(skin, 0.72));
  p(-3, -20, 5, 4, skin);
  p(-2, -16, 4, 1, skin);
  if (side) {
    p(m === 1 ? 3 : -4, -18, 1, 2, skin);
    p(m === 1 ? -1 : 0, -17, 1, 1, darkHex(skin, 0.8));
    p(m === 1 ? 1 : -2, -19, 2, 1, darkHex(skin, 0.74));
    p(m === 1 ? 2 : -3, -18, 1, 1, ink);
  } else if (f === "down") {
    for (const r of [-2, 1]) {
      p(r, -19, 2, 1, darkHex(skin, 0.74));
      p(r, -18, 1, 1, ink);
    }
    p(-3,-17,1,2,darkHex(skin,.76));p(2,-17,1,2,darkHex(skin,.7));
    p(-1, -17, 1, 1, "#ffefc370");
    p(-1, -15, 2, 1, "#7c4d3c");
  }
  if (L.style !== "bald") {
    let buzz = L.style === "buzz";
    p(-3, -21, 6, buzz ? 1 : 2, hair);
    if (!buzz) {
      p(-2, -22, 4, 1, hair);
      p(-2, -21, 3, 1, rim);
    }
    if (f === "up") p(-3, -20, 6, buzz ? 3 : 5, hair);
    if (!buzz) {
      if (f !== "right") p(2, -20, 1, 2, hair);
      if (f !== "left") p(-3, -20, 1, 2, hair);
    }
    if (side) p(m === 1 ? -3 : 1, -20, 2, 4, hair);
    if (long || L.style === "ponytail") {
      if (side) p(m === 1 ? -4 : 3, -19, 2, long ? 7 : 5, hair);
      else if (f === "up") p(-2, -18, 4, long ? 7 : 6, hair);
      else for (let a of [-4, 3]) p(a, -19, 1, long ? 7 : 4, hair);
    }
  }
  if (f !== "up") {
    if (L.beard) {
      p(-2, -16, 4, 2, hair);
      p(-1, -14, 2, 1, hair);
      p(-1, -16, 2, 1, "#ffffff30");
    }
    if (mask) p(-3, -17, 6, 3, mask);
  }
  if (f === "up") {
    if (armed) drawBackArms(g, x, y, h, 0);
    drawPack(g, x, y, h.back, f);
    if (h.back) {
      p(-3, -11, 6, 1, rim);
      p(-1, -10, 2, 1, "#b59b76");
    }
  }
  drawHelmet(g, x, y, h.head, f);
  if (h.eyes && f !== "up") {
    p(-3, -19, 6, 2, ink);
    p(side ? m * 2 : -2, -18, 1, 1, nvgActive() ? "#6aff7a" : "#728385");
  }
  if (h.lantern) {
    p(5, -8, 3, 4, "#7a5a24");
    p(6, -7, 1, 2, "#ffe08a");
  }
  if (f !== "up") drawWeapon(g, x, y, h.weapon, h.wAng, h.att);
}
function drawPlayer(g, x, y) {
  const p = player;
  let a;
  if (p.swing) {
    const s = p.swing;
    a = s.ang - s.arc / 2 + s.arc * Math.min(1, s.t / s.dur);
  } else if (aiming || attackHeld || p.atkCd > 0) a = p.aimAng;
  else
    a =
      FACE_ANG[p.face] +
      (p.face === "left" ? -1 : 1) * (WEAPONS[p.weapon].ranged ? (p.sprint03 ? 0.28 : 0.44) : 0.9);
  const lk =
    p.equip.coat && COATS[p.equip.coat]
      ? { ...p.look, jacket: COATS[p.equip.coat].col, jacketD: darkHex(COATS[p.equip.coat].col) }
      : p.look;
  drawHuman(g, x, y, {
    face: p.face,
    phase: p.phase,
    moving: p.moving,
    look: lk,
    eyes: p.equip.eyes,
    att: weaponSlot() && weaponSlot().att,
    flash: p.hurtT > 0.25,
    lantern: p.lanternOn && hasItem("lantern"),
    act: p,
    weapon: p.weapon,
    wAng: a,
    head: p.equip.head,
    body: p.equip.body,
    back: p.equip.back,
  });
}
function drawRaider(g, r, x, y) {
  let a;
  if (r.wind > 0) a = r.aimAng - 1.3;
  else if (r.swingT > 0) a = r.aimAng - 1.3 + 2.6 * (1 - r.swingT / 0.2);
  else a = FACE_ANG[r.face] + 0.9;
  drawHuman(g, x, y, {
    face: r.face,
    phase: r.phase,
    moving: r.moving,
    look: r.look,
    flash: r.hurtT > 0,
    act: r, bandit: !r.fac && !r.soldier && r.equip.head!=="mil_helmet",
    weapon: r.weapon,
    wAng: a,
    head: r.equip.head,
    body: r.equip.body,
  });
  if (r.hp < r.max) {
    g.fillStyle = "#000";
    g.fillRect(x - 6, y - 28, 12, 3);
    g.fillStyle = "#b8433a";
    g.fillRect(x - 5, y - 27, Math.max(0, Math.round((10 * r.hp) / r.max)), 1);
  }
  if (r.alertT > 0 || r.wind > 0) {
    g.fillStyle = r.wind > 0 ? "#ff5a3a" : "#ffd25a";
    g.fillRect(x, y - 35, 1, 4);
    g.fillRect(x, y - 30, 1, 1);
  }
}
function drawShadow(g, x, y, rx, ry, a = 0.3) {
  g.fillStyle = `rgba(0,0,0,${a})`;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
}

function drawObj(g, o, sx, sy, now) {
  const P = (a, b, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(sx + a, sy + b, w, h);
  };
  switch (o.type) {
    case "tree": {
      let a = 1;
      if (player.y < o.sortY && Math.abs(player.x - (o.x * T + 8)) < 17 && player.y > o.y * T - 30) a = 0.45;
      g.globalAlpha = a;
      g.drawImage(treeSprites[o.v], sx + 8 - 18, sy + 14 - 44);
      g.globalAlpha = 1;
      break;
    }
    case "pcorpse":
    case "body": {
      const pl = o.pal,
        Q = (a, b, w, h, c) => P(o.dir > 0 ? a : 16 - a - w, b, w, h, c);
      Q(2, 10, 13, 4, "rgba(70,10,8,.55)");
      Q(1, 7, 4, 4, pl.skin);
      if (pl.style !== "bald") Q(1, 7, 2, 4, pl.hair);
      if (pl.style === "long" || pl.style === "braid" || pl.style === "ponytail") Q(0, 6, 2, 7, pl.hair);
      if (pl.mask) Q(3, 9, 2, 2, pl.mask);
      Q(5, 6, 6, 6, pl.jacket);
      Q(6, 11, 4, 1, pl.jacketD);
      Q(11, 7, 4, 4, pl.pants);
      Q(15, 7, 1, 4, pl.boot);
      break;
    }
    case "firetruck": {
      P(0, -4, 32, 82, "#a8221a");
      P(0, -4, 32, 3, "#c83a2a");
      P(2, 58, 28, 18, "#8a1a14");
      P(4, 62, 24, 8, "#1c242c");
      P(5, 63, 6, 2, "#3a4a58");
      for (let k = 0; k < 6; k++) P(6, 2 + k * 9, 20, 1, "#b8bcc0");
      P(6, 2, 1, 50, "#b8bcc0");
      P(25, 2, 1, 50, "#b8bcc0");
      P(3, 76, 6, 4, "#e8d070");
      P(23, 76, 6, 4, "#e8d070");
      P(12, 57, 8, 2, Math.floor(now / 400) % 2 && isPowered(o) ? "#ff4a3a" : "#5a1a14");
      P(-1, 10, 2, 8, "#151515");
      P(31, 10, 2, 8, "#151515");
      P(-1, 50, 2, 8, "#151515");
      P(31, 50, 2, 8, "#151515");
      if (o.searched) P(26, 64, 4, 10, "#1a1410");
      break;
    }
    case "fountain":
      P(0, 0, 32, 30, "#6a6a64");
      P(0, 0, 32, 2, "#8a8a84");
      P(3, 3, 26, 24, "#2e4e66");
      P(5, 5, 22, 4, "#3e6a88");
      P(13, 8, 6, 14, "#7a7a74");
      P(14, 5, 4, 4, "#9a9a94");
      if (Math.floor(now / 300) % 2) P(10, 12, 2, 1, "#8ab0c8");
      else P(20, 16, 2, 1, "#8ab0c8");
      break;
    case "shipping": {
      const c = o.c || "#8a3a2a";
      P(0, -6, 32, 20, c);
      P(0, -6, 32, 2, shade(c, 1.25));
      for (let k = 2; k < 32; k += 3) P(k, -3, 1, 16, shade(c, 0.75));
      P(0, 13, 32, 1, shade(c, 0.55));
      P(28, -2, 2, 12, shade(c, 0.6));
      if (o.searched) P(29, -2, 3, 12, "#111");
      break;
    }
    case "boat": {
      const c = o.c;
      P(2, 0, 12, 44, c);
      P(3, -2, 10, 3, c);
      P(5, -4, 6, 2, c);
      P(2, 0, 1, 44, shade(c, 0.7));
      P(13, 0, 1, 44, shade(c, 0.7));
      P(4, 6, 8, 14, "#5a4630");
      P(5, 8, 6, 8, "#2a3a4a");
      P(4, 26, 8, 14, "#6a5238");
      P(2, 44, 12, 2, "#2a2a2a");
      if (o.searched) P(6, 28, 4, 6, "#1a1410");
      break;
    }
    case "storage":
      P(1, 0, 14, 14, "#7a5a34");
      P(1, 0, 14, 3, "#8f6b40");
      P(1, 6, 14, 1, "#5a4224");
      P(6, 4, 4, 3, "#a8a8a0");
      P(7, 5, 2, 1, "#3a3a3a");
      P(1, 13, 14, 1, "#4e381f");
      if (o.code) {
        P(6, 3, 4, 2, "#9aa0a6");
        P(5, 5, 6, 5, "#c8a040");
        P(7, 7, 2, 2, "#2a2a2a");
      }
      break;
    case "stash":
      P(1, -2, 30, 16, "#6a4a2a");
      P(1, -2, 30, 4, "#8a6438");
      P(1, 2, 30, 1, "#4a321c");
      P(1, 8, 30, 1, "#5a3e22");
      P(3, -2, 2, 16, "#3a3a36");
      P(27, -2, 2, 16, "#3a3a36");
      P(14, 1, 4, 4, "#a8a8a0");
      P(15, 3, 2, 1, "#3a3a3a");
      P(1, 13, 30, 1, "#3a2614");
      if (o.code) {
        P(14, 0, 4, 2, "#9aa0a6");
        P(13, 2, 6, 5, "#c8a040");
        P(15, 4, 2, 2, "#2a2a2a");
      }
      break;
    case "cache": {
      const near = Math.hypot(player.x - (o.x * T + 8), player.y - (o.y * T + 8)) < 5 * T;
      g.globalAlpha = near ? 0.95 : 0.55;
      P(2, 6, 12, 6, "#4a3a26");
      P(4, 5, 8, 1, "#5a4830");
      P(3, 8, 2, 1, "#6a5838");
      P(10, 9, 2, 1, "#3a2c1c");
      P(7, 7, 1, 1, "#7a6a48");
      g.globalAlpha = 1;
      break;
    }
    case "pile":
      P(3, 8, 10, 6, "#4a4034");
      P(4, 7, 8, 2, "#5e5242");
      P(2, 11, 5, 3, "#6a5a3a");
      P(9, 10, 5, 4, "#3a4a5a");
      P(10, 10, 3, 1, "#5a6a7a");
      P(5, 9, 2, 1, "#8a7a5a");
      break;
    case "milcrate":
      P(1, 1, 14, 12, "#4a5236");
      P(1, 1, 14, 2, "#5e6844");
      P(1, 6, 14, 1, "#363c26");
      P(2, 1, 1, 12, "#363c26");
      P(13, 1, 1, 12, "#363c26");
      P(5, 8, 6, 3, "#2e3420");
      P(6, 9, 4, 1, "#c8c0a0");
      P(1, 13, 14, 1, "#2a2e1e");
      if (o.searched) P(2, 1, 12, 2, "#1e2214");
      break;
    case "ammobox":
      P(3, 5, 10, 8, "#4a5236");
      P(3, 5, 10, 2, "#5e6844");
      P(6, 3, 4, 2, "#2a2a22");
      P(5, 9, 6, 2, "#c8a040");
      P(3, 13, 10, 1, "#2a2e1e");
      if (o.searched) P(4, 5, 8, 1, "#1e2214");
      break;
    case "gunrack":
      P(1, -6, 14, 19, "#3a3a34");
      P(1, -6, 14, 2, "#4a4a44");
      for (let k = 0; k < (o.searched ? 1 : 4); k++) {
        P(3 + k * 3, -3, 1, 12, "#2a2a2a");
        P(3 + k * 3, 5, 2, 3, "#4a3a2a");
      }
      P(1, 12, 14, 1, "#2a2a24");
      break;
    case "sandbag":
      for (let r = 0; r < 2; r++)
        for (let k = 0; k < 4; k++)
          P((r ? 4 : 0) + k * 7, 4 + r * 4, 7, 5, (k + r) % 2 ? "#8a7a56" : "#7a6a4a");
      P(0, 12, 32, 1, "#4a3e2a");
      break;
    case "miltent":
      P(0, 2, 32, 12, "#4a5236");
      P(2, 0, 28, 3, "#5e6844");
      P(0, 13, 32, 1, "#2a2e1e");
      P(13, 5, 6, 9, "#1e2214");
      P(15, 0, 2, 2, "#363c26");
      break;
    case "lamp": {
      const on = isPowered(o);
      P(7, 2, 2, 11, "#3a3a3a");
      P(5, 12, 6, 2, "#2a2a2a");
      P(3, -4, 10, 6, on ? "#f0d890" : "#8a7a5a");
      P(4, -5, 8, 1, on ? "#fff2c0" : "#a08e6a");
      if (on) P(6, 2, 4, 1, "#ffe8a0");
      break;
    }
    case "generator": {
      const j = o.on ? Math.round(Math.sin(now * 0.08)) : 0;
      P(1, 1 + j, 14, 12, "#c8a030");
      P(1, 1 + j, 14, 2, "#e0b840");
      P(3, 4 + j, 7, 6, "#3a3a3a");
      P(4, 5 + j, 5, 1, "#5a5a5a");
      P(4, 7 + j, 5, 1, "#5a5a5a");
      P(11, -3 + j, 2, 5, "#2a2a2a");
      P(12, 4 + j, 2, 2, o.on ? "#5aff5a" : "#5a2a2a");
      P(1, 13, 14, 1, "#7a6020");
      if (o.on && Math.floor(now / 120) % 3 === 0) {
        g.fillStyle = "rgba(120,120,120,.5)";
        g.fillRect(sx + 11, sy - 7, 3, 3);
      }
      break;
    }
    case "solar":
      P(0, 6, 16, 6, "#2a2e33");
      P(1, 0, 14, 8, "#1e3a5a");
      for (let k = 0; k < 4; k++) P(1 + k * 4, 0, 1, 8, "#4a6a8a");
      P(1, 3, 14, 1, "#4a6a8a");
      P(2, 1, 3, 1, "#8ab0d0");
      P(3, 12, 2, 2, "#3a3a3a");
      P(11, 12, 2, 2, "#3a3a3a");
      break;
    case "battery": {
      P(2, 1, 12, 13, "#3a4048");
      P(2, 1, 12, 2, "#5a6068");
      P(4, -1, 2, 2, "#c8302a");
      P(10, -1, 2, 2, "#2a2a2a");
      const c = Math.round((8 * (o.charge || 0)) / 100);
      P(4, 5, 8, 6, "#1a1e22");
      P(
        4,
        11 - Math.min(6, Math.round((6 * (o.charge || 0)) / 100)),
        8,
        Math.min(6, Math.round((6 * (o.charge || 0)) / 100)),
        (o.charge || 0) > 25 ? "#5ad05a" : "#d0a03a",
      );
      break;
    }
    case "cabinet":
      P(1, -3, 14, 4, "#43301f");
      P(1, 1, 14, 13, "#5f432b");
      P(1, 1, 14, 1, "#76553a");
      P(2, 5, 12, 1, "#3a281a");
      P(2, 9, 12, 1, "#3a281a");
      P(7, 3, 2, 1, "#b0904f");
      P(7, 7, 2, 1, "#b0904f");
      P(7, 11, 2, 1, "#b0904f");
      if (o.searched) {
        P(2, 10, 12, 4, "#2a1d13");
        P(2, 13, 12, 2, "#6b4c30");
      }
      break;
    case "dresser":
      P(1, -2, 14, 3, "#4a2f22");
      P(1, 1, 14, 13, "#6a4030");
      P(2, 4, 5, 4, "#5a3424");
      P(9, 4, 5, 4, "#5a3424");
      P(2, 9, 12, 4, "#5a3424");
      P(4, 6, 1, 1, "#c8a050");
      P(11, 6, 1, 1, "#c8a050");
      P(7, 11, 2, 1, "#c8a050");
      P(10, -4, 4, 2, "#8a6a4a");
      if (o.searched) {
        P(2, 9, 12, 4, "#2a1a12");
      }
      break;
    case "fridge":
      P(2, -8, 12, 3, "#8f8e86");
      P(2, -5, 12, 19, "#b4b2a7");
      P(2, 1, 12, 1, "#7f7e77");
      P(11, -3, 1, 3, "#5d5c57");
      P(11, 3, 1, 6, "#5d5c57");
      P(3, 9, 2, 2, "#8a5a3a");
      if (o.searched) P(2, 2, 3, 12, "#1f1d1b");
      if (isPowered(o)) P(4, -3, 1, 1, "#5aff5a");
      break;
    case "crate":
      P(1, -2, 14, 3, "#8a663c");
      P(1, 1, 14, 13, "#735331");
      P(1, 1, 14, 1, "#8f6b40");
      P(1, 13, 14, 1, "#4e381f");
      for (let i = 0; i < 11; i++) {
        P(2 + i, 2 + i, 1, 1, "#55401f");
        P(13 - i, 2 + i, 1, 1, "#55401f");
      }
      if (o.searched) P(1, -2, 14, 3, "#2b2014");
      break;
    case "trash":
      P(4, 1, 8, 12, "#4c5256");
      P(6, 2, 1, 11, "#3b4043");
      P(9, 2, 1, 11, "#3b4043");
      P(4, 12, 8, 1, "#2c3033");
      if (o.searched) {
        P(10, 11, 6, 2, "#5f666a");
        P(4, 0, 8, 2, "#1d1f20");
      } else {
        P(3, -1, 10, 3, "#636a6e");
        P(7, -2, 2, 1, "#636a6e");
      }
      break;
    case "dumpster":
      P(1, -2, 30, 4, "#2f4a36");
      P(1, 2, 30, 12, "#3a5a42");
      P(1, 2, 30, 1, "#4a6e52");
      P(3, 13, 3, 2, "#151515");
      P(26, 13, 3, 2, "#151515");
      P(6, 5, 8, 1, "#2a3e30");
      P(18, 5, 8, 1, "#2a3e30");
      if (o.searched) P(2, -2, 13, 3, "#1a2a1e");
      break;
    case "bed":
      P(1, -2, 14, 31, "#4a3423");
      P(2, 4, 12, 23, "#6f6a5e");
      P(2, 4, 12, 1, "#8a8476");
      P(3, 0, 10, 4, "#aaa391");
      P(2, 16, 12, 2, "#5c5850");
      P(5, 9, 4, 2, "#5a5248");
      break;
    case "hbed":
      P(1, -1, 14, 30, "#8a9096");
      P(2, 3, 12, 24, "#d8d6ce");
      P(3, 0, 10, 4, "#f0eee6");
      P(2, 14, 12, 1, "#b8b6ae");
      P(1, 28, 2, 2, "#333");
      P(13, 28, 2, 2, "#333");
      break;
    case "sofa":
      P(1, -2, 30, 6, "#5a4232");
      P(1, 4, 30, 9, "#6b503c");
      P(1, 4, 4, 9, "#5a4232");
      P(27, 4, 4, 9, "#5a4232");
      P(6, 6, 9, 6, "#7a5c46");
      P(16, 6, 10, 6, "#7a5c46");
      break;
    case "tv":
      P(2, 6, 12, 8, "#3a2a1e");
      P(3, -2, 10, 8, "#111");
      if (isPowered(o)) {
        const f = Math.floor(now / 180) % 4;
        P(4, -1, 8, 6, ["#5a8ab0", "#6a9ac0", "#4a7aa0", "#7aaad0"][f]);
        P(5, 0, 3, 2, "#c8e0f0");
      } else {
        P(4, -1, 8, 6, "#1d2228");
        P(5, 0, 2, 1, "#3a4450");
      }
      break;
    case "table":
      P(1, 1, 14, 9, "#5c4230");
      P(1, 1, 14, 1, "#6f523b");
      P(2, 10, 2, 4, "#3b291b");
      P(12, 10, 2, 4, "#3b291b");
      P(6, 3, 2, 2, "#c9c2b4");
      P(9, 4, 3, 2, "#5a6a74");
      break;
    case "desk":
      P(1, 0, 30, 10, "#5a3e2a");
      P(1, 0, 30, 1, "#6e4e36");
      P(2, 10, 3, 4, "#3b291b");
      P(27, 10, 3, 4, "#3b291b");
      P(20, 2, 7, 5, "#d8d2c4");
      P(5, 2, 6, 4, "#2a2e33");
      P(6, -2, 5, 4, "#222");
      P(7, -1, 3, 2, isPowered(o) ? "#7ac0e8" : "#2a3038");
      if (o.searched) P(12, 7, 8, 4, "#2a1d13");
      break;
    case "counter":
      P(0, -2, 16, 4, "#7a6a58");
      P(0, 2, 16, 12, "#5d5040");
      P(0, 2, 16, 1, "#6e604e");
      if (o.container) {
        P(4, -6, 8, 5, "#3a3d40");
        P(5, -5, 6, 2, isPowered(o) ? "#6ad06a" : "#1e2a1e");
        if (o.searched) P(5, -2, 6, 1, "#c8a050");
      }
      break;
    case "shelf": {
      P(1, -6, 14, 3, "#5a5e62");
      P(1, -3, 14, 17, "#44484c");
      P(1, 3, 14, 1, "#5a5e62");
      P(1, 9, 14, 1, "#5a5e62");
      const kc = {
        food: ["#b04a3a", "#d8a630", "#4a7ab0", "#5aa060", "#e0d0a0"],
        med: ["#e8e6e0", "#c33", "#7aa0c4"],
        junk: ["#555", "#777", "#3a3a3a"],
        sports: ["#9a7448", "#c8c8c8", "#b03a3a"],
        guns: ["#2b2d2f", "#4a3a2a"],
        box: ["#8a663c", "#735331"],
        books: ["#7a3a3a", "#3a5a7a", "#5a7a3a", "#7a6a3a", "#5a3a6a"],
      }[o.kind] || ["#8a663c", "#735331"];
      const n = o.searched ? 2 : 7;
      for (let k = 0; k < n; k++) {
        g.fillStyle = kc[Math.floor(th(o.x, o.y, k) * kc.length)];
        g.fillRect(
          sx + 2 + Math.floor(th(o.x, o.y, k + 9) * 11),
          sy + (k % 3 === 0 ? -2 : k % 3 === 1 ? 4 : 10) - 1,
          2,
          3,
        );
      }
      break;
    }
    case "rack":
      if (o.kind === "guns") {
        P(1, -4, 14, 18, "#3a2e24");
        P(1, -4, 14, 1, "#4a3a2e");
        for (let k = 0; k < 4; k++) {
          P(3 + k * 3, -2, 1, 13, o.searched && k > 0 ? "#3a2e24" : "#1e1f20");
          P(3 + k * 3, 8, 2, 3, o.searched && k > 0 ? "#3a2e24" : "#5a3e28");
        }
      } else if (o.kind === "sports") {
        P(1, -2, 14, 16, "#3e4246");
        for (let k = 0; k < 3; k++) P(3 + k * 4, 0, 2, 12, o.searched ? "#3e4246" : "#9a7448");
      } else {
        P(1, -4, 14, 1, "#8a8e92");
        P(1, -4, 1, 18, "#8a8e92");
        P(14, -4, 1, 18, "#8a8e92");
        const cs = ["#7a3a3a", "#3a5a7a", "#5a7a3a", "#7a6a3a", "#4a3a5a"];
        for (let k = 0; k < 5; k++) P(2 + k * 2 + (k > 2 ? 1 : 0), -3, 2, 11, cs[(o.x + k) % cs.length]);
      }
      break;
    case "display":
      P(1, 0, 14, 13, "#5a5e62");
      P(2, 1, 12, 7, "#8fb0c0");
      P(2, 1, 12, 1, "#c8dce6");
      if (!o.searched) {
        P(4, 5, 2, 2, "#e8c050");
        P(8, 4, 2, 2, "#e8c050");
        P(11, 5, 1, 2, "#8ad8f0");
      }
      P(1, 8, 14, 5, "#44484c");
      break;
    case "locker":
      P(2, -7, 12, 21, "#4a5866");
      P(2, -7, 12, 1, "#5a6a7a");
      P(7, -7, 1, 21, "#34404c");
      for (let k = 0; k < 3; k++) {
        P(3, -5 + k * 2, 3, 1, "#34404c");
        P(9, -5 + k * 2, 3, 1, "#34404c");
      }
      P(5, 3, 1, 2, "#b0b4b8");
      P(9, 3, 1, 2, "#b0b4b8");
      if (o.searched) P(8, -6, 5, 19, "#1a1e22");
      break;
    case "safe":
      P(2, 0, 12, 14, "#3a3c3e");
      P(2, 0, 12, 1, "#5a5c5e");
      P(6, 4, 4, 4, "#6a6c6e");
      P(7, 5, 2, 2, "#2a2a2a");
      P(11, 6, 1, 3, "#8a8c8e");
      if (o.searched) P(3, 1, 10, 12, "#151617");
      break;
    case "gunsafe":
      P(2, -8, 12, 22, "#2f3a2f");
      P(2, -8, 12, 1, "#45524a");
      P(6, 0, 4, 4, "#6a6c6e");
      P(11, -2, 1, 6, "#8a8c8e");
      if (o.searched) P(3, -7, 10, 20, "#121612");
      break;
    case "toilet":
      P(4, 0, 8, 5, "#d8d6ce");
      P(5, 5, 6, 7, "#e8e6de");
      P(6, 6, 4, 4, "#b8c8d0");
      break;
    case "pew":
      P(0, 2, 32, 8, "#5a3f28");
      P(0, 0, 32, 3, "#4a3220");
      P(2, 10, 2, 4, "#3a2818");
      P(28, 10, 2, 4, "#3a2818");
      break;
    case "altar":
      P(1, 0, 30, 13, "#d8d2c4");
      P(1, 0, 30, 2, "#f0ece0");
      P(14, -8, 4, 9, "#c8a050");
      P(12, -6, 8, 2, "#c8a050");
      P(4, 3, 24, 1, "#a8302a");
      break;
    case "bench":
      P(1, 4, 30, 4, "#6a4a30");
      P(1, 0, 30, 3, "#5a3e28");
      P(3, 8, 2, 5, "#2a2a2a");
      P(27, 8, 2, 5, "#2a2a2a");
      break;
    case "pump":
      P(3, -8, 10, 22, "#8a2a22");
      P(3, -8, 10, 2, "#a83a30");
      P(5, -5, 6, 4, "#1a1e22");
      P(6, -4, 2, 1, "#5a8a5a");
      P(13, -2, 2, 10, "#222");
      P(4, 10, 8, 4, "#5a1a14");
      break;
    case "barrel": {
      P(3, 2, 10, 12, "#6a3b24");
      P(3, 1, 10, 2, "#2a1a12");
      P(3, 5, 10, 1, "#4a281a");
      P(3, 10, 10, 1, "#4a281a");
      P(4, 3, 1, 10, "#7d4a2e");
      const cols = ["#ffe08a", "#ffa340", "#e0552a", "#b8361f"];
      for (let i = 0; i < 9; i++) {
        const fx = 4 + ((i * 3 + Math.floor(now / 70)) % 8),
          fh = Math.floor(th(i, Math.floor(now / 90), 3) * 7);
        P(fx, 1 - fh, 2, fh + 1, cols[Math.min(3, Math.floor(fh / 2))]);
      }
      break;
    }
    case "carcass":
      drawCarcass(g, o, sx, sy);
      break;
    case "tower":
      drawTower(g, o, sx, sy, now);
      break;
    case "stall":
      P(0, -2, 16, 14, "#6a4a2c");
      P(0, -2, 16, 2, "#8a6a44");
      P(-1, -12, 18, 4, "#b8302a");
      P(-1, -12, 18, 1, "#d8504a");
      for (let k = 0; k < 18; k += 4) P(-1 + k, -8, 2, 2, "#e8dcc8");
      P(1, -8, 1, 7, "#4a3420");
      P(14, -8, 1, 7, "#4a3420");
      P(3, 0, 3, 3, "#c8a030");
      P(8, 1, 4, 2, "#5a8ab0");
      break;
    case "car": {
      const spr = vehSprite(o.kind || "sedan", o.c, TDA || th(o.x,o.y,818)<.09, o.x * 7 + o.y);
      g.save();
      g.translate(sx + o.w * 8, sy + o.h * 8);
      if (!o.vert) g.rotate(o.flip ? Math.PI / 2 : -Math.PI / 2);
      else if (o.flip) g.rotate(Math.PI);
      g.drawImage(spr, -spr.width / 2, -spr.height / 2);
      g.restore();
      if (o.searched) {
        g.fillStyle = "rgba(0,0,0,.35)";
        g.fillRect(sx + o.w * 8 - 2, sy + o.h * 8 - 2, 4, 4);
      }
      break;
    }
    default:
      drawDecor(g, o, sx, sy, now);
  }
}
// doors hidden under the roof (north / side walls) get a visible porch marker, and businesses a storefront sign
function drawFacade(g, b, cx, cy) {
  if (b.alpha < 0.35) return;
  g.globalAlpha = Math.min(1, b.alpha * 1.2);
  let doorXs = [];
  for (const [dx, dy] of b.doors) {
    const d = doors.get(idx(dx, dy));
    if (!d) continue;
    const sx = dx * T - cx,
      sy = dy * T - cy - HW;
    if (dy === b.y) {
      // north wall: porch canopy + door on the roof edge
      doorXs.push(sx);
      g.fillStyle = "rgba(0,0,0,.35)";
      g.fillRect(sx - 1, sy - 5, T + 2, 9);
      g.fillStyle = MATS[b.mat].cap;
      g.fillRect(sx - 1, sy - 6, T + 2, 3);
      g.fillStyle = d.open ? "#141010" : "#6a4a2c";
      g.fillRect(sx + 3, sy - 3, 10, 7);
      if (!d.open) {
        g.fillStyle = "#4e3420";
        g.fillRect(sx + 7, sy - 3, 1, 7);
        g.fillStyle = "#c4a35e";
        g.fillRect(sx + 10, sy, 1, 1);
      }
      g.fillStyle = "#5a4a3a";
      g.fillRect(sx + 4, sy - 8, 8, 2); // mat
    } else if (dy !== b.y + b.h - 1) {
      // side wall
      const left = dx === b.x,
        mx = left ? sx - 3 : sx + T - 3;
      g.fillStyle = MATS[b.mat].cap;
      g.fillRect(mx, sy + 1, 6, T - 2);
      g.fillStyle = d.open ? "#141010" : "#6a4a2c";
      g.fillRect(mx + 1, sy + 3, 4, T - 6);
    }
  }
  if (b.name) {
    if (!b.signCv) b.signCv = makeSign(b);
    const sw = b.signCv.width,
      bx = b.x * T - cx,
      front = b.front;
    let x = Math.round(bx + (b.w * T - sw) / 2),
      y;
    if (front === "N") {
      y = b.y * T - cy - 4 - HW;
      for (const dx of doorXs)
        if (x < dx + T + 2 && x + sw > dx - 2) {
          x = dx + T / 2 < bx + (b.w * T) / 2 ? dx + T + 3 : dx - sw - 3;
        }
      x = Math.max(bx + 1, Math.min(bx + b.w * T - sw - 1, x));
      y += 6;
    } else y = (b.y + b.h - 1) * T - cy - 12;
    g.fillStyle = "rgba(0,0,0,.35)";
    g.fillRect(x + 1, y + 1, sw, b.signCv.height);
    g.drawImage(b.signCv, x, y);
  }
  g.globalAlpha = 1;
}
function drawDoor(g, d, sx, sy) {
  if (d.gate) {
    drawGate(g, d, sx, sy);
    return;
  }
  const b = d.b >= 0 ? buildings[d.b] : null;
  g.drawImage(doorSprite(b ? b.mat : 8, wallFlags(d.x, d.y), d.open), sx, sy - HW);
  drawDoorLock(g, d, sx, sy);
}
function drawDoorOld(g, d, sx, sy) {
  const b = d.b >= 0 ? buildings[d.b] : null,
    fr = MATS[b ? b.mat : 8].cap;
  const side = b
    ? d.x === b.x || d.x === b.x + b.w - 1
    : !(isWallish(d.x - 1, d.y) || isWallish(d.x + 1, d.y)) &&
      (isWallish(d.x, d.y - 1) || isWallish(d.x, d.y + 1));
  if (side) {
    // door in a side wall, seen from above
    if (d.open) {
      g.fillStyle = "#6a4a2c";
      g.fillRect(sx + 3, sy, 10, 2);
    } else {
      g.fillStyle = "#664629";
      g.fillRect(sx + 3, sy, 10, T);
      g.fillStyle = "#523822";
      g.fillRect(sx + 7, sy, 1, T);
    }
    return;
  }
  if (d.open) {
    g.fillStyle = "#1a1410";
    g.fillRect(sx, sy + 5, 2, 11);
    g.fillStyle = "#6a4a2c";
    g.fillRect(sx + 1, sy + 5, 2, 11);
    g.fillStyle = fr;
    g.fillRect(sx + T - 2, sy + 5, 2, 11);
  } else {
    g.fillStyle = fr;
    g.fillRect(sx, sy + 5, T, 11);
    g.fillStyle = "#664629";
    g.fillRect(sx + 2, sy + 5, 12, 11);
    g.fillStyle = "#523822";
    g.fillRect(sx + 5, sy + 5, 1, 11);
    g.fillRect(sx + 9, sy + 5, 1, 11);
    g.fillStyle = "#c4a35e";
    g.fillRect(sx + 11, sy + 10, 1, 2);
  }
}

function render(now) {
  const bw = buf.width,
    bh = buf.height,
    g = bctx;
  let cx = Math.round(cam.x - bw / 2),
    cy = Math.round(cam.y - bh / 2);
  if (shake > 0 && OPTS.shake) {
    cx += Math.round((Math.random() - 0.5) * shake * 2);
    cy += Math.round((Math.random() - 0.5) * shake * 2);
  }
  cx = Math.max(0, Math.min(W * T - bw, cx));
  cy = Math.max(0, Math.min(H * T - bh, cy));
  viewX = cx;
  viewY = cy;
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#000";
  g.fillRect(0, 0, bw, bh);
  // ground chunks
  const c0x = Math.floor(cx / (CH * T)),
    c1x = Math.floor((cx + bw) / (CH * T)),
    c0y = Math.floor(cy / (CH * T)),
    c1y = Math.floor((cy + bh) / (CH * T));
  for (let yy = c0y; yy <= c1y; yy++)
    for (let xx = c0x; xx <= c1x; xx++) {
      if (xx >= NCX || yy >= NCY) continue;
      g.drawImage(getChunk(yy * NCX + xx), xx * CH * T - cx, yy * CH * T - cy);
    }
  drawNaves04(g,cx,cy,bw,bh);
  blackridge50.paint(g,cx,cy,bw,bh);
  // drawables
  const list = [];
  if(typeof grid53!=="undefined")grid53.queue(list,cx,cy,bw,bh);
  const M = 48;
  const vis = visibleChunks(1),
    seenB = new Set();
  for (const ci of vis) {
    for (const o of chunkObjs[ci]) {
      const sx = o.x * T - cx,
        sy = o.y * T - cy;
      if (sx > -M && sx < bw + M && sy > -M && sy < bh + M) list.push({ y: o.sortY, k: 0, o, sx, sy });
    }
    for (const d of chunkDoors[ci]) {
      const sx = d.x * T - cx,
        sy = d.y * T - cy;
      if (sx > -T && sx < bw + T && sy > -T && sy < bh + HW + T)
        list.push({ y: d.y * T + (d.gate ? 12 : d.open ? 10 : 16), k: 1, d, sx, sy });
    }
    for (const b of chunkBlds[ci]) {
      if (seenB.has(b)) continue;
      seenB.add(b);
      const sx = b.x * T - 2 - cx,
        sy = b.y * T - 6 - HW - cy;
      if (b.alpha > 0.01 && sx < bw && sy < bh && sx + b.w * T + 4 > 0 && sy + b.h * T + HW + 6 > 0) {
        if (!b.roofCv) b.roofCv = makeRoof(b);
        const ry = (b.y + b.h - 1) * T + 16.5;
        list.push({ y: ry, k: 2, b, sx, sy });
        list.push({ y: ry + 0.2, k: 5, b });
      }
    }
  }
  {
    const tx0 = Math.floor(cx / T) - 1,
      tx1 = Math.floor((cx + bw) / T) + 1,
      ty0 = Math.floor(cy / T) - 1,
      ty1 = Math.floor((cy + bh + HW) / T) + 1;
    for (let ty = Math.max(0, ty0); ty <= Math.min(H - 1, ty1); ty++)
      for (let tx = Math.max(0, tx0); tx <= Math.min(W - 1, tx1); tx++) {
        const t = map[ty * W + tx];
        if ((t === TL.WALL || t === TL.WINDOW) && !blackridge50.solid(tx,ty)) list.push({ y: ty * T + 16, k: 7, tx, ty });
      }
  }
  if (!driving) list.push({ y: player.onTower ? player.y + 20 : player.y, k: 3 });
  for (const v of vehicles) {
    const sx = v.x - cx,
      sy = v.y - cy;
    if (sx > -60 && sx < bw + 60 && sy > -60 && sy < bh + 60) list.push({ y: v.y + 8, k: 6, v, sx, sy });
  }
  for (const n of npcs) {
    if (n.dead || !n.active) continue;
    const sx = Math.round(n.x - cx),
      sy = Math.round(n.y - cy);
    if (sx > -M && sx < bw + M && sy > -M - 30 && sy < bh + M)
      list.push({ y: n.state === "tower" ? n.y + 20 : n.y, k: 9, n, sx, sy });
  }
  for (const a of animals) {
    const sx = Math.round(a.x - cx),
      sy = Math.round(a.y - cy);
    if (sx > -M && sx < bw + M && sy > -M && sy < bh + M) list.push({ y: a.y, k: 8, a, sx, sy });
  }
  for (const r of raiders) {
    const sx = Math.round(r.x - cx),
      sy = Math.round(r.y - cy);
    if (sx > -M && sx < bw + M && sy > -M && sy < bh + M) list.push({ y: r.y, k: 4, r, sx, sy });
  }
  for (const it of list) {
    if (it.k === 0) {
      const o = it.o;
      if (o.type === "tree") drawShadow(g, it.sx + 10, it.sy + 13, 13, 4, 0.28);
      else if (o.type === "car" || o.type === "dumpster" || o.type === "shipping")
        drawShadow(g, it.sx + o.w * 8 + 1, it.sy + o.h * T - 1, o.w * 8 + 1, 3, 0.3);
      else if (o.type === "pump" || o.type === "barrel" || o.type === "trash" || o.type === "crate")
        drawShadow(g, it.sx + 8, it.sy + 14, 6, 2, 0.3);
    } else if (it.k === 4) drawShadow(g, it.sx, it.sy, 5, 2, 0.35);
  }
  if (!driving) drawShadow(g, player.x - cx, player.y - cy, 5, 2, 0.35);
  if (aiming && !scoped()) {
    const Wp = WEAPONS[player.weapon],
      ox = player.x - cx,
      oy =
        player.y -
        10 -
        cy -
        (ARMS2 && Wp.ranged ? (player.face === "left" || player.face === "right" ? 5 : 3) : 0),
      a = player.aimAng;
    g.fillStyle = "rgba(255,226,170,.55)";
    if (Wp.ranged) {
      const m = mouseWorld(),
        Lr = Math.min(Wp.range, Math.hypot(m.x - player.x, m.y - player.y + 10)),
        sp = Wp.spread / mod("accuracy");
      for (let s = 8; s < Lr; s += 3)
        g.fillRect(Math.round(ox + Math.cos(a) * s), Math.round(oy + Math.sin(a) * s), 1, 1);
      g.fillStyle = "rgba(255,226,170,.22)";
      for (const e of [-sp, sp])
        for (let s = 10; s < Lr; s += 5)
          g.fillRect(Math.round(ox + Math.cos(a + e) * s), Math.round(oy + Math.sin(a + e) * s), 1, 1);
    } else {
      const Rr = Wp.range + 4;
      for (let t = -Wp.arc / 2; t <= Wp.arc / 2; t += 0.09)
        g.fillRect(
          Math.round(ox + Math.cos(a + t) * Rr),
          Math.round(oy + 4 + Math.sin(a + t) * Rr * 0.8),
          1,
          1,
        );
    }
  }
  list.sort((a, b) => a.y - b.y);
  for (const it of list) {
    if(it.k===53)grid53.draw(g,it);
    else if (it.k === 0) drawObj(g, it.o, it.sx, it.sy, now);
    else if (it.k === 1) drawDoor(g, it.d, it.sx, it.sy);
    else if (it.k === 2) {
      g.globalAlpha =
        it.b.alpha * roofOcclude(it.b, it.sx + cx, it.sy + cy, it.b.roofCv.width, it.b.roofCv.height);
      g.drawImage(it.b.roofCv, it.sx, it.sy);
      g.globalAlpha = 1;
    } else if (it.k === 4) drawRaider(g, it.r, it.sx, it.sy);
    else if (it.k === 5) drawFacade(g, it.b, cx, cy);
    else if (it.k === 6) drawVehicle(g, it.v, it.sx, it.sy);
    else if (it.k === 9) {
      drawShadow(g, it.sx, it.sy, 5, 2, 0.35);
      drawNPC(g, it.n, it.sx, it.sy);
    } else if (it.k === 8) {
      drawShadow(g, it.sx, it.sy, ANIMALS[it.a.kind].w / 2, 2, 0.3);
      drawAnimal(g, it.a, it.sx, it.sy);
    } else if (it.k === 7) {
      if (drawCastleWall06(g,it.tx,it.ty,cx,cy)) continue;
      const x = it.tx,
        y = it.ty,
        i = y * W + x,
        spr = wallSprite(mat[i], wallFlags(x, y), map[i] === TL.WINDOW, x + y);
      const px = x * T + 8,
        behind = !driving && it.y > player.y && y * T - HW < player.y && Math.abs(px - player.x) < 26;
      if (behind) g.globalAlpha = 0.32;
      g.drawImage(spr, x * T - cx, y * T - HW - cy);
      rooms43.wall(g,x,y,x*T-cx,y*T-HW-cy);
      commerce44.wall(g,x,y,x*T-cx,y*T-HW-cy);
      if(mat[i]===8 && type23(i))finishWall23(g,type23(i),x*T-cx,y*T-cy);
      if (behind) g.globalAlpha = 1;
    } else drawPlayer(g, Math.round(player.x - cx), Math.round(player.y - cy - (player.onTower ? 26 : 0)));
  }
  for (const p of particles) {
    g.fillStyle = p.col;
    g.fillRect(Math.round(p.x - cx), Math.round(p.y - p.z - cy), 1, 1);
  }
  for (const t of tracers) {
    g.strokeStyle = `rgba(255,230,150,${t.t / 0.07})`;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(t.x1 - cx, t.y1 - cy);
    g.lineTo(t.x2 - cx, t.y2 - cy);
    g.stroke();
  }
  if (player.flashT > 0 && !ARMS2) {
    const a = player.aimAng;
    g.fillStyle = "#ffe9a0";
    g.fillRect(
      Math.round(player.x - cx + Math.cos(a) * 9) - 1,
      Math.round(player.y - 10 - cy + Math.sin(a) * 6) - 1,
      3,
      3,
    );
  }
  if (ghost) {
    const gx = ghost.gx * T - cx,
      gy = ghost.gy * T - cy,
      p = ghost.p;
    if (p.id !== "scrap") {
      g.globalAlpha = 0.55;
      preview22(g,p,gx,gy);
      g.globalAlpha = 1;
    }
    g.strokeStyle = ghost.ok ? "rgba(110,230,110,.95)" : "rgba(240,80,60,.95)";
    g.lineWidth = 1;
    g.strokeRect(gx + 0.5, gy + 0.5, ghost.w * T - 1, ghost.h * T - 1);
  }

  sanctuary04(g,cx,cy,now);g.fillStyle = `rgba(18,22,30,${0.03 + 0.11 * darkness(time)})`;
  g.fillRect(0, 0, bw, bh);
  const dusk = Math.max(0, 1 - Math.abs(time - 18.3) / 1.6);
  if (dusk > 0) {
    g.fillStyle = `rgba(230,110,40,${0.13 * dusk})`;
    g.fillRect(0, 0, bw, bh);
  }
  if (player.inB < 0) {
    g.save();
    for (const [xx, yy, dir] of lines05) {
      const x = xx * 16 + 8 - cx,
        y = yy * 16 + 10 - cy;
      if (x < -265 || x > bw + 40 || y < -50 || y > bh + 100) continue;
      g.save();
      g.translate(x, y);
      g.scale(dir, 1);
      const box = (a, b, c, d, k) => {
        g.fillStyle = k;
        g.fillRect(a, b, c, d);
      };
      if (dir === 1) {
        for (let j = 0; j < 240; j++) {
          if (Math.abs(x + j - (player.x - cx)) < 10 && Math.abs(y - 25 - (player.y - cy - 10)) < 22)
            continue;
          const k = j / 240,
            u = Math.floor(Math.sin(k * Math.PI) * 12);
          box(j, -35 + u, 1, 1, "#101514cc");
          if (j < 76 || j > 133)
            box(
              j,
              -32 + Math.floor(u * 0.65 + (j < 76 ? (j * j) / 260 : (240 - j) ** 2 / 380)),
              1,
              1,
              "#131718d9",
            );
        }
      }
      box(-2, -37, 3, 38, "#181b1c");
      box(-1, -36, 1, 30, "#565147");
      box(-3, -5, 5, 6, "#222322");
      box(-5, -35, 10, 2, "#302d27");
      box(0, -31, 12, 2, "#22282a");
      box(8, -31, 7, 3, "#1a2020");
      box(9, -28, 5, 1, "#4e5758");
      box(-3, -17, 5, 6, "#998968");
      box(-2, -15, 3, 1, "#463429");
      box(-1, -7, 1, 2, "#823d29");
      g.restore();
    }
    g.restore();
  }

  const dk = darkness(time) * (nvgActive() ? 0.15 : 1);
  if (dk > 0.01) {
    const lights = [];wax04(lights,cx,cy,now);
    for (const ci of vis)
      for (const o of chunkObjs[ci])
        if (o.light && o.type!=="lamp" && (o.type !== "campfire" || o.lit))
          lights.push({
            x: o.x * T + 8 - cx,
            y: o.y * T - 2 - cy, lift:10,
            r: 78 * flick(now, o.seed),
            a: 1,
            warm: 0.32,
          });
    const px = player.x - cx,
      py = player.y - 10 - cy;
    if (player.lanternOn && hasItem("lantern"))
      lights.push({ x: px, y: py, lift:10, r: 92 * flick(now, 3), a: 1, warm: 0.22 });
    if (gunLightOn()) {
      const la =
        aiming || attackHeld || player.atkCd > 0 || touchScope ? player.aimAng : FACE_ANG[player.face];
      lights.push({x:px,y:py,lift:10,r:136,a:.96,warm:.12,angle:la});
    }
    if (player.flashT > 0) lights.push({ x: px, y: py, lift:10, r: 85, a: 1, warm: 0.5 });
    if (player.matchT > 0) {
      g.fillStyle = "#ffc36c";
      g.fillRect(Math.round(px) + 4, Math.round(py) - 1, 1, 2);
    }
    if (player.matchT > 0)
      lights.push({
        x: px,
        y: py, lift:10,
        r: 46 * flick(now * 1.8, 7) * Math.min(1, player.matchT / 2),
        a: 1,
        warm: 0.25,
      });

    for (const b of seenB)
      if (poweredB.has(b.id)||(typeof blackridge52!=="undefined"&&blackridge52.buildingPowered(b))) {
        for (let yy = b.y + 2; yy < b.y + b.h - 1; yy += 6)
          for (let xx = b.x + 2; xx < b.x + b.w - 1; xx += 6)
            lights.push({ x: xx * T + 8 - cx, y: yy * T + 8 - cy, r: 72, a: 0.95, warm: 0.18 });
      }
    for (const ci of vis)
      for (const o of chunkObjs[ci])
        if (o.type === "lamp" && isPowered(o))
          lights.push({ x: o.x * T + 8 - cx, y: o.y * T - cy, lift:8, r: 80, a: 1, warm: 0.3 });
        else if (o.type === "floodlight" && isPowered(o))
          lights.push({ x: o.x * T + 8 - cx, y: o.y * T - cy, lift:16, r: 176, a: 1, warm: 0.04 });
    if(typeof blackridge51!=="undefined")lights.push(...blackridge51.lights(cx,cy,bw,bh));
    night36(g,lights,cx,cy,dk);
  }
  drawWeather(g, bw, bh, now, cx, cy);
  ctx.imageSmoothingEnabled = false;
  if (scoped()) {
    const mg = scopeInfo().mag,
      sw = bw / mg,
      sh = bh / mg;
    ctx.drawImage(buf, (bw - sw) / 2, (bh - sh) / 2, sw, sh, 0, 0, bw * zoom, bh * zoom);
    drawScopeOverlay(ctx);
    return;
  }
  ctx.drawImage(buf, 0, 0, bw * zoom, bh * zoom);
  const S = (wx, wy) => [(wx - cx) * zoom, (wy - cy) * zoom];
  const fz = innerHeight < 520 ? 10 : 14;
  ctx.font = `${Math.round(fz * dpr)}px 'Pixelify Sans', monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  if (target) {
    let label, wx, wy;
    if (target.kind === "door") {
      label =
        (target.ref.code && !target.ref.known ? "Locked " : "") +
        (target.ref.open ? "Close" : "Open") +
        " " +
        (target.ref.gate ? "gate" : "door");
      wx = target.ref.x * T + 8;
      wy = target.ref.y * T - 2;
    } else if (target.kind === "blackridge51") {
      label = "Inspect " + target.ref.name;
      wx = target.ref.x * T + 8;
      wy = target.ref.y * T - 6;
    } else if (target.kind === "act") {
      const o = target.ref;
      wx = o.x * T + o.w * 8;
      wy = o.type === "field53" ? (o.y + 1) * T - (o.part ? 47 : 84) : o.y * T - 6;
      label = o.type==="field53" ? (o.part?"Substation":"Transmission tower")+" / "+o.name :
        o.type === "pump"
          ? typeof pumpLeft === "function" && pumpLeft(o) <= 0
            ? "Gas pump (dry)"
            : "Use the gas pump"
          : o.type === "hatch"
            ? "Open the bunker hatch"
            : o.type === "ladder"
              ? "Climb the ladder out"
              : o.type === "stairs"
                ? o.roof
                  ? "Stairs down"
                  : "Use the stairs"
                : o.type === "generator"
                  ? o.on
                    ? "Turn generator off"
                    : "Turn generator on"
                  : o.type === "battery"
                    ? `Battery (${Math.round(o.charge)}%)`
                    : o.type === "solar"
                      ? "Check solar panel"
                      : o.type === "storage"
                        ? o.code && !o.known
                          ? "Storage box (locked)"
                          : "Open storage box"
                        : o.type === "stash"
                          ? o.code && !o.known
                            ? "Wooden chest (locked)"
                            : "Open wooden chest"
                          : o.type === "cache"
                            ? "Dig up buried stash"
                            : o.type === "pile"
                              ? "Pick up dropped items"
                              : o.type === "pcorpse"
                                ? "Recover your belongings"
                                : o.type === "campfire"
                                  ? o.lit
                                    ? "Campfire — cook, boil water"
                                    : "Campfire"
                                  : o.type === "toilet"
                                    ? "Drink from toilet tank"
                                    : o.type === "collector"
                                      ? `Rain collector (${Math.floor(o.water || 0)} water)`
                                      : o.type === "tower"
                                        ? "Climb the watchtower"
                                        : o.type === "tent" || o.type === "miltent"
                                          ? "Sleep in tent"
                                          : "Sleep";
    } else if (target.kind === "npc") {
      const n = target.ref;
      label = n.parish04 ? `Talk — ${n.name}` : n.role === "trader" ? `Talk / trade — ${n.name}` : `Talk — ${n.name}`;
      wx = n.x;
      wy = n.y - 30;
    } else if (target.kind === "veh") {
      const v = target.ref,
        K = VEH_KINDS[v.kind];
      label = `${K.name} — ${K.trailer ? "open" : "drive / trunk / fuel"}`;
      wx = v.x;
      wy = v.y - Math.max(K.w, K.h) / 2 - 4;
    } else if (target.kind === "water") {
      label = target.sea ? "Salt water" : "Drink";
      wx = player.x;
      wy = player.y - 26;
    } else {
      const o = target.ref,
        nm = OBJ_NAMES[o.type] || "Container";
      label = o.searched
        ? storableObj(o)
          ? storeLabel(o, nm)
          : `${nm} (empty)`
        : o.type === "carcass"
          ? `Butcher ${ANIMALS[o.kind].name}`
          : `Search ${nm}`;
      wx = o.x * T + o.w * 8;
      wy = o.y * T - (["fridge", "locker", "gunsafe", "pump"].includes(o.type) ? 10 : 4);
    }
    const key = document.body.classList.contains("touch") ? "USE" : "E";
    const [sx, sy] = S(wx, wy);
    const txt = `[${key}] ${label}`;
    const w = ctx.measureText(txt).width + 12 * dpr;
    ctx.fillStyle = "rgba(10,8,7,.85)";
    ctx.fillRect(sx - w / 2, sy - (fz + 6) * dpr, w, (fz + 5) * dpr);
    ctx.fillStyle = "#eadfce";
    ctx.fillText(txt, sx, sy - 3 * dpr);
  }
  if (ghost && (ghost.why || ghost.p.id === "scrap")) {
    const [sx, sy] = S(ghost.gx * T + ghost.w * 8, ghost.gy * T - 3);
    const txt =
      ghost.p.id === "scrap" && ghost.ok
        ? `Scrap ${ghost.tgt.name} → ${Object.entries(ghost.tgt.yield)
            .map(([k, v]) => v + " " + ITEMS[k].name)
            .join(", ")}`
        : ghost.why;
    const w = ctx.measureText(txt).width + 12 * dpr;
    ctx.fillStyle = "rgba(10,8,7,.85)";
    ctx.fillRect(sx - w / 2, sy - (fz + 6) * dpr, w, (fz + 5) * dpr);
    ctx.fillStyle = ghost.ok ? "#bfe8b0" : "#f0a090";
    ctx.fillText(txt, sx, sy - 3 * dpr);
  }
  {
    const hm = markers.find((m) => m.home);
    if (hm) {
      const [hx, hy] = S(hm.x, hm.y),
        Wc = canvas.width,
        Hc = canvas.height,
        pad = 40 * dpr;
      if (hx < 0 || hy < 0 || hx > Wc || hy > Hc) {
        const [px, py] = S(player.x, player.y - 10),
          a = Math.atan2(hy - py, hx - px);
        let ex = Wc / 2 + Math.cos(a) * Wc,
          ey = Hc / 2 + Math.sin(a) * Hc;
        const t = Math.min(
          (Wc / 2 - pad) / Math.abs(Math.cos(a) || 1e-6),
          (Hc / 2 - pad) / Math.abs(Math.sin(a) || 1e-6),
        );
        ex = Wc / 2 + Math.cos(a) * t;
        ey = Hc / 2 + Math.sin(a) * t;
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(a);
        ctx.fillStyle = "rgba(232,192,80,.85)";
        ctx.beginPath();
        ctx.moveTo(12 * dpr, 0);
        ctx.lineTo(-6 * dpr, -8 * dpr);
        ctx.lineTo(-6 * dpr, 8 * dpr);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#e8c050";
        ctx.font = `${Math.round(12 * dpr)}px 'Pixelify Sans', monospace`;
        ctx.fillText(
          `Home ${Math.round(Math.hypot(hm.x - player.x, hm.y - player.y) / T)}m`,
          ex - Math.cos(a) * 26 * dpr,
          ey - Math.sin(a) * 22 * dpr + 6 * dpr,
        );
      }
    }
  }
  if (search) {
    const [sx, sy] = S(player.x, player.y - 26);
    const w = 40 * dpr,
      h = 6 * dpr;
    ctx.fillStyle = "#000";
    ctx.fillRect(sx - w / 2 - dpr, sy - h - dpr, w + 2 * dpr, h + 2 * dpr);
    ctx.fillStyle = search.fish ? "#5a9ad0" : "#d69a4c";
    ctx.fillRect(sx - w / 2, sy - h, w * (search.t / search.dur), h);
  }
}

// ---------------- World map overlay ----------------
const mapCv = document.getElementById("worldmap"),
  mctx = mapCv.getContext("2d");
function setHome() {
  const old = markers.find((m) => m.home);
  if (old && Math.hypot(old.x - player.x, old.y - player.y) < 4 * T) {
    markers.splice(markers.indexOf(old), 1);
    toast("Home marker removed.");
    return;
  }
  if (old) markers.splice(markers.indexOf(old), 1);
  const b = player.inB >= 0 ? buildings[player.inB] : null;
  markers.push({
    x: b ? (b.x + b.w / 2) * T : player.x,
    y: b ? (b.y + b.h / 2) * T : player.y,
    home: true,
    label: "Home",
  });
  toast(
    b
      ? `This ${buildingName(b).toLowerCase()} is home now. It's marked on your map.`
      : "Home marked on your map.",
  );
}
function mapClick(e) {
  if (!mapView) return;
  const r = mapCv.getBoundingClientRect();
  const mx = (e.clientX - r.left) * dpr,
    my = (e.clientY - r.top) * dpr;
  const wx = ((mx - mapView.ox) / mapView.s) * T,
    wy = ((my - mapView.oy) / mapView.s) * T;
  if (wx < 0 || wy < 0 || wx > W * T || wy > H * T) return;
  const near = markers.find(
    (m) => Math.hypot(((m.x - wx) / T) * mapView.s, ((m.y - wy) / T) * mapView.s) < 12 * dpr,
  );
  if (near) {
    markers.splice(markers.indexOf(near), 1);
    return;
  }
  if (markers.length >= 40) {
    toast("Too many markers.");
    return;
  }
  markers.push({ x: wx, y: wy, home: false, label: "#" + (markers.filter((m) => !m.home).length + 1) });
}
// map camera: s = screen px per tile, cx/cy = tile at the centre. Pinch / drag / wheel move it.
let mapCam = null;
function mapFitS(cw, chh) {
  return Math.min((cw - 40 * dpr) / W, (chh - 110 * dpr) / H);
}
function mapPreset(cw, chh) {
  return mapZoom === 0
    ? { s: mapFitS(cw, chh), cx: W / 2, cy: H / 2 }
    : { s: (mapZoom === 1 ? 3 : 6) * dpr, cx: player.x / T, cy: player.y / T };
}
function mapClamp(cw, chh) {
  const lo = mapFitS(cw, chh) * 0.9,
    hi = 14 * dpr;
  mapCam.s = Math.max(lo, Math.min(hi, mapCam.s));
  mapCam.cx = Math.max(0, Math.min(W, mapCam.cx));
  mapCam.cy = Math.max(0, Math.min(H, mapCam.cy));
}
function mapZoomAt(f, px, py) {
  // zoom by f keeping the point under (px,py) — device pixels — in place
  if (!mapCam) return;
  const cw = mapCv.width,
    chh = mapCv.height,
    s0 = mapCam.s;
  const wx = mapCam.cx + (px - cw / 2) / s0,
    wy = mapCam.cy + (py - chh / 2 - 20 * dpr) / s0;
  mapCam.s = s0 * f;
  mapClamp(cw, chh);
  const s = mapCam.s;
  mapCam.cx = wx - (px - cw / 2) / s;
  mapCam.cy = wy - (py - chh / 2 - 20 * dpr) / s;
  mapClamp(cw, chh);
  document.getElementById("map-zoom").textContent =
    "Zoom: " + (s < mapFitS(cw, chh) * 1.3 ? "world" : s < 4.5 * dpr ? "area" : "close");
}
function toggleMap(force) {
  const abrir = force !== undefined ? force : !mapOpen;
  if (abrir && !mapOpen) closePanels();
  mapOpen = abrir;
  if (mapOpen) mapCam = null;
  mapCv.style.display = mapOpen ? "block" : "none";
  document.getElementById("map-ui").style.display = mapOpen ? "flex" : "none";
}
// cada rótulo ou ícone ocupa um lugar livre perto do ponto certo
let mapTags59 = [];
function mapSpot59(x, y, w, h) {
  const livre = (a, b) =>
    !mapTags59.some((t) => Math.abs(t[0] - a) * 2 < t[2] + w + 2 && Math.abs(t[1] - b) * 2 < t[3] + h + 2);
  let p = [x, y];
  busca: for (let r = 0; r <= 48 * dpr; r += 3 * dpr)
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]])
      if (livre(x + dx * r, y + dy * r)) {
        p = [x + dx * r, y + dy * r];
        break busca;
      }
  mapTags59.push([p[0], p[1], w, h]);
  return p;
}
function renderMap(now) {
  const cw = Math.floor(innerWidth * dpr),
    chh = Math.floor(innerHeight * dpr);
  if (mapCv.width !== cw || mapCv.height !== chh) {
    mapCv.width = cw;
    mapCv.height = chh;
  }
  const g = mctx;
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#0b0a09";
  g.fillRect(0, 0, cw, chh);
  const ptx = player.x / T,
    pty = player.y / T;
  if (!mapCam) mapCam = mapPreset(cw, chh);
  mapClamp(cw, chh);
  const s = mapCam.s,
    ox = cw / 2 - mapCam.cx * s,
    oy = chh / 2 + 20 * dpr - mapCam.cy * s;
  g.drawImage(minimap, ox, oy, W * s, H * s);
  if(typeof blackridge52!=="undefined")blackridge52.drawGrid(g,ox,oy,s,dpr);
  g.strokeStyle = "#3a322a";
  g.lineWidth = 2 * dpr;
  g.strokeRect(ox, oy, W * s, H * s);
  g.textAlign = "center";
  g.textBaseline = "middle";
  mapTags59 = [];
  for (const r of regions) {
    let x = ox + (r.x + r.w / 2) * s,
      y = oy + (r.y + r.h / 2) * s;
    const fs = r.kind === "city" ? 15 : r.kind === "town" ? 12 : 10;
    g.font = `${r.kind === "city" ? "600 " : ""}${Math.round(fs * dpr)}px 'Pixelify Sans', monospace`;
    const fz = r.faction && factionAlive();
    const col = fz ? "#ff6a5a" : r.kind === "city" ? "#f0e6d6" : r.kind === "town" ? "#cfc4b4" : "#e8c070";
    const nm = fz ? r.name + " ☠ militia" : r.name;
    const tw = g.measureText(nm).width + 8 * dpr;
    [x, y] = mapSpot59(x, y, tw, fs * dpr * 1.5);
    g.fillStyle = "rgba(10,8,7,.7)";
    g.fillRect(x - tw / 2, y - fs * dpr * 0.75, tw, fs * dpr * 1.5);
    g.fillStyle = col;
    g.fillText(nm, x, y);
  }
  mapView = { s, ox, oy };
  // your markers
  for (const m of markers) {
    const x = ox + (m.x / T) * s,
      y = oy + (m.y / T) * s,
      k = dpr;
    g.fillStyle = "rgba(0,0,0,.6)";
    g.fillRect(x - 8 * k, y - 9 * k, 16 * k, 16 * k);
    if (m.corpse) {
      g.strokeStyle = "#ff4a3a";
      g.lineWidth = 3 * k;
      g.beginPath();
      g.moveTo(x - 5 * k, y - 7 * k);
      g.lineTo(x + 5 * k, y + 3 * k);
      g.moveTo(x + 5 * k, y - 7 * k);
      g.lineTo(x - 5 * k, y + 3 * k);
      g.stroke();
    } else if (m.home) {
      g.fillStyle = "#e8c050";
      g.beginPath();
      g.moveTo(x, y - 8 * k);
      g.lineTo(x + 7 * k, y - 2 * k);
      g.lineTo(x - 7 * k, y - 2 * k);
      g.fill();
      g.fillRect(x - 5 * k, y - 2 * k, 10 * k, 8 * k);
      g.fillStyle = "#3a2a1a";
      g.fillRect(x - 1.5 * k, y + 1 * k, 3 * k, 5 * k);
    } else {
      g.fillStyle = "#5ab0e8";
      g.beginPath();
      g.arc(x, y - 3 * k, 5 * k, 0, 7);
      g.fill();
      g.beginPath();
      g.moveTo(x - 4 * k, y - 1 * k);
      g.lineTo(x + 4 * k, y - 1 * k);
      g.lineTo(x, y + 6 * k);
      g.fill();
      g.fillStyle = "#0b0a09";
      g.beginPath();
      g.arc(x, y - 3 * k, 2 * k, 0, 7);
      g.fill();
    }
    g.font = `${Math.round(11 * dpr)}px 'Pixelify Sans', monospace`;
    g.fillStyle = "#f0e6d6";
    g.fillText(m.label, x, y + 14 * dpr);
  }
  drawMilitaryLabels(g, ox, oy, s);
  if(typeof grid53!=="undefined")grid53.drawMap(g,ox,oy,s,dpr);
  // player
  const px = ox + ptx * s,
    py = oy + pty * s,
    blink = Math.floor(now / 400) % 2;
  g.fillStyle = blink ? "#ff4a3a" : "#ffd25a";
  g.beginPath();
  g.arc(px, py, 5 * dpr, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#000";
  g.lineWidth = 2 * dpr;
  g.stroke();
}

// ---------------- HUD ----------------
let hudT = 0;
function regionAt(x, y) {
  const tx = Math.floor(x / T),
    ty = Math.floor(y / T);
  if (!inB(tx, ty)) return null;
  const r = regionId[idx(tx, ty)];
  return r === 255 ? null : regions[r];
}
function updateHud(dt) {
  hudT += dt;
  if (hudT < 0.1) return;
  hudT = 0;
  document.getElementById("bar-health").style.width = (player.health / player.maxHealth) * 100 + "%";
  document.getElementById("bar-stamina").style.width = (player.stamina / player.maxStamina) * 100 + "%";
  document.getElementById("bar-hunger").style.width = player.hunger + "%";
  document.getElementById("bar-thirst").style.width = player.thirst + "%";
  drawBodyFigure(document.getElementById("mini-body"), 2);
  const cs = [];
  for (const k of PARTS) {
    if (player.bleed[k]) cs.push("Bleeding");
    if (player.limbs[k] <= 0)
      cs.push(
        k === "head" ? "Concussion" : k === "torso" ? "Broken ribs" : "Broken " + PART_NAMES[k].toLowerCase(),
      );
  }
  if (player.sick > 0) cs.push("Food poisoning");
  if (player.thirst < 20) cs.push("Thirsty");
  if (player.hunger < 20) cs.push("Hungry");
  hudLife(cs);
  if (driving) {
    const K = VEH_KINDS[driving.kind];
    cs.unshift(
      `<span style="color:#d6b47a">${K.name} · ${Math.round((Math.abs(driving.sp) / T) * 3.6)} km/h · fuel ${Math.round(driving.fuel)}% · ${Math.round(driving.hp)}%</span>`,
    );
  }
  document.getElementById("conds").innerHTML = [...new Set(cs)].join(" · ");
  const hh = Math.floor(time),
    mm = Math.floor(((time - hh) * 60) / 10) * 10;
  document.getElementById("clock-day").textContent = `Day ${day}`;
  document.getElementById("clock-time").textContent =
    `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  let per = "Night";
  if (time >= 5 && time < 11) per = "Morning";
  else if (time >= 11 && time < 17) per = "Afternoon";
  else if (time >= 17 && time < 21) per = "Evening";
  document.getElementById("clock-period").textContent = per + " · " + weatherLabel();
  const b = player.inB >= 0 ? buildings[player.inB] : null,
    Lv = typeof levelAt === "function" ? levelAt(player.x, player.y) : null;
  const reg = Lv
    ? regionAt((Lv.b.x + Lv.b.w / 2) * T, (Lv.b.y + Lv.b.h / 2) * T)
    : b
      ? regionAt((b.x + b.w / 2) * T, (b.y + b.h / 2) * T) || regionAt(player.x, player.y)
      : regionAt(player.x, player.y);
  const lvName = Lv ? " · " + buildingName(Lv.b) + " · " + (Lv.roof ? "roof" : `floor ${Lv.k}`) : "";
  document.getElementById("clock-place").textContent =
    (reg ? reg.name : inPort05() ? "Saltmarsh · Porto" : Lv || b ? "" : "Wilderness") +
    (lvName
      ? reg
        ? lvName
        : lvName.slice(3)
      : b
        ? (reg ? " · " : "") + buildingName(b)
        : typeof streetNameAt === "function" && streetNameAt(player.x, player.y)
          ? " · " + streetNameAt(player.x, player.y)
          : "");
  document.getElementById("btn-run").classList.toggle("on", runHeld && !player.exhausted);
  document.getElementById("btn-atk").classList.toggle("on", attackHeld);
  const Wp = WEAPONS[player.weapon];
  const arm = Math.round(armorOf(player.equip) * 100);
  const ws = weaponSlot();
  document.getElementById("weap").innerHTML =
    `<b>${Wp.name}</b>` +
    (ws && ws.c !== undefined && ws.c < 100
      ? ` <small style="color:${ws.c < 25 ? "#e08a70" : "#a89a88"}">${Math.round(Math.max(0, ws.c))}%</small>`
      : "") +
    (Wp.ranged ? ` · ${countItem(Wp.ammo)} rds` : "") +
    (arm ? `<br><small>Armour ${arm}%</small>` : "");
  document.getElementById("hurt").style.opacity =
    Math.max(0, player.hurtT / 0.35) + (player.health < 25 ? 0.25 : 0) + (crippled("head") ? 0.2 : 0);
}

// ---------------- Loop ----------------
function loop(now) {
  if (!running) return;
  const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  lastTime = Math.max(lastTime, now);
  if (mapOpen) renderMap(now);
  else {
    if (!paused()) {
      update(dt);
      if (!running) return;
    }
    render(now);
  }
  updateHud(dt);
  if(typeof perf54!=="undefined"&&perf54.enabled) perf54.frame(now);
  requestAnimationFrame(loop);
}
function skipTime() {
  if (!running) return;
  if(typeof grid53!=="undefined")grid53.onTimeJump();
  for (let k = 0; k < 12; k++) {
    tickPower(5);
    time += 0.25;
    if (time >= 24) {time -= 24;day++;}
    if(typeof grid53!=="undefined")grid53.onTimeJump();
  }
  player.hunger = Math.max(0, player.hunger - 6);
  toast("3 hours pass...");
}

// ---------------- Input ----------------
const mouse = { x: 0, y: 0 };
// Tab entra no painel aberto e circula dentro dele
function tabPanel59(e, el) {
  if (e.key !== "Tab" || !el) return;
  const L = [...el.querySelectorAll("button,input,select,textarea")].filter((b) => !b.disabled && b.offsetParent !== null);
  if (!L.length) return;
  e.preventDefault();
  const i = L.indexOf(document.activeElement);
  const ini = Math.max(0, L.findIndex((b) => b.closest("#act-list,#slots-list"))); // começa na primeira opção, não no botão de fechar
  L[i < 0 ? (e.shiftKey ? L.length - 1 : ini) : (i + (e.shiftKey ? -1 : 1) + L.length) % L.length].focus();
}
let aiming = false,
  leftHeld = false,
  attackHeld = false,
  runHeld = false;
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase(),
    foco = document.activeElement,
    pop = popup59();
  if (k === "f5" && running) {
    e.preventDefault();
    if (!e.repeat) saveGame();
    return;
  }
  if (pop) {
    if (k === "escape") {
      e.preventDefault();
      pop.style.display = "none";
    } else tabPanel59(e, pop);
    return;
  }
  if (foco && foco.tagName === "INPUT") {
    if (k !== "escape" || !running) return;
    foco.blur();
  }
  if (!running) return;
  if (k === "tab" && (menuOpen || actOpen || tradeWith || craftOpen)) {
    tabPanel59(e, document.getElementById(tradeWith ? "trade-panel" : actOpen ? "act-panel" : craftOpen ? "craft-panel" : "menu-panel"));
    return;
  }
  const parado = paused();
  if (parado && (k === "enter" || k === " ") && foco && foco.tagName === "BUTTON") return;
  keys[k] = true;
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "tab"].includes(k) && !(parado && k !== "tab")) e.preventDefault();
  if (k === "escape") {
    if (tradeWith) closeTrade();
    else if (actOpen) closeActions();
    else if (mapOpen) toggleMap(false);
    else if (invOpen) closeInventory();
    else if (craftOpen) closeCraft();
    else if (menuOpen) closeMenu();
    else if (buildMode) toggleBuild(false);
    else openMenu();
    return;
  }
  if (k === "m") {
    toggleMap();
    return;
  }
  if (k === "f11") {
    e.preventDefault();
    toggleFullscreen();
    return;
  }
  if (k === "h" && !paused() && (!mapOpen || e.shiftKey)) {
    if(!e.repeat){if(e.shiftKey)setHome();else openInventory(null,"health")}
    return;
  }
  if(invOpen && invTab!=="health" && invSel?.k==="inv" && /^[0-9]$/.test(k)){
    if(!e.repeat)quick20.assign(invSel.i,(Number(k)+9)%10);return
  }
  if (k === "i" || k === "tab") {
    if (invOpen) closeInventory();
    else openInventory();
    return;
  }
  if (k === "c") {
    if (craftOpen) closeCraft();
    else openCraft();
    return;
  }
  if (mapOpen || paused()) return;
  if (driving) {
    if (k === "e") interact();
    if (k >= "0" && k <= "9") {
      if(!e.repeat)quick20.use(k === "0" ? 9 : +k - 1);
    }
    return;
  }
  if(!buildMode&&!e.repeat&&k==="f"){
    const i=inv.findIndex(v=>v?.id==="lantern");if(i>=0)useSlot(i);else toast("No lantern");return
  }
  if(!buildMode&&!e.repeat&&k==="r"){
    const w=WEAPONS[player.weapon];toast(w.ranged?ITEMS[w.ammo].name+" · "+countItem(w.ammo)+" in reserve":"No firearm equipped");return
  }
  if (k === "b") {
    toggleBuild();
    return;
  }
  if (k === "e" || k === " ") {
    if (buildMode) placeBuild();
    else interact();
  }
  if (k === "n" && lab06) skipTime();
  if (k === "q" && buildMode) {
    const cs = BUILD_CATS.filter((c) => BUILD.some((q) => q.cat === c));
    buildCat = cs[(cs.indexOf(buildCat) + 1) % cs.length];
    renderHotbar();
    return;
  }
  if (k >= "0" && k <= "9") {
    const n = k === "0" ? 9 : +k - 1;
    if (buildMode) {
      const L = buildList();
      if (n < L.length) {
        buildSel = BUILD.indexOf(L[n]);
        renderHotbar();
      }
    } else if(!e.repeat)quick20.use(n);
  }
});
addEventListener("keyup", (e) => {
  keys[e.key.toLowerCase()] = false;
});
addEventListener("blur", () => {
  for (const k in keys) keys[k] = false;
  aiming = false;
  leftHeld = false;
});
canvas.addEventListener("mousemove", (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  mouse.seen = true;
});
canvas.addEventListener("mousedown", (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  if (!running) return;
  if (paused()) return;
  if (buildMode) {
    if (e.button === 0) {
      leftHeld = true;
      placeBuild();
    } else if (e.button === 2) toggleBuild(false);
    return;
  }
  if (driving) return;
  if (e.button === 2) aiming = true;
  else if (e.button === 0) {
    leftHeld = true;
    if (aiming) {
      const m = aimPoint();
      playerAttack(Math.atan2(m.y - (player.y - 10), m.x - player.x));
    } else ataqueDireto();
  }
});
addEventListener("mouseup", (e) => {
  if (e.button === 2) aiming = false;
  if (e.button === 0) leftHeld = false;
});
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

const joy = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
const isTouch = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
if (isTouch) {
  document.body.classList.add("touch");
  document.getElementById("controls-help").innerHTML =
    "Drag on the left side to move · ATTACK auto-aims · USE opens / searches · RUN — hold<br>Tap an item to use or equip it · MAP shows the world · +3h skips time (testing)";
}
const joyEl = document.getElementById("joy"),
  knob = document.getElementById("knob");
canvas.addEventListener(
  "touchstart",
  (e) => {
    for (const t of e.changedTouches) {
      if (!joy.active && t.clientX < innerWidth * 0.6) {
        joy.active = true;
        joy.id = t.identifier;
        joy.ox = t.clientX;
        joy.oy = t.clientY;
        joy.x = joy.y = 0;
        joyEl.style.display = "block";
        joyEl.style.left = t.clientX + "px";
        joyEl.style.top = t.clientY + "px";
        knob.style.transform = "translate(0,0)";
        document.getElementById("joy-hint").style.display = "none";
      }
    }
    e.preventDefault();
  },
  { passive: false },
);
canvas.addEventListener(
  "touchmove",
  (e) => {
    for (const t of e.changedTouches)
      if (t.identifier === joy.id) {
        let dx = t.clientX - joy.ox,
          dy = t.clientY - joy.oy;
        const Lj = Math.hypot(dx, dy),
          max = 48;
        if (Lj > max) {
          dx *= max / Lj;
          dy *= max / Lj;
        }
        joy.x = dx / max;
        joy.y = dy / max;
        knob.style.transform = `translate(${dx}px,${dy}px)`;
      }
    e.preventDefault();
  },
  { passive: false },
);
const endJoy = (e) => {
  for (const t of e.changedTouches)
    if (t.identifier === joy.id) {
      joy.active = false;
      joy.id = null;
      joy.x = joy.y = 0;
      joyEl.style.display = "none";
    }
};
canvas.addEventListener("touchend", endJoy);
canvas.addEventListener("touchcancel", endJoy);
document.getElementById("btn-use").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  if (paused()) return;
  if (buildMode) placeBuild();
  else interact();
});
document.getElementById("act-panel").addEventListener("pointerdown", (e) => {
  if (e.target.id === "act-panel") closeActions();
});
const runBtn = document.getElementById("btn-run");
runBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  runHeld = true;
});
["pointerup", "pointercancel", "pointerleave"].forEach((ev) =>
  runBtn.addEventListener(ev, () => {
    runHeld = false;
  }),
);
const atkBtn = document.getElementById("btn-atk");
atkBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  attackHeld = true;
  playerAttack(scoped() ? scopeAngle() : autoAimAngle());
});
["pointerup", "pointercancel", "pointerleave"].forEach((ev) =>
  atkBtn.addEventListener(ev, () => {
    attackHeld = false;
  }),
);
const tap = (id, f) => {
  const el = document.getElementById(id),
    go = (e) => {
      e.stopPropagation();
      e.preventDefault();
      f();
    };
  el.addEventListener("pointerdown", go);
  el.addEventListener("click", (e) => {
    if (e.detail === 0 && e.isTrusted) go(e); // Enter ou Espaço
  });
};
// v1.6.1: inside a menu that scrolls, a finger only presses a button when it lifts without sliding —
// so you can swipe the menu up and down without hitting the options underneath.
(() => {
  let pend = null;
  const scroller = (el) => {
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      if (e.scrollHeight > e.clientHeight + 2) {
        const oy = getComputedStyle(e).overflowY;
        if (oy === "auto" || oy === "scroll") return e;
      }
    }
    return null;
  };
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e._replay || e.pointerType === "mouse") return;
      const t = e.target;
      if (!t || !t.closest || t.closest("input,select,textarea,label,canvas,.slot,#hotbar,#joy")) return;
      if (!scroller(t)) return;
      e.stopImmediatePropagation();
      pend = {
        t,
        x: e.clientX,
        y: e.clientY,
        id: e.pointerId,
        init: {
          bubbles: true,
          cancelable: true,
          clientX: e.clientX,
          clientY: e.clientY,
          pointerId: e.pointerId,
          pointerType: e.pointerType,
          isPrimary: e.isPrimary,
          button: 0,
          buttons: 1,
        },
      };
    },
    true,
  );
  document.addEventListener(
    "pointermove",
    (e) => {
      if (pend && e.pointerId === pend.id && Math.hypot(e.clientX - pend.x, e.clientY - pend.y) > 10)
        pend = null;
    },
    true,
  );
  document.addEventListener(
    "pointercancel",
    (e) => {
      if (pend && e.pointerId === pend.id) pend = null;
    },
    true,
  );
  document.addEventListener(
    "pointerup",
    (e) => {
      if (!pend || e.pointerId !== pend.id) return;
      const p = pend;
      pend = null;
      const ev = new PointerEvent("pointerdown", p.init);
      ev._replay = true;
      p.t.dispatchEvent(ev);
    },
    true,
  );
})();

tap("btn-skip", () => {
  skipTime();
});
// fullscreen (+ landscape lock on Android)
function isFull() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}
function toggleFullscreen() {
  const el = document.documentElement;
  if (isFull()) {
    (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    return;
  }
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req) {
    (running ? toast : alert)(
      "Fullscreen isn't supported by this browser. On iPhone: Share → Add to Home Screen, then open it from the icon.",
    );
    return;
  }
  try {
    const pr = req.call(el, { navigationUI: "hide" });
    if (pr && pr.then)
      pr.then(() => {
        try {
          screen.orientation.lock("landscape").catch(() => {});
        } catch (e) {}
      }).catch(() => {
        (running ? toast : alert)(
          "Fullscreen was blocked here. Open the game in its own browser tab and try again.",
        );
      });
  } catch (e) {
    (running ? toast : alert)(
      "Fullscreen was blocked here. Open the game in its own browser tab and try again.",
    );
  }
}
const fsSync = () => {
  const t = isFull() ? "✕⛶" : "⛶";
  document.getElementById("btn-fs").textContent = t;
  document.getElementById("t-fs").textContent = isFull() ? "Exit fullscreen" : "⛶ Fullscreen";
  setTimeout(resize, 150);
};
document.addEventListener("fullscreenchange", fsSync);
document.addEventListener("webkitfullscreenchange", fsSync);
tap("btn-fs", toggleFullscreen);
document.getElementById("t-fs").addEventListener("click", toggleFullscreen);
tap("btn-bag", () => {
  if (!running) return;
  invOpen ? closeInventory() : openInventory();
});
tap("btn-build", () => {
  if (!running || paused()) return;
  toggleBuild();
});
tap("btn-craft", () => {
  if (!running) return;
  craftOpen ? closeCraft() : openCraft();
});
tap("btn-menu", () => {
  if (!running) return;
  menuOpen ? closeMenu() : openMenu();
});
tap("trade-close", closeTrade);
tap("m-home", () => {
  closeMenu();
  setHome();
});
tap("inv-close", closeInventory);
tap("craft-close", closeCraft);
tap("act-close", closeActions);
tap("inv-to-craft", () => {
  closeInventory();
  openCraft();
});
tap("inv-tab-bag", () => setInvTab("bag"));
tap("inv-tab-health", () => setInvTab("health"));
tap("inv-sort", sortBag);
document.getElementById("body-cv").addEventListener("pointerdown", (e) => {
  e.stopPropagation();
  bodyClick(e);
});
tap("m-resume", closeMenu);
tap("m-save", () => saveGame());
tap("m-export", exportSave);
tap("m-load", () => {
  const sv = newestSave();
  if (!sv) {
    setSaveStatus("No saved game yet.");
    return;
  }
  closeMenu();
  try {
    applySave(sv);
    enterGame(`Loaded. Day ${day}.`);
  } catch (e) {
    setSaveStatus("Could not load that save.");
  }
});
tap("m-import", () => document.getElementById("import-file").click());
tap("m-skip", () => {
  closeMenu();
  skipTime();
});
// recarrega a página: volta ao menu atual com a memória limpa
function title59() {
  if (typeof location.reload === "function") location.reload();
}
let quit59 = 0;
tap("m-quit", () => {
  if (!lab06) {
    // só sai depois de gravar; se não der para gravar, pede confirmação e a partida continua viva
    if (!quickLocalSave() && performance.now() - quit59 > 6000) {
      quit59 = performance.now();
      setSaveStatus("Could not save. Use Export, or press Quit again to leave without saving.");
      toast("Could not save this game. Press Quit again to leave anyway.");
      return;
    }
    running = false;
    title59();
    return;
  }
  closeMenu();
  running = false;
  if(typeof perf54!=="undefined")perf54.stop();
  document.body.classList.remove("playing");
  document.getElementById("hud").style.display = "none";
  showScreen("screen-title");
});
tap("export-copy", () => {
  const ta = document.getElementById("export-text");
  ta.select();
  try {
    navigator.clipboard.writeText(ta.value).then(
      () => setSaveStatus("Save copied — paste it somewhere safe."),
      () => setSaveStatus("Select the text and copy it manually."),
    );
  } catch (e) {
    setSaveStatus("Select the text and copy it manually.");
  }
});
document.getElementById("import-file").addEventListener("change", (e) => {
  const f = e.target.files[0];
  if (!f) return;
  f.text().then(importSaveText);
  e.target.value = "";
});
document.getElementById("btn-continue").onclick = continueGame;
document.getElementById("btn-import-title").onclick = () => document.getElementById("import-file").click();
document.getElementById("btn-map").addEventListener("pointerdown", (e) => {
  e.stopPropagation();
  toggleMap();
});
{
  // touch: one finger drags, two fingers pinch; a tap without moving drops a marker. Mouse: drag + wheel.
  const pts = new Map();
  let moved = false,
    pinch = null,
    downAt = null;
  const P = (e) => {
    const r = mapCv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * dpr, y: (e.clientY - r.top) * dpr };
  };
  const startPinch = () => {
    const [a, b] = [...pts.values()];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  };
  mapCv.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      mapCv.setPointerCapture(e.pointerId);
    } catch (_) {}
    const p = P(e);
    pts.set(e.pointerId, p);
    if (pts.size === 1) {
      moved = false;
      downAt = p;
    }
    if (pts.size === 2) {
      moved = true;
      startPinch();
    }
  });
  mapCv.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId) || !mapCam) return;
    const p = P(e),
      last = pts.get(e.pointerId);
    pts.set(e.pointerId, p);
    if (pts.size >= 2 && pinch) {
      const [a, b] = [...pts.values()],
        d = Math.hypot(a.x - b.x, a.y - b.y) || 1,
        mx = (a.x + b.x) / 2,
        my = (a.y + b.y) / 2;
      mapCam.cx -= (mx - pinch.mx) / mapCam.s;
      mapCam.cy -= (my - pinch.my) / mapCam.s;
      mapZoomAt(d / pinch.d, mx, my);
      pinch = { d, mx, my };
      return;
    }
    if (pts.size === 1) {
      if (!moved && Math.hypot(p.x - downAt.x, p.y - downAt.y) > 8 * dpr) moved = true;
      if (moved) {
        mapCam.cx -= (p.x - last.x) / mapCam.s;
        mapCam.cy -= (p.y - last.y) / mapCam.s;
        mapClamp(mapCv.width, mapCv.height);
      }
    }
  });
  const up = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size === 1) {
      pinch = null;
    }
    if (pts.size === 0) {
      pinch = null;
      if (!moved && e.type === "pointerup") mapClick(e);
    }
  };
  mapCv.addEventListener("pointerup", up);
  mapCv.addEventListener("pointercancel", up);
  mapCv.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const p = P(e);
      mapZoomAt(Math.pow(1.0015, -e.deltaY), p.x, p.y);
    },
    { passive: false },
  );
  const btnZ = (id, f) =>
    document.getElementById(id).addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      e.preventDefault();
      mapZoomAt(f, mapCv.width / 2, mapCv.height / 2 + 20 * dpr);
    });
  btnZ("map-zin", 1.5);
  btnZ("map-zout", 1 / 1.5);
}
document.getElementById("map-home").addEventListener("pointerdown", (e) => {
  e.stopPropagation();
  setHome();
});
document.getElementById("map-close").addEventListener("pointerdown", (e) => {
  e.stopPropagation();
  toggleMap(false);
});
document.getElementById("map-zoom").addEventListener("pointerdown", (e) => {
  e.stopPropagation();
  mapZoom = (mapZoom + 1) % 3;
  mapCam = null;
  document.getElementById("map-zoom").textContent = ["Zoom: world", "Zoom: area", "Zoom: close"][mapZoom];
});
document.getElementById("btn-start").onclick = startGame;
document.getElementById("btn-again").onclick = () => {
  if (!lab06) {
    title59();
    return;
  }
  document.getElementById("dead").style.display = "none";
  document.getElementById("hud").style.display = "none";
  showScreen("screen-title");
};

// loot amount sliders (title Options + pause menu share one setting)
function syncLootUI() {
  for (const k of ["o", "m"]) {
    const r = document.getElementById(k + "-loot"),
      v = document.getElementById(k + "-loot-v");
    if (r) {
      r.value = OPTS.loot;
      v.textContent = OPTS.loot + "%";
    }
  }
}
window.syncLootUI = syncLootUI;
for (const k of ["o", "m"]) {
  const r = document.getElementById(k + "-loot");
  r.addEventListener("input", () => {
    OPTS.loot = +r.value;
    syncLootUI();
  });
  r.addEventListener("change", () => {
    OPTS.loot = +r.value;
    saveOpts();
    syncLootUI();
  });
  r.addEventListener("pointerdown", (e) => e.stopPropagation());
}
syncLootUI();
document.getElementById("mini-body").addEventListener("pointerdown", (e) => {
  e.stopPropagation();
  if (running) invOpen && invTab === "health" ? closeInventory() : openInventory(null, "health");
});
document.getElementById("sex-m").onclick = () => setSex("m");
document.getElementById("sex-f").onclick = () => setSex("f");
document.getElementById("btn-rand").onclick = () => rollLook();
// boot
makeTrees();
makeIcons();
initCreation();
refreshContinue();
initCloud();
setSex(Math.random() < 0.5 ? "m" : "f");
ctx.fillStyle = "#0c0a09";
ctx.fillRect(0, 0, canvas.width, canvas.height);
