"use strict";
// =====================================================================
// AFTER LIGHT v1.13 — smarter human enemies (bandits, faction soldiers,
// raiding parties). Zombies keep their own simple, relentless behaviour.
//  · Gunmen keep a distance that suits their weapon, strafe sideways and
//    zig-zag instead of walking straight at you, and shoot on the move.
//  · They use cover: after a burst, while reloading or when hurt they
//    duck behind walls, cars, trees and furniture, then pop out again.
//  · Groups spread out and come at you from the sides.
//  · They react when you aim at them, and badly hurt ones may run.
//  · Melee fighters weave in, lunge, and step back after a swing.
// Loaded after anim.js.
// =====================================================================
const AI_BAND = {
  shotgun: [3, 6],
  dbshotgun: [3, 6],
  pistol: [5, 9],
  revolver: [5, 9],
  smg: [4, 8],
  sniper: [12, 20],
  m82: [14, 22],
  svd: [11, 18],
  mosin: [11, 18],
  rifle: [9, 15],
  crossbow: [7, 12],
};
const AI_MAG = {
  shotgun: 5,
  dbshotgun: 2,
  pistol: 8,
  revolver: 6,
  smg: 20,
  ak47: 20,
  m4: 20,
  battle: 12,
  sks: 10,
  svd: 8,
  mosin: 5,
  rifle: 5,
  sniper: 5,
  m82: 5,
  crossbow: 1,
};
function aiBand(id) {
  const W = WEAPONS[id];
  if (AI_BAND[id]) return AI_BAND[id];
  if (!W || !W.ranged) return [0, 1.2];
  const r = W.range / T;
  return [Math.max(4, r * 0.25), Math.max(7, r * 0.45)];
}
function aiSee(r, foe) {
  return los(r.x, r.y - 10, foe.x, foe.y - 10);
}
function coverSpot(r, foe) {
  // a free tile near r that the foe can't see
  if (r.cover && r.coverT > 0) {
    const c = r.cover;
    if (!los(foe.x, foe.y - 10, c.x, c.y - 10)) return c;
  }
  const tx = Math.floor(r.x / T),
    ty = Math.floor((r.y - 3) / T);
  let best = null,
    bs = 1e9;
  for (let k = 0; k < 28; k++) {
    const dx = Math.round((Math.random() * 2 - 1) * 6),
      dy = Math.round((Math.random() * 2 - 1) * 6),
      x = tx + dx,
      y = ty + dy;
    if (!inB(x, y) || !walk[idx(x, y)]) continue;
    const cx = x * T + 8,
      cy = y * T + 12;
    if (los(foe.x, foe.y - 10, cx, cy - 10)) continue;
    const dF = Math.hypot(cx - foe.x, cy - foe.y),
      s = Math.hypot(dx, dy) + (dF < 3 * T ? 20 : 0);
    if (s < bs) {
      bs = s;
      best = { x: cx, y: cy };
    }
  }
  r.cover = best;
  r.coverT = 3;
  return best;
}
function playerAimingAt(r) {
  if (!(aiming || attackHeld) || driving) return false;
  const W = WEAPONS[player.weapon];
  if (!W || !W.ranged) return false;
  const a = Math.atan2(r.y - player.y, r.x - player.x);
  let d = Math.abs(a - player.aimAng);
  if (d > Math.PI) d = 2 * Math.PI - d;
  return d < 0.18 && Math.hypot(r.x - player.x, r.y - player.y) < W.range;
}
function tacticalChase(r, foe, dt) {
  const W = WEAPONS[r.weapon] || WEAPONS.knife,
    dx = foe.x - r.x,
    dy = foe.y - r.y,
    d = Math.hypot(dx, dy),
    ang = Math.atan2(dy, dx);
  if (r.aid === undefined) r.aid = Math.floor(Math.random() * 1000);
  if (!(d > 0)) return;
  r.coverT = (r.coverT || 0) - dt;
  r.strafeT = (r.strafeT || 0) - dt;
  r.aimP = (r.aimP || 0) - dt;
  if (r.flank === undefined)
    r.flank = ((r.aid % 3) - 1) * (0.7 + Math.random() * 0.4) || (Math.random() < 0.5 ? -0.6 : 0.6);
  if (!r.sdir || r.strafeT <= 0) {
    r.sdir = Math.random() < 0.5 ? -1 : 1;
    r.strafeT = 0.8 + Math.random() * 1.7;
  }
  const face = () => {
    r.face = faceFromAng(ang);
  };
  // badly hurt: some break and run
  if (r.hp < r.max * 0.3 && r.fleeRoll === undefined) r.fleeRoll = Math.random() < 0.45;
  if (r.fleeRoll && r.hp < r.max * 0.3 && r.camp < 0) {
    const fx = r.x - (dx / d) * 10 * T,
      fy = r.y - (dy / d) * 10 * T;
    moveRaiderTo(r, fx, fy, dt, 1.15);
    if (d > 22 * T) {
      r.state = "search";
      r.foe = null;
      r.lastX = fx;
      r.lastY = fy;
      r.seenT = 8;
    }
    return;
  }
  const ranged = W.ranged && !(r.ammo !== undefined && r.ammo <= 0);
  if (!ranged) {
    // ---- melee: weave in, lunge, back off
    if (r.wind > 0 || d < 20) {
      const busy = personWeaponAttack(r, foe, dt);
      if (r.swingT > 0) {
        r.backT = 0.35;
      }
      if (busy) {
        r.moving = false;
        face();
        return;
      }
    }
    if (r.backT > 0) {
      r.backT -= dt;
      moveRaiderTo(r, r.x - (dx / d) * 2 * T, r.y - (dy / d) * 2 * T, dt, 0.9);
      face();
      return;
    }
    const weave =
        d > 3 * T ? Math.sin(performance.now() / 260 + r.aid) * Math.min(2.2, (d / T) * 0.25) * T : 0,
      lunge = d < 4 * T ? 1.35 : 1;
    const px = -dy / d,
      py = dx / d;
    moveRaiderTo(
      r,
      foe.x + px * (weave + r.flank * Math.min(d * 0.4, 4 * T)),
      foe.y + py * (weave + r.flank * Math.min(d * 0.4, 4 * T)),
      dt,
      lunge,
    );
    return;
  }
  // ---- guns
  if (r.mag === undefined) r.mag = AI_MAG[r.weapon] || 8;
  if (r.reloadT > 0) {
    r.reloadT -= dt;
    const c = coverSpot(r, foe);
    if (c) moveRaiderTo(r, c.x, c.y, dt, 1.1);
    else
      moveRaiderTo(
        r,
        r.x - (dx / d) * 3 * T + (-dy / d) * r.sdir * 2 * T,
        r.y - (dy / d) * 3 * T + (dx / d) * r.sdir * 2 * T,
        dt,
        1,
      );
    if (r.reloadT <= 0) r.mag = AI_MAG[r.weapon] || 8;
    return;
  }
  const [b0, b1] = aiBand(r.weapon),
    dT = d / T,
    see = aiSee(r, foe),
    hurt = r.hp < r.max * 0.55;
  // shoot when ready (a short aim pause, then keep moving)
  if (r.aimP > 0) {
    r.moving = false;
    face();
    return;
  }
  if (see && r.cd <= 0 && d < W.range * 0.7) {
    const before = r.cd;
    personWeaponAttack(r, foe, dt);
    if (r.cd > before) {
      r.mag--;
      r.aimP = 0.18 + Math.random() * 0.15;
      r.inCover = foe === player && Math.random() < (hurt ? 0.75 : 0.3);
      if (r.mag <= 0) {
        r.reloadT = 1.6 + Math.random() * 0.8;
        window.SFX?.cue29("load_"+r.weapon,r.x,r.y,18,.4);
      }
      r.peekT = 0;
      return;
    }
  }
  // between shots: hurt or just fired → cover; otherwise hold the band, strafe and zig-zag
  const dodge = playerAimingAt(r);
  if (r.inCover && foe === player) {
    const c = coverSpot(r, foe);
    if (c) {
      r.inCover = true;
      if (Math.hypot(c.x - r.x, c.y - r.y) > 6) moveRaiderTo(r, c.x, c.y, dt, 1.1);
      else {
        r.moving = false;
        face();
      }
      r.peekT = (r.peekT || 0) + dt;
      if (r.peekT > 1.2 + Math.random() * 1.5 && r.cd <= 0) {
        r.inCover = false;
        r.peekT = 0;
        r.coverT = 0;
      }
      return;
    }
    r.inCover = false;
  }
  const px = -dy / d,
    py = dx / d;
  let gx,
    gy,
    sp = 1;
  if (dT > b1 || !see) {
    // close in, coming from the side, weaving
    const off = r.flank * Math.min(d * 0.5, 6 * T) + Math.sin(performance.now() / 420 + r.aid) * 1.6 * T;
    gx = foe.x - (dx / d) * b0 * T + px * off;
    gy = foe.y - (dy / d) * b0 * T + py * off;
    sp = 0.95;
  } else if (dT < b0) {
    gx = r.x - (dx / d) * 3 * T + px * r.sdir * 2 * T;
    gy = r.y - (dy / d) * 3 * T + py * r.sdir * 2 * T;
    sp = 1;
  } // too close: back off at an angle
  else {
    const s = (dodge ? 3.2 : 2.2) * T;
    gx = r.x + px * r.sdir * s + (dx / d) * (Math.random() - 0.5) * T;
    gy = r.y + py * r.sdir * s + (dy / d) * (Math.random() - 0.5) * T;
    sp = dodge ? 1.15 : 0.8;
  } // in the band: strafe
  moveRaiderTo(r, gx, gy, dt, sp);
  face();
}
