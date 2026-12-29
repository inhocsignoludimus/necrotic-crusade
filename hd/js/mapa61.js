"use strict";
// Cedar 61 · Mapa de papel. Sem mapa, o jogador só tem um caderno onde rabisca por onde passou.
// Com o mapa rodoviário na bolsa, a ilha inteira aparece impressa; o que ele descobre vai anotado à mão.
const mapa61 = (() => {
  const C = 16;
  let VIU = { cel: null, lug: [], antigo: false, buscas: 0 },
    papel = null,
    lapis = null,
    visto = null,
    vistoN = -1,
    mundo = null,
    nCel = 0;
  const cols = () => Math.ceil(W / C),
    lins = () => Math.ceil(H / C),
    novo = () => ({ cel: new Uint8Array(cols() * lins()), lug: [], antigo: false, buscas: 0 }),
    temMapa = () => lab06 || VIU.antigo || hasItem("roadmap");

  // ---------- o item ----------
  ITEMS.roadmap = {
    name: "Island Road Map",
    stack: 1,
    value: 60,
    use: () => {
      setTimeout(() => toggleMap(true), 0);
      return { msg: "You unfold the map.", consume: false };
    },
  };
  {
    const c = document.createElement("canvas");
    c.width = c.height = 16;
    const g = c.getContext("2d");
    for (const [x, y, w, h, k] of [[1, 3, 14, 11, "#6d5a3c"], [2, 3, 4, 10, "#e9dcb6"], [6, 4, 4, 10, "#cfbf94"], [10, 3, 4, 10, "#e9dcb6"], [3, 5, 2, 3, "#9db98a"], [7, 7, 2, 4, "#9db98a"], [11, 5, 2, 2, "#8fb3bd"], [3, 10, 11, 1, "#b4452f"], [5, 5, 1, 6, "#b4452f"], [11, 8, 2, 1, "#4a3c28"]]) {
      g.fillStyle = k;
      g.fillRect(x, y, w, h);
    }
    ICONS.roadmap = c.toDataURL();
  }
  LOOT.police.table.push(["roadmap", 1]);
  LOOT.booth.table.push(["roadmap", 3]);
  const _estoque = traderStock;
  traderStock = function (rr) {
    const st = _estoque(rr);
    st.push({ id: "roadmap", qty: 1 });
    return st;
  };
  // carro, posto, delegacia e escritório: a chance sobe a cada busca até achar
  const _fim = finishSearch;
  finishSearch = function (o) {
    const antes = o.searched;
    _fim(o);
    if (lab06 || antes || !o.searched || temMapa()) return;
    const b = buildings[bld[idx(o.x, o.y)]],
      bom = o.type === "car" || (b && ["gas", "police", "precinct", "station", "conv", "store", "office"].includes(b.t));
    VIU.buscas += bom ? 1 : 0.25;
    if (Math.random() > (bom ? 0.05 : 0.01) + VIU.buscas * 0.018) return;
    if (addItem("roadmap", 1)) return toast("There's a road map here, but your bag is full.");
    VIU.buscas = 0;
    toast("A folded road map of the island. Press M to open it.");
    tip("mapa61", "You found a road map. While it is in your bag, M shows the whole island: roads, towns and railways. What you discover is written on it by hand.");
  };

  // ---------- o que foi visto ----------
  function marcar(tx, ty, r) {
    const k = cols();
    for (let y = Math.max(0, ((ty - r) / C) | 0); y <= Math.min(lins() - 1, ((ty + r) / C) | 0); y++)
      for (let x = Math.max(0, ((tx - r) / C) | 0); x <= Math.min(k - 1, ((tx + r) / C) | 0); x++)
        if (!VIU.cel[y * k + x] && Math.hypot(x * C + 8 - tx, y * C + 8 - ty) < r + 6) {
          VIU.cel[y * k + x] = 1;
          nCel++;
        }
  }
  const visivel = (tx, ty) => !!VIU.cel && !!VIU.cel[((ty / C) | 0) * cols() + ((tx / C) | 0)];
  function lugares() {
    const L = [];
    const p = (id, x, y, txt, cor, r = 22) => L.push({ id, x, y, txt, cor, r });
    for (const q of parishes04) if (igreja61.conhece(q)) L.push({ id: "i" + q.b.id, x: q.dx, y: q.dy, igreja: q.title, caida: luz61.caida(q), sempre: true });
    for (const S of SAFE) if (!S.trader.dead) p("s" + S.b.id, S.b.x + S.b.w / 2, S.b.y + S.b.h, "trader", "#3d5a35");
    if (BM && bmKnown) L.push({ id: "bm", x: BM.b.x + BM.b.w / 2, y: BM.b.y + BM.b.h / 2, txt: "$ black market", cor: "#5b3b78", sempre: true });
    for (const b of milBases) p("m" + b.name, b.x0 + b.w / 2, b.y0 + b.h / 2, `${b.name}${baseAlive(b.name) ? " — guarded!" : ""}`, "#8d2a1e", 60);
    for (const S of FAC_SITES) {
      const r = regions[S.ri];
      if (r) p("f" + S.name, r.x + r.w / 2, r.y + r.h + 6, S.camps.some((c) => c.left !== 0) ? `${S.fac} ☠` : `${S.fac}, broken`, FAC.member === S.fac ? "#3d5a35" : "#8d2a1e", 60);
    }
    for (const B of BUNKERS) p("b" + B.x + "," + B.y, B.x, B.y, "hatch", "#4a4438", 12);
    for (const e of typeof ENVOYS !== "undefined" ? ENVOYS : []) if (!e.dead) p("e" + e.fac, e.hx / T, e.hy / T, "envoy", "#4a4438", 14);
    return L;
  }
  let acc = 0;
  const _tick = lifeTick;
  lifeTick = function (dt) {
    _tick(dt);
    if ((acc += dt) < 0.5 || lab06 || !VIU.cel) return;
    acc = 0;
    const L = typeof levelAt === "function" ? levelAt(player.x, player.y) : null;
    if (!L && typeof inPocket === "function" && inPocket(player.x, player.y)) return;
    const x = L ? L.b.x : player.x / T,
      y = L ? L.b.y : player.y / T;
    marcar(x, y, driving && driving.flying ? 46 : 24);
    for (const l of lugares()) if (!l.sempre && !VIU.lug.includes(l.id) && Math.hypot(l.x - x, l.y - y) < l.r) VIU.lug.push(l.id);
  };

  // ---------- desenho das folhas (uma vez por mundo) ----------
  const agua = (t) => t === TL.SEA || t === TL.WATER;
  function folhas() {
    if (mundo === map && papel) return;
    mundo = map;
    vistoN = -1;
    const nova = () => {
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      return c;
    };
    papel = nova();
    lapis = nova();
    const g = papel.getContext("2d"),
      k = lapis.getContext("2d"),
      I = g.createImageData(W, H),
      J = k.createImageData(W, H),
      d = I.data,
      e = J.data,
      tipo = new Uint8Array(N);
    // 0 terra 1 mar 2 mata 3 rua 4 estrada 5 trilho 6 prédio 7 rocha 8 lavoura 9 terra batida
    for (let i = 0; i < N; i++) {
      const t = map[i];
      tipo[i] = bld[i] >= 0 ? 6 : agua(t) ? 1 : t === TL.RAIL ? 5 : t === TL.ASPH ? (regionId[i] === 255 ? 4 : 3) : t === TL.ROCK ? 7 : t === TL.SCREE ? 7 : t === TL.FOREST ? 2 : t === TL.FIELD ? 8 : t === TL.DIRT ? 9 : t === TL.WALK || t === TL.CONC ? 3 : 0;
    }
    if (typeof POCKET !== "undefined") for (let y = Math.max(0, POCKET.y0 - 6); y < H; y++) for (let x = 0; x < W; x++) if (tipo[y * W + x] !== 1) tipo[y * W + x] = 1;
    // distância da costa no mar, para as linhas de água
    const D = new Uint8Array(N);
    let f = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (tipo[i] === 1 && (tipo[i - 1] !== 1 || tipo[i + 1] !== 1 || tipo[i - W] !== 1 || tipo[i + W] !== 1)) {
        D[i] = 1;
        f.push(i);
      }
    }
    for (let n = 2; n < 22; n++) {
      const h = [];
      for (const i of f) for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < N && tipo[j] === 1 && !D[j]) {
        D[j] = n;
        h.push(j);
      }
      f = h;
    }
    const COR = [[231, 219, 184], [176, 199, 196], [201, 206, 158], [247, 239, 214], [186, 74, 48], [92, 76, 60], [168, 142, 112], [207, 190, 158], [222, 205, 148], [212, 192, 150]];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x,
          q = i * 4,
          t = tipo[i],
          r = th(x, y, 61) - 0.5,
          borda = (v) => (x > 0 && tipo[i - 1] !== v) || (x < W - 1 && tipo[i + 1] !== v) || (y > 0 && tipo[i - W] !== v) || (y < H - 1 && tipo[i + W] !== v);
        let c = COR[t],
          m = 1 + r * 0.05;
        if (t === 1) {
          if (D[i] === 1) c = [74, 96, 98];
          else if (D[i] === 6 || D[i] === 13 || D[i] === 21) c = [146, 174, 173];
        } else if (t === 2) {
          const a = (x + (((y / 5) | 0) % 2) * 3) % 6,
            b = y % 5;
          if ((a < 3 && b === 1) || (a === 1 && b === 0)) c = [140, 156, 104];
        } else if (t === 4 || t === 5) {
          if (borda(t)) m *= 0.74;
          if (t === 5 && (x + y) % 6 < 2) c = [236, 226, 196];
        } else if (t === 6) {
          if (borda(6)) c = [98, 78, 58];
        } else if (t === 7) {
          const v = HGT ? HGT[i] - (y > 1 && x > 1 ? HGT[i - W - 1] : HGT[i]) : 0;
          m *= Math.max(0.7, Math.min(1.16, 1 - v * 0.03));
          if (HGT && HGT[i] > 210) c = [240, 234, 218];
          else if (HGT && HGT[i] % 28 < 2) c = [152, 124, 92];
        } else if (t === 8 && y % 4 === 0) c = [196, 176, 118];
        else if (t === 3 && borda(3) && tipo[i] === 3) m *= 0.9;
        d[q] = c[0] * m;
        d[q + 1] = c[1] * m;
        d[q + 2] = c[2] * m;
        d[q + 3] = 255;
        // lápis: contornos falhados
        let a = 0;
        const falha = th(x >> 1, y >> 1, 77);
        if (t === 1) a = D[i] === 1 ? 210 : D[i] === 4 && falha > 0.4 ? 70 : 0;
        else if (t === 6) a = borda(6) ? 200 : (x + y) % 5 === 0 ? 70 : 0;
        else if (t === 3 || t === 4) a = borda(t) && falha > 0.12 ? (t === 4 ? 210 : 140) : 0;
        else if (t === 5) a = (x + y) % 5 < 2 ? 190 : 0;
        else if (t === 2) a = falha > 0.72 && (x * 3 + y) % 7 < 2 ? 130 : 0;
        else if (t === 7) a = (x - y + 9999) % 6 === 0 && falha > 0.3 ? 130 : 0;
        if (a) {
          e[q] = 62;
          e[q + 1] = 58;
          e[q + 2] = 60;
          e[q + 3] = a * (0.8 + r * 0.4);
        }
      }
    g.putImageData(I, 0, 0);
    k.putImageData(J, 0, 0);
  }
  function rabisco() {
    folhas();
    if (vistoN === nCel && visto) return;
    if (!visto || visto.width !== W || visto.height !== H) {
      visto = document.createElement("canvas");
      visto.width = W;
      visto.height = H;
    }
    const g = visto.getContext("2d"),
      k = cols();
    g.clearRect(0, 0, W, H);
    for (let y = 0; y < lins(); y++)
      for (let x = 0; x < k; x++) {
        if (!VIU.cel[y * k + x]) continue;
        const v = (a, b) => x + a >= 0 && x + a < k && y + b >= 0 && y + b < lins() && VIU.cel[(y + b) * k + x + a];
        if (v(-1, 0) && v(1, 0) && v(0, -1) && v(0, 1)) g.drawImage(lapis, x * C, y * C, C, C, x * C, y * C, C, C);
        else
          for (let j = 0; j < C; j += 4)
            for (let i = 0; i < C; i += 4) {
              const m = Math.min(v(-1, 0) ? 9 : i, v(1, 0) ? 9 : 12 - i, v(0, -1) ? 9 : j, v(0, 1) ? 9 : 12 - j);
              if (m > 6 || th(x * 4 + i / 4, y * 4 + j / 4, 78) * 9 < m + 1) g.drawImage(lapis, x * C + i, y * C + j, 4, 4, x * C + i, y * C + j, 4, 4);
            }
      }
    vistoN = nCel;
  }

  // ---------- a mesa ----------
  let grao = null;
  function textura(g) {
    if (!grao) {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const p = c.getContext("2d");
      for (let i = 0; i < 1500; i++) {
        p.fillStyle = i % 3 ? "rgba(96,70,34,.05)" : "rgba(255,250,230,.08)";
        p.fillRect(th(i, 1, 9) * 128, th(i, 2, 9) * 128, 1 + th(i, 3, 9) * 3, 1);
      }
      grao = g.createPattern(c, "repeat");
    }
    return grao;
  }
  const MAO = (n) => `${Math.round(n * dpr)}px "Caveat", "Segoe Print", cursive`,
    TIPO = (n) => `${Math.round(n * dpr)}px "Special Elite", "Courier New", serif`;
  function mancha(g, x, y, r) {
    g.strokeStyle = "rgba(110,72,30,.16)";
    g.lineWidth = r * 0.09;
    g.beginPath();
    g.arc(x, y, r, 0.3, 5.9);
    g.stroke();
    g.lineWidth = r * 0.03;
    g.beginPath();
    g.arc(x + r * 0.02, y, r * 0.92, 1, 6.6);
    g.stroke();
  }
  function circulo(g, x, y, r, cor, w) {
    g.strokeStyle = cor;
    g.lineWidth = w;
    g.beginPath();
    for (let a = 0; a <= 7; a += 0.25) {
      const k = r * (1 + 0.07 * Math.sin(a * 2.3 + 1) + 0.02 * a);
      g.lineTo(x + Math.cos(a - 1.2) * k, y + Math.sin(a - 1.2) * k * 0.92);
    }
    g.stroke();
  }
  function desenhar() {
    const cw = Math.floor(innerWidth * dpr),
      chh = Math.floor(innerHeight * dpr),
      tem = temMapa(),
      g = mctx;
    if (mapCv.width !== cw || mapCv.height !== chh) {
      mapCv.width = cw;
      mapCv.height = chh;
    }
    if (tem) folhas();
    else rabisco();
    if (!mapCam) {
      if (!tem && mapZoom === 0) mapZoom = 1;
      else if (tem && !mapa61.usou) mapZoom = 0;
      mapa61.usou = tem;
      mapCam = mapPreset(cw, chh);
      if (!tem) mapCam.s = Math.min(mapCam.s, 2.2 * dpr);
    }
    mapClamp(cw, chh);
    const s = mapCam.s,
      ox = cw / 2 - mapCam.cx * s,
      oy = chh / 2 + 20 * dpr - mapCam.cy * s,
      X = (tx) => ox + tx * s,
      Y = (ty) => oy + ty * s,
      m = 46;
    // tampo de madeira
    g.fillStyle = "#1c140e";
    g.fillRect(0, 0, cw, chh);
    for (let y = 0; y < chh; y += 46 * dpr) {
      g.fillStyle = (y / (46 * dpr)) % 2 ? "#21180f" : "#241a12";
      g.fillRect(0, y, cw, 44 * dpr);
    }
    // folha
    const fx = X(-m),
      fy = Y(-m),
      fw = (W + 2 * m) * s,
      fh = (H + 2 * m) * s;
    g.save();
    g.shadowColor = "rgba(0,0,0,.7)";
    g.shadowBlur = 26 * dpr;
    g.shadowOffsetY = 8 * dpr;
    g.fillStyle = tem ? "#eadfbd" : "#ece5d2";
    g.fillRect(fx, fy, fw, fh);
    g.restore();
    g.save();
    g.beginPath();
    g.rect(fx, fy, fw, fh);
    g.clip();
    g.imageSmoothingEnabled = s < 1.6 * dpr;
    if (tem) {
      g.drawImage(papel, ox, oy, W * s, H * s);
      g.strokeStyle = "#5c4a32";
      g.lineWidth = 2 * dpr;
      g.strokeRect(ox, oy, W * s, H * s);
      g.lineWidth = dpr * 0.7;
      g.strokeRect(ox - 6 * dpr, oy - 6 * dpr, W * s + 12 * dpr, H * s + 12 * dpr);
      // quadrícula com letras e números, como nos mapas rodoviários
      g.strokeStyle = "rgba(70,60,44,.16)";
      g.fillStyle = "#5c4a32";
      g.font = TIPO(11);
      g.textAlign = "center";
      g.textBaseline = "middle";
      const Q = 256;
      for (let i = 0; i * Q < W; i++) {
        g.beginPath();
        g.moveTo(X(i * Q), oy);
        g.lineTo(X(i * Q), oy + H * s);
        g.stroke();
        for (const y of [oy - 15 * dpr, oy + H * s + 16 * dpr]) g.fillText("ABCDEFGH"[i], X(i * Q + Q / 2), y);
      }
      for (let i = 0; i * Q < H; i++) {
        g.beginPath();
        g.moveTo(ox, Y(i * Q));
        g.lineTo(ox + W * s, Y(i * Q));
        g.stroke();
        for (const x of [ox - 15 * dpr, ox + W * s + 15 * dpr]) if (Y(i * Q + Q / 2) < oy + H * s) g.fillText(i + 1, x, Y(i * Q + Q / 2));
      }
    } else {
      // caderno pautado
      g.strokeStyle = "rgba(92,126,160,.28)";
      g.lineWidth = dpr;
      const p = 22 * Math.max(1, s / 2);
      g.beginPath();
      for (let y = fy + p; y < fy + fh; y += p) if (y > -p && y < chh + p) {
        g.moveTo(Math.max(0, fx), y);
        g.lineTo(Math.min(cw, fx + fw), y);
      }
      g.stroke();
      g.drawImage(visto, ox, oy, W * s, H * s);
    }
    g.fillStyle = textura(g);
    g.fillRect(Math.max(0, fx), Math.max(0, fy), Math.min(cw, fw), Math.min(chh, fh));
    // dobras e marcas de uso
    if (tem) {
      for (const k of [0.25, 0.5, 0.75]) {
        const x = fx + fw * k,
          a = g.createLinearGradient(x - 14 * dpr, 0, x + 14 * dpr, 0);
        a.addColorStop(0, "rgba(60,40,16,0)");
        a.addColorStop(0.46, "rgba(60,40,16,.17)");
        a.addColorStop(0.52, "rgba(255,248,224,.34)");
        a.addColorStop(1, "rgba(255,248,224,0)");
        g.fillStyle = a;
        g.fillRect(x - 14 * dpr, fy, 28 * dpr, fh);
      }
      for (const k of [0.34, 0.67]) {
        const y = fy + fh * k,
          a = g.createLinearGradient(0, y - 12 * dpr, 0, y + 12 * dpr);
        a.addColorStop(0, "rgba(60,40,16,0)");
        a.addColorStop(0.46, "rgba(60,40,16,.15)");
        a.addColorStop(0.52, "rgba(255,248,224,.3)");
        a.addColorStop(1, "rgba(255,248,224,0)");
        g.fillStyle = a;
        g.fillRect(fx, y - 12 * dpr, fw, 24 * dpr);
      }
      mancha(g, X(1560), Y(1180), 90 * s);
    }
    nomes(g, X, Y, s, tem);
    g.restore();
    mapView = { s, ox, oy };
    if (typeof blackridge52 !== "undefined" && BASE) blackridge52.drawGrid(g, ox, oy, s, dpr);
    if (typeof grid53 !== "undefined") grid53.drawMap(g, ox, oy, s, dpr);
    // quem lê
    const px = X(player.x / T),
      py = Y(player.y / T);
    circulo(g, px, py, 9 * dpr, "rgba(190,34,22,.9)", 2.2 * dpr);
    g.fillStyle = "rgba(190,34,22,.95)";
    g.beginPath();
    g.arc(px, py, 2.4 * dpr, 0, 7);
    g.fill();
  }
  function nomes(g, X, Y, s, tem) {
    g.textAlign = "center";
    g.textBaseline = "middle";
    mapTags59 = [];
    mapTags59.push([X(player.x / T), Y(player.y / T), 22 * dpr, 22 * dpr]);
    const texto = (x, y, t, fonte, h, cor, fundo) => {
      g.font = fonte;
      const w = g.measureText(t).width + 4 * dpr;
      [x, y] = mapSpot59(x, y, w, h * dpr);
      g.lineJoin = "round";
      g.lineWidth = 3.2 * dpr;
      g.strokeStyle = fundo;
      g.strokeText(t, x, y);
      g.fillStyle = cor;
      g.fillText(t, x, y);
      return [x, y];
    };
    const claro = tem ? "rgba(240,230,200,.82)" : "rgba(236,229,210,.9)";
    for (const r of regions) {
      const cx = r.x + r.w / 2,
        cy = r.y + r.h / 2,
        cid = r.kind === "city",
        vila = r.kind === "town";
      if (tem) texto(X(cx), Y(cy), cid ? r.name.toUpperCase() : r.name, cid ? `500 ${Math.round(16 * dpr)}px "Cinzel", serif` : TIPO(vila ? 12.5 : 10), cid ? 20 : 14, cid ? "#2c2117" : vila ? "#3c2f20" : "#7a6547", claro);
      else if (cid || vila) {
        let v = false;
        for (let y = r.y; y < r.y + r.h && !v; y += C) for (let x = r.x; x < r.x + r.w && !v; x += C) v = visivel(x, y);
        if (v) texto(X(cx), Y(cy), r.name, MAO(24), 24, "#3a3638", claro);
      }
    }
    if (tem) {
      for (const S of (SW && SW.stations) || []) texto(X(S.b.x + S.b.w / 2), Y(S.b.y + S.b.h / 2), s > 1.2 * dpr ? `▣ ${S.name}` : "▣", TIPO(10), 12, "#5c4c3c", claro);
      if (AIRFIELD) texto(X(AIRFIELD.cx), Y(AIRFIELD.cy), "✈ " + AIRFIELD.name, TIPO(10.5), 13, "#46535a", claro);
      if (typeof plant !== "undefined" && plant) texto(X(plant.cx), Y(plant.cy), "Black Rock Nuclear Station", TIPO(10.5), 13, "#7a5a14", claro);
      if (typeof blackridge50 !== "undefined" && blackridge50.site) texto(X(blackridge50.site.x + 24), Y(blackridge50.site.y + 33), "Blackridge Power", TIPO(10.5), 13, "#6a4a24", claro);
    }
    // anotações à mão
    for (const l of lugares()) {
      if (!l.sempre && !VIU.lug.includes(l.id)) continue;
      if (l.igreja) {
        const [x, y] = mapSpot59(X(l.x), Y(l.y), 16 * dpr, 20 * dpr);
        g.strokeStyle = l.caida ? "#6d6660" : "#20406e";
        g.lineWidth = 2.6 * dpr;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(x, y - 9 * dpr);
        g.lineTo(x + 0.6 * dpr, y + 8 * dpr);
        g.moveTo(x - 5.5 * dpr, y - 3.5 * dpr);
        g.lineTo(x + 6 * dpr, y - 4 * dpr);
        g.stroke();
        if (s > 0.9 * dpr) texto(x, y + 17 * dpr, l.igreja + (l.caida ? " (dark)" : ""), MAO(17), 17, l.caida ? "#6d6660" : "#20406e", claro);
      } else if (s > 0.75 * dpr || l.r > 30 || l.sempre) texto(X(l.x), Y(l.y), l.txt, MAO(s > 1.2 * dpr ? 17 : 15), 15, l.cor, claro);
      else circulo(g, X(l.x), Y(l.y), 4 * dpr, l.cor, 1.4 * dpr);
    }
    if (DIR)
      for (const h of DIR.hordas) {
        const v = h.vis && DIR.h - h.vis.h;
        if (!h.vis || v > 36) continue;
        g.globalAlpha = v < 12 ? 1 : 0.6;
        texto(X(h.vis.x), Y(h.vis.y), `☠ ${TDA ? "horde" : "gang"}${v < 1 ? "" : `, ${Math.round(v)}h ago`}`, MAO(18), 17, "#a3200f", claro);
        g.globalAlpha = 1;
      }
    for (const q of markers) {
      const x = X(q.x / T),
        y = Y(q.y / T),
        k = dpr;
      g.lineCap = "round";
      if (q.corpse) {
        g.strokeStyle = "#a3200f";
        g.lineWidth = 3 * k;
        g.beginPath();
        g.moveTo(x - 6 * k, y - 6 * k);
        g.lineTo(x + 6 * k, y + 5 * k);
        g.moveTo(x + 6 * k, y - 7 * k);
        g.lineTo(x - 5 * k, y + 6 * k);
        g.stroke();
      } else if (q.home) {
        g.strokeStyle = "#2f4f2a";
        g.lineWidth = 2.2 * k;
        g.beginPath();
        g.moveTo(x - 8 * k, y - 1 * k);
        g.lineTo(x, y - 9 * k);
        g.lineTo(x + 8 * k, y - 1 * k);
        g.moveTo(x - 5.5 * k, y - 2 * k);
        g.lineTo(x - 5 * k, y + 7 * k);
        g.lineTo(x + 5.5 * k, y + 6.6 * k);
        g.lineTo(x + 5.5 * k, y - 2 * k);
        g.stroke();
      } else circulo(g, x, y, 7 * k, "#20406e", 2 * k);
      mapTags59.push([x, y, 14 * k, 14 * k]);
      texto(x, y + 17 * dpr, q.label, MAO(17), 16, q.corpse ? "#a3200f" : q.home ? "#2f4f2a" : "#20406e", claro);
    }
    // cartucho, rosa dos ventos e escala, impressos na margem do mar
    if (tem) {
      g.save();
      const x = X(1452),
        y = Y(1392),
        e = Math.min(1.4, Math.max(0.55, s / dpr / 0.5)) * dpr;
      g.translate(x, y);
      g.fillStyle = "#4a3a26";
      g.font = `500 ${Math.round(15 * e)}px "Cinzel", serif`;
      g.fillText("THE ISLAND", 0, -14 * e);
      g.font = `${Math.round(9 * e)}px "Special Elite", serif`;
      g.fillText("ROAD & RAIL MAP · 6TH EDITION", 0, 2 * e);
      g.fillRect(-60 * e, 14 * e, 120 * e, 1.4 * e);
      for (let i = 0; i < 4; i++) if (i % 2) g.fillRect((-60 + 30 * i) * e, 11 * e, 30 * e, 4 * e);
      g.translate(120 * e, -4 * e);
      for (let i = 0; i < 4; i++) {
        g.rotate(Math.PI / 2);
        g.beginPath();
        g.moveTo(0, -20 * e);
        g.lineTo(3.5 * e, -4 * e);
        g.lineTo(0, 0);
        g.closePath();
        g.fill();
        g.globalAlpha = 0.45;
        g.beginPath();
        g.moveTo(0, -20 * e);
        g.lineTo(-3.5 * e, -4 * e);
        g.lineTo(0, 0);
        g.closePath();
        g.fill();
        g.globalAlpha = 1;
      }
      g.fillText("N", 0, -27 * e);
      g.restore();
    }
  }
  const titulo = document.querySelector("#map-ui > span");
  const _mapa = renderMap;
  renderMap = function (now) {
    if (!VIU.cel) return _mapa(now);
    const L = levelAt(player.x, player.y),
      p = L ? [player.x, player.y] : null;
    if (L) {
      player.x = (L.b.x + L.b.w / 2) * T;
      player.y = (L.b.y + L.b.h / 2) * T;
    }
    const t = temMapa() ? "Road map" : "Your notebook · find a road map to see the whole island";
    if (titulo.textContent !== t) titulo.textContent = t;
    try {
      desenhar();
    } finally {
      if (p) [player.x, player.y] = p;
    }
  };
  if (document.fonts && document.fonts.load) for (const f of ['16px "Caveat"', '16px "Special Elite"', '500 16px "Cinzel"']) document.fonts.load(f).catch(() => {});

  // ---------- gravação ----------
  const junta = () => {
      let t = "";
      for (let i = 0; i < VIU.cel.length; i += 6) {
        let v = 0;
        for (let j = 0; j < 6; j++) v |= (VIU.cel[i + j] || 0) << j;
        t += "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"[v];
      }
      return t.replace(/A{4,}/g, (m) => `.${m.length}.`);
    },
    abre = (t) => {
      const c = new Uint8Array(cols() * lins()),
        k = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
      t = t.replace(/\.(\d+)\./g, (m, n) => "A".repeat(+n));
      for (let i = 0; i < t.length; i++) {
        const v = k.indexOf(t[i]);
        for (let j = 0; j < 6; j++) if (i * 6 + j < c.length) c[i * 6 + j] = (v >> j) & 1;
      }
      return c;
    };
  const contar = () => {
    nCel = VIU.cel.reduce((a, b) => a + b, 0);
    vistoN = -1;
    mapa61.usou = false;
    mapCam = null;
  };
  function zerar() {
    VIU = novo();
    contar();
  }
  const _ser = serialize;
  serialize = function () {
    const s = _ser();
    if (VIU.cel) s.mapa61 = { cel: junta(), lug: VIU.lug.slice(), antigo: VIU.antigo, buscas: VIU.buscas };
    return s;
  };
  const _apl = applySave;
  applySave = function (s) {
    _apl(s);
    const v = s.mapa61;
    // quem vem de uma versão anterior já tinha o mapa aberto: continua com ele
    VIU = v ? { cel: abre(v.cel), lug: v.lug.slice(), antigo: !!v.antigo, buscas: v.buscas || 0 } : { ...novo(), antigo: true };
    if (!v) VIU.lug = lugares().map((l) => l.id);
    contar();
  };
  const _ini = startGame;
  startGame = function () {
    _ini();
    zerar();
  };
  document.getElementById("btn-start").onclick = () => startGame();
  return { temMapa, zerar, marcar, lugares, usou: false, get visto() { return nCel; }, get VIU() { return VIU; } };
})();
