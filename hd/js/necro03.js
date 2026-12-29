"use strict";
// =====================================================================
// NECROTIC CRUSADE HD · 03 — prédios medievais: materiais, nomes e placas.
// =====================================================================
MATS[12] = { face: "#cbbd98", line: "#3b2818", cap: "#2a1f16", pat: "timber" }; // enxaimel (taipa e vigas)
MATS[6] = { face: "#77705f", line: "#575142", cap: "#2b2924", pat: "stone" };   // pedra de cantaria

Object.assign(BUILDING_NAMES, {
  house_s: "Cottage",
  house_m: "Townhouse",
  church: "Church",
  police: "Guard Barracks",
  warehouse: "Barn",
  hospital: "Infirmary",
  clinic: "Herbalist",
  supermarket: "Market Hall",
  shop: "Shop",
});
Object.assign(SHOP_NAMES, { diner: "Inn", bar: "Tavern", hardware: "Smithy", pharmacy: "Apothecary", clothes: "Tailor", bank: "Moneylender", books: "Scriptorium" });

// nomes das placas (ficam de madeira, com letras douradas)
Object.assign(NAMES, {
  church: ["HOLY CROSS", "ST. JAMES", "ST. GEORGE", "ST. LAZARUS", "OUR LADY"],
  police: ["GUARD BARRACKS", "GARRISON", "THE WATCH"],
  warehouse: ["GRANARY", "STABLES", "TITHE BARN"],
  hospital: ["INFIRMARY", "HOUSE OF MERCY"],
  clinic: ["HERBALIST", "LEECH HOUSE"],
  diner: ["THE PILGRIM'S REST", "THE BLACK BOAR", "THE THREE CROWNS"],
  bar: ["THE OLD OAK", "THE RED HART", "THE CRUSADER"],
  hardware: ["THE SMITHY", "IRON & ANVIL"],
  pharmacy: ["APOTHECARY", "MORTAR & PESTLE"],
  clothes: ["TAILOR", "THE WEAVER"],
  bank: ["MONEYLENDER", "COUNTING HOUSE"],
  books: ["SCRIPTORIUM", "THE QUILL"],
});
for (const k of Object.keys(SIGN_COL)) SIGN_COL[k] = ["#4a3220", "#f0d48c"];
SIGN_COL.church = ["#e6d9b6", "#4a2a18"];

// prédios do Necrotic com nome próprio (igrejas e capelas dos lugares)
{
  const _assignNameN = assignName;
  assignName = function (b) {
    _assignNameN(b);
    if (b.ncName) { b.name = b.ncName; b.signKind = b.signKind || "church"; }
  };
}

// "Capela De Vau-Velho" -> "Capela de Vau-Velho"
{
  const _buildingNameN = buildingName;
  buildingName = function (b) {
    return _buildingNameN(b).replace(/ (De|Do|Da|Dos|Das|E) /g, (m, p) => " " + p.toLowerCase() + " ");
  };
}
