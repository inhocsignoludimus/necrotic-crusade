"use strict";
// =====================================================================
// AFTER LIGHT — weapon attachments, scopes and gun sprites.
// Each weapon in your bag carries its own attachments (s.att = {muzzle, optic, light}).
// Aiming with a scoped weapon looks through the scope: the camera slides out
// toward where you point (further with stronger scopes) and zooms in.
// Guns are drawn with their own silhouettes and whatever is attached.
// Loaded last.
// =====================================================================
const ATTACH = {
  sup_pistol: { slot: "muzzle", fits: ["pistol"] },
  sup_rifle: { slot: "muzzle", fits: ["ak47", "m4", "rifle", "sniper"] },
  red_dot: { slot: "optic", fits: ["ak47", "m4", "shotgun"], spread: 0.7 },
  scope_4x: {
    slot: "optic",
    fits: ["ak47", "m4", "rifle", "sniper"],
    spread: 0.6,
    dist: 12,
    mag: 1.5,
    x: "4x",
  },
  scope_8x: { slot: "optic", fits: ["rifle", "sniper"], spread: 0.45, dist: 24, mag: 2, x: "8x" },
  scope_12x: { slot: "optic", fits: ["sniper"], spread: 0.3, dist: 36, mag: 2.6, x: "12x" },
  gun_light: { slot: "light", fits: ["pistol", "ak47", "m4", "shotgun"] },
};
const ATT_SLOTS = { muzzle: "Muzzle", optic: "Optic", light: "Light" };
function slotsFor(wid) {
  const out = new Set();
  for (const a of Object.values(ATTACH)) if (a.fits.includes(wid)) out.add(a.slot);
  return [...out];
}
function curAtt() {
  const s = weaponSlot();
  return (s && s.att) || {};
}
function suppressed() {
  return !!curAtt().muzzle;
}
function scopeInfo() {
  const o = curAtt().optic;
  return o && ATTACH[o].dist ? ATTACH[o] : null;
}
function attSpreadMul() {
  const o = curAtt().optic;
  if (!o) return 1;
  const A = ATTACH[o];
  return A.dist ? (scoped() ? A.spread : Math.min(1, A.spread + 0.3)) : A.spread;
}
function gunLightOn() {
  return !!(player && curAtt().light && darkness(time) > 0.3 && !driving);
}

// ---------------- Scope view ----------------
let touchScope = false,
  scopeOff = { x: 0, y: 0 };
function scoped() {
  if (!player || driving || buildMode || !WEAPONS[player.weapon] || !WEAPONS[player.weapon].ranged)
    return false;
  return !!scopeInfo() && (aiming || touchScope);
}
function scopePoint() {
  const S = scopeInfo(),
    D = S.dist * T;
  let ox, oy;
  if (touchScope && !aiming) {
    ox = scopeOff.x;
    oy = scopeOff.y;
  } else {
    ox = ((mouse.x - innerWidth / 2) / (innerWidth / 2)) * D;
    oy = ((mouse.y - innerHeight / 2) / (innerHeight / 2)) * D;
  }
  const L = Math.hypot(ox, oy);
  if (L > D) {
    ox *= D / L;
    oy *= D / L;
  }
  return { x: player.x + ox, y: player.y - 10 + oy };
}
function scopeAngle() {
  const p = scopePoint();
  return Math.atan2(p.y - (player.y - 10), p.x - player.x);
}
function aimPoint() {
  return scoped() ? scopePoint() : mouseWorld();
}
function scopeSteer(ix, iy, dt) {
  // touch: the joystick moves the scope instead of you
  if (!touchScope || aiming) return;
  const D = scopeInfo().dist * T;
  scopeOff.x += ix * dt * D * 0.9;
  scopeOff.y += iy * dt * D * 0.9;
  const L = Math.hypot(scopeOff.x, scopeOff.y);
  if (L > D) {
    scopeOff.x *= D / L;
    scopeOff.y *= D / L;
  }
  player.aimAng = scopeAngle();
  player.face = faceFromAng(player.aimAng);
}
function drawScopeOverlay(c) {
  const w = c.canvas.width,
    h = c.canvas.height,
    r = Math.min(w, h) * 0.44,
    cx = w / 2,
    cy = h / 2,
    S = scopeInfo();
  c.save();
  c.fillStyle = "#000";
  c.beginPath();
  c.rect(0, 0, w, h);
  c.arc(cx, cy, r, 0, Math.PI * 2, true);
  c.fill("evenodd");
  const gr = c.createRadialGradient(cx, cy, r * 0.7, cx, cy, r);
  gr.addColorStop(0, "rgba(0,0,0,0)");
  gr.addColorStop(1, "rgba(0,0,0,.65)");
  c.fillStyle = gr;
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "rgba(10,10,10,.9)";
  c.lineWidth = Math.max(1, dpr * 1.2);
  c.beginPath();
  c.moveTo(cx - r, cy);
  c.lineTo(cx - r * 0.06, cy);
  c.moveTo(cx + r * 0.06, cy);
  c.lineTo(cx + r, cy);
  c.moveTo(cx, cy - r);
  c.lineTo(cx, cy - r * 0.06);
  c.moveTo(cx, cy + r * 0.06);
  c.lineTo(cx, cy + r);
  c.stroke();
  c.lineWidth = Math.max(2, dpr * 3);
  c.beginPath();
  c.moveTo(cx - r, cy);
  c.lineTo(cx - r * 0.55, cy);
  c.moveTo(cx + r * 0.55, cy);
  c.lineTo(cx + r, cy);
  c.moveTo(cx, cy + r * 0.55);
  c.lineTo(cx, cy + r);
  c.stroke();
  c.fillStyle = "rgba(10,10,10,.9)";
  for (let k = 1; k <= 4; k++) {
    const d = r * 0.11 * k;
    for (const [a, b] of [
      [d, 0],
      [-d, 0],
      [0, d],
      [0, -d],
    ]) {
      c.beginPath();
      c.arc(cx + a, cy + b, Math.max(1.5, dpr * 1.6), 0, 7);
      c.fill();
    }
  }
  c.fillStyle = "rgba(220,40,30,.9)";
  c.beginPath();
  c.arc(cx, cy, Math.max(1.5, dpr * 1.5), 0, 7);
  c.fill();
  const p = scopePoint(),
    dist = Math.round(Math.hypot(p.x - player.x, p.y - (player.y - 10)) / T);
  c.font = `${Math.round(13 * dpr)}px 'Pixelify Sans', monospace`;
  c.textAlign = "left";
  c.textBaseline = "top";
  c.fillStyle = "#c8d0b0";
  const Wp = WEAPONS[player.weapon];
  c.fillText(
    `${S.x} · ${dist} m · ${countItem(Wp.ammo)} rds${suppressed() ? " · suppressed" : ""}`,
    cx - r * 0.5,
    cy + r * 0.62,
  );
  if (dist * T > Wp.range) {
    c.fillStyle = "#e08a70";
    c.fillText("out of range", cx - r * 0.5, cy + r * 0.62 + 16 * dpr);
  }
  c.restore();
}
const scopeBtn = document.getElementById("btn-scope");
scopeBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (!scopeInfo()) return;
  touchScope = !touchScope;
  scopeOff = { x: Math.cos(player.aimAng) * T * 6, y: Math.sin(player.aimAng) * T * 6 };
  scopeBtn.classList.toggle("on", touchScope);
  if (touchScope)
    tip(
      "scope",
      "Scope view: drag the left side to move the crosshair, ATTACK to shoot, SCOPE again to stop aiming.",
    );
});
setInterval(() => {
  if (!player) return;
  const has = !!scopeInfo() && !driving;
  document.body.classList.toggle("has-scope", has);
  if (!has && touchScope) {
    touchScope = false;
    scopeBtn.classList.remove("on");
  }
}, 300);

// ---------------- Attaching ----------------
function attBadge(s) {
  if (!s || !s.att) return "";
  const a = s.att;
  const t = (a.optic ? ATTACH[a.optic].x || "◉" : "") + (a.muzzle ? "▮" : "") + (a.light ? "✦" : "");
  return t ? `<span class="att">${t}</span>` : "";
}
function attachTo(wslot, aid) {
  const A = ATTACH[aid];
  if (!A.fits.includes(wslot.id)) {
    toast(`${ITEMS[aid].name} doesn't fit the ${ITEMS[wslot.id].name}.`);
    return;
  }
  wslot.att = wslot.att || {};
  const old = wslot.att[A.slot];
  takeItem(aid, 1);
  wslot.att[A.slot] = aid;
  if (old) addItem(old, 1);
  toast(`${ITEMS[aid].name} fitted to the ${ITEMS[wslot.id].name}.`);
  renderHotbar();
  if (invOpen) renderInvPanel();
}
function detach(wslot, slot) {
  const aid = wslot.att && wslot.att[slot];
  if (!aid) return;
  if (addItem(aid, 1)) {
    toast("No room in your bags.");
    return;
  }
  delete wslot.att[slot];
  toast(`Removed the ${ITEMS[aid].name}.`);
  renderHotbar();
  if (invOpen) renderInvPanel();
}
function attachUI(acts, sel, i) {
  // buttons under the selected item in the bag
  const add = (t, f) => {
    const b = document.createElement("button");
    b.textContent = t;
    b.onclick = () => {
      f();
      invSel = null;
      renderInvPanel();
    };
    acts.appendChild(b);
  };
  if (WEAPONS[sel.id] && slotsFor(sel.id).length) {
    const row = document.createElement("div");
    row.className = "attrow";
    row.textContent =
      "Attachments: " +
      slotsFor(sel.id)
        .map((sl) => `${ATT_SLOTS[sl]} — ${sel.att && sel.att[sl] ? ITEMS[sel.att[sl]].name : "none"}`)
        .join(" · ");
    acts.appendChild(row);
    for (const sl of slotsFor(sel.id)) {
      if (sel.att && sel.att[sl]) add(`Remove ${ITEMS[sel.att[sl]].name}`, () => detach(sel, sl));
    }
    for (const [aid, A] of Object.entries(ATTACH))
      if (A.fits.includes(sel.id) && hasItem(aid) && !(sel.att && sel.att[A.slot] === aid))
        add(`Fit ${ITEMS[aid].name}`, () => attachTo(sel, aid));
  }
  if (ATTACH[sel.id]) {
    const guns = inv.filter((s) => s && ATTACH[sel.id].fits.includes(s.id));
    if (!guns.length) {
      const row = document.createElement("div");
      row.className = "attrow";
      row.textContent = "Fits: " + ATTACH[sel.id].fits.map((w) => ITEMS[w].name).join(", ");
      acts.appendChild(row);
    }
    for (const g of guns)
      add(`Fit to ${ITEMS[g.id].name}${g.id === player.weapon ? " (equipped)" : ""}`, () =>
        attachTo(g, sel.id),
      );
  }
}
// found guns sometimes come with attachments
const _lootPropsAtt = lootProps;
lootProps = function (id) {
  const p = _lootPropsAtt(id);
  const r = Math.random(),
    att = {};
  if (id === "sniper") {
    if (r < 0.55) att.optic = "scope_8x";
    else if (r < 0.7) att.optic = "scope_12x";
    else if (r < 0.85) att.optic = "scope_4x";
  }
  if (id === "m4") {
    if (r < 0.25) att.optic = "red_dot";
    else if (r < 0.4) att.optic = "scope_4x";
    if (Math.random() < 0.12) att.light = "gun_light";
  }
  if (id === "ak47") {
    if (r < 0.18) att.optic = "red_dot";
    else if (r < 0.26) att.optic = "scope_4x";
  }
  if (id === "rifle" && r < 0.35) att.optic = "scope_4x";
  if (id === "pistol" && r < 0.12) att.light = "gun_light";
  if (Object.keys(att).length) p.att = att;
  return p;
};

// ---------------- Gun sprites ----------------
// Drawn pixel by pixel along the aim line: i = distance from the hand, off = sideways (+ = hangs below).
const GUNS = {
  pistol: {
    L: 5,
    parts: [
      [0, 5, 0, "#2b2d2f"],
      [1, 4, -1, "#3a3c3e"],
      [0, 1, 1, "#1e1e1e"],
      [0, 0, 2, "#1e1e1e"],
    ],
  },
  shotgun: {
    L: 11,
    parts: [
      [-3, 0, 0, "#5a3e28"],
      [-3, -2, 1, "#5a3e28"],
      [0, 3, 0, "#3a2e24"],
      [3, 11, 0, "#2a2a2a"],
      [4, 7, 1, "#6a4a30"],
      [0, 0, 1, "#3a2e24"],
    ],
  },
  rifle: {
    L: 13,
    parts: [
      [-4, 0, 0, "#6a4a2a"],
      [-4, -2, 1, "#6a4a2a"],
      [0, 5, 0, "#7a5430"],
      [5, 13, 0, "#3a3a3a"],
      [2, 2, -1, "#8a8a8a"],
      [0, 0, 1, "#6a4a2a"],
    ],
  },
  ak47: {
    L: 11,
    parts: [
      [-3, 0, 0, "#6a4424"],
      [-3, -2, 1, "#6a4424"],
      [0, 5, 0, "#2a2a2a"],
      [1, 4, -1, "#3a3a3a"],
      [5, 8, 0, "#7a5030"],
      [8, 11, 0, "#1e1e1e"],
      [8, 8, -1, "#2a2a2a"],
      [1, 1, 1, "#5a3a20"],
      [1, 1, 2, "#5a3a20"],
      [3, 3, 1, "#242424"],
      [3, 3, 2, "#242424"],
      [4, 4, 3, "#242424"],
    ],
  },
  m4: {
    L: 11,
    parts: [
      [-3, 0, 0, "#1e1f20"],
      [-3, -3, -1, "#1e1f20"],
      [-3, -1, 1, "#2a2c2e"],
      [0, 5, 0, "#2a2c2e"],
      [1, 4, -1, "#3a3c3e"],
      [5, 8, 0, "#33363a"],
      [5, 8, 1, "#2a2c2e"],
      [8, 11, 0, "#161616"],
      [1, 1, 1, "#1e1f20"],
      [1, 1, 2, "#1e1f20"],
      [3, 3, 1, "#3a3a3a"],
      [3, 3, 2, "#3a3a3a"],
      [3, 3, 3, "#3a3a3a"],
    ],
  },
  sniper: {
    L: 15,
    parts: [
      [-4, 0, 0, "#3a4030"],
      [-4, -1, 1, "#3a4030"],
      [-4, -4, -1, "#3a4030"],
      [0, 6, 0, "#2e3228"],
      [6, 15, 0, "#1e1e1e"],
      [3, 3, 1, "#242424"],
      [0, 0, 1, "#2e3228"],
      [11, 11, 1, "#2a2a2a"],
      [12, 12, 2, "#2a2a2a"],
    ],
  },
};
const _drawWeaponOld = drawWeapon;
drawWeapon = function (g, x, y, id, ang, att) {
  const G = GUNS[id];
  if (!G) {
    _drawWeaponOld(g, x, y, id, ang);
    return;
  }
  att = att || {};
  const c = Math.cos(ang),
    s = Math.sin(ang);
  let nx = -s,
    ny = c;
  if (ny < 0 || (Math.abs(ny) < 0.2 && nx < 0)) {
    nx = -nx;
    ny = -ny;
  }
  const hx = x + Math.round(c * 4),
    hy = y - 9 + Math.round(s * 3);
  const P = (i, off, col) => {
    g.fillStyle = col;
    g.fillRect(Math.round(hx + c * i + nx * off), Math.round(hy + s * i + ny * off), 1, 1);
  };
  const run = (a, b, off, col) => {
    for (let i = a; i <= b; i++) P(i, off, col);
  };
  for (const [a, b, off, col] of G.parts) run(a, b, off, col);
  const L = G.L;
  if (att.optic) {
    const o = att.optic;
    if (o === "red_dot") {
      run(2, 3, -1, "#1e1e1e");
      P(3, -2, "#1e1e1e");
      P(3, -1, "#e0302a");
    } else {
      const len = o === "scope_4x" ? 4 : o === "scope_8x" ? 6 : 8,
        st = o === "scope_12x" ? 0 : 1;
      run(st, st + len, -2, "#141414");
      P(st, -3, "#141414");
      P(st + len, -3, "#141414");
      P(st + len, -2, "#3a5a7a");
      run(st + 1, st + len - 1, -1, "#2a2a2a");
    }
  }
  if (att.muzzle) {
    const len = id === "pistol" ? 3 : 5;
    run(L + 1, L + len, 0, "#3a3a3a");
    run(L + 1, L + len, 1, "#2a2a2a");
  }
  if (att.light) {
    P(L - 2, 1, "#4a4a4a");
    P(L - 1, 1, "#4a4a4a");
    P(L - 1, 2, gunLightOn() ? "#fff2b0" : "#c8b878");
  }
};

// ---------------- Icons ----------------
{
  const mk = (f) => {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 16;
    const g = c.getContext("2d");
    f((x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    });
    return c.toDataURL();
  };
  ICONS.sniper = mk((p) => {
    p(0, 8, 4, 2, "#3a4030");
    p(0, 10, 2, 2, "#3a4030");
    p(4, 8, 4, 2, "#2e3228");
    p(8, 8, 8, 1, "#1e1e1e");
    p(4, 5, 6, 2, "#141414");
    p(4, 4, 1, 1, "#141414");
    p(9, 4, 1, 1, "#141414");
    p(6, 10, 1, 2, "#242424");
  });
  ICONS.sup_pistol = mk((p) => {
    p(2, 6, 12, 4, "#3a3a3a");
    p(2, 6, 12, 1, "#5a5a5a");
    p(13, 7, 1, 2, "#1a1a1a");
  });
  ICONS.sup_rifle = mk((p) => {
    p(1, 5, 14, 5, "#3a3a3a");
    p(1, 5, 14, 1, "#5a5a5a");
    p(4, 6, 1, 4, "#2a2a2a");
    p(8, 6, 1, 4, "#2a2a2a");
    p(14, 7, 1, 1, "#111");
  });
  ICONS.red_dot = mk((p) => {
    p(3, 8, 10, 4, "#2a2a2a");
    p(5, 4, 6, 5, "#1e1e1e");
    p(7, 5, 2, 3, "#3a5a7a");
    p(8, 6, 1, 1, "#ff3a2a");
  });
  const scope = (len, bell) =>
    mk((p) => {
      p(8 - len / 2, 7, len, 3, "#1e1e1e");
      p(8 - len / 2 - 1, 6 - bell, 3, 5 + bell * 2, "#1e1e1e");
      p(8 + len / 2 - 2, 6 - bell, 3, 5 + bell * 2, "#1e1e1e");
      p(8 + len / 2, 7 - bell, 1, 3 + bell * 2, "#3a6a9a");
      p(6, 10, 1, 2, "#2a2a2a");
      p(10, 10, 1, 2, "#2a2a2a");
    });
  ICONS.scope_4x = scope(6, 0);
  ICONS.scope_8x = scope(9, 1);
  ICONS.scope_12x = scope(12, 1);
  ICONS.gun_light = mk((p) => {
    p(3, 6, 9, 5, "#3a3a3a");
    p(12, 5, 2, 7, "#4a4a4a");
    p(13, 6, 1, 5, "#fff2b0");
    p(5, 11, 3, 2, "#2a2a2a");
  });
}
