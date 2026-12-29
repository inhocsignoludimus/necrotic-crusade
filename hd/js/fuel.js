"use strict";
// =====================================================================
// AFTER LIGHT v1.14 — gas station pumps work.
//  · Park next to a pump, get out, press E on the pump: it fills the tank of
//    the vehicle beside it. No gas can needed. You can also fill empty cans.
//  · Each pump has its own underground reserve (enough for a few tanks);
//    when it's dry, it's dry — find another station.
// Loaded after ai.js.
// =====================================================================
ACT_TYPES.add("pump");
let PUMPS = {}; // pump id -> fuel left (in tank-percent points); untouched pumps use their default
const PUMP_CAN = 40; // one full can = 40% of a tank (same as refuelling from a can)
function pumpLeft(o) {
  if (PUMPS[o.id] !== undefined) return PUMPS[o.id];
  const r = mulberry32((o.id || 0) * 7919 + 11);
  return r() < 0.12 ? 0 : Math.round(120 + r() * 260);
}
function pumpVehicle(o) {
  const px = o.x * T + 8,
    py = o.y * T + 8;
  let best = null,
    bd = 5 * T;
  for (const v of vehicles) {
    const K = VEH_KINDS[v.kind];
    if (!K || K.trailer || v.flying) continue;
    const d = Math.hypot(v.x - px, v.y - py);
    if (d < bd) {
      bd = d;
      best = v;
    }
  }
  return best;
}
const _useDeviceP = useDevice;
useDevice = function (o) {
  if (o.type !== "pump") {
    _useDeviceP(o);
    return;
  }
  const left = pumpLeft(o),
    v = pumpVehicle(o),
    acts = [];
  const gauge =
    left <= 0
      ? "Dry — the underground tank is empty."
      : `Reserve: about ${Math.max(1, Math.round((left / 100) * 10) / 10)} tank${left >= 150 ? "s" : ""} of fuel left.`;
  acts.push([gauge, null]);
  if (left > 0) {
    if (v) {
      const K = VEH_KINDS[v.kind],
        need = Math.max(0, 100 - v.fuel);
      acts.push([
        need < 1
          ? `${K.name}: tank already full`
          : `Fill the ${K.name} (${Math.round(v.fuel)}% → ${Math.round(Math.min(100, v.fuel + left))}%)`,
        need < 1
          ? null
          : () => {
              const put = Math.min(need, left);
              v.fuel = Math.min(100, v.fuel + put);
              PUMPS[o.id] = left - put;
              window.SFX && SFX.ui && SFX.ui();
              time += put / 400;
              toast(
                `Filled the ${K.name} — ${Math.round(v.fuel)}%.${PUMPS[o.id] <= 0 ? " The pump coughs and runs dry." : ""}`,
              );
            },
      ]);
    } else acts.push(["Park a vehicle next to the pump to fill it up.", null]);
    if (hasItem("gascan_e"))
      acts.push([
        `Fill an empty gas can`,
        () => {
          const l = pumpLeft(o);
          if (l < PUMP_CAN) {
            toast("Not enough left in the pump to fill a can.");
            return;
          }
          takeItem("gascan_e", 1);
          addItem("gascan", 1);
          PUMPS[o.id] = l - PUMP_CAN;
          toast("Gas can filled.");
        },
      ]);
  }
  acts.push(["Leave it", () => {}]);
  openActions("⛽ Gas pump", acts);
  tip(
    "pump",
    "Gas pumps still have fuel underground. Park next to one, get out and press E on the pump to fill the tank. Each pump runs dry eventually.",
  );
};
// save / load
const _serializeP = serialize;
serialize = function () {
  const s = _serializeP();
  s.pumps = PUMPS;
  return s;
};
const _applySaveP = applySave;
applySave = function (s) {
  PUMPS = {};
  _applySaveP(s);
  PUMPS = s.pumps || {};
};
const _startGameP = startGame;
startGame = function () {
  PUMPS = {};
  _startGameP();
};
document.getElementById("btn-start").onclick = () => startGame();

// ---------------- bodies go away once searched ----------------
// (v1.14.2) A body you've searched is removed from the world, so it no longer blocks building.
// Whatever didn't fit in your bags is already left on the ground as a pile by the search.
const _finishSearchB = finishSearch;
finishSearch = function (o) {
  _finishSearchB(o);
  if (o && o.type === "body" && o.searched && objs.includes(o)) {
    try {
      removeObj(o);
    } catch (e) {}
  }
};
const _applySaveB2 = applySave;
applySave = function (s) {
  _applySaveB2(s);
  for (const o of objs.filter((o) => o.type === "body" && o.searched))
    try {
      removeObj(o);
    } catch (e) {}
};
