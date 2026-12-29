"use strict";
// Cedar 62 · Gente na estrada. Cada estranho tem uma intenção que o jogador não vê, só alguns sinais.
// O que o jogador faz fica na memória deles: quem foi ajudado volta, quem foi roubado também.
let MEM62 = null;
const encontros62 = (() => {
  const rnd = (a, b) => a + Math.random() * (b - a),
    agora = () => day * 24 + time,
    dT = (a, b = player) => Math.hypot(a.x - b.x, a.y - b.y) / T,
    rumo = (x, y) => dirWord(Math.atan2(y - player.y, x - player.x)),
    vivo = () => running && player && !lab06 && MEM62,
    bolso = () => typeof inPocket === "function" && inPocket(player.x, player.y),
    novo = () => ({ fama: 0, ind: {}, gente: [], pontos: [], seq: 0, prox: 0 }),
    estranho = (n) => n && (n.role === "wanderer" || n.role === "loner") && n.state !== "hostile" && !n.dead && !n.parish04 && !n.salvo60 && !n.caso60 && !CREW[n.id] && n.id < 1e9 && ![7800901, 7800902, 7800903].includes(n.id),
    fama = (v) => (MEM62.fama = Math.max(-100, Math.min(100, MEM62.fama + v)));

  // ---------- intenção e sinais ----------
  const TIPOS = { honesto: 30, precisa: 22, ferido: 11, mentiroso: 13, ladrao: 11, mordido: 10, familia: 9 };
  const SINAIS = {
    mentiroso: ["Their boots are clean, for someone who says they walked four days.", "They answer too fast, and they keep glancing at the tree line.", "They haven't once asked you for anything."],
    ladrao: ["Their eyes go to your bag before they go to your face.", "They stand a little closer than they need to.", "Three watches on one wrist. All of them stopped."],
    mordido: ["Sweating, in this cold. One sleeve is pulled down over the hand.", "They keep one arm behind their back and change the subject.", "Their eyes are red at the rims, and they flinch at the light."],
    nada: ["Tired, dirty, hungry. Like everyone.", "Hard to say. They look back at you the same way.", "Cracked lips and worn shoes. Nothing that stands out.", "They keep their hands where you can see them."],
  };
  function indole(n) {
    let q = MEM62.ind[n.id];
    if (q) return q;
    const f = MEM62.fama / 100,
      P = { ...TIPOS };
    if (!TDA) P.mordido = 0;
    P.mentiroso *= 1 - f * 0.5;
    P.ladrao *= 1 - f * 0.5;
    P.honesto *= 1 + f * 0.4;
    let k = Math.random() * Object.values(P).reduce((a, b) => a + b, 0),
      t = "honesto";
    for (const x in P) if ((k -= P[x]) <= 0) {
      t = x;
      break;
    }
    // o sinal é fixo por pessoa: olhar de novo não dá outra resposta. Gente honesta às vezes também parece suspeita.
    const ruim = SINAIS[t],
      falso = !ruim && Math.random() < 0.14,
      certeza = player.professions.some((p) => ["police", "medic", "lawyer"].includes(p)) || SK("leadership") >= 3 ? 0.92 : 0.68;
    const L = (ruim && Math.random() < certeza) || falso ? SINAIS[ruim ? t : rpick(["mentiroso", "ladrao"])] : SINAIS.nada;
    q = MEM62.ind[n.id] = { t, sinal: rpick(L), disse: Math.floor(Math.random() * 3), nome: n.name };
    if (t === "ferido") n.hp = Math.min(n.hp, 22);
    return q;
  }
  const FALA = {
    esconderijo: ['"There\'s a cache not far from here. Too heavy for me alone. Take it, I only want to rest."', '"I hid a bag before I ran. I\'m not going back for it. You could."', '"You look like you could use supplies. I know where some are."'],
    comida: ['"I haven\'t eaten since the day before yesterday. Anything. Please."', '"Do you have water? I\'ve been drinking from ditches."', '"I won\'t lie to you, I\'m starving."'],
    ferido: ['"It\'s my leg. I wrapped it with my shirt. It won\'t stop."', '"Careful... the glass is still in there. Do you have a bandage?"', '"I\'m not going to make the next town like this."'],
    familia: ['"My girl is asleep behind that wall. Is there anywhere safe? Anywhere at all?"', '"We are three. The youngest is four. Where do people go now?"', '"I don\'t need food. I need a door that closes, for my children."'],
    companhia: ['"It\'s easier with two. I can carry, I can keep watch."', '"I had people. Now I walk. Which way are you going?"', '"I don\'t take much space. I don\'t talk much either."'],
  };
  const conversa = (q) => (q.t === "mentiroso" ? "esconderijo" : q.t === "honesto" ? (q.disse ? "esconderijo" : "companhia") : q.t === "precisa" ? "comida" : q.t === "ladrao" ? (q.disse === 1 ? "companhia" : "comida") : q.t === "mordido" ? "companhia" : q.t);
  function lembrar(n, feito, dias, mais) {
    MEM62.gente = MEM62.gente.filter((g) => g.id !== n.id || g.fim);
    MEM62.gente.push({ id: n.id, nome: n.name, look: { ...n.look }, feito, dia: day, volta: day + Math.round(dias), ...mais });
    if (MEM62.gente.length > 30) MEM62.gente.shift();
  }
  const adeus = (n) => {
    const a = Math.random() * 6.28;
    n.vem62 = 0;
    n.state = "travel";
    n.role = "wanderer";
    n.temp = true;
    n.tx = Math.max(T * 4, n.x + Math.cos(a) * 90 * T);
    n.ty = Math.max(T * 4, n.y + Math.sin(a) * 90 * T);
  };
  const COMIDA = ["beans", "meat_cooked", "fish_cooked", "chips", "mre", "berries"],
    CURA = ["bandage", "firstaid"];

  // ---------- conversa ----------
  function opcoes(n) {
    const q = indole(n),
      L = [],
      tema = q.feito ? null : conversa(q),
      comida = COMIDA.find((i) => ITEMS[i] && hasItem(i)),
      agua = hasItem("water"),
      cura = CURA.find((i) => hasItem(i));
    if (q.volta) return retorno(n, q);
    if (q.sinal && q.olhou) L.push([q.sinal, null]);
    else L.push(["Look them over", () => {
      q.olhou = true;
      talkTo(n);
    }]);
    if (tema === "esconderijo") L.push(["Ask where it is", () => esconderijo(n, q)]);
    if (tema === "comida" || tema === "companhia")
      L.push([comida || agua ? `Share ${[comida && ITEMS[comida].name.toLowerCase(), agua && "water"].filter(Boolean).join(" and ")}` : "You have no food or water to share", comida || agua ? () => ajudar(n, q, [comida, agua && "water"]) : null]);
    if (tema === "ferido") L.push([cura ? `Treat the wound (${ITEMS[cura].name.toLowerCase()})` : "You have no bandage", cura ? () => ajudar(n, q, [cura]) : null]);
    if (tema === "familia") L.push(...abrigo(n, q));
    if (q.t === "mordido" && q.olhou && SINAIS.mordido.includes(q.sinal)) L.push(["Show me your arm", () => braco(n, q)]);
    if (q.furtou) L.push(["Give it back", () => devolver(n, q)]);
    if (!q.feito) {
      L.push(["Hand over your things", () => roubar(n, q)]);
      if (tema !== "companhia") L.push(["I can't help you", () => recusar(n, q)]);
    }
    return L;
  }
  function esconderijo(n, q) {
    const cilada = q.t === "mentiroso";
    let p = null;
    for (let a = 0; a < 400 && !p; a++) {
      const g = Math.random() * 6.283,
        d = rnd(38, 75),
        x = Math.round(player.x / T + Math.cos(g) * d),
        y = Math.round(player.y / T + Math.sin(g) * d);
      if (inB(x, y) && groundOk(x, y) && bld[idx(x, y)] < 0) p = [x, y];
    }
    q.feito = "disse";
    if (!p) return toast(`${n.name}: "Never mind. It's gone by now, I'm sure."`);
    MEM62.pontos.push({ id: ++MEM62.seq, de: n.id, nome: n.name, x: p[0], y: p[1], cilada, fim: day + 3 });
    marcar();
    toast(`${n.name}: "${rumo(p[0] * T, p[1] * T)[0].toUpperCase() + rumo(p[0] * T, p[1] * T).slice(1)} of here. Look for a heap of canvas." It's on your map.`);
    if (cilada) adeus(n);
  }
  function marcar() {
    markers = markers.filter((m) => !m.enc62);
    for (const p of MEM62.pontos) markers.push({ x: p.x * T + 8, y: p.y * T + 8, home: false, enc62: true, label: `${p.nome}'s cache` });
  }
  function ajudar(n, q, dar) {
    for (const i of dar) if (i) takeItem(i, 1);
    q.feito = "ajudou";
    fama(6);
    if (q.t === "ferido") n.hp = Math.min(n.max, n.hp + 25);
    if (q.t === "ladrao") {
      q.furto = agora() + 0.12;
      toast(`${n.name}: "God bless you." They hold your hand a moment too long.`);
      return;
    }
    if (q.t !== "mordido") lembrar(n, "ajudou", rnd(2, 7));
    toast(`${n.name}: ${rpick(['"I won\'t forget this."', '"Nobody has done that for me. Not in a long time."', '"You didn\'t have to. Thank you."'])}`);
    tip("mem62", "People on the road remember you. Those you help may come back when you need them, and those you hurt may come back too.");
  }
  function recusar(n, q) {
    q.feito = "recusou";
    if (q.t === "ferido") lembrar(n, "abandonou", rnd(1, 3));
    toast(q.t === "ferido" ? `${n.name} nods, and looks at the ground.` : `${n.name}: "I understand. Really."`);
    adeus(n);
  }
  function abrigo(n, q) {
    const c = CONHECE.ig.map((id) => parishes04.find((p) => p.b.id === id)).filter(Boolean),
      perto = (L) => L.slice().sort((a, b) => Math.hypot(a.dx * T - n.x, a.dy * T - n.y) - Math.hypot(b.dx * T - n.x, b.dy * T - n.y))[0];
    if (c.length) {
      const p = perto(c);
      return [[`Send them to ${p.title}`, () => {
        q.feito = "ajudou";
        fama(9);
        lembrar(n, "ajudou", rnd(3, 8), { igreja: p.title });
        adeus(n);
        n.tx = p.dx * T + 8;
        n.ty = (p.dy + 2) * T;
        if (BASE) BASE.morale = Math.min(100, BASE.morale + 2);
        toast(`${n.name} wakes the children. "The priests? They're still there?" They cry a little, and start walking.`);
      }]];
    }
    const p = perto(parishes04);
    return [["I don't know any place", () => {
      q.feito = "recusou";
      adeus(n);
      toast(p ? `${n.name}: "We heard a bell yesterday, from the ${rumo(p.dx * T, p.dy * T)}. I thought I dreamed it. We'll try."` : `${n.name}: "Then we keep walking."`);
    }]];
  }
  function braco(n, q) {
    openActions(n.name, [
      [`${n.name} rolls up the sleeve. The bite is two days old. "Please don't tell anyone. I only wanted to sit with people one more time."`, null],
      hasItem("antibiotics") && ["Give them your antibiotics", () => {
        takeItem("antibiotics", 1);
        fama(10);
        const cura = Math.random() < 0.4;
        Object.assign(q, { t: cura ? "honesto" : "mordido", feito: "ajudou", sabe: true });
        if (cura) lembrar(n, "ajudou", rnd(4, 8), { curou: true });
        adeus(n);
        toast(`${n.name}: "If I'm still me in a week, I'll find you."`);
      }],
      ["Sit with them until it's over", () => {
        fama(8);
        time += 2;
        if (time >= 24) {
          time -= 24;
          day++;
        }
        for (const [i, k] of [["ammo", 8], ["bandage", 1], ["cash", 30]]) addItem(i, k);
        n.dead = true;
        n.gone = true;
        npcs = npcs.filter((v) => v !== n);
        delete MEM62.ind[n.id];
        if (BASE) BASE.morale = Math.min(100, BASE.morale + 3);
        toast(`You talk about bread, and about summer. ${n.name} gives you what they carry. You say a prayer and close their eyes.`);
      }],
      ["You have to go", () => {
        q.feito = "recusou";
        q.sabe = true;
        n.recruitable = false;
        lembrar(n, "abandonou", 1);
        adeus(n);
        toast(`${n.name} pulls the sleeve down and walks away without looking back.`);
      }],
    ].filter(Boolean));
  }
  function roubar(n, q) {
    if (player.weapon === "fists") return toast(`${n.name} looks at your empty hands and doesn't move.`);
    fama(-14);
    if (BASE) BASE.morale = Math.max(0, BASE.morale - 3);
    q.feito = "roubou";
    n.vem62 = 0;
    if (Math.random() < (q.t === "ladrao" || q.t === "mentiroso" ? 0.55 : 0.25)) {
      n.state = "hostile";
      n.foe = player;
      toast(`${n.name}: "You're not taking anything from me."`);
      return;
    }
    const got = [];
    for (const [i, k] of [rpick([["beans", 2], ["water", 1], ["chips", 2]]), rpick([["ammo", 7], ["bandage", 1], ["cash", 25], ["matches", 2]])]) {
      const s = addItem(i, k);
      if (s) dropToGround([{ id: i, qty: s }]);
      got.push(ITEMS[i].name.toLowerCase());
    }
    n.recruitable = false;
    lembrar(n, "roubou", rnd(2, 5));
    adeus(n);
    toast(`${n.name} puts everything down slowly: ${got.join(", ")}. They look at your face for a long time.`);
  }
  // ---------- ladrão ----------
  function furtar(n, q) {
    const L = inv.map((s, i) => [s, i]).filter(([s]) => s && s.id !== player.weapon && s.id !== "roadmap" && !ITEMS[s.id].quest).sort((a, b) => priceOf(b[0].id) - priceOf(a[0].id));
    q.furto = 0;
    if (!L.length) return;
    const [s] = L[Math.floor(Math.random() * Math.min(3, L.length))],
      k = s.id === "cash" ? Math.ceil(s.qty * 0.4) : Math.min(s.qty, s.qty > 5 ? Math.ceil(s.qty / 3) : 1);
    takeItem(s.id, k);
    q.furtou = { id: s.id, q: k };
    q.aviso = agora() + 0.3;
    q.feito = "furtou";
    adeus(n);
  }
  function devolver(n, q) {
    const f = q.furtou;
    q.furtou = null;
    const s = addItem(f.id, f.q);
    if (s) dropToGround([{ id: f.id, qty: s }]);
    n.state = "idle";
    openActions(n.name, [
      [`${n.name} opens a hand. ${ITEMS[f.id].name}. "I have nobody. I don't know how to do this any more."`, null],
      ["Go. And don't steal again.", () => {
        fama(7);
        q.t = "honesto";
        q.feito = "ajudou";
        lembrar(n, "perdoou", rnd(3, 7));
        adeus(n);
        toast(`${n.name} stands there a second, as if waiting for the rest of it. Then goes.`);
      }],
      ["Hand over your things", () => roubar(n, q)],
    ]);
  }
  // ---------- quem volta ----------
  function retorno(n, q) {
    const g = q.volta,
      de = g.de ? `${g.de}` : null,
      abre = de
        ? `"You carry yourself like ${de}. ${de} ${g.feito === "perdoou" ? "let me go when I deserved worse" : "helped me once"}. I came too late to say thank you, so I'll say it to you."`
        : g.feito === "perdoou"
          ? '"You let me go that day. I haven\'t taken anything since. I wanted you to know."'
          : g.igreja
            ? `"The children sleep at ${g.igreja} now. The little one draws you. She gave you a very big hat."`
            : g.curou
              ? '"I\'m still me. Look." The scar is white and clean.'
              : '"It\'s you. I\'ve been hoping I\'d run into you again."',
      fecha = () => {
        q.volta = null;
        q.t = "honesto";
        q.feito = "amigo";
        g.fim = true;
        fama(3);
      };
    const L = [[abre, null]];
    if (g.modo === "aviso") L.push(["Did you see anything on the way?", () => {
      fecha();
      const H = DIR ? DIR.hordas.filter((h) => Math.hypot(h.x - player.x / T, h.y - player.y / T) < 320) : [];
      for (const h of H) h.vis = { x: Math.round(h.x), y: Math.round(h.y), h: agora() };
      if (BASE?.attack && !SIEGE) {
        BASE.attack.warned = true;
        toast(`${n.name}: "They're getting ready to hit your place, from the ${dirWord(BASE.attack.dir)}. Go home. Now."`);
      } else toast(H.length ? `${n.name} marks ${H.length} ${TDA ? "hordes" : "gangs"} on your map, one by one, with a steady hand.` : `${n.name}: "The roads are empty. Rest while you can."`);
    }]);
    else if (g.modo === "junto") L.push(["Come home with me", () => {
      fecha();
      delete MEM62.ind[n.id];
      Object.assign(n, { role: "member", state: "follow", temp: false, recruitable: false, max: 80, hp: Math.max(n.hp, 70) });
      crewOf(n);
      toast(`${n.name} joins your community.`);
    }], ["Stay well", () => {
      fecha();
      adeus(n);
    }]);
    else L.push(["Accept what they brought", () => {
      fecha();
      const op = [["ammo", 24], ["shells", 10], ["firstaid", 1], ["antibiotics", 1], ["mre", 3], ["beans", 5], ["repair_kit", 1], ["cash", 90]].filter((v) => ITEMS[v[0]]);
      const [i, k] = rpick(op),
        dobro = g.feito === "perdoou" ? 2 : 1,
        s = addItem(i, k * dobro);
      if (s) dropToGround([{ id: i, qty: s }]);
      toast(`${n.name} gives you ${ITEMS[i].name}${k * dobro > 1 ? ` ×${k * dobro}` : ""}. "It isn't much. It's what I have."`);
      n.recruitable = true;
    }]);
    return L;
  }
  function voltar(g) {
    const s = (() => {
      for (let a = 0; a < 60; a++) {
        const ang = Math.random() * 6.28,
          d = rnd(17, 25),
          x = Math.round(player.x / T + Math.cos(ang) * d),
          y = Math.round(player.y / T + Math.sin(ang) * d);
        if (inB(x, y) && walk[idx(x, y)] && bld[idx(x, y)] < 0 && !objGrid[idx(x, y)]) return [x * T + 8, y * T + 12];
      }
      return null;
    })();
    if (!s) return false;
    npcs = npcs.filter((n) => n.id !== g.id);
    if (g.feito === "roubou") {
      const k = 1 + Math.round(rnd(0.6, 2.4));
      for (let i = 0; i <= k; i++) {
        const r = raiderAt(s[0] + rnd(-20, 20), s[1] + rnd(-20, 20), { state: "raid", tx: player.x, ty: player.y, weapon: rpick(["bat", "pistol", "machete", "revolver", "pipe", "shotgun"]) });
        r.ammo = 30;
        if (!i) {
          r.look = { ...r.look, ...g.look };
          r.nome62 = g.nome;
        }
      }
      g.fim = true;
      toast(`"That's the one." It's ${g.nome}, from the ${rumo(...s)}. And not alone this time.`);
      return true;
    }
    if (g.feito === "abandonou") {
      g.fim = true;
      if (!TDA) return true;
      const z = spawnZed(s[0], s[1], { keep: false, state: "search", tx: player.x, ty: player.y }) || raiders[raiders.length - 1];
      if (z.look) Object.assign(z.look, { jacket: g.look.jacket, jacketD: g.look.jacketD, pants: g.look.pants, hair: g.look.hair });
      z.nome62 = g.nome;
      return true;
    }
    spawnLoner(...s);
    const n = npcs[npcs.length - 1];
    Object.assign(n, { id: g.id, name: g.nome, look: { ...g.look }, temp: true, recruitable: false, vem62: agora() + 1.5, weapon: "pistol" });
    g.modo ||= rpick(["presente", "presente", "aviso", "junto"]);
    MEM62.ind[g.id] = { t: "honesto", nome: g.nome, volta: g };
    toast(`Someone is waving at you from the ${rumo(...s)}. You know that walk. It's ${g.nome}.`);
    return true;
  }
  // ---------- dentro da comunidade ----------
  function amanhecer() {
    for (const id in MEM62.ind) {
      const q = MEM62.ind[id],
        n = npcs.find((v) => v.id === +id);
      if (!n || n.role !== "member") continue;
      if (q.t !== "ladrao" && q.t !== "mordido") {
        delete MEM62.ind[id];
        continue;
      }
      if (!q.entrou) {
        q.entrou = day;
        q.hora = day + (q.t === "mordido" ? 1 : 2 + Math.floor(Math.random() * 3));
      }
      if (day < q.hora || n.dead || crewOf(n).away) continue;
      if (q.t === "ladrao") {
        // quem foi bem tratado numa casa boa às vezes fica
        if (BASE && BASE.morale >= 70 && Math.random() < 0.5) {
          BASE.log.push(`Day ${day}: ${n.name} left a stolen watch on the table and asked for more work.`);
          delete MEM62.ind[id];
          continue;
        }
        const took = [];
        if (BASE) for (const k of ["food", "meds", "ammo"]) {
          const v = Math.floor(BASE.res[k] * rnd(0.15, 0.35));
          if (v > 0) {
            BASE.res[k] -= v;
            took.push(`${v} ${RES[k].toLowerCase()}`);
          }
        }
        const msg = `${n.name} was gone before sunrise${took.length ? `, and so were ${took.join(", ")}` : ""}.`;
        if (BASE) {
          BASE.log.push(`Day ${day}: ${msg}`);
          BASE.morale = Math.max(0, BASE.morale - 5);
        }
        toast(msg);
        npcs = npcs.filter((v) => v !== n);
        delete CREW[n.id];
        delete MEM62.ind[id];
      } else {
        const msg = `${n.name} never said a word about the bite. This morning it was no longer ${n.name}.`;
        if (BASE) {
          BASE.log.push(`Day ${day}: ${msg}`);
          BASE.morale = Math.max(0, BASE.morale - 8);
        }
        toast(msg);
        npcs = npcs.filter((v) => v !== n);
        delete CREW[n.id];
        delete MEM62.ind[id];
        if (dT(n) < 60) spawnZed(n.x, n.y, { keep: true, state: "search", tx: n.x, ty: n.y });
        else if (BASE) {
          const v = members().filter((m) => !m.dead && !crewOf(m).away)[0];
          if (v) v.hp = Math.max(10, v.hp - 30);
        }
      }
    }
  }
  // ---------- relógio ----------
  let acc = 0,
    diaAntes = -1;
  function tick(dt) {
    if (!vivo()) return;
    acc += dt;
    if (acc < 0.4) return;
    acc = 0;
    const H = agora();
    if (diaAntes !== day) {
      if (diaAntes >= 0) amanhecer();
      diaAntes = day;
      const antes = MEM62.pontos.length;
      MEM62.pontos = MEM62.pontos.filter((p) => day <= p.fim || p.aberto);
      if (antes !== MEM62.pontos.length) marcar();
    }
    const perigo = raiders.some((r) => r.state === "chase" && dT(r) < 18);
    for (const n of npcs) {
      const q = MEM62.ind[n.id];
      if (q?.furto && H >= q.furto) {
        if (dT(n) < 5 && estranho(n)) furtar(n, q);
        else if (dT(n) > 12) q.furto = 0;
      }
      if (q?.aviso && H >= q.aviso) {
        q.aviso = 0;
        toast(`Your bag feels lighter. ${ITEMS[q.furtou.id].name}${q.furtou.q > 1 ? ` ×${q.furtou.q}` : ""} is gone, and ${n.name} is walking fast to the ${rumo(n.x, n.y)}.`);
      }
      if (!n.vem62 || !estranho(n)) continue;
      const d = dT(n);
      if (H > n.vem62 || d > 45) {
        n.vem62 = 0;
        if (n.state === "travel" && q?.volta) q.volta.volta = day + 1; // não achou você hoje; tenta de novo amanhã
        continue;
      }
      if (perigo || driving) continue;
      if (d > 3) {
        n.state = "travel";
        n.tx = player.x;
        n.ty = player.y;
      } else {
        n.vem62 = 0;
        n.state = "idle";
        n.hx = n.x;
        n.hy = n.y;
        n.t = 25;
        n.wp = null;
        n.face = faceFromAng(Math.atan2(player.y - n.y, player.x - n.x));
        if (!q?.volta) toast(`${n.name}: ${rpick(['"Hey. Easy. I just want to talk."', '"Don\'t shoot. Please."', '"You\'re the first person I\'ve seen in days."'])}`);
      }
    }
    // reconhecer quem voltou diferente
    for (const r of raiders) if (r.nome62 && r.zed && dT(r) < 9) {
      toast(`You know that jacket. It's ${r.nome62}.`);
      r.nome62 = null;
    }
    // esconderijos
    for (const p of MEM62.pontos.slice()) {
      const d = Math.hypot(p.x - player.x / T, p.y - player.y / T);
      if (!p.aberto && d < 30 && !bolso()) {
        p.aberto = true;
        const o = groundOk(p.x, p.y) ? placeObject("pile", p.x, p.y, {}) : null;
        if (o) {
          const op = [["beans", 3], ["water", 2], ["bandage", 2], ["ammo", 14], ["shells", 6], ["planks", 4], ["scrap", 4], ["pills", 2], ["mre", 2], ["gascan", 1], ["firstaid", 1]].filter((v) => ITEMS[v[0]]);
          for (let i = 0; i < (p.cilada ? 1 : 4); i++) {
            const [id, k] = op.splice(Math.floor(Math.random() * op.length), 1)[0];
            o.store[i] = { id, qty: k };
          }
        }
      }
      if (p.aberto && p.cilada && d < 6) {
        const k = Math.round(rnd(3, 4.4) * ({ casual: 0.75, normal: 1, survivor: 1.25 }[gameDiff] || 1));
        for (let i = 0; i < k; i++) {
          const s = openSpot(p.x * T + 8 + Math.cos((i / k) * 6.28) * 10 * T, p.y * T + 8 + Math.sin((i / k) * 6.28) * 10 * T, 2);
          if (!s) continue;
          const r = raiderAt(s[0], s[1], { state: "raid", tx: player.x, ty: player.y, weapon: rpick(["bat", "pistol", "machete", "revolver", "pipe"]) });
          r.ammo = 30;
        }
        toast(`The canvas is empty, almost. ${p.nome} lied to you. They're all around.`);
        MEM62.pontos.splice(MEM62.pontos.indexOf(p), 1);
        marcar();
      } else if (p.aberto && !p.cilada && d < 2.5) {
        MEM62.pontos.splice(MEM62.pontos.indexOf(p), 1);
        marcar();
        toast(`It's here, just as ${p.nome} said.`);
      }
    }
    // quem lembra de você
    if (H < MEM62.prox || time < 7 || time > 20 || perigo || driving || bolso() || SIEGE || player.onTower) return;
    const g = MEM62.gente.find((v) => !v.fim && v.volta <= day && !(MEM62.ind[v.id]?.volta && npcs.some((n) => n.id === v.id && !n.dead)));
    if (g && voltar(g)) MEM62.prox = H + rnd(5, 12);
    else MEM62.prox = H + 0.5;
  }
  const _tick = lifeTick;
  lifeTick = function (dt) {
    _tick(dt);
    tick(dt);
  };
  const _anda = spawnWanderer;
  spawnWanderer = function () {
    const k = npcs.length;
    _anda();
    const n = npcs[npcs.length - 1];
    if (vivo() && npcs.length > k && Math.random() < 0.6 && !npcs.some((v) => v.vem62)) n.vem62 = agora() + 1.2;
  };
  const _dano = damageNPC;
  damageNPC = function (n, d, a, src) {
    const antes = n.state === "hostile",
      era = estranho(n);
    _dano(n, d, a, src);
    if (!vivo() || src !== player || !era || antes) return;
    const q = MEM62.ind[n.id];
    fama(q?.furtou ? -4 : -18);
    if (q?.furtou && n.dead) {
      const s = addItem(q.furtou.id, q.furtou.q);
      if (s) dropToGround([{ id: q.furtou.id, qty: s }]);
      q.furtou = null;
    }
  };
  const _fala = talkTo;
  talkTo = function (n) {
    if (!vivo() || !estranho(n)) return _fala(n);
    n.vem62 = 0;
    const q = indole(n),
      extra = opcoes(n),
      oa = openActions;
    if (q.volta) return oa(`${n.name} — a face you know`, [...extra, ["Not now", () => {}]]);
    openActions = function (t, A) {
      openActions = oa;
      const L = A.slice(1).filter((r) => r[1]);
      const abre = q.feito
        ? { ajudou: '"I haven\'t forgotten what you did."', disse: '"Did you find it?"', amigo: '"Good to see you."', furtou: q.furtou ? `${n.name} won't look you in the eye.` : '"I\'m trying."' }[q.feito] || `${n.name} has nothing more to say to you.`
        : (MEM62.fama >= 45 ? '"I\'ve heard of you. They say you stop for people." ' : MEM62.fama <= -45 ? '"I know who you are. Don\'t come any closer." ' : "") + FALA[conversa(q)][q.disse];
      if (q.sabe || MEM62.fama <= -45) L.length = 0;
      oa(t, [[abre, null], ...extra, ...L, ["Walk away", () => {}]]);
    };
    try {
      _fala(n);
    } finally {
      openActions = oa;
    }
  };
  // ---------- outra pessoa, ou alguém da família, segue a história ----------
  function herdar(nome, familia) {
    if (!MEM62) return;
    for (const g of MEM62.gente) if (!g.fim) {
      if (g.feito === "ajudou" || g.feito === "perdoou") {
        g.de = g.de || nome;
        g.volta = Math.max(g.volta, day + 1);
      } else if (!familia) g.fim = true;
      else g.volta = Math.max(g.volta, day + 2);
    }
    MEM62.fama = familia ? Math.round(MEM62.fama / 2) : 0;
    MEM62.pontos = [];
    marcar();
    diaAntes = day;
  }
  const lembrados = () => (MEM62 ? MEM62.gente.filter((g) => !g.de).slice(-8).reverse() : []);
  // ---------- gravação ----------
  const _ser = serialize;
  serialize = function () {
    const s = _ser();
    if (MEM62 && !lab06) s.mem62 = JSON.parse(JSON.stringify(MEM62));
    return s;
  };
  const _apl = applySave;
  applySave = function (s) {
    MEM62 = null;
    _apl(s);
    diaAntes = -1;
    markers = markers.filter((m) => !m.enc62);
    if (lab06) return;
    MEM62 = s.mem62 ? JSON.parse(JSON.stringify(s.mem62)) : novo();
    // quem estava chegando na hora de salvar chega de novo
    for (const id in MEM62.ind) if (MEM62.ind[id].volta && !npcs.some((n) => n.id === +id)) {
      const g = MEM62.gente.find((v) => v.id === +id && !v.fim);
      if (g) g.volta = Math.min(g.volta, day);
      delete MEM62.ind[id];
    }
    marcar();
  };
  const _ini = startGame;
  startGame = function () {
    MEM62 = null;
    _ini();
    diaAntes = -1;
    if (!lab06 && player) MEM62 = novo();
  };
  document.getElementById("btn-start").onclick = () => startGame();
  return { indole, opcoes, estranho, herdar, lembrados, lembrar, amanhecer, voltar, tick, novo };
})();
