"use strict";
// =====================================================================
// NECROTIC CRUSADE HD · 05 — itens e armas medievais.
// Mesmos ids, mesmas regras (dano, alcance, munição, saque); muda o nome,
// a descrição e o ícone. Armas de fogo viram bestas e arcos, a munição
// vira virotes e flechas, a eletricidade some do vocabulário.
// =====================================================================
const NC_ITENS = {
  // comida e água
  beans: "Jar of Pottage", chips: "Hardtack", soda: "Small Ale", water: "Clean Water", dirty_water: "Dirty Water",
  bottle: "Empty Flask", mre: "Soldier's Ration", rotten: "Rotten Food", meat_raw: "Raw Meat", meat_cooked: "Roast Meat",
  fish_raw: "Raw Fish", fish_cooked: "Grilled Fish", berries: "Wild Berries",
  // cura
  bandage: "Linen Bandage", splint: "Splint", pills: "Willow Bark", firstaid: "Surgeon's Satchel", vitamins: "Herb Bundle",
  charcoal: "Charcoal Powder", antibiotics: "Garlic Tincture", serum: "Holy Water", iodine: "Salt Remedy",
  prussian: "Bitter Draught",
  // materiais e ferramentas
  hide: "Animal Hide", logs: "Logs", rod: "Fishing Pole", gascan: "Oil Jug (full)", gascan_e: "Oil Jug (empty)",
  hatchet: "Hatchet", matches: "Flint & Steel", lantern: "Oil Lantern", scrap: "Scrap Iron", nails: "Iron Nails",
  planks: "Planks", cloth: "Linen", repair_kit: "Tinker's Kit", codelock: "Iron Padlock", batteries: "Tallow Candles",
  shovel: "Spade", nvg: "Owl's Eye Draught", geiger: "Dowsing Rod", labnotes: "Heretic's Notes", roadmap: "Map of the March",
  // corpo a corpo
  knife: "Dagger", bat: "Cudgel", crowbar: "Iron Bar", pipe: "Flanged Mace", spiked_bat: "Morning Star",
  spear: "Spear", fire_axe: "Battle Axe", machete: "Falchion", sledge: "War Hammer", golf_club: "Shepherd's Crook",
  // à distância (bestas e arcos)
  pistol: "Hand Crossbow", revolver: "Heavy Hand Crossbow", smg: "Repeating Crossbow", shotgun: "Hunting Bow",
  dbshotgun: "Recurve Bow", rifle: "Longbow", mosin: "Yew Longbow", sniper: "War Bow", dmr: "Composite Bow",
  battle: "Arbalest", ak47: "Crossbow", sks: "Light Crossbow", svd: "Siege Crossbow", m4: "Steel Crossbow",
  lmg: "Ballista Crossbow", m82: "Windlass Arbalest", crossbow: "Wooden Crossbow",
  // munição
  ammo: "Hand Bolts", ammo_357: "Heavy Bolts", shells: "Broadhead Arrows", rifle_ammo: "War Arrows",
  ammo_762: "Crossbow Bolts", ammo_556: "Steel Bolts", ammo_50: "Arbalest Quarrels", bolts: "Wooden Bolts",
  // acessórios de arma
  sup_pistol: "Waxed String", sup_rifle: "Silent String", red_dot: "Sighting Pin", scope_4x: "Fletcher's Sight",
  scope_8x: "Hunter's Sight", scope_12x: "Marksman's Sight", gun_light: "Torch Mount",
  // armaduras e roupas
  helmet_bike: "Leather Cap", hardhat: "Kettle Hat", fire_helmet: "Nasal Helm", mil_helmet: "Great Helm", police_cap: "Guard's Cap",
  vest_light: "Gambeson", vest_heavy: "Mail Hauberk", tac_vest: "Brigandine", plate_heavy: "Plate Harness",
  hoodie: "Wool Tunic", rain_jacket: "Oiled Cloak", winter_coat: "Fur Mantle", camo_jacket: "Hunter's Cloak",
  ghillie: "Leaf Cloak", hazmat: "Plague Robe", gasmask: "Plague Mask",
  pack_small: "Satchel", pack_hiking: "Pilgrim's Pack", pack_mil: "Soldier's Pack", pack_tac: "Knight's Pack",
  // tesouros
  ring: "Gold Ring", necklace: "Reliquary Pendant", watch: "Silver Chalice", gold: "Gold Ingot", cash: "Silver Pennies",
};
const NC_DESC = {
  pistol: "Small enough for one hand. Slow to span, quiet as a whisper.",
  ak47: "A soldier's crossbow. Punches through mail at close range.",
  rifle: "Yew and linen string. Long range in steady hands.",
  shotgun: "A short hunting bow with broad heads. Brutal up close.",
  serum: "Blessed at the Burgo's altar. The only thing the fever fears.",
  antibiotics: "Bitter and strong. Slows the fever after a bite.",
  lantern: "Burns oil. Lights the way and draws eyes.",
  batteries: "Fuel for lanterns and the night.",
  cash: "Coins of the realm. Merchants still take them.",
  firstaid: "Needle, gut thread, vinegar and clean linen.",
};
for (const [id, nome] of Object.entries(NC_ITENS)) {
  if (ITEMS[id]) ITEMS[id].name = nome;
  if (WEAPONS[id]) WEAPONS[id].name = nome;
}
for (const [id, d] of Object.entries(NC_DESC)) if (ITEMS[id]) ITEMS[id].desc = d;
// livros: viram tratados
for (const [id, it] of Object.entries(ITEMS))
  if (id.startsWith("book_"))
    it.name = it.name
      .replace("Firearms", "Archery").replace("Mechanics", "Smithing").replace("Medicine", "Physick")
      .replace("Close Combat", "Swordsmanship").replace("Street Fighting", "Brawling").replace("Reloading Ammo", "Fletching")
      .replace("Small Engines", "Mills & Wheels").replace("Greenhouses", "Walled Gardens").replace("Pharmacology", "Herbals")
      .replace("Urban Survival", "Surviving Towns").replace("Recoil", "Drawing the Bow").replace("Breathing & Trigger", "Breath & Release")
      .replace("Vol.", "Book").replace("Field Surgery", "Barber-Surgery").replace("The Machinist", "The Master Smith");

// ---------- textos: dicas e avisos sem mundo moderno ----------
// Troca palavras modernas nas dicas (tip) e nos avisos (toast) que vêm do After Light.
const NC_PALAVRAS = [
  [/\bthe infected\b/gi, "the necrotics"], [/\binfected\b/gi, "necrotics"], [/\bzombies?\b/gi, "necrotics"],
  [/\bgunshots?\b/gi, "shouting"], [/\bgunfire\b/gi, "clashing steel"], [/\bengines?\b/gi, "bells"],
  [/\bantibiotics\b/gi, "garlic tincture"], [/\bthe cure\b/gi, "holy water"], [/\bhospital\b/gi, "infirmary"],
  [/\bthe ward\b/gi, "the farmhouse"], [/\bflare\b/gi, "rite"], [/\bshoot\b/gi, "loose"], [/\bshots?\b/gi, "volleys"],
  [/\bammo\b/gi, "bolts"], [/\bbullets?\b/gi, "bolts"], [/\bflashlight\b/gi, "torch"], [/\bgenerators?\b/gi, "braziers"],
  [/\belectricity\b/gi, "firelight"], [/\bcars?\b/gi, "carts"], [/\bpolice\b/gi, "the watch"], [/\b(\$)(\d)/g, "$2 d "],
];
function ncTexto(s) {
  if (typeof s !== "string") return s;
  for (const [re, by] of NC_PALAVRAS) s = s.replace(re, (m) => (m[0] === m[0].toUpperCase() && by[0] !== "$" ? by[0].toUpperCase() + by.slice(1) : by));
  return s;
}
{
  const _tipN = tip;
  tip = function (id, text, ...r) { return _tipN(id, ncTexto(text), ...r); };
  const _toastN = toast;
  toast = function (text, ...r) { return _toastN(ncTexto(text), ...r); };
}
