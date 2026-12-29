"use strict";
// =====================================================================
// AFTER LIGHT v1.10 — 8 save slots.
//  · Each slot is its own game (any map, any mode). New Game picks a slot
//    (the first empty one by default); autosave and "Save" write to the
//    slot you're playing.
//  · The title's Saved Games and the pause menu's Load open a slot list:
//    load, delete, or (in game) save a copy into another slot.
//  · claude.ai keeps one cloud copy per slot; older single saves are moved
//    into slot 1 automatically.
// Loaded after recife.js.
// =====================================================================
const SLOT_N = 8,
  slotKey = (n) => `afterlight_slot_${n}`,
  SLOT_META = "afterlight_slots_meta",
  SLOT_CUR = "afterlight_cur_slot";
let SLOT = 0,
  NEW_SLOT = null,
  cloudSlots = Array(SLOT_N).fill(null),
  slotMeta = Array(SLOT_N).fill(null),
  lastPickedSlot = null;
try {
  SLOT = Math.max(0, Math.min(SLOT_N - 1, +(alStorage.getItem(SLOT_CUR) || 0) || 0));
} catch (e) {}
try {
  const m = JSON.parse(alStorage.getItem(SLOT_META) || "null");
  if (Array.isArray(m)) slotMeta = m.concat(Array(SLOT_N).fill(null)).slice(0, SLOT_N);
} catch (e) {}
const esc58 = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const metaOf = (d) =>
  d
    ? {
        name: d.name,
        day: d.day,
        time: d.time,
        savedAt: d.savedAt || 0,
        map: d.map || "c",
        tda: !!d.tda,
        world: d.world || 1,
        morto: d.dead60 ? d.dead60.nome : undefined,
      }
    : null;
function saveMeta() {
  try {
    alStorage.setItem(SLOT_META, JSON.stringify(slotMeta));
  } catch (e) {}
}
function setSlot(n) {
  SLOT = n;
  try {
    alStorage.setItem(SLOT_CUR, String(n));
  } catch (e) {}
}
// move the old single save into slot 1
try {
  const old = alStorage.getItem(SAVE_KEY);
  if (old && !alStorage.getItem(slotKey(0))) {
    alStorage.setItem(slotKey(0), old);
    slotMeta[0] = metaOf(JSON.parse(old));
    saveMeta();
    alStorage.removeItem(SAVE_KEY);
  }
} catch (e) {}
function readSlotLocal(n) {
  try {
    const s = alStorage.getItem(slotKey(n));
    return s ? JSON.parse(s) : null;
  } catch (e) {
    return null;
  }
}
function readSlot(n) {
  const a = readSlotLocal(n);
  let b = null;
  try {
    b = cloudSlots[n] ? JSON.parse(cloudSlots[n].json) : null;
  } catch (e) {}
  if (a && b) return (a.savedAt || 0) >= (b.savedAt || 0) ? a : b;
  return a || b;
}
function slotInfo(n) {
  const a = slotMeta[n],
    c = cloudSlots[n];
  if (a && c && c.meta) return (c.meta.savedAt || 0) > (a.savedAt || 0) ? c.meta : a;
  return a || (c && c.meta) || null;
}
function writeSlotLocal(n, data, json) {
  try {
    alStorage.setItem(slotKey(n), json);
    slotMeta[n] = metaOf(data);
    saveMeta();
    return true;
  } catch (e) {
    return false;
  }
}
// índice perdido ou incompleto: reconstrói a partir das partidas gravadas
for (let n = 0; n < SLOT_N; n++)
  if (!slotMeta[n]) {
    const d = readSlotLocal(n);
    if (d) slotMeta[n] = metaOf(d);
  }
readLocal = function () {
  return readSlotLocal(SLOT);
};
newestSave = function () {
  const ordem = [...Array(SLOT_N).keys()]
    .filter((n) => slotInfo(n))
    .sort((a, b) => (slotInfo(b).savedAt || 0) - (slotInfo(a).savedAt || 0));
  for (const n of ordem) {
    const s = readSlot(n); // ilegível: tenta a próxima mais recente
    if (s) {
      lastPickedSlot = n;
      return s;
    }
  }
  lastPickedSlot = null;
  return null;
};
quickLocalSave = function () {
  if (!running) return false;
  const d = serialize();
  return writeSlotLocal(SLOT, d, JSON.stringify(d));
};
saveGame = async function (quiet) {
  if (!running) return;
  const data = serialize(),
    json = JSON.stringify(data);
  const local = writeSlotLocal(SLOT, data, json);
  const when = `Day ${day}, ${String(Math.floor(time)).padStart(2, "0")}:${String(Math.floor((time % 1) * 6) * 10).padStart(2, "0")}`;
  setSaveStatus(`Saving slot ${SLOT + 1}… (${when})`);
  let ok = false;
  if (cloud.db && cloud.uid) {
    const doc = { json, savedAt: data.savedAt, day, name: player.name, meta: metaOf(data) };
    for (let t = 0; t < 2 && !ok; t++) {
      try {
        await cloud.db.doc(`data/users/${cloud.uid}/save_${SLOT}`).set(doc);
        ok = true;
        cloudSlots[SLOT] = { json, meta: metaOf(data) };
      } catch (e) {
        await new Promise((r) => setTimeout(r, 800));
      }
    }
  }
  const where = ok
    ? "saved to your account"
    : local
      ? "saved in this browser"
      : "could not be saved here — use Export";
  setSaveStatus(`Slot ${SLOT + 1} · ${when} — ${where}`);
  if (!quiet || !(ok || local)) toast(`Slot ${SLOT + 1}: game ${where} (${when}).`);
};
// cloud copies: one document per slot (the old single save becomes slot 1 if that slot is empty)
let cloudSlotsLoaded = false;
const cloudPoll = setInterval(async () => {
  if (cloudSlotsLoaded || !cloud.db || !cloud.uid) return;
  cloudSlotsLoaded = true;
  clearInterval(cloudPoll);
  try {
    const snaps = await Promise.all(
      [...Array(SLOT_N)].map((_, n) =>
        cloud.db
          .doc(`data/users/${cloud.uid}/save_${n}`)
          .get()
          .catch(() => null),
      ),
    );
    snaps.forEach((s, n) => {
      if (s && s.exists) {
        const d = s.data();
        let meta = d.meta;
        if (!meta) {
          try {
            meta = metaOf(JSON.parse(d.json));
          } catch (e) {}
        }
        cloudSlots[n] = { json: d.json, meta };
      }
    });
    if (!cloudSlots[0] && cloudSave && !slotMeta[0]) {
      try {
        cloudSlots[0] = { json: cloudSave.json, meta: metaOf(JSON.parse(cloudSave.json)) };
      } catch (e) {}
    }
    refreshContinue();
  } catch (e) {}
}, 1500);
function deleteSlot(n) {
  try {
    alStorage.removeItem(slotKey(n));
  } catch (e) {}
  slotMeta[n] = null;
  saveMeta();
  cloudSlots[n] = null;
  if (cloud.db && cloud.uid) {
    try {
      cloud.db.doc(`data/users/${cloud.uid}/save_${n}`).delete();
    } catch (e) {}
  }
}
// continue / load go through the slot they came from
continueGame = function () {
  const s = newestSave();
  if (!s) {
    toast("No saved game found.");
    return;
  }
  if (lastPickedSlot !== null) setSlot(lastPickedSlot);
  try {
    applySave(s);
  } catch (e) {
    alertBox(
      e.message === "world"
        ? "That save is from an old map — please start a new game."
        : "That save could not be loaded.",
    );
    return;
  }
  closeSlots();
  closeFront();
  enterGame(`Welcome back, ${player.name}. Day ${day}.`);
};
document.getElementById("btn-continue").onclick = () => continueGame();
function loadSlot(n) {
  const s = readSlot(n);
  if (!s) {
    toast("That slot is empty.");
    return;
  }
  try {
    applySave(s);
  } catch (e) {
    toast(
      e.message === "world"
        ? "That save is from an old map version and can no longer be loaded."
        : "That save could not be loaded.",
    );
    return;
  }
  setSlot(n);
  closeSlots();
  closeFront();
  if (typeof closeMenu === "function") closeMenu();
  enterGame(`Slot ${n + 1} loaded — ${player.name}, day ${day}.`);
}
// ---------------- the slot list ----------------
{
  const st = document.createElement("style");
  st.textContent = `
  #slots-pop{position:fixed;inset:0;z-index:130;display:none;align-items:flex-start;justify-content:center;overflow:auto;background:rgba(6,5,4,.78);padding:14px 8px;touch-action:pan-y}
  #slots-pop .box{margin:auto;width:min(560px,96vw);background:#14110e;border:2px solid #3a322a;padding:12px 12px 8px;font-family:var(--ui);color:#e8dcc8}
  #slots-pop h2{margin:0 0 8px;font-size:20px;color:var(--accent)} #slots-pop .sub{font-size:12px;color:#a89a86;margin:-4px 0 8px}
  .slotrow{display:flex;align-items:center;gap:8px;border:1px solid #3a322a;background:#0f0d0b;padding:7px 8px;margin-bottom:6px}
  .slotrow.cur{border-color:var(--accent)} .slotrow .n{font-size:18px;width:22px;text-align:center;color:#a89a86}
  .slotrow .t{flex:1;min-width:0} .slotrow .t b{display:block;font-size:14px} .slotrow .t span{font-size:11px;color:#a89a86}
  .slotrow button{background:#221a12;border:1px solid #5a4a36;color:#e8dcc8;font-family:var(--ui);font-size:13px;padding:6px 9px;cursor:pointer}
  .slotrow button.del{border-color:#5a2a22;color:#e0907a} #slots-pop .foot{display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;margin-top:6px}
  #slots-pop .foot button{background:none;border:none;color:#c8b89a;text-decoration:underline;font-family:var(--ui);cursor:pointer;font-size:13px}
  #slot-row{display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 10px} #slot-row button{min-width:44px;padding:6px 8px;background:#0f0d0b;border:2px solid #3a322a;color:#e8dcc8;font-family:var(--ui);cursor:pointer;font-size:13px}
  #slot-row button.on{border-color:var(--accent);background:#221a12} #slot-row button.used{color:#c8a070} #slot-note{font-size:12px;color:#a89a86;margin:-6px 0 10px}`;
  document.head.appendChild(st);
  const d = document.createElement("div");
  d.id = "slots-pop";
  d.innerHTML =
    '<div class="box"><h2 id="slots-title">Saved Games</h2><div class="sub" id="slots-sub"></div><div id="slots-list"></div><div class="foot"><button id="slots-import">Import a save file…</button><button id="slots-close">Close</button></div></div>';
  document.body.appendChild(d);
  document.getElementById("slots-close").onclick = () => closeSlots();
  document.getElementById("slots-import").onclick = () => {
    const f = document.getElementById("import-file");
    if (f) f.click();
  };
}
function closeSlots() {
  document.getElementById("slots-pop").style.display = "none";
}
const MAPNAME = { n: "March of Santa Cruz", c: "Classic island", x: "Expanded island", s: "Serpent Isle", r: "Recife" };
function slotLabel(m) {
  if (!m) return null;
  const hh = String(Math.floor(m.time || 0)).padStart(2, "0");
  return [
    `${esc58(m.name || "Survivor")} ${m.morto ? " ✝" : ""} — Day ${m.day}${m.tda ? " · ☣ The Dead Arise" : ""}`,
    `${MAPNAME[m.map] || "Island"} · ${hh}h · saved ${m.savedAt ? new Date(m.savedAt).toLocaleString() : "?"}`,
  ];
}
function openSlots(mode) {
  // mode: 'load' (title / menu) or 'save' (save a copy into a slot)
  const L = document.getElementById("slots-list");
  L.innerHTML = "";
  document.getElementById("slots-title").textContent = mode === "save" ? "Save to a slot" : "Saved Games";
  document.getElementById("slots-sub").textContent =
    mode === "save"
      ? `You're playing in slot ${SLOT + 1}. Pick another slot to keep a separate copy — the game continues in that slot.`
      : `${SLOT_N} slots. Each slot is a separate game.`;
  for (let n = 0; n < SLOT_N; n++) {
    const m = slotInfo(n),
      lab = slotLabel(m),
      row = document.createElement("div");
    row.className = "slotrow" + (running && n === SLOT ? " cur" : "");
    row.innerHTML = `<div class="n">${n + 1}</div><div class="t">${lab ? `<b>${lab[0]}</b><span>${lab[1]}</span>` : '<b style="color:#7a6e5e">Empty</b>'}</div>`;
    const btn = (t, cls, fn) => {
      const b = document.createElement("button");
      b.textContent = t;
      if (cls) b.className = cls;
      b.onclick = fn;
      row.appendChild(b);
    };
    // two taps to confirm anything destructive (browser confirm() is blocked inside some embeds)
    const twice = (b, label, fn) => {
      let armed = false;
      b.onclick = () => {
        if (!armed) {
          armed = true;
          b.textContent = label;
          setTimeout(() => {
            armed = false;
          }, 3500);
          return;
        }
        fn();
      };
    };
    if (mode === "save") {
      const go = () => {
        const antes = SLOT;
        setSlot(n);
        if (!quickLocalSave()) {
          setSlot(antes);
          toast("Could not save there. You're still on slot " + (antes + 1) + ".");
          return;
        }
        saveGame();
        openSlots("save");
      };
      btn(n === SLOT ? "Save" : "Save here", "", go);
      if (m && n !== SLOT) twice(row.lastChild, "Overwrite?", go);
    } else if (m) {
      btn("Load", "", () => loadSlot(n));
      btn("Delete", "del", null);
      twice(row.lastChild, "Sure?", () => {
        deleteSlot(n);
        openSlots(mode);
        refreshContinue();
      });
    }
    L.appendChild(row);
  }
  document.getElementById("slots-pop").style.display = "flex";
}
document.getElementById("t-saves").onclick = () => {
  refreshContinue();
  openSlots("load");
};
{
  const el = document.getElementById("m-load");
  if (el) {
    const c = el.cloneNode(true);
    el.replaceWith(c);
    tap("m-load", () => openSlots("load"));
  }
}
{
  const ms = document.getElementById("m-save");
  if (ms) {
    ms.textContent = "Save game (F5)";
    const b = document.createElement("button");
    b.className = "mbtn";
    b.id = "m-saveas";
    b.textContent = "Save to another slot…";
    ms.after(b);
    tap("m-saveas", () => openSlots("save"));
  }
  const ml = document.getElementById("m-load");
  if (ml) ml.textContent = "Load game…";
}
// ---------------- New Game: which slot ----------------
function defaultNewSlot() {
  for (let n = 0; n < SLOT_N; n++) if (!slotInfo(n)) return n;
  let o = 0;
  for (let n = 1; n < SLOT_N; n++) if ((slotInfo(n).savedAt || 0) < (slotInfo(o).savedAt || 0)) o = n;
  return o;
}
function setupSlotRow() {
  let row = document.getElementById("slot-row");
  if (!row) {
    const anchor =
      document.getElementById("map-label") || document.querySelector("#screen-create .spawn-row");
    if (!anchor) return;
    const lab = document.createElement("label");
    lab.textContent = "Save slot";
    row = document.createElement("div");
    row.id = "slot-row";
    const note = document.createElement("div");
    note.id = "slot-note";
    anchor.before(lab);
    anchor.before(row);
    anchor.before(note);
  }
  if (NEW_SLOT === null) NEW_SLOT = defaultNewSlot();
  row.innerHTML = "";
  for (let n = 0; n < SLOT_N; n++) {
    const b = document.createElement("button");
    b.textContent = String(n + 1);
    const m = slotInfo(n);
    if (m) b.classList.add("used");
    if (n === NEW_SLOT) b.classList.add("on");
    b.onclick = () => {
      NEW_SLOT = n;
      setupSlotRow();
    };
    row.appendChild(b);
  }
  const m = slotInfo(NEW_SLOT);
  document.getElementById("slot-note").textContent = m
    ? `⚠ Slot ${NEW_SLOT + 1} has ${slotLabel(m)[0]} — starting here overwrites it.`
    : `Slot ${NEW_SLOT + 1} is empty.`;
}
const _showScreenS = showScreen;
showScreen = function (id) {
  _showScreenS(id);
  if (id === "screen-create") {
    NEW_SLOT = null;
    setupSlotRow();
  }
};
window.showScreen = showScreen;
const _startGameS = startGame;
startGame = function () {
  closeSlots();
  setSlot(NEW_SLOT !== null ? NEW_SLOT : defaultNewSlot());
  NEW_SLOT = null;
  _startGameS();
};
document.getElementById("btn-start").onclick = () => startGame();
// import goes into the slot you're in (or the first free one from the title)
// Primeiro garante as duas gravações, depois troca de partida. Se algo falhar, tudo volta como estava.
importSaveText = function (txt) {
  const s = parseSaveText(txt);
  if (!s) return;
  const livre = [...Array(SLOT_N).keys()].find(
    (n) => !(running && n === SLOT) && !slotInfo(n) && !alStorage.getItem(slotKey(n)),
  );
  if (livre === undefined) {
    toast("All 8 slots are full. Delete one before importing.");
    return;
  }
  const atual = SLOT,
    antes = running ? alStorage.getItem(slotKey(atual)) : null,
    metaAntes = slotMeta[atual];
  const desfaz = () => {
    try {
      alStorage.removeItem(slotKey(livre));
    } catch (e) {}
    slotMeta[livre] = null;
    if (running) {
      try {
        if (antes === null) alStorage.removeItem(slotKey(atual));
        else alStorage.setItem(slotKey(atual), antes);
      } catch (e) {}
      slotMeta[atual] = metaAntes;
    }
    saveMeta();
  };
  if ((running && !quickLocalSave()) || !writeSlotLocal(livre, s, JSON.stringify(s))) {
    desfaz();
    alertBox("Not enough storage to import. Your game is unchanged.");
    return;
  }
  try {
    applySave(s);
  } catch (e) {
    desfaz();
    alertBox(
      e.message === "world"
        ? "That save is from the old map — please start a new game."
        : "That save could not be loaded.",
    );
    return;
  }
  setSlot(livre);
  closeSlots();
  closePanels();
  closeFront();
  enterGame(`Save imported into slot ${livre + 1}. Day ${day}.`);
  return true;
};
const _refreshS = refreshContinue;
refreshContinue = function () {
  _refreshS();
  const t = document.getElementById("t-saves");
  if (t) {
    const k = slotMeta.filter(Boolean).length;
    t.textContent = t.textContent.replace(/^Saved Game/, `Saved Games (${k}/${SLOT_N})`);
  }
};
refreshContinue();
// ---------------- export / import that also works on iPhone ----------------
// · "Save as .txt file": shares the file (iOS share sheet → Save to Files) or downloads it.
// · Import accepts .txt as well as .json, or the save text pasted in directly.
function saveTextFile(json) {
  const name = `after-light-slot${SLOT + 1}-day${day}.txt`;
  try {
    const f = new File([json], name, { type: "text/plain" });
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      navigator.share({ files: [f], title: "After Light save" }).catch(() => {});
      return;
    }
  } catch (e) {}
  try {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([json], { type: "text/plain" }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1500);
    toast("Save file downloaded.");
  } catch (e) {
    toast('Could not create the file here — use "Copy save text" and paste it in Notes.');
  }
}
tap("export-file", () => {
  const ta = document.getElementById("export-text");
  if (ta && ta.value) saveTextFile(ta.value);
});
{
  const st = document.createElement("style");
  st.textContent = `#paste-pop{position:fixed;inset:0;z-index:140;display:none;align-items:center;justify-content:center;background:rgba(6,5,4,.8);padding:12px}
  #paste-pop .box{width:min(520px,96vw);background:#14110e;border:2px solid #3a322a;padding:12px;font-family:var(--ui);color:#e8dcc8}
  #paste-pop textarea{width:100%;height:150px;background:#0b0908;color:#c8b89a;border:1px solid #3a322a;font-size:12px;margin:8px 0}
  #paste-pop button{background:#221a12;border:1px solid #5a4a36;color:#e8dcc8;font-family:var(--ui);font-size:14px;padding:8px 12px;margin-right:6px;cursor:pointer}`;
  document.head.appendChild(st);
  const d = document.createElement("div");
  d.id = "paste-pop";
  d.innerHTML =
    '<div class="box"><b>Paste a save</b><div style="font-size:12px;color:#a89a86;margin-top:4px">Paste the save text you copied (from Notes, a message, an email…). It loads into the first free slot. The game you\'re playing is saved first.</div><textarea id="paste-text" placeholder="{&quot;v&quot;:1, …}"></textarea><button id="paste-load">Load save</button><button id="paste-cancel">Cancel</button></div>';
  document.body.appendChild(d);
  document.getElementById("paste-cancel").onclick = () => {
    d.style.display = "none";
  };
  document.getElementById("paste-load").onclick = () => {
    const t = document.getElementById("paste-text").value;
    if (!t.trim()) {
      toast("Paste the save text first.");
      return;
    }
    d.style.display = "none";
    importSaveText(t);
  };
  const foot = document.querySelector("#slots-pop .foot");
  if (foot) {
    const b = document.createElement("button");
    b.textContent = "Paste a save…";
    b.onclick = () => {
      document.getElementById("paste-text").value = "";
      d.style.display = "flex";
    };
    foot.insertBefore(b, foot.lastChild);
  }
}
