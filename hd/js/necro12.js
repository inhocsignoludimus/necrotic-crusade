"use strict";
// =====================================================================
// NECROTIC CRUSADE HD · 12 — campanha e tutorial do Necrotic
// Capítulos (como no original, campanha.js):
//   1 Behind the Walls ...... falar com o Capitão Ordonho no Burgo
//   2 A Roof Against the Night  fazer base numa casa (Baltasar vem junto)
//   3 The First Night ....... sobreviver até o amanhecer
//   4 Where It All Began .... 3 páginas do rito dos Arautos de Valmorto
//   5 The Knight's Seal ..... derrotar o Cavaleiro do Cavalo Morto
//   6 The Defiled Altar ..... levar sinete, páginas e água benta ao altar (E)
//   7 The Vigil ............. 2 minutos perto do altar contra as ondas
// Ao fim o rito se quebra, os mortos em volta caem e aparece a vitória.
// O objetivo aparece no alto (bússola) e no mapa como marcador.
// Tutorial curto no começo do jogo novo (dá para pular).
// =====================================================================
const NC_PAGINAS = 3, NC_VIGILIA = 120, NC_RAIO_VIG = 9;
ITEMS.nc_pagina = {
  name: "Page of the Rite", stack: 9,
  desc: "A page torn from the book of the rite, written in a cramped red hand. The Heralds carried them out of Valmorto.",
};
const NC_CAP = [
  { id: "burgo", titulo: "Behind the Walls", texto: "Go to the Burgo de Santa Cruz and speak with Captain Ordonho.", lugar: "Burgo de Santa Cruz",
    pronto: (c) => c.marcos.includes("falou_capitao") },
  { id: "abrigo", titulo: "A Roof Against the Night", texto: "Choose a house and make it your base (🏠 Base button). Baltasar goes with you.",
    pronto: () => !!BASE },
  { id: "noite", titulo: "The First Night", texto: "Survive until dawn. Shut the door and keep out of the dark.",
    pronto: (c) => day > c.diaInicio && time >= 6 && time < 12 },
  { id: "paginas", titulo: "The Scattered Pages", semSeta: true,
    get texto() { return `The Heralds fled Valmorto, each carrying a page of the rite. Hunt them down across the March and bring ${NC_PAGINAS} pages. Rumours: ${ncRumores()}.`; },
    progresso: () => `${Math.min(NC_PAGINAS, countItem("nc_pagina"))}/${NC_PAGINAS} pages`,
    pronto: (c) => countItem("nc_pagina") >= NC_PAGINAS || c.marcos.includes("rito_quebrado") },
  { id: "sinete", titulo: "The Knight's Seal", lugar: "Castelo de Valdemonte",
    texto: "The pages speak of a signet. Defeat the Knight of the Dead Horse at the Castelo de Valdemonte.",
    pronto: () => hasItem("nc_sinete") || ncChefeVezes > 0 },
  { id: "altar", titulo: "The Defiled Altar", alvo: "altar",
    texto: `Bring the signet, ${NC_PAGINAS} pages of the rite and a holy water to the altar in the heart of Valmorto. Press E there to begin the vigil.`,
    pronto: (c) => !!c.vig || c.marcos.includes("rito_quebrado") },
  { id: "vigilia", titulo: "The Vigil", alvo: "altar", texto: "Stay by the altar until the candles burn down. All the dead will come.",
    progresso: (c) => (c.vig ? `${Math.ceil(c.vig.resta)} s${c.vig.longe ? " · back to the altar!" : ""}` : ""),
    pronto: (c) => c.marcos.includes("rito_quebrado") },
];
let ncCamp = null;
const ncCampNovo = () => ({ i: 0, marcos: [], diaInicio: day, fim: false, vig: null, tut: "pendente" });
const ncCapAtual = () => (ncCamp && !ncCamp.fim ? NC_CAP[ncCamp.i] || null : null);
const ncMarco = (m) => { if (ncCamp && !ncCamp.marcos.includes(m)) ncCamp.marcos.push(m); };
const ncRegiao = (nome) => regions.find((r) => r && r.name === nome);

// ---------------- Capitão Ordonho e Baltasar ----------------
const NC_ID_CAPITAO = 905000;
function ncNovoNpc(o) {
  return Object.assign({
    face: "down", phase: 0, moving: false, hp: 90, max: 90, state: "idle", t: 0, cd: 0, wind: 0, swingT: 0, hurtT: 0,
    alive: true, path: null, pathT: 0, dead: false,
  }, o);
}
function ncLookGuarda(sex, capitao) {
  const L = randomLookR(sex, Math.random);
  Object.assign(L, { jacket: capitao ? "#5a1a16" : "#7a2420", jacketD: capitao ? "#3e1210" : "#5a1a16", pants: "#3a3028", boot: "#2a1e16", ncCross: "#d8b84a" });
  delete L.mask;
  return L;
}
function ncPorCapitao() {
  if (npcs.some((n) => n.id === NC_ID_CAPITAO)) return;
  const R = ncRegiao("Burgo de Santa Cruz");
  if (!R) return;
  const cx = Math.floor(R.x + R.w / 2), cy = Math.floor(R.y + R.h / 2);
  for (let r = 0; r < 14; r++)
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * 6.28, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r);
      if (!inB(x, y) || !walk[idx(x, y)] || objGrid[idx(x, y)] || bld[idx(x, y)] >= 0 || doors.has(idx(x, y))) continue;
      npcs.push(ncNovoNpc({
        id: NC_ID_CAPITAO, role: "loner", cop: true, ncCapitao: true, name: "Captain Ordonho",
        x: x * T + 8, y: y * T + 12, hx: x * T + 8, hy: y * T + 12, look: ncLookGuarda("m", true),
        weapon: "machete", hp: 140, max: 140, recruitable: false, vest: true,
      }));
      return;
    }
}
{
  const _talkToC = talkTo;
  talkTo = function (n) {
    if (n.id !== NC_ID_CAPITAO || n.state === "hostile") return _talkToC(n);
    const c = ncCapAtual();
    const falas = !ncCamp?.marcos.includes("falou_capitao")
      ? [
          ['"So you walked all the way from the Aldeia do Lago alive. Good. We need every arm that can hold a blade."', null],
          ['"It began at the chapel in Valmorto. Some fool priests read a rite over the plague pits, and the pits answered. Valmorto fell in a night."', null],
          ['"The Burgo holds — for now. Find yourself a roof before dark. Take Baltasar; he knows which end of a spear to hold."', null],
          ["\"I'll do what I can, Captain.\"", () => { ncMarco("falou_capitao"); }],
        ]
      : [
          [`"${c ? (c.id === "paginas" ? "The Heralds ran from Valmorto with the pages of that cursed book. Travellers speak of pale things: " + ncRumores() + "." : c.texto) : "The rite is broken. Santa Cruz owes you its life."}"`, null],
          ['"God keep you, crusader."', null],
        ];
    openActions("Captain Ordonho", falas);
  };
}
function ncDarBaltasar() {
  if (!ncCamp || ncCamp.marcos.includes("escudeiro")) return;
  ncMarco("escudeiro");
  npcs.push(ncNovoNpc({
    id: 1000000 + Math.floor(Math.random() * 1e6), role: "member", cop: true, name: "Baltasar",
    x: player.x + T, y: player.y + T, hx: player.x + T, hy: player.y + T, look: ncLookGuarda("m", false),
    weapon: "spear", state: "follow", hp: 80, max: 80, temp: false, recruitable: true,
  }));
  toast("The Captain sent the soldier Baltasar with you. Talk to him to give orders.");
}

// ---------------- páginas: os Arautos carregam ----------------
{
  const _kill = killRaider;
  killRaider = function (r, ang) {
    const k = r.zed ? r.ncPagina : undefined;
    _kill(r, ang);
    if (k === undefined || !ncCamp?.paginas?.[k]) return;
    ncCamp.paginas[k].pego = true;
    toast("The Herald falls. A page of the rite is clutched in its fist — search the body.");
    const corpo = zBodies[zBodies.length - 1];
    if (corpo && Math.hypot(corpo.x * T - r.x, corpo.y * T - r.y) < 3 * T) corpo.gear = (corpo.gear || []).concat(["nc_pagina"]);
    else addItem("nc_pagina", 1);
  };
}

// ---------------- o altar ----------------
let ncAltar = null;
function ncAcharAltar() {
  ncAltar = objs.find((o) => o.type === "nc_altar") || null;
  if (ncAltar) return;
  const R = ncRegiao("Cidade de Valmorto");
  if (!R) return;
  const cx = Math.floor(R.x + R.w / 2), cy = Math.floor(R.y + R.h / 2);
  const livre = (x, y) => inB(x, y) && walk[idx(x, y)] && !objGrid[idx(x, y)] && bld[idx(x, y)] < 0 && !doors.has(idx(x, y)) && map[idx(x, y)] !== TL.WATER;
  for (let r = 2; r < 24; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = cx + dx, y = cy + dy;
        let ok = true;
        for (let b = -2; b <= 2 && ok; b++) for (let a = -2; a <= 2; a++) if (!livre(x + a, y + b)) { ok = false; break; }
        if (!ok) continue;
        ncAltar = addObj({ type: "nc_altar", x, y, solid: true, sortY: y * T + 10 });
        return;
      }
}
function ncFalta() {
  const f = [];
  if (!hasItem("nc_sinete")) f.push("the Signet of Valdemonte");
  const p = countItem("nc_pagina");
  if (p < NC_PAGINAS) f.push(`${NC_PAGINAS - p} page(s) of the rite`);
  if (!hasItem("serum")) f.push("a holy water");
  return f;
}
function ncAcenderAltar() {
  if (!ncCamp || ncCamp.vig || ncCamp.marcos.includes("rito_quebrado")) return;
  const f = ncFalta();
  if (f.length) { toast("You still need " + f.join(", ") + "."); return; }
  takeItem("nc_pagina", NC_PAGINAS);
  takeItem("serum", 1);
  ncCamp.vig = { resta: NC_VIGILIA, tOnda: 1, longe: false };
  window.SFX?.cue29?.("arauto_grito", ncAltar.x, ncAltar.y, 60, 1);
  toast("The altar flares. The dead have heard. Hold!");
}
function ncVigilia(dt) {
  const v = ncCamp.vig, ax = ncAltar.x * T + 8, ay = ncAltar.y * T + 8;
  if (player.health <= 0) { ncCamp.vig = null; return; }
  v.longe = Math.hypot(ax - player.x, ay - player.y) / T > NC_RAIO_VIG;
  if (!v.longe) v.resta -= dt;
  v.tOnda -= dt;
  const vivos = raiders.filter((r) => r.zed && r.vig).length;
  if (v.tOnda <= 0 && vivos < 16) {
    v.tOnda = Math.max(1.4, 3.2 - (NC_VIGILIA - v.resta) / 60);
    for (let k = 0; k < (v.resta < 60 ? 2 : 1); k++)
      for (let t = 0; t < 12; t++) {
        const a = Math.random() * 6.28, r = 11 + Math.random() * 5;
        const tx = Math.floor(ax / T + Math.cos(a) * r), ty = Math.floor(ay / T + Math.sin(a) * r);
        if (!inB(tx, ty) || !walk[idx(tx, ty)] || bld[idx(tx, ty)] >= 0) continue;
        const s = Math.random(), tipo = s < 0.55 ? "comum" : s < 0.72 ? "noturno" : s < 0.84 ? "inchado" : "arauto";
        const z = spawnZed(tx * T + 8, ty * T + 12, { nc: tipo, state: "chase", keep: true, kind: tipo === "inchado" ? "gown" : undefined });
        z.vig = true; z.foe = player; z.lastX = player.x; z.lastY = player.y;
        break;
      }
  }
  if (v.resta <= 0) ncQuebrarRito();
}
function ncQuebrarRito() {
  ncCamp.vig = null;
  ncMarco("rito_quebrado");
  const ax = ncAltar.x * T + 8, ay = ncAltar.y * T + 8;
  for (const r of raiders.slice()) if (r.zed && !r.chefe && Math.hypot(r.x - ax, r.y - ay) < 26 * T) { r.byPlayer = false; killRaider(r, Math.atan2(r.y - ay, r.x - ax)); }
  window.SFX?.church27?.();
  ncCamp.fim = true;
  window.ncGanharXP?.(150, "rito");
  ncVitoria();
}
function ncVitoria() {
  let v = document.getElementById("nc-vitoria");
  if (!v) { v = document.createElement("div"); v.id = "nc-vitoria"; document.body.appendChild(v); }
  v.innerHTML = `<div class="gbox"><small>CRUCIATA MORTUORUM</small><h1>The Rite Is Broken</h1>
    <p>The candles gutter out. Around the altar the dead fall where they stand, and for the first time since the plague pits opened, Valmorto is silent.</p>
    <ul><li><b>${player.name}</b></li><li>Days survived: <b>${day}</b></li><li>Necrotics put to rest: <b>${player.zkills || 0}</b></li><li>Level: <b>${player.nc?.lv || 1}</b></li></ul>
    <p class="nc-sub">The March of Santa Cruz is still full of the dead. You can keep playing.</p>
    <button class="start" id="nc-seguir">Keep playing</button></div>`;
  v.style.display = "flex";
  document.getElementById("nc-seguir").onclick = () => (v.style.display = "none");
}
// E perto do altar
document.addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() !== "e" || !running || !ncAltar || !ncCamp) return;
  const f = document.activeElement;
  if (f && f.tagName === "INPUT") return;
  if (Math.hypot(ncAltar.x * T + 8 - player.x, ncAltar.y * T + 10 - player.y) > 1.8 * T) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (ncCamp.marcos.includes("rito_quebrado")) toast("The altar is cold and cracked. The rite is broken.");
  else if (ncCapAtual()?.id === "altar") ncAcenderAltar();
  else toast("A stone altar ringed with red runes. An open book lies on it, its pages torn out.");
}, true);

// desenho do altar (arte do Necrotic)
{
  const _drawObjA = drawObj;
  drawObj = function (g, o, sx, sy, now) {
    if (o.type !== "nc_altar") return _drawObjA(g, o, sx, sy, now);
    const X = Math.round(sx + 8), Y = Math.round(sy + 12);
    const P = (dx, dy, w, h, c) => { g.fillStyle = c; g.fillRect(X + dx, Y + dy, w, h); };
    const quebrado = ncCamp?.marcos.includes("rito_quebrado"), aceso = !!ncCamp?.vig;
    if (!quebrado) {
      g.save(); g.globalAlpha = aceso ? 0.75 + 0.25 * Math.sin(performance.now() / 150) : 0.55;
      g.strokeStyle = "#7a1410"; g.lineWidth = 2;
      g.beginPath(); g.ellipse(X, Y - 2, 30, 13, 0, 0, 6.283); g.stroke();
      g.beginPath(); g.ellipse(X, Y - 2, 24, 10, 0, 0, 6.283); g.stroke();
      for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283 + 0.3; P(Math.round(Math.cos(a) * 27) - 1, Math.round(Math.sin(a) * 11.5) - 3, 3, 3, "#7a1410"); }
      g.restore();
    }
    g.fillStyle = "rgba(0,0,0,0.3)"; g.beginPath(); g.ellipse(X, Y + 1, 15, 4, 0, 0, 6.283); g.fill();
    P(-14, -13, 28, 13, quebrado ? "#5a5a58" : "#4a4446"); P(-14, -13, 28, 3, quebrado ? "#7a7a76" : "#6a6266"); P(-12, 0, 24, 2, "#2e2a2c");
    if (!quebrado) { P(-4, -16, 8, 3, "#3a3436"); P(-4, -17, 3, 1, "#d8ccb0"); P(1, -17, 3, 1, "#d8ccb0"); }
    if (quebrado) { P(-2, -10, 2, 10, "#2e2a2c"); P(0, -6, 4, 1, "#2e2a2c"); }
    else {
      g.globalAlpha = aceso ? 0.6 + 0.4 * Math.sin(performance.now() / 120) : 0.7;
      P(-7, -7, 2, 4, "#c02018"); P(-1, -8, 2, 6, "#c02018"); P(5, -7, 2, 4, "#c02018"); P(-3, -6, 6, 1, "#c02018");
      g.globalAlpha = 1; P(-6, -2, 8, 1, "#5a1410");
    }
    for (const vx of [-13, 11]) {
      P(vx, -19, 2, 6, "#d8ccb0");
      if (aceso) { P(vx, -22 - (Math.random() < 0.5 ? 1 : 0), 2, 3, "#f8c040"); P(vx, -21, 2, 1, "#fff2b0"); }
    }
    if (!quebrado && !aceso && ncCapAtual()?.id === "altar") {
      const b = Math.sin(performance.now() / 300) * 2;
      P(-1, -38 + b, 3, 8, "#e8c879"); P(-1, -28 + b, 3, 3, "#e8c879");
    }
  };
  if (typeof OBJ_NAMES === "object") OBJ_NAMES.nc_altar = "Altar of the Rite";
}

// ---------------- marcador do objetivo ----------------
function ncAlvo() {
  const c = ncCapAtual();
  if (!c) return null;
  if (c.alvo === "altar" && ncAltar) return { x: ncAltar.x * T + 8, y: ncAltar.y * T + 8 };
  if (c.id === "abrigo" || c.id === "noite") return BASE ? { x: BASE.x ?? player.x, y: BASE.y ?? player.y } : null;
  if (c.id === "burgo") {
    const cap = npcs.find((n) => n.id === NC_ID_CAPITAO);
    if (cap) return { x: cap.x, y: cap.y };
  }
  const R = c.lugar && ncRegiao(c.lugar);
  return R ? { x: (R.x + R.w / 2) * T, y: (R.y + R.h / 2) * T } : null;
}
function ncMarcador() {
  markers = markers.filter((m) => !m.ncCamp);
  const c = ncCapAtual(), a = ncAlvo();
  if (!c) return;
  const p = c.progresso ? c.progresso(ncCamp) : "";
  const label = `${c.titulo}${p ? " (" + p + ")" : ""}`;
  if (a && !c.semSeta) markers.push({ x: a.x, y: a.y, home: false, ncCamp: true, label });
  else markers.push({ x: player.x, y: player.y, home: false, ncCamp: true, label, semSeta: true });
}

// ---------------- laço da campanha ----------------
{
  let t = 0, tArauto = 1;
  const _lt = lifeTick;
  lifeTick = function (dt) {
    _lt(dt);
    if (!player || !TDA) return;
    if (!ncCamp) ncCamp = ncCampNovo();
    if (!ncAltar || !objs.includes(ncAltar)) ncAcharAltar();
    if (!npcs.some((n) => n.id === NC_ID_CAPITAO)) ncPorCapitao();
    if (ncCamp.vig && ncAltar) ncVigilia(dt);
    if (ncCapAtual()?.id === "paginas" && (tArauto -= dt) <= 0) { tArauto = 2; ncArautosDasPaginas(); }
    if ((t += dt) < 0.5) return;
    t = 0;
    let avancou = false;
    while (ncCapAtual() && ncCapAtual().pronto(ncCamp)) {
      ncCamp.i++;
      avancou = true;
      window.ncGanharXP?.(40, "capitulo");
      const c = ncCapAtual();
      if (c?.id === "noite") ncCamp.diaInicio = day;
      if (c?.id === "abrigo") ncDarBaltasar();
    }
    if (avancou && ncCapAtual()) {
      window.SFX?.church27?.();
      toast(`New objective: ${ncCapAtual().titulo}`);
      tip("cap_" + ncCapAtual().id, ncCapAtual().texto);
    }
    ncMarcador();
  };
}

// ---------------- tutorial ----------------
const NC_TUT = [
  { titulo: "Walk", texto: "Walk with W A S D. The mouse points where you look.",
    prep: (s) => { s.x0 = player.x; s.y0 = player.y; }, pronto: (s) => Math.hypot(player.x - s.x0, player.y - s.y0) > 3 * T },
  { titulo: "Run", texto: "Hold Shift to run. Running spends stamina (the lightning bar).",
    pronto: (s, dt) => ((s.t = (s.t || 0) + ((keys.shift || runHeld) && player.moving ? dt : 0)) > 1) },
  { titulo: "Pack", texto: "Press Tab to open your pack. Gear, food and medicine live here.", pronto: () => invOpen },
  { titulo: "Fight", texto: "A necrotic is coming! Close the pack and strike with the left mouse button until it falls.",
    prep: (s) => {
      if (invOpen) closeInventory();
      let p = null;
      for (let a = 0; a < 60 && !p; a++) {
        const ang = Math.random() * 6.283, d = 6 + Math.random() * 3, tx = Math.floor(player.x / T + Math.cos(ang) * d), ty = Math.floor(player.y / T + Math.sin(ang) * d);
        if (inB(tx, ty) && walk[idx(tx, ty)] && !objGrid[idx(tx, ty)] && !doors.has(idx(tx, ty))) p = [tx * T + 8, ty * T + 12];
      }
      if (p) { const z = spawnZed(p[0], p[1], { nc: "comum", state: "chase" }); z.hp = z.max = 25; z.foe = player; s.alvo = z; }
    },
    pronto: (s) => !s.alvo || !raiders.includes(s.alvo) },
  { titulo: "Map", texto: "M opens the map. The objective is marked there and at the top of the screen. Open the map now.", pronto: () => mapOpen },
  { titulo: "Ready", texto: "Follow the objective at the top of the screen. The Burgo de Santa Cruz lies on the road. God keep you.",
    pronto: (s, dt) => ((s.t = (s.t || 0) + dt) > 7) },
];
let ncTut = null;
setInterval(() => { if (running && player && ncCamp && TDA) ncTutorialTick(0.25); }, 250);
function ncTutorialTick(dt) {
  if (!ncCamp) return;
  const P0 = typeof ncCamp.tut === "number" ? NC_TUT[ncCamp.tut] : null;
  if (paused() && !(P0 && P0.titulo === "Pack")) { if (!P0) ncTutPainel(null); return; }
  if (ncCamp.tut === "pendente") { ncCamp.tut = 0; ncTut = {}; NC_TUT[0].prep?.(ncTut); }
  if (typeof ncCamp.tut !== "number") { ncTutPainel(null); return; }
  const P = NC_TUT[ncCamp.tut];
  if (!ncTut) { ncTut = {}; P.prep?.(ncTut); }
  ncTutPainel(P);
  if (P.pronto(ncTut, dt)) {
    ncCamp.tut++;
    ncTut = {};
    if (ncCamp.tut >= NC_TUT.length) { ncCamp.tut = "feito"; ncTutPainel(null); return; }
    window.SFX?.church27?.();
    NC_TUT[ncCamp.tut].prep?.(ncTut);
  }
}
function ncTutPainel(P) {
  let e = document.getElementById("nc-tut");
  if (!P) { if (e) e.style.display = "none"; return; }
  if (!e) {
    e = document.createElement("div");
    e.id = "nc-tut";
    e.innerHTML = '<small></small><b></b><span></span><button>Skip tutorial</button>';
    e.querySelector("button").onclick = () => { ncCamp.tut = "feito"; e.style.display = "none"; toast("Tutorial skipped. The objective is at the top of the screen."); };
    document.body.appendChild(e);
  }
  e.style.display = "block";
  const n = NC_TUT.indexOf(P) + 1;
  e.querySelector("small").textContent = `TUTORIAL ${n}/${NC_TUT.length}`;
  e.querySelector("b").textContent = P.titulo;
  e.querySelector("span").textContent = P.texto;
}

// ---------------- salvar / novo jogo ----------------
{
  const _ser = serialize;
  serialize = function () {
    const s = _ser();
    if (ncCamp) s.ncCamp = { ...ncCamp, vig: null, tut: typeof ncCamp.tut === "number" || ncCamp.tut === "pendente" ? "feito" : ncCamp.tut };
    return s;
  };
  const _app = applySave;
  applySave = function (s) {
    _app(s);
    ncCamp = s.ncCamp ? { ...ncCampNovo(), ...s.ncCamp, vig: null } : { ...ncCampNovo(), tut: "feito" };
    ncAltar = null;
    ncTut = null;
  };
  const _start = startGame;
  startGame = function () {
    _start();
    ncCamp = ncCampNovo();
    ncAltar = null;
    ncTut = null;
  };
}

// ---------------- as páginas espalhadas pelo mapa ----------------
// Três lugares sorteados por jogo, longe do começo e longe uns dos outros.
// Em cada um espera um Arauto com uma página; ele só aparece quando você chega perto.
const NC_PAG_CAND = ["Capela de São Lázaro", "Ermida de São Jorge", "Atalaia Rubra", "Torre da Costa", "Capela do Oásis Palmeiras",
  "Herdade do Moinho", "Povoado de Areia Velha", "Capela de Fronteira", "Vila Queimada", "Capela de Areia Velha"];
function ncSortearPaginas() {
  const ini = window.WORLD?.ncSpawn || [player.x / T, player.y / T];
  const cand = NC_PAG_CAND.map((n) => ncRegiao(n)).filter(Boolean).map((r) => ({ n: r.name, x: r.x + r.w / 2, y: r.y + r.h / 2 }))
    .filter((c) => Math.hypot(c.x - ini[0], c.y - ini[1]) > 400);
  for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
  const esc = [];
  for (const c of cand) if (esc.length < NC_PAGINAS && esc.every((e) => Math.hypot(e.x - c.x, e.y - c.y) > 360)) esc.push(c);
  for (const c of cand) if (esc.length < NC_PAGINAS && !esc.includes(c)) esc.push(c);
  return esc.map((c) => ({ n: c.n, pego: false }));
}
function ncRumores() {
  if (!ncCamp) return "";
  if (!ncCamp.paginas) ncCamp.paginas = ncSortearPaginas();
  const dir = (x, y) => {
    const a = Math.atan2(y - H / 2, x - W / 2), d = Math.hypot((x - W / 2) / W, (y - H / 2) / H);
    const nomes = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"];
    return (d > 0.33 ? "the far " : "the ") + nomes[(Math.round(a / (Math.PI / 4)) + 8) % 8];
  };
  const tipo = (r) => (/Capela|Ermida/.test(r.name) ? "a lonely chapel" : r.nc === "torre" ? "a watchtower" : r.nc === "fazenda" ? "a farmstead" : r.nc === "ruina" ? "a ruined village" : "a lonely place");
  const falta = ncCamp.paginas.filter((p) => !p.pego);
  if (!falta.length) return "you have heard all there is to hear";
  return falta.map((p) => { const r = ncRegiao(p.n); return r ? `${tipo(r)} in ${dir(r.x + r.w / 2, r.y + r.h / 2)}` : ""; }).filter(Boolean).join("; ");
}
function ncArautosDasPaginas() {
  if (!ncCamp.paginas) ncCamp.paginas = ncSortearPaginas();
  ncCamp.paginas.forEach((p, k) => {
    if (p.pego) return;
    const r = ncRegiao(p.n);
    if (!r) return;
    const cx = (r.x + r.w / 2) * T, cy = (r.y + r.h / 2) * T, d = Math.hypot(player.x - cx, player.y - cy);
    const vivo = raiders.find((z) => z.zed && z.ncPagina === k);
    if (vivo) { if (d > 90 * T) raiders.splice(raiders.indexOf(vivo), 1); return; }
    if (d > 30 * T) return;
    for (let a = 0; a < 40; a++) {
      const ang = Math.random() * 6.283, rr = 2 + Math.random() * 6, tx = Math.floor(cx / T + Math.cos(ang) * rr), ty = Math.floor(cy / T + Math.sin(ang) * rr);
      if (!inB(tx, ty) || !walk[idx(tx, ty)] || objGrid[idx(tx, ty)] || doors.has(idx(tx, ty))) continue;
      const z = spawnZed(tx * T + 8, ty * T + 12, { nc: "arauto", kind: "civ", keep: true });
      z.ncPagina = k;
      z.hp = z.max = z.max * 1.2;
      // escolta
      for (let e = 0; e < 3; e++) spawnZed(tx * T + 8 + (Math.random() - 0.5) * 60, ty * T + 12 + (Math.random() - 0.5) * 60, { nc: Math.random() < 0.3 ? "noturno" : "comum" });
      if (!p.avisou) { p.avisou = true; toast(`A shriek carries over ${r.name}. One of the Heralds is here.`); }
      break;
    }
  });
}
