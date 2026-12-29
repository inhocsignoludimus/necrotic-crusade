"use strict";
// Cedar 60 · Diretor da ilha e hordas que andam pelo mapa.
// As hordas existem como números (posição, tamanho, destino) e só viram inimigos de verdade perto do jogador.
// Barulho muda o destino delas. O Diretor mede a pressão e escolhe a hora e o tipo do próximo acontecimento.
let DIR = null;
const dir60 = (() => {
  const agora = () => day * 24 + time,
    dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by),
    ptx = () => player.x / T,
    pty = () => player.y / T,
    rnd = (a, b) => a + Math.random() * (b - a),
    vivo = () => running && player && !lab06 && DIR,
    bolso = () => typeof inPocket === "function" && inPocket(player.x, player.y),
    rumo = (x, y) => dirWord(Math.atan2(y - pty(), x - ptx())),
    zumbis = () => TDA,
    VEL = () => (zumbis() ? 24 : 38), // tiles por hora de jogo
    PERTO = 48,
    LONGE = 68,
    MAXVIVOS = 24;
  const cidades = () => regions.filter((r) => r.kind === "city" || r.kind === "town"),
    centro = (r) => [r.x + r.w / 2, r.y + r.h / 2];
  function tamanho() {
    const g = Math.min(1.8, 1 + Math.max(0, day - 8) / 40),
      d = { casual: 0.75, normal: 1, survivor: 1.25 }[gameDiff] || 1;
    return Math.round((zumbis() ? rnd(10, 22) : rnd(4, 7)) * g * d);
  }
  function formar(minD = 150) {
    let L = cidades().filter((r) => dist(...centro(r), ptx(), pty()) > minD);
    if (!L.length) L = cidades();
    const r = rpick(L),
      [x, y] = centro(r);
    return { id: ++DIR.seq, x, y, n: tamanho(), d: null, ate: agora() + rnd(4, 30), lugar: r.name, viva: false, vis: null };
  }
  function novo() {
    DIR = { seq: 0, hordas: [], h: null, prox: agora() + 14, pressao: 0, caso: null, ultimo: "", sino: 0, caidas: {}, reforma: agora() + 72 };
    for (let i = 0; i < (zumbis() ? 7 : 4); i++) DIR.hordas.push(formar());
  }
  const quem = (h) => (zumbis() ? "horde" : "gang"),
    corpos = (h) => raiders.filter((r) => r.horda === h.id);

  // ---------- movimento ----------
  function destino(h, x, y, motivo, lugar) {
    h.d = { x, y, motivo, lugar: lugar || "" };
    h.ate = null;
  }
  function andar(h, dh) {
    if (!h.d) {
      if (h.ate !== null && agora() < h.ate) return;
      // cidades próximas têm mais chance; a atual não entra
      const L = cidades()
        .filter((r) => r.name !== h.lugar)
        .map((r) => [r, 1 / (60 + dist(...centro(r), h.x, h.y)) ** 2]);
      let k = Math.random() * L.reduce((s, q) => s + q[1], 0);
      const r = (L.find((q) => (k -= q[1]) <= 0) || L[0])[0];
      destino(h, ...centro(r), "migra", r.name);
    }
    const D = dist(h.d.x, h.d.y, h.x, h.y),
      p = VEL() * dh;
    if (D <= p + 3) {
      h.x = h.d.x;
      h.y = h.d.y;
      h.lugar = h.d.lugar;
      h.ate = agora() + (h.d.motivo === "migra" ? rnd(18, 44) : rnd(5, 10));
      h.d = null;
    } else {
      h.x += ((h.d.x - h.x) / D) * p;
      h.y += ((h.d.y - h.y) / D) * p;
    }
  }
  function livrePerto(x, y, r, min = 15) {
    for (let a = 0; a < 14; a++) {
      const tx = Math.floor(x + rnd(-r, r)),
        ty = Math.floor(y + rnd(-r, r));
      if (!inB(tx, ty)) continue;
      const i = idx(tx, ty);
      if (walk[i] && !objGrid[i] && !doors.has(i) && bld[i] < 0 && dist(tx, ty, ptx(), pty()) >= min) return [tx * T + 8, ty * T + 12];
    }
    return null;
  }
  function erguer(h) {
    const q = Math.min(h.n, MAXVIVOS) - corpos(h).length;
    let feitos = 0;
    for (let i = 0; i < q && feitos < 8; i++) {
      if (zumbis() && zedCount() > 52) break;
      const s = livrePerto(h.x, h.y, 5 + Math.sqrt(h.n) * 1.6);
      if (!s) continue;
      const e = zumbis()
        ? spawnZed(s[0], s[1], { keep: true })
        : raiderAt(s[0], s[1], { weapon: rpick(["pistol", "shotgun", "bat", "machete", "revolver", "sks", "pipe"]) });
      const c = e || raiders[raiders.length - 1];
      c.horda = h.id;
      if (!zumbis()) c.ammo = 40;
      feitos++;
    }
    h.viva = true;
  }
  function baixar(h) {
    const L = corpos(h);
    if (L.length) {
      h.x = L.reduce((s, r) => s + r.x, 0) / L.length / T;
      h.y = L.reduce((s, r) => s + r.y, 0) / L.length / T;
    }
    raiders = raiders.filter((r) => r.horda !== h.id);
    h.viva = false;
  }
  function conduzir(h) {
    const L = corpos(h);
    if (L.length) {
      h.x = L.reduce((s, r) => s + r.x, 0) / L.length / T;
      h.y = L.reduce((s, r) => s + r.y, 0) / L.length / T;
    }
    if (h.d && dist(h.x, h.y, h.d.x, h.d.y) < 9) {
      h.lugar = h.d.lugar;
      h.ate = agora() + (h.d.motivo === "migra" ? rnd(18, 44) : rnd(5, 10));
      h.d = null;
    } else if (!h.d && h.ate !== null && agora() > h.ate) andar(h, 0);
    for (const e of L) {
      if (e.state === "chase" || e.state === "search" || (e.state === "raid" && dist(e.tx, e.ty, e.x, e.y) > 4 * T)) continue;
      if (!h.d && Math.random() < 0.85) continue; // parada: só alguns vagam
      const alvo = h.d || { x: h.x + rnd(-14, 14), y: h.y + rnd(-14, 14) },
        ex = e.x / T,
        ey = e.y / T,
        D = Math.max(1, dist(alvo.x, alvo.y, ex, ey)),
        p = Math.min(D, 11),
        s = livrePerto(ex + ((alvo.x - ex) / D) * p, ey + ((alvo.y - ey) / D) * p, 3, 0);
      if (!s) continue;
      if (e.zed) {
        e.state = "search";
        e.lastX = s[0];
        e.lastY = s[1];
        e.seenT = 0;
      } else {
        e.state = "raid";
        e.tx = s[0];
        e.ty = s[1];
      }
    }
  }
  // chegou à base: vira o cerco que o jogo já sabe resolver, de longe ou de perto
  function cerco(h) {
    if (!BASE || BASE.attack || SIEGE || h.n < 3) return false;
    const bx = BASE.x / T,
      by = BASE.y / T;
    if (!h.d || dist(h.d.x, h.d.y, bx, by) > 22 || dist(h.x, h.y, bx, by) > 40) return false;
    if (h.viva && dist(h.x, h.y, ptx(), pty()) < 34) return false; // já está em combate com o jogador
    baixar(h);
    BASE.attack = { kind: zumbis() ? "horde" : "raiders", n: Math.min(24, h.n), day, hour: Math.min(23.95, time + 0.05), warned: true, dir: Math.atan2(h.y - by, h.x - bx) };
    DIR.hordas.splice(DIR.hordas.indexOf(h), 1);
    return true;
  }

  // ---------- som ----------
  let avisoSom = -1e9;
  function som(x, y, raio) {
    if (!vivo()) return;
    const tx = x / T,
      ty = y / T,
      alcance = (raio / T) * 5;
    if (alcance < 45) return;
    let veio = null;
    for (const h of DIR.hordas) {
      const D = dist(h.x, h.y, tx, ty);
      if (D > alcance || D < 14 || (h.d && h.d.motivo === "som" && dist(h.d.x, h.d.y, tx, ty) < 25)) continue;
      if (Math.random() > 1.15 - D / alcance) continue;
      destino(h, tx, ty, "som");
      if (!veio || D < dist(veio.x, veio.y, tx, ty)) veio = h;
    }
    if (veio && dist(tx, ty, ptx(), pty()) < 40 && performance.now() - avisoSom > 45000) {
      avisoSom = performance.now();
      ver(veio);
      toast(zumbis() ? `The noise carries. A horde turns this way from the ${rumo(veio.x, veio.y)}.` : `Someone heard that. A gang is heading here from the ${rumo(veio.x, veio.y)}.`);
      tip("horde60", "Hordes roam the island and follow noise: gunshots, engines, generators and bells. Stay quiet, or use noise to pull them away from where you want to go.");
    }
    return veio;
  }
  function sino(q, manual) {
    const alcance = manual ? 170 : 95;
    let k = 0;
    for (const h of DIR.hordas)
      if (dist(h.x, h.y, q.dx, q.dy) < alcance) {
        destino(h, q.dx, q.dy + 4, "sino", q.city);
        k++;
      }
    return k;
  }
  function ver(h) {
    h.vis = { x: Math.round(h.x), y: Math.round(h.y), h: agora() };
  }

  // ---------- casos do Diretor ----------
  const LOOTS = [["beans", 5], ["water", 5], ["bandage", 4], ["pills", 3], ["ammo", 5], ["shells", 4], ["gascan", 2], ["mre", 3], ["firstaid", 2], ["repair_kit", 2], ["antibiotics", 2], ["planks", 2], ["scrap", 3], ["batteries", 2]].filter((r) => ITEMS[r[0]]);
  LOOT.comboio60 = { rolls: 4, chance: 0.95, table: LOOTS };
  OBJ_NAMES.hccrate = OBJ_NAMES.hccrate || "Crate";
  function marcar(c, label) {
    markers = markers.filter((m) => !m.caso60);
    markers.push({ x: c.x * T, y: c.y * T, home: false, caso60: true, label });
  }
  function encerrar() {
    const c = DIR.caso;
    if (!c) return;
    for (const o of c.objs || []) if (objs.includes(o)) removeObj(o);
    markers = markers.filter((m) => !m.caso60);
    raiders.forEach((r) => {
      if (r.caso60) {
        r.keep = false;
        r.caso60 = false;
      }
    });
    DIR.caso = null;
    DIR.prox = agora() + rnd(10, 22) * ({ casual: 1.4, normal: 1, survivor: 0.8 }[gameDiff] || 1);
  }
  function lugarLivre(min, max, teste) {
    for (let a = 0; a < 300; a++) {
      const g = Math.random() * 6.283,
        d = rnd(min, max),
        x = Math.round(ptx() + Math.cos(g) * d),
        y = Math.round(pty() + Math.sin(g) * d);
      if (inB(x, y) && teste(x, y)) return [x, y];
    }
    return null;
  }
  const CASOS = {
    migra() {
      const h = DIR.hordas.filter((h) => !h.viva && dist(h.x, h.y, ptx(), pty()) > 90).sort((a, b) => dist(a.x, a.y, ptx(), pty()) - dist(b.x, b.y, ptx(), pty()))[0];
      if (!h) return false;
      destino(h, ptx() + rnd(-12, 12), pty() + rnd(-12, 12), "migra", regionAt(player.x, player.y)?.name || "");
      ver(h);
      toast(zumbis() ? `Birds scatter to the ${rumo(h.x, h.y)}. Something big is moving this way.` : `Engines to the ${rumo(h.x, h.y)}. A gang is on the move, and it's coming here.`);
      DIR.prox = agora() + rnd(12, 22);
      return true;
    },
    tempestade() {
      if (weather.kind === "storm" || weather.kind === "snow") return false;
      Object.assign(weather, { kind: "storm", int: 0.95, hours: rnd(4, 7) });
      toast("The sky turns black. A storm is coming in. Find shelter and keep dry.");
      DIR.prox = agora() + rnd(9, 16);
      return true;
    },
    radio() {
      const L = buildings.filter((b) => {
        if (!b || !b.doors.length || b.parish04 || b.safe || b.bunker || b.t === "precinct") return false;
        const d = dist(b.x, b.y, ptx(), pty());
        return d > 60 && d < 170 && b.w * b.h < 260;
      });
      if (!L.length) return false;
      const b = rpick(L),
        cilada = Math.random() < 0.22;
      DIR.caso = { t: "radio", x: b.x + b.w / 2, y: b.y + b.h / 2, b: b.id, cilada, fim: agora() + 14, aberto: false };
      marcar(DIR.caso, "Distress call");
      toast(
        cilada
          ? `Radio: "Survivors, ${rumo(b.x, b.y)} of you. Plenty of supplies. Come alone." The voice is calm.`
          : `Radio, broken by static: "...they're at the door... please, anyone..." It comes from the ${rumo(b.x, b.y)}.`,
      );
      tip("radio60", "A distress call is marked on your map (M). You have a little over half a day. It may be a survivor who joins you, or a trap.");
      return true;
    },
    comboio() {
      const p = lugarLivre(70, 190, (x, y) => hcSiteOk(x, y) && regionId[idx(x, y)] === 255);
      if (!p) return false;
      DIR.caso = { t: "comboio", x: p[0], y: p[1], fim: agora() + 26, aberto: false, tomadas: [] };
      montar(DIR.caso);
      marcar(DIR.caso, "Ambushed convoy");
      toast(`Shots and a long horn to the ${rumo(...p)}, then nothing. A convoy didn't make it.`);
      return true;
    },
    igreja() {
      const L = parishes04.filter((q) => {
        const d = dist(q.dx, q.dy, ptx(), pty());
        return d > 40 && d < 420 && !DIR.caidas[q.b.id] && q.people.some((n) => n.index04 < 2 && !n.dead);
      });
      const op = [];
      for (const q of L) for (const h of DIR.hordas) if (!h.viva && h.n >= 5) {
        const D = dist(h.x, h.y, q.dx, q.dy);
        if (D < 360) op.push([q, h, D]);
      }
      if (!op.length) return false;
      const [q, h, D] = rpick(op);
      destino(h, q.dx, q.dy + 5, "igreja", q.city);
      const chega = agora() + D / VEL();
      DIR.caso = { t: "igreja", x: q.dx, y: q.dy, b: q.b.id, h: h.id, n0: h.n, chega, fim: chega + 14, titulo: q.title, cidade: q.city };
      marcar(DIR.caso, `${q.title} needs help`);
      ver(h);
      toast(`The bells of ${q.title} ring out of hour. ${zumbis() ? "A horde" : "A gang"} is closing in on ${q.city}.`);
      tip("igreja60", "A parish is about to be attacked. Reach it, help the priests, and thin out the attackers. If no one comes, the church can fall.");
      return true;
    },
  };
  function montar(c) {
    c.objs = [];
    for (const [k, [dx, dy]] of [[0, 0], [2, 1], [4, 0]].entries()) {
      const x = c.x + dx,
        y = c.y + dy;
      if (!inB(x, y) || objGrid[idx(x, y)] || !walk[idx(x, y)]) continue;
      const o = addObj({ type: "hccrate", x, y, solid: true, container: "comboio60", hc: true });
      if (c.tomadas[k]) {
        o.searched = true;
        o.sday = day;
      }
      refreshWalk(x, y);
      c.objs[k] = o;
    }
  }
  function atacantes(c, n, estado) {
    for (let i = 0; i < n; i++) {
      const s = openSpot(c.x * T, c.y * T + (estado === "guard" ? 0 : 6 * T), estado === "guard" ? 7 : 11);
      if (!s) continue;
      let r;
      if (zumbis() && estado !== "guard") {
        r = spawnZed(s[0], s[1], { keep: true, state: "search", tx: c.x * T, ty: c.y * T }) || raiders[raiders.length - 1];
      } else {
        r = raiderAt(s[0], s[1], { state: "guard", weapon: rpick(["pistol", "shotgun", "sks", "bat", "revolver", "machete"]) });
        r.ammo = 40;
      }
      r.caso60 = true;
    }
  }
  function bencao(titulo) {
    player.health = Math.min(player.maxHealth, player.health + 30);
    for (const k in player.bleed) player.bleed[k] = 0;
    if (BASE) BASE.morale = Math.min(100, BASE.morale + 10);
    toast(`${titulo} still stands. The priest gives you his blessing.${BASE ? " Word reaches your people, and it lifts them." : ""}`);
  }
  function casoTick() {
    const c = DIR.caso;
    if (!c) return;
    const d = dist(c.x, c.y, ptx(), pty()),
      H = agora();
    if (c.t === "radio") {
      if (!c.aberto && d < 42 && !bolso()) {
        c.aberto = true;
        if (!c.cilada) {
          const s = openSpot(c.x * T, c.y * T, 3) || [c.x * T, c.y * T];
          spawnLoner(...s);
          const n = npcs[npcs.length - 1];
          Object.assign(n, { recruitable: false, caso60: true, hp: 75, max: 75, weapon: "pistol", tx: s[0], ty: s[1] });
          c.npc = n.id;
        }
        atacantes(c, Math.round(rnd(4, 6) * ({ casual: 0.8, normal: 1, survivor: 1.3 }[gameDiff] || 1)), c.cilada ? "guard" : "ataque");
        if (c.cilada && d < 30) toast("Too quiet. It's a trap.");
        else if (!c.cilada) toast("You hear someone holding a door shut.");
      } else if (c.aberto) {
        const n = c.npc && npcs.find((v) => v.id === c.npc),
          resta = raiders.some((r) => r.caso60);
        if (c.npc && (!n || n.dead)) {
          toast("You were too late. The radio stays silent.");
          return encerrar();
        }
        if (!resta && d < 60) {
          if (n) {
            n.caso60 = false;
            n.salvo60 = n.recruitable = true;
            n.temp = false;
            toast(`${n.name} is alive because of you. Go and talk to them.`);
          } else toast("The trap is broken. They won't fool anyone else.");
          DIR.pressao = Math.min(100, DIR.pressao + 15);
          return encerrar();
        }
        if (d > 95) {
          if (n) npcs.splice(npcs.indexOf(n), 1);
          toast("You leave the call behind.");
          return encerrar();
        }
      }
      if (H > c.fim && d > 42) {
        toast("The distress call goes quiet.");
        encerrar();
      }
    } else if (c.t === "comboio") {
      if (!c.aberto && d < 55 && !bolso()) {
        c.aberto = true;
        atacantes(c, Math.round(rnd(3, 5)), "guard");
        if (zumbis()) atacantes(c, 3, "ataque");
      }
      c.tomadas = [0, 1, 2].map((k) => !!c.objs?.[k]?.searched);
      if (H > c.fim && d > 60) encerrar();
      else if (c.tomadas.every((v, k) => v || !c.objs?.[k]) && d > 30) encerrar();
    } else if (c.t === "igreja") {
      const h = DIR.hordas.find((v) => v.id === c.h),
        q = parishes04.find((v) => v.b.id === c.b);
      if (d < 45) c.ajudou = true;
      if (!h || h.n <= c.n0 * 0.35) {
        if (c.ajudou) bencao(c.titulo);
        else toast(`${c.titulo} held on without you.`);
        DIR.pressao = Math.min(100, DIR.pressao + 20);
        return encerrar();
      }
      if (H > c.chega && !h.viva && !h.d) h.ate = Math.max(h.ate || 0, c.fim);
      if (H > c.fim) {
        if (d < 45) {
          bencao(c.titulo);
          return encerrar();
        }
        DIR.caidas[c.b] = H + 96;
        for (const n of q.people) if (!n.dead) Object.assign(n, { dead: true, alive: false, deadDay: day });
        toast(`The bells of ${c.titulo} have stopped. ${c.cidade} has lost its church.`);
        h.ate = H + rnd(3, 10);
        encerrar();
      }
    }
  }
  function igrejasTick() {
    for (const id in DIR.caidas) {
      const q = parishes04.find((v) => v.b.id === +id);
      if (!q || agora() > DIR.caidas[id]) {
        delete DIR.caidas[id];
        if (q) {
          for (const n of q.people) n.deadDay = day - 3; // o jogo traz os novos padres no dia seguinte
          toast(`Someone has lit the candles at ${q.title} again.`);
        }
      } else for (const n of q.people) if (n.dead) n.deadDay = day;
    }
  }
  function escolher() {
    const op = [["migra", zumbis() ? 3 : 2], ["radio", 4], ["comboio", 3], ["igreja", 3], ["tempestade", 1.5]].filter((q) => q[0] !== DIR.ultimo);
    while (op.length) {
      let k = Math.random() * op.reduce((s, q) => s + q[1], 0);
      const i = Math.max(0, op.findIndex((q) => (k -= q[1]) <= 0)),
        t = op[i][0];
      if (CASOS[t]()) {
        DIR.ultimo = t;
        return t;
      }
      op.splice(i, 1);
    }
    DIR.prox = agora() + 4;
    return null;
  }

  // ---------- relógio ----------
  let acc = 0,
    vidaAntes = null,
    sinoDia = -1;
  function tick(dt) {
    if (!vivo()) return;
    if (vidaAntes !== null && player.health < vidaAntes) DIR.pressao = Math.min(100, DIR.pressao + (vidaAntes - player.health) * 1.1);
    vidaAntes = player.health;
    acc += dt;
    if (acc < 0.5) return;
    acc = 0;
    if (DIR.h === null) {
      // primeira batida: a partida só acerta o relógio depois de criar o mundo
      DIR.h = agora();
      DIR.prox = DIR.h + 14;
      DIR.reforma = DIR.h + 72;
      for (const h of DIR.hordas) if (h.ate !== null) h.ate = DIR.h + rnd(4, 30);
    }
    const dh = Math.max(0, agora() - DIR.h);
    DIR.h = agora();
    DIR.pressao = Math.max(0, DIR.pressao - 9 * dh);
    if (typeof sunday04 === "function" && zumbis() && sunday04() && time >= 18 && time < 19 && sinoDia !== day) {
      sinoDia = day;
      let k = 0;
      for (const q of parishes04) if (!DIR.caidas[q.b.id]) {
        const v = sino(q, false);
        if (dist(q.dx, q.dy, ptx(), pty()) < 60) k += v;
      }
      if (k) toast("The bell calls the faithful to Mass. It also carries to the dead.");
    }
    const fora = !bolso();
    for (const h of DIR.hordas.slice()) {
      const d = dist(h.x, h.y, ptx(), pty());
      if (h.viva && (d > LONGE || !fora || dh > 1)) baixar(h);
      let virou = false;
      if (!h.viva)
        for (let r = dh; r > 0 && !virou; r -= 1) {
          andar(h, Math.min(1, r));
          virou = cerco(h);
        }
      if (virou || cerco(h)) continue;
      if (!h.viva && fora && dist(h.x, h.y, ptx(), pty()) < PERTO) {
        erguer(h);
        if (!h.vis || agora() - h.vis.h > 6) toast(zumbis() ? `A horde. ${h.n > 15 ? "A big one, t" : "T"}o the ${rumo(h.x, h.y)}.` : `A gang on the road, to the ${rumo(h.x, h.y)}.`);
      }
      if (h.viva) {
        if (corpos(h).length < Math.min(h.n, MAXVIVOS)) erguer(h);
        conduzir(h);
        ver(h);
      }
    }
    if (agora() > DIR.reforma) {
      DIR.reforma = agora() + 72;
      if (DIR.hordas.length < (zumbis() ? 7 : 4)) DIR.hordas.push(formar());
      for (const h of DIR.hordas) if (!h.viva) h.n = Math.min(zumbis() ? 42 : 12, h.n + (zumbis() ? 2 : 1));
    }
    igrejasTick();
    casoTick();
    if (!DIR.caso && agora() >= DIR.prox && DIR.pressao < 40 && !SIEGE && !RAID && fora) escolher();
  }

  // ---------- ligações com o jogo ----------
  const _tick = lifeTick;
  lifeTick = function (dt) {
    _tick(dt);
    tick(dt);
  };
  const _kill = killRaider;
  killRaider = function (r, ang) {
    if (DIR && r.horda && raiders.includes(r)) {
      const h = DIR.hordas.find((v) => v.id === r.horda);
      if (h && --h.n <= 0) {
        DIR.hordas.splice(DIR.hordas.indexOf(h), 1);
        toast(zumbis() ? "The last of the horde falls. The road is quiet again." : "The gang is finished.");
      }
    }
    if (DIR && dist(r.x, r.y, player.x, player.y) < 25 * T) DIR.pressao = Math.min(100, DIR.pressao + 3);
    r.caso60 = false;
    return _kill(r, ang);
  };
  const _alerta = alertRaiders;
  alertRaiders = function (x, y, raio) {
    _alerta(x, y, raio);
    som(x, y, raio);
  };
  const _ser = serialize;
  serialize = function () {
    const s = _ser();
    if (DIR && !lab06) {
      const { caso, ...R } = DIR;
      s.dir60 = JSON.parse(JSON.stringify({ ...R, hordas: R.hordas.map((h) => ({ ...h, x: +h.x.toFixed(1), y: +h.y.toFixed(1), viva: false })), caso: caso ? { ...caso, objs: undefined, npc: undefined, aberto: false } : null }));
    }
    return s;
  };
  const _apl = applySave;
  applySave = function (s) {
    DIR = null;
    _apl(s);
    vidaAntes = null;
    markers = markers.filter((m) => !m.caso60);
    if (lab06) return;
    if (!s.dir60) return novo();
    DIR = JSON.parse(JSON.stringify(s.dir60));
    if (DIR.caso) {
      if (DIR.caso.t === "comboio") montar(DIR.caso);
      marcar(DIR.caso, { radio: "Distress call", comboio: "Ambushed convoy", igreja: `${DIR.caso.titulo} needs help` }[DIR.caso.t]);
    }
  };
  const _ini = startGame;
  startGame = function () {
    DIR = null;
    _ini();
    vidaAntes = null;
    if (!lab06 && player) novo();
  };
  document.getElementById("btn-start").onclick = () => startGame();

  // notícias da estrada: comerciantes e padres dizem onde viram hordas
  function noticias(n) {
    const L = DIR.hordas.filter((h) => dist(h.x, h.y, ptx(), pty()) < 260);
    L.forEach(ver);
    openActions(n.name, [
      [L.length ? L.map((h) => `${h.n > 18 ? "A big one" : "A small one"}, ${rumo(h.x, h.y)}${h.lugar ? `, near ${h.lugar}` : ""}${h.d ? ", moving" : ""}`).join(". ") + ". I marked them on your map." : "Quiet roads, for now. Don't trust it.", null],
      ["Close", () => {}],
    ]);
  }
  const _talk = talkTo;
  talkTo = function (n) {
    if (!DIR || lab06 || !n || n.state === "hostile") return _talk(n);
    if (n.salvo60)
      return openActions(n.name, [
        ['"You came. Nobody comes any more."', null],
        ["Come with me", () => {
          Object.assign(n, { salvo60: false, role: "member", state: "follow", temp: false, max: 80, hp: Math.max(n.hp, 60) });
          toast(`${n.name} joins your community.`);
        }],
        ["Stay safe out there", () => {
          Object.assign(n, { salvo60: false, recruitable: true });
          if (BASE) BASE.morale = Math.min(100, BASE.morale + 4);
          noticias(n);
        }],
      ]);
    const padre = n.parish04 && n.index04 < 2;
    if (!padre && n.role !== "trader") return _talk(n);
    const oa = openActions;
    openActions = function (t, A) {
      openActions = oa;
      const extra = [["Any news of the roads?", () => noticias(n)]];
      if (padre) {
        const q = parishes04.find((v) => v.b.id === n.parish04);
        extra.push([
          agora() < DIR.sino ? "Ring the bell (the ropes need rest)" : zumbis() ? "Ring the bell (draws every horde nearby here)" : "Ring the bell",
          agora() < DIR.sino ? null : () => {
            DIR.sino = agora() + 12;
            bells04();
            const k = sino(q, true);
            toast(k ? `The bell of ${q.title} rolls over the fields. ${k} ${k > 1 ? "groups turn" : "group turns"} toward it.` : `The bell of ${q.title} rolls over the fields. Nothing answers.`);
          },
        ]);
        if (typeof legado60 !== "undefined") extra.push(...legado60.oracao());
      }
      oa(t, A.concat(extra));
    };
    try {
      _talk(n);
    } finally {
      openActions = oa;
    }
  };
  // mapa: última posição conhecida de cada horda
  const _rot = drawMilitaryLabels;
  drawMilitaryLabels = function (g, ox, oy, s) {
    _rot(g, ox, oy, s);
    if (!DIR) return;
    g.save();
    g.font = `${Math.round(11 * dpr)}px 'Pixelify Sans', monospace`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (const h of DIR.hordas) {
      if (!h.vis) continue;
      const v = agora() - h.vis.h;
      if (v > 36) continue;
      const txt = `☠ ${zumbis() ? "Horde" : "Gang"}${v < 1 ? "" : ` · ${Math.round(v)}h ago`}`,
        w = g.measureText(txt).width + 8 * dpr,
        [x, y] = mapSpot59(ox + h.vis.x * s, oy + h.vis.y * s, w, 16 * dpr);
      g.globalAlpha = v < 12 ? 1 : 0.65;
      g.fillStyle = "rgba(60,10,8,.88)";
      g.fillRect(x - w / 2, y - 8 * dpr, w, 16 * dpr);
      g.fillStyle = "#ffb09a";
      g.fillText(txt, x, y);
    }
    g.restore();
  };
  return { tick, som, sino, escolher, casos: CASOS, novo, casoTick, corpos, encerrar, ver };
})();
