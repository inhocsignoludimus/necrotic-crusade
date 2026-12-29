"use strict";
// Cedar 60 · Quando você morre: outro mundo, do zero, ou o mesmo mundo com um sobrevivente novo.
// O mundo continua como estava: corpo, base, gente, facções, hordas, portas, prédios saqueados.
// O personagem novo não herda habilidades, livros, posto nem amizades. Cônjuge e filhos entram aqui na 61.
let LEG = { mortos: [], casa: null };
const PEDIDO60 = "afterlight_next60";
const legado60 = (() => {
  const TIPOS = { raiders: "killed by raiders", animal: "killed by a wild animal", thirst: "died of thirst", bled: "bled out", sick: "died of a fever", starved: "starved", cold: "froze to death", zeds: "taken by the infected", turned: "turned", rad: "died of radiation" };
  const $ = (id) => document.getElementById(id);
  let mortoSalvo = false;
  function pedir(o) {
    try {
      alStorage.setItem(PEDIDO60, JSON.stringify(o));
    } catch (e) {}
    title59();
  }
  // ---------- a morte ----------
  const _die = lifeDie;
  lifeDie = function () {
    if (lab06) return _die();
    const eu = { nome: player.name, de: player.stats?.start ?? day, ate: day, causa: TIPOS[player.cause] || "died" };
    _die();
    for (const m of markers) if (m.corpse && m.label === "Your body") m.label = `${eu.nome}'s body`;
    LEG.mortos.push(eu);
    if (LEG.mortos.length > 40) LEG.mortos.shift();
    const gente = members().length;
    // grava o mundo com a marca da morte: Continue e Load passam a oferecer o sobrevivente novo
    inv = new Array(SLOTS).fill(null);
    for (const k in player.equip) player.equip[k] = null;
    player.weapon = "fists";
    const d = serialize();
    d.dead60 = eu;
    mortoSalvo = writeSlotLocal(SLOT, d, JSON.stringify(d));
    if (mortoSalvo && slotMeta[SLOT]) saveMeta();
    $("btn-respawn").textContent = "Same world, new survivor";
    $("btn-again").textContent = "New world, from scratch";
    $("btn-respawn").style.display = mortoSalvo ? "" : "none";
    $("dead-note").textContent = !mortoSalvo
      ? "This browser could not save the world. Your last save is still there."
      : `The island goes on without ${eu.nome}. ` +
        (BASE
          ? `The base${gente ? ` and ${gente} ${gente > 1 ? "people" : "person"}` : ""} will still be there, but a newcomer has to earn a place.`
          : gente
            ? `${gente} ${gente > 1 ? "people go" : "person goes"} their own way.`
            : "") +
        " The body stays where it fell, with everything on it. Skills are lost.";
  };
  $("btn-respawn").onclick = () => pedir({ acao: "herdeiro", slot: SLOT });
  $("btn-again").onclick = () => (lab06 ? title59() : pedir({ acao: "novo" }));
  {
    const b = document.createElement("button");
    b.className = "linkbtn";
    b.id = "btn-dead-title";
    b.textContent = "Quit to the title screen";
    b.onclick = () => title59();
    $("btn-again").after(b);
    if (!lab06) {
      $("btn-again").className = "start";
      $("btn-respawn").after($("btn-again"));
      for (const k of ["btn-again", "btn-respawn"]) $(k).style.margin = "6px 0";
      $("btn-again").style.background = "#221a12";
    }
  }
  // ---------- o mesmo mundo, outra pessoa ----------
  const travas = () => [...[...doors.values()], ...objs].filter((o) => o.code);
  function entrar(slot, { nome, look, jobs, cidade }) {
    const d = readSlot(slot);
    if (!d) return false;
    const eu = d.dead60;
    d.p.health = 1;
    applySave(d);
    setSlot(slot);
    const antes = markers,
      ultimo = eu?.nome || "Someone",
      velha = FAC;
    // comunidade: com base, vira um grupo que não conhece você; sem base, cada um segue o seu caminho
    if (!LEG.casa && BASE) LEG.casa = { nome: ultimo, fac: velha.own ? velha : null, doado: 0 };
    for (const n of members()) {
      if (LEG.casa) {
        if (n.state === "follow") {
          n.state = "guard";
          n.hx = BASE.x + (Math.random() - 0.5) * 6 * T;
          n.hy = BASE.y + (Math.random() - 0.5) * 6 * T;
          n.x = n.hx;
          n.y = n.hy;
        }
      } else Object.assign(n, { role: "loner", recruitable: true, state: "idle", hx: n.x, hy: n.y });
    }
    if (velha.own) FAC_LOOK[velha.own.name] = { jacket: velha.own.color, pants: "#2a2a30", head: "mil_helmet" };
    FAC = freshFac();
    FAC.owned = velha.owned;
    CONHECE = { ig: [] };
    mapa61.zerar();
    familia61.estranho();
    encontros62.herdar(ultimo, false);
    applyOwnership();
    // só quem lia os códigos sabia abrir: eles ficam num caderno junto do corpo
    const cod = travas(); // só o jogador põe códigos
    for (const o of cod) o.known = false;
    if (cod.length) LEG.caderno = { nome: ultimo };
    // personagem
    selectedProfessions = jobs.slice();
    chosenLook = look;
    const mods = {};
    for (const id of jobs) for (const [k, v] of Object.entries(PROFESSIONS[id].bonuses)) mods[k] = (mods[k] || 1) * v;
    const [x, y, onde] = chegada(cidade);
    makePlayer(nome, mods, x * T + 8, y * T + 12);
    markers = antes.filter((m) => !m.home && !m.mission && !m.siege && !m.raid);
    initPlayerLife();
    Object.assign(player, { skills: {}, readBooks: [], cash: 0, inf: 0, abT: 0, rad: 0, ioT: 0, zkills: 0 });
    recalcSkillMods();
    kit(jobs);
    // chega na manhã seguinte
    if (typeof grid53 !== "undefined") grid53.onTimeJump();
    for (let k = 0; k < 104; k++) {
      time += 0.25;
      if (time >= 24) {
        time -= 24;
        day++;
      }
      if (typeof grid53 !== "undefined") grid53.onTimeJump();
      if (k > 3 && time >= 7.5 && time < 7.75) break;
    }
    lastWave = day - 1;
    player.stats.start = day;
    player.face = "down";
    enterGame(TDA ? `Day ${day}. You wake up in ${onde}. ${ultimo} never made it back here.` : `Day ${day}. You reach ${onde}. People still talk about ${ultimo}.`);
    quickLocalSave();
    return true;
  }
  function chegada(cidade) {
    if (TDA) {
      const todos = hospitals,
        daqui = todos().filter((b) => regionAt((b.x + b.w / 2) * T, (b.y + b.h / 2) * T)?.name === cidade);
      if (daqui.length) hospitals = () => daqui;
      try {
        const p = hospitalSpawn();
        if (p) return [p[0], p[1], p[2].split(", ")[0]];
      } finally {
        hospitals = todos;
      }
    }
    const casa = igreja61.comeco(cidade);
    if (casa) return casa;
    const q = parishes04.find((q) => q.city === cidade) || parishes04[0];
    return [q.dx, q.dy + 1, cidade];
  }
  function kit(jobs) {
    player.equip.back = "pack_small";
    for (const [i, q] of [["knife", 1], ["beans", 1], ["water", 2], ["matches", 3], ["bandage", TDA ? 2 : 1]]) addItem(i, q);
    if (TDA) addItem("pills", 1);
    else {
      addItem("planks", 4);
      addItem("nails", 6);
      if (jobs.includes("engineer")) {
        addItem("planks", 8);
        addItem("nails", 10);
      }
    }
    if (jobs.includes("engineer")) addItem("scrap", 8);
    if (jobs.includes("medic")) addItem("bandage", 2);
    if (jobs.includes("police")) {
      addItem("pistol", 1);
      addItem("ammo", 10);
      player.weapon = "pistol";
    }
  }
  // ---------- conquistar um lugar na comunidade de quem morreu ----------
  const PRECO = 60;
  const valor = (s) => {
    for (const k in DEPOSIT) if (s && DEPOSIT[k][s.id] && s.id !== player.weapon) return [k, DEPOSIT[k][s.id]];
    return null;
  };
  function doar() {
    let got = 0;
    for (let i = 0; i < inv.length; i++) {
      const v = valor(inv[i]);
      if (!v) continue;
      while (inv[i] && LEG.casa.doado + got < PRECO) {
        got += v[1];
        BASE.res[v[0]] = Math.min(capOf(v[0]), BASE.res[v[0]] + v[1]);
        if (--inv[i].qty <= 0) inv[i] = null;
      }
    }
    LEG.casa.doado += got;
    renderHotbar();
    if (!got) return toast("Nothing in your bag they can use.");
    if (LEG.casa.doado < PRECO) return toast(`They take it and nod. (${Math.floor(LEG.casa.doado)}/${PRECO})`);
    aceitar();
  }
  function aceitar() {
    const c = LEG.casa;
    LEG.casa = null;
    if (c.fac && !FAC.member) {
      FAC = { ...c.fac, rep: { ...FAC.rep }, xp: 0, mission: null, strikes: 0 };
      applyOwnership();
    }
    markers = markers.filter((m) => !m.home);
    markers.push({ x: BASE.x, y: BASE.y, home: true, label: "Home" });
    BASE.morale = Math.min(100, BASE.morale + 6);
    toast(`${c.nome}'s people take you in. The base is yours to run now.`);
  }
  function porta(n) {
    const c = LEG.casa;
    openActions(n ? n.name : `${c.nome}'s people`, [
      [n ? `"We followed ${c.nome}. We don't know you."` : `This is the base ${c.nome} built. The people here don't know you.`, null],
      [`Supplies given: ${Math.floor(c.doado)} of ${PRECO}`, null],
      n && ["Share your supplies with them", () => doar()],
      ["Close", () => {}],
    ].filter(Boolean));
  }
  const _talk = talkTo;
  talkTo = function (n) {
    if (LEG.casa && n && n.role === "member" && !n.squad && n.state !== "hostile") return porta(n);
    return _talk(n);
  };
  const _menu = baseMenu;
  baseMenu = function () {
    if (!LEG.casa || !running) return _menu();
    if (members().some((n) => !n.dead)) return porta(null);
    // ninguém sobrou: a base abandonada é de quem chegar
    if (Math.hypot(player.x - BASE.x, player.y - BASE.y) < 14 * T) return aceitar();
    openActions("🏠 Base", [[`${LEG.casa.nome}'s base stands empty. Go there to claim it.`, null], ["Close", () => {}]]);
  };
  const _perto = nearBase;
  nearBase = (r) => (LEG.casa ? false : _perto(r));
  addEventListener("keydown", (e) => {
    if (e.key === "F7" && running && LEG.casa) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!paused()) baseMenu();
    }
  }, true);
  // caderno com os códigos, no corpo
  let acc = 0;
  const _tick = lifeTick;
  lifeTick = function (dt) {
    _tick(dt);
    if (!LEG.caderno || (acc += dt) < 1) return;
    acc = 0;
    const o = objs.find((o) => o.type === "pcorpse" && Math.hypot(o.x * T + 8 - player.x, o.y * T + 8 - player.y) < 3 * T);
    if (!o) return;
    for (const v of travas()) v.known = true;
    toast(`A notebook in ${LEG.caderno.nome}'s pocket. The lock codes are written inside.`);
    LEG.caderno = null;
  };
  // ---------- gravação ----------
  const _ser = serialize;
  serialize = function () {
    const s = _ser();
    s.leg60 = JSON.parse(JSON.stringify(LEG));
    return s;
  };
  const _apl = applySave;
  applySave = function (s) {
    LEG = { mortos: [], casa: null, ...(s.leg60 ? JSON.parse(JSON.stringify(s.leg60)) : {}) };
    _apl(s);
  };
  const _ini = startGame;
  startGame = function () {
    LEG = { mortos: [], casa: null };
    _ini();
  };
  $("btn-start").onclick = () => startGame();
  // Continue e Load de um mundo em que o personagem morreu
  const _load = loadSlot;
  loadSlot = function (n) {
    const s = readSlot(n);
    if (s && s.dead60) {
      if (!running && window.front60) {
        closeSlots();
        return window.front60(n, s);
      }
      if (running) quickLocalSave();
      running = false;
      return pedir({ acao: "herdeiro", slot: n });
    }
    return _load(n);
  };
  // o padre lembra os mortos deste mundo
  function oracao() {
    if (!LEG.mortos.length) return [];
    return [["Pray for the dead", () =>
      openActions("In memory", LEG.mortos.slice(-8).reverse().map((m) => [`✝ ${m.nome} · day ${m.de} to ${m.ate} · ${m.causa}`, null]).concat([["Amen", () => {
        if (player.health < player.maxHealth) player.health = Math.min(player.maxHealth, player.health + 5);
      }]])),
    ]];
  }
  return { entrar, oracao, aceitar, doar, get salvo() { return mortoSalvo; } };
})();
