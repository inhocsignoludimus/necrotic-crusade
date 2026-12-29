"use strict";
// =====================================================================
// NECROTIC CRUSADE HD · 13 — facções, comércio e cidades tomadas
// · Mercadores: um em cada burgo, aldeia, vila, herdade, mosteiro e oásis,
//   numa banca junto à praça, guardados dentro de uma casa (as "casas
//   seguras" do After Light). O irmão do mosteiro vende remédios e água benta.
// · Caravanas: mercador, mula e guardas andam pelas estradas entre as vilas.
// · Facções (as do After Light trocadas por medievais), cada uma dona de um
//   lugar do mapa: a Ordem da Santa Cruz no Passo Alto, a Companhia da
//   Rocha Negra no seu castelo, os Penitentes da Cinza na Vila Queimada
//   (cidade tomada) e os Capuzes Vermelhos no Arraial de São Mamede.
//   Dá para entrar, subir de posto, fazer missões e tomar as fortalezas.
// =====================================================================
Object.assign(LINES, {
  loner: [
    "Keep walking, friend. I want no trouble.",
    "Four days and no bells from the Burgo. Nobody's coming.",
    "I've got what I need. Find your own.",
    "Keep off the high road at night. Trust me.",
  ],
  trader: [
    "Silver still talks — for now. Let's deal.",
    "Bread, ale, bandages, bolts. Fair prices. Mostly.",
    "Rings, crosses, silver plate — I'll take it all.",
  ],
  recruit: [
    "I can't do this alone much longer.",
    "If you've got bread and a roof, I've got two hands.",
    "I tended the sick at the hospice before it fell. I still know a thing or two.",
  ],
  member: ["Ready when you are.", "Quiet out there. Too quiet.", "We hold this place together, or not at all."],
  sguard: [
    "The merchant's inside. Keep your blade sheathed and we'll get along.",
    "Nobody comes through this door we don't want through it.",
    "Quiet day. Let's keep it so.",
  ],
  caravan: [
    "Roads are long and the guards cost silver. Let's trade.",
    "Fresh goods from the last village. Prices are what they are.",
    "We keep moving. Moving keeps us alive.",
  ],
  cguard: ["Talk to the master if you're buying.", "Eyes on the treeline. Always.", "We're paid when the mule arrives."],
});
const NC_MERCADORES = ["Master Simão", "Dona Mafalda", "Old Gaspar", "Brites the Chandler", "Fernão the Salter", "Mestre Lourenço", "Goody Teresa", "Pedro Alves"];

// ---------------- mercadores ----------------
function ncEstoque(rr, frade) {
  const pool = frade
    ? ["bandage", "bandage", "pills", "firstaid", "antibiotics", "serum", "water", "bread", "berries", "splint", "matches"]
    : ["beans", "water", "water", "bread", "bandage", "pills", "ammo", "rifle_ammo", "matches", "firstaid", "splint", "rod", "hatchet", "meat_cooked", "vest_light", "hardhat", "bottle", "lantern", "pack_small", "spear", "machete"];
  const st = [];
  for (let k = 0; k < 10; k++) {
    const id = pool[Math.floor(rr() * pool.length)];
    if (!ITEMS[id]) continue;
    const q = ["ammo", "rifle_ammo"].includes(id) ? 10 + Math.floor(rr() * 15) : 1 + Math.floor(rr() * 3);
    const s = st.find((x) => x.id === id);
    if (s) s.qty += q;
    else st.push({ id, qty: q });
  }
  if (frade && !st.find((s) => s.id === "serum")) st.push({ id: "serum", qty: 1 });
  return st;
}
function ncPorMercadores() {
  const rr = mulberry32(7171);
  const CHAO = new Set([TL.COBBLE, TL.ROAD, TL.DIRT, TL.GRASS, TL.SAND]);
  let k = 0;
  regions.forEach((r, ri) => {
    if (!["cidade", "aldeia", "vila", "fazenda", "mosteiro", "oasis"].includes(r.nc)) return;
    const cx = Math.floor(r.x + r.w / 2), cy = Math.floor(r.y + r.h / 2);
    let best = null, bd = 1e9;
    for (let y = r.y; y < r.y + r.h; y++)
      for (let x = r.x; x < r.x + r.w; x++) {
        if (!inB(x, y + 1) || !inB(x + 1, y)) continue;
        const i = idx(x, y);
        if (!CHAO.has(map[i]) || objGrid[i] || bld[i] >= 0 || doors.has(i) || !walk[idx(x, y + 1)] || objGrid[idx(x, y + 1)] || objGrid[idx(x + 1, y)] || !walk[idx(x + 1, y)]) continue;
        const d = Math.hypot(x - cx, y - cy) + (map[i] === TL.COBBLE ? 0 : 3);
        if (d < bd) { bd = d; best = [x, y]; }
      }
    if (!best) return;
    const [x, y] = best, frade = r.nc === "mosteiro";
    addObj({ type: "stall", x: x + 1, y, solid: true });
    const look = randomLookR(rr() < 0.5 ? "m" : "f", rr);
    if (frade) Object.assign(look, { jacket: "#4e3a28", jacketD: "#3a2a1c", pants: "#4e3a28", style: "bald" });
    npcs.push({
      id: 3800000 + k, role: "trader", name: frade ? "Brother Anselmo" : NC_MERCADORES[k % NC_MERCADORES.length],
      x: x * T + 8, y: (y + 1) * T + 12, hx: x * T + 8, hy: (y + 1) * T + 12, look,
      face: "down", phase: 0, moving: false, hp: 70, max: 70, weapon: frade ? "bat" : "shotgun", state: "idle",
      t: rr() * 3, cd: 0, wind: 0, swingT: 0, hurtT: 0, alive: true, recruitable: false, path: null, pathT: 0, dead: false,
      stock: ncEstoque(rr, frade), priceMul: frade ? 0.9 : 1,
    });
    k++;
  });
}
// caravanas: as vilas do mapa usam calçada e terra, não asfalto
townSpots = function () {
  TOWNS.length = 0;
  regions.forEach((r) => {
    if (!["cidade", "aldeia", "vila", "fazenda", "mosteiro"].includes(r.nc)) return;
    const [cx, cy] = regionCenter(r);
    let best = null, bd = 1e9;
    for (let y = Math.floor(cy) - 25; y <= cy + 25; y++)
      for (let x = Math.floor(cx) - 25; x <= cx + 25; x++) {
        if (!inB(x, y)) continue;
        const t = map[idx(x, y)];
        if (t !== TL.COBBLE && t !== TL.ROAD) continue;
        if (objGrid[idx(x, y)]) continue;
        const d = Math.hypot(x - cx, y - cy);
        if (d < bd) { bd = d; best = [x, y]; }
      }
    if (best) TOWNS.push({ name: r.name, x: best[0] * T + 8, y: best[1] * T + 12 });
  });
};

// ---------------- facções medievais ----------------
RANKS.splice(0, RANKS.length, "Recruit", "Footman", "Man-at-arms", "Sergeant", "Knight", "Captain", "Marshal", "Lord Commander");
LEADER_TITLES.splice(0, LEADER_TITLES.length, "Founder", "Lord", "Baron", "Count");
const NC_FACCOES = {
  "Order of the Holy Cross": {
    lugar: "Fortaleza do Passo Alto", lead: "Grand Master Gonçalo",
    pitch: "The Order held the pass against the Moor for two hundred years. Now we hold it against the dead. Take the cross, or take the road.",
    look: { jacket: "#d8d0bc", pants: "#4a4436", head: "fire_helmet" },
  },
  "Black Rock Company": {
    lead: "Captain Mendo the Grey", lugar: "Castelo de Roca Negra",
    pitch: "We sold our swords to the old count. The count is dead; the swords are still for sale. Silver, bread, and no questions.",
    look: { jacket: "#2e2a28", pants: "#2a2420", head: "mil_helmet" },
  },
  "Penitents of the Ash": {
    lead: "Brother Remígio", lugar: "Vila Queimada",
    pitch: "God has judged the world and found it wanting. We burned the village clean. Kneel with us, or burn with it.",
    look: { jacket: "#4a3e34", pants: "#3a302a", head: null, mask: "#2a2420" },
  },
  "Red Hoods": {
    lead: "Mother Urraca", lugar: "Arraial de São Mamede",
    pitch: "No lords, no tithes, no priests. We take what we need from the roads and look after our own. Simple.",
    look: { jacket: "#7a2a20", pants: "#3a2a22", head: "helmet_bike" },
  },
};
for (const [f, D] of Object.entries(NC_FACCOES)) {
  FAC_INFO[f] = { lead: D.lead, pitch: D.pitch };
  FAC_LOOK[f] = D.look;
}
function ncPorFaccoes() {
  FAC_SITES = [];
  for (const [f, D] of Object.entries(NC_FACCOES)) {
    const ri = regions.findIndex((r) => r && r.name === D.lugar);
    if (ri < 0) continue;
    const r = regions[ri], site = { fac: f, name: r.name, ri, camps: [], orig: f };
    const pts = [[r.x + r.w / 2, r.y + r.h / 2, 9], [r.x + 3, r.y + r.h / 2, 4]];
    for (const [x, y, size] of pts) {
      const c = { id: camps.length, kind: "faction", fac: f, ri, x: Math.floor(x) * T + 8, y: Math.floor(y) * T + 12, size, left: -1, spawned: false, name: f };
      camps.push(c);
      site.camps.push(c);
    }
    r.fac = f;
    FAC_SITES.push(site);
  }
  placeEnvoys();
}
{
  // walk/objGrid ainda não existem durante placePeople: monta no primeiro quadro do jogo
  let montado = false;
  const _pp = placePeople;
  placePeople = function () { _pp(); montado = false; };
  const montar = () => {
    montado = true;
    if (!npcs.some((n) => n.id >= 3800000 && n.id < 3810000)) ncPorMercadores();
    if (typeof setupSafeHouses === "function") setupSafeHouses();
    if (!FAC_SITES.some((s) => NC_FACCOES[s.orig || s.fac])) {
      camps = camps.filter((c) => !(c.kind === "faction" && NC_FACCOES[c.fac]));
      ncPorFaccoes();
    }
    if (typeof applyOwnership === "function") try { applyOwnership(); } catch (e) {}
    if (typeof setupCaravans === "function" && !CARAVANS.length) try { setupCaravans(); } catch (e) {}
  };
  // aviso de território (no After Light só existe no mapa expandido)
  let zona = null;
  const _lt = lifeTick;
  lifeTick = function (dt) {
    _lt(dt);
    if (!player) return;
    if (!montado) montar();
    const reg = regionAt(player.x, player.y), f = reg && reg.fac;
    if (f && f !== zona && f !== FAC.member && FAC_SITES.some((s) => s.fac === f && s.camps.some((c) => c.left !== 0))) {
      toast(`${f} hold ${reg.name}. They strike on sight.`);
      tip("faccoes", "Four powers hold ground in the March: the Order of the Holy Cross at the Passo Alto, the Black Rock Company in its castle, the Penitents of the Ash in the burned village and the Red Hoods at São Mamede. Their envoy waits outside: talk to them to join, rise in rank and one day take their walls.");
    }
    zona = f || null;
  };
  // rótulos no mapa
  const _dml = drawMilitaryLabels;
  drawMilitaryLabels = function (g, ox, oy, s) {
    _dml(g, ox, oy, s);
    for (const S of FAC_SITES) {
      const r = regions[S.ri];
      if (!r || !NC_FACCOES[S.orig]) continue;
      const own = S.fac === FAC.member;
      g.font = `${Math.round(12 * dpr)}px Cinzel, serif`;
      g.textAlign = "center";
      g.fillStyle = own ? "#8ae08a" : "#ff8a6a";
      g.fillText((own ? "⚑ " : "⚔ ") + S.fac, ox + (r.x + r.w / 2) * s, oy + (r.y + r.h) * s + 12 * dpr);
    }
  };
}
