"use strict";
const titles04 = [
  "Saint Peter",
  "Saint Clare",
  "Saint Benedict",
  "Our Lady of Fatima",
  "Saint Luke",
  "Saint Rita",
  "Saint Joseph",
  "Saint Cecilia",
  "Saint Michael",
  "Saint Anthony",
  "Our Lady of Peace",
  "Our Lady of Navigators",
  "Saint Francis", "Saint Lucy", "Saint John", "Saint Paul", "Saint Mary", "Saint Matthew", "Saint Mark",
];
const weekdays04 = [
  "Friday",
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
];
const sunday04 = () => day % 7 === 2,
  service04 = () => sunday04() && time >= 18 && time < 19;
let parishes04 = [],
  lastBell04 = -1;
function churchAt04(x, y) {
  return inB(x, y) && !!buildings[bld[idx(x, y)]]?.parish04;
}
const classic04 = CLASSIC_WORLD;
classic04.version = 605;
if (!classic04.buildings.some((b) => b.id === 809))
  classic04.buildings.push({
    id: 809,
    t: "church",
    x: 318,
    y: 1205,
    w: 12,
    h: 16,
    doors: [[324, 1220]],
    mat: 6,
    roof: "#453d38",
    sign: "+",
  });
SW = null;
const world04 = buildWorld;
buildWorld = function () {
  parishes04 = [];
  world04();
  if (window.WORLD !== classic04 && window.WORLD.mapId !== "x") return;
  for (const b of buildings.filter((b) => b?.t === "church")) {
    const j = parishes04.length;
    const [dx, dy] = b.doors[0],
      altar = objs.find(
        (o) => o.type === "altar" && bld[idx(o.x, o.y)] === b.id,
      );
    const city = regions.find(
      (r) =>
        ["city", "town"].includes(r.kind) &&
        dx >= r.x &&
        dx < r.x + r.w &&
        dy >= r.y &&
        dy < r.y + r.h,
    );
    const q = {
      b,
      dx,
      dy,
      city: city?.name,
      ax: altar?.x ?? dx,
      ay: altar?.y ?? b.y + 2,
      title: titles04[j],
      people: [],
    };
    parishes04.push(q);
    b.parish04 = true;
    b.safe = true;
    b.name = q.title
      .toUpperCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    b.signCv = null;
    for (let [x, y] of b.doors) {
      let d = doors.get(idx(x, y));
      if (d) {
        d.safe = true;
        d.code = null;
      }
    }
    const spots = [];
    for (let y = b.y + 1; y < dy; y++)
      for (let x = b.x + 1; x < b.x + b.w - 1; x++) {
        if (
          walk[idx(x, y)] &&
          !objGrid[idx(x, y)] &&
          !doors.has(idx(x, y)) &&
          !(x === dx && y >= dy - 2)
        )
          spots.push([x, y]);
      }
    const used = new Set(),
      seat = (u, v) => {
        let valid = spots.filter((s) => !used.has(s)),
          dist = (s) => Math.abs(s[0] - u) + Math.abs(s[1] - v) * 1.3;
        valid.sort((a, b) => dist(a) - dist(b));
        let p = valid[0];
        used.add(p);
        return [p[0] * 16 + 8, p[1] * 16 + 12];
      };
    const rr = mulberry32(42004 + b.id);
    let homes = [
      [dx - 2, dy - 3],
      [dx + 2, dy - 2],
      [b.x + 2, dy - 2],
      [b.x + b.w - 3, dy - 3],
      [dx - 2, b.y + 4],
      [dx + 3, b.y + 3],
    ].map((v) => seat(...v));
    used.clear();
    let seats = [
      [dx, q.ay + 1],
      [dx + 2, dy - 2],
      [dx - 3, b.y + 5],
      [dx + 3, b.y + 5],
      [dx - 3, b.y + 7],
      [dx + 3, b.y + 7],
    ].map((v) => seat(...v));
    for (let i = 0; i < 6; i++) {
      let priest = i < 2;
      const name = priest
        ? "Fr. " +
          [
            "Michael",
            "John",
            "Anthony",
            "Andrew",
            "Matthew",
            "Thomas",
            "Gabriel",
            "Francis",
            "Paul",
            "Luke",
            "Peter",
            "Raphael",
          ][(j * 5 + i) % 12]
        : ["Anna", "Benedict", "Rose", "David"][i - 2];
      const n = guardNPC(
        7400000 + b.id * 10 + i,
        priest ? "priest" : "parishioner",
        ...homes[i],
        rr,
        {
          name,
          weapon: priest ? "shotgun" : "fists",
          gear: {},
          extra: { parish04: b.id, seat04: seats[i], index04: i, safeB: b.id },
        },
      );
      n.look = randomLookR(priest || i % 2 ? "m" : "f", rr);
      if (priest)
        Object.assign(n.look, {
          jacket: "#2b2b32",
          jacketD: "#171820",
          beard: !!i,
          hair: i ? "#4a3526" : "#989080",
        });
      npcs.push(n);
      q.people.push(n);
    }
  }
};
function parishAI04(n, dt) {
  let foe = n.index04 < 2 ? nearestFoe(n, 9 * T) : null;
  n.foe = foe;
  if (foe) {
    n.face = faceFromAng(Math.atan2(foe.y - n.y, foe.x - n.x));
    n.moving = false;
    personWeaponAttack(n, foe, dt);
    return;
  }
  const seated = sunday04() && time >= 17.5 && time < 19;
  const celebrant =
    seated && n.index04 === 1
      ? parishes04.find((q) => q.b.id === n.parish04).people[0]
      : null;
  const [gx, gy] = seated
    ? celebrant?.dead
      ? celebrant.seat04
      : n.seat04
    : [n.hx, n.hy];
  if (Math.hypot(n.x - gx, n.y - gy) > 4) {
    npcMove(n, gx, gy, dt, 0.95);
  } else {
    n.face = seated && n.index04 >= 2 ? "up" : "down";
    n.moving = false;
  }
}
const talk04 = talkTo;
talkTo = function (n) {
  if (!n.parish04 || n.state === "hostile") return talk04(n);
  const q = parishes04.find((v) => v.b.id === n.parish04);
  if (n.index04 > 1)
    return openActions(n.name, [
      [
        [
          "They took my family in on the first night.",
          "I helped reinforce the doors. There's always room for one more.",
          "We save the candles for sundown.",
          "When the bell rings, I remember we're not alone.",
        ][n.index04 - 2],
        null,
      ],
    ]);
  openActions(n.name + " · " + q.title, [
    [
      service04()
        ? "Welcome. Mass has already begun."
        : "The peace of Christ be with you. You're welcome to stay the night.",
      null,
    ],
    [
      "Sunday Mass is at 6 PM. Close the door behind you. The priests keep watch.",
      null,
    ],
    [
      "Ask for shelter until 7 AM",
      () => {
        if (player.inB !== q.b.id) return toast("Enter the church first.");
        if (service04()) return toast("Mass ends at 7 PM.");
        if (!(time >= 20 || time < 6)) return toast("You can bed down between 8 PM and 6 AM.");
        sleep();
      },
    ],
  ]);
};
const npc04 = drawNPC;
drawNPC = function (g, n, x, y) {
  if (!n.parish04) return npc04(g, n, x, y);
  const priest = n.index04 < 2,
    vest =
      priest &&
      !n.foe &&
      service04() &&
      parishes04
        .find((a) => a.b.id === n.parish04)
        ?.people.find((m) => m.index04 < 2 && !m.dead) === n;
  let look = vest
    ? { ...n.look, jacket: "#f2e6c4", jacketD: "#b39058" }
    : n.look;
  drawHuman(g, x, y, {
    act: n,
    face: n.face,
    phase: n.phase,
    moving: n.moving,
    look,
    weapon: n.foe ? n.weapon : "fists",
    wAng: n.aimAng ?? FACE_ANG[n.face],
    flash: n.hurtT > 0,
  });
  if (priest && !n.foe) {
    g.fillStyle = vest ? "#e6d5ad" : "#25232a";
    g.fillRect(x - 5, y - 8, 10, 6);
    g.fillStyle = vest ? "#ac7e35" : "#14151b";
    g.fillRect(x - 1, y - 12, 2, 10);
    g.fillStyle = "#fff9dd";
    g.fillRect(x - 1, y - 14, 2, 2);
    g.fillStyle = "#e1b759";
    g.fillRect(x, y - 11, 1, 4);
    g.fillRect(x - 1, y - 10, 3, 1);
  }
};
function bells04() {
  if(SFX.church27())return;
  const { ac, master } = SFX.tap();
  if (!ac || !master) return;
  for (let i = 0; i < 3; i++)
    for (let [f, a] of [
      [392, 0.085],
      [784, 0.036],
      [932, 0.018],
      [1570, 0.009],
    ]) {
      const o = ac.createOscillator(),
        v = ac.createGain(),
        t = ac.currentTime + i * 1.75;
      o.frequency.value = f;
      v.gain.setValueAtTime(0.0001, t);
      v.gain.exponentialRampToValueAtTime(a, t + 0.016);
      v.gain.exponentialRampToValueAtTime(0.0001, t + 3.7);
      o.connect(v);
      v.connect(master);
      o.start(t);
      o.stop(t + 4);
    }
}
const labels04 = drawMilitaryLabels;
drawMilitaryLabels = function (g, ox, oy, s) {
  labels04(g, ox, oy, s);
  g.save();
  g.textAlign = "center";
  g.font = "bold " + Math.round(12 * dpr) + "px Arial";
  for (const q of parishes04) {
    let x = ox + q.dx * s,
      y = oy + q.dy * s;
    [x, y] = mapSpot59(x, y, 14, 18);
    g.fillStyle = "#1d2224";
    g.fillRect(x - 7, y - 9, 14, 18);
    g.fillStyle = "#ffe0a0";
    g.fillRect(x - 1, y - 7, 3, 14);
    g.fillRect(x - 5, y - 3, 11, 3);
    if (s > 2) {
      g.fillStyle = "#201c18ed";
      g.fillRect(x - 74, y + 11, 148, 19);
      g.fillStyle = "#ffe1ab";
      g.fillText(q.title, x, y + 22, 145);
    }
  }
  g.restore();
};
const update04 = updateHud;
updateHud = function (dt) {
  update04(dt);
  const q = parishes04.find((q) => q.b.id === player.inB);
  const near = parishes04.some(
    (q) => Math.hypot(q.dx - player.x / T, q.dy - player.y / T) < 45,
  );
  if (near && service04() && lastBell04 !== day && time < 18.09) {
    lastBell04 = day;
    bells04();
  }
  const el = document.getElementById("parish-info");
  if (!el) return;
  const local =
    q ||
    parishes04.find(
      (v) => Math.hypot(v.dx - player.x / T, v.dy - player.y / T) < 9,
    );
  if (local)
    document.querySelector("#clock-place").textContent =
      local.city + " · " + local.title;
  const active =
    q && service04() && q.people.some((n) => n.index04 < 2 && !n.dead);
  const prayer = document.getElementById("prayer04");
  if (prayer) {
    prayer.hidden = !active || q.people.some((n) => n.foe);
    if (!prayer.hidden)
      prayer.textContent =
        time < 18.2
          ? "In the name of the Father, and of the Son, and of the Holy Spirit. Amen."
          : time < 18.45
            ? "“Peace be with you.”  ·  John 20:19"
            : time < 18.63
              ? "Holy, Holy, Holy Lord God of hosts."
              : time < 18.83
                ? "Lamb of God, you take away the sins of the world, grant us peace."
                : "Go in peace. May the Lord be with you.";
  }
  el.textContent =
    weekdays04[day % 7] +
    " · " +
    (q
      ? q.title +
        " · " +
        (active
          ? time < 18.2
            ? "Mass · Introductory Rites"
            : time < 18.45
              ? "Liturgy of the Word"
              : time < 18.83
                ? "Liturgy of the Eucharist"
                : "Final Blessing"
          : "Shelter · Press E to talk")
      : near
        ? "Sunday Mass at 6 PM"
        : window.WORLD && window.WORLD.mapId === "n" ? "March of Santa Cruz" : "Extended Island");
};
function cross04(g, x, y, r) {
  g.fillStyle = "#4a3020";
  g.fillRect(x - 2, y, 5, r * 3 + 1);
  g.fillRect(x - r - 1, y + r - 1, 2 * r + 3, 4);
  g.fillStyle = "#e6b65a";
  g.fillRect(x - 1, y, 3, r * 3);
  g.fillRect(x - r, y + r, 2 * r + 1, 2);
  g.fillStyle = "#fff1b7";
  g.fillRect(x - 1, y, 1, r * 3);
  g.fillRect(x - r, y + r, 2 * r + 1, 1);
}
function rose04(g, x, y, r) {
  for (let j = -r; j <= r; j++)
    for (let i = -r; i <= r; i++) {
      const a = Math.hypot(i, j),
        v = Math.atan2(j, i) * 6;
      if (a > r) continue;
      g.fillStyle =
        a > r - 1
          ? "#34221d"
          : a > r - 2
            ? "#f8d08a"
            : a < 2
              ? "#fff6c9"
              : a < 3
                ? "#c39242"
                : Math.abs(Math.sin(v)) < 0.21
                  ? "#332a3b"
                  : a < (r - 2) * (0.6 + 0.22 * Math.cos(v * 2))
                    ? "#db875b"
                    : Math.sin(v) > 0
                      ? "#72b7bd"
                      : "#445588";
      g.fillRect(x + i, y + j, 1, 1);
    }
}
const roof04 = makeRoof;
makeRoof = function (b) {
  const c = roof04(b);
  if (!b.parish04) return c;
  let w = c.width,
    h = c.height,
    g = c.getContext("2d"),
    x = (b.doors[0][0] - b.x) * 16 + 10;
  const p = (a, y, r, t, k) => {
    g.fillStyle = k;
    g.fillRect(a, y, r, t);
  };
  p(0, 0, w, h, "#372c27");
  for (let j = 2; j < h - 4; j += 4)
    for (let i = 2; i < w - 4; i += 6) {
      const v = th(i, j, b.id);
      p(
        i,
        j,
        5,
        3,
        (i < x
          ? ["#744435", "#844f39", "#93543c"]
          : ["#543732", "#643c34", "#694137"])[Math.floor(v * 3)],
      );
      p(i, j, 5, 1, "#ffcf8040");
    }
  p(x - 4, 1, 8, h - 4, "#3d2b25");
  p(x - 3, 1, 5, h - 5, "#ae7251");
  for (let i of [3, w - 10]) {
    p(i, 0, 7, h, "#dfbf8d");
    for (let j = 0; j < h; j += 22) p(i - 2, j, 11, 6, "#aa8664");
  }
  for (let a of [-1, 1]) {
    const u = x + 43 * a;
    p(u - 14, h - 63, 28, 59, "#684333");
    p(u - 11, h - 61, 22, 55, "#bc946a");
    p(u - 8, h - 54, 16, 44, "#3d2c28");
    p(u - 7, h - 53, 14, 40, "#3c5057");
    for (let j = 0; j < 5; j++) p(u - 7, h - 52 + 8 * j, 14, 2, "#957046");
    p(u - 1, h - 54, 2, 41, "#a4774c");
  }
  p(x - 30, h - 94, 62, 90, "#342624");
  p(x - 27, h - 92, 55, 86, "#b68661");
  p(x - 22, h - 85, 45, 79, "#ddbc8b");
  for (let j = 0; j < 29; j++)
    p(x - j, h - 116 + j, 2 * j + 1, 1, j % 4 ? "#405453" : "#263636");
  p(x - 28, h - 87, 57, 4, "#855631");
  p(x - 26, h - 87, 53, 1, "#ffe1a6");
  for (let a of [-1, 1]) {
    const u = x + 10 * a;
    p(u - 6, h - 76, 13, 23, "#44312c");
    p(u - 4, h - 79, 9, 5, "#44312c");
    for (let j = 0; j < 8; j++)
      p(u - 2 - (j >> 2), h - 70 + j, 5 + 2 * (j >> 2), 1, "#b78a46");
    p(u - 5, h - 62, 11, 2, "#f8cf84");
    p(u - 1, h - 60, 3, 2, "#b6915c");
  }
  p(x - 22, h - 50, 45, 3, "#92633e");
  rose04(g, x, h - 27, 16);
  cross04(g, x, h - 135, 7);
  return c;
};
function drawNaves04(g, cx, cy, w, h) {
  for (const q of parishes04) {
    const b = q.b,
      x = q.dx * 16 + 8 - cx,
      y = b.y * 16 - cy;
    if (x < -120 || x > w + 120 || y < -300 || y > h) continue;
    const height = (b.h - 2) * 16;
    g.save();
    g.translate(x, y + 16);
    const p = (i, j, a, z, c) => {
      g.fillStyle = c;
      g.fillRect(i, j, a, z);
    };
    for (let j = 0; j < height; j += 8)
      for (let i = 1; i < b.w - 1; i++) {
        const k = (b.x + i - q.dx) * 16 - 8;
        p(k, j, 16, 8, (i + j / 8) % 2 ? "#887158" : "#91785d");
        p(k, j, 16, 1, "#574b3c");
        p(k, j, 1, 8, "#544535");
      }
    p(-17, 0, 34, height, "#572020");
    p(-14, 0, 28, height, "#8c302a");
    for (let i of [-16, 14]) p(i, 0, 2, height, "#d5ab62");
    for (let j = 40; j < height; j += 18) {
      p(-2, j, 5, 1, "#dfa568");
      p(0, j - 2, 1, 5, "#dfa568");
    }
    for (let s of [-1, 1])
      for (let row = 0; row < 4; row++) {
        const dx = s * 57,
          dy = 42 + row * 32;
        for (let j = 0; j < 13; j++)
          for (let k = 0; k < 3; k++)
            p(
              dx + Math.floor(-s * j * 0.5) + k * 4,
              dy + j,
              4,
              1,
              ["#81cddb45", "#f4b9573f", "#b4334530"][k],
            );
      }
    p(-43, 4, 86, 30, "#b19168");
    p(-41, 4, 82, 27, "#cfb995");
    p(-40, 29, 80, 1, "#f7da96");
    g.restore();
  }
}
const objects04 = drawObj;
drawObj = function (g, o, x, y, t) {
  if (o.type === "rug" && churchAt04(o.x, o.y)) return;
  objects04(g, o, x, y, t);
  const p = (a, b, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x + a, y + b, w, h);
  };
  if (o.type === "pew") {
    p(0, 1, 32, 2, "#aa6c40");
    p(0, 4, 32, 2, "#40231e");
    p(1, 6, 30, 2, "#80452c");
    for (let k of [0, 29]) {
      p(k, -2, 3, 13, "#53301d");
      p(k, -2, 3, 2, "#d5954a");
    }
  }
  if (o.type === "altar") {
    p(0, 0, 32, 13, "#fff0c7");
    p(0, 10, 32, 2, "#be8d42");
    p(12, 0, 8, 14, "#993c32");
    p(15, 3, 2, 8, "#ffc775");
    p(13, 5, 6, 2, "#ffc775");
    for (let i of [2, 27]) {
      p(i, -7, 2, 9, "#fff3c9");
      p(i - 1, 1, 4, 1, "#98702c");
      p(i, -10, 2, 3, "#ec882e");
      p(i, -9, 1, 2, "#fff4a0");
    }
  }
};
function sanctuary04(g, cx, cy, now) {
  const q = parishes04.find((a) => a.b.id === player.inB);
  if (!q) return;
  const x = q.ax * 16 + 16 - cx,
    y = q.ay * 16 - cy;
  g.save();
  g.translate(x, y);
  const p = (i, j, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(i, j, w, h);
  };
  p(-22, -36, 44, 33, "#49312b");
  p(-19, -35, 38, 31, "#652a27");
  for (let a of [-1, 1]) {
    p(a * 20 - 2, -39, 5, 38, "#b38751");
    p(a * 20 - 4, -38, 9, 3, "#efcb83");
    let u = a * 42;
    p(u - 10, -38, 21, 34, "#513828");
    p(u - 8, -39, 17, 34, "#30496a");
    rose04(g, u, -30, 10);
    for (let i = -7; i <= 6; i += 5)
      p(u + i, -21, 4, 13, i === -2 ? "#db965d" : "#4c9099");
    p(u - 11, -6, 23, 2, "#e5bc75");
    for (let i = 0; i < 3; i++) {
      p(a * 26 + i * 3, -13 + i * 2, 2, 12 - i * 2, "#f5dc99");
      p(a * 26 + i * 3, -15 + i * 2, 2, 3, "#ffb747");
    }
  }
  cross04(g, 0, -34, 9);
  p(-8, -24, 17, 1, "#fff2d8");
  p(-2, -27, 5, 5, "#deb787");
  p(-1, -23, 3, 8, "#daab70");
  p(-2, -17, 5, 3, "#eee0c5");
  p(0, -14, 2, 5, "#daab70");
  for (let a of [-1, 1]) {
    const u = a * 25;
    g.globalCompositeOperation = "screen";
    let halo = g.createRadialGradient(u, -11, 0, u, -11, 22);
    halo.addColorStop(0, "#ffc55e8f");
    halo.addColorStop(1, "#ffb74500");
    g.fillStyle = halo;
    g.fillRect(u - 22, -33, 44, 44);
  }
  g.restore();
}
function wax04(lights, cx, cy, now) {
  const q = parishes04.find((a) => a.b.id === player.inB);
  if (!q) return;
  for (let d of [-25, 0, 25])
    lights.push({
      x: q.ax * T + 16 + d - cx,
      y: q.ay * T - 6 - cy, lift:14,
      r: 74 * flick(now, d),
      a: 0.87,
      warm: 0.23,
    });
}
const time04 = playerLit;
playerLit = function () {
  if (time04()) return true;
  return parishes04.some(
    (q) =>
      q.b.id === player.inB &&
      Math.hypot(player.x - q.ax * T - 16, player.y - q.ay * T) < 64,
  );
};
// The parish remains staffed after a loss, using the distance rule of protected traders.
let parishDay04 = -1;
const trade04 = tickTrade;
tickTrade = function (dt) {
  trade04(dt);
  if (parishDay04 === day) return;
  parishDay04 = day;
  for (const q of parishes04)
    for (const n of q.people) {
      if (
        n.dead &&
        day - (n.deadDay ?? day) >= 2 &&
        Math.hypot(player.x - n.hx, player.y - n.hy) > 40 * T
      ) {
        Object.assign(n, {
          name:
            n.index04 < 2
              ? "Fr. " +
                ["Joseph", "Raphael", "Philip", "Luke", "Bernard"][
                  (day + n.index04) % 5
                ]
              : ["Mary", "Paul", "Leah", "George"][n.index04 - 2],
          hp: n.max,
          x: n.hx,
          y: n.hy,
          state: "idle",
          dead: false,
          alive: true,
          foe: null,
          deadDay: undefined,
        });
      }
    }
};
// The emergency is recent. Damage clusters around entryways instead of years of corrosion.
const floor04 = drawTile;
drawTile = function (g, x, y, u, v) {
  floor04(g, x, y, u, v);
  if (!TDA) return;
  const id = bld[idx(x, y)],
    b = buildings[id];
  if (!b || b.parish04 || b.safe || !b.doors.length || th(id, 71, 11) < 0.38)
    return;
  const a = tileAt(x, y);
  if (a === TL.WALL || a === TL.WINDOW || doors.has(idx(x, y))) return;
  const [dx, dy] = b.doors[0],
    d = Math.abs(x - dx) + Math.abs(y - dy);
  if (d > 5 || th(x, y, 441) > 0.83 - d * 0.1) return;
  for (let i = 0; i < 6; i++) {
    let xx = Math.floor(th(x, y, 678 + i) * 13),
      yy = Math.floor(th(x, y, 751 + i) * 14);
    g.fillStyle = i < 2 ? "#c2beaa" : i === 2 ? "#a0c2c7ac" : "#523e34";
    g.fillRect(u + xx, v + yy, (i % 3) + 1, i === 0 ? 2 : 1);
  }
  if (th(id, 123, 8) > 0.72) {
    g.fillStyle = "#5b1d19ac";
    g.fillRect(u + 7, v + 7, 4, 2);
    g.fillRect(u + 6, v + 6, 2, 2);
    g.fillRect(u + 4, v + 4, 1, 1);
  }
};
