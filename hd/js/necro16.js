"use strict";
// =====================================================================
// NECROTIC CRUSADE HD · 16 — PENTE FINO: nada moderno no jogo
//  1. Texto: todo texto que aparece na tela (painéis, menus, dicas, avisos,
//     rótulos desenhados no canvas) passa por um dicionário que troca o
//     vocabulário moderno pelo medieval (carro → carroça, polícia → guarda,
//     $ → pennies, gerador, rádio, helicóptero, hospital...).
//  2. Sem veículos: nenhum barco a motor, carro ou trailer no mapa.
//  3. A queda de helicóptero vira uma carroça de mantimentos emboscada.
//  4. Construção: some gerador, painel solar, bateria, holofote e lâmpada;
//     o resto ganha nome medieval (portão trancado, sebe de espinhos...).
//  5. Nomes de gente: todo nome moderno (Hank, Kai, Tariq...) vira nome
//     ibérico medieval.
//  6. Móveis que ainda pareciam modernos ganham desenho novo (cama, tina,
//     bacia, estante, cofre, barraca, lâmpada, vaso de planta...).
//  7. Ícones dos itens desenhados de novo em pixel art medieval, e usados
//     em todos os painéis (mochila, cinto, troca, ofícios).
// =====================================================================

// ---------------- 1. dicionário ----------------
const NC_DIC = [
  [/\bsolar storms?\b/gi, "plague"], [/\bthe flare\b/gi, "the plague"], [/\bpower grid\b/gi, "old order"], [/\bthe grid\b/gi, "the old order"],
  [/\b(before )?the lights went out\b/gi, "$1the dead rose"],
  [/\bcode[- ]lock(ed)? gate\b/gi, "Barred Gate"], [/\bcode[- ]lock(ed|s)?\b/gi, "padlock$1"], [/\b4-digit code\b/gi, "key"],
  [/\bbarbed wire\b/gi, "Thorn Barrier"], [/\bsandbags?\b/gi, "Earth Baskets"], [/\btin can line\b/gi, "Bell Line"],
  [/\bspike boards\b/gi, "Caltrop Boards"], [/\bfloodlights?\b/gi, "Brazier"], [/\bsolar panels?\b/gi, "Sundial"], [/\bwindow wall\b/gi, "Shuttered Wall"],
  [/\brain collector\b/gi, "Rain Barrel"], [/\bstorage box\b/gi, "Wooden Box"], [/,? ?DayZ style/gi, ""], [/\bDayZ\b/g, "old"],
  [/\bgenerators?\b/gi, "brazier"], [/\bbatter(y|ies)\b/gi, (m, a) => (a === "y" ? "candle" : "candles")],
  [/\bflashlights?\b/gi, "torch"], [/\belectricity\b/gi, "lamp oil"], [/\bneeds power\b/gi, "needs oil"], [/\bpowered\b/gi, "lit"],
  [/\b(fuel|gas|petrol) cans?\b/gi, "oil jug"], [/\bgasoline\b|\bpetrol\b/gi, "lamp oil"], [/\bfuel\b/gi, "lamp oil"],
  [/\bhelicopters?\b/gi, "supply wagon"], [/\bhelipad\b/gi, "tower top"], [/\bairplanes?\b|\bplanes?\b(?= crash)/gi, "wagon"],
  [/\bpolice stations?\b/gi, "guard barracks"], [/\bpolice officers?\b/gi, "watchmen"], [/\bpolicem[ae]n\b/gi, "watchmen"], [/\bpolice\b/gi, "town watch"],
  [/\bofficers?\b/gi, (m) => (m.endsWith("s") ? "watchmen" : "watchman")], [/\bcops?\b/gi, (m) => (m.endsWith("s") ? "watchmen" : "watchman")], [/\bdeputy\b/gi, "watchman"],
  [/\bhospitals?\b/gi, (m) => (m.endsWith("s") ? "hospices" : "hospice")], [/\bpharmac(y|ies)\b/gi, (m, a) => (a === "y" ? "apothecary" : "apothecaries")],
  [/\bsupermarkets?\b/gi, "market hall"], [/\bgas stations?\b/gi, "coaching inn"], [/\bhighways?\b/gi, "high road"], [/\basphalt\b/gi, "cobbles"], [/\bconcrete\b/gi, "stone"],
  [/\bapartments?\b/gi, "tenement"], [/\boffices?\b/gi, "counting house"], [/\bgarages?\b/gi, "stable"], [/\bparking lots?\b/gi, "yard"],
  [/\bradio rooms?\b/gi, "Bell Tower"], [/\bshielded radio\b/gi, "town crier"], [/\bemergency broadcast\b/gi, "Town crier"], [/\bradios?\b/gi, "signal horn"], [/\bwalkie[- ]talkies?\b/gi, "signal horn"],
  [/\bnuclear\b/gi, "plague"], [/\bradioactive\b/gi, "plague-ridden"], [/\bradiation\b/gi, "miasma"], [/\bantiviral\b/gi, "holy"], [/\bvirus\b/gi, "plague"],
  [/\bthe infection\b/gi, "the rot"], [/\binfection\b/gi, "rot"], [/\bvaccines?\b/gi, "holy water"],
  [/\bdoctors?\b/gi, (m) => (m.endsWith("s") ? "physicians" : "physician")], [/\bnurses?\b/gi, "sister"], [/\bparamedics?\b/gi, "friar"],
  [/\bmechanics\b(?= Book)/g, "Smithing"], [/\bmechanics?\b/gi, (m) => (m.endsWith("s") ? "smiths" : "smith")],
  [/\bmilitary\b/gi, "army"], [/\bsoldier crates?\b/gi, "supply chest"],
  [/\bcars?\b/gi, (m) => (m.endsWith("s") ? "carts" : "cart")], [/\btrucks?\b/gi, (m) => (m.endsWith("s") ? "wagons" : "wagon")],
  [/\bvehicles?\b/gi, (m) => (m.endsWith("s") ? "carts" : "cart")], [/\bvans?\b/gi, "wagon"], [/\bpickups?\b(?! )/gi, "wagon"],
  [/\bdriv(e|es|ing|er|ers|en)\b/gi, (m, a) => "rid" + a], [/\bengines?\b/gi, (m) => (m.endsWith("s") ? "bells" : "bell")], [/\bmotors?\b/gi, "wheels"],
  [/\bmotorbikes?\b|\bmotorcycles?\b|\bbikes?\b|\bbicycles?\b/gi, "mule"],
  [/\bfirearms?\b/gi, "bows"], [/\bguns?hots?\b/gi, "shouting"], [/\bgunfire\b/gi, "shouting"], [/\bguns?\b/gi, (m) => (m.endsWith("s") ? "crossbows" : "crossbow")],
  [/\brifles?\b/gi, (m) => (m.endsWith("s") ? "longbows" : "longbow")], [/\bpistols?\b/gi, "hand crossbow"], [/\bshotguns?\b/gi, "hunting bow"],
  [/\bammunition\b/gi, "bolts"], [/\bammo\b/gi, "bolts"], [/\bbullets?\b/gi, (m) => (m.endsWith("s") ? "bolts" : "bolt")], [/\bmagazines?\b/gi, "quiver"],
  [/\b(\d+) rounds\b/gi, "$1 bolts"], [/\brounds of\b/gi, "bolts of"], [/\bsilencers?\b|\bsuppressors?\b/gi, "waxed string"], [/\bscopes?\b/gi, "sight"],
  [/\bTVs?\b/g, "shrine"], [/\btelevisions?\b/gi, "shrine"], [/\bcomputers?\b/gi, "ledger"], [/\bphones?\b/gi, "letter"], [/\bcameras?\b/gi, "watchman"],
  [/\bsodas?\b/gi, "ale"], [/\bbeers?\b/gi, "ale"], [/\bcigarettes?\b/gi, "pipe-weed"], [/\bcanned food\b/gi, "pottage"], [/\bcans?\b(?= of)/gi, "jar"],
  [/\bplastic\b/gi, "clay"], [/\bkilometres?\b|\bkilometers?\b|\bkm\b/gi, "leagues"], [/\bisland\b/gi, "March"],
  [/\bzombies?\b/gi, "necrotics"], [/\bthe infected\b/gi, "the necrotics"], [/\binfected\b/gi, "necrotics"],
  [/\bYour cash\b/g, "Your purse"], [/\bcash\b/gi, "silver"],
  [/\$\s?(\d[\d,]*)/g, "$1 d"], [/(\d) ?USD\b/g, "$1 d"],
  [/\bAfter Light\b/g, "Necrotic Crusade"],
];
const ncCacheTxt = new Map();
function ncLimpar(s) {
  if (!s || s.length < 2 || !/[a-z$]/i.test(s)) return s;
  let r = ncCacheTxt.get(s);
  if (r !== undefined) return r;
  r = s;
  for (const [re, by] of NC_DIC) {
    re.lastIndex = 0;
    if (!re.test(r)) continue;
    re.lastIndex = 0;
    r = r.replace(re, (...a) => {
      const m = a[0];
      let out = typeof by === "function" ? by(...a) : by.replace(/\$(\d)/g, (_, n) => a[+n] ?? "");
      if (m[0] && m[0] === m[0].toUpperCase() && m[0] !== m[0].toLowerCase()) out = out.charAt(0).toUpperCase() + out.slice(1);
      return out;
    });
  }
  if (ncCacheTxt.size > 8000) ncCacheTxt.clear();
  ncCacheTxt.set(s, r);
  return r;
}
window.ncLimpar = ncLimpar;
// canvas
for (const fn of ["fillText", "strokeText"]) {
  const orig = CanvasRenderingContext2D.prototype[fn];
  CanvasRenderingContext2D.prototype[fn] = function (t, ...a) {
    return orig.call(this, typeof t === "string" ? ncLimpar(t) : t, ...a);
  };
}
// DOM: texto e atributos visíveis
{
  const ATR = ["title", "placeholder", "aria-label"];
  const limparNo = (n) => {
    if (n.nodeType === 3) {
      const p = n.parentNode;
      if (p && (p.nodeName === "SCRIPT" || p.nodeName === "STYLE")) return;
      const v = n.nodeValue, w = ncLimpar(v);
      if (w !== v) n.nodeValue = w;
    } else if (n.nodeType === 1) {
      if (n.nodeName === "SCRIPT" || n.nodeName === "STYLE") return;
      for (const a of ATR) if (n.hasAttribute && n.hasAttribute(a)) { const v = n.getAttribute(a), w = ncLimpar(v); if (w !== v) n.setAttribute(a, w); }
      for (const c of n.childNodes) limparNo(c);
    }
  };
  const obs = new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === "characterData") limparNo(m.target);
      else if (m.type === "attributes") limparNo(m.target);
      else for (const n of m.addedNodes) limparNo(n);
    }
  });
  const iniciar = () => { limparNo(document.body); obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR }); };
  window.ncLimparDOM = () => limparNo(document.body);
  if (document.body) iniciar(); else addEventListener("DOMContentLoaded", iniciar);
}
// textos que ficam em dados (falas, nomes de objetos)
for (const k in LINES) LINES[k] = LINES[k].map(ncLimpar);
for (const k in OBJ_NAMES) OBJ_NAMES[k] = ncLimpar(OBJ_NAMES[k]);

// ---------------- 2. sem veículos ----------------
{
  const _pv = placeVehicles;
  placeVehicles = function (WD) {
    _pv({ ...WD, cars: [], boats: [] });
    vehicles.length = 0;
    driving = null;
  };
}

// ---------------- 3. carroça de mantimentos emboscada (no lugar do helicóptero) ----------------
OBJ_NAMES.hcwreck = "Overturned Supply Wagon";
OBJ_NAMES.hccrate = "Crusader Supply Chest";
{
  const _hc = hcCrash;
  hcCrash = function (force) {
    const _toast = toast, _tip = tip;
    let dir = "";
    toast = (t) => {
      dir = (t.match(/to the ([a-z-]+)/) || [])[1] || "distance";
      _toast(`A war-horn sounds far to the ${dir}, then falls silent. A crusader supply train has been overrun. (rough spot marked on your map)`);
    };
    tip = (id) => _tip(id, "An ambushed supply wagon! Crusader chests hold the best gear in the March — but the dead that took it are still there, and you won't be the only one going for it. The wreck burns out after three days.");
    try { return _hc(force); } finally {
      toast = _toast; tip = _tip;
      for (const m of markers) if (m.hc) m.label = "⚔ Ambushed wagon (rough)";
    }
  };
}

// ---------------- 4. construção ----------------
{
  const esconder = new Set(["generator", "solar", "battery", "floodlight", "lamp"]);
  for (const p of BUILD) if (esconder.has(p.id)) p.cat = "Hidden";
  const N = {
    wall: ["Wooden Wall"], window: ["Shuttered Wall", "Wall with a shuttered window."], door: ["Door", "Can take a padlock"],
    floor: ["Plank Floor"], pier: ["Jetty Planks", "Build over water from the shore — fish from it"],
    gate: ["Barred Gate", "Locked with a padlock; the dead and bandits must smash it"], tower: ["Watchtower"],
    collector: ["Rain Barrel", "Slowly gathers clean rainwater"], storage: ["Wooden Box"], stash: ["Iron-bound Chest", "30 slots — place it anywhere"],
    cache: ["Buried Stash"], scrap: ["Dismantle", "Take apart furniture, carts, trees and your own builds"],
    barricade: ["Barricade"], sandbags: ["Earth Baskets", "Wicker baskets packed with earth. Blocks movement and arrows; stand behind to shoot over."],
    steelgate: ["Iron-bound Gate", "Takes twice as long to breach. Takes a padlock."], wire: ["Thorn Barrier", "Bramble and thorn: slows and cuts anything that crosses it, you included. Wears out."],
    spikes: ["Caltrop Boards", "Stab whoever steps on them. Good for a few steps, then they need repair."], cans: ["Bell Line", "Little bells on a cord: they ring when something crosses. Guards nearby go and look."],
  };
  for (const p of BUILD) if (N[p.id]) { p.name = N[p.id][0]; if (N[p.id][1]) p.desc = N[p.id][1]; }
  const i = BUILD_CATS.indexOf("Power");
  if (i >= 0) BUILD_CATS.splice(i, 1);
  const j = BUILD_CATS.indexOf("Scrap");
  if (j >= 0) BUILD_CATS[j] = "Scrap";
}

// ---------------- 5. nomes ----------------
const NC_NOMES_M = ["Afonso", "Álvaro", "Bento", "Brás", "Diogo", "Duarte", "Egas", "Estêvão", "Fernão", "Gil", "Gonçalo", "Henrique", "Jorge", "Lopo", "Martim", "Mem", "Nuno", "Paio", "Pêro", "Rui", "Sancho", "Soeiro", "Tristão", "Vasco", "Vicente", "Godinho", "Mendo", "Ramiro", "Fafes", "Garcia"];
const NC_NOMES_F = ["Aldonça", "Beatriz", "Berengária", "Brites", "Catarina", "Constança", "Elvira", "Filipa", "Guiomar", "Inês", "Isabel", "Joana", "Leonor", "Mafalda", "Maior", "Mécia", "Orraca", "Sancha", "Teresa", "Urraca", "Violante", "Xamena", "Dulce", "Branca"];
const NC_NOMES_OK = new Set([...NC_NOMES_M, ...NC_NOMES_F]);
FIRST.splice(0, FIRST.length, ...NC_NOMES_M.slice(0, 14), ...NC_NOMES_F.slice(0, 14));
function ncNomeMedieval(n) {
  if (!n || typeof n.name !== "string") return;
  const nome = n.name;
  if (nome.includes(" ") || NC_NOMES_OK.has(nome) || n.ncNomeado) return;
  const L = n.look && n.look.sex === "f" ? NC_NOMES_F : NC_NOMES_M;
  let h = 0;
  for (const c of String(n.id) + nome) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  n.name = L[h % L.length];
  n.ncNomeado = true;
}
{
  let t = 0;
  const _lt = lifeTick;
  lifeTick = function (dt) {
    _lt(dt);
    if ((t -= dt) > 0) return;
    t = 1.5;
    for (const n of npcs) ncNomeMedieval(n);
    if (typeof CARAVANS !== "undefined") for (const c of CARAVANS) for (const m of c.members || []) ncNomeMedieval(m);
  };
}

// ---------------- 6. móveis com desenho novo ----------------
{
  const _drawObjM = drawObj;
  drawObj = function (g, o, sx, sy, now) {
    const P = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(sx + a, sy + b, w, h); };
    switch (o.type) {
      case "bed": // cama de madeira com colchão de palha e manta de lã
        P(1, -6, 14, 22, "#4a3220"); P(2, -5, 12, 20, "#c8b27a"); P(2, -5, 12, 2, "#e0d0a0");
        P(2, 2, 12, 12, "#7a3a2a"); P(2, 2, 12, 1, "#9a4a34"); P(3, 6, 10, 1, "#5a2a1e"); P(1, 15, 14, 1, "#2e2014"); return;
      case "bathtub": // tina de madeira com aros de ferro
        P(1, -1, 14, 16, "#6a4a2c"); P(2, 0, 12, 14, "#7a5634"); P(3, 1, 10, 11, "#4a5a5a"); P(4, 2, 4, 1, "#6a7a76");
        P(1, 3, 14, 1, "#3a3a38"); P(1, 11, 14, 1, "#3a3a38"); return;
      case "sink": // bacia de barro num banco de madeira
        P(3, 4, 10, 8, "#5a3e26"); P(3, 11, 1, 3, "#3e2a1a"); P(12, 11, 1, 3, "#3e2a1a");
        P(2, 1, 12, 4, "#a8704a"); P(3, 2, 10, 2, "#5a6a6a"); P(4, 2, 3, 1, "#7a8a86"); return;
      case "shelf": // estante de tábuas com potes e cestos
        P(1, -8, 14, 22, "#4e3422"); P(2, -7, 12, 20, "#2e2016");
        for (const y of [-2, 5, 12]) P(2, y, 12, 1, "#6a4a2e");
        P(3, -5, 3, 3, "#a8704a"); P(8, -6, 4, 4, "#8a7a4a"); P(3, 2, 4, 3, "#6a5a3a"); P(9, 1, 3, 4, "#a8704a"); P(4, 9, 7, 3, "#c8b27a"); return;
      case "safe": // arca forrada de ferro
        P(1, 2, 14, 12, "#5a3e26"); P(1, 2, 14, 2, "#6e4e30"); P(1, 5, 14, 1, "#3a3a38"); P(1, 10, 14, 1, "#3a3a38");
        P(3, 2, 1, 12, "#3a3a38"); P(12, 2, 1, 12, "#3a3a38"); P(7, 6, 2, 3, "#b89a4a"); return;
      case "lamp": case "streetlight": // castiçal de pé
        P(7, -4, 2, 17, "#3a2a1e"); P(5, 12, 6, 2, "#3a2a1e"); P(5, -5, 6, 2, "#5a4a3a"); P(7, -9, 2, 4, "#e0d6b8");
        P(7, -12 - (Math.random() < 0.5 ? 1 : 0), 2, 3, "#f8c040"); return;
      case "plant": // vaso de barro com ervas
        P(5, 6, 6, 7, "#9a5a34"); P(4, 6, 8, 2, "#b06a3e"); P(6, 12, 4, 1, "#6a3a20");
        P(5, 1, 2, 5, "#5a7a34"); P(8, 0, 2, 6, "#6a8a3a"); P(10, 2, 2, 4, "#4e6a2e"); P(4, 3, 2, 3, "#6a8a3a"); P(7, -1, 1, 2, "#8aa04a"); return;
      case "tent": // pavilhão de lona crua
        P(0, -2, 32, 18, "#b8a47a"); P(0, -2, 32, 2, "#d0bc90"); P(15, -6, 2, 22, "#5a3e26"); P(13, 6, 6, 10, "#3a2a1a");
        P(0, 15, 32, 1, "#7a6a4a"); P(4, 2, 1, 12, "#a08c64"); P(27, 2, 1, 12, "#a08c64"); P(14, -8, 4, 3, "#8e2a20"); return;
      case "bedroll": // enxergão de palha com manta
        P(2, 0, 12, 30, "#c8b27a"); P(2, 0, 12, 2, "#e0d0a0"); P(2, 12, 12, 16, "#6a4a3a"); P(3, 16, 10, 1, "#4a3428"); return;
      case "collector": // barril de chuva
        P(3, 0, 10, 14, "#6a4a2c"); P(3, 2, 10, 1, "#3a3a38"); P(3, 11, 10, 1, "#3a3a38"); P(4, 0, 8, 2, "#4a6a7a"); P(5, 0, 3, 1, "#7a9aa8"); return;
      case "bench": P(0, 5, 16, 3, "#6a4a2c"); P(0, 5, 16, 1, "#7e5a36"); P(1, 8, 2, 5, "#3e2a1a"); P(13, 8, 2, 5, "#3e2a1a"); return;
      case "bin": case "trash": P(4, 4, 8, 10, "#8a6a3a"); for (let k = 0; k < 4; k++) P(4, 5 + k * 2, 8, 1, "#6a4e2a"); P(3, 3, 10, 2, "#a07a44"); return;
      case "mailbox": case "hydrant": case "pump": case "vending": case "atm": case "phone": case "computer": case "car": case "bike": return;
      case "hcwreck": { // carroça tombada, roda solta, cavalo morto e fumaça
        const W2 = (o.w || 6) * T;
        g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(sx + W2 / 2, sy + 30, W2 * 0.55, 14, 0, 0, 6.283); g.fill();
        P(10, 4, 52, 22, "#5a3e26"); P(10, 4, 52, 3, "#7a5634"); for (let k = 0; k < 6; k++) P(14 + k * 8, 7, 1, 19, "#3e2a1a");
        P(8, 2, 56, 3, "#3e2a1a"); P(60, 8, 26, 2, "#4e3422"); // varal
        P(18, 26, 12, 12, "#2e2016"); P(20, 28, 8, 8, "#5a3e26"); P(23, 26, 2, 12, "#2e2016"); P(18, 31, 12, 2, "#2e2016"); // roda
        P(68, 20, 22, 9, "#4a3e36"); P(68, 27, 22, 2, "#2e2620"); P(88, 16, 8, 6, "#e0d8c0"); P(92, 18, 2, 1, "#1a1412"); // cavalo
        P(40, 30, 9, 6, "#8a6a3a"); P(41, 31, 7, 1, "#a8884a"); P(52, 32, 6, 4, "#c8b27a"); // saco e caixote
        P(6, 18, 4, 2, "rgba(80,14,10,.6)"); P(64, 30, 6, 2, "rgba(80,14,10,.6)");
        const t = (now || performance.now()) / 1000;
        for (let k = 0; k < 6; k++) { const ph = (t * 0.4 + k / 6) % 1; g.fillStyle = `rgba(70,66,60,${0.35 * (1 - ph)})`; g.beginPath(); g.arc(sx + 34 + Math.sin(ph * 6 + k) * 6, sy + 4 - ph * 46, 4 + ph * 9, 0, 6.283); g.fill(); }
        return;
      }
      case "hccrate": // arca de mantimentos dos cruzados
        P(1, 2, 14, 12, "#6a4a2c"); P(1, 2, 14, 2, "#7e5a36"); P(1, 7, 14, 1, "#3a3a38"); P(6, 4, 4, 6, "#d8d0bc"); P(7, 4, 2, 6, "#8e2a20"); P(6, 6, 4, 2, "#8e2a20");
        if (o.searched) P(2, 3, 12, 2, "#2e2016"); return;
    }
    return _drawObjM(g, o, sx, sy, now);
  };
}

// ---------------- 7. ícones medievais ----------------
{
  const cv = document.createElement("canvas");
  cv.width = cv.height = 16;
  const g = cv.getContext("2d");
  const fazer = (f) => { g.clearRect(0, 0, 16, 16); const P = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; f(P); return cv.toDataURL(); };
  const madeira = "#7a5634", madeiraE = "#4a3220", ferro = "#8a8a86", ferroE = "#4e4e4a";
  const besta = (stock, metal, grande) => (P) => {
    P(2, 7, 11, 2, stock); P(2, 9, 3, 2, stock); P(12, 6, 2, 4, madeiraE);              // coronha
    P(9, 2, 2, 12, metal); P(8, 2, 1, 1, metal); P(8, 13, 1, 1, metal);                 // arco
    P(8, 3, 1, 10, "#d8ccb0");                                                          // corda
    if (grande) { P(13, 7, 2, 2, ferroE); P(1, 6, 1, 4, metal); }
  };
  const arco = (c, longo) => (P) => {
    const y0 = longo ? 0 : 2, y1 = longo ? 16 : 14;
    for (let y = y0; y < y1; y++) { const t = (y - y0) / (y1 - y0 - 1), x = 4 + Math.round(Math.sin(t * Math.PI) * 5); P(x, y, 2, 1, c); }
    P(4, y0, 1, y1 - y0, "#d8ccb0"); P(9, 7, 2, 2, "#3a2414");
  };
  const flechas = (ponta, pena, n) => (P) => {
    for (let k = 0; k < n; k++) { const x = 3 + k * 3; P(x, 3, 1, 10, "#a8884a"); P(x - 1, 1, 3, 2, ponta); P(x - 1, 12, 1, 3, pena); P(x + 1, 12, 1, 3, pena); }
    P(2, 9, 12, 2, "#5a3e26");
  };
  const elmo = (c, tipo) => (P) => {
    const d = "#2a2a28";
    if (tipo === "chapeu") { P(4, 3, 8, 6, c); P(1, 8, 14, 2, c); P(5, 4, 2, 2, "#c8c8c4"); P(1, 10, 14, 1, d); }
    else if (tipo === "nasal") { P(7, 1, 2, 2, c); P(5, 3, 6, 3, c); P(4, 6, 8, 5, c); P(7, 11, 2, 3, c); P(5, 4, 2, 2, "#c8c8c4"); }
    else if (tipo === "fechado") { P(3, 2, 10, 12, c); P(3, 2, 10, 2, "#b8b8b4"); P(4, 7, 8, 1, d); P(7, 8, 2, 4, d); P(3, 13, 10, 1, d); }
    else if (tipo === "couro") { P(4, 3, 8, 8, c); P(3, 6, 10, 5, c); P(4, 4, 3, 2, "#8a6a4a"); P(3, 11, 10, 1, "#3a2414"); }
    else if (tipo === "barrete") { P(3, 5, 10, 6, c); P(4, 3, 8, 3, c); P(3, 11, 10, 2, "#3a1a14"); P(10, 3, 3, 2, "#d8b84a"); }
    else { P(3, 2, 10, 4, "#1e1a18"); P(2, 6, 12, 3, "#1e1a18"); P(5, 7, 2, 1, "#c8b878"); P(9, 7, 2, 1, "#c8b878"); P(7, 8, 2, 7, "#d8ccb0"); }
  };
  const tronco = (c, trama) => (P) => {
    P(3, 2, 10, 12, c); P(1, 3, 3, 6, c); P(12, 3, 3, 6, c); P(6, 2, 4, 2, "#2a2420");
    if (trama === "malha") for (let y = 4; y < 14; y += 2) for (let x = 3 + (y % 4 ? 1 : 0); x < 13; x += 2) P(x, y, 1, 1, "#5a5a56");
    if (trama === "acolchoado") for (let y = 5; y < 14; y += 3) P(3, y, 10, 1, "#6a5a3e");
    if (trama === "brigantina") for (let y = 4; y < 14; y += 3) for (let x = 4; x < 13; x += 3) P(x, y, 1, 1, "#c8b878");
    if (trama === "placa") { P(4, 3, 8, 10, "#b0b0aa"); P(7, 3, 2, 10, "#d0d0ca"); P(3, 13, 10, 1, "#5a5a56"); }
    if (trama === "cruz") { P(7, 4, 2, 8, "#8e2a20"); P(5, 6, 6, 2, "#8e2a20"); }
  };
  const capa = (c) => (P) => { P(5, 1, 6, 3, c); P(3, 4, 10, 11, c); P(2, 8, 12, 7, c); P(7, 4, 2, 2, "#c8a040"); P(3, 14, 10, 1, "#2a2016"); };
  const bolsa = (c) => (P) => { P(3, 5, 10, 9, c); P(3, 5, 10, 3, "#2a2016"); P(5, 2, 6, 3, "#2a2016"); P(7, 8, 2, 2, "#b89a4a"); P(3, 13, 10, 1, "#2a2016"); };
  const frasco = (vidro, liquido, rolha = "#7a5634") => (P) => { P(6, 1, 4, 2, rolha); P(7, 3, 2, 2, vidro); P(4, 5, 8, 9, vidro); P(5, 8, 6, 5, liquido); P(5, 6, 2, 1, "#e8f0f0"); P(4, 14, 8, 1, "#2a2420"); };
  const odre = (c, liq) => (P) => { P(4, 4, 8, 10, c); P(3, 7, 10, 6, c); P(6, 2, 4, 2, "#3a2414"); P(5, 5, 2, 2, liq); P(3, 13, 10, 1, "#2a1a10"); };
  const jarro = (c) => (P) => { P(5, 2, 6, 2, "#3a2414"); P(4, 4, 8, 10, c); P(3, 6, 10, 6, c); P(5, 7, 2, 4, "#d0a070"); P(4, 14, 8, 1, "#2a1a10"); };
  const moedas = (P) => { for (const [x, y] of [[3, 8], [8, 9], [5, 4], [10, 5]]) { P(x, y, 4, 4, "#c8c8c4"); P(x + 1, y + 1, 2, 2, "#8a8a86"); } };
  const pergaminho = (c) => (P) => { P(3, 3, 10, 10, c); P(2, 2, 12, 2, "#a8987a"); P(2, 12, 12, 2, "#a8987a"); for (let y = 5; y < 11; y += 2) P(5, y, 6, 1, "#5a3a2a"); };
  const ARTE = {
    beans: jarro("#9a5a34"), chips: (P) => { P(2, 4, 12, 9, "#c8a060"); P(2, 4, 12, 2, "#d8b878"); for (const [x, y] of [[4, 7], [8, 8], [11, 6], [6, 10]]) P(x, y, 1, 1, "#7a5a2a"); },
    soda: (P) => { P(4, 3, 8, 11, madeira); P(4, 5, 8, 1, ferroE); P(4, 11, 8, 1, ferroE); P(12, 6, 2, 5, madeiraE); P(5, 2, 6, 2, "#e8dcc0"); },
    water: odre("#8a5a34", "#7aa8c8"), dirty_water: odre("#6a4a2c", "#6a6a3a"), bottle: odre("#8a6a4a", "#3a2a1a"),
    bandage: (P) => { P(3, 5, 10, 7, "#e0d8c0"); P(3, 5, 2, 7, "#c8bea6"); P(11, 6, 3, 3, "#d0c8b0"); P(5, 8, 6, 1, "#b8ae96"); },
    splint: (P) => { P(4, 1, 2, 14, madeira); P(10, 1, 2, 14, madeira); P(3, 5, 10, 2, "#e0d8c0"); P(3, 10, 10, 2, "#e0d8c0"); },
    pills: (P) => { P(3, 4, 10, 3, "#8a6a4a"); P(4, 8, 9, 3, "#7a5a3a"); P(2, 12, 11, 2, "#9a7a5a"); },
    vitamins: (P) => { P(7, 9, 2, 6, "#5a3a20"); P(4, 2, 3, 8, "#5a7a34"); P(7, 1, 3, 9, "#6a8a3a"); P(10, 3, 3, 7, "#4e6a2e"); P(5, 9, 6, 2, "#c8a040"); },
    firstaid: bolsa("#7a5634"), repair_kit: bolsa("#5a4a3a"), rotten: jarro("#5a6a3a"),
    meat_cooked: null, matches: (P) => { P(2, 6, 8, 5, "#5a5a56"); P(2, 6, 8, 1, "#8a8a86"); P(10, 5, 4, 8, "#3a3a38"); P(12, 2, 1, 2, "#f8c040"); P(11, 3, 1, 1, "#ffe080"); },
    lantern: (P) => { P(6, 1, 4, 2, ferroE); P(4, 3, 8, 11, ferroE); P(5, 4, 6, 9, "#e8a040"); P(7, 6, 2, 5, "#fff0b0"); P(4, 14, 8, 1, "#2a2a28"); },
    gascan: (P) => { P(4, 3, 8, 11, "#a06a3e"); P(6, 1, 4, 2, "#3a2414"); P(11, 5, 3, 5, "#a06a3e"); P(5, 6, 2, 4, "#c88a54"); P(4, 14, 8, 1, "#2a1a10"); },
    gascan_e: (P) => { P(4, 3, 8, 11, "#7a5a3e"); P(6, 1, 4, 2, "#3a2414"); P(11, 5, 3, 5, "#7a5a3e"); P(4, 14, 8, 1, "#2a1a10"); },
    batteries: (P) => { for (const x of [3, 7, 11]) { P(x, 5, 3, 9, "#e8dcc0"); P(x + 1, 3, 1, 2, "#3a2a1a"); P(x, 13, 3, 1, "#b8ac90"); } },
    helmet_bike: elmo("#6a4a2e", "couro"), hardhat: elmo("#8a8a86", "chapeu"), fire_helmet: elmo("#7a7c78", "nasal"), mil_helmet: elmo("#8e8e88", "fechado"),
    police_cap: elmo("#8e2a20", "barrete"), gasmask: elmo(null, "bico"),
    vest_light: tronco("#8a7a5a", "acolchoado"), vest_heavy: tronco("#7a7a74", "malha"), tac_vest: tronco("#6a5a3e", "brigantina"), plate_heavy: tronco("#9a9a94", "placa"),
    hoodie: tronco("#6a4a34", ""), rain_jacket: capa("#5a5a3a"), winter_coat: capa("#7a5a3a"), camo_jacket: capa("#4a5a34"), ghillie: capa("#3e5a2a"), hazmat: capa("#4a3e34"),
    pack_small: bolsa("#6a5034"), pack_hiking: bolsa("#7a5a34"), pack_mil: bolsa("#5a4a30"), pack_tac: bolsa("#4e4230"),
    pistol: besta(madeira, ferro, false), revolver: besta(madeiraE, ferro, false), smg: besta(madeira, ferroE, false), sks: besta(madeira, madeiraE, false), crossbow: besta(madeira, madeiraE, false),
    ak47: besta(madeira, ferro, true), m4: besta(madeiraE, "#b0b0aa", true), lmg: besta(madeiraE, ferroE, true), svd: besta(madeira, "#b0b0aa", true), battle: besta(madeiraE, ferro, true), m82: besta(madeiraE, "#b0b0aa", true),
    shotgun: arco("#8a5a34", false), dbshotgun: arco("#6a3a20", false), rifle: arco("#8a6a3a", true), mosin: arco("#a07a44", true), sniper: arco("#5a3a20", true), dmr: arco("#7a4a2a", true),
    ammo: flechas(ferro, "#e0d8c0", 3), ammo_762: flechas(ferro, "#8e2a20", 4), ammo_556: flechas("#b0b0aa", "#e0d8c0", 4), shells: flechas("#6a6a66", "#5a7a34", 3),
    rifle_ammo: flechas(ferro, "#e0d8c0", 4), ammo_357: flechas(ferroE, "#e0d8c0", 3), ammo_50: flechas(ferroE, "#8e2a20", 2), bolts: flechas(madeiraE, "#c8b27a", 3),
    sup_pistol: (P) => { P(3, 3, 10, 10, "#c8b27a"); P(5, 5, 6, 6, "#2a2016"); P(6, 6, 4, 4, "#c8b27a"); }, sup_rifle: (P) => { P(3, 3, 10, 10, "#a8987a"); P(5, 5, 6, 6, "#2a2016"); P(6, 6, 4, 4, "#a8987a"); },
    red_dot: (P) => { P(7, 2, 2, 12, ferro); P(4, 7, 8, 2, ferro); }, scope_4x: (P) => { P(6, 2, 4, 12, "#a8884a"); P(5, 2, 6, 2, ferroE); }, scope_8x: (P) => { P(6, 2, 4, 12, "#8a6a3a"); P(5, 2, 6, 2, ferroE); P(5, 12, 6, 2, ferroE); }, scope_12x: (P) => { P(6, 1, 4, 14, "#6a4a2a"); P(5, 1, 6, 2, ferro); P(5, 13, 6, 2, ferro); },
    gun_light: (P) => { P(7, 6, 2, 9, madeiraE); P(6, 3, 4, 3, "#3a2a1a"); P(6, 1, 4, 3, "#f8a040"); P(7, 0, 2, 2, "#ffe080"); },
    nvg: frasco("#6a8a7a", "#3a5a4a"), serum: frasco("#a8c8d8", "#d8e8f0", "#c8a040"), antibiotics: frasco("#8a7a5a", "#e0d0a0"), prussian: frasco("#5a4a3a", "#3a2a1a"),
    iodine: (P) => { P(4, 5, 8, 9, "#c8b890"); P(5, 3, 6, 2, "#8a6a4a"); P(6, 8, 4, 3, "#e8e4d8"); },
    charcoal: (P) => { P(3, 8, 10, 6, "#2a2826"); P(5, 6, 6, 3, "#3a3836"); P(6, 9, 2, 1, "#5a5856"); },
    geiger: (P) => { P(7, 6, 2, 9, madeira); P(4, 1, 2, 6, madeira); P(10, 1, 2, 6, madeira); P(5, 5, 6, 2, madeira); },
    labnotes: pergaminho("#d8ccb0"), roadmap: pergaminho("#c8b890"), nc_pagina: (P) => { P(3, 2, 10, 12, "#d8ccb0"); for (let y = 4; y < 12; y += 2) P(5, y, 6, 1, "#8e2a20"); P(10, 2, 3, 3, "#a8987a"); },
    watch: (P) => { P(5, 1, 6, 5, "#c8c8c4"); P(6, 2, 4, 3, "#6a2020"); P(7, 6, 2, 5, "#c8c8c4"); P(4, 11, 8, 2, "#c8c8c4"); P(5, 2, 1, 3, "#e8e8e4"); },
    cash: moedas, gold: null, ring: null, necklace: null,
    mre: (P) => { P(3, 4, 10, 9, "#c8a060"); P(3, 4, 10, 2, "#a8884a"); P(6, 8, 4, 3, "#7a3a2a"); P(3, 13, 10, 1, "#5a3e26"); },
    codelock: (P) => { P(4, 7, 8, 7, "#5a5a56"); P(5, 3, 1, 5, "#8a8a86"); P(10, 3, 1, 5, "#8a8a86"); P(6, 2, 4, 1, "#8a8a86"); P(7, 9, 2, 3, "#1a1a18"); },
    nc_sinete: (P) => { P(4, 5, 8, 8, "#3a3a38"); P(5, 6, 6, 6, "#1e1e1c"); P(7, 7, 2, 4, "#b89a4a"); P(6, 8, 4, 2, "#b89a4a"); P(6, 2, 4, 3, "#5a5a56"); },
  };
  for (const [id, f] of Object.entries(ARTE)) if (f && ITEMS[id]) ICONS[id] = fazer(f);
  // ícone de construção que ainda mostrava vidro e metal
  ICONS.b_window = fazer((P) => { P(1, 2, 14, 12, "#6e5236"); P(1, 2, 14, 2, "#2e2418"); P(4, 5, 8, 6, "#2a2016"); P(4, 5, 4, 6, "#7a5634"); P(8, 5, 4, 6, "#7a5634"); P(7, 5, 2, 6, "#3e2a1a"); });
  if (ICONS.b_collector) ICONS.b_collector = fazer((P) => { P(4, 2, 8, 12, "#6a4a2c"); P(4, 4, 8, 1, "#3a3a38"); P(4, 11, 8, 1, "#3a3a38"); P(5, 2, 6, 2, "#4a6a7a"); });
  if (ICONS.b_tent) ICONS.b_tent = fazer((P) => { for (let y = 3; y < 14; y++) P(8 - (y - 3) / 2 | 0, y, (y - 3) + 1, 1, "#b8a47a"); P(7, 9, 2, 5, "#3a2a1a"); P(7, 1, 2, 3, "#8e2a20"); });
  // os painéis que usavam os desenhos vetoriais modernos passam a usar estes ícones
  window.item21 = (id) => (ICONS[id] ? `<img class="ico19 nc-ico" src="${ICONS[id]}" alt="">` : "");
}

// ---------------- telas e opções que ainda falavam do mundo moderno ----------------
{
  const $ = (id) => document.getElementById(id);
  const steer = $("o-steer");
  if (steer && steer.closest("label")) steer.closest("label").style.display = "none";
  const sp = document.querySelector(".spawn-row");
  if (sp) { sp.style.display = "none"; const lb = sp.previousElementSibling; if (lb && lb.tagName === "LABEL") lb.style.display = "none"; }
  for (const d of document.querySelectorAll("#professions .prof")) {
    const p = PROFESSIONS[d.dataset.id];
    if (p) d.innerHTML = `<strong>${p.name}</strong><span>${p.desc}</span>`;
  }
  const bs = $("btn-start");
  if (bs) bs.textContent = "Take up the cross";
}
NC_DIC.push([/\bAFTER LIGHT\b/g, "NECROTIC CRUSADE"], [/W gas, A\/D steer/g, "W forward, A/D turn"], [/\bEngineer\b/g, "Carpenter"], [/\bCedar Falls\b/g, "Aldeia do Lago"]);
ncCacheTxt.clear();
NC_DIC.unshift([/E\s+next to a (vehicle|cart)[\s\S]*?E get out · /g, ""]);
NC_DIC.push([/\bScrap\b(?! Iron)/g, "Dismantle"], [/\binfects\b/gi, "curses"], [/\bCEDAR \d+\b/g, "HD"], [/\bAK-47\b/g, "Crossbow"]);
ncCacheTxt.clear();
{ const h = document.getElementById("controls-help"); if (h) h.innerHTML = ncLimpar(h.innerHTML); }

ncCacheTxt.clear();
if (window.ncLimparDOM) window.ncLimparDOM();

// telhados: nada de telhado plano com ar-condicionado nem de chapa de metal
{
  const _mr = makeRoof;
  makeRoof = function (b) {
    if (b && (b.metal || (typeof FLAT !== "undefined" && FLAT.has(b.t)))) return _mr({ ...b, t: "house_m", metal: false });
    return _mr(b);
  };
}

// descrições de itens que ainda falavam de armas de fogo, rádio e radiação
{
  const D = {
    water: "Safe to drink. Leaves an empty flask.", rod: "Use it at the water's edge or from a jetty.",
    gascan: "A jug of lamp oil. Feeds lanterns and braziers.", gascan_e: "An empty oil jug. Fill it from a barrel of lamp oil.",
    pack_small: "A small leather satchel. +8 slots.", pack_hiking: "A pilgrim's frame pack. +16 slots.", pack_mil: "A soldier's canvas pack. +24 slots.",
    pack_tac: "A knight's great pack with straps and pouches. +30 slots.", hoodie: "A little warmth. Soaks up rain.",
    vitamins: "Feverfew, sage and thyme. Helps you shake off a chill faster.",
    codelock: "Stand next to any door, gate, chest or cupboard and use it to lock it. Only you hold the key; bandits can't loot locked storage.",
    m4: "A steel-bowed crossbow, quick to span. Hold to loose bolt after bolt.", nvg: "A bitter herbal draught. Drink it to see in the dark for one night.",
    batteries: "Tallow candles. Fuel for lanterns and long nights.", tac_vest: "Cloth-covered steel plates riveted together, with pouches: good protection and +6 slots.",
    camo_jacket: "A green-and-brown hunter's cloak. Bandits spot you from closer in.", mre: "Salt pork, hard bread and a skin of watered wine.",
    sniper: "A tall war bow. Fit a sight to it and aim to look far ahead.",
    sup_pistol: "A waxed, muffled string for the hand crossbow. Much quieter shots.", sup_rifle: "A muffled string for crossbows and bows. Much quieter shots.",
    red_dot: "A brass sighting pin for crossbows. Tighter aim.", scope_4x: "A fletcher's sighting notch. Aim to look about 12 tiles ahead.",
    scope_8x: "A hunter's sighting rod for long bows. Aim to look about 24 tiles ahead.", scope_12x: "A marksman's sight for the war bow. Aim to look about 36 tiles ahead.",
    gun_light: "A small torch bound to a crossbow. Lights where you aim at night — but others see it too.", shovel: "Digs a buried stash (BUILD → Storage). Clumsy weapon.",
    iodine: "Coarse salt and herbs. For a while, the miasma of the dead hurts you half as much.", prussian: "A foul draught the friars brew. Purges a good part of the miasma from your body.",
    geiger: "A forked hazel rod. It twitches near the miasma of the dead.", labnotes: "Notes in a heretic's hand, describing the rite at Valmorto.",
    hazmat: "A waxed robe sealed at the cuffs: keeps out most of the miasma and makes bites less likely to break the skin. Not warm.",
    gasmask: "A beaked mask stuffed with herbs: roughly halves the miasma you breathe.", police_cap: "A red wool cap of the Burgo watch. Mostly for show now.",
    plate_heavy: "A full harness of plate: the best protection there is — and bites rarely get through.",
    lmg: "A heavy repeating crossbow on a stand. Hold to loose. Loud as a cart crash — everything nearby will hear it.",
    dmr: "A horn-and-sinew bow. Takes a sight and a muffled string.", revolver: "A heavy hand crossbow. Hits hard, slow to span.",
    smg: "A box-fed repeating crossbow. Hold to loose bolt after bolt. Eats bolts.", dbshotgun: "A short recurve bow. Fast and brutal up close.",
    sks: "A light crossbow, easy to span.", mosin: "An old yew longbow. Still kills at long range.", svd: "A heavy siege crossbow with a long stock. Takes a sight.",
    battle: "A steel arbalest. Hits like a hammer.", m82: "A windlass arbalest. Enormous. Nothing walks away from it. Takes arbalest quarrels.",
    crossbow: "Almost silent. Slow to span. Shoots wooden bolts.", ghillie: "A cloak sewn with leaves and moss. Lie still in grass or trees and you're almost invisible.",
    ak47: "A soldier's crossbow. Punches through mail at close range.",
  };
  for (const [k, v] of Object.entries(D)) if (ITEMS[k]) ITEMS[k].desc = v;
}
NC_DIC.push(
  [/\bnight vision\b/gi, "owl's-eye draught"], [/\bfridges?\b/gi, "larder"], [/\bwith power\b/gi, "kept cool"],
  [/Power this house \(generator, or solar \+ battery\) and it keeps your food fresh\./g, "Keep food in a cool larder and it stays fresh longer."],
  [/\bMedics?\b/g, "Healer"], [/\bHalcyon( research)? annex\b/gi, "Valmorto chapel"], [/\bBlack Rock Nuclear Station\b/gi, "plague pits"],
  [/\bwork ?shop\b/gi, "smithy"], [/\bmanifest\b/gi, "ledger"], [/\btruckload\b/gi, "cartload"], [/\bthe sky went white\b/gi, "the dead rose"],
  [/\bsubmachine\b/gi, "repeating"], [/\b\d+(\.\d+)?mm\b/gi, "bolts"], [/\.(308|50)\b/g, "bolts"], [/\bsuppressor\b/gi, "muffled string"],
);
ncCacheTxt.clear();
if (window.ncLimparDOM) window.ncLimparDOM();
NC_DIC.unshift([/^\s*Infected\s*$/, "Plague-bitten"], [/\bInfected \(/g, "Plague-bitten ("], [/\bTurning\b/g, "Turning"]);
ncCacheTxt.clear();
