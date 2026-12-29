"use strict";
// =====================================================================
// NECROTIC CRUSADE HD · 07 — os necróticos.
// Os infectados do After Light (The Dead Arise) viram os mortos da Cruciata
// Mortuorum. Mesma IA e mesmos números; muda quem eles foram em vida:
//   civ     -> camponês         cop     -> cavaleiro de cota de malha
//   soldier -> cruzado (túnica branca com cruz)    worker -> monge
//   gown    -> pestilento (camisa de linho)        doctor -> padre herege
// Os lugares decidem o tipo: mosteiro dá monges, castelos e quartéis dão
// cavaleiros e cruzados, Valmorto (a cidade que caiu) dá cruzados e hereges.
// =====================================================================
{
  const ROUPA = {
    civ: { j: ["#5c4632", "#4a5234", "#6a3a2a", "#5a5440", "#6e5a3a"], p: ["#3e3428", "#4a3e2e", "#3a3a30"] },
    cop: { j: ["#7a7a74", "#6a6a64"], p: ["#4a4a46"] },        // cota de malha
    soldier: { j: ["#d8d0bc", "#cfc6b0"], p: ["#4a4436"] },    // túnica de cruzado
    worker: { j: ["#5a4430", "#4e3a28"], p: ["#5a4430"] },     // hábito de monge
    gown: { j: ["#b8ae96", "#a89e86"], p: ["#b8ae96"] },       // camisa de pestilento
    doctor: { j: ["#2a2422", "#3a2e2a"], p: ["#2a2422"] },     // padre herege
    hazmat: { j: ["#4e5a34"], p: ["#4e5a34"] },                // inchado
  };
  const _zedLookN = zedLook;
  zedLook = function (kind, sex, base) {
    const L = _zedLookN(kind, sex, base);
    const r = ROUPA[kind] || ROUPA.civ;
    L.jacket = greyed(rpick(r.j), 0.3, 0.85);
    L.jacketD = darkHex(L.jacket, 0.75);
    L.pants = greyed(rpick(r.p), 0.25, 0.85);
    L.ncKind = kind;
    return L;
  };
  const _zKindAtN = zKindAt;
  zKindAt = function (x, y) {
    const reg = regionAt(x, y), r = Math.random();
    if (reg && reg.nc === "mosteiro") return r < 0.7 ? "worker" : "civ";
    if (reg && reg.nc === "castelo") return r < 0.45 ? "cop" : r < 0.8 ? "soldier" : "civ";
    if (reg && reg.nc === "cidade_caida") return r < 0.3 ? "soldier" : r < 0.45 ? "doctor" : r < 0.55 ? "cop" : "civ";
    if (reg && reg.nc === "ruina") return r < 0.25 ? "gown" : "civ";
    const k = _zKindAtN(x, y);
    return k === "worker" ? (r < 0.5 ? "worker" : "civ") : k;
  };
  // capacetes: quepe e capacete militar viram chapéu de ferro e elmo
  const _spawnZedN = spawnZed;
  spawnZed = function (x, y, o = {}) {
    const z = _spawnZedN(x, y, o);
    if (z && z.equip) {
      if (z.equip.head === "police_cap") z.equip.head = "hardhat";
      if (z.kind === "cop") { z.equip.head = Math.random() < 0.5 ? "mil_helmet" : "hardhat"; z.equip.body = "vest_heavy"; }
      if (z.kind === "soldier") z.equip.head = Math.random() < 0.5 ? "fire_helmet" : null;
      if (z.kind === "hazmat" || z.equip.head === "gasmask") z.equip.head = Math.random() < 0.5 ? "gasmask" : null;
    }
    return z;
  };
}

// túnica de cruzado: cruz vermelha no peito
{
  const _drawHumanN = drawHuman;
  drawHuman = function (g, x, y, h) {
    _drawHumanN(g, x, y, h);
    const L = h.look;
    const cruz = L && (L.ncCross || (L.ncKind === "soldier" ? "#8e2a20" : null));
    if (!cruz || h.face === "up" || h.dead) return;
    const X = Math.round(x), Y = Math.round(y) - (h.moving ? Math.round(Math.cos(h.phase) ** 2 * 0.68) : 0);
    g.fillStyle = cruz;
    g.fillRect(X - 1, Y - 13, 2, 6);
    g.fillRect(X - 3, Y - 11, 6, 2);
  };
}

// ---------------- elmos medievais ----------------
// hardhat -> chapéu de ferro, mil_helmet -> elmo de nasal, fire_helmet ->
// elmo fechado, helmet_bike -> gorro de couro, police_cap -> barrete de guarda,
// gasmask -> máscara de bico de médico da peste.
Object.assign(WEAR.hardhat, { col: "#8a8a86", name: "Kettle Hat" });
Object.assign(WEAR.mil_helmet, { col: "#8e8e88", name: "Great Helm" });
Object.assign(WEAR.fire_helmet, { col: "#7a7c78", name: "Nasal Helm" });
Object.assign(WEAR.helmet_bike, { col: "#6a4a2e", name: "Leather Cap" });
Object.assign(WEAR.vest_light, { col: "#8a7a5a", name: "Gambeson" });
Object.assign(WEAR.tac_vest, { col: "#6a5a3e", name: "Brigandine" });
Object.assign(WEAR.vest_heavy, { col: "#7a7a74", name: "Mail Hauberk" });
Object.assign(WEAR.pack_small, { col: "#6a5034", name: "Satchel" });
Object.assign(WEAR.pack_hiking, { col: "#7a5a34", name: "Pilgrim's Pack" });
Object.assign(WEAR.pack_mil, { col: "#5a4a30", name: "Soldier's Pack" });
Object.assign(WEAR.pack_tac, { col: "#4e4230", name: "Soldier's Pack" });
{
  const _drawHelmetN = drawHelmet;
  drawHelmet = function (g, x, y, id, f) {
    const P = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
    const side = f === "left" || f === "right", m = f === "left" ? -1 : 1;
    if (id === "hardhat") {               // chapéu de ferro: copa e aba larga
      P(-3, -25, 6, 1, "#a4a4a0"); P(-4, -24, 8, 3, "#8a8a86"); P(-3, -24, 2, 1, "#b8b8b4");
      P(-6, -21, 12, 1, "#6a6a66"); P(-5, -20, 10, 1, "#4a4a46");
      return;
    }
    if (id === "fire_helmet") {            // elmo cônico com nasal
      P(-1, -26, 2, 1, "#9a9c98"); P(-3, -25, 6, 2, "#7a7c78"); P(-4, -23, 8, 3, "#7a7c78");
      P(-2, -25, 1, 2, "#a8aaa6"); P(-4, -21, 8, 1, "#4e504c");
      if (f === "down") P(-1, -20, 2, 3, "#6a6c68");
      else if (side) P(m < 0 ? -4 : 3, -20, 1, 3, "#6a6c68");
      return;
    }
    if (id === "mil_helmet") {           // elmo fechado (balde) com fenda e cruz
      P(-4, -24, 8, 1, "#b0b0aa"); P(-4, -23, 8, 8, "#8e8e88"); P(-4, -16, 8, 1, "#5e5e58");
      if (f === "down") { P(-4, -20, 8, 1, "#1a1a18"); P(-1, -19, 2, 3, "#5e5e58"); }
      else if (side) P(m < 0 ? -4 : 1, -20, 3, 1, "#1a1a18");
      return;
    }
    if (id === "helmet_bike") {           // gorro de couro
      P(-4, -24, 8, 4, "#6a4a2e"); P(-3, -25, 6, 1, "#6a4a2e"); P(-4, -21, 8, 1, "#4a321e");
      return;
    }
    if (id === "police_cap") {            // barrete vermelho de guarda
      P(-4, -24, 8, 3, "#8e2a20"); P(-3, -25, 6, 1, "#a8382a"); P(-4, -21, 8, 1, "#5a1a14");
      return;
    }
    if (id === "gasmask") {               // bico de médico da peste
      if (f === "up") { P(-4, -24, 8, 4, "#2a2420"); return; }
      P(-4, -25, 8, 2, "#1e1a18"); P(-5, -23, 10, 1, "#1e1a18");
      if (f === "down") { P(-3, -21, 2, 1, "#c8b878"); P(1, -21, 2, 1, "#c8b878"); P(-1, -20, 2, 5, "#d8ccb0"); P(-1, -15, 2, 1, "#b8ac90"); }
      else { const bx = m < 0 ? -8 : 3; P(m < 0 ? -3 : 1, -21, 2, 1, "#c8b878"); P(bx, -19, 5, 2, "#d8ccb0"); P(m < 0 ? bx : bx + 4, -18, 1, 1, "#b8ac90"); }
      return;
    }
    return _drawHelmetN(g, x, y, id, f);
  };
}

// ---------------- guardas do Burgo (os "policiais" do After Light) ----------------
COPS.splice(0, COPS.length,
  ["Sergeant Afonso", "m"], ["Guard Leonor", "f"], ["Sergeant Brás", "m"], ["Guard Inês", "f"],
  ["Guard Rodrigo", "m"], ["Watchwoman Beatriz", "f"], ["Guard Vasco", "m"], ["Captain Urraca", "f"]);
COP_LINES.splice(0, COP_LINES.length,
  "The Burgo pays no wages now. Somebody still has to keep people alive.",
  "We held the barracks two nights. Then the dead in the cells started to knock.",
  "Don't let them lay hands on you. One bite and you'll be praying for the end.",
  "Got bread and water? Then my blade is yours out there.",
  "The bells stopped on the third day. I've been waiting for orders ever since.");
{
  const _placeCopsN = placeCops;
  placeCops = function () {
    _placeCopsN();
    for (const n of npcs) if (n.cop && !n.ncGuard) {
      n.ncGuard = true;
      Object.assign(n.look, { jacket: "#7a2420", jacketD: "#5a1a16", pants: "#3a3028", boot: "#2a1e16", ncCross: "#d8b84a" });
      if (n.weapon === "shotgun") n.weapon = "rifle";
    }
  };
}
