const oldTileAL = drawTile;
drawTile = function (g, x, y, u, v) {
  oldTileAL(g, x, y, u, v);
  const a = tileAt(x, y),
    r = (k) => th(x, y, 510 + k),
    road = a === TL.ASPH;
  if (!road && a !== TL.WALK && a !== TL.GRASS) return;
  const p = (i, j, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(u + i, v + j, w, h);
  };
  if (road && r(1) < 0.09) {
    const n61 = 3 + Math.floor(r(3) * 5), s61 = Math.floor(r(4) * 6);
    for (let j = 0; j < n61; j++) {
      let l = s61 + Math.floor(3 * r(j + 10)),
        w = 2 + Math.floor((3 + 6 * r(5)) * Math.sin(((j + 0.6) / n61) * 3));
      p(l, 5 + j, w, 1, "#42566185");
      if (r(j + 40) > 0.6) p(l + 1, 5 + j, 3, 1, "#8da2a155");
    }
  }
  if (r(2) < (TDA ? 0.31 : 0.035))
    for (let i = 0; i < 8; i++)
      p(
        2 + Math.floor(r(i + 27) * 11),
        Math.floor(r(i + 60) * 15),
        (i % 3) + 1,
        1,
        ["#b78345a0", "#1c201df0", "#89705599"][i % 3],
      );
  if (!road && r(7) < 0.12)
    for (let i = 0; i < 10; i++) {
      let h = 1 + Math.floor(r(i + 77) * 5);
      p(2 + Math.floor(r(i + 99) * 11), 15 - h, 1, h, i % 2 ? "#766e43" : "#323b29");
    }
};
const oldRoofAL = makeRoof;
makeRoof = function (b) {
  const c = oldRoofAL(b),
    g = c.getContext("2d"),
    w = c.width,
    h = c.height;
  for (let i = 0; i < w * (TDA ? 0.65 : 0.08); i++) {
    let x = Math.floor(th(b.id, i, 301) * w),
      y = Math.floor(th(b.id, i, 302) * h);
    g.fillStyle = i % 2 ? "#181d1a38" : "#98825633";
    g.fillRect(x, y, 3, 2);
    g.fillRect(x + 1, y, 1, i % 7);
  }
  return c;
};
const weatherAL = drawWeather;
drawWeather = function (g, w, h, t, cx, cy) {
  weatherAL(g, w, h, t, cx, cy);
  g.save();
  g.globalCompositeOperation = "screen";
  const fog = (x, y, r, col) => {
    let f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, col);
    f.addColorStop(1, "transparent");
    g.fillStyle = f;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  if (player.inB < 0)
    for (let i = 0; i < 5; i++)
      fog(
        ((((i * 123 + t * 0.006 - cx * 0.24) % (w + 200)) + w + 200) % (w + 200)) - 100,
        h * (0.18 + i * 0.17),
        120,
        "rgba(152,187,183," + 0.095 * (1 - darkness(time)) + ")",
      );
  g.globalCompositeOperation = "source-over";
  let f = g.createRadialGradient(w / 2, h / 2, h * 0.18, w / 2, h / 2, w * 0.57);
  f.addColorStop(0, "#13313d06");
  // de dia a borda quase não escurece; só a noite clássica fecha a visão
  const noite61=darkness(time),classica=typeof moon55!=='undefined'&&moon55.mode===2;
  f.addColorStop(1,"rgba(2,11,16,"+(player.inB>=0?.4:.17+(classica?.5:.1)*noite61)+")");
  g.fillStyle = f;
  g.fillRect(0, 0, w, h);
  g.restore();
};
document
  .querySelector("#hud")
  .insertAdjacentHTML(
    "beforeend",
    '<div id="albrand">AFTER LIGHT<small>CEDAR 06 &nbsp; / &nbsp; F3 · MOVEMENT</small></div>',
  );
// Textures baked once per roof, in logical pixel coordinates.
const artRoof = makeRoof;
makeRoof = function (b) {
  const c = artRoof(b),
    w = c.width,
    h = c.height,
    g = c.getContext("2d");
  const p = (x, y, a, d, k) => {
    g.fillStyle = k;
    g.fillRect(x, y, a, d);
  };
  if (w < 46 || h < 38) return c;
  const flat = FLAT.has(b.t) || b.metal;
  if (flat) {
    for (let x = 12; x < w - 8; x += 36) p(x, 3, 1, h - 7, "#141a212b");
    for (let y = 8; y < h - 9; y += 32) p(3, y, w - 6, 1, "#1217152b");
    // Pipe runs, service hatch, air intake and brackets
    let j = Math.floor(w * 0.36);
    for (let i = 0; i < 2; i++) {
      p(5, 12 + i * 4, j, 2, "#161d20");
      p(5, 12 + i * 4, j, 1, "#87877b");
      p(j + i * 4, 12 + i * 4, 2, 16, "#272c2a");
      p(j + i * 4, 12 + i * 4, 1, 15, "#727471");
    }
    for (let x = 8; x < j; x += 13) p(x, 11, 1, 7, "#38352e");
    p(j - 4, 25, 21, 12, "#11151473");
    p(j - 6, 23, 20, 12, "#252a29");
    p(j - 5, 23, 18, 9, "#83877c");
    for (let k = 0; k < 5; k++) p(j - 4 + k * 3, 24, 2, 7, "#333836");
    if (w > 100) {
      let x = w - 43,
        y = h - 34;
      p(x + 2, y + 3, 27, 15, "#151b19aa");
      p(x, y, 27, 15, "#817f73");
      p(x + 1, y + 1, 25, 13, "#222625");
      for (let k = 0; k < 3; k++) {
        p(x + 2 + k * 8, y + 2, 7, 11, "#424f50");
        p(x + 2 + k * 8, y + 2, 7, 2, "#626e6b");
      }
      p(x + 11, y + 2, 5, 8, "#1d2425");
      p(x + 12, y + 7, 2, 3, "#394547");
    }
  } else {
    for (let y = 4; y < h - 4; y += 4)
      for (let x = y % 8 ? 4 : 0; x < w - 7; x += 8) {
        p(x, y, 7, 1, "#ffdab020");
        p(x, y + 1, 1, 3, "#15191855");
      }
  }
  for (let i = 0; i < w; i++) {
    let y = h - 6;
    let d = th(i, b.id, 311);
    if (TDA && d < 0.33) p(i, y - Math.floor(6 * d), 1, 4, "#343b24aa");
    if (TDA && d < 0.15) p(i, y - 6, 1, 7, "#72714380");
  }
  for (let x = 4; x < w - 6; x += 17) {
    p(x, h - 5, 2, 5, "#181e1d");
    p(x, h - 5, 1, 3, "#909184");
  }
  return c;
};
const artWall = wallSprite;
const wallCopies = new WeakMap();
wallSprite = function (m, f, win, par) {
  let src = artWall(m, f, win, par);
  if (!TDA || f & 4) return src;
  let variants = wallCopies.get(src);
  if (!variants) {
    variants = [];
    wallCopies.set(src, variants);
  }
  let k = par % 7;
  if (variants[k]) return variants[k];
  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  let g = c.getContext("2d");
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = "source-atop";
  const p = (x, y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  let y = c.height - 15;
  for (let i = 0; i < 11; i++)
    p(Math.floor(th(k, i, 5) * 16), y + Math.floor(th(k, i, 17) * 12), 2, (i % 4) + 1, "#1a211f45");
  if (win) {
    for (let i = 0; i < 6; i++) p(5 + i, y + 3 + Math.floor(i * 0.6), 1, 1, "#8e9991");
    if (k % 3 === 1)
      for (let i = 0; i < 13; i++) {
        p(i + 1, y + 3 + Math.floor(i * 0.32), 1, 3, "#32291f");
        p(i + 1, y + 3 + Math.floor(i * 0.32), 1, 2, "#805c40");
      }
  } else if (k === 2) {
    p(5, y, 6, 8, "#b3a484");
    p(6, y + 1, 4, 2, "#713e32");
    p(6, y + 4, 3, 1, "#564b3c");
    p(6, y + 6, 4, 1, "#716248");
  } else if (k === 4) {
    p(1, y - 6, 3, 21, "#242926");
    p(2, y - 6, 1, 21, "#77796a");
    p(1, y + 5, 3, 2, "#463c2d");
  }
  return (variants[k] = c);
};
const artVehicle = drawVehicle;
drawVehicle = function (g, v, x, y) {
  artVehicle(g, v, x, y);if(!TDA)return;
  const K = VEH_KINDS[v.kind];
  if (!["van", "sedan", "pickup"].includes(v.kind)) return;
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.rotate(v.ang);
  let a = Math.floor(K.w / 2),
    b = Math.floor(K.h / 2);
  for (let i = 0; i < 39; i++) {
    const u = Math.floor(th(v.id, i, 74) * (2 * a - 6)) - a + 3,
      t = Math.floor(th(v.id, i, 82) * (2 * b - 6)) - b + 3;
    g.fillStyle = i % 3 ? "#241e1670" : "#af71499a";
    g.fillRect(u, t, 2, i % 4 === 0 ? 2 : 1);
  }
  g.fillStyle = "#232828";
  g.fillRect(-a + 1, -b + 1, K.w - 2, 2);
  g.fillStyle = "#73756b";
  g.fillRect(-a + 3, -b + 1, 3, 1);
  g.fillStyle = "#511e18";
  g.fillRect(-a + 2, b - 3, 4, 2);
  g.fillRect(a - 6, b - 3, 4, 2);
  g.fillStyle = "#c1c3b4a8";
  for (let i = 0; i < 5; i++) g.fillRect(-4 + i, -b + 8 + Math.floor(i * 0.57), 1, 1);
  g.restore();
};
const artZed = drawZed;
drawZed = function (g, r, x, y) {
  drawShadow(g, x, y, 6, 2, 0.42);
  artZed(g, r, x, y);
  if (r.hurtT > 0) return;
  const sign = r.face === "left" ? -1 : 1;
  g.save();
  g.translate(x, y);
  g.scale(sign, 1);
  g.fillStyle = "#491f1a";
  g.fillRect(-2, -12, 2, 4);
  g.fillRect(-1, -8, 1, 2);
  if (["left", "right"].includes(r.face)) {
    g.fillStyle = r.look.jacketD;
    g.fillRect(1, -12, 5, 2);
    g.fillStyle = "#898667";
    g.fillRect(5, -12, 3, 1);
    g.fillRect(7, -11, 1, 1);
  }
  g.restore();
};
const artObj = drawObj;
drawObj = function (g, o, x, y, t) {
  const box = (a, b, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x + a, y + b, w, h);
  };
  const kind = o.type;
  if (kind === "tree") {
    box(-4, 10, 24, 5, "#151c1770");
    box(-1, 8, 18, 3, "#14191266");
  }
  artObj(g, o, x, y, t);if(!TDA)return;
  if (kind === "tree" && Math.abs(player.x - o.x * 16) > 26) {
    for (let j = 0; j < 17; j++) {
      let i = Math.floor(th(o.x, o.y, j + 20) * 22) - 3,
        k = Math.floor(th(o.x, o.y, j + 60) * 17) - 24;
      box(i, k, 3, 2, j % 2 ? "#8b834765" : "#19201b71");
      box(i + 1, k - 1, 1, 1, "#c69d5165");
    }
  }
  if (
    [
      "wardrobe",
      "fridge",
      "locker",
      "bookcase",
      "desk",
      "counter",
      "dresser",
      "cabinet",
      "storage",
      "crate",
      "bed",
      "sofa",
      "stove",
      "table",
      "shelf",
    ].includes(kind)
  ) {
    for (let i = 0; i < 8; i++)
      box(
        Math.floor(th(o.x, o.y, 12 + i) * 11) + 2,
        Math.floor(th(o.x, o.y, i) * 10) + 2,
        (i % 2) + 1,
        1,
        i % 3 ? "#241f1c65" : "#c8ad794d",
      );
    if (kind === "desk" || kind === "table") {
      box(3, 4, 5, 4, "#a99e82");
      box(4, 5, 3, 1, "#6d6452");
      box(9, 3, 3, 3, "#413d33");
      box(9, 3, 2, 1, "#b7a989");
    }
  }
};

const buildAL = buildWorld;
buildWorld = function () {
  buildAL();
  if (window.WORLD === CLASSIC_WORLD || window.WORLD.mapId === "x") {
    for (const [k, x, y, a, col] of [
      ["pickup", 410, 463, 1.38, "#a3452c"],
      ["van", 424, 465, 1.84, "#b6af97"],
      ["sedan", 418, 456, 0.12, "#536462"],
    ]) {
      const v = vehAt(k, x * 16, y * 16, a, { col, fuel: 14 });
      if (vehBlockedAt(v, v.x, v.y, a)) vehicles.pop();
    }
  }
};
const tipAL = tip;
tip = (id, text) => {
  if (!text.includes("One of the infected")) tipAL(id, text);
};
splashDone = true;
addEventListener("keydown", (e) => {
  if (!lab06 || !running || e.repeat || e.key !== "F2") return;
  e.preventDefault();
  const rain = weather.kind !== "rain";
  weather.kind = rain ? "rain" : "clear";
  weather.int = rain ? 0.8 : 0;
  weather.hours = 4;
  toast(rain ? "Rain" : "Clear skies");
});
