"use strict";
// Cedar 61 · Família: afeto, casamento na igreja, filhos que crescem, e seguir com eles depois da morte.
// Um ano da ilha tem 28 dias de jogo. O tempo só salta quando o personagem morre e o herdeiro ainda é criança.
let FAM = null;
const familia61 = (() => {
  const ANO = 28,
    GESTA = 21,
    AMOR = 60,
    $ = (id) => document.getElementById(id),
    novo = () => ({ amor: {}, visto: {}, par: null, parNome: "", noivo: null, desde: 0, filhos: [], espera: null, tum: [], anos: 0, dia: -1 }),
    hoje = () => day + FAM.anos * ANO,
    idade = (f, h = hoje()) => Math.max(0, Math.floor((h - f.nasc) / ANO)),
    achar = (id) => (id ? npcs.find((n) => n.id === id) : null),
    vive = (n) => !!n && (!n.dead || crewOf(n).away),
    longe = (n) => Math.hypot(n.x - player.x, n.y - player.y) / T,
    oposto = (n) => (n.look.sex || "m") !== (player.look?.sex || "m"),
    conjuge = (sexo) => (sexo === "f" ? "wife" : "husband");
  const HAB = { Shooting: "police", Medicine: "medic", Mechanics: "engineer", Cardio: "athlete", Scavenging: "scavenger", Leadership: "lawyer" };

  // ---------- caixa de texto e cena, com o jogo parado ----------
  let aberto = false;
  const _pausa = paused;
  paused = () => aberto || _pausa();
  const cx = document.createElement("div");
  cx.id = "cena61";
  document.body.append(cx);
  addEventListener("keydown", (e) => {
    if (!aberto) return;
    e.stopImmediatePropagation();
    if (e.key === "Enter" || (e.key === "Escape" && !cx.querySelector("input"))) {
      e.preventDefault();
      cx.querySelector("button")?.click();
    } else if (e.key === "F5") e.preventDefault();
  }, true);
  function perguntar(titulo, texto, valor, fim) {
    aberto = true;
    for (const k in keys) keys[k] = false;
    cx.className = "on";
    cx.innerHTML = '<div class="papel"><h3></h3><p></p><input maxlength="18"><button>Write the name</button></div>';
    cx.querySelector("h3").textContent = titulo;
    cx.querySelector("p").textContent = texto;
    const i = cx.querySelector("input");
    i.value = valor;
    cx.querySelector("button").onclick = () => {
      aberto = false;
      cx.className = "";
      cx.replaceChildren();
      fim(i.value.trim() || valor);
    };
    i.focus?.();
    i.select?.();
  }
  function figura(look, face) {
    const c = document.createElement("canvas");
    c.width = 40;
    c.height = 44;
    const g = c.getContext("2d");
    drawHuman(g, 20, 40, { face, phase: 0, moving: false, look, weapon: "fists", wAng: 0, head: null, body: null });
    return c;
  }
  function cerimonia(n, q) {
    aberto = true;
    cx.className = "on boda";
    cx.innerHTML = '<div class="nave"><canvas width="220" height="120"></canvas><h3></h3><p></p><button>Amen</button></div>';
    const g = cx.querySelector("canvas").getContext("2d");
    g.fillStyle = "#1a1310";
    g.fillRect(0, 0, 220, 120);
    for (let y = 0; y < 86; y += 6) for (let x = (y / 6) % 2 ? -6 : 0; x < 220; x += 12) {
      g.fillStyle = th(x, y, 5) > 0.5 ? "#3a2a22" : "#33251e";
      g.fillRect(x, y, 11, 5);
    }
    rose04(g, 110, 28, 22);
    for (const x of [42, 178]) for (let j = 0; j < 6; j++) {
      g.fillStyle = ["#ffcf7a", "#7fc4d8", "#ff9a62", "#8fa6e6", "#ffcf7a", "#7fc4d8"][j];
      g.fillRect(x - 8, 12 + j * 9, 7, 7);
      g.fillStyle = ["#8fa6e6", "#ff9a62", "#ffcf7a", "#7fc4d8", "#ff9a62", "#ffcf7a"][j];
      g.fillRect(x + 1, 12 + j * 9, 7, 7);
    }
    g.fillStyle = "#6a2624";
    g.fillRect(84, 86, 52, 34);
    g.fillStyle = "#927a5e";
    g.fillRect(0, 86, 84, 34);
    g.fillRect(136, 86, 84, 34);
    g.globalCompositeOperation = "lighter";
    const f = g.createRadialGradient(110, 40, 0, 110, 40, 110);
    f.addColorStop(0, "rgba(255,180,90,.4)");
    f.addColorStop(1, "rgba(255,180,90,0)");
    g.fillStyle = f;
    g.fillRect(0, 0, 220, 120);
    g.globalCompositeOperation = "source-over";
    for (const [x, h] of [[74, 14], [146, 14], [64, 10], [156, 10]]) {
      g.fillStyle = "#f3e6c4";
      g.fillRect(x, 86 - h, 3, h);
      g.fillStyle = "#ffc457";
      g.fillRect(x, 83 - h, 3, 3);
    }
    const padre = q.people.find((p) => p.index04 < 2 && !p.dead);
    if (padre) g.drawImage(figura({ ...padre.look, jacket: "#f2e6c4", jacketD: "#b39058" }, "down"), 90, 44);
    const eu = player.look || chosenLook,
      noiva = { jacket: "#f4efe4", jacketD: "#cfc6b4", pants: "#e9e2d2" },
      noivo = { jacket: "#26262e", jacketD: "#17171d", pants: "#1e1e24" };
    g.drawImage(figura({ ...eu, ...(eu.sex === "f" ? noiva : noivo) }, "right"), 68, 70);
    g.drawImage(figura({ ...n.look, ...(n.look.sex === "f" ? noiva : noivo) }, "left"), 112, 70);
    cx.querySelector("h3").textContent = `${player.name} & ${n.name}`;
    cx.querySelector("p").textContent = `Married at ${q.title}, day ${day}. The pews are half full, and everyone sings anyway.`;
    cx.querySelector("button").onclick = () => {
      aberto = false;
      cx.className = "";
      cx.replaceChildren();
    };
    bells04();
  }

  // ---------- afeto ----------
  const somar = (n, v) => (FAM.amor[n.id] = Math.min(100, (FAM.amor[n.id] || 0) + v)),
    grau = (v) => (v >= 80 ? "devoted" : v >= AMOR ? "very close" : v >= 35 ? "good friends" : v >= 12 ? "friendly" : "still strangers");
  const CONVERSAS = [
    "talks about a street that isn't there any more, and laughs halfway through.",
    "tells you what they used to cook on Sundays.",
    "shows you a photo gone soft at the corners.",
    "asks what you miss. You sit with that for a while.",
    "hums something. You know the tune.",
    "teaches you a card trick, badly.",
  ];
  const PRESENTES = ["necklace", "ring", "watch", "gold"],
    hojeSim = (n, k) => FAM.visto[n.id + k] === hoje();
  function passar(h) {
    for (let k = 0; k < h * 4; k++) {
      time += 0.25;
      if (time >= 24) {
        time -= 24;
        day++;
      }
    }
    if (typeof grid53 !== "undefined") grid53.onTimeJump();
  }
  function opcoes(n) {
    const v = FAM.amor[n.id] || 0,
      L = [],
      par = FAM.par === n.id;
    L.push([par ? `Your ${conjuge(n.look.sex)}` : FAM.noivo === n.id ? "Engaged. Find a priest and bring them to the church." : `You two are ${grau(v)}.`, null]);
    if (!hojeSim(n, "t"))
      L.push(["Spend an hour together", () => {
        FAM.visto[n.id + "t"] = hoje();
        somar(n, 9 + Math.floor(Math.random() * 6));
        passar(1);
        toast(`${n.name} ${rpick(CONVERSAS)}`);
      }]);
    const p = PRESENTES.find((i) => i !== "ring" && hasItem(i)) || Object.keys(ITEMS).find((i) => /^bk_|^book/.test(i) && hasItem(i));
    if (p && !hojeSim(n, "p"))
      L.push([`Give them your ${ITEMS[p].name.toLowerCase()}`, () => {
        takeItem(p, 1);
        FAM.visto[n.id + "p"] = hoje();
        somar(n, 16);
        toast(`${n.name} turns it over in their hands. "Nobody's given me anything in a long time."`);
      }]);
    if (!par && !FAM.par && !FAM.noivo && v >= AMOR && oposto(n))
      L.push([hasItem("ring") ? "Ask them to marry you" : "Ask them to marry you (you need a gold ring)", hasItem("ring") ? () => {
        takeItem("ring", 1);
        FAM.noivo = n.id;
        n.state = "follow";
        toast(`${n.name} says yes. Take them to a church and talk to the priest.`);
        tip("noivo61", "Your fiancé(e) follows you. Walk into a church together and ask the priest to marry you.");
      } : null]);
    if (par && FAM.filhos.length) L.push(["Ask about the children", () => openActions("The children", FAM.filhos.map((f) => [`${f.nome}, ${idade(f) || "not yet 1"}${f.bat ? "" : " · not baptised"}`, null]).concat([["Close", () => {}]]))]);
    return L;
  }
  const _talk = talkTo;
  talkTo = function (n) {
    if (!FAM || lab06 || !n || n.role !== "member" || n.squad || n.state === "hostile" || LEG.casa) return _talk(n);
    const oa = openActions;
    openActions = function (t, A) {
      openActions = oa;
      const k = A.findIndex((a) => /Open their bag/.test(a[0]));
      A.splice(k < 0 ? A.length : k, 0, ...opcoes(n));
      oa(t, A);
    };
    try {
      _talk(n);
    } finally {
      openActions = oa;
    }
  };
  // ---------- o padre ----------
  const _reza = legado60.oracao;
  legado60.oracao = function () {
    const L = _reza(),
      q = parishes04.find((v) => v.b.id === player.inB) || parishes04.slice().sort((a, b) => Math.hypot(a.dx - player.x / T, a.dy - player.y / T) - Math.hypot(b.dx - player.x / T, b.dy - player.y / T))[0];
    if (!FAM || !q) return L;
    const n = achar(FAM.noivo);
    if (vive(n)) {
      const ok = longe(n) < 14 && player.inB === q.b.id && !service04();
      L.push([ok ? `Marry us, Father (${n.name})` : `Marry us, Father (${player.inB !== q.b.id ? "come inside" : service04() ? "after Mass" : `${n.name} has to be here`})`, ok ? () => casar(n, q) : null]);
    }
    for (const f of FAM.filhos) if (!f.bat && idade(f) < 14)
      L.push([`Baptise ${f.nome}`, () => {
        f.bat = q.title;
        if (BASE) BASE.morale = Math.min(100, BASE.morale + 6);
        toast(`"${f.nome}, I baptise you." Water, oil, a candle. For a minute nothing else exists.`);
      }]);
    return L;
  };
  function casar(n, q) {
    Object.assign(FAM, { par: n.id, parNome: n.name, noivo: null, desde: hoje(), igreja: q.title });
    FAM.amor[n.id] = 100;
    n.casada61 = true;
    player.health = player.maxHealth;
    for (const k in player.bleed) player.bleed[k] = 0;
    if (BASE) BASE.morale = Math.min(100, BASE.morale + 15);
    cerimonia(n, q);
    tip("casal61", "You are married. Live at the same base and, in time, you may have children. If you die, you can go on as your husband or wife.");
  }
  // ---------- filhos ----------
  const misto = (a, b) => (Math.random() < 0.5 ? a : b);
  function nascer() {
    const n = achar(FAM.par),
      sexo = Math.random() < 0.5 ? "m" : "f",
      a = player.look || {},
      b = n?.look || a,
      look = { ...randomLook(sexo), skin: misto(a.skin, b.skin) || a.skin, hair: misto(a.hair, b.hair) || a.hair, beard: false };
    FAM.espera = null;
    const f = { nome: sexo === "f" ? rpick(["Clara", "Rose", "Lucy", "Grace", "Agnes", "Mary"]) : rpick(["Thomas", "John", "Peter", "Luke", "Simon", "Joseph"]), sexo, nasc: hoje(), look, bat: "" };
    FAM.filhos.push(f);
    if (BASE) BASE.morale = Math.min(100, BASE.morale + 12);
    toggleMap(false);
    closePanels();
    perguntar(sexo === "f" ? "It's a girl" : "It's a boy", "Small, loud and furious at the cold. What will you call " + (sexo === "f" ? "her?" : "him?"), f.nome, (v) => {
      f.nome = v;
      toast(`Welcome, ${v}.`);
      tip("filho61", "Your child lives at the base. An island year is 28 days. If you die, you can go on as a grown son or daughter, or skip ahead to when they come of age.");
    });
  }
  function crescer(f) {
    const p = BASE ? basePost(members().length + 1) : [player.x + 20, player.y];
    spawnLoner(p[0], p[1]);
    const n = npcs[npcs.length - 1];
    Object.assign(n, { name: f.nome, look: { ...f.look }, role: "member", state: "guard", temp: false, recruitable: false, max: 80, hp: 80, hx: p[0], hy: p[1] });
    crewOf(n);
    f.npc = n.id;
    return n;
  }
  function amanhecer() {
    const n = achar(FAM.par);
    if (FAM.par && !vive(n)) {
      toast(`${FAM.parNome} is gone. The other half of the bed stays made.`);
      FAM.tum.push({ nome: FAM.parNome, dia: day, ig: perto()?.b.id });
      FAM.par = null;
      if (FAM.espera) FAM.espera = null;
    }
    if (FAM.noivo && !vive(achar(FAM.noivo))) FAM.noivo = null;
    for (const m of members()) if (m.state === "follow" && FAM.dia >= 0) somar(m, 3);
    for (const f of FAM.filhos.slice()) {
      if (f.npc && !vive(achar(f.npc))) FAM.filhos.splice(FAM.filhos.indexOf(f), 1);
      else if (!f.npc && idade(f) >= 18) {
        crescer(f);
        toast(`${f.nome} is eighteen today, and asks for a job like everyone else.`);
      }
    }
    if (FAM.par && FAM.espera !== null && hoje() >= FAM.espera) return nascer();
    const pequeno = FAM.filhos.reduce((m, f) => Math.min(m, hoje() - f.nasc), 99);
    if (FAM.par && FAM.espera === null && FAM.filhos.length < 4 && hoje() - FAM.desde >= 2 && pequeno >= 14 && (longe(n) < 60 || n.state === "follow") && Math.random() < 0.25) {
      FAM.espera = hoje() + GESTA;
      toast(player.look?.sex === "f" ? `You tell ${n.name} first. You're going to have a child.` : `${n.name} takes your hand. "We're going to have a child."`);
    }
  }
  const perto = () => parishes04.slice().sort((a, b) => Math.hypot(a.dx - player.x / T, a.dy - player.y / T) - Math.hypot(b.dx - player.x / T, b.dy - player.y / T))[0];
  let acc = 0;
  const _tick = lifeTick;
  lifeTick = function (dt) {
    _tick(dt);
    if (!FAM || lab06 || LEG.casa || (acc += dt) < 1) return;
    acc = 0;
    if (FAM.dia !== hoje()) {
      if (FAM.dia >= 0) amanhecer();
      FAM.dia = hoje();
    }
  };

  // ---------- crianças e túmulos na cena ----------
  function crianca(g, x, y, f, t) {
    const i = idade(f),
      p = (a, b, w, h, c) => {
        g.fillStyle = c;
        g.fillRect(Math.round(x + a), Math.round(y + b), w, h);
      },
      L = f.look;
    if (i < 1) {
      p(-7, -6, 14, 7, "#4e3524");
      p(-6, -7, 12, 3, "#e9dfc6");
      p(-7, -9, 2, 10, "#6d4a30");
      p(5, -9, 2, 10, "#6d4a30");
      p(-3, -9, 4, 3, L.skin);
      p(-3, -10, 4, 1, L.hair);
      return;
    }
    const k = Math.min(1, (i - 1) / 14),
      h = Math.round(4 + 6 * k),
      pe = Math.floor(t / 170 + f.nasc) % 2 && f.anda ? 1 : 0;
    drawShadow(g, x, y, 4, 1, 0.35);
    p(-2, -3 - pe, 2, 3, L.pants);
    p(1, -3 - (f.anda ? 1 - pe : 0), 2, 3, L.pants);
    p(-3, -3 - h, 6, h, L.jacket);
    p(2, -3 - h, 1, h, L.jacketD);
    p(-3, -9 - h, 6, 6, L.skin);
    p(-3, -10 - h, 6, 2, L.hair);
    if (L.sex === "f") {
      p(-4, -9 - h, 1, 7, L.hair);
      p(3, -9 - h, 1, 7, L.hair);
    } else p(-3, -9 - h, 1, 2, L.hair);
    p(-1, -6 - h, 1, 1, "#1c1512");
    p(1, -6 - h, 1, 1, "#1c1512");
  }
  function onde(f, k, t) {
    const n = achar(FAM.par),
      c = BASE ? [BASE.x, BASE.y] : n ? [n.x, n.y] : null;
    if (!c) return null;
    if (idade(f) < 1) return [c[0] + 26 + k * 16, c[1] + 10, 0];
    const a = Math.floor(t / 4200) + k * 7,
      r = (j, s) => (th(j, k, s) - 0.5) * 84,
      m = Math.min(1, ((t / 4200) % 1) * 2.2);
    f.anda = m < 1;
    return [c[0] + r(a, 1) + (r(a + 1, 1) - r(a, 1)) * m, c[1] + 14 + r(a, 2) * 0.6 + (r(a + 1, 2) - r(a, 2)) * 0.6 * m, 0];
  }
  const todosTum = () => (FAM ? FAM.tum : []);
  if (typeof grid53 !== "undefined") {
    const _fila = grid53.queue,
      _pinta = grid53.draw;
    grid53.queue = function (list, cx, cy, bw, bh) {
      _fila(list, cx, cy, bw, bh);
      if (!FAM || lab06) return;
      const t = performance.now(),
        poe = (x, y, d) => {
          if (x - cx > -30 && x - cx < bw + 30 && y - cy > -10 && y - cy < bh + 30) list.push({ k: 53, y, sx: Math.round(x - cx), sy: Math.round(y - cy), ...d });
        };
      let k = 0;
      if (!LEG.casa) for (const f of FAM.filhos) if (!f.npc) {
        const p = onde(f, k++, t);
        if (p) poe(p[0], p[1], { fam: f, t });
      }
      const n = {};
      for (const m of todosTum()) {
        const q = parishes04.find((v) => v.b.id === m.ig);
        if (!q) continue;
        const j = (n[m.ig] = (n[m.ig] ?? -1) + 1),
          lado = j % 2 ? 1 : -1,
          c = Math.floor(j / 2);
        poe((q.dx + lado * (4 + (c % 4) * 2)) * T + 8, (q.dy + 3 + Math.floor(c / 4) * 2) * T, { tum: m });
      }
    };
    grid53.draw = function (g, it) {
      if (it.fam) return crianca(g, it.sx, it.sy, it.fam, it.t);
      if (!it.tum) return _pinta(g, it);
      const p = (a, b, w, h, c) => {
        g.fillStyle = c;
        g.fillRect(it.sx + a, it.sy + b, w, h);
      };
      p(-6, -2, 12, 4, "#3a3022");
      p(-5, -3, 10, 2, "#54452f");
      p(-1, -15, 3, 13, "#4e3826");
      p(-1, -15, 1, 13, "#7a5a3c");
      p(-4, -12, 9, 2, "#6b4e34");
      p(3, -3, 2, 1, "#d8c86a");
      p(-4, -2, 1, 1, "#d88a8a");
      if (Math.hypot(it.sx - (player.x - viewX), it.sy - (player.y - viewY)) < 26) {
        g.font = "8px 'Pixelify Sans', monospace";
        g.textAlign = "center";
        g.fillStyle = "#000a";
        const s = `${it.tum.nome} · day ${it.tum.dia}`,
          w = g.measureText(s).width;
        g.fillRect(it.sx - w / 2 - 3, it.sy - 28, w + 6, 10);
        g.fillStyle = "#f0e2bd";
        g.fillText(s, it.sx, it.sy - 20);
      }
    };
  }

  // ---------- a ilha envelhece ----------
  const mato = () => (FAM ? Math.min(1, FAM.anos / 16) : 0);
  const _ladrilho = drawTile;
  drawTile = function (g, x, y, u, v) {
    _ladrilho(g, x, y, u, v);
    const m = mato();
    if (!m || !inB(x, y)) return;
    const t = tileAt(x, y);
    if ((t !== TL.ASPH && t !== TL.WALK && t !== TL.CONC) || bld[idx(x, y)] >= 0) return;
    const viz = Math.sin(x * 0.31 + y * 0.17) + Math.sin(y * 0.29 - x * 0.13) + (th(x, y, 1901) - 0.5) * 2.4;
    if (viz < 1.7 - 2.1 * m) return;
    for (let j = 0; j < 4 + m * 9; j++) {
      const a = Math.floor(th(x, y, 1910 + j) * 14),
        b = 3 + Math.floor(th(x, y, 1930 + j) * 12),
        h = 1 + Math.floor(th(x, y, 1950 + j) * 4 * m);
      g.fillStyle = "#1d2a1866";
      g.fillRect(u + a - 1, v + b, 4, 1);
      g.fillStyle = ["#4c6232", "#5f7239", "#384c28", "#7b8246"][j % 4];
      g.fillRect(u + a, v + b - h, 1, h + 1);
      if (j % 3 === 0) g.fillRect(u + a + 1, v + b - h + 1, 1, h);
    }
  };
  const _telhado = makeRoof;
  makeRoof = function (b) {
    const c = _telhado(b),
      m = mato();
    if (!m || b.parish04 || th(b.id, 3, 1970) > 0.25 + 0.6 * m) return c;
    const g = c.getContext("2d"),
      w = c.width,
      h = c.height;
    g.globalCompositeOperation = "source-atop";
    for (let r = 0; r < 3 + m * 5; r++) {
      let x = th(b.id, r, 1971) * w,
        y = h;
      for (let k = 0; k < 14 + 30 * m && y > 2; k++) {
        x += (th(b.id + k, r, 1972) - 0.5) * 6;
        y -= 1 + th(b.id + k, r, 1973) * 2.4;
        g.fillStyle = ["#33472a", "#48602f", "#5d7038"][(k + r) % 3];
        g.fillRect(x, y, 3, 2);
        if (k % 3 === 0) g.fillRect(x - 2, y + 1, 2, 2);
      }
    }
    return c;
  };
  function saltar(anos) {
    const antes = members();
    FAM.anos += anos;
    FAM.dia = -1;
    const foi = [];
    for (const n of antes) {
      if (Math.random() < 1 - 0.972 ** anos) {
        foi.push(n.name);
        FAM.tum.push({ nome: n.name, dia: day, ig: perto()?.b.id });
        npcs.splice(npcs.indexOf(n), 1);
        delete CREW[n.id];
      } else if (anos >= 12) n.look = { ...n.look, hair: rpick(["#8d8a86", "#a7a39c", "#6d6a68"]) };
    }
    for (const q of parishes04) for (const p of q.people) if (anos >= 12) p.look = { ...p.look, hair: "#a7a39c" };
    for (const f of FAM.filhos) if (!f.npc && idade(f) >= 18) crescer(f);
    if (BASE) {
      for (const k in BASE.res) BASE.res[k] = Math.min(capOf(k), Math.round(4 + Math.random() * 22));
      Object.assign(BASE, { morale: 58, attack: null, lastDay: day });
      for (let k = 0, q = 1 + Math.floor(Math.random() * 3); k < q; k++) {
        const p = basePost(members().length + 1);
        spawnLoner(p[0], p[1]);
        const n = npcs[npcs.length - 1];
        Object.assign(n, { role: "member", state: "guard", temp: false, recruitable: false, max: 80, hp: 80, hx: p[0], hy: p[1] });
        crewOf(n);
      }
    }
    // facções: praças mudam de mão
    const nomes = [...new Set(FAC_SITES.map((s) => s.fac))].filter((f) => !FAC.own || f !== FAC.own.name),
      viradas = [];
    for (const s of FAC_SITES) if (Math.random() < 0.035 * anos && !(FAC.own && s.fac === FAC.own.name)) {
      const outra = nomes.filter((f) => f !== s.fac);
      if (!outra.length) continue;
      const f = rpick(outra);
      viradas.push(`${f} took ${s.name}`);
      FAC.owned[s.name] = f;
    }
    applyOwnership();
    for (const v of vehicles) {
      v.fuel = Math.random() * 8;
      v.hp = Math.max(8, v.hp * rnd(0.3, 0.65));
    }
    for (const o of objs.slice()) {
      if (o.type === "pcorpse") removeObj(o);
      else if (o.searched && !o.placed && Math.random() < 0.55) o.searched = false;
    }
    raiders = [];
    chunkCache.clear();
    for (const b of buildings) if (b) b.roofCv = null;
    return { foi, viradas };
  }
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- a morte e quem segue ----------
  function quem(s) {
    // opções a partir da gravação: vale na tela de morte e também ao abrir o save depois
    const F = s.fam61;
    if (!F || (s.leg60 && s.leg60.casa)) return [];
    const vivo = (id) => (s.npcs || []).find((n) => n.id === id && n.role === "member" && (!n.dead || s.crew?.[id]?.away)),
      h = s.day + F.anos * ANO,
      L = [],
      p = F.par && vivo(F.par);
    if (p) L.push({ tipo: "npc", id: F.par, nome: F.parNome, texto: `Go on as ${F.parNome}, your ${conjuge(p.look?.sex)}` });
    F.filhos.forEach((f, i) => {
      if (f.npc) {
        if (vivo(f.npc)) L.push({ tipo: "npc", id: f.npc, i, nome: f.nome, texto: `Go on as ${f.nome}, your ${f.sexo === "f" ? "daughter" : "son"} (${idade(f, h)})` });
      }
    });
    if (!L.length) {
      const m = F.filhos.map((f, i) => [f, i]).filter(([f]) => !f.npc).sort((a, b) => a[0].nasc - b[0].nasc)[0];
      if (m) {
        const n = Math.max(0, 18 - idade(m[0], h));
        L.push({ tipo: "filho", i: m[1], anos: n, nome: m[0].nome, texto: n ? `${n} years later: go on as ${m[0].nome}, your ${m[0].sexo === "f" ? "daughter" : "son"}` : `Go on as ${m[0].nome}` });
      }
    }
    return L;
  }
  const _die = lifeDie;
  lifeDie = function () {
    if (lab06 || !FAM) return _die();
    aberto = false;
    cx.className = "";
    FAM.tum.push({ nome: player.name, dia: day, ig: perto()?.b.id });
    if (FAM.tum.length > 40) FAM.tum.shift();
    _die();
    document.querySelectorAll(".fam61").forEach((b) => b.remove());
    if (!legado60.salvo) return;
    const s = readSlot(SLOT);
    for (const o of quem(s)) {
      const b = document.createElement("button");
      b.className = "start fam61";
      b.style.margin = "6px 0";
      b.textContent = o.texto;
      b.onclick = () => {
        try {
          alStorage.setItem(PEDIDO60, JSON.stringify({ acao: "herdeiro", slot: SLOT, familia: o }));
        } catch (e) {}
        title59();
      };
      $("btn-respawn").before(b);
    }
  };
  // segue com um parente: mesma base, mesma comunidade, mesmas anotações no mapa
  function seguir(slot, o, escolha) {
    const d = readSlot(slot);
    if (!d) return false;
    const eu = d.dead60,
      nomeMorto = eu?.nome || "Someone";
    d.p.health = 1;
    applySave(d);
    setSlot(slot);
    const antes = markers.filter((m) => !m.mission && !m.siege && !m.raid),
      hab = { ...(player.skills || {}) },
      cods = [...doors.values(), ...objs].filter((v) => v.code);
    let x, y, nome, look, jobs, mochila = [], roupa = null, costas = null, arma = null, texto;
    const f = o.i !== undefined ? FAM.filhos[o.i] : null;
    if (o.tipo === "npc") {
      const n = achar(o.id);
      if (!n) return false;
      const c = crewOf(n);
      [x, y] = c.away && BASE ? [BASE.x + 20, BASE.y + 20] : [n.x, n.y];
      nome = n.name;
      look = { ...n.look };
      jobs = [...new Set(c.skills.map((k) => HAB[k]).filter(Boolean))].slice(0, 2);
      if (!jobs.length) jobs = ["scavenger"];
      mochila = c.pack.filter(Boolean);
      roupa = n.equip;
      costas = c.back;
      arma = n.weapon;
      npcs.splice(npcs.indexOf(n), 1);
      delete CREW[n.id];
    } else {
      nome = escolha?.nome || f.nome;
      look = { ...(escolha?.look || f.look) };
      jobs = escolha?.jobs?.length ? escolha.jobs.slice() : ["scavenger"];
    }
    if (f) FAM.filhos.splice(o.i, 1);
    const era = o.anos > 0 ? (player.x = player.x, saltar(o.anos)) : null;
    if (o.tipo !== "npc") {
      const q = perto();
      [x, y] = BASE ? [BASE.x + 18, BASE.y + 22] : [q.dx * T + 8, (q.dy + 1) * T + 12];
    }
    selectedProfessions = jobs;
    chosenLook = look;
    const mods = {};
    for (const id of jobs) for (const [k, v] of Object.entries(PROFESSIONS[id].bonuses)) mods[k] = (mods[k] || 1) * v;
    makePlayer(nome, mods, x, y);
    markers = era ? antes.filter((m) => !m.corpse) : antes;
    initPlayerLife();
    // o filho aprendeu metade do que os pais sabiam
    const herda = {};
    if (f) for (const k in hab) if (hab[k] >= 2) herda[k] = Math.floor(hab[k] / 2);
    Object.assign(player, { skills: herda, readBooks: [], cash: 0, inf: 0, abT: 0, rad: 0, ioT: 0, zkills: 0 });
    recalcSkillMods();
    if (o.tipo === "npc") {
      if (costas) player.equip.back = costas;
      if (roupa) for (const k of ["head", "body"]) if (roupa[k]) player.equip[k] = roupa[k];
      if (!player.equip.back) player.equip.back = "pack_small";
      for (const s of mochila) addItem(s.id, s.qty);
      if (arma && ITEMS[arma]) {
        if (!hasItem(arma)) addItem(arma, 1);
        player.weapon = arma;
        const W = WEAPONS[arma];
        if (W?.ranged && countItem(W.ammo) < 6) addItem(W.ammo, 12);
      }
    } else {
      player.equip.back = "pack_small";
      for (const [i, q] of [["knife", 1], ["beans", 2], ["water", 2], ["matches", 3], ["bandage", 2], ["lantern", 1]]) addItem(i, q);
    }
    encontros62.herdar(nomeMorto, true);
    for (const v of cods) v.known = true; // a família sabe os códigos da casa
    Object.assign(FAM, { par: null, parNome: "", noivo: null, espera: null, amor: {}, visto: {}, dia: hoje() });
    if (era && FAC.member && !FAC.own) {
      const dono = FAC.owned;
      FAC = freshFac();
      FAC.owned = dono;
      applyOwnership();
    }
    if (era) {
      dir60.novo();
      for (const h of DIR.hordas) h.n = Math.min(42, Math.round(h.n * 1.3));
    }
    lastWave = day;
    player.stats.start = day;
    player.face = "down";
    if (typeof grid53 !== "undefined") grid53.onTimeJump();
    enterGame(
      era
        ? `${o.anos} years later. ${nomeMorto} raised you${BASE ? " here" : " in the parish"} for as long as they could. Now it's your turn.`
        : `${nomeMorto} isn't coming back. You are ${nome}, and people are looking at you.`,
    );
    if (era && (era.foi.length || era.viradas.length)) setTimeout(() => running && toast([era.foi.length && `Gone in those years: ${era.foi.slice(0, 5).join(", ")}.`, era.viradas.slice(0, 2).join(". ")].filter(Boolean).join(" ")), 5000);
    quickLocalSave();
    return true;
  }
  // um desconhecido no mesmo mundo: a família não é dele, mas os túmulos e os anos ficam
  function estranho() {
    if (!FAM) return;
    FAM = { ...novo(), tum: FAM.tum, anos: FAM.anos };
  }

  // ---------- calendário e gravação ----------
  const _hud = updateHud;
  updateHud = function (dt) {
    _hud(dt);
    if (!FAM || !FAM.anos) return;
    const e = $("date19");
    if (e && !/Year/.test(e.textContent)) e.textContent = `Year ${1 + FAM.anos + Math.floor(day / ANO)}  ·  ${e.textContent}`;
  };
  const _ser = serialize;
  serialize = function () {
    const s = _ser();
    if (FAM) s.fam61 = JSON.parse(JSON.stringify({ ...FAM, filhos: FAM.filhos.map(({ anda, ...f }) => f) }));
    return s;
  };
  const _apl = applySave;
  applySave = function (s) {
    const m = mato();
    _apl(s);
    FAM = { ...novo(), ...(s.fam61 ? JSON.parse(JSON.stringify(s.fam61)) : { tum: [] }) };
    if (FAM.anos && player.look === undefined && s.look) player.look = s.look;
    if (mato() !== m) {
      chunkCache.clear();
      for (const b of buildings) if (b) b.roofCv = null;
    }
  };
  const _ini = startGame;
  startGame = function () {
    const m = mato();
    FAM = novo();
    if (m) {
      chunkCache.clear();
      for (const b of buildings) if (b) b.roofCv = null;
    }
    _ini();
  };
  $("btn-start").onclick = () => startGame();
  return { quem, seguir, estranho, idade, hoje, casar, nascer, opcoes, amanhecer, saltar, ANO, get aberto() { return aberto; } };
})();
