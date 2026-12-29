"use strict";
// =====================================================================
// AFTER LIGHT — sound. Everything is synthesized live with the Web Audio API:
// no audio files, no licences, works offline. Positional (pan + distance + muffling).
// To replace a synthesized sound with a recording later, put the file in
// assets/sfx/ and list it in SFX_FILES below (key → path); it will be used instead.
// =====================================================================
const SFX_FILES = {
  // example: gun_ak47: 'assets/sfx/ak47.ogg', step_grass: ['assets/sfx/grass1.ogg','assets/sfx/grass2.ogg'],
};
if (OPTS.vol === undefined) OPTS.vol = 70;

const SFX = (() => {
  let ac = null,
    master,
    sfxBus,
    ambBus,
    ambFilter,
    noiseBuf,
    brownBuf,
    ready = false;
  const files = {};
  const bank=window.bank27||{},layers={},musicKeys=['menu','original','dead','nc_dia','nc_noite','nc_chefe'];
  let nextCreak=38,lastUpdate=-1;
  function connectBank(){
    for(const [k,data] of Object.entries(bank)){
      if(musicKeys.includes(k)||['wind','dread','rain'].includes(k)){
        const audio=new Audio(window.NC_MUSICA?.[k]||('data:audio/mpeg;base64,'+data));
        audio.loop=true;
        const gain=ac.createGain();gain.gain.value=0;
        const source=ac.createMediaElementSource(audio);
        source.connect(gain);gain.connect(musicKeys.includes(k)?sfxBus:ambBus);
        layers[k]={audio,gain,source};
        audio.onerror=()=>{delete layers[k]};
        if(k==="menu")audio.play().catch(()=>{});
      }else{
        const bytes=Uint8Array.from(atob(data),s=>s.charCodeAt(0));
        ac.decodeAudioData(bytes.buffer).then(buf=>files[k]=[buf]).catch(()=>{});
      }
    }
  }
  function mix27(){
    if(!ac||!Object.keys(layers).length||ac.currentTime-lastUpdate<.2)return;
    lastUpdate=ac.currentTime;
    const live=running&&player,inside=live&&player.inB>=0;
    const score=window.NC_MUSICA?(!live?'menu':window.ncChefeAtivo?.()?'nc_chefe':darkness(time)>.45?'nc_noite':'nc_dia'):live?(TDA?'dead':'original'):'menu';
    for(const [k,{gain,audio}] of Object.entries(layers)){
      let v=0;
      if(k===score)v=(live&&loops29.choir ? .015 : live?(TDA?.18:.13):.38)*(OPTS.score27??60)/100;
      if(live){
        if(k==='wind')v=inside?.14:.82;
        if(k==='rain')v=rainAmount()*(inside?.45:1.85);
        if(k==='dread'&&TDA)v=loops29.choir ? .03 : .34;
      }
      if(voice31&&OPTS.voice31!==0&&musicKeys.includes(k))v*=.33;
      if(v>0&&audio.paused)audio.play().catch(()=>{});
      if(!v&&gain.gain.value<.0001&&!audio.paused)audio.pause();
      gain.gain.setTargetAtTime(v,ac.currentTime,.6)
    }
    if(live&&inside&&files.creak&&lastUpdate>nextCreak){
      file('creak',place(),.14);nextCreak=lastUpdate+47+19*Math.sin(lastUpdate)
    }
  }
  setInterval(mix27,400);

  function init() {
    if (ac) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = (OPTS.vol / 100) ** 1.6;
    master.connect(ac.destination);
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    comp.connect(master);
    sfxBus = ac.createGain();
    sfxBus.connect(comp);
    ambFilter = ac.createBiquadFilter();
    ambFilter.type = "lowpass";
    ambFilter.frequency.value = 20000;
    ambFilter.connect(comp);
    ambBus = ac.createGain();
    ambBus.connect(ambFilter);
    const n = ac.sampleRate * 2;
    noiseBuf = ac.createBuffer(1, n, ac.sampleRate);
    brownBuf = ac.createBuffer(1, n, ac.sampleRate);
    const w = noiseBuf.getChannelData(0),
      b = brownBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) {
      w[i] = Math.random() * 2 - 1;
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      b[i] = last * 3.5;
    }
    startAmbience();
    ready = true;connectBank();
    for (const [k, v] of Object.entries(SFX_FILES))
      for (const p of [].concat(v))
        fetch(p)
          .then((r) => r.arrayBuffer())
          .then((a) => ac.decodeAudioData(a))
          .then((buf) => {
            (files[k] = files[k] || []).push(buf);
          })
          .catch(() => {});
  }
  const unlock = () => {
    init();
    if (ac && ac.state === "suspended") ac.resume();
  };
  addEventListener("pointerdown", unlock, true);
  addEventListener("keydown", unlock, true);
  addEventListener("touchstart", unlock, true);
  document.addEventListener("visibilitychange", () => {
    if (!ac) return;
    if (document.hidden) ac.suspend();
    else ac.resume();
  });
  function setVol(v) {
    OPTS.vol = v;
    if (master) master.gain.setTargetAtTime((v / 100) ** 1.6, ac.currentTime, 0.05);
  }

  // ---- building blocks ----
  const now = () => ac.currentTime;
  // where a world sound lands: gain by distance, pan by side, muffled when far or behind walls
  function place(x, y, range = 26) {
    if (x === undefined || !player) return { g: 1, pan: 0, lp: 20000 };
    const dx = x - player.x,
      dy = y - player.y,
      d = Math.hypot(dx, dy) / T;
    const g = Math.max(0, 1 - d / range) ** 1.4,
      pan = Math.max(-1, Math.min(1, dx / (10 * T)));
    let lp = 20000 - d * 700;
    if (player.inB >= 0 && !driving) lp = Math.min(lp, 2600);
    return { g, pan, lp: Math.max(500, lp) };
  }
  function out(pos, vol = 1) {
    // returns an input node chained to pan → lowpass → gain → sfx bus
    const p = pos || { g: 1, pan: 0, lp: 20000 };
    if (p.g * vol < 0.01) return null;
    const g = ac.createGain();
    g.gain.value = p.g * vol;
    const f = ac.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = p.lp;
    const pn = ac.createStereoPanner ? ac.createStereoPanner() : null;
    if (pn) {
      pn.pan.value = p.pan;
      f.connect(pn);
      pn.connect(g);
    } else f.connect(g);
    g.connect(sfxBus);
    return f;
  }
  function noise(
    dst,
    {
      t = now(),
      dur = 0.1,
      type = "bandpass",
      f = 1000,
      q = 1,
      a = 0.002,
      d = dur,
      vol = 1,
      f2,
      brown = false,
      rate = 1,
    },
  ) {
    const s = ac.createBufferSource();
    s.buffer = brown ? brownBuf : noiseBuf;
    s.playbackRate.value = rate;
    s.loop = true;
    const fl = ac.createBiquadFilter();
    fl.type = type;
    fl.frequency.setValueAtTime(f, t);
    fl.Q.value = q;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0008, t + a + d);
    s.connect(fl);
    fl.connect(g);
    g.connect(dst);
    s.start(t, Math.random() * 1.5);
    s.stop(t + a + d + 0.05);
  }
  function tone(dst, { t = now(), f = 200, f2, dur = 0.1, type = "sine", vol = 0.5, a = 0.002 }) {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0008, t + a + dur);
    o.connect(g);
    g.connect(dst);
    o.start(t);
    o.stop(t + a + dur + 0.05);
  }
  let voice31=null,helpTime31=-20,shotTime31=-20,shotCount31=0,battleTime31=-20;
  function stop31(onlyTalk=false){
    window.captions32?.clear(onlyTalk);
    if(!voice31||(onlyTalk&&!voice31.talk))return;
    const old=voice31;voice31=null;
    old.g.gain.setTargetAtTime(0,now(),.012);old.src.stop(now()+.07);
  }
  function say31(key,talk=true,pos=place()){
    if(!talk&&voice31?.talk)return false;
    stop31();
    window.captions32?.show(key,talk,pos.pan);
    if(!ready||!files[key])return false;
    const dst=out(pos,.79);
    if(!dst)return false;
    const src=ac.createBufferSource(),g=ac.createGain();
    g.gain.value=(OPTS.voice31??85)/100;
    src.buffer=files[key][0];src.connect(g);g.connect(dst);
    voice31={src,g,talk,key};
    src.onended=()=>{if(voice31?.src===src)voice31=null};
    src.start();return true;
  }
  // Necrotic Crusade: sem cartucho, motor, rádio nem tiro distante; toda arma soa como besta
  const NC_MUDO = new Set(["brass", "shell", "pump", "bolt", "distant", "battle", "motor", "diesel", "rotor", "generator", "ignition", "helicrash", "moto", "radio_go", "radio_win", "radio_loss", "wreck"]);
  function file(key, pos, vol = 1) {
    if (window.NC_SEM_CLARAO) {
      if (NC_MUDO.has(key)) return true;
      if (/^gun_/.test(key)) key = "gun_crossbow";
      else if (/^load_/.test(key)) key = "load_crossbow";
    }
    const L = files[key];
    if (!L || !L.length) return false;
    const dst = out(pos, vol * ({step_grass:2.4,step_carpet:1.8,step_dirt:.8,door_close:.52,door_open:1.25,distant:5}[key]||1));
    if (!dst) return true;
    const s = ac.createBufferSource();
    s.buffer = L[Math.floor(Math.random() * L.length)];
    s.playbackRate.value = 0.94 + Math.random() * 0.12;
    s.connect(dst);
    if(key.startsWith("gun_") && key!=="gun_crossbow" && player){
      const room=player.inB>=0&&!driving,city=regionAt(player.x,player.y)?.kind==="city";
      const echo=ac.createDelay(.4),level=ac.createGain();
      echo.delayTime.value=room ? .038 : city ? .128 : .25;
      level.gain.value=room ? .31 : city ? .17 : .065;
      s.connect(echo);echo.connect(level);level.connect(dst);
    }
    s.start();
    return true;
  }
  const R = (a, b) => a + Math.random() * (b - a);

  // ---- footsteps ----
  function surface() {
    const tx = Math.floor(player.x / T),
      ty = Math.floor((player.y - 2) / T);
    if (!inB(tx, ty)) return "grass";
    const t = map[idx(tx, ty)];
    if (t === TL.WOOD || t === TL.PIER) return "wood";
    if (t === TL.ASPH || t === TL.CONC || t === TL.WALK || t === TL.KTILE || t === TL.LINO) return "hard";
    if (t === TL.CARPET) return "carpet";
    if (t === TL.SAND || t === TL.DIRT) return "dirt";
    return "grass";
  }
  function step(x, y, surf, vol = 1, run = false) {
    if (!ready) return;
    const pos = place(x, y, 14);
    if (file("step_" + surf, pos, vol * 0.6)) return;
    const dst = out(pos, vol * (run ? 1 : 0.75));
    if (!dst) return;
    const wet = rainAmount() > 0.2 && player.inB < 0;
    if (surf === "grass") {
      noise(dst, { f: R(900, 1400), q: 0.8, dur: 0.09, vol: 0.35 });
      noise(dst, { f: R(2500, 3500), q: 1.5, dur: 0.05, vol: 0.12, t: now() + 0.015 });
      tone(dst, { f: 90, f2: 50, dur: 0.05, vol: 0.25 });
    } else if (surf === "dirt") {
      noise(dst, { f: R(1600, 2400), q: 0.6, dur: 0.08, vol: 0.3 });
      tone(dst, { f: 85, f2: 45, dur: 0.05, vol: 0.3 });
    } else if (surf === "wood") {
      tone(dst, { f: R(140, 170), f2: 90, dur: 0.09, vol: 0.5, type: "triangle" });
      noise(dst, { f: 600, q: 3, dur: 0.05, vol: 0.2 });
    } else if (surf === "carpet") {
      noise(dst, { f: 500, q: 0.7, dur: 0.06, vol: 0.25 });
      tone(dst, { f: 70, f2: 45, dur: 0.05, vol: 0.2 });
    } else {
      noise(dst, { type: "highpass", f: R(2500, 3500), dur: 0.035, vol: 0.28 });
      tone(dst, { f: 110, f2: 60, dur: 0.04, vol: 0.35 });
      noise(dst, { f: 900, q: 2, dur: 0.04, vol: 0.15 });
    }
    if (wet && surf !== "carpet")
      noise(dst, { f: R(3000, 4500), q: 2, dur: 0.06, vol: 0.15, t: now() + 0.02 });
  }

  // ---- guns ----
  const GUN = {
    // body cutoff, boom (low thump), crack, tail length, volume
    pistol: { lp: 3800, boom: 120, crack: 0.6, tail: 0.25, vol: 0.8 },
    shotgun: { lp: 2200, boom: 80, crack: 0.45, tail: 0.6, vol: 1.1 },
    rifle: { lp: 5000, boom: 95, crack: 0.9, tail: 0.9, vol: 1 },
    sniper: { lp: 5500, boom: 85, crack: 1, tail: 1.2, vol: 1.1 },
    ak47: { lp: 3600, boom: 100, crack: 0.75, tail: 0.5, vol: 0.9 },
    m4: { lp: 4500, boom: 110, crack: 0.8, tail: 0.45, vol: 0.85 },
  };
  let lastBrass=-1,lastImpact=-1;
  function gun(id, x, y, supp,fallback=id) {
    if (!ready) return;
    if (window.NC_SEM_CLARAO) id = fallback = "crossbow"; // Necrotic Crusade: toda arma à distância é besta ou arco
    const G = GUN[id] || GUN[fallback] || GUN.pistol,
      pos = place(x, y, 60);
    if(!supp&&player&&id!=="crossbow"&&Math.hypot(player.x-x,player.y-y)>T*22){
      if(pos.g>.03){
        shotCount31=now()-shotTime31<1.25?shotCount31+1:1;
        shotTime31=now();
        if(shotCount31>=3&&now()-battleTime31>9){
          battleTime31=now();file("battle",place(x,y,74),.48);
        }
      }
      if(file("distant",pos,.9))return;
    }
    const bow=id==="crossbow";
    if(file("gun_"+id+(supp&&!bow?"_sup":""),supp||bow?place(x,y,18):pos,bow?.38:supp?.24:.83)){
      if(!bow && !["revolver","dbshotgun"].includes(id) && now()-lastBrass>.085 && place(x,y,12).g>.04){
        lastBrass=now();
        const action=id==="shotgun"?"pump":["sniper","mosin","rifle"].includes(id)?"bolt":null;
        if(action)setTimeout(()=>{if(running)file(action,place(x,y,13),.26)},320);
        setTimeout(()=>{if(running)file(id==="shotgun"?"shell":"brass",place(x,y,10),.15)},action?590:210);
      }
      return;
    }
    if(bow)supp=true;
    const dst = out(pos, G.vol * (supp ? 0.35 : 1));
    if (!dst) return;
    const t = now();
    if (supp) {
      noise(dst, { type: "bandpass", f: R(1400, 1900), q: 1.2, dur: 0.07, vol: 0.6 });
      tone(dst, { f: 180, f2: 60, dur: 0.06, vol: 0.35 });
      noise(dst, { type: "highpass", f: 5000, dur: 0.02, vol: 0.25, t: t + 0.04 });
      return;
    }
    noise(dst, { type: "lowpass", f: G.lp, f2: 400, dur: 0.12, vol: 1, a: 0.001 }); // blast
    noise(dst, { type: "highpass", f: 3000, dur: 0.025, vol: G.crack, a: 0.0005 }); // crack
    tone(dst, { f: G.boom, f2: 35, dur: 0.18, vol: 0.9, type: "sine" }); // chest thump
    noise(dst, { type: "lowpass", f: 900, dur: G.tail, vol: 0.25, t: t + 0.05, a: 0.02, brown: true }); // echo tail
    if (id === "shotgun") noise(dst, { type: "lowpass", f: 1400, dur: 0.25, vol: 0.5, t: t + 0.01 });
    if (id === "rifle" || id === "sniper")
      setTimeout(() => {
        const d2 = out(place(player.x, player.y), 0.35);
        if (d2) {
          tone(d2, { f: 1800, f2: 1500, dur: 0.03, vol: 0.2, type: "square" });
          noise(d2, { f: 2500, q: 4, dur: 0.05, vol: 0.25 });
        }
      }, 380); // bolt
  }
  function click() {
    if (!ready) return;
    if(file("dry",place(),.5))return;
    const d = out(null, 0.6);
    tone(d, { f: 2200, f2: 1800, dur: 0.02, vol: 0.3, type: "square" });
    noise(d, { f: 3000, q: 5, dur: 0.02, vol: 0.3 });
  }

  // ---- melee, hits, hurt ----
  function swing() {
    if (!ready) return;
    if(file("swing_"+player.weapon,place(),.5))return;
    const d = out(null, 0.5);
    noise(d, { f: 600, f2: 2400, q: 1.5, dur: 0.16, a: 0.03, vol: 0.45 });
  }
  function hit(x, y) {
    if (!ready) return;
    const d = out(place(x, y, 20), 0.8);
    if (!d) return;
    tone(d, { f: 140, f2: 60, dur: 0.09, vol: 0.7 });
    noise(d, { f: 700, q: 1, dur: 0.07, vol: 0.5 });
  }
  function hurt() {
    if (!ready) return;
    if(file("wound",place(),.39))return;
    const d = out(null, 0.7);
    tone(d, { f: 95, f2: 45, dur: 0.14, vol: 0.8 });
    noise(d, { f: 400, q: 0.8, dur: 0.1, vol: 0.35 });
  }

  // ---- body: cough / sneeze ----
  function cough(sneeze) {
    if (!ready) return;
    const d = out(null, 0.75),
      t = now();
    if (sneeze) {
      const o = ac.createOscillator(),
        g = ac.createGain(),
        f = ac.createBiquadFilter();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(220, t);
      o.frequency.linearRampToValueAtTime(330, t + 0.35);
      f.type = "bandpass";
      f.frequency.value = 900;
      f.Q.value = 3;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.3);
      g.gain.linearRampToValueAtTime(0, t + 0.38);
      o.connect(f);
      f.connect(g);
      g.connect(d);
      o.start(t);
      o.stop(t + 0.4);
      noise(d, { t: t + 0.4, type: "bandpass", f: 2600, q: 0.7, dur: 0.22, vol: 0.8, a: 0.005 });
      noise(d, { t: t + 0.4, f: 500, q: 1, dur: 0.12, vol: 0.5 });
      return;
    }
    for (let k = 0; k < (Math.random() < 0.6 ? 2 : 3); k++) {
      const tt = t + k * 0.32;
      noise(d, { t: tt, type: "bandpass", f: R(420, 520), q: 1.6, dur: 0.16, vol: 0.75, a: 0.008 });
      noise(d, { t: tt, type: "bandpass", f: R(1100, 1400), q: 2, dur: 0.12, vol: 0.4, a: 0.008 });
      tone(d, { t: tt, f: 150, f2: 90, dur: 0.12, vol: 0.25, type: "triangle" });
    }
  }

  // ---- world: doors, searching, pickups, building, crashes ----
  function door(open, x, y) {
    if (!ready) return;
    if(file(open?"door_open":"door_close",place(x,y,18),.65))return;
    const d = out(place(x, y, 18), 0.7);
    if (!d) return;
    if (open) {
      const o = ac.createOscillator(),
        g = ac.createGain(),
        t = now();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(R(380, 460), t);
      o.frequency.linearRampToValueAtTime(R(260, 320), t + 0.35);
      const f = ac.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 1200;
      f.Q.value = 8;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05, t + 0.05);
      g.gain.linearRampToValueAtTime(0, t + 0.38);
      o.connect(f);
      f.connect(g);
      g.connect(d);
      o.start(t);
      o.stop(t + 0.4);
      tone(d, { f: 120, f2: 70, dur: 0.06, vol: 0.3 });
    } else {
      tone(d, { f: 110, f2: 55, dur: 0.12, vol: 0.8 });
      noise(d, { f: 800, q: 1, dur: 0.06, vol: 0.4 });
      tone(d, { f: 1600, dur: 0.02, vol: 0.08, type: "square", t: now() + 0.06 });
    }
  }
  let rustleT = 0;
  function rustle() {
    if (!ready || performance.now() < rustleT) return;
    rustleT = performance.now() + 220;
    const d = out(null, 0.35);
    noise(d, { f: R(1800, 3200), q: 1.2, dur: R(0.08, 0.16), vol: 0.4, a: 0.02 });
  }
  function pickup() {
    if (!ready) return;
    if(file("loot",place(),.39))return;
    const d = out(null, 0.4);
    noise(d, { f: 2200, q: 2, dur: 0.05, vol: 0.4 });
    tone(d, { f: 520, f2: 680, dur: 0.06, vol: 0.12, type: "triangle", t: now() + 0.03 });
  }
  function build(x, y) {
    if (!ready) return;
    if(file("build",place(x,y,18),.39))return;
    const d = out(place(x, y, 18), 0.7);
    if (!d) return;
    for (let k = 0; k < 3; k++) {
      const t = now() + k * 0.14;
      tone(d, { t, f: R(170, 210), f2: 100, dur: 0.06, vol: 0.6, type: "triangle" });
      noise(d, { t, f: 1500, q: 2, dur: 0.03, vol: 0.35 });
    }
  }
  function crash(x, y) {
    if (!ready) return;
    if(file("wreck",place(x,y,30),.7))return;
    const d = out(place(x, y, 30), 1);
    if (!d) return;
    noise(d, { type: "lowpass", f: 2500, f2: 300, dur: 0.5, vol: 0.9 });
    tone(d, { f: 70, f2: 30, dur: 0.3, vol: 0.8 });
    for (let k = 0; k < 5; k++)
      noise(d, { t: now() + R(0.05, 0.3), f: R(3000, 6000), q: 6, dur: 0.08, vol: 0.2 });
  }
  function thunder(dist) {
    if (!ready) return;
    const d = out({ g: 1, pan: R(-0.6, 0.6), lp: dist > 0.5 ? 900 : 3000 }, player.inB >= 0 ? 0.5 : 0.9),
      t = now() + dist * 1.5;
    noise(d, {
      t,
      brown: true,
      type: "lowpass",
      f: dist > 0.5 ? 400 : 900,
      dur: R(2.2, 3.5),
      a: dist > 0.5 ? 0.25 : 0.02,
      vol: 1,
    });
    if (dist < 0.5) noise(d, { t, type: "lowpass", f: 3000, f2: 500, dur: 0.4, vol: 0.8, a: 0.005 });
  }
  function ui() {
    if (!ready) return;
    const d = out(null, 0.25);
    tone(d, { f: 900, f2: 1100, dur: 0.03, vol: 0.2, type: "triangle" });
  }

  // ---- ambience loops: rain, wind, night insects, day birds, fire, engine ----
  let chopT = 0,
    rain,
    wind,
    fire,
    eng,
    birdT = 0,
    cricketT = 0,
    lastFlash = 0,
    lastPhase = 0,
    raiderStepT = 0;
  function loopNoise(type, f, q, brown) {
    const s = ac.createBufferSource();
    s.buffer = brown ? brownBuf : noiseBuf;
    s.loop = true;
    const fl = ac.createBiquadFilter();
    fl.type = type;
    fl.frequency.value = f;
    fl.Q.value = q || 0.7;
    const g = ac.createGain();
    g.gain.value = 0;
    s.connect(fl);
    fl.connect(g);
    g.connect(ambBus);
    s.start(0, Math.random());
    return { s, fl, g };
  }
  function startAmbience() {
    rain = loopNoise("bandpass", 1800, 0.5);
    rain.hi = loopNoise("highpass", 6000, 0.7);
    wind = loopNoise("lowpass", 500, 1, true);
    fire = loopNoise("bandpass", 1200, 0.8);
    const o1 = ac.createOscillator(),
      o2 = ac.createOscillator(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    o1.type = "sawtooth";
    o2.type = "square";
    f.type = "lowpass";
    f.frequency.value = 600;
    g.gain.value = 0;
    o1.connect(f);
    o2.connect(f);
    f.connect(g);
    g.connect(sfxBus);
    o1.start();
    o2.start();
    eng = { o1, o2, f, g };
  }
  const set = (param, v, tc = 0.3) => param.setTargetAtTime(v, ac.currentTime, tc);
  const loops29={},voices29={};
  let genTime=0,genNear=null;
  function loop29(slot,key,gain,rate=1,pan=0){
    let live=loops29[slot];
    if(live&&live.key!==key){
      set(live.g.gain,0,.035);live.src.stop(now()+.18);delete loops29[slot];live=null;
    }
    if(!key||!files[key])return false;
    if(!live){
      const src=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner();
      src.buffer=files[key][0];src.loop=true;g.gain.value=0;
      src.connect(p);p.connect(g);g.connect(sfxBus);src.start();
      if(key==="motor"||key==="diesel")file("ignition",place(),.29);
      live=loops29[slot]={src,g,p,key};
    }
    set(live.g.gain,gain,.09);set(live.src.playbackRate,rate,.12);set(live.p.pan,pan,.08);
    return true;
  }
  let scan30=0,shore30=0,trees30=0;
  function world30(dt,inside,hot){
    scan30-=dt;
    if(scan30<=0){
      scan30=.3;shore30=trees30=0;
      const x=Math.floor(player.x/T),y=Math.floor(player.y/T);
      const floor=typeof levelAt==="function"?levelAt(player.x,player.y):null;
      const b=floor?.b||(inside?buildings[player.inB]:null);
      const c=window.WORLD?.castle;
      const castle=c&&x>=c.L&&x<=c.R&&y>=c.T&&y<=c.B;
      const room=floor?.roof?null:floor?.bunker?"bunker":b?.t==="hospital"?"hospital":b?.t==="police"?"police":castle?"castle":null;
      loop29("location",room,.17);
      if(!floor)
      for(let a=-8;a<=8;a++)for(let b=-8;b<=8;b++){
        const d=a*a+b*b;
        if(d>64||!inB(x+a,y+b))continue;
        const tile=map[idx(x+a,y+b)];
        if(tile===TL.SEA)shore30=Math.max(shore30,1-Math.sqrt(d)/9);
        if(tile===TL.FOREST&&d<=9)trees30+=.06;
      }
    }
    const quiet=inside?.12:driving?.42:1;
    loop29("coast",shore30?"surf":null,shore30*quiet*.21);
    loop29("forest",trees30?"woods":null,Math.min(1,trees30)*quiet*.18);
    loop29("hearth",hot?"embers":null,.23);
    loop29("runner",player.exhausted&&!driving?"breath":null,.24);
    const parish=inside&&service04()&&parishes04.find(q=>q.b.id===player.inB);
    const mass=parish&&parish.people.some(n=>n.index04<2&&!n.dead)&&!parish.people.some(n=>n.foe);
    loop29("choir",mass?"mass":null,.28);
  }
  function tick(dt) {
    if (!ready || !running || !player) {
      if (ready) {
        for(const slot of Object.keys(loops29))loop29(slot,null);
        scan30=0;
        set(rain.g.gain, 0);
        set(rain.hi.g.gain, 0);
        set(wind.g.gain, 0);
        set(fire.g.gain, 0);
        set(eng.g.gain, 0, 0.1);
      }
      return;
    }
    const inside = player.inB >= 0 && !driving,
      r = rainAmount(),
      sn = snowAmount(),
      storm = wx().storm ? weather.int : 0;
    set(ambFilter.frequency, inside ? 700 : driving && !VEH_KINDS[driving.kind].small ? 1600 : 20000, 0.4);
    set(rain.g.gain, layers.rain?0:r * 0.34 * (inside ? 1.3 : 1));
    set(rain.hi.g.gain, layers.rain?0:r * 0.1);
    rain.fl.frequency.value = 1400 + Math.sin(performance.now() / 2300) * 300;
    const wv = 0.05 + storm * 0.35 + sn * 0.3 + (wx().cloud || 0) * 0.05 * weather.int;
    set(wind.g.gain, layers.wind?0:wv * (inside ? 0.6 : 1));
    wind.fl.frequency.value = 280 + Math.sin(performance.now() / 3100) * 160 + storm * 300;
    // thunder after a lightning flash
    if (weather.flash > lastFlash + 0.1) {
      thunder(Math.random());
    }
    lastFlash = weather.flash;
    // fire crackle near a lit campfire or barrel
    const fireNear = typeof nearFire === "function" && nearFire();
    world30(dt,inside,fireNear);
    set(fire.g.gain, fireNear&&!files.embers ? 0.12 : 0);
    if (fireNear && !files.embers && Math.random() < dt * 7) {
      const d = out(null, 0.25);
      noise(d, { f: R(2000, 5000), q: 6, dur: 0.02, vol: R(0.2, 0.6) });
    }
    // birds by day, insects at night (outdoors, dry)
    const dk = darkness(time),
      dry = r < 0.05 && sn < 0.05 && !storm;
    if (!inside && dry && dk < 0.3 && !driving) {
      birdT -= dt;
      if (birdT <= 0) {
        birdT = R(2.5, 9);
        const d = out({ g: R(0.15, 0.45), pan: R(-1, 1), lp: 9000 }, 0.5);
        const t = now(),
          base = R(2600, 4200);
        for (let k = 0; k < Math.floor(R(2, 6)); k++)
          tone(d, {
            t: t + k * R(0.08, 0.14),
            f: base * R(0.9, 1.15),
            f2: base * R(0.7, 1.3),
            dur: R(0.04, 0.09),
            vol: 0.18,
          });
      }
    }
    if (!inside && dry && dk > 0.55 && !driving) {
      cricketT -= dt;
      if (cricketT <= 0) {
        cricketT = R(0.6, 1.6);
        const d = out({ g: R(0.1, 0.3), pan: R(-1, 1), lp: 12000 }, 0.35),
          t = now(),
          f = R(4200, 4800);
        for (let k = 0; k < 3; k++) tone(d, { t: t + k * 0.045, f, dur: 0.025, vol: 0.12, type: "triangle" });
      }
    }
    genTime-=dt;
    if(genTime<=0){
      genTime=.25;genNear=null;let best=24*T;
      for(const net of networks)for(const gen of net.gens)if(gen.on){
        const d=Math.hypot(gen.x*T-player.x,gen.y*T-player.y);
        if(d<best){best=d;genNear=gen}
      }
    }
    const gp=genNear?.on?place(genNear.x*T,genNear.y*T,24):null;
    loop29("gen",gp?"generator":null,(gp?.g||0)*.27,1,gp?.pan||0);
    const motor=driving&&driving.fuel>0?({sedan:"motor",pickup:"diesel",van:"diesel",firetruck:"diesel",heli:"rotor",moto:"moto",boat:"boat"})[driving.kind]:null;
    const speed=driving?Math.min(1,Math.abs(driving.sp||0)/(VEH_KINDS[driving.kind].max||100)):0;
    const sampled=loop29("engine",motor,.18+.1*speed,motor==="rotor"?1:.85+.65*speed);
    // engine
    if (!sampled && driving && !VEH_KINDS[driving.kind].trailer) {
      const K = VEH_KINDS[driving.kind],
        sp = Math.abs(driving.sp) / (K.max || 100),
        base = K.small ? 55 : K.water ? 38 : 42;
      const f = base * (1 + sp * 2.2);
      set(eng.o1.frequency, f, 0.08);
      set(eng.o2.frequency, f * 0.5, 0.08);
      set(eng.f.frequency, 350 + sp * 1400, 0.1);
      set(eng.g.gain, (driving.fuel > 0 ? 0.06 + sp * 0.07 : 0) * (K.small ? 1.1 : 0.9), 0.15);
    } else set(eng.g.gain, 0, 0.15);
    // searching rustles, scrapping/chopping knocks
    if (search) {
      if (search.scrap) {
        chopT -= dt;
        if (chopT <= 0) {
          chopT = 0.42;
          const d = out(null, 0.55);
          tone(d, { f: R(150, 200), f2: 90, dur: 0.07, vol: 0.6, type: "triangle" });
          noise(d, { f: 1200, q: 1.5, dur: 0.05, vol: 0.4 });
        }
      } else rustle();
    }
    // footsteps: one per half leg cycle
    if (!driving && player.moving) {
      const ph = Math.floor(player.phase / Math.PI);
      if (ph !== lastPhase) {
        lastPhase = ph;
        step(player.x, player.y, surface(), 0.9, player.stamina > 1 && (keys.shift || runHeld));
      }
    }
    // nearby raiders' footsteps (only close ones)
    raiderStepT -= dt;
    if (raiderStepT <= 0) {
      raiderStepT = 0.38;
      for (const rd of raiders) {
        if (!rd.moving && rd.state === "guard") continue;
        const d = Math.hypot(rd.x - player.x, rd.y - player.y);
        if (d < 9 * T && d > T) {
          step(rd.x, rd.y, "dirt", 0.7);
          break;
        }
      }
    }
  }
  return {
    say31,stop31,
    voiceLevel32(){if(voice31)voice31.g.gain.setTargetAtTime((OPTS.voice31??85)/100,now(),.025)},
    help31(x,y){
      if(!ready||voice31||now()-helpTime31<14)return;
      const d=Math.hypot(x-player.x,y-player.y)/T;
      if(d>=7&&d<34&&say31("help",false,place(x,y,43)))helpTime31=now();
    },
    cue29(key,x,y,range=24,vol=.46){if(window.NC_SEM_CLARAO&&/^(load_|gun_)/.test(key))key=key.startsWith('load_')?'load_crossbow':'gun_crossbow';return ready&&file(key,place(x,y,range),vol)},
    zed29(key,x,y,range){
      if(!ready||!files[key])return false;
      if((voices29[key]?.until||0)>now())return true;
      const pos=place(x,y,range);
      if(pos.g<.025)return true;
      const i=((voices29[key]?.i??-1)+1)%4;
      voices29[key]={i,until:now()+.16};
      return file(key+(i||""),pos,.46);
    },
    impact29(x,y){
      if(!ready||now()-lastImpact<.05)return;
      const tx=Math.floor(x/T),ty=Math.floor(y/T);
      if(!inB(tx,ty))return;
      const i=idx(tx,ty),kind=map[i]===TL.WINDOW?"glass":type23(i)==="steelgate"||["locker","safe","fridge"].includes(objGrid[i]?.type)?"metal":doors.has(i)||mat[i]===8?"wood":"concrete";
      lastImpact=now();file("impact_"+kind,place(x,y,22),.31);
    },
    church27(){return ready&&file("church",place(),.45)},
    addFile29(k,buf,novo){if(novo||!files[k])files[k]=[];files[k].push(buf)},
    status27(){return [...Object.keys(files),...Object.keys(layers)]},
    tap() {
      return { ac, master };
    },
    init,
    setVol,
    step,
    gun,
    click,
    swing,
    hit,
    hurt,
    cough,
    door,
    rustle,
    pickup,
    build,
    crash,
    thunder,
    ui,
    tick,
    get ready() {
      return ready;
    },
  };
})();
window.SFX = SFX;

// ---- tick from the game loop ----
const _lifeTickSnd = lifeTick;
lifeTick = function (dt) {
  _lifeTickSnd(dt);
  try {
    SFX.tick(dt);
  } catch (e) {}
};
setInterval(() => {
  if (!running)
    try {
      SFX.tick(0);
    } catch (e) {}
}, 500);

// ---- volume sliders (Options + pause menu) ----
for (const k of ["o", "m"]) {
  const r = document.getElementById(k + "-vol"),
    v = document.getElementById(k + "-vol-v");
  if (!r) continue;
  const sync = () => {
    for (const kk of ["o", "m"]) {
      const rr = document.getElementById(kk + "-vol"),
        vv = document.getElementById(kk + "-vol-v");
      if (rr) {
        rr.value = OPTS.vol;
        vv.textContent = OPTS.vol + "%";
      }
    }
  };
  r.addEventListener("input", () => {
    SFX.setVol(+r.value);
    sync();
  });
  r.addEventListener("change", () => {
    saveOpts();
  });
  r.addEventListener("pointerdown", (e) => e.stopPropagation());
  sync();
}
