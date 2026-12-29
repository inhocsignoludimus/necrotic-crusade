"use strict";
// =====================================================================
// AFTER LIGHT — THE DEAD ARISE (v1.5)
// An optional mode chosen at "New Game". Same world, same solar storm —
// but the grid failure also broke containment at the Halcyon research
// annex of the Black Rock Nuclear Station. A virus got out.
//  · Slow infected that hear everything (gunshots, running, engines, coughing)
//  · Bites infect you: fever, then turning. Antibiotics slow it, the
//    antiviral serum cures it.
//  · Black Rock Nuclear Station: a radioactive zone with the best loot.
//  · You start (and wake up again) in a random hospital.
//  · Police officers who survived hold out in some stations — recruitable.
// Everything here only runs when TDA is true. Loaded after intro.js.
// =====================================================================
let TDA = false,
  chosenMode = "clean";
const ZD = {
  // per difficulty
  casual: { pop: 7, hp: 42, sp: 19, dmg: 8, bite: 0.14, infDays: 3.2 },
  normal: { pop: 11, hp: 55, sp: 23, dmg: 11, bite: 0.24, infDays: 2.2 },
  survivor: { pop: 15, hp: 70, sp: 27, dmg: 14, bite: 0.34, infDays: 1.6 },
};
function zd(k) {
  return (ZD[gameDiff] || ZD.normal)[k];
}
const gameHours = (dt) => dt * 0.05 * (OPTS.dayLen === "long" ? 0.5 : 1);

// ---------------- Items ----------------
Object.assign(ITEMS, {
  serum: {
    name: "Antiviral Serum",
    stack: 3,
    desc: "Experimental antiviral from the Halcyon annex. Cures the infection at any stage.",
    use() {
      if (!(player.inf > 0))
        return { msg: "You are not infected. Keep it — it may be the only dose for miles.", consume: false };
      player.inf = 0;
      player.infMsg = 0;
      player.abT = 0;
      return {
        msg: "The serum burns going in. An hour later the fever breaks. You're clean.",
        consume: true,
      };
    },
  },
  antibiotics: {
    name: "Antibiotics",
    stack: 6,
    desc: "Slows the infection for about six hours and eases the fever. Also clears food poisoning.",
    use() {
      if (!(player.inf > 0) && !(player.sick > 0))
        return { msg: "You are not sick. Save them.", consume: false };
      if (player.sick > 0) player.sick = Math.min(player.sick, 5);
      if (player.inf > 0) {
        player.abT = 6;
        player.inf = Math.max(1, player.inf - 6);
        return {
          msg: "You swallow the antibiotics. The burning in the wound dulls — for now.",
          consume: true,
        };
      }
      return { msg: "Your stomach settles.", consume: true };
    },
  },
  iodine: {
    name: "Potassium Iodide",
    stack: 10,
    desc: "Protects your thyroid: for about 15 hours, radiation hurts you half as much.",
    use() {
      player.ioT = 15;
      return { msg: "Potassium iodide. You'll soak up half the radiation for a while.", consume: true };
    },
  },
  prussian: {
    name: "Prussian Blue",
    stack: 5,
    desc: "Binds radioactive caesium so your body flushes it out. Removes a good part of your radiation dose.",
    use() {
      if (!(player.rad > 4)) return { msg: "You haven't taken in much radiation.", consume: false };
      player.rad = Math.max(0, player.rad - 35);
      return { msg: "You take the Prussian blue capsules. The nausea starts to ease.", consume: true };
    },
  },
  geiger: {
    name: "Geiger Counter",
    stack: 1,
    desc: "Clicks faster the more radiation there is. Carry it to see the level on screen.",
    use() {
      const lv = radLevel(player.x, player.y);
      return {
        msg:
          lv <= 0
            ? `The counter ticks lazily — background levels. Your dose: ${Math.round(player.rad || 0)}%.`
            : `Geiger counter: ${(lv * 12).toFixed(1)} mSv/h — ${lv > 0.5 ? "deadly" : lv > 0.2 ? "dangerous" : "elevated"}. Your dose: ${Math.round(player.rad || 0)}%.`,
        consume: false,
      };
    },
  },
  labnotes: {
    name: "Research Notes",
    stack: 1,
    desc: "A clipboard from the Halcyon annex.",
    use() {
      openActions("Research Notes — Halcyon Annex", [
        [
          "HALCYON RESEARCH ANNEX · Black Rock Nuclear Station. Day 3 after the flare. Generator B died at 04:10. The freezers are above −20 °C and the Level 2 seals need mains power — we have lost negative pressure. HV-7 is out.",
          null,
        ],
        [
          "Dr. Imani says the antiviral works at any stage, as long as the patient is still breathing. The remaining doses are in the cold store freezer. If you are reading this: take them, and get out before the reactor building lets go.",
          null,
        ],
        ["Close", () => {}],
      ]);
      return { msg: "You read the notes.", consume: false };
    },
  },
  hazmat: {
    name: "Hazmat Suit",
    stack: 1,
    wear: "coat",
    desc: "Sealed protective suit: blocks most radiation and makes bites less likely to break the skin. Not warm.",
  },
  gasmask: {
    name: "Gas Mask",
    stack: 1,
    wear: "head",
    desc: "Filters radioactive dust: roughly halves the radiation you take in.",
  },
  police_cap: { name: "Police Cap", stack: 1, wear: "head", desc: "Standard issue. Mostly for looks now." },
  plate_heavy: {
    name: "Heavy Plate Armor",
    stack: 1,
    wear: "body",
    desc: "Plant security armor: the best protection there is — and bites rarely get through.",
  },
  lmg: {
    name: "M249 SAW",
    stack: 1,
    weapon: true,
    desc: "Belt-fed light machine gun (5.56mm). Hold to fire. Extremely loud — everything for miles will hear it.",
  },
  dmr: {
    name: "Mk 14 DMR",
    stack: 1,
    weapon: true,
    desc: "Semi-automatic marksman rifle (.308). Takes scopes and a rifle suppressor.",
  },
});
Object.assign(WEAPONS, {
  lmg: {
    name: "M249 SAW",
    dmg: 25,
    range: 340,
    cd: 0.085,
    spread: 0.13,
    noise: 42,
    ranged: true,
    ammo: "ammo_556",
    len: 11,
    col: "#2a2c2e",
    auto: true,
  },
  dmr: {
    name: "Mk 14 DMR",
    dmg: 68,
    range: 600,
    cd: 0.42,
    spread: 0.04,
    noise: 38,
    ranged: true,
    ammo: "rifle_ammo",
    len: 13,
    col: "#3a3e34",
  },
});
Object.assign(WEAR, {
  gasmask: { slot: "head", armor: 0.04, col: "#2e302e", name: "Gas Mask" },
  police_cap: { slot: "head", armor: 0.02, col: "#1c2438", name: "Police Cap" },
  plate_heavy: { slot: "body", armor: 0.46, col: "#2e3230", name: "Heavy Plate Armor" },
});
COATS.hazmat = { warm: 2, rain: 0.95, col: "#c8b030" };
Object.assign(PRICE, {
  serum: 900,
  antibiotics: 70,
  iodine: 25,
  prussian: 60,
  geiger: 120,
  labnotes: 5,
  hazmat: 220,
  gasmask: 90,
  police_cap: 10,
  plate_heavy: 400,
  lmg: 700,
  dmr: 600,
});
ATTACH.sup_rifle.fits.push("dmr");
ATTACH.scope_4x.fits.push("dmr");
ATTACH.scope_8x.fits.push("dmr");
ATTACH.red_dot.fits.push("lmg");
ATTACH.gun_light.fits.push("lmg");
Object.assign(GUNS, {
  lmg: {
    L: 12,
    parts: [
      [-3, 0, 0, "#2a2c2e"],
      [-3, -2, 1, "#2a2c2e"],
      [0, 6, 0, "#33363a"],
      [1, 5, -1, "#3a3c3e"],
      [6, 12, 0, "#1e1e1e"],
      [2, 4, 1, "#4a4a36"],
      [2, 4, 2, "#4a4a36"],
      [3, 3, 3, "#4a4a36"],
      [9, 9, 1, "#2a2a2a"],
      [10, 10, 2, "#2a2a2a"],
    ],
  },
  dmr: {
    L: 13,
    parts: [
      [-4, 0, 0, "#3a3e34"],
      [-4, -2, 1, "#3a3e34"],
      [0, 6, 0, "#2e3228"],
      [1, 5, -1, "#3a3e34"],
      [6, 13, 0, "#1e1e1e"],
      [2, 2, 1, "#242424"],
      [2, 2, 2, "#242424"],
      [0, 0, 1, "#2e3228"],
    ],
  },
});
Object.assign(LOOT, {
  zbody: {
    rolls: 2,
    chance: 0.5,
    table: [
      ["cloth", 4],
      ["bandage", 2],
      ["beans", 1],
      ["water", 1],
      ["pills", 1],
      ["matches", 1],
      ["cash", 2],
      ["ammo", 1],
      ["ring", 1],
      ["watch", 1],
    ],
  },
  plantarms: {
    rolls: 3,
    chance: 0.85,
    table: [
      ["lmg", 2],
      ["dmr", 2],
      ["m4", 2],
      ["ammo_556", 5],
      ["rifle_ammo", 4],
      ["sup_rifle", 1],
      ["scope_8x", 1],
      ["plate_heavy", 2],
      ["mil_helmet", 2],
      ["tac_vest", 1],
    ],
  },
  plantcrate: {
    rolls: 2,
    chance: 0.85,
    table: [
      ["hazmat", 3],
      ["gasmask", 4],
      ["geiger", 2],
      ["iodine", 4],
      ["prussian", 2],
      ["batteries", 2],
      ["firstaid", 2],
      ["mre", 2],
    ],
  },
  plantlab: {
    rolls: 2,
    chance: 0.85,
    table: [
      ["antibiotics", 4],
      ["serum", 1],
      ["labnotes", 1],
      ["prussian", 3],
      ["iodine", 2],
      ["firstaid", 2],
      ["vitamins", 1],
    ],
  },
  labsafe: { rolls: 2, chance: 1, table: [["serum", 1]] },
  labdesk: { rolls: 1, chance: 1, table: [["labnotes", 1]] },
});
Object.assign(OBJ_NAMES, {
  bigpart: "Plant Building",
  labbench: "Lab Bench",
  freezer: "Cold Store Freezer",
  hazcrate: "Hazmat Crate",
  radbarrel: "Waste Drum",
  labdesk: "Desk",
  radsign: "Warning Sign",
  seclocker: "Security Locker",
});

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
  ICONS.serum = mk((p) => {
    p(6, 1, 4, 2, "#c8ccd0");
    p(5, 3, 6, 11, "#e8eef0");
    p(6, 5, 4, 8, "#6ad0a0");
    p(6, 5, 4, 1, "#9ae8c4");
    p(5, 14, 6, 1, "#9aa0a4");
    p(7, 7, 2, 2, "#e8fff4");
  });
  ICONS.antibiotics = mk((p) => {
    p(4, 3, 8, 11, "#e8e4dc");
    p(4, 3, 8, 2, "#d04a3a");
    p(5, 7, 6, 4, "#ffffff");
    p(6, 8, 4, 1, "#3a6ab0");
    p(6, 10, 3, 1, "#3a6ab0");
  });
  ICONS.iodine = mk((p) => {
    p(2, 5, 12, 7, "#d8dce0");
    p(2, 5, 12, 1, "#ffffff");
    p(4, 7, 2, 3, "#7a5aa0");
    p(7, 7, 2, 3, "#7a5aa0");
    p(10, 7, 2, 3, "#7a5aa0");
  });
  ICONS.prussian = mk((p) => {
    p(5, 2, 6, 12, "#2a3a7a");
    p(5, 2, 6, 2, "#c8ccd0");
    p(6, 6, 4, 5, "#3a5ab0");
    p(7, 7, 2, 1, "#8aa8e8");
  });
  ICONS.geiger = mk((p) => {
    p(2, 5, 10, 9, "#c8a428");
    p(2, 5, 10, 1, "#e0c050");
    p(3, 7, 6, 4, "#2a3a2a");
    p(4, 8, 3, 1, "#7ad07a");
    p(12, 7, 3, 2, "#3a3a3a");
    p(14, 4, 1, 4, "#3a3a3a");
    p(9, 12, 2, 1, "#3a3010");
  });
  ICONS.labnotes = mk((p) => {
    p(3, 2, 10, 13, "#7a5a3a");
    p(4, 4, 8, 10, "#efece2");
    p(6, 1, 4, 3, "#9aa0a4");
    p(5, 6, 6, 1, "#7a7a7a");
    p(5, 8, 6, 1, "#7a7a7a");
    p(5, 10, 4, 1, "#7a7a7a");
  });
  ICONS.hazmat = mk((p) => {
    p(4, 2, 8, 3, "#c8b030");
    p(5, 3, 6, 2, "#3a4a4a");
    p(3, 5, 10, 6, "#c8b030");
    p(2, 5, 2, 6, "#b09a20");
    p(12, 5, 2, 6, "#b09a20");
    p(4, 11, 3, 4, "#b09a20");
    p(9, 11, 3, 4, "#b09a20");
    p(7, 6, 2, 2, "#1a1a1a");
  });
  ICONS.gasmask = mk((p) => {
    p(3, 3, 10, 9, "#2e302e");
    p(4, 5, 3, 3, "#5a6a62");
    p(9, 5, 3, 3, "#5a6a62");
    p(5, 5, 1, 1, "#9aaaa2");
    p(10, 5, 1, 1, "#9aaaa2");
    p(6, 10, 4, 4, "#4a4c4a");
    p(7, 13, 2, 2, "#6a6c6a");
    p(2, 4, 1, 4, "#1a1a1a");
    p(13, 4, 1, 4, "#1a1a1a");
  });
  ICONS.police_cap = mk((p) => {
    p(3, 5, 10, 5, "#1c2438");
    p(4, 4, 8, 1, "#1c2438");
    p(3, 9, 10, 1, "#2a3450");
    p(2, 10, 9, 2, "#0c101a");
    p(7, 6, 2, 2, "#d8b040");
  });
  ICONS.plate_heavy = mk((p) => {
    p(3, 3, 10, 11, "#2e3230");
    p(2, 3, 2, 4, "#2e3230");
    p(12, 3, 2, 4, "#2e3230");
    p(4, 6, 3, 3, "#1e2220");
    p(9, 6, 3, 3, "#1e2220");
    p(5, 10, 6, 3, "#3e4240");
    p(3, 3, 10, 1, "#4a4e4c");
  });
  ICONS.lmg = mk((p) => {
    p(0, 7, 3, 2, "#2a2c2e");
    p(3, 6, 6, 3, "#33363a");
    p(9, 7, 7, 1, "#1e1e1e");
    p(4, 9, 4, 4, "#4a4a36");
    p(11, 8, 1, 3, "#2a2a2a");
    p(13, 8, 1, 3, "#2a2a2a");
    p(5, 5, 3, 1, "#3a3c3e");
  });
  ICONS.dmr = mk((p) => {
    p(0, 7, 4, 2, "#3a3e34");
    p(0, 9, 2, 2, "#3a3e34");
    p(4, 7, 5, 2, "#2e3228");
    p(9, 7, 7, 1, "#1e1e1e");
    p(5, 9, 2, 3, "#242424");
    p(5, 6, 3, 1, "#3a3e34");
  });
}

// ---------------- Sound: groans, bites, banging, geiger ----------------
const ZS = (() => {
  let wb = null,
    nb = null;
  function ctx() {
    if (!window.SFX || !SFX.ready) return null;
    const t = SFX.tap();
    if (!t || !t.ac) return null;
    if (!wb) {
      const ac = t.ac,
        n = ac.sampleRate;
      wb = ac.createBuffer(1, n, ac.sampleRate);
      nb = ac.createBuffer(1, n, ac.sampleRate);
      const w = wb.getChannelData(0),
        b = nb.getChannelData(0);
      let l = 0;
      for (let i = 0; i < n; i++) {
        w[i] = Math.random() * 2 - 1;
        l = (l + 0.03 * (Math.random() * 2 - 1)) / 1.03;
        b[i] = l * 3;
      }
    }
    return t;
  }
  function pos(x, y, range) {
    if (x === undefined || !player) return { g: 1, pan: 0, lp: 20000 };
    const dx = x - player.x,
      dy = y - player.y,
      d = Math.hypot(dx, dy) / T;
    return {
      g: Math.max(0, 1 - d / range) ** 1.5,
      pan: Math.max(-1, Math.min(1, dx / (10 * T))),
      lp: player.inB >= 0 && !driving ? 2400 : Math.max(700, 12000 - d * 400),
    };
  }
  function chain(t, p, vol) {
    const ac = t.ac;
    if (p.g * vol < 0.01) return null;
    const g = ac.createGain();
    g.gain.value = p.g * vol;
    const f = ac.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = p.lp;
    if (ac.createStereoPanner) {
      const pn = ac.createStereoPanner();
      pn.pan.value = p.pan;
      f.connect(pn);
      pn.connect(g);
    } else f.connect(g);
    g.connect(t.master);
    return f;
  }
  function burst(
    t,
    dst,
    { f = 1000, q = 1, dur = 0.08, vol = 0.5, type = "bandpass", delay = 0, brown = false },
  ) {
    const ac = t.ac,
      t0 = ac.currentTime + delay;
    const s = ac.createBufferSource();
    s.buffer = brown ? nb : wb;
    s.loop = true;
    const fl = ac.createBiquadFilter();
    fl.type = type;
    fl.frequency.value = f;
    fl.Q.value = q;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    s.connect(fl);
    fl.connect(g);
    g.connect(dst);
    s.start(t0, Math.random() * 0.5);
    s.stop(t0 + dur + 0.05);
  }
  function thud(t, dst, { f = 60, dur = 0.15, vol = 0.6, delay = 0 }) {
    const ac = t.ac,
      t0 = ac.currentTime + delay;
    const o = ac.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(f * 1.6, t0);
    o.frequency.exponentialRampToValueAtTime(f, t0 + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g);
    g.connect(dst);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  function voice(
    t,
    dst,
    { f = 90, dur = 1.2, vib = 7, depth = 6, form = 650, vol = 0.5, delay = 0, rough = 0.5 },
  ) {
    const ac = t.ac,
      t0 = ac.currentTime + delay;
    const o = ac.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(f * 1.15, t0);
    o.frequency.exponentialRampToValueAtTime(f * 0.8, t0 + dur);
    const lfo = ac.createOscillator();
    lfo.frequency.value = vib;
    const lg = ac.createGain();
    lg.gain.value = depth;
    lfo.connect(lg);
    lg.connect(o.frequency);
    const bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = form;
    bp.Q.value = 1.6;
    const bp2 = ac.createBiquadFilter();
    bp2.type = "bandpass";
    bp2.frequency.value = form * 1.9;
    bp2.Q.value = 3;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + dur * 0.25);
    g.gain.setValueAtTime(vol * 0.8, t0 + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(bp);
    o.connect(bp2);
    bp.connect(g);
    bp2.connect(g);
    g.connect(dst);
    const s = ac.createBufferSource();
    s.buffer = nb;
    s.loop = true;
    const nf = ac.createBiquadFilter();
    nf.type = "bandpass";
    nf.frequency.value = form * 1.2;
    nf.Q.value = 0.8;
    const ng = ac.createGain();
    ng.gain.setValueAtTime(0, t0);
    ng.gain.linearRampToValueAtTime(vol * rough, t0 + dur * 0.3);
    ng.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    s.connect(nf);
    nf.connect(ng);
    ng.connect(dst);
    o.start(t0);
    lfo.start(t0);
    s.start(t0, Math.random());
    o.stop(t0 + dur + 0.1);
    lfo.stop(t0 + dur + 0.1);
    s.stop(t0 + dur + 0.1);
  }
  return {
    groan(x, y, angry) {
      if(window.SFX?.zed29(angry?"zed_rage":"zed_idle",x,y,24))return;
      const t = ctx();
      if (!t) return;
      const dst = chain(t, pos(x, y, 24), angry ? 0.5 : 0.34);
      if (!dst) return;
      voice(t, dst, {
        f: 68 + Math.random() * 45,
        dur: angry ? 0.8 + Math.random() * 0.5 : 1.1 + Math.random() * 0.9,
        vib: 4 + Math.random() * 5,
        depth: angry ? 11 : 5,
        form: 480 + Math.random() * 360,
        vol: 0.5,
        rough: angry ? 0.8 : 0.5,
      });
    },
    bite(x, y) {
      if(window.SFX?.zed29("zed_bite",x,y,10))return;
      const t = ctx();
      if (!t) return;
      const dst = chain(t, pos(x, y, 10), 0.7);
      if (!dst) return;
      voice(t, dst, { f: 125, dur: 0.35, vib: 14, depth: 22, form: 950, vol: 0.55, rough: 1 });
      burst(t, dst, { f: 1600, q: 1.2, dur: 0.07, vol: 0.7, delay: 0.05 });
      burst(t, dst, { f: 700, q: 1, dur: 0.1, vol: 0.5, delay: 0.1 });
    },
    bang(x, y) {
      if(window.SFX?.zed29("zed_bang",x,y,26))return;
      const t = ctx();
      if (!t) return;
      const dst = chain(t, pos(x, y, 26), 0.8);
      if (!dst) return;
      thud(t, dst, { f: 55, dur: 0.18, vol: 0.9 });
      burst(t, dst, { f: 380, type: "lowpass", dur: 0.14, vol: 0.6, brown: true });
      burst(t, dst, { f: 2400, q: 4, dur: 0.04, vol: 0.15 });
    },
    title() {
      const t = ctx();
      if (!t) return;
      const ac = t.ac;
      const mix = ac.createGain();
      mix.gain.value = 0.9;
      mix.connect(t.master);
      const dl = ac.createDelay();
      dl.delayTime.value = 0.23;
      const fb = ac.createGain();
      fb.gain.value = 0.38;
      const wet = ac.createBiquadFilter();
      wet.type = "lowpass";
      wet.frequency.value = 1600;
      mix.connect(dl);
      dl.connect(wet);
      wet.connect(fb);
      fb.connect(dl);
      wet.connect(t.master);
      voice(t, mix, { f: 58, dur: 2.5, vib: 3.5, depth: 7, form: 420, vol: 0.75, rough: 0.9 });
      voice(t, mix, { f: 92, dur: 1.9, vib: 6, depth: 10, form: 760, vol: 0.32, delay: 0.3, rough: 0.6 });
    },
    click() {
      const t = ctx();
      if (!t) return;
      const dst = chain(t, { g: 1, pan: (Math.random() - 0.5) * 0.3, lp: 20000 }, 0.35);
      if (dst) burst(t, dst, { f: 3500, type: "highpass", dur: 0.006, vol: 0.9 });
    },
  };
})();

// ---------------- Zombies ----------------
// They live in the raiders array (so guns, melee, cars, auto-aim and noise all already reach them),
// flagged z.zed — with their own brain, looks and death.
const ZSKINS = ["#a3aa92", "#949c86", "#b4b09c", "#8a9480", "#a89c8c", "#7f8a78"];
function greyed(hex, f = 0.4, dk = 0.85) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16,
    g = (n >> 8) & 255,
    b = n & 255;
  const a = (r + g + b) / 3;
  const c = (v) =>
    Math.max(0, Math.min(255, Math.round((v * (1 - f) + a * f) * dk)))
      .toString(16)
      .padStart(2, "0");
  return "#" + c(r) + c(g) + c(b);
}
function zedLook(kind, sex, base) {
  const L = base ? { ...base } : randomLook(sex);
  L.skin = rpick(ZSKINS);
  L.z = true;
  delete L.mask;
  const outfit = {
    gown: ["#8aa4b4", "#7a94a4"],
    doctor: ["#cfcfc6", "#bcc8c4"],
    cop: ["#22304a"],
    soldier: ["#4e5a38", "#5a5a44"],
    hazmat: ["#c8b030"],
    worker: ["#d07a2a", "#3a5a8a", "#6a6a6a"],
  }[kind];
  if (outfit) {
    L.jacket = rpick(outfit);
    if (kind === "gown" || kind === "hazmat") L.pants = L.jacket;
    else if (kind === "cop") L.pants = "#1a2236";
    else if (kind === "soldier") L.pants = "#4a4e3a";
    else if (kind === "doctor") L.pants = "#3a4a5a";
  }
  L.jacket = greyed(L.jacket, 0.35, 0.85);
  L.jacketD = darkHex(L.jacket, 0.75);
  L.pants = greyed(L.pants, 0.3, 0.85);
  return L;
}
let hospitalsCache = null;
function hospitals() {
  if (!hospitalsCache) hospitalsCache = buildings.filter((b) => b && b.t === "hospital");
  return hospitalsCache;
}
function nearHospital(x, y, r) {
  return hospitals().some((b) => Math.hypot((b.x + b.w / 2) * T - x, (b.y + b.h / 2) * T - y) < r * T);
}
function plantDist(x, y) {
  return plant ? Math.hypot(x / T - plant.cx, y / T - plant.cy) : 1e9;
}
function zKindAt(x, y) {
  const r = Math.random();
  if (plantDist(x, y) < 34) return r < 0.55 ? "hazmat" : r < 0.85 ? "worker" : "soldier";
  if (nearHospital(x, y, 16)) return r < 0.45 ? "gown" : r < 0.7 ? "doctor" : "civ";
  if (typeof milBaseNear === "function" && milBaseNear(x / T, y / T, 16)) return r < 0.7 ? "soldier" : "civ";
  const tx = Math.floor(x / T),
    ty = Math.floor(y / T);
  if (inB(tx, ty)) {
    const bi = bld[idx(tx, ty)];
    if (bi >= 0 && buildings[bi] && buildings[bi].t === "police" && r < 0.6) return "cop";
  }
  return r < 0.05 ? "cop" : r < 0.08 ? "soldier" : r < 0.11 ? "worker" : "civ";
}
function spawnZed(x, y, o = {}) {
  const kind = o.kind || zKindAt(x, y),
    sex = Math.random() < 0.5 ? "m" : "f",
    hp = zd("hp") * (0.85 + Math.random() * 0.3);
  const head =
    kind === "hazmat" && Math.random() < 0.6
      ? "gasmask"
      : kind === "soldier" && Math.random() < 0.5
        ? "mil_helmet"
        : kind === "cop" && Math.random() < 0.5
          ? "police_cap"
          : null;
  const z = {
    x,
    y,
    hp,
    max: hp,
    face: rpick(["down", "up", "left", "right"]),
    phase: Math.random() * 6,
    moving: false,
    state: o.state || "idle",
    zed: true,
    isRaider: true,
    camp: -1,
    kind,
    look: zedLook(kind, sex, o.look),
    equip: { head, body: kind === "soldier" && Math.random() < 0.3 ? "vest_light" : null },
    weapon: "fists",
    speed: zd("sp") * (0.85 + Math.random() * 0.3),
    wind: 0,
    cd: 0,
    hurtT: 0,
    alertT: 0,
    swingT: 0,
    doorT: 0,
    aimAng: 0,
    path: null,
    pathT: 0,
    seenT: 0,
    lastX: o.tx ?? x,
    lastY: o.ty ?? y,
    foe: null,
    wp: null,
    idle: Math.random() * 3,
    groanT: 2 + Math.random() * 10,
    seed: Math.floor(Math.random() * 1e6),
    keep: !!o.keep,
    senseT: Math.random() * 0.3,
    stuckT: 0,
    noDirect: 0,
  };
  raiders.push(z);
  return z;
}
const zedCount = () => raiders.reduce((a, r) => a + (r.zed ? 1 : 0), 0);
function zCountNear(R) {
  let n = 0;
  for (const r of raiders) if (r.zed && Math.hypot(r.x - player.x, r.y - player.y) < R) n++;
  return n;
}
function popTarget() {
  let f = 0.4;
  const reg = regionAt(player.x, player.y);
  if (reg) f = reg.kind === "city" ? 1.5 : reg.kind === "town" ? 1.1 : 0.9;
  if (nearHospital(player.x, player.y, 35)) f += 0.4;
  if (plantDist(player.x, player.y) < 70) f = Math.max(f, 1.7);
  if (typeof milBaseNear === "function" && milBaseNear(player.x / T, player.y / T, 40)) f = Math.max(f, 1.1);
  if (darkness(time) > 0.5) f *= 1.3;
  return Math.round(zd("pop") * f);
}
function zSpot(cx, cy, minD, maxD) {
  for (let a = 0; a < 50; a++) {
    const ang = Math.random() * 6.283,
      d = minD + Math.random() * (maxD - minD);
    const tx = Math.floor((cx + Math.cos(ang) * d * T) / T),
      ty = Math.floor((cy + Math.sin(ang) * d * T) / T);
    if (!inB(tx, ty)) continue;
    const i = idx(tx, ty);
    if (!walk[i] || objGrid[i] || doors.has(i) || map[i] === TL.PIER || churchAt04(tx,ty)) continue;
    if (player && Math.hypot(tx * T + 8 - player.x, ty * T + 12 - player.y) < 14 * T) continue;
    const urban = bld[i] >= 0 || regionId[i] !== 255 || plantDist(tx * T, ty * T) < 40;
    if (!urban && Math.random() < 0.55) continue;
    return [tx * T + 8, ty * T + 12];
  }
  return null;
}
function seedZeds() {
  if (zCountNear(55 * T) > 4) return;
  const n = popTarget();
  for (let k = 0; k < n; k++) {
    const p = zSpot(player.x, player.y, 14, 42);
    if (p) spawnZed(p[0], p[1]);
  }
  // the hospital you wake up in isn't empty
  const pi = idx(Math.floor(player.x / T), Math.floor((player.y - 3) / T)),
    b = bld[pi] >= 0 ? buildings[bld[pi]] : null;
  if (b && b.t === "hospital") {
    let made = 0;
    for (let a = 0; a < 80 && made < 2; a++) {
      const x = b.x + 1 + Math.floor(Math.random() * (b.w - 2)),
        y = b.y + 1 + Math.floor(Math.random() * (b.h - 2)),
        i = idx(x, y);
      if (!walk[i] || objGrid[i] || doors.has(i)) continue;
      if (Math.hypot(x * T + 8 - player.x, y * T + 12 - player.y) < 8 * T) continue;
      spawnZed(x * T + 8, y * T + 12, { kind: Math.random() < 0.6 ? "gown" : "doctor" });
      made++;
    }
  }
}

// who fights whom: the dead attack every living thing, the living all attack the dead
nearestFoe = function (a, range) {
  let best = null,
    bd = range;
  const hostile = (a, c) => (a.zed || c.zed ? !!a.zed !== !!c.zed : isHostile(a, c));
  const consider = (c) => {
    if (!c || c === a || c.dead) return;
    if (!hostile(a, c)) return;
    const d = Math.hypot(c.x - a.x, c.y - a.y);
    if (c === player && player.equip && player.equip.coat === "camo_jacket" && d > range * 0.7) return;
    if (d < bd && los(a.x, a.y - 10, c.x, c.y - 10)) {
      bd = d;
      best = c;
    }
  };
  if (!driving) consider(player);
  for (const r of raiders) consider(r);
  for (const n of npcs) if (n.active) consider(n);
  return best;
};

function zedMove(z, gx, gy, dt, mul) {
  const d = Math.hypot(gx - z.x, gy - z.y);
  if (d < 1) {
    z.moving = false;
    return;
  }
  if (z.noDirect > 0) z.noDirect -= dt;
  const direct = z.noDirect <= 0 && d < 10 * T && los(z.x, z.y - 6, gx, gy - 6);
  let tx = gx,
    ty = gy;
  if (!direct) {
    const ztx = Math.floor(z.x / T),
      zty = Math.floor((z.y - 3) / T);
    z.pathT -= dt;
    if (z.pathT <= 0 || !z.path) {
      z.path = d < 60 * T ? bfs(ztx, zty, Math.floor(gx / T), Math.floor((gy - 3) / T)) : null;
      z.pathT = 1 + Math.random() * 0.6;
    }
    if (z.path && z.path.length) {
      if (z.path[0].x === ztx && z.path[0].y === zty) z.path.shift();
      if (z.path.length) {
        tx = z.path[0].x * T + 8;
        ty = z.path[0].y * T + 12;
      }
    }
    // a closed door in the way: bang on it until it gives
    const di = idx(Math.floor(tx / T), Math.floor((ty - 3) / T)),
      door = doors.get(di);
    if (door && !door.open && Math.hypot(tx - z.x, ty - z.y) < 24) {
      z.moving = false;
      z.face = faceFromAng(Math.atan2(ty - z.y, tx - z.x));
      z.doorT += dt;
      z.bangT = (z.bangT || 0) - dt;
      if (z.bangT <= 0) {
        z.bangT = 0.9 + Math.random() * 0.6;
        ZS.bang(tx, ty);
      }
      const need = door.safe ? 1e9 : (door.code ? 45 : door.built ? 20 : 10)*(door.reinforced?2:1);
      if (z.doorT > need) {
        const locked = !!door.code;
        door.open = true;
        window.SFX?.cue29("break_in",tx,ty,29,.7);
        z.doorT = 0;
        door.code = null;
        if (Math.hypot(z.x - player.x, z.y - player.y) < 22 * T)
          toast(locked ? "The infected broke through a locked door!" : "The infected broke a door down!");
      }
      return;
    }
  }
  let vx = tx - z.x,
    vy = ty - z.y;
  const L = Math.hypot(vx, vy);
  if (L < 0.6) {
    z.moving = false;
    return;
  }
  vx /= L;
  vy /= L;
  const s = Math.min(L, z.speed * mul * dt),
    ox = z.x,
    oy = z.y;
  slide(z, vx * s, vy * s);
  if (direct) {
    if (Math.hypot(z.x - ox, z.y - oy) < s * 0.25) {
      z.stuckT += dt;
      if (z.stuckT > 0.7) {
        z.stuckT = 0;
        z.noDirect = 3;
        z.path = null;
      }
    } else z.stuckT = 0;
  }
  z.moving = true;
  z.phase += dt * 7 * mul;
  z.face = faceFromAng(Math.atan2(vy, vx));
}
function infect() {
  const first = !(player.inf > 0);
  player.inf = Math.max(player.inf || 0, 1);
  if (first) {
    toast("You've been bitten! The wound burns — you're infected.");
    tip(
      "bite",
      "Bitten! Over the next couple of days the infection brings a fever, then you start to turn. Antibiotics slow it down; only the Antiviral Serum cures it. Hospitals may still have a dose — and the Halcyon research annex at Black Rock Nuclear Station (☢ on the map) kept a cold store full of it.",
    );
  }
}
function zedHit(z, foe) {
  const ang = Math.atan2(foe.y - z.y, foe.x - z.x);
  if (foe === player) {
    if (player.onTower || driving) return;
    hurtPlayer(zd("dmg") * (0.8 + Math.random() * 0.4), z, null, false);
    ZS.bite(z.x, z.y);
    const ar = armorOf(player.equip) + (player.equip.body === "plate_heavy" ? 0.25 : 0);
    const ch = zd("bite") * (1 - Math.min(0.85, ar * 1.3)) * (player.equip.coat === "hazmat" ? 0.6 : 1);
    if (Math.random() < ch) infect();
    if (player.health <= 0) player.cause = "zeds";
  } else hitPerson(foe, zd("dmg") * 1.3, z, ang, 3);
}
function updateZed(z, dt) {
  if (z.hurtT > 0) z.hurtT -= dt;
  if (z.alertT > 0) z.alertT -= dt;
  if (z.swingT > 0) z.swingT -= dt;
  z.cd = Math.max(0, z.cd - dt);
  const dP = Math.hypot(player.x - z.x, player.y - z.y);
  if (dP > 75 * T && !z.keep) {
    raiders.splice(raiders.indexOf(z), 1);
    return;
  }
  if (dP > 62 * T && z.state === "idle") {
    z.moving = false;
    return;
  }
  const dk = darkness(time);
  let foe =
    z.foe &&
    !z.foe.dead &&
    !(z.foe === player && driving) &&
    (z.foe === player || raiders.includes(z.foe) || npcs.includes(z.foe))
      ? z.foe
      : null;
  if (foe && Math.hypot(foe.x - z.x, foe.y - z.y) > 14 * T) foe = null;
  z.senseT -= dt;
  if (z.senseT <= 0) {
    z.senseT = 0.25 + Math.random() * 0.2;
    const sight = (7 * (1 - dk) + 3.2 * dk) * T * (dk > 0.3 && playerLit() ? 1.6 : 1);
    const f = nearestFoe(z, sight);
    if (f && (!foe || Math.hypot(f.x - z.x, f.y - z.y) < Math.hypot(foe.x - z.x, foe.y - z.y))) foe = f;
    if (!foe && !driving && player.health > 0) {
      const run = (keys.shift || runHeld) && player.moving;
      if (dP < 2.2 * T || (run && dP < 7 * T)) foe = player;
    }
  }
  if (foe) {
    if (z.state !== "chase") {
      z.state = "chase";
      z.alertT = 0.6;
      if (dP < 20 * T) ZS.groan(z.x, z.y, true);
    }
    z.foe = foe;
    z.lastX = foe.x;
    z.lastY = foe.y;
    z.seenT = 0;
  }
  if (z.state === "chase") {
    if (!foe) {
      z.seenT += dt;
      if (z.seenT > 6) {
        z.state = "search";
        z.seenT = 0;
      } else zedMove(z, z.lastX, z.lastY, dt, 1);
    } else {
      const d = Math.hypot(foe.x - z.x, foe.y - z.y);
      if (z.wind > 0) {
        z.wind -= dt;
        z.moving = false;
        z.aimAng = Math.atan2(foe.y - z.y, foe.x - z.x);
        z.face = faceFromAng(z.aimAng);
        if (z.wind <= 0) {
          z.swingT = 0.2;
          z.cd = 1 + Math.random() * 0.5;
          if (d < 19) zedHit(z, foe);
        }
      } else if (d < 15 && z.cd <= 0) z.wind = 0.55;
      else if (d > 11) zedMove(z, foe.x, foe.y, dt, 1);
      else {
        z.moving = false;
        z.face = faceFromAng(Math.atan2(foe.y - z.y, foe.x - z.x));
      }
    }
  } else if (z.state === "search") {
    z.seenT += dt;
    zedMove(z, z.lastX, z.lastY, dt, 0.8);
    if (Math.hypot(z.lastX - z.x, z.lastY - z.y) < 14 || z.seenT > 25) {
      z.state = "idle";
      z.idle = 2 + Math.random() * 4;
      z.wp = null;
    }
  } else {
    if (z.idle > 0) {
      z.idle -= dt;
      z.moving = false;
    } else {
      if (!z.wp) {
        const a = Math.random() * 6.283,
          r = (1 + Math.random() * 4) * T;
        z.wp = { x: z.x + Math.cos(a) * r, y: z.y + Math.sin(a) * r };
        z.wpT = 6;
      }
      z.wpT -= dt;
      const vx = z.wp.x - z.x,
        vy = z.wp.y - z.y,
        L = Math.hypot(vx, vy);
      if (L < 3 || z.wpT <= 0) {
        z.wp = null;
        z.idle = 2 + Math.random() * 5;
        z.moving = false;
      } else {
        const sp = z.speed * 0.45 * dt,
          ox = z.x,
          oy = z.y;
        slide(z, (vx / L) * sp, (vy / L) * sp);
        z.moving = true;
        z.phase += dt * 5;
        z.face = faceFromAng(Math.atan2(vy, vx));
        if (Math.hypot(z.x - ox, z.y - oy) < sp * 0.2) z.wp = null;
      }
    }
  }
  for (const o of raiders)
    if (o !== z && o.zed) {
      const sx = z.x - o.x,
        sy = z.y - o.y,
        sd = Math.hypot(sx, sy);
      if (sd > 0 && sd < 9) slide(z, (sx / sd) * 0.5, (sy / sd) * 0.5);
    }
  z.groanT -= dt;
  if (z.groanT <= 0) {
    const c = z.state === "chase";
    z.groanT = (c ? 3 : 8) + Math.random() * (c ? 4 : 12);
    if (dP < 24 * T) ZS.groan(z.x, z.y, c);
  }
}
const _updateRaiderZ = updateRaider;
updateRaider = function (r, dt) {
  if (r.zed) updateZed(r, dt);
  else _updateRaiderZ(r, dt);
};

let zBodies = [];
const _killRaiderZ = killRaider;
killRaider = function (r, ang) {
  if (!r.zed) {
    _killRaiderZ(r, ang);
    return;
  }
  const i = raiders.indexOf(r);
  if (i >= 0) raiders.splice(i, 1);
  if (r.byPlayer) player.zkills = (player.zkills || 0) + 1;
  blood(r.x, r.y - 6, ang, 14);
  let tx = Math.floor(r.x / T),
    ty = Math.floor((r.y - 3) / T);
  const free = (x, y) => inB(x, y) && walk[idx(x, y)] && !objGrid[idx(x, y)] && !doors.has(idx(x, y));
  if (!free(tx, ty)) {
    outer: for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        if (free(tx + dx, ty + dy)) {
          tx += dx;
          ty += dy;
          break outer;
        }
  }
  if (free(tx, ty)) {
    const o = addObj({
      type: "body",
      x: tx,
      y: ty,
      solid: false,
      container: "zbody",
      drop: null,
      gear: r.equip.head === "gasmask" && Math.random() < 0.5 ? ["gasmask"] : [],
      pal: r.look,
      dir: Math.cos(ang) >= 0 ? 1 : -1,
      sortY: ty * T + 1,
    });
    zBodies.push(o);
    // don't let the streets fill up with thousands of bodies
    if (zBodies.length > 45) {
      zBodies = zBodies.filter((b) => objs.includes(b));
      zBodies.sort(
        (a, b) =>
          Math.hypot(b.x * T - player.x, b.y * T - player.y) -
          Math.hypot(a.x * T - player.x, a.y * T - player.y),
      );
      while (zBodies.length > 35) {
        const b = zBodies.shift();
        if (objs.includes(b) && Math.hypot(b.x * T - player.x, b.y * T - player.y) > 20 * T) removeObj(b);
      }
    }
  }
  for (let k = 0; k < 6; k++)
    addDecal(
      r.x + (Math.random() - 0.5) * 12,
      r.y - 2 + (Math.random() - 0.5) * 7,
      Math.random() < 0.5 ? "#3a1a10" : "#2e140c",
      1 + ((Math.random() * 2) | 0),
    );
};

// ---------------- Drawing the infected ----------------
function drawZed(g, r, x, y) {
  const lean = r.moving ? Math.round(Math.sin(r.phase * 0.5)) : 0,
    X = x + lean;
  drawHuman(g, X, y, {
    face: r.face,
    phase: r.phase,
    moving: r.moving,
    look: r.look,
    flash: r.hurtT > 0,
    weapon: "fists",
    wAng: 0,
    head: r.equip.head,
    body: r.equip.body,
  });
  const P = (a, b, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(X + a, y + b, w, h);
    },
    L = r.look,
    s = r.seed;
  if (r.hurtT <= 0) {
    const torn=(s&1)?-4:2;
    P(torn,-10,2,4,"#45372f");P(torn,-9,2,1,"#855148");P(torn+1,-6,1,2,"#443132");
    P(-3,-12,2,1,"#b0a390");P(1,-8,2,1,"#63312b");
    const bl = ["#5a1410", "#6e1a14", "#4a100c"];
    for (let k = 0; k < 3; k++) {
      const bx = -4 + ((s >> (k * 3)) % 8),
        by = -13 + ((s >> (k * 4 + 1)) % 6);
      P(bx, by, k === 0 ? 2 : 1, 1, bl[k]);
    }
    if (r.equip.head !== "gasmask") {
      if (r.face === "down") {
        P(-2, -17, 1, 1, "#e8e4c0");
        P(1, -17, 1, 1, "#e8e4c0");
        P(-1, -15, 2, 1, "#3a1010");
      } else if (r.face !== "up") {
        P(r.face === "left" ? -3 : 2, -18, 1, 1, "#e8e4c0");
      }
    }
    if (r.state === "chase" || r.wind > 0) {
      const up = r.wind > 0 ? -2 : 0;
      if (r.face === "left" || r.face === "right") {
        const m = r.face === "left" ? -1 : 1;
        P(m > 0 ? 2 : -8, -12 + up, 6, 2, L.jacketD);
        P(m > 0 ? 8 : -9, -12 + up, 1, 2, L.skin);
      } else if (r.face === "down") {
        P(-6, -12 + up, 2, 3, L.jacketD);
        P(4, -12 + up, 2, 3, L.jacketD);
        P(-6, -9 + up, 2, 1, L.skin);
        P(4, -9 + up, 2, 1, L.skin);
      }
    }
  }
  if (r.hp < r.max) {
    g.fillStyle = "#000";
    g.fillRect(x - 6, y - 28, 12, 3);
    g.fillStyle = "#8a9a5a";
    g.fillRect(x - 5, y - 27, Math.max(0, Math.round((10 * r.hp) / r.max)), 1);
  }
  if (r.wind > 0) {
    g.fillStyle = "#ff5a3a";
    g.fillRect(x, y - 35, 1, 4);
    g.fillRect(x, y - 30, 1, 1);
  }
}
const _drawRaiderZ = drawRaider;
drawRaider = function (g, r, x, y) {
  if (r.zed) drawZed(g, r, x, y);
  else _drawRaiderZ(g, r, x, y);
};
const _drawHelmetZ = drawHelmet;
drawHelmet = function (g, x, y, id, f) {
  const P = (a, b, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x + a, y + b, w, h);
  };
  if (id === "police_cap") {
    const c = "#1c2438";
    P(-4, -23, 8, 3, c);
    P(-3, -24, 6, 1, c);
    P(-4, -21, 8, 1, "#2a3450");
    if (f === "down") {
      P(-4, -20, 8, 1, "#0c101a");
      P(-1, -23, 2, 1, "#d8b040");
    } else if (f !== "up") {
      const m = f === "left" ? -1 : 1;
      P(m < 0 ? -6 : 2, -20, 4, 1, "#0c101a");
      P(m < 0 ? -3 : 1, -23, 2, 1, "#d8b040");
    }
    return;
  }
  if (id === "gasmask") {
    if (f === "down") {
      P(-3, -21, 6, 1, "#1a1a1a");
      P(-3, -19, 6, 4, "#2e302e");
      P(-2, -18, 2, 2, "#5a6a62");
      P(1, -18, 2, 2, "#5a6a62");
      P(-2, -18, 1, 1, "#8a9a92");
      P(1, -18, 1, 1, "#8a9a92");
      P(-1, -15, 2, 2, "#4a4c4a");
      P(-1, -14, 2, 1, "#6a6c6a");
    } else if (f === "up") {
      P(-3, -19, 6, 1, "#1a1a1a");
      P(-3, -17, 6, 1, "#1a1a1a");
    } else {
      const m = f === "left" ? -1 : 1;
      P(-3, -20, 6, 1, "#1a1a1a");
      P(m < 0 ? -3 : 0, -19, 3, 4, "#2e302e");
      P(m < 0 ? -3 : 2, -18, 1, 1, "#8a9a92");
      P(m < 0 ? -5 : 3, -16, 2, 3, "#4a4c4a");
    }
    return;
  }
  _drawHelmetZ(g, x, y, id, f);
};

// ---------------- Black Rock Nuclear Station ----------------
let plant = null;
const RAD_R = 46;
function radLevel(x, y) {
  if (!plant) return 0;
  const d = Math.hypot(x / T - plant.cx, y / T - plant.cy);
  return d >= RAD_R ? 0 : Math.pow(1 - d / RAD_R, 1.4);
}
const BIG = {};
function mkCv(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  return [c, g];
}
function makeBig() {
  const ramp = (v, cols) => cols[Math.max(0, Math.min(cols.length - 1, Math.floor(v * cols.length)))];
  // cooling tower, seen from above at an angle: the outer shell, the rim, the dark throat
  {
    const [c, g] = mkCv(144, 144),
      cx = 72;
    const walls = ["#5e5c56", "#6e6c66", "#7e7c75", "#8e8c84", "#9e9c94", "#acaaa2", "#b8b6ae"];
    for (let y = 0; y < 144; y++)
      for (let x = 0; x < 144; x++) {
        const ex = (x - cx) / 68,
          ey = (y - 80) / 60;
        if (ex * ex + ey * ey > 1) continue;
        const rx = (x - cx) / 56,
          ry = (y - 58) / 44,
          inRim = rx * rx + ry * ry <= 1,
          tx = (x - cx) / 47,
          ty = (y - 58) / 36,
          inThroat = tx * tx + ty * ty <= 1;
        let col;
        if (inThroat) {
          const dd = Math.sqrt(tx * tx + ty * ty);
          col = ty < -0.2 && dd > 0.82 ? "#3a3834" : dd > 0.9 ? "#2a2826" : "#1a1918";
        } else if (inRim) {
          col = ry < 0 ? "#a8a69e" : "#c6c4bc";
          if (Math.abs(rx * rx + ry * ry - 1) < 0.06) col = "#d4d2ca";
        } else {
          const l = 0.5 - ex * 0.45 + (ey > 0 ? -0.15 : 0);
          col = ramp(l, walls);
          if (th(x, y, 41) < 0.05) col = "#4e4c46";
        }
        g.fillStyle = col;
        g.fillRect(x, y, 1, 1);
      }
    // rust streaks running down the shell, a few cracks
    for (let k = 0; k < 14; k++) {
      const x = 14 + Math.floor(th(k, 3, 7) * 116),
        y0 = 96 + Math.floor(th(k, 4, 7) * 14),
        len = 8 + Math.floor(th(k, 5, 7) * 22);
      for (let y = y0; y < y0 + len; y++) {
        const ex = (x - cx) / 68,
          ey = (y - 80) / 60;
        if (ex * ex + ey * ey > 1) break;
        g.fillStyle = "rgba(90,60,40,.28)";
        g.fillRect(x, y, 1, 1);
      }
    }
    g.fillStyle = "#3a3834";
    for (let k = 0; k < 3; k++) {
      let x = 30 + k * 38,
        y = 104;
      for (let s = 0; s < 14; s++) {
        g.fillRect(x, y, 1, 1);
        x += th(k, s, 9) < 0.5 ? 1 : -1;
        y++;
      }
    }
    // support columns at the foot of the shell
    for (let x = 14; x < 132; x += 7) {
      const ex = (x - cx) / 68;
      const yb = 80 + 60 * Math.sqrt(Math.max(0, 1 - ex * ex));
      g.fillStyle = "#2a2826";
      g.fillRect(x, yb - 5, 3, 4);
    }
    BIG.ctower = c;
  }
  // reactor containment building: concrete base, a dome, and a scorched breach
  {
    const [c, g] = mkCv(128, 128);
    g.fillStyle = "#6e6c66";
    g.fillRect(4, 22, 120, 104);
    g.fillStyle = "#86847c";
    g.fillRect(4, 22, 120, 4);
    g.fillStyle = "#4e4c48";
    g.fillRect(4, 112, 120, 14);
    for (let x = 8; x < 124; x += 12) {
      g.fillStyle = "#5e5c58";
      g.fillRect(x, 114, 1, 12);
    }
    const greys = ["#4a4a46", "#5a5a56", "#6a6a64", "#7c7b74", "#8e8c84", "#a09e96", "#b4b2aa", "#c6c4bc"];
    for (let y = 6; y < 112; y++)
      for (let x = 10; x < 118; x++) {
        const dx = (x - 64) / 52,
          dy = (y - 62) / 50,
          r2 = dx * dx + dy * dy;
        if (r2 > 1) continue;
        const nz = Math.sqrt(1 - r2),
          l = Math.max(0, -dx * 0.5 - dy * 0.6 + nz * 0.62);
        g.fillStyle = ramp(l * 0.95, greys);
        g.fillRect(x, y, 1, 1);
      }
    // breach
    for (let y = 28; y < 62; y++)
      for (let x = 68; x < 104; x++) {
        const dx = (x - 86) / 17,
          dy = (y - 44) / 15,
          r = dx * dx + dy * dy + (th(x, y, 5) - 0.5) * 0.5;
        if (r > 1.35) continue;
        g.fillStyle = r < 0.55 ? "#0e0d0c" : r < 0.9 ? "#2a1e16" : "#3e3a34";
        g.fillRect(x, y, 1, 1);
      }
    g.fillStyle = "#7a4a2a";
    for (let k = 0; k < 9; k++)
      g.fillRect(
        74 + Math.floor(th(k, 1, 3) * 24),
        34 + Math.floor(th(k, 2, 3) * 20),
        1,
        2 + Math.floor(th(k, 6, 3) * 3),
      );
    // debris on the base
    g.fillStyle = "#8a8880";
    for (let k = 0; k < 12; k++)
      g.fillRect(70 + Math.floor(th(k, 8, 3) * 40), 98 + Math.floor(th(k, 9, 3) * 12), 2, 1);
    BIG.reactor = c;
  }
  // turbine hall: long ribbed roof with a collapsed section
  {
    const [c, g] = mkCv(192, 96);
    g.fillStyle = "#55595e";
    g.fillRect(0, 4, 192, 70);
    g.fillStyle = "#6a6e74";
    g.fillRect(0, 4, 192, 3);
    for (let x = 6; x < 192; x += 8) {
      g.fillStyle = "#4a4e52";
      g.fillRect(x, 7, 1, 67);
    }
    g.fillStyle = "#3e4246";
    g.fillRect(0, 74, 192, 22);
    g.fillStyle = "#4a4e52";
    g.fillRect(0, 74, 192, 2);
    for (let x = 10; x < 184; x += 22) {
      g.fillStyle = "#1a1c1e";
      g.fillRect(x, 80, 12, 8);
      g.fillStyle = "#2a3034";
      g.fillRect(x + 1, 81, 4, 3);
      if (th(x, 1, 2) < 0.5) {
        g.fillStyle = "#0e0f10";
        g.fillRect(x + 5, 82, 5, 5);
      }
    }
    for (let y = 22; y < 48; y++)
      for (let x = 120; x < 160; x++) {
        const dx = (x - 140) / 20,
          dy = (y - 35) / 13,
          r = dx * dx + dy * dy + (th(x, y, 3) - 0.5) * 0.4;
        if (r < 1) {
          g.fillStyle = r < 0.7 ? "#121314" : "#2a2c2e";
          g.fillRect(x, y, 1, 1);
        }
      }
    for (const vx of [20, 60, 96]) {
      g.fillStyle = "#3a3e42";
      g.fillRect(vx, 14, 10, 8);
      g.fillStyle = "#24272a";
      g.fillRect(vx + 2, 16, 6, 4);
    }
    BIG.turbine = c;
  }
}
makeBig();
const SMALL_TYPES = new Set([
  "bigpart",
  "labbench",
  "freezer",
  "hazcrate",
  "radbarrel",
  "labdesk",
  "radsign",
  "seclocker",
]);
const _drawObjZ = drawObj;
drawObj = function (g, o, sx, sy, now) {
  if (!SMALL_TYPES.has(o.type)) {
    _drawObjZ(g, o, sx, sy, now);
    return;
  }
  const P = (a, b, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(sx + a, sy + b, w, h);
  };
  switch (o.type) {
    case "bigpart": {
      const s = BIG[o.spr];
      if (s) g.drawImage(s, o.px * 16, o.py * 16, 16, 16, sx, sy, 16, 16);
      break;
    }
    case "labbench":
      P(0, 3, 32, 10, "#c4c8c8");
      P(0, 3, 32, 1, "#e0e4e4");
      P(0, 13, 32, 3, "#7a8086");
      P(3, 13, 6, 2, o.searched ? "#1a1a1a" : "#6a7076");
      P(22, 13, 6, 2, "#6a7076");
      P(5, 4, 2, 3, "#7ac8d8");
      P(5, 4, 2, 1, "#c8eef4");
      P(14, 2, 3, 6, "#2a2a2a");
      P(13, 7, 5, 2, "#3a3a3a");
      P(24, 5, 3, 3, "#a8d870");
      P(18, 6, 4, 3, "#e8e4d8");
      break;
    case "freezer":
      P(1, -10, 14, 24, "#d8dcde");
      P(1, -10, 14, 1, "#f0f4f4");
      P(14, -10, 1, 24, "#a8acae");
      P(2, -6, 12, 1, "#a8acae");
      P(12, -2, 1, 6, "#6a6e70");
      P(3, -8, 4, 2, "#1a221a");
      P(2, 11, 12, 2, "#b8d0dc");
      if (o.searched) P(1, -9, 3, 22, "#2a3a44");
      break;
    case "hazcrate":
      P(1, 3, 14, 12, "#c8a428");
      P(1, 3, 14, 1, "#e0c050");
      P(1, 14, 14, 1, "#7a6418");
      P(1, 3, 1, 12, "#a88a18");
      P(14, 3, 1, 12, "#a88a18");
      P(7, 8, 2, 2, "#1a1a1a");
      P(5, 5, 2, 2, "#1a1a1a");
      P(9, 5, 2, 2, "#1a1a1a");
      P(7, 11, 2, 2, "#1a1a1a");
      if (o.searched) P(1, 2, 14, 2, "#5a4a10");
      break;
    case "radbarrel":
      P(3, 1, 10, 14, "#b89a20");
      P(3, 1, 10, 2, "#d8bc40");
      P(3, 6, 10, 1, "#3a3010");
      P(3, 11, 10, 1, "#3a3010");
      P(12, 1, 1, 14, "#7a6410");
      P(7, 8, 2, 2, "#1a1a1a");
      P(4, 12, 2, 2, "#7a4a20");
      if ((o.seed || 0) % 3 === 0) P(1, 14, 6, 2, "rgba(90,110,40,.55)");
      break;
    case "labdesk":
      P(0, 5, 16, 8, "#6a5a48");
      P(0, 5, 16, 1, "#8a7a64");
      P(0, 13, 16, 3, "#4a3e30");
      P(3, 6, 5, 4, o.searched ? "#c8c4b8" : "#efece2");
      P(9, 7, 4, 3, "#d8d4c8");
      P(10, 1, 5, 5, "#2a2c2e");
      P(11, 2, 3, 3, "#141618");
      break;
    case "radsign":
      P(7, 4, 2, 12, "#5a5a5a");
      P(2, -4, 12, 9, "#d8b830");
      P(2, -4, 12, 1, "#1a1a1a");
      P(2, 4, 12, 1, "#1a1a1a");
      P(2, -4, 1, 9, "#1a1a1a");
      P(13, -4, 1, 9, "#1a1a1a");
      P(7, 0, 2, 2, "#1a1a1a");
      P(5, -2, 2, 2, "#1a1a1a");
      P(9, -2, 2, 2, "#1a1a1a");
      P(7, 2, 2, 1, "#1a1a1a");
      break;
    case "seclocker":
      P(2, -6, 12, 20, "#5a6066");
      P(2, -6, 12, 1, "#7a8086");
      P(8, -6, 1, 20, "#3a3e42");
      for (const vy of [-4, -2, 0]) {
        P(4, vy, 3, 1, "#2a2e32");
        P(10, vy, 3, 1, "#2a2e32");
      }
      P(6, 4, 1, 3, "#9aa0a6");
      P(10, 4, 1, 3, "#9aa0a6");
      if (o.searched) P(9, -5, 5, 18, "#1a1c1e");
      break;
  }
};

const _placePeopleZ = placePeople;
placePeople = function () {
  _placePeopleZ();
  plant = null;
  hospitalsCache = null;
  if (!TDA) return;
  buildPlant();
  placeCops();
};
function buildPlant() {
  const rr = mulberry32(7741),
    BW = 44,
    BH = 32;
  const natural = (t) => t === TL.GRASS || t === TL.FOREST || t === TL.FIELD;
  const tileOk = (x, y) => {
    if (!inB(x, y)) return false;
    const i = idx(x, y);
    return natural(map[i]) && regionId[i] === 255 && bld[i] < 0 && !reserved[i] && !doors.has(i);
  };
  const areaOk = (x0, y0) => {
    for (const [x, y] of [
      [x0, y0],
      [x0 + BW, y0],
      [x0, y0 + BH],
      [x0 + BW, y0 + BH],
      [x0 + BW / 2, y0 + BH / 2],
    ])
      if (!tileOk(x, y)) return false;
    for (let y = y0 - 3; y <= y0 + BH + 3; y += 2)
      for (let x = x0 - 3; x <= x0 + BW + 3; x += 2) if (!tileOk(x, y)) return false;
    return true;
  };
  const nearestRoad = (cx, cy) => {
    let best = null,
      bd = 1e9;
    for (let y = cy - 50; y <= cy + 50; y += 2)
      for (let x = cx - 50; x <= cx + 50; x += 2) {
        if (!inB(x, y) || map[idx(x, y)] !== TL.ASPH) continue;
        const d = Math.hypot(x - cx, y - cy);
        if (d < bd) {
          bd = d;
          best = [x, y];
        }
      }
    return best;
  };
  let site = null;
  {
    const h = SW && SW.hints && SW.hints.plant;
    if (h)
      for (let r = 0; r < 50 && !site; r += 2)
        for (let a = 0; a < 12 && !site; a++) {
          const x0 = Math.round(h[0] + Math.cos(a * 0.52) * r),
            y0 = Math.round(h[1] + Math.sin(a * 0.52) * r);
          if (!areaOk(x0, y0)) continue;
          const road = nearestRoad(x0 + 22, y0 + 16);
          if (road) site = { x0, y0, road };
        }
  }
  for (const minReg of site ? [] : [75, 55, 40]) {
    for (let tries = 0; tries < 12000 && !site; tries++) {
      const x0 = 20 + Math.floor(rr() * (W - BW - 40)),
        y0 = 20 + Math.floor(rr() * (H - BH - 40));
      if (!areaOk(x0, y0)) continue;
      const cx = x0 + BW / 2,
        cy = y0 + BH / 2;
      if (
        regions.some((r) => {
          const [rx, ry] = regionCenter(r);
          return Math.hypot(rx - cx, ry - cy) < minReg;
        })
      )
        continue;
      if (milBases.some((b) => Math.hypot(b.x0 + b.w / 2 - cx, b.y0 + b.h / 2 - cy) < 70)) continue;
      if (camps.some((c) => Math.hypot(c.x / T - cx, c.y / T - cy) < 45)) continue;
      const road = nearestRoad(Math.floor(cx), Math.floor(cy));
      if (!road) continue;
      site = { x0, y0, road };
    }
    if (site) break;
  }
  if (!site) return;
  const { x0, y0, road } = site;
  const clearTile = (x, y, t) => {
    if (!inB(x, y)) return;
    const i = idx(x, y);
    const o = objGrid[i];
    if (o) removeObjRaw(o);
    map[i] = t;
    fden[i] = 0;
  };
  for (let y = y0 - 1; y <= y0 + BH; y++)
    for (let x = x0 - 1; x <= x0 + BW; x++)
      clearTile(x, y, x < x0 || y < y0 || x >= x0 + BW || y >= y0 + BH ? TL.DIRT : TL.CONC);
  const cx = x0 + BW / 2,
    cy = y0 + BH / 2,
    dx = road[0] - cx,
    dy = road[1] - cy;
  const side = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "E" : "W") : dy > 0 ? "S" : "N";
  const gateC = side === "N" || side === "S" ? Math.round(cx) : Math.round(cy);
  const gateAt = (x, y) => {
    if (side === "N" || side === "S") {
      const gy = side === "N" ? y0 : y0 + BH - 1;
      return y === gy && Math.abs(x - gateC) < 2.5;
    }
    const gx = side === "W" ? x0 : x0 + BW - 1;
    return x === gx && Math.abs(y - gateC) < 2.5;
  };
  for (let x = x0; x < x0 + BW; x++)
    for (const y of [y0, y0 + BH - 1]) if (!gateAt(x, y)) map[idx(x, y)] = TL.FENCE;
  for (let y = y0; y < y0 + BH; y++)
    for (const x of [x0, x0 + BW - 1]) if (!gateAt(x, y)) map[idx(x, y)] = TL.FENCE;
  let gx = side === "W" ? x0 - 1 : side === "E" ? x0 + BW : gateC,
    gy = side === "N" ? y0 - 1 : side === "S" ? y0 + BH : gateC;
  const carve = (x, y) => {
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const X = x + a,
          Y = y + b;
        if (!inB(X, Y)) continue;
        const t = map[idx(X, Y)];
        if (t === TL.GRASS || t === TL.FOREST || t === TL.FIELD || t === TL.SAND) {
          clearTile(X, Y, TL.DIRT);
        } else if (t !== TL.DIRT && t !== TL.CONC) return false;
      }
    return true;
  };
  let steps = 0;
  carve(gx, gy);
  while ((gx !== road[0] || gy !== road[1]) && steps++ < 260) {
    if (map[idx(gx, gy)] === TL.ASPH) break;
    if (side === "N" || side === "S" ? gy !== road[1] : gx === road[0]) gy += Math.sign(road[1] - gy);
    else gx += Math.sign(road[0] - gx);
    if (!carve(gx, gy)) break;
  }
  const A = (o) => {
    o.x += x0;
    o.y += y0;
    for (let yy = 0; yy < (o.h || 1); yy++)
      for (let xx = 0; xx < (o.w || 1); xx++) {
        const i = idx(o.x + xx, o.y + yy);
        if (objGrid[i] || map[i] === TL.FENCE || map[i] === TL.WALL) return null;
      }
    return addObj(o);
  };
  const big = (spr, x, y, w, h) => {
    for (let py = 0; py < h; py++)
      for (let px = 0; px < w; px++) A({ type: "bigpart", spr, px, py, x: x + px, y: y + py, solid: true });
  };
  big("ctower", 3, 2, 9, 9);
  big("ctower", 3, 20, 9, 9);
  big("reactor", 16, 4, 8, 8);
  big("turbine", 15, 17, 12, 6);
  // a walled room with no roof left (doorway gap on one side)
  const room = (rx, ry, w, h, gapSide) => {
    for (let y = ry; y < ry + h; y++)
      for (let x = rx; x < rx + w; x++) {
        const X = x0 + x,
          Y = y0 + y,
          i = idx(X, Y),
          edge = x === rx || y === ry || x === rx + w - 1 || y === ry + h - 1;
        const mid =
          gapSide === "S" || gapSide === "N"
            ? Math.abs(x - (rx + w / 2 - 0.5)) < 1
            : Math.abs(y - (ry + h / 2 - 0.5)) < 1;
        const gap =
          edge &&
          mid &&
          ((gapSide === "S" && y === ry + h - 1) ||
            (gapSide === "N" && y === ry) ||
            (gapSide === "W" && x === rx) ||
            (gapSide === "E" && x === rx + w - 1));
        if (edge && !gap) {
          map[i] = TL.WALL;
          mat[i] = 7;
        } else map[i] = TL.LINO;
      }
  };
  // Halcyon research annex (lab) and the security post
  room(30, 3, 12, 9, "S");
  room(31, 20, 9, 7, "N");
  A({ type: "labbench", x: 32, y: 5, w: 2, solid: true, container: "plantlab" });
  A({ type: "labbench", x: 36, y: 5, w: 2, solid: true, container: "plantlab" });
  A({ type: "labbench", x: 32, y: 8, w: 2, solid: true, container: "plantlab" });
  A({ type: "labbench", x: 36, y: 8, w: 2, solid: true, container: "plantlab" });
  A({ type: "freezer", x: 40, y: 4, solid: true, container: "labsafe" });
  A({ type: "freezer", x: 40, y: 5, solid: true, container: "plantlab" });
  A({ type: "labdesk", x: 31, y: 4, solid: true, container: "labdesk" });
  A({ type: "hazcrate", x: 39, y: 9, solid: true, container: "plantcrate" });
  A({ type: "gunrack", x: 32, y: 21, solid: true, container: "plantarms" });
  A({ type: "gunrack", x: 33, y: 21, solid: true, container: "plantarms" });
  A({ type: "seclocker", x: 37, y: 21, solid: true, container: "plantarms" });
  A({ type: "seclocker", x: 38, y: 21, solid: true, container: "plantcrate" });
  A({ type: "ammobox", x: 32, y: 25, solid: true, container: "ammobox" });
  A({ type: "ammobox", x: 38, y: 25, solid: true, container: "ammobox" });
  for (const [x, y] of [
    [14, 14],
    [25, 14],
    [28, 25],
    [13, 26],
    [27, 2],
    [41, 14],
    [2, 16],
    [22, 27],
  ])
    A({ type: "hazcrate", x, y, solid: true, container: "plantcrate" });
  let sd = 0;
  for (const [x, y] of [
    [13, 3],
    [13, 4],
    [14, 3],
    [26, 12],
    [27, 12],
    [26, 13],
    [13, 13],
    [29, 15],
    [29, 16],
    [14, 28],
    [15, 28],
    [24, 28],
    [25, 29],
    [41, 27],
    [2, 30],
  ])
    A({ type: "radbarrel", x, y, solid: true, seed: sd++ });
  // warning signs either side of the gate, outside the fence
  const gs =
    side === "N"
      ? [
          [gateC - x0 - 3, -2],
          [gateC - x0 + 3, -2],
        ]
      : side === "S"
        ? [
            [gateC - x0 - 3, BH + 1],
            [gateC - x0 + 3, BH + 1],
          ]
        : side === "W"
          ? [
              [-2, gateC - y0 - 3],
              [-2, gateC - y0 + 3],
            ]
          : [
              [BW + 1, gateC - y0 - 3],
              [BW + 1, gateC - y0 + 3],
            ];
  for (const [x, y] of gs) A({ type: "radsign", x, y, solid: true });
  plant = { name: "Black Rock Nuclear Station", x0, y0, w: BW, h: BH, cx: x0 + 20, cy: y0 + 8, side };
}
// police officers who held out in some of the stations
const COPS = [
  ["Officer Dana Reyes", "f"],
  ["Officer Tom Brennan", "m"],
  ["Sgt. Marcus Hale", "m"],
  ["Officer Priya Nair", "f"],
  ["Officer Luis Ortega", "m"],
  ["Deputy Kate Sullivan", "f"],
  ["Officer Ben Okafor", "m"],
  ["Sgt. Ruth Calder", "f"],
];
const COP_LINES = [
  "The badge doesn't mean much now. Somebody still has to keep people alive.",
  "We held the station for two days. Then the cells started moaning.",
  "Don't let them get their hands on you. One bite is all it takes.",
  "Got food and water? Then I've got your back out there.",
  "Dispatch went quiet on day three. I've been waiting for orders ever since.",
];
function placeCops() {
  const rr = mulberry32(2718);
  let k = 0;
  for (const b of buildings) {
    if (!b || b.t !== "police") continue;
    const [name, sex] = COPS[k % COPS.length];
    k++;
    if (rr() < 0.25) continue;
    for (let a = 0; a < 50; a++) {
      const x = b.x + 1 + Math.floor(rr() * (b.w - 2)),
        y = b.y + 1 + Math.floor(rr() * (b.h - 2)),
        i = idx(x, y);
      if (!inB(x, y) || solidTile(x, y) || objGrid[i] || doors.has(i)) continue;
      const look = randomLookR(sex, rr);
      look.jacket = "#24304a";
      look.jacketD = "#1a2236";
      look.pants = "#1a2034";
      look.boot = "#0e0e10";
      delete look.mask;
      npcs.push({
        id: 900000 + b.id,
        role: "loner",
        cop: true,
        name,
        x: x * T + 8,
        y: y * T + 12,
        hx: x * T + 8,
        hy: y * T + 12,
        look,
        face: "down",
        phase: 0,
        moving: false,
        hp: 85,
        max: 85,
        weapon: rr() < 0.7 ? "pistol" : "shotgun",
        state: "idle",
        t: rr() * 3,
        cd: 0,
        wind: 0,
        swingT: 0,
        hurtT: 0,
        alive: true,
        recruitable: true,
        path: null,
        pathT: 0,
        dead: false,
        home: b.id,
        vest: rr() < 0.5,
      });
      break;
    }
  }
}
const _drawNPCZ = drawNPC;
drawNPC = function (g, n, sx, sy) {
  if (!n.cop) {
    _drawNPCZ(g, n, sx, sy);
    return;
  }
  let a;
  if (n.wind > 0) a = n.aimAng - 1.3;
  else if (n.swingT > 0) a = n.aimAng - 1.3 + 2.6 * (1 - n.swingT / 0.2);
  else if (n.foe && WEAPONS[n.weapon] && WEAPONS[n.weapon].ranged) a = n.aimAng || 0;
  else a = FACE_ANG[n.face] + 0.9;
  const yy = n.state === "tower" ? sy - 26 : sy;
  drawHuman(g, sx, yy, {
    face: n.face,
    phase: n.phase,
    moving: n.moving,
    look: n.look,
    flash: n.hurtT > 0,
    act: n,
    weapon: n.weapon,
    wAng: a,
    head: "police_cap",
    body: n.vest ? "vest_light" : null,
  });
  const col = n.state === "hostile" ? "#e05a3a" : n.role === "member" ? "#6ad06a" : "#7aa8f0";
  g.fillStyle = col;
  g.fillRect(sx - 1, yy - 28, 3, 2);
  if (n.hp < n.max) {
    g.fillStyle = "#000";
    g.fillRect(sx - 6, yy - 32, 12, 3);
    g.fillStyle = "#6ad06a";
    g.fillRect(sx - 5, yy - 31, Math.max(0, Math.round((10 * n.hp) / n.max)), 1);
  }
};
const _talkToZ = talkTo;
talkTo = function (n) {
  if (!n.cop || n.role === "member") {
    _talkToZ(n);
    return;
  }
  const keep = [LINES.recruit, LINES.loner];
  LINES.recruit = COP_LINES;
  LINES.loner = COP_LINES;
  try {
    _talkToZ(n);
  } finally {
    LINES.recruit = keep[0];
    LINES.loner = keep[1];
  }
};
const _dmlZ = drawMilitaryLabels;
drawMilitaryLabels = function (g, ox, oy, s) {
  _dmlZ(g, ox, oy, s);
  if (!plant) return;
  let x = ox + plant.cx * s,
    y = oy + plant.cy * s;
  g.fillStyle = "rgba(220,200,40,.10)";
  g.beginPath();
  g.arc(x, y, RAD_R * s, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "rgba(230,200,40,.55)";
  g.lineWidth = Math.max(1, dpr);
  g.beginPath();
  g.arc(x, y, RAD_R * s, 0, Math.PI * 2);
  g.stroke();
  const fs = 11;
  g.font = `${Math.round(fs * dpr)}px 'Pixelify Sans', monospace`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const nm = "☢ Black Rock Nuclear Station",
    tw = g.measureText(nm).width + 8 * dpr;
  [x, y] = mapSpot59(x, y, tw, fs * dpr * 1.5);
  g.fillStyle = "rgba(10,8,7,.8)";
  g.fillRect(x - tw / 2, y - fs * dpr * 0.75, tw, fs * dpr * 1.5);
  g.fillStyle = "#e8d050";
  g.fillText(nm, x, y);
};

// ---------------- Start, spawn, save, death ----------------
function hospitalSpawn() {
  const hs = hospitals();
  if (!hs.length) return null;
  const order = hs.slice().sort(() => Math.random() - 0.5);
  const free = (x, y) => inB(x, y) && !solidTile(x, y) && !objGrid[idx(x, y)] && !doors.has(idx(x, y));
  for (const b of order) {
    const beds = objs.filter((o) => o.type === "hbed" && o.b === b.id && !levelAt(o.x * T + 8, o.y * T + 8)).sort(() => Math.random() - 0.5);
    const rg = regionAt((b.x + b.w / 2) * T, (b.y + b.h / 2) * T),
      label = `${buildingName(b)}${rg ? ", " + rg.name : ""}`;
    for (const o of beds)
      for (const [dx, dy] of [
        [-1, 0],
        [o.w || 1, 0],
        [-1, 1],
        [o.w || 1, 1],
        [0, -1],
        [0, o.h || 1],
      ]) {
        const x = o.x + dx,
          y = o.y + dy;
        if (free(x, y) && bld[idx(x, y)] === b.id) return [x, y, label];
      }
    for (let a = 0; a < 80; a++) {
      const x = b.x + 1 + Math.floor(Math.random() * (b.w - 2)),
        y = b.y + 1 + Math.floor(Math.random() * (b.h - 2));
      if (free(x, y)) return [x, y, label];
    }
  }
  return null;
}
let tdaSpawnLabel = "a hospital";
const _findSpawnZ = findSpawn;
findSpawn = function () {
  if (!TDA) return _findSpawnZ();
  const h = hospitalSpawn();
  if (h) {
    tdaSpawnLabel = h[2];
    return h;
  }
  return _findSpawnZ();
};
const _startGameZ = startGame;
startGame = function () {
  TDA = chosenMode === "tda";
  _startGameZ();
  if (!TDA) return;
  day = 9;
  time = 7.6;
  lastDay = 9;
  lastWave = 0;
  if (player.stats) player.stats.start = 9;
  takeItem("planks", 99);
  takeItem("nails", 99);
  addItem("bandage", 1);
  addItem("pills", 1);
  setTimeout(
    () =>
      tip(
        "tda_start",
        "The infected are slow, but they hear gunshots, running, engines and banging from far away. Melee is quiet. Doors and walls buy you time — they have to break them down. A bite infects you: find antibiotics, and the cure.",
      ),
    4000,
  );
};
document.getElementById("btn-start").onclick = () => startGame();
const _enterGameZ = enterGame;
enterGame = function (msg) {
  if (TDA && /^Day 4 after the flare/.test(msg || ""))
    msg = `Day 9. You wake up in ${tdaSpawnLabel}. The ward is silent — somewhere down the hall, something drags its feet. M map · I bag · Esc menu.`;
  _enterGameZ(msg);
  document.body.classList.toggle("tda", TDA);
  if (!TDA) return;
  raiders = raiders.filter((r) => r.zed);
  seedZeds();
};
const _initPlayerLifeZ = initPlayerLife;
initPlayerLife = function () {
  _initPlayerLifeZ();
  Object.assign(player, { inf: 0, infMsg: 0, abT: 0, rad: 0, ioT: 0, radMsg: 0 });
};
const _serializeZ = serialize;
serialize = function () {
  const s = _serializeZ();
  s.tda = TDA;
  if (TDA)
    s.zd = {
      inf: player.inf || 0,
      abT: player.abT || 0,
      rad: player.rad || 0,
      ioT: player.ioT || 0,
      zk: player.zkills || 0,
    };
  return s;
};
const _applySaveZ = applySave;
applySave = function (s) {
  TDA = !!s.tda;
  _applySaveZ(s);
  const Z = s.zd || {};
  Object.assign(player, {
    inf: Z.inf || 0,
    abT: Z.abT || 0,
    rad: Z.rad || 0,
    ioT: Z.ioT || 0,
    zkills: Z.zk || 0,
    infMsg: Z.inf > 70 ? 2 : Z.inf > 35 ? 1 : 0,
  });
  zBodies = [];
  for (const o of objs)
    if (o.type === "body" && o.pal && o.pal.z) {
      o.container = "zbody";
      zBodies.push(o);
    }
};
const _refreshContinueZ = refreshContinue;
refreshContinue = function () {
  _refreshContinueZ();
  const s = newestSave();
  if (!s || !s.tda || (s.world || 1) !== WORLD_VERSION()) return;
  const b = document.getElementById("btn-continue"),
    t = document.getElementById("t-saves");
  b.textContent += " ☣";
  if (t) t.textContent += " ☣";
};
const _lifeDieZ = lifeDie;
lifeDie = function () {
  const cause = player.cause,
    look = player.look,
    px = player.x,
    py = player.y;
  _lifeDieZ();
  if (!TDA) return;
  const why = {
    zeds: "was torn apart by the infected",
    turned: "lost the fight with the infection — and got back up",
    rad: "died of radiation sickness",
  }[cause];
  if (why) document.getElementById("dead-text").textContent = `${player.name} ${why} on day ${day}.`;
  document
    .getElementById("dead-stats")
    .insertAdjacentHTML("beforeend", `<div>Infected put down<b>${player.zkills || 0}</b></div>`);
  const note = document.getElementById("dead-note");
  note.textContent = note.textContent.replace(
    /in the nearest town|in a random town|somewhere random/,
    "in a hospital",
  );
  if (cause === "turned") spawnZed(px, py, { kind: "civ", look, keep: true });
};

// ---------------- The world ticks: infection, radiation, spawns ----------------
const _updateSpawnsZ = updateSpawns;
let zSpawnT = 0,
  lastHorde = 0,
  hordeTold = false,
  engineT = 0,
  geigerAcc = 0;
updateSpawns = function (dt) {
  if (!TDA) {
    _updateSpawnsZ(dt);
    return;
  }
  if (time >= 21 && lastWave !== day) {
    lastWave = day;
    const n = Math.min(3 + Math.max(0, day - 8), 12);
    let made = 0;
    for (let i = 0; i < n; i++) {
      const p = zSpot(player.x, player.y, 28, 38);
      if (p) {
        spawnZed(p[0], p[1], { state: "search", tx: player.x, ty: player.y });
        made++;
      }
    }
    if (made) toast("Groans carry on the wind. They're moving tonight.");
  }
  wanderSpawnT += dt;
  if (wanderSpawnT > 90) {
    wanderSpawnT = 0;
    if (raiders.filter((r) => !r.zed).length < 3 && Math.random() < 0.5) spawnRaider(25, 45);
  }
  zSpawnT -= dt;
  if (zSpawnT <= 0) {
    zSpawnT = 1.5;
    const near = zCountNear(55 * T),
      tgt = popTarget();
    if (near < tgt && zedCount() < 45) {
      const k = Math.min(tgt - near, 1 + Math.floor(Math.random() * 3)),
        p = zSpot(player.x, player.y, 26, 42);
      if (p)
        for (let i = 0; i < k; i++) {
          const q = [p[0] + (Math.random() - 0.5) * 24, p[1] + (Math.random() - 0.5) * 24];
          if (boxFree(q[0], q[1])) spawnZed(q[0], q[1]);
          else spawnZed(p[0], p[1]);
        }
    }
  }
};
const _alertRaidersZ = alertRaiders;
alertRaiders = function (x, y, radius) {
  _alertRaidersZ(x, y, radius);
  if (!TDA || !running || !player) return;
  if (
    radius >= 18 * T &&
    Math.hypot(x - player.x, y - player.y) < 20 * T &&
    performance.now() - lastHorde > 30000 &&
    Math.random() < 0.3
  ) {
    lastHorde = performance.now();
    const n = 2 + Math.floor(Math.random() * 4);
    let made = 0;
    for (let i = 0; i < n && zedCount() < 50; i++) {
      const p = zSpot(x, y, 26, 34);
      if (p) {
        spawnZed(p[0], p[1], { state: "search", tx: x, ty: y });
        made++;
      }
    }
    if (made && !hordeTold) {
      hordeTold = true;
      toast("Your shots echo for miles. Something out there answers.");
    }
  }
};
function tdaTick(dt) {
  const p = player,
    hr = gameHours(dt);
  // infection: bitten → fever → turning
  if (p.inf > 0) {
    const rate = (100 / (zd("infDays") * 24)) * (p.abT > 0 ? 0.45 : 1);
    p.inf = Math.min(100, p.inf + rate * hr);
    if (p.abT > 0) p.abT = Math.max(0, p.abT - hr);
    if (p.inf > 35 && p.infMsg < 1) {
      p.infMsg = 1;
      toast("A fever sets in. Your hands won't stop shaking.");
    }
    if (p.inf > 70 && p.infMsg < 2) {
      p.infMsg = 2;
      toast("You're burning up. The edges of your vision go red. You need the serum — now.");
    }
    if (p.inf > 35) {
      p.feverCoughT = (p.feverCoughT ?? 20) - dt;
      if (p.feverCoughT <= 0) {
        p.feverCoughT = 16 + Math.random() * 16;
        toast("*cough cough*");
        window.SFX && SFX.cough(false);
        alertRaiders(p.x, p.y, 9 * T);
      }
    }
    if (p.inf > 70) {
      p.health -= dt * 0.12;
      if (p.health <= 0) p.cause = "turned";
    }
    if (p.inf >= 100) {
      p.health = 0;
      p.cause = "turned";
    }
  }
  // radiation around Black Rock
  const lv = radLevel(p.x, p.y);
  if (lv > 0) {
    let mul = 1;
    if (p.equip.coat === "hazmat") mul *= 0.15;
    if (p.equip.head === "gasmask") mul *= 0.55;
    if (p.ioT > 0) mul *= 0.5;
    if (driving) mul *= 0.7;
    p.rad = Math.min(100, (p.rad || 0) + lv * 2.4 * mul * dt);
    if (!p.radMsg && lv > 0.04) {
      p.radMsg = 1;
      toast(
        hasItem("geiger")
          ? "The Geiger counter starts chattering."
          : "Your skin prickles. The air tastes of metal.",
      );
      tip(
        "rad",
        "Radiation! Get out, or gear up: a hazmat suit and a gas mask block most of it (try fire stations, army crates and the plant itself), potassium iodide halves it and Prussian blue flushes it out. A Geiger counter shows how bad it is.",
      );
    }
    if (hasItem("geiger")) {
      geigerAcc += dt * (2 + lv * 40);
      while (geigerAcc > 1) {
        geigerAcc -= 1 + Math.random() * 0.6;
        ZS.click();
      }
    }
  } else {
    if (p.rad > 0) p.rad = Math.max(0, p.rad - dt * 0.03);
    if (p.radMsg && p.rad < 1) p.radMsg = 0;
  }
  if (p.ioT > 0) p.ioT = Math.max(0, p.ioT - hr);
  if (p.rad > 30) {
    p.hunger = Math.max(0, p.hunger - dt * 0.08);
    p.radNT = (p.radNT ?? 25) - dt;
    if (p.radNT <= 0) {
      p.radNT = 25 + Math.random() * 25;
      toast(p.rad > 55 ? "You double over and retch. Radiation sickness." : "A wave of nausea.");
    }
  }
  if (p.rad > 55) {
    p.health -= dt * 0.1 * (p.rad > 80 ? 3 : 1);
    if (p.health <= 0) p.cause = "rad";
  }
  if (p.rad >= 100) {
    p.health = 0;
    p.cause = "rad";
  }
  // engines carry
  if (driving && Math.abs(driving.sp || 0) > 8) {
    engineT -= dt;
    if (engineT <= 0) {
      engineT = 1;
      alertRaiders(driving.x, driving.y, 11 * T);
    }
  }
  // first sight
  if (raiders.some((r) => r.zed && Math.hypot(r.x - p.x, r.y - p.y) < 9 * T))
    tip(
      "zed",
      "One of the infected. They're slow — walk away, or take them down quietly with a melee weapon. Running and gunfire pull every one of them within earshot.",
    );
}
const _lifeTickZ = lifeTick;
lifeTick = function (dt) {
  _lifeTickZ(dt);
  if (TDA) tdaTick(dt);
};
const _staminaRegenMulZ = staminaRegenMul;
staminaRegenMul = function () {
  return _staminaRegenMulZ() * (TDA && player.inf > 35 ? 0.6 : 1) * (TDA && player.rad > 55 ? 0.7 : 1);
};
const _tipZ = tip;
tip = function (id, text) {
  if (
    id === "raider" &&
    TDA &&
    !raiders.some((r) => !r.zed && Math.hypot(r.x - player.x, r.y - player.y) < 10 * T)
  )
    return;
  _tipZ(id, text);
};
const _hudLifeZ = hudLife;
hudLife = function (cs) {
  _hudLifeZ(cs);
  if (!TDA || !player) return;
  const p = player;
  if (p.inf > 0)
    cs.push(
      `<span style="color:${p.inf > 70 ? "#ff5a4a" : p.inf > 35 ? "#f0a050" : "#e0d070"}">${p.inf > 70 ? "Turning" : p.inf > 35 ? "Fever" : "Infected"} ${Math.floor(p.inf)}%</span>`,
    );
  if (p.rad > 3)
    cs.push(
      `<span style="color:${p.rad > 55 ? "#ff7a4a" : "#e8d050"}">☢ ${p.rad > 80 ? "Severe radiation sickness" : p.rad > 55 ? "Radiation sickness" : p.rad > 30 ? "Nauseous" : "Irradiated"} ${Math.round(p.rad)}%</span>`,
    );
  const lv = radLevel(p.x, p.y);
  if (lv > 0 && hasItem("geiger"))
    cs.push(`<span style="color:#e8d050">${(lv * 12).toFixed(1)} mSv/h</span>`);
};
const _lifeCondsZ = lifeConds;
lifeConds = function (st) {
  _lifeCondsZ(st);
  if (!TDA || !player) return;
  const p = player;
  if (p.inf > 0)
    st.push(
      `<i class="bad">${p.inf > 70 ? "Turning" : p.inf > 35 ? "Infected — fever" : "Infected bite"} (${Math.floor(p.inf)}%)${p.abT > 0 ? " · antibiotics working" : ""}</i>`,
    );
  if (p.rad > 3) st.push(`<i class="bad">Radiation dose ${Math.round(p.rad)}%</i>`);
  if (p.ioT > 0) st.push("<i>Potassium iodide</i>");
};
// a red edge when you're turning, a sickly grain when irradiated
const _drawWeatherZ = drawWeather;
drawWeather = function (g, bw, bh, now, cx, cy) {
  _drawWeatherZ(g, bw, bh, now, cx, cy);
  if (!TDA || !player) return;
  if (player.inf > 70) {
    const a = 0.18 + 0.1 * Math.sin(now * 0.004);
    const gr = g.createRadialGradient(
      bw / 2,
      bh / 2,
      Math.min(bw, bh) * 0.3,
      bw / 2,
      bh / 2,
      Math.max(bw, bh) * 0.7,
    );
    gr.addColorStop(0, "rgba(120,0,0,0)");
    gr.addColorStop(1, `rgba(120,0,0,${a})`);
    g.fillStyle = gr;
    g.fillRect(0, 0, bw, bh);
  }
  const lv = radLevel(player.x, player.y);
  if (lv > 0.05 || player.rad > 55) {
    const n = Math.floor(lv * 120 + (player.rad > 55 ? 40 : 0));
    g.fillStyle = "rgba(200,220,120,.35)";
    for (let i = 0; i < n; i++)
      g.fillRect(Math.floor(Math.random() * bw), Math.floor(Math.random() * bh), 1, 1);
  }
};
// TDA-only finds in ordinary places
const _finishSearchZ = finishSearch;
finishSearch = function (o) {
  _finishSearchZ(o);
  if (!TDA || !o) return;
  const c = o.container,
    b = o.b !== undefined && o.b >= 0 ? buildings[o.b] : null,
    bt = b && b.t;
  let rules = [];
  if ((c === "med" || c === "bath" || c === "cabinet") && (bt === "hospital" || bt === "clinic"))
    rules = [
      ["antibiotics", 0.22],
      ["serum", bt === "hospital" ? 0.035 : 0.015],
      ["iodine", 0.06],
      ["prussian", 0.03],
    ];
  else if (c === "med")
    rules = [
      ["antibiotics", 0.18],
      ["iodine", 0.08],
      ["prussian", 0.03],
    ];
  else if (c === "fire" || c === "firetruck")
    rules = [
      ["gasmask", 0.14],
      ["hazmat", 0.07],
      ["geiger", 0.08],
      ["iodine", 0.06],
    ];
  else if (c === "police")
    rules = [
      ["gasmask", 0.05],
      ["police_cap", 0.15],
      ["antibiotics", 0.05],
    ];
  else if (c === "milcrate" || c === "military")
    rules = [
      ["gasmask", 0.12],
      ["iodine", 0.08],
      ["geiger", 0.04],
      ["antibiotics", 0.06],
    ];
  else if (c === "warehouse" || c === "hardware")
    rules = [
      ["gasmask", 0.04],
      ["geiger", 0.02],
    ];
  const lm = Math.min(2, Math.max(0.2, (OPTS.loot || 100) / 100)),
    got = [];
  for (const [id, ch] of rules)
    if (Math.random() < ch * lm) {
      const left = addItem(id, 1);
      if (!left) got.push(ITEMS[id].name);
      else dropToGround([{ id, qty: 1 }]);
    }
  if (got.length) toast(`Also found: ${got.join(", ")}`);
};

// ---------------- Front end: title sting, mode choice, story ----------------
{
  const st = document.createElement("style");
  st.textContent = `
  .tda-sub{font-family:'Cinzel',serif;color:#b0281e;letter-spacing:.42em;font-size:clamp(15px,3vw,28px);margin:-4px 0 4px;opacity:0;text-shadow:0 0 14px rgba(200,30,20,.55);animation:tdain 2.4s ease-out 2.7s forwards}
  @keyframes tdain{0%{opacity:0;filter:blur(3px)}22%{opacity:.9}30%{opacity:.15}42%{opacity:1;filter:blur(0)}55%{opacity:.6}64%{opacity:1}100%{opacity:1}}
  .mode-cards{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-bottom:12px}
  .mode-card{width:250px;max-width:84vw;background:rgba(14,12,10,.92);border:2px solid #3a322a;color:#e8dcc8;padding:14px;cursor:pointer;text-align:left;font-family:var(--ui)}
  .mode-card b{display:block;font-size:20px;margin-bottom:6px;color:#f0e2c4}.mode-card.tda b{color:#e05040;font-family:'Cinzel',serif;letter-spacing:.12em}
  .mode-card:hover{border-color:var(--accent)}.mode-card.tda:hover{border-color:#b0281e}
  .mode-card span{font-size:14px;color:#b8ab98;line-height:1.35;display:block}
  .mode-badge{display:inline-block;font-size:12px;letter-spacing:2px;padding:2px 8px;border:1px solid #3a322a;color:#b8ab98;margin-bottom:8px}
  .mode-badge.tda{color:#e05a4a;border-color:#7a2a20}
  #front-mode .create-box{width:600px}
  #tda-spawn-note{color:#d88070;font-size:14px;margin:4px 0 10px;line-height:1.35}`;
  document.head.appendChild(st);
  const h1 = document.querySelector("#screen-title .game-title");
  const sub = document.createElement("div");
  sub.className = "tda-sub";
  sub.id = "tda-sub";
  sub.textContent = "THE DEAD ARISE";
  h1.after(sub);
  const pop = document.createElement("div");
  pop.id = "front-mode";
  pop.className = "front-pop";
  pop.innerHTML = `<div class="create-box" style="text-align:center"><h2>New Game</h2>
    <div class="mode-cards">
      <button class="mode-card" id="mode-clean"><b>After Light</b><span>The original. The grid is dead and only people remain: gangs, traders, survivors — and you.</span></button>
      <button class="mode-card tda" id="mode-tda"><b>The Dead Arise</b><span>The same world, but a virus got out when the grid died. The dead walk — slow, relentless, and they hear everything. Wake up in a hospital. Find the cure.</span></button>
    </div><button class="linkbtn" id="mode-close">Back</button></div>`;
  document.getElementById("screen-title").appendChild(pop);
  const sv = document.querySelector("#screen-title .studio-tag");
  if (sv) sv.textContent = sv.textContent.replace(/v[\d.]+/, "v1.14.2");
  const cr = document.querySelector("#front-credits .credits p:nth-of-type(2)");
  if (cr)
    cr.insertAdjacentHTML(
      "afterend",
      '<p><b style="color:#d04a3a">The Dead Arise</b><br>free expansion · v1.5</p>',
    );
}
const _closeFrontZ = closeFront;
closeFront = function () {
  _closeFrontZ();
  const m = document.getElementById("front-mode");
  if (m) m.style.display = "none";
};
const STORY_CLEAN = STORY.slice();
const STORY_TDA = [
  { art: "sun", text: STORY_CLEAN[0].text },
  {
    art: "grid",
    text: "The sky burned green and violet. Then every grid on the planet died — and every hospital, prison and laboratory started counting down on backup power.",
  },
  {
    art: "plant",
    text: "At Black Rock Nuclear Station the reactor shut itself down. Next door, in the plant's Halcyon research annex, the generators ran dry on the third day. The freezers warmed. The seals failed.",
  },
  {
    art: "dark",
    text: "It spread like a flu. Fever first, then the biting. The ones who died didn't all stay down.\n\nNot everyone turned. But enough did.",
  },
  {
    art: "ward",
    text: "Day 9. You wake up in a hospital bed. The ward is silent. Somewhere down the hall, something is dragging its feet.",
  },
];
function chooseMode(m) {
  chosenMode = m;
  STORY.splice(0, STORY.length, ...(m === "tda" ? STORY_TDA : STORY_CLEAN));
  closeFront();
  startStory();
}
document.getElementById("t-new").onclick = () => {
  closeFront();
  document.getElementById("front-mode").style.display = "flex";
};
document.getElementById("mode-clean").onclick = () => chooseMode("clean");
document.getElementById("mode-tda").onclick = () => chooseMode("tda");
document.getElementById("mode-close").onclick = closeFront;
let titleGrowlT = null;
const _showScreenZ = showScreen;
showScreen = function (id) {
  _showScreenZ(id);
  if (id === "screen-title") {
    clearTimeout(titleGrowlT);
    titleGrowlT = setTimeout(() => {
      if (document.getElementById("screen-title").style.display !== "none") ZS.title();
    }, 2650);
  }
  if (id === "screen-create") applyCreateMode();
};
window.showScreen = showScreen;
function applyCreateMode() {
  const box = document.querySelector("#screen-create .create-box");
  if (!box) return;
  let badge = document.getElementById("mode-badge");
  if (!badge) {
    badge = document.createElement("div");
    badge.id = "mode-badge";
    box.querySelector("h1").after(badge);
  }
  const tda = chosenMode === "tda";
  badge.className = "mode-badge" + (tda ? " tda" : "");
  badge.textContent = tda ? "☣ THE DEAD ARISE" : "AFTER LIGHT — ORIGINAL";
  const subt = box.querySelector(".subtitle");
  if (subt)
    subt.textContent = tda ? "The dead walk. Find the cure." : "The grid is dead. Only people remain.";
  const row = document.querySelector("#screen-create .spawn-row"),
    lab = row && row.previousElementSibling;
  if (row) {
    row.style.display = tda ? "none" : "";
    if (lab && lab.tagName === "LABEL") lab.style.display = tda ? "none" : "";
  }
  let note = document.getElementById("tda-spawn-note");
  if (!note && row) {
    note = document.createElement("div");
    note.id = "tda-spawn-note";
    note.textContent = "You will wake up in a random hospital — and every time you come back from the dead.";
    row.after(note);
  }
  if (note) note.style.display = tda ? "" : "none";
}
// two new story pictures
const _drawSlideZ = drawSlide;
drawSlide = function (g, kind, t, now) {
  const W_ = 320,
    H_ = 150,
    P = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
  if (kind === "plant") {
    const sky = g.createLinearGradient(0, 0, 0, H_);
    sky.addColorStop(0, "#05060c");
    sky.addColorStop(1, "#181a24");
    g.fillStyle = sky;
    g.fillRect(0, 0, W_, H_);
    drawStars(g, W_, 90, 12);
    drawAurora(g, W_, now, 0.35);
    const tower = (cx, base, top, h) => {
      for (let y = 0; y < h; y++) {
        const v = y / h,
          hw = (base / 2) * (0.62 + 0.5 * Math.pow(v - 0.62, 2) * 1.6);
        P(Math.round(cx - hw), 118 - h + y, Math.round(hw * 2), 1, "#24262b");
        P(Math.round(cx - hw), 118 - h + y, 2, 1, "#34363c");
      }
    };
    tower(70, 58, 0, 72);
    tower(140, 52, 0, 64);
    P(196, 96, 70, 22, "#1e2024");
    g.fillStyle = "#26282d";
    g.beginPath();
    g.arc(231, 96, 30, Math.PI, 0);
    g.fill();
    P(201, 96, 60, 2, "#2e3036");
    if (Math.floor(now / 650) % 2) {
      P(69, 45, 2, 2, "#ff3a2a");
      P(139, 53, 2, 2, "#ff3a2a");
    }
    for (let k = 0; k < 7; k++) {
      const sy = 66 - ((t * 0.012 + k * 9) % 50);
      g.fillStyle = `rgba(110,110,110,${0.22 - k * 0.025})`;
      g.fillRect(238 + Math.round(Math.sin((sy + k) * 0.18) * 4), sy, 6, 4);
    }
    P(0, 118, W_, 32, "#0c0d0f");
    for (let x = 4; x < W_; x += 12) P(x, 110, 1, 10, "#18191c");
    P(0, 112, W_, 1, "#1c1d20");
    P(0, 116, W_, 1, "#1c1d20");
    P(292, 100, 14, 12, "#c8a428");
    P(298, 104, 2, 2, "#1a1a1a");
    P(296, 102, 2, 2, "#1a1a1a");
    P(300, 102, 2, 2, "#1a1a1a");
    P(298, 106, 2, 2, "#1a1a1a");
    P(298, 112, 2, 8, "#3a3a3a");
    const al = 0.5 + 0.5 * Math.sin(now * 0.006);
    g.fillStyle = `rgba(255,120,30,${0.12 * al})`;
    g.fillRect(180, 60, 140, 60);
    return;
  }
  if (kind === "ward") {
    P(0, 0, W_, H_, "#08090a");
    g.fillStyle = "#101214";
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(W_, 0);
    g.lineTo(180, 56);
    g.lineTo(140, 56);
    g.fill();
    g.fillStyle = "#15171a";
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(140, 56);
    g.lineTo(140, 84);
    g.lineTo(0, H_);
    g.fill();
    g.beginPath();
    g.moveTo(W_, 0);
    g.lineTo(180, 56);
    g.lineTo(180, 84);
    g.lineTo(W_, H_);
    g.fill();
    g.fillStyle = "#1b1d1e";
    g.beginPath();
    g.moveTo(0, H_);
    g.lineTo(140, 84);
    g.lineTo(180, 84);
    g.lineTo(W_, H_);
    g.fill();
    for (let k = 1; k < 7; k++) {
      const yy = 84 + k * k * 1.6;
      P(0, Math.round(yy), W_, 1, "#202224");
    }
    for (const [x, y, w, h] of [
      [60, 40, 10, 40],
      [100, 50, 6, 26],
      [250, 40, 10, 40],
      [214, 50, 6, 26],
    ])
      P(x, y, w, h, "#0c0d0e");
    const on = Math.random() > 0.12 && Math.floor(now / 90) % 17 !== 0;
    P(150, 8, 20, 2, on ? "#d8f0e8" : "#2a2e2e");
    if (on) {
      const gr = g.createRadialGradient(160, 12, 2, 160, 40, 90);
      gr.addColorStop(0, "rgba(200,240,230,.18)");
      gr.addColorStop(1, "rgba(200,240,230,0)");
      g.fillStyle = gr;
      g.fillRect(60, 0, 200, 120);
    }
    const s = Math.min(1, t / 9000),
      hh = Math.round(16 + 12 * s),
      fx = 160 + Math.round(Math.sin(now * 0.002) * 2),
      fy = 84 + Math.round(6 * s);
    g.fillStyle = "#030304";
    g.fillRect(fx - 3, fy - hh, 6, hh);
    g.fillRect(fx - 2, fy - hh - 5, 5, 5);
    g.fillRect(fx - 1 + Math.round(s * 2), fy - hh - 4, 1, 1);
    g.fillRect(fx - 6, fy - hh + 3, 4, 2);
    g.fillRect(fx + 3, fy - hh + 3, 5, 2);
    g.fillRect(fx - 4, fy - 2, 2, 2);
    g.fillRect(fx + 2, fy - 2, 2, 2);
    P(0, 116, 96, 34, "#4a4e52");
    P(0, 112, 92, 14, "#8a9094");
    P(0, 112, 92, 2, "#a8aeb2");
    P(86, 104, 3, 46, "#3a3e42");
    P(100, 40, 2, 110, "#3a3e42");
    P(96, 40, 10, 2, "#3a3e42");
    P(98, 44, 6, 10, "#6a8a9a");
    return;
  }
  _drawSlideZ(g, kind, t, now);
};
