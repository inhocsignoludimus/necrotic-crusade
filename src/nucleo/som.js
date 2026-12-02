// =====================================================================
// SOM (WebAudio, tudo gerado no código — sem arquivos de áudio)
// O contexto só nasce no primeiro toque/clique (regra dos navegadores).
// som.tocar(nome, { dist, vol }) — dist em tiles atenua e abafa.
// =====================================================================
let ac = null, mestre = null, ruidoBuf = null;
let volume = 0.8;

function iniciar() {
  if (ac) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ac = new AC();
  mestre = ac.createGain(); mestre.gain.value = volume; mestre.connect(ac.destination);
  // 1 s de ruído branco reaproveitado
  ruidoBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = ruidoBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return true;
}
for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, () => { iniciar(); if (ac?.state === 'suspended') ac.resume(); }, { passive: true });

// ---------- peças ----------
function saida(vol, dist) {
  const g = ac.createGain();
  const atn = dist == null ? 1 : Math.max(0, 1 - dist / 22) ** 1.6;
  g.gain.value = vol * atn;
  if (dist != null && dist > 4) {      // longe: abafado
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(500, 6000 - dist * 260);
    g.connect(f); f.connect(mestre);
  } else g.connect(mestre);
  return g;
}

function ruido(dest, t, dur, { f = 1200, q = 0.8, tipo = 'bandpass', ataque = 0.005, vol = 1, fFim = null } = {}) {
  const s = ac.createBufferSource(); s.buffer = ruidoBuf;
  const fl = ac.createBiquadFilter(); fl.type = tipo; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (fFim) fl.frequency.exponentialRampToValueAtTime(fFim, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(dest);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}

function tom(dest, t, dur, { f = 220, fFim = null, tipo = 'sine', vol = 0.5, ataque = 0.01, vib = 0, vibF = 6 } = {}) {
  const o = ac.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t);
  if (fFim) o.frequency.exponentialRampToValueAtTime(fFim, t + dur);
  if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = vibF; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
}

// ---------- catálogo ----------
const SONS = {
  golpe: (d, t) => ruido(d, t, 0.16, { f: 900, fFim: 2400, q: 1.2, vol: 0.5 }),                       // arma cortando o ar
  acerto: (d, t) => { ruido(d, t, 0.12, { f: 380, q: 1.5, vol: 0.9 }); tom(d, t, 0.1, { f: 120, fFim: 60, vol: 0.5 }); },  // carne
  acerto_metal: (d, t) => { tom(d, t, 0.25, { f: 1400, fFim: 900, tipo: 'triangle', vol: 0.35 }); ruido(d, t, 0.08, { f: 3000, vol: 0.4 }); },
  bloqueio: (d, t) => { tom(d, t, 0.18, { f: 300, fFim: 180, tipo: 'square', vol: 0.18 }); ruido(d, t, 0.12, { f: 700, q: 2, vol: 0.8 }); },
  dor: (d, t) => { tom(d, t, 0.22, { f: 260, fFim: 170, tipo: 'sawtooth', vol: 0.18, vib: 8, vibF: 18 }); },
  passo: (d, t) => ruido(d, t, 0.05, { f: 500, q: 0.7, vol: 0.12 }),
  flecha: (d, t) => ruido(d, t, 0.22, { f: 2500, fFim: 900, q: 3, vol: 0.4 }),
  besta: (d, t) => { tom(d, t, 0.12, { f: 140, fFim: 70, tipo: 'square', vol: 0.25 }); ruido(d, t, 0.18, { f: 2000, fFim: 700, q: 2, vol: 0.4 }); },
  porta: (d, t) => { tom(d, t, 0.2, { f: 90, fFim: 55, vol: 0.6 }); ruido(d, t, 0.15, { f: 250, vol: 0.6 }); },
  porta_quebra: (d, t) => { for (let i = 0; i < 4; i++) ruido(d, t + i * 0.04, 0.2, { f: 300 + i * 150, vol: 0.8 }); tom(d, t, 0.3, { f: 70, fFim: 40, vol: 0.7 }); },
  gemido: (d, t) => { const f = 85 + Math.random() * 40; tom(d, t, 1.1, { f, fFim: f * 0.8, tipo: 'sawtooth', vol: 0.12, ataque: 0.3, vib: 4, vibF: 4 }); ruido(d, t, 1.0, { f: 500, q: 5, vol: 0.08, ataque: 0.3 }); },
  rosnado: (d, t) => { tom(d, t, 0.6, { f: 70, tipo: 'sawtooth', vol: 0.16, ataque: 0.05, vib: 10, vibF: 30 }); },
  grito: (d, t) => { tom(d, t, 1.4, { f: 320, fFim: 760, tipo: 'sawtooth', vol: 0.22, ataque: 0.1, vib: 30, vibF: 9 }); tom(d, t + 0.05, 1.3, { f: 480, fFim: 1100, tipo: 'square', vol: 0.06, ataque: 0.1 }); ruido(d, t, 1.4, { f: 1800, q: 2, vol: 0.2, ataque: 0.1 }); },
  estouro: (d, t) => { ruido(d, t, 0.5, { f: 300, tipo: 'lowpass', vol: 1, fFim: 80 }); tom(d, t, 0.35, { f: 60, fFim: 30, vol: 0.7 }); },
  relincho: (d, t) => { tom(d, t, 0.9, { f: 600, fFim: 380, tipo: 'sawtooth', vol: 0.16, vib: 60, vibF: 14 }); ruido(d, t, 0.8, { f: 1400, q: 4, vol: 0.12 }); },
  galope: (d, t) => { for (let i = 0; i < 4; i++) ruido(d, t + i * 0.11, 0.06, { f: 180, q: 1, vol: 0.7 }); },
  queda: (d, t) => { ruido(d, t, 0.3, { f: 200, tipo: 'lowpass', vol: 0.8 }); tom(d, t, 0.2, { f: 80, fFim: 45, vol: 0.4 }); },
  agua_benta: (d, t) => { ruido(d, t, 0.6, { f: 4000, q: 0.5, vol: 0.4, fFim: 2000 }); tom(d, t, 0.6, { f: 880, fFim: 1320, vol: 0.1 }); },
  sino: (d, t) => { tom(d, t, 1.6, { f: 660, vol: 0.2 }); tom(d, t, 1.4, { f: 1320, vol: 0.08 }); },
  morte_chefe: (d, t) => { tom(d, t, 2.2, { f: 110, fFim: 40, tipo: 'sawtooth', vol: 0.3, vib: 6, vibF: 5 }); ruido(d, t, 2, { f: 600, fFim: 100, vol: 0.4 }); },
};

export const som = {
  definirVolume(v) { volume = v; if (mestre) mestre.gain.value = v; },
  // limite de sons iguais por quadro (evita estouro com muitos necróticos)
  _recentes: new Map(),
  tocar(nome, { dist = null, vol = 1 } = {}) {
    if (!ac || volume <= 0 || !SONS[nome]) return;
    const agora = ac.currentTime;
    const ult = this._recentes.get(nome) ?? -1;
    if (agora - ult < 0.035) return;
    this._recentes.set(nome, agora);
    try { SONS[nome](saida(vol, dist), agora); } catch (e) { /* som nunca derruba o jogo */ }
  },
};
