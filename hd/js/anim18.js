"use strict";
// =====================================================================
// AFTER LIGHT v1.12 — characters hold their weapons.
//  · Arms reach the weapon: one hand on the grip, the other on the
//    handguard (rifles/shotguns) or both on the pistol / the bat handle.
//  · Aiming raises the gun to the shoulder, at eye line; otherwise it's
//    carried low and ready. Seen from the front the elbows go out; from
//    behind the forearms reach forward.
//  · Guns get light and shade, kick back when fired, flash at the muzzle;
//    melee leaves a short swing trail. Same code for the player, recruits,
//    bandits, faction soldiers, police and traders' guards.
// Loaded last.
// =====================================================================
const _drawWeaponN = drawWeapon;
// Use the same barrel normal as attach.js and snap only the final pixel.
function grips18(id,len,x,y,c,s){
 const flip=c<0||(Math.abs(c)<.2&&s>0)?-1:1;
 const at=(u,v)=>[Math.round(x+c*u-flip*s*v),Math.round(y+s*u+flip*c*v)];
 const long=id==="ak47"||id==="m4",compact=id==="pistol"||id==="revolver"||len<6;
 const palm=long?7:id==="shotgun"?6:Math.min(len-2,Math.max(4,Math.round(len*.55)));
 return [at(long?1:0,long?1.6:1.2),compact?at(1.65,1.6):at(palm,1.15)]
}
function palm18(g,H,L,dir,front){
 const [u,v]=H;
 g.fillStyle=darkHex(L.skin,.53);g.fillRect(u-1,v,2,2);
 g.fillStyle=L.skin;g.fillRect(u-1,v,2,1);
 g.fillRect(u-(dir<0?1:0),v-1,1,1);
 g.fillStyle=front?"#ffefc45e":"#ffe2b344";g.fillRect(u-1,v,1,1)
}
const TWO_HAND_MELEE = new Set([
  "bat",
  "spiked_bat",
  "fire_axe",
  "sledge",
  "golf_club",
  "pipe",
  "crowbar",
  "shovel",
  "pickaxe",
  "axe",
]);
drawWeapon = function (g, x, y, id, ang, att) {
  const h = CUR_H,
    Wp = WEAPONS[id];
  // Only for carriage. Shooting, sights and recoil use the original pipeline.
  if (ARMS2 && h && Wp?.ranged && GUNS[id] && !h.aim && !h.muzzle && !h.kick) {
    const side = h.face === "left" || h.face === "right",
      back = h.face === "up",
      sign = h.face === "left" ? -1 : 1;
    const fast = h.sprint ?? h.act?.sprint03,
      small = id === "pistol" || id === "revolver";
    const swing = h.moving ? Math.sin(h.phase*2-.45)*(fast?.045:.025) : 0;
    const angle = (side ? (fast ? 0.19 : 0.33) : back ? -0.31 : fast ? 0.14 : 0.26)+swing;
    const a = sign === 1 ? angle : Math.PI - angle,
      c = Math.cos(a),
      s = Math.sin(a);
    const bx = x + (side ? sign * (small ? 4 : fast ? 1 : 2) : small ? -1 : -3),
      by = y - (side ? (fast ? 12 : 11) : back ? 12 : 11);
    const ox = bx - Math.round(c * 4),
      oy = by + 9 - Math.round(s * 3);
    const L = h.flash ? FLASH_LOOK : h.look;
    const [grip,support]=grips18(id,GUNS[id].L,bx,by,c,s);
    const arm = (H, far) => {
      const [tx, ty] = H,
        dx = side ? (far ? 1 : -1) * sign : far ? 4 : -5;
      const ex = side ? x + sign * (far ? 3 : fast ? -2 : -1) : x + (far ? 5 : -6);
      const ey = Math.min(y - 6, ty + (far ? 1 : 2));
      line2(g, x + dx, y - 13, ex, ey, L.jacketD, 2);
      line2(g, ex, ey, tx - (sign>0?1:0), ty, far ? L.jacketD : L.jacket, 2);
      g.fillStyle = "#332f2b";
      g.fillRect(tx - (far && !side ? 0 : sign > 0 ? 2 : 0), ty, 2, 2);
    };
    if (!back) {
      arm(support, true);
      arm(grip, false);
    }
    _drawWeaponN(g, ox, oy, id, a, att);
    shadeGun(g, ox, oy, id, a);
    if (!back){palm18(g,support,L,sign,true);palm18(g,grip,L,sign,false)}
    return;
  }
  if (h && Wp?.ranged && !h.aim) {
    const fast = h.sprint ?? h.act?.sprint03;
    if (h.face === "down") ang = fast ? 0.36 : 0.52;
    if (h.face === "up") ang = -0.42;
    if (h.face === "left" || h.face === "right")
      ang = h.face === "left" ? Math.PI - (fast ? 0.28 : 0.44) : fast ? 0.28 : 0.44;
  }
  if (!ARMS2 || !h || !Wp || !Wp.len || id === "fists" || h.face === "up") {
    if (h && h.face === "up" && ARMS2 && Wp && Wp.len) {
      const kk = (h.kick || 0) * 2.2,
        rr = WEAPONS[id].ranged && h.aim ? 2 : 0;
      _drawWeaponN(g, x - Math.cos(ang) * kk, y - Math.sin(ang) * kk - rr, id, ang, att);
      shadeGun(g, x, y - rr, id, ang);
      return;
    }
    _drawWeaponN(g, x, y, id, ang, att);
    return;
  }
  const L = h.flash ? FLASH_LOOK : h.look,
    f = h.face,
    c = Math.cos(ang),
    s = Math.sin(ang);
  const kick = (h.kick || 0) * 2.2,
    bob = h.moving ? Math.round(Math.sin(h.phase * 2) * 0.6) : 0;
  // aiming a gun: raised to the shoulder, at eye line (stock in the shoulder, cheek on the stock)
  const side = f === "left" || f === "right",
    pist = id === "pistol" || id === "revolver";
  const raise = Wp.ranged && h.aim ? (side ? (pist ? 4 : 5) : 3) : 0,
    tuck = raise && side && !pist ? 1 : 0;
  const ox = x - c * (kick + tuck),
    oy = y - s * kick + bob - raise;
  const hx = ox + Math.round(c * 4),
    hy = oy - 9 + Math.round(s * 3);
  const GL = typeof GUNS !== "undefined" && GUNS[id] ? GUNS[id].L : Wp.len;
  const [grip,fore]=Wp.ranged&&GUNS[id]?grips18(id,GL,hx,hy,c,s):
    [[hx+c,hy+s+1],TWO_HAND_MELEE.has(id)?[hx+c*3.5,hy+s*3.5+1]:null];
  // shoulders
  let sh;
  const shY = y - 13 + bob - (raise ? 1 : 0);
  if (f === "left" || f === "right") {
    const m = f === "left" ? -1 : 1;
    sh = [
      [x + m * 1, shY],
      [x - m * 1, shY],
    ];
  } else
    sh = [
      [x - 4, shY],
      [x + 3, shY],
    ];
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let sG = sh[0],
    sF = sh[1];
  if (d(sh[1], grip) < d(sh[0], grip)) {
    sG = sh[1];
    sF = sh[0];
  }
  const sleeve = L.jacketD || "#333",
    skin = L.skin;
  const backArm = fore && (f === "up" ? true : false);
  // far arm first (behind the gun)
  const farIsFore = f === "left" || f === "right";
  const sleeveArm = (S, H) => {
    const ex = Math.round(S[0] * 0.58 + H[0] * 0.42),
      ey = Math.round(Math.max(S[1], H[1]) + (side ? (h.aim ? 2 : 1) : 0));
    line2(g, S[0], S[1], ex, ey, sleeve, 2);
    line2(g, ex, ey, H[0] - 1, H[1] - 1, L.jacket, 2);
    g.fillStyle = "#18181988";
    g.fillRect(ex, ey + 1, 2, 1);
  };
  const hand = (H) => {
    if(Wp.ranged&&GUNS[id])return palm18(g,H,L,c<0?-1:1,H===fore);
    g.fillStyle = skin;
    g.fillRect(Math.round(H[0] - 1), Math.round(H[1] - 1), 2, 2);
  };
  // sleeves go behind the weapon, hands on top of it — keeps the gun's silhouette readable
  if (f === "down") {
    // elbows out: shoulder → elbow → hand
    const el = (S, H, dir) => [S[0] + (dir < 0 ? 0 : 0), (S[1] + H[1]) / 2 + 1];
    const eG = el(sG, grip, sG[0] < x ? -1 : 1);
    sleeveArm(sG, eG);
    sleeveArm(eG, grip);
    if (fore) {
      const eF = el(sF, fore, sF[0] < x ? -1 : 1);
      sleeveArm(sF, eF);
      sleeveArm(eF, fore);
    } else sleeveArm(sF, [sF[0], sF[1] + 6]);
  } else {
    sleeveArm(sG, grip);
    if (fore) sleeveArm(sF, fore);
    else sleeveArm(sF, [sF[0] + (f === "left" ? -1 : 1), sF[1] + 6]);
  }
  _drawWeaponN(g, ox, oy, id, ang, att);
  shadeGun(g, ox, oy, id, ang);
  hand(grip);
  if (fore) hand(fore);
  else if (f === "down") {
    hand([sF[0] + 1, sF[1] + 6]);
  }
  // muzzle flash
  if (h.muzzle && !window.NC_SEM_CLARAO) {
    const mx = hx + c * (GL + 2),
      my = hy + s * (GL + 2);
    g.fillStyle = "rgba(255,220,120,.95)";
    g.fillRect(Math.round(mx - 1), Math.round(my - 1), 3, 3);
    g.fillStyle = "rgba(255,250,220,1)";
    g.fillRect(Math.round(mx), Math.round(my), 1, 1);
    g.fillStyle = "rgba(255,170,60,.8)";
    g.fillRect(Math.round(mx + c * 3), Math.round(my + s * 3), 2, 2);
    g.fillRect(Math.round(mx - s * 2), Math.round(my + c * 2), 1, 1);
    g.fillRect(Math.round(mx + s * 2), Math.round(my - c * 2), 1, 1);
  }
  // swing smear
  if (h.smear) {
    g.fillStyle = "rgba(255,255,255,.28)";
    for (let t = -0.9; t <= 0; t += 0.09) {
      const a2 = ang + t,
        r = Wp.len + 4;
      g.fillRect(Math.round(hx + Math.cos(a2) * r), Math.round(hy + Math.sin(a2) * r), 2, 2);
    }
  }
};

// light from above: lighter top edge, darker underside, a glint on metal
function shadeGun(g, x, y, id, ang) {
  const G = typeof GUNS !== "undefined" && GUNS[id];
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
  if (!G) {
    const Wp = WEAPONS[id];
    g.fillStyle = "rgba(255,255,255,.35)";
    for (let i = Math.max(2, Wp.len - 4); i <= Wp.len; i += 2)
      g.fillRect(Math.round(hx + c * i), Math.round(hy + s * i), 1, 1);
    return;
  }
  const top = new Map(),
    bot = new Map();
  for (const [a, b, off] of G.parts)
    for (let i = a; i <= b; i++) {
      if (!top.has(i) || off < top.get(i)) top.set(i, off);
      if (!bot.has(i) || off > bot.get(i)) bot.set(i, off);
    }
  g.fillStyle = "rgba(255,255,255,.22)";
  for (const [i, off] of top)
    g.fillRect(Math.round(hx + c * i + nx * off), Math.round(hy + s * i + ny * off), 1, 1);
  g.fillStyle = "rgba(0,0,0,.28)";
  for (const [i, off] of bot)
    if (off !== top.get(i))
      g.fillRect(Math.round(hx + c * i + nx * off), Math.round(hy + s * i + ny * off), 1, 1);
  g.fillStyle = "rgba(255,255,255,.55)";
  const gi = Math.round(G.L * 0.7);
  if (top.has(gi))
    g.fillRect(Math.round(hx + c * gi + nx * top.get(gi)), Math.round(hy + s * gi + ny * top.get(gi)), 1, 1);
}

// seen from behind: both elbows out, forearms angled up and in toward the weapon held in front
function drawBackArms(g, x, y, h, st) {
  const L = h.flash ? FLASH_LOOK : h.look,
    sl = L.jacketD || "#333",
    Wp = WEAPONS[h.weapon] || {},
    aim = Wp.ranged && h.aim;
  const bob = h.moving ? Math.round(Math.sin(h.phase * 2) * 0.6) : 0,
    up = aim ? 2 : 0;
  // shoulder → elbow (out) → forearm reaching forward/in toward the weapon, hands hidden in front of the body
  for (const d of [-1, 1]) {
    const sx = x + (d < 0 ? -5 : 4),
      sy = y - 13 + bob,
      ex = sx,
      ey = sy + 3 - up,
      hx = x + (d < 0 ? -4 : 3),
      hy = sy - 1 - up;
    line2(g, sx, sy, ex, ey, sl, 2);
    line2(g, ex, ey, hx, hy, sl, 2);
    g.fillStyle = darkHex(sl, 0.75);
    g.fillRect(ex, ey + 1, 2, 1);
  }
}

// ---------------- who is aiming, firing, swinging ----------------
const _pwaA = personWeaponAttack;
personWeaponAttack = function (a, tgt, dt) {
  const before = a.cd;
  const r = _pwaA(a, tgt, dt);
  if (a.cd > before + 0.05 && WEAPONS[a.weapon] && WEAPONS[a.weapon].ranged) a.shotAt = performance.now();
  return r;
};
function animFlags(h) {
  const A = h.act,
    Wp = WEAPONS[h.weapon];
  h.aim = false;
  h.kick = 0;
  h.muzzle = false;
  h.smear = false;
  if (!A || !Wp) return;
  const now = performance.now();
  if (A === player) {
    h.aim = !!Wp.ranged && (aiming || attackHeld || player.atkCd > 0);
    const t = now - (typeof lastShotAt !== "undefined" ? lastShotAt : 0);
    if (Wp.ranged && t < 140) h.kick = 1 - t / 140;
    h.muzzle = player.flashT > 0;
    h.smear = !!player.swing;
    return;
  }
  if (Wp.ranged) {
    const busy = A.state === "chase" || (A.shotAt && now - A.shotAt < 1500);
    if (busy && A.aimAng !== undefined) {
      h.aim = true;
      h.wAng = A.aimAng;
      h.face = faceFromAng(A.aimAng);
    }
    if (A.shotAt) {
      const t = now - A.shotAt;
      if (t < 140) h.kick = 1 - t / 140;
      if (t < 70) h.muzzle = true;
    }
  } else h.smear = (A.swingT || 0) > 0;
}
const _drawHumanA = drawHuman;
drawHuman = function (g, x, y, h) {
  try {
    animFlags(h);
    if (h.labAim) h.aim = true;
  } catch (e) {}
  _drawHumanA(g, x, y, h);
};
