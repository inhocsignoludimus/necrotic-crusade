"use strict";
// =====================================================================
// AFTER LIGHT — the Lawyer profession (v1.6)
// A talker: better prices (buys 20% cheaper, sells 25% higher),
// recruits survivors with words instead of food, calms hostile survivors
// and can talk raiders — or a whole gang, even militia guards — out of a
// fight, or pay them off. Walk up to a raider and press E / USE.
// Loaded last.
// =====================================================================
PROFESSIONS.lawyer.soon = false;
PROFESSIONS.lawyer.desc =
  "Talks people down: better trade prices, recruits with words, calms angry survivors and can talk raiders out of a fight";
document.querySelectorAll('.prof[data-id="lawyer"]').forEach((d) => {
  const em = d.querySelector("em");
  if (em) em.remove();
  const sp = d.querySelector("span");
  if (sp) sp.textContent = PROFESSIONS.lawyer.desc;
});

function isLawyer() {
  return !!(player && player.professions && player.professions.includes("lawyer"));
}
function raiderName(r) {
  const c = r.camp >= 0 ? camps[r.camp] : null;
  return c && c.kind === "faction" ? "Militia guard" : c && c.kind === "base" ? "Deserter" : "Raider";
}
function raiderGroup(r) {
  // the raider plus their friends close by (same camp, or the same roaming gang)
  return raiders.filter(
    (o) =>
      (!o.zed && o === r) ||
      (!o.zed &&
        !o.calm &&
        Math.hypot(o.x - r.x, o.y - r.y) < 7 * T &&
        (o.camp === r.camp || (o.camp < 0 && r.camp < 0))),
  );
}
function calmGroup(g) {
  for (const o of g) {
    o.calm = true;
    o.parley = true;
    o.foe = null;
    o.wind = 0;
    o.alertT = 0;
    if (o.state === "guard" || o.camp >= 0) {
      o.state = "guard";
      o.hx = o.hx || o.x;
      o.hy = o.hy || o.y;
      continue;
    }
    const a = Math.atan2(o.y - player.y, o.x - player.x);
    o.state = "raid";
    o.tx = o.x + Math.cos(a) * 90 * T;
    o.ty = o.y + Math.sin(a) * 90 * T;
    o.path = null;
  }
}
// lawyers can talk to raiders: they show up as someone to talk to
const _npcNearL = npcNear;
npcNear = function () {
  const n = _npcNearL();
  if (n || !isLawyer() || driving) return n;
  let best = null,
    bd = 4 * T;
  for (const r of raiders) {
    if (r.zed || r.calm || r.parley || r.hp <= 0) continue;
    const d = Math.hypot(r.x - player.x, r.y - player.y);
    if (d < bd && los(player.x, player.y - 10, r.x, r.y - 10)) {
      bd = d;
      best = r;
    }
  }
  if (best && !best.name) best.name = raiderName(best);
  return best;
};
const _talkToL = talkTo;
talkTo = function (n) {
  // raiders (only lawyers get here)
  if (raiders.includes(n) && !n.zed) {
    const g = raiderGroup(n),
      many = g.length > 1,
      who = many ? `${n.name} and ${g.length - 1} other${g.length > 2 ? "s" : ""}` : n.name;
    const tough =
      n.camp >= 0 && camps[n.camp] && (camps[n.camp].kind === "faction" || camps[n.camp].kind === "base");
    const chance = Math.max(0.15, ((tough ? 0.35 : 0.6) * mod("persuasion")) / 1.4 - (g.length - 1) * 0.05);
    const bribe = Math.min(800, Math.round((tough ? 80 : 40) * g.length + wallet() * 0.08));
    const acts = [
      [`"Easy. Nobody needs to die over this. Hear me out."`, null],
      [
        `Talk ${many ? "them" : "them"} down (about ${Math.round(chance * 100)}% chance)`,
        () => {
          if (Math.random() < chance) {
            calmGroup(g);
            toast(
              tough
                ? `${who}: "Fine. Walk through — slowly."`
                : `${who} lower${many ? "" : "s"} the weapon${many ? "s" : ""} and back${many ? "" : "s"} off.`,
            );
          } else {
            for (const o of g) {
              o.parley = true;
              o.calm = false;
              o.state = "chase";
              o.foe = player;
              o.lastX = player.x;
              o.lastY = player.y;
              o.alertT = 0.6;
            }
            toast(`${n.name}: "Nice try, counsellor."`);
          }
        },
      ],
    ];
    if (wallet() >= bribe)
      acts.push([
        `Pay them off — $${bribe}`,
        () => {
          takeItem("cash", bribe);
          calmGroup(g);
          toast(`${who} take${many ? "" : "s"} the money and let${many ? "" : "s"} you go.`);
        },
      ]);
    else acts.push([`Pay them off — $${bribe} (you don't have it)`, null]);
    acts.push(["Never mind", () => {}]);
    openActions(`${who} — ${tough ? "armed guards" : "raiders"}`, acts);
    return;
  }
  // angry survivors can be calmed down
  if (isLawyer() && n.state === "hostile" && !n.dead && !n.parley) {
    openActions(n.name, [
      ["They want you dead.", null],
      [
        "Talk them down (persuade)",
        () => {
          n.parley = true;
          if (Math.random() < (0.6 * mod("persuasion")) / 1.4) {
            n.state = "idle";
            n.foe = null;
            toast(`${n.name}: "...Alright. Alright. Just keep your distance."`);
          } else toast(`${n.name} isn't listening.`);
        },
      ],
      ["Never mind", () => {}],
    ]);
    return;
  }
  _talkToL(n);
};
// a calmed raider leaves you alone — unless you start shooting
const _nearestFoeL = nearestFoe;
nearestFoe = function (a, range) {
  if (!a || !a.calm) return _nearestFoeL(a, range);
  const keep = driving;
  let f = null;
  driving = driving || { x: -1e9, y: -1e9 };
  try {
    f = _nearestFoeL(a, range);
  } finally {
    driving = keep;
  }
  return f === player ? null : f;
};
const _updateRaiderL = updateRaider;
updateRaider = function (r, dt) {
  if (r.calm && !r.zed) {
    if (r.foe === player) r.foe = null;
    if (r.state === "chase" && !r.foe) r.state = r.camp >= 0 ? "guard" : "raid";
  }
  _updateRaiderL(r, dt);
  if (r.calm && r.foe === player) {
    r.foe = null;
    r.state = r.camp >= 0 ? "guard" : "raid";
    r.wind = 0;
  }
};
const _damageRaiderL = damageRaider;
damageRaider = function (r, dmg, ang, knock, src) {
  if (r.calm && (src || player) === player) {
    for (const o of raiders)
      if (o.calm && !o.zed && Math.hypot(o.x - r.x, o.y - r.y) < 12 * T) {
        o.calm = false;
        o.state = "chase";
        o.foe = player;
      }
  }
  _damageRaiderL(r, dmg, ang, knock, src);
};
// a hint the first time a lawyer meets raiders
const _lifeTickL = lifeTick;
lifeTick = function (dt) {
  _lifeTickL(dt);
  if (
    isLawyer() &&
    raiders.some((r) => !r.zed && !r.calm && Math.hypot(r.x - player.x, r.y - player.y) < 10 * T)
  )
    tip(
      "lawyer",
      "You're a lawyer: walk up to a raider and press E / USE to talk. You can talk them (and their friends) out of a fight, or pay them off. It also works on angry survivors.",
    );
};
