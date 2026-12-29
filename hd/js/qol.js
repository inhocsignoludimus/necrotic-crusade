"use strict";
// =====================================================================
// AFTER LIGHT v1.3 — quality of life
// • Any searched cupboard, wardrobe, shelf, crate… becomes storage (fridges keep food fresh only with power)
// • Combination locks on ANY door (houses included) or storage: use the lock next to it
// • Building: hold to place walls/fences/floors in a line, put doors/windows into existing walls,
//   live "why not" hint, doors no longer ask for a code
// • Easy driving: point where you want to go (default); classic tank steering in Options
// Loaded last.
// =====================================================================

// ---------------- Furniture as storage ----------------
const NOT_STORAGE = new Set(["car", "log", "berry", "carcass", "body", "firetruck"]);
const STORE_SIZE = {
  fridge: 10,
  cooler: 6,
  wardrobe: 12,
  dresser: 10,
  cabinet: 8,
  bookcase: 8,
  shelf: 10,
  crate: 10,
  locker: 8,
  safe: 6,
  gunsafe: 8,
  mailbox: 3,
  nightstand: 4,
  desk: 6,
  filing: 6,
  counter: 6,
  bin: 6,
  trash: 6,
  dumpster: 12,
  drum: 6,
  pallet: 8,
  rack: 8,
  display: 6,
  stove: 4,
  shipping: 20,
  milcrate: 10,
  ammobox: 4,
  gunrack: 6,
};
function storableObj(o) {
  return !!o && !!o.container && o.id < worldObjCount && !NOT_STORAGE.has(o.type);
}
function openWorldStore(o) {
  if (o.type === "fridge") {
    openFridge(o);
    return;
  }
  if (!o.store) o.store = new Array(STORE_SIZE[o.type] || 8).fill(null);
  tip(
    "furniture",
    "Searched furniture works as storage — leave things in a cupboard or wardrobe and they stay there. Fridges keep food fresh only while the house has power.",
  );
  openStorage(o);
}
openFridge = function (o) {
  if (!o.store) o.store = new Array(10).fill(null);
  if (!isPowered(o)) toast("No power — food kept in here will spoil like anywhere else.");
  tip(
    "fridge",
    "Bring power to a house — a generator, or solar panels with a battery — and its fridge keeps food from spoiling.",
  );
  openStorage(o);
};
function storeLabel(o, nm) {
  const lock = o.code && !o.known ? " (locked)" : "";
  if (o.type === "fridge") return (isPowered(o) ? "Open fridge" : "Open fridge (no power)") + lock;
  return `Open ${nm.toLowerCase()}${lock}`;
}
function canLock(o) {
  return !!o && !!o.store && (o.placed ? LOCKABLE.has(o.type) : storableObj(o));
}

// ---------------- Locks on doors and storage ----------------
function lockName(t) {
  return t.kind === "door"
    ? t.ref.gate
      ? "gate"
      : "door"
    : (OBJ_NAMES[t.ref.type] || "storage").toLowerCase();
}
function useLock() {
  const t = findTarget();
  const ok =
    t &&
    (t.kind === "door" ||
      ((t.kind === "obj" || t.kind === "act") &&
        (t.ref.placed ? LOCKABLE.has(t.ref.type) : storableObj(t.ref))));
  if (!ok)
    return { msg: "Stand next to a door, gate, chest or cupboard, then use the lock.", consume: false };
  const r = t.ref,
    nm = lockName(t);
  if (t.kind !== "door" && !r.searched && !r.placed)
    return { msg: `Search the ${nm} first.`, consume: false };
  if (r.code) {
    if (!r.known) return { msg: `This ${nm} is already locked.`, consume: false };
    setTimeout(
      () =>
        openActions(`Locked ${nm} (code ${r.code})`, [
          [
            "Change the code",
            () =>
              askCode("New 4-digit code", (c) => {
                r.code = c;
                r.known = true;
                toast(`Code changed to ${c}.`);
              }),
          ],
          [
            "Remove the lock",
            () => {
              r.code = null;
              addItem("codelock", 1);
              toast("Lock removed.");
            },
          ],
        ]),
      0,
    );
    return { msg: "", consume: false };
  }
  setTimeout(
    () =>
      askCode(`Lock this ${nm} — choose a 4-digit code`, (c) => {
        takeItem("codelock", 1);
        r.code = c;
        r.known = true;
        if (t.kind !== "door" && !r.store) r.store = new Array(STORE_SIZE[r.type] || 8).fill(null);
        toast(
          `Locked with ${c}. Don't forget it! Raiders can still smash a locked door, but it takes them a while.`,
        );
        renderHotbar();
      }),
    0,
  );
  return { msg: "", consume: false };
}
ITEMS.codelock.desc =
  "Stand next to any door, gate, chest or cupboard and use it to lock it with a 4-digit code. Raiders can't loot locked storage.";
ITEMS.codelock.use = useLock;
function tryLockedDoor(d) {
  // returns true if the door may be toggled now
  if (!d.code || d.known) return true;
  askCode(`Locked ${d.gate ? "gate" : "door"} — enter the code`, (c) => {
    if (c === d.code) {
      d.known = true;
      d.open = !d.open;
    } else toast("Wrong code.");
  });
  return false;
}
function drawDoorLock(g, d, sx, sy) {
  if (!d.code) return;
  const side = (() => {
    const f = wallFlags(d.x, d.y);
    return (f & 1 || f & 4) && !(f & 2 || f & 8);
  })();
  const x = sx + (side ? 9 : 10),
    y = side ? sy - HW + 6 : sy - 2;
  g.fillStyle = "#9aa0a6";
  g.fillRect(x + 1, y, 3, 1);
  g.fillRect(x, y + 1, 1, 2);
  g.fillRect(x + 4, y + 1, 1, 2);
  g.fillStyle = "#c8a040";
  g.fillRect(x, y + 3, 5, 4);
  g.fillStyle = "#2a2a2a";
  g.fillRect(x + 2, y + 4, 1, 2);
}
function lockSave() {
  return {
    d: [...doors.entries()].filter(([i, d]) => !d.built && d.code).map(([i, d]) => [i, d.code]),
    o: objs.filter((o) => o.id < worldObjCount && o.code).map((o) => [o.id, o.code]),
  };
}
function lockLoad(L) {
  if (!L) return;
  for (const [i, c] of L.d || []) {
    const d = doors.get(i);
    if (d) d.code = c;
  }
  for (const [id, c] of L.o || []) {
    const o = objById[id];
    if (o) o.code = c;
  }
}

// ---------------- Building: hold to place, swap walls for doors ----------------
const LINE_PIECES = new Set(["wall", "window", "fence", "floor", "pier","wire","barricade","sandbags","spikes","cans"]);
let useHeld = false,
  lastDrag = null;
function buildDragTick() {
  if (!buildMode || !ghost) {
    lastDrag = null;
    return;
  }
  const held = leftHeld || useHeld;
  if (!held) {
    lastDrag = null;
    return;
  }
  if (!LINE_PIECES.has(ghost.p.id) || !ghost.ok) return;
  const key = ghost.tx + "," + ghost.ty;
  if (lastDrag === key) return;
  if (lastDrag === null) {
    lastDrag = key;
    return;
  } // the first tile was placed by the click itself
  lastDrag = key;
  placeBuild();
}
function builtAt(x, y) {
  return built.find((b) => b.x === x && b.y === y);
}
function removeBuiltRec(b) {
  const i = idx(b.x, b.y);
  if (b.door) {
    doors.delete(i);
    const L = chunkDoors[cidx(b.x, b.y)];
    L.splice(L.indexOf(b.door), 1);
  }
  tileArt23.get(map)?.delete(i);
  map[i] = b.prev;
  mat[i] = b.prevMat;
  built.splice(built.indexOf(b), 1);
  refreshWalk(b.x, b.y);
  dirtyChunks(b.x, b.y);
}
let lastWhy = null;
function showBuildWhy() {
  const el = document.getElementById("build-why");
  if (!el) return;
  const t = !ghost
    ? ""
    : ghost.ok
      ? ghost.replace
        ? `Replaces the wall here.`
        : LINE_PIECES.has(ghost.p.id)
          ? "Hold to place a line."
          : ""
      : ghost.why;
  if (t !== lastWhy) {
    lastWhy = t;
    el.textContent = t;
    el.className = ghost && !ghost.ok ? "bad" : "";
  }
}

// ---------------- Easy driving ----------------
if (OPTS.steer === undefined) OPTS.steer = "easy";
function easyDriveInput(v, wx, wy) {
  const mag = Math.min(1, Math.hypot(wx, wy));
  if (mag < 0.15) return { x: 0, y: 0 };
  const ta = Math.atan2(wy, wx),
    [fx, fy] = vdir(v.ang),
    fa = Math.atan2(fy, fx);
  const d = angDiff(ta, fa);
  if (v.rev === undefined) v.rev = false;
  if ((v.blockT || 0) > 0.35 && !(v.unstickT > 0)) {
    v.unstickT = 0.65;
    v.unstickRev = (v.lastThr || 1) > 0;
    v.blockT = 0;
  } // nosed into something: back off a little
  if (v.unstickT > 0) {
    const d0 = angDiff(ta + (v.unstickRev ? Math.PI : 0), fa);
    return { x: Math.max(-1, Math.min(1, (v.unstickRev ? -1 : 1) * d0 * 2.5)), y: v.unstickRev ? -0.8 : 0.8 };
  }
  const small = VEH_KINDS[v.kind].small;
  if (!v.rev && !small && Math.abs(d) > 2.1 && v.sp < 20 && !(v.noRevT > 0))
    v.rev = true; // car, target behind, slow: back up a bit
  else if (v.rev && (Math.abs(d) < 1.4 || (v.revT || 0) > 1.6)) {
    v.rev = false;
    v.noRevT = 1.5;
  } // then swing round forwards
  if (v.rev) {
    const d2 = angDiff(ta, fa + Math.PI);
    return { x: Math.max(-1, Math.min(1, -d2 * 2.5)), y: -mag };
  }
  return { x: Math.max(-1, Math.min(1, d * 2.5)), y: mag * (Math.abs(d) > 1.2 ? 0.45 : 1) };
}
function driveWorldInput() {
  let wx = 0,
    wy = 0;
  if (keys.w || keys.arrowup) wy -= 1;
  if (keys.s || keys.arrowdown) wy += 1;
  if (keys.a || keys.arrowleft) wx -= 1;
  if (keys.d || keys.arrowright) wx += 1;
  if (joy.active) {
    wx += joy.x;
    wy += joy.y;
  }
  return [wx, wy];
}

// ---------------- UI wiring ----------------
{
  const b = document.getElementById("btn-use");
  b.addEventListener("pointerdown", () => {
    useHeld = true;
  });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"])
    b.addEventListener(ev, () => {
      useHeld = false;
    });
  addEventListener("mouseup", (e) => {
    if (e.button === 0) lastDrag = null;
  });
  const s = document.getElementById("o-steer");
  if (s) {
    s.value = OPTS.steer;
    s.onchange = () => {
      OPTS.steer = s.value;
      saveOpts();
    };
  }
}

// ---------------- Autosave (every minute, when the tab is hidden, when the page closes) ----------------
function quickLocalSave() {
  if (!running) return false;
  try {
    alStorage.setItem(SAVE_KEY, JSON.stringify(serialize()));
    return true;
  } catch (e) {
    return false;
  }
}
let savedFlashT = null;
function flashSaved() {
  let el = document.getElementById("autosaved");
  if (!el) {
    el = document.createElement("small");
    el.id = "autosaved";
    document.getElementById("clock").appendChild(el);
  }
  el.textContent = "✓ saved";
  el.style.opacity = "1";
  clearTimeout(savedFlashT);
  savedFlashT = setTimeout(() => {
    el.style.opacity = "0";
  }, 2500);
}
setInterval(() => {
  if (running && !search) {
    const ok = quickLocalSave();
    saveGame(true);
    if (ok) flashSaved();
  }
}, 60000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && running) {
    quickLocalSave();
    saveGame(true);
  }
});
addEventListener("pagehide", () => {
  quickLocalSave();
});
addEventListener("beforeunload", () => {
  quickLocalSave();
});

// ---------------- Export works outside claude.ai too: a real file download ----------------
const _showExportText = showExportText;
showExportText = function (json) {
  if (!document.body.classList.contains("apk")) {
    try {
      const url = URL.createObjectURL(new Blob([json], { type: "text/plain" })),
        a = document.createElement("a");
      a.href = url;
      a.download = `after-light-slot${(typeof SLOT !== "undefined" ? SLOT : 0) + 1}-day${day}.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast("Save file downloaded — keep it somewhere safe. Import it any time from the menu.");
    } catch (e) {}
  }
  _showExportText(json);
};

// ---------------- Desktop app (Mac/Windows): also keep the save as a real file on the computer ----------------
if (window.afterlightDesktop) {
  const D = window.afterlightDesktop;
  const writeFile = () => {
    try {
      if (running) D.save(JSON.stringify(serialize()));
    } catch (e) {}
  };
  const _readLocal = readLocal;
  readLocal = function () {
    const a = _readLocal();
    let b = null;
    try {
      const t = D.load();
      b = t ? JSON.parse(t) : null;
    } catch (e) {}
    if (a && b) return (a.savedAt || 0) >= (b.savedAt || 0) ? a : b;
    return a || b;
  };
  const _saveGame = saveGame;
  saveGame = async function (q) {
    writeFile();
    return _saveGame(q);
  };
  const _quick = quickLocalSave;
  quickLocalSave = function () {
    writeFile();
    return _quick();
  };
  const _status = setSaveStatus;
  setSaveStatus = function (t) {
    _status(String(t).replace("saved in this browser", "saved on this computer"));
  };
}

// ---------------- Wallet: cash no longer takes bag space and has no limit ----------------
// Cash found, looted or earned goes straight into player.cash. Cash stacks that land in the bag
// (old saves, taking cash out of a chest or a body) are moved into the wallet automatically.
function wallet() {
  return Math.max(0, Math.floor((player && player.cash) || 0));
}
function absorbCash() {
  if (!player) return;
  let n = 0;
  for (let i = 0; i < inv.length; i++) {
    const s = inv[i];
    if (s && s.id === "cash") {
      n += s.qty;
      inv[i] = null;
    }
  }
  if (n) player.cash = wallet() + n;
  return n;
}
{
  const _add = addItem,
    _count = countItem,
    _take = takeItem,
    _has = hasItem;
  addItem = function (id, qty, props) {
    if (id === "cash") {
      player.cash = wallet() + Math.max(0, Math.floor(qty));
      return 0;
    }
    return _add(id, qty, props);
  };
  countItem = function (id) {
    return id === "cash" ? wallet() + _count("cash") : _count(id);
  };
  takeItem = function (id, qty) {
    if (id === "cash") {
      absorbCash();
      if (wallet() < qty) return false;
      player.cash = wallet() - qty;
      return true;
    }
    return _take(id, qty);
  };
  hasItem = function (id) {
    return id === "cash" ? countItem("cash") > 0 : _has(id);
  };
  const _rh = renderHotbar;
  renderHotbar = function () {
    absorbCash();
    return _rh();
  };
  const _rip = renderInvPanel;
  renderInvPanel = function () {
    absorbCash();
    _rip();
    const c = document.querySelector("#inv-wear .cap");
    if (c && invTab === "bag")
      c.insertAdjacentHTML("afterbegin", `<b class="wallet">🪙 ${wallet().toLocaleString("en-US")} d</b><br>`);
  };
  const _ls = lifeSave,
    _ll = lifeLoad;
  lifeSave = function () {
    return { ..._ls(), cash: wallet() };
  };
  lifeLoad = function (L) {
    _ll(L);
    player.cash = (L && L.cash) || 0;
    absorbCash();
  };
  const _die = lifeDie; // your cash stays on your body like everything else
  lifeDie = function () {
    const c = wallet();
    if (c > 0) {
      player.cash = 0;
      inv.push({ id: "cash", qty: c });
    }
    _die();
    inv = inv.slice(0, SLOTS);
  };
}
ITEMS.cash.stack = 999999;
ITEMS.cash.desc = "Kept in your wallet — it takes no bag space. Still accepted by traders.";
