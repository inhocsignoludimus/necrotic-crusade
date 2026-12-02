// =====================================================================
// ARTE POR CÓDIGO — necróticos, chefe e animais de caça
// Mesmo estilo dos bonecos (render/boneco.js): blocos chapados, poucas
// cores, contorno escuro de 1 px. As folhas entram em assets.sprites com
// as mesmas chaves que a arte antiga usava, então o resto do jogo não muda.
//   necróticos: 40×44 por quadro, pés em (20,38), 12 quadros
//   animais:    40×32 por quadro, pés em (20,28), 12 quadros
// =====================================================================
import { folhaPorCodigo, contornar } from './boneco.js';

const ESCURO = '#1a1012', DENTE = '#d8d0b0', SANGUE = '#5a1410', SANGUE2 = '#7a1c14';

// [sombra, base, luz]
const NEC = {
  comum: {
    pele: ['#3f4a3a', '#5f6f55', '#7f8f72'], roupa: ['#3a2e24', '#54432f', '#6b5640'], calca: ['#2e2a26', '#433c34', '#575046'],
    olho: '#c9c08a', cabelo: '#2a2420', larg: 10, curva: 1, torto: 1,
  },
  noturno: {
    pele: ['#2c3038', '#454b57', '#606878'], roupa: ['#121216', '#1e1e26', '#2e2e38'], calca: ['#121216', '#1e1e26', '#2e2e38'],
    olho: '#ff3b22', cabelo: '#0e0e12', larg: 8, curva: 2, torto: 0, garras: true, bracoLongo: 1,
  },
  inchado: {
    pele: ['#5c5a36', '#86844c', '#a8a664'], roupa: ['#3e3424', '#5a4a30', '#6e5c3e'], calca: ['#3e3424', '#5a4a30', '#6e5c3e'],
    olho: '#e0d890', cabelo: '#3e3a22', larg: 14, curva: 1, torto: 0, barriga: true,
  },
  arauto: {
    pele: ['#8a8890', '#b8b6be', '#e0dee6'], roupa: ['#18121a', '#2a1e2c', '#3e2c40'], calca: ['#18121a', '#2a1e2c', '#3e2c40'],
    olho: '#eaf2ff', cabelo: null, larg: 10, curva: 0, torto: 0, manto: true, capuz: true, runa: '#9a1a1a', alto: 2, maosAlto: true,
  },
  cavaleiro: {
    pele: ['#3f4a3a', '#5f6f55', '#7f8f72'], roupa: ['#4a1414', '#7a2020', '#9a3030'], calca: ['#4a4e54', '#70767e', '#9aa0a8'],
    malha: ['#4a4e54', '#70767e', '#9aa0a8'], olho: '#ff4a2a', cabelo: null, larg: 10, curva: 0, torto: 0, elmo: 'nasal', cruz: '#c8b88a', espada: true,
  },
  montado: {
    pele: ['#2c3038', '#454b57', '#606878'], roupa: ['#3a0e0e', '#6a1414', '#8a2020'], calca: ['#1e1e24', '#34343e', '#4e4e5a'],
    malha: ['#1e1e24', '#34343e', '#4e4e5a'], placa: true, olho: '#ff3b22', cabelo: null, larg: 12, curva: 0, torto: 0, elmo: 'coroa',
    capa: true, espada: true, alto: 1,
  },
};

function necQuadro(g, t, dir, q) {
  const P = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const { pele, roupa, calca } = t;
  const sobe = t.alto ?? 0;                          // corpo mais alto (cabeça começa mais acima)
  const lA = q === 1 ? 1 : 0, lB = q === 2 ? 1 : 0;   // perna que arrasta/levanta
  const hy = 17 - sobe + t.curva;                     // topo da cabeça (curvado = mais baixo)
  const cw = t.cabeca ?? 8;
  const tronco = t.malha ?? roupa;
  if (dir === 0 || dir === 3) {
    const costas = dir === 3;
    const x0 = 20 - t.larg / 2, larg = t.larg;
    // capa atrás (de frente só aparecem as bordas)
    if (t.capa) P(x0 - 1, 24 - sobe, larg + 2, costas ? 13 : 11, roupa[costas ? 1 : 0]);
    // pernas
    if (!t.manto) {
      const gr = t.barriga ? 4 : 3, eL = t.barriga ? 15 : 16, eR = t.barriga ? 21 : 21;
      P(eL, 32, gr, 5 - lA, calca[1]); P(eR, 32, gr, 5 - lB, calca[1]);
      P(eL, 32, 1, 5 - lA, calca[0]); P(eR, 32, 1, 5 - lB, calca[0]);
      P(eL, 37 - lA, gr, 2, t.placa ? calca[0] : pele[0]); P(eR, 37 - lB, gr, 2, t.placa ? calca[0] : pele[0]);
    } else {   // manto até o chão, com a barra puída
      P(x0 - 1, 31, larg + 2, 7, roupa[1]);
      for (let x = x0 - 1; x < x0 + larg + 1; x++) if ((x + q) % 3 === 0) P(x, 38, 1, 1, roupa[0]);
      P(17, 38 - lA, 2, 1, pele[0]); P(21, 38 - lB, 2, 1, pele[0]);
    }
    // tronco
    const ty = 24 - sobe;
    if (t.barriga) {
      P(x0, ty - 1, larg, 10, pele[1]);
      for (let y = 27; y <= 32; y++) { const a = y < 30 ? 1 : y < 32 ? 1 : 0; P(x0 - a, y, larg + a * 2, 1, pele[1]); }
      P(x0 + 2, 26, larg - 4, 6, pele[2]); P(x0 + 3, 31, larg - 6, 1, pele[0]);
      P(x0, 31, larg, 2, roupa[1]); P(x0, 31, larg, 1, roupa[0]);                     // tanga
      for (const [a, b] of [[x0 + 2, 25], [x0 + 9, 27], [x0 + 5, 29], [x0 + 11, 30]]) { P(a, b, 2, 1, '#b8c070'); P(a, b + 1, 1, 1, SANGUE); }
    } else {
      P(x0, ty, larg, 32 - ty, tronco[1]);
      P(x0, ty, larg, 1, tronco[2]);
      if (t.malha && !t.placa) for (let y = ty + 1; y < 32; y++) for (let x = x0; x < x0 + larg; x++) if ((x + y) % 2) P(x, y, 1, 1, tronco[0]);
      if (t.placa) { P(x0, ty + 4, larg, 1, tronco[0]); P(19, ty, 2, 8, tronco[2]); }
      if (t.malha && !costas) {   // sobreveste rasgada por cima da malha
        P(x0 + 2, ty + 1, larg - 4, 8, roupa[1]);
        for (let x = x0 + 2; x < x0 + larg - 2; x++) if (x % 2) P(x, ty + 9, 1, 1, roupa[0]);
        if (t.cruz) { P(19, ty + 2, 2, 5, t.cruz); P(18, ty + 3, 4, 1, t.cruz); }
        if (t.placa) P(x0 + 2, ty + 1, larg - 4, 1, '#b8933a');
      }
      if (!t.malha) {
        P(x0, 31, larg, 1, tronco[0]);
        for (let x = x0; x < x0 + larg; x++) if ((x * 7) % 3 === 0) P(x, 32, 1, 1, tronco[1]);   // barra rasgada
        if (!costas) { P(x0 + 2, ty + 3, 2, 2, pele[1]); P(x0 + larg - 4, ty + 6, 2, 1, pele[1]); }   // rasgos mostram a pele
        else { P(19, ty + 1, 2, 6, pele[1]); for (let y = ty + 1; y < ty + 7; y += 2) P(19, y, 2, 1, pele[2]); }   // espinha à mostra
        if (t.runa && !costas) { P(19, ty + 2, 2, 6, t.runa); P(17, ty + 4, 6, 1, t.runa); }
        if (!t.runa && !costas) P(x0 + larg - 3, ty + 2, 2, 2, SANGUE);
      }
    }
    // braços
    const bL = x0 - 2, bR = x0 + larg, bl = t.bracoLongo ?? 0;
    if (t.maosAlto) {   // arauto: mãos erguidas no rito
      P(bL, ty - 3, 2, 6, roupa[0]); P(bR, ty - 3, 2, 6, roupa[0]);
      P(bL, ty - 5 + lB, 2, 2, pele[2]); P(bR, ty - 5 + lA, 2, 2, pele[2]);
    } else {
      const manga = t.malha ?? (t.barriga ? pele : roupa);
      P(bL, ty + lB, 2, 5, manga[0]); P(bR, ty + lA, 2, 5, manga[0]);
      P(bL, ty + 5 + lB, 2, 2 + bl, pele[1]); P(bR, ty + 5 + lA, 2, 2 + bl, pele[1]);
      if (t.garras) { P(bL, ty + 7 + bl + lB, 1, 1, DENTE); P(bR + 1, ty + 7 + bl + lA, 1, 1, DENTE); }
      if (t.espada && !costas) { P(bR + 2, ty - 3 + lA, 1, 12, '#c8ccd2'); P(bR + 1, ty + 4 + lA, 3, 1, '#6a5030'); }
    }
    // cabeça
    const hx = 20 - cw / 2 + t.torto;
    P(hx, hy, cw, 7, pele[1]); P(hx, hy + 6, cw, 1, pele[0]); P(hx + 1, hy, cw - 2, 1, pele[2]);
    if (!costas) {
      P(hx + 1, hy + 3, 2, 2, ESCURO); P(hx + cw - 3, hy + 3, 2, 2, ESCURO);
      P(hx + 1, hy + 3, 1, 1, t.olho); P(hx + cw - 2, hy + 3, 1, 1, t.olho);
      P(hx + cw / 2 - 2, hy + 5, 4, 2, ESCURO); P(hx + cw / 2 - 1, hy + 5, 1, 1, DENTE); P(hx + cw / 2, hy + 6, 1, 1, SANGUE2);
    }
    if (t.cabelo) for (const x of [0, 1, 3, 6]) if (x < cw) P(hx + x, hy - 1, 1, x === 1 ? 2 : 1, t.cabelo);
    if (t.capuz) { P(hx - 1, hy - 2, cw + 2, 3, roupa[1]); P(hx - 1, hy + 1, 1, 7, roupa[1]); P(hx + cw, hy + 1, 1, 7, roupa[1]); if (costas) P(hx, hy, cw, 7, roupa[1]); }
    if (t.elmo) {
      const m = t.malha;
      P(hx - 1, hy - 1, cw + 2, costas ? 8 : 3, m[1]); P(hx - 1, hy - 1, cw + 2, 1, m[2]);
      if (!costas) { P(hx - 1, hy + 2, 1, 5, m[0]); P(hx + cw, hy + 2, 1, 5, m[0]); P(hx + cw / 2 - 1, hy + 2, 2, 3, m[0]); }
      if (t.elmo === 'coroa') { for (let x = hx - 1; x < hx + cw + 1; x += 2) P(x, hy - 3, 1, 2, '#b8933a'); P(hx - 1, hy - 1, cw + 2, 1, '#b8933a'); if (!costas) { P(hx, hy + 3, cw, 1, ESCURO); P(hx + 1, hy + 3, 2, 1, t.olho); P(hx + cw - 3, hy + 3, 2, 1, t.olho); } }
    }
    return;
  }

  // ---- de lado (virado para a direita): curvado, braço esticado para a frente ----
  const fr = q === 1 ? 1 : q === 2 ? -1 : 0;
  const x0 = 20 - Math.round(t.larg * 0.6 / 2), larg = Math.round(t.larg * 0.6) + (t.barriga ? 3 : 0);
  const ty = 24 - sobe;
  if (t.capa) P(x0 - 2, ty, 3, 13, roupa[1]);
  if (!t.manto) {
    P(x0 + 1 + fr, 32, 3, 5, calca[0]); P(x0 + 1 - fr, 32, 3, 5, calca[1]);
    P(x0 + 1 + fr, 37, 4, 2, t.placa ? calca[0] : pele[0]); P(x0 + 1 - fr, 37, 4, 2, t.placa ? calca[0] : pele[0]);
  } else { P(x0 - 1, 31, larg + 2, 7, roupa[1]); P(x0 + 1 + fr, 38, 3, 1, pele[0]); }
  if (t.barriga) { P(x0, ty - 1, larg, 10, pele[1]); P(x0 + larg, 27, 2, 5, pele[1]); P(x0 + larg - 1, 28, 2, 3, pele[2]); P(x0, 31, larg + 1, 2, roupa[1]); P(x0 + 2, 26, 2, 1, '#b8c070'); }
  else {
    P(x0, ty, larg, 32 - ty, tronco[1]); P(x0, ty, larg, 1, tronco[2]);
    if (t.malha && !t.placa) for (let y = ty + 1; y < 32; y++) for (let x = x0; x < x0 + larg; x++) if ((x + y) % 2) P(x, y, 1, 1, tronco[0]);
    if (t.malha) P(x0 + 1, ty + 1, larg - 1, 8, roupa[1]);
    if (!t.malha) { P(x0, 31, larg, 1, tronco[0]); P(x0 + 1, ty + 4, 2, 2, pele[1]); }
  }
  // braço para a frente (o noturno com garras; o arauto com a mão erguida)
  const by = ty + 2 + (q === 0 ? 0 : (q === 1 ? 1 : 0));
  if (t.maosAlto) { P(x0 + larg - 1, ty - 3, 2, 6, roupa[0]); P(x0 + larg - 1, ty - 5, 2, 2, pele[2]); }
  else {
    const manga = t.malha ?? (t.barriga ? pele : roupa);
    P(x0 + larg - 2, by, 5, 2, manga[0]); P(x0 + larg + 3, by, 2 + (t.bracoLongo ?? 0), 2, pele[1]);
    if (t.garras) P(x0 + larg + 5, by + 1, 1, 1, DENTE);
    if (t.espada) { P(x0 + larg + 4, by - 8, 1, 10, '#c8ccd2'); P(x0 + larg + 3, by + 1, 3, 1, '#6a5030'); }
  }
  // cabeça projetada para a frente
  const hx = x0 + larg - 3 + (t.curva > 0 ? 1 : 0), hw = Math.min(cw, 7);
  P(hx, hy, hw, 7, pele[1]); P(hx, hy + 6, hw, 1, pele[0]); P(hx + 1, hy, hw - 2, 1, pele[2]);
  P(hx + hw - 2, hy + 3, 1, 2, ESCURO); P(hx + hw - 2, hy + 3, 1, 1, t.olho);
  P(hx + hw - 2, hy + 5, 2, 2, ESCURO); P(hx + hw - 1, hy + 5, 1, 1, DENTE);
  if (t.cabelo) { P(hx, hy - 1, 2, 1, t.cabelo); P(hx + 3, hy - 1, 1, 1, t.cabelo); }
  if (t.capuz) { P(hx - 1, hy - 2, hw + 1, 3, roupa[1]); P(hx - 1, hy + 1, 3, 7, roupa[1]); }
  if (t.elmo) {
    const m = t.malha;
    P(hx - 1, hy - 1, hw + 1, 3, m[1]); P(hx - 1, hy - 1, hw + 1, 1, m[2]); P(hx - 1, hy + 2, 3, 5, m[1]);
    if (t.elmo === 'nasal') P(hx + hw - 1, hy + 2, 1, 3, m[0]);
    if (t.elmo === 'coroa') { for (let x = hx - 1; x < hx + hw; x += 2) P(x, hy - 3, 1, 2, '#b8933a'); P(hx + 2, hy + 3, hw - 2, 1, ESCURO); P(hx + hw - 2, hy + 3, 1, 1, t.olho); }
  }
}

// ---------- animais de caça (40×32, pés em 20,28) ----------
export const ANIMAIS_ARTE = {
  cervo: { pelo: ['#5a3a22', '#86583a', '#a87650'], barriga: '#d8c8a8', comp: 16, alt: 9, pata: 6, chifre: true, cauda: '#e8e0d0' },
  javali: { pelo: ['#2a2220', '#4a3c34', '#6a584c'], barriga: '#6a584c', comp: 14, alt: 8, pata: 3, presa: true, crina: true, frente: 9 },
  lebre: { pelo: ['#6a5a48', '#8e7c64', '#b09c80'], barriga: '#e0d6c4', comp: 7, alt: 5, pata: 2, orelhas: true, cauda: '#f0ece4' },
};

function animalQuadro(g, a, dir, q) {
  const P = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const [s0, s1, s2] = a.pelo, chao = 28, fr = q === 1 ? 1 : q === 2 ? -1 : 0;
  const corpoY = chao - a.pata - a.alt;
  if (dir === 2) {   // de lado, cabeça à direita
    const x0 = 20 - Math.floor(a.comp / 2);
    // patas (as de trás e da frente alternam no passo)
    const pw = a.pata > 3 ? 2 : 2;
    for (const [px, k] of [[x0 + 1, fr], [x0 + 3, -fr], [x0 + a.comp - 4, -fr], [x0 + a.comp - 2, fr]]) P(px + k, chao - a.pata, pw, a.pata, k < 0 ? s0 : s1);
    // corpo
    P(x0, corpoY, a.comp, a.alt, s1); P(x0, corpoY, a.comp, 1, s2); P(x0 + 2, corpoY + a.alt - 2, a.comp - 4, 2, a.barriga);
    if (a.crina) for (let x = x0 + 2; x < x0 + a.comp - 2; x += 2) P(x, corpoY - 1, 1, 1, s0);
    if (a.cauda) P(x0 - 1, corpoY + 1, 2, 2, a.cauda);
    // cabeça
    if (a.chifre) {
      P(x0 + a.comp - 2, corpoY - 4, 3, 5, s1);                     // pescoço
      P(x0 + a.comp, corpoY - 7, 5, 4, s1); P(x0 + a.comp + 4, corpoY - 6, 2, 2, s2);
      P(x0 + a.comp + 2, corpoY - 6, 1, 1, ESCURO); P(x0 + a.comp + 5, corpoY - 5, 1, 1, ESCURO);
      P(x0 + a.comp, corpoY - 11, 1, 4, '#c8b896'); P(x0 + a.comp - 2, corpoY - 12, 3, 1, '#c8b896'); P(x0 + a.comp + 1, corpoY - 10, 2, 1, '#c8b896');
      P(x0 + a.comp - 1, corpoY - 8, 1, 2, s0);                     // orelha
    } else if (a.presa) {
      P(x0 + a.comp - 1, corpoY + 1, 5, 5, s1); P(x0 + a.comp + 3, corpoY + 3, 2, 3, s2);
      P(x0 + a.comp + 1, corpoY + 2, 1, 1, ESCURO); P(x0 + a.comp + 4, corpoY + 4, 1, 1, ESCURO);
      P(x0 + a.comp + 3, corpoY + 6, 1, 1, DENTE); P(x0 + a.comp - 1, corpoY, 2, 1, s0);
    } else {
      P(x0 + a.comp - 1, corpoY - 2, 4, 4, s1); P(x0 + a.comp + 1, corpoY - 1, 1, 1, ESCURO);
      if (a.orelhas) { P(x0 + a.comp - 1, corpoY - 6, 1, 4, s1); P(x0 + a.comp, corpoY - 6, 1, 4, s2); }
    }
    return;
  }
  // de frente / de costas: corpo estreito visto pela ponta
  const costas = dir === 3, w = a.frente ?? Math.max(5, Math.round(a.comp * 0.45)), x0 = 20 - Math.floor(w / 2);
  P(x0, chao - a.pata, 2, a.pata - (q === 1 ? 1 : 0), s0); P(x0 + w - 2, chao - a.pata, 2, a.pata - (q === 2 ? 1 : 0), s0);
  P(x0, corpoY, w, a.alt, s1); P(x0, corpoY, w, 1, s2);
  if (costas) {
    if (a.cauda) P(19, corpoY + 1, 2, 2, a.cauda);
    if (a.chifre) { P(x0 + 1, corpoY - 4, w - 2, 4, s1); P(x0, corpoY - 8, 1, 4, '#c8b896'); P(x0 + w - 1, corpoY - 8, 1, 4, '#c8b896'); }
    if (a.orelhas) { P(x0 + 1, corpoY - 5, 1, 4, s1); P(x0 + w - 2, corpoY - 5, 1, 4, s1); }
    return;
  }
  P(x0 + 1, corpoY + 2, w - 2, a.alt - 2, a.barriga);
  if (a.chifre) {
    P(x0 + 1, corpoY - 6, w - 2, 6, s1); P(x0 + 1, corpoY - 3, 1, 1, ESCURO); P(x0 + w - 2, corpoY - 3, 1, 1, ESCURO); P(19, corpoY - 1, 2, 1, ESCURO);
    P(x0 - 1, corpoY - 10, 1, 4, '#c8b896'); P(x0 + w, corpoY - 10, 1, 4, '#c8b896'); P(x0 - 2, corpoY - 11, 2, 1, '#c8b896'); P(x0 + w, corpoY - 11, 2, 1, '#c8b896');
  } else if (a.presa) {
    P(x0, corpoY + 1, w, 5, s1); P(x0 + 1, corpoY + 2, 1, 1, ESCURO); P(x0 + w - 2, corpoY + 2, 1, 1, ESCURO);
    P(x0 + 1, corpoY + 4, w - 2, 2, s2); P(x0, corpoY + 5, 1, 2, DENTE); P(x0 + w - 1, corpoY + 5, 1, 2, DENTE);
  } else {
    P(x0 + 1, corpoY - 2, w - 2, 4, s1); P(x0 + 1, corpoY - 1, 1, 1, ESCURO); P(x0 + w - 2, corpoY - 1, 1, 1, ESCURO);
    if (a.orelhas) { P(x0 + 1, corpoY - 6, 1, 4, s1); P(x0 + w - 2, corpoY - 6, 1, 4, s1); }
  }
}

// carcaça: o animal de lado, de pernas para o ar, com uma poça de sangue
function carcaca(a) {
  const c = document.createElement('canvas'); c.width = 40; c.height = 32;
  const g = c.getContext('2d');
  const tmp = document.createElement('canvas'); tmp.width = 40; tmp.height = 32;
  animalQuadro(tmp.getContext('2d'), a, 2, 0);
  const corpoY = 28 - a.pata - a.alt;   // base do corpo vai para o chão
  g.fillStyle = SANGUE; g.fillRect(12, 26, 16, 3); g.fillStyle = SANGUE2; g.fillRect(15, 27, 7, 1);
  g.save(); g.translate(0, 27 + corpoY); g.scale(1, -1); g.drawImage(tmp, 0, 0); g.restore();
  contornar(c);
  return c;
}

// Põe toda a arte por código no lugar da arte antiga (chaves do manifesto)
export function gerarArteCodigo(assets) {
  const put = (k, s) => { assets.sprites[k] = { ...(assets.sprites[k] ?? {}), ...s }; };
  for (const [tipo, t] of Object.entries(NEC)) put(`nec_${tipo}`, folhaPorCodigo(40, 44, [20, 38], (g, dir, q) => necQuadro(g, t, dir, q)));
  for (const [id, a] of Object.entries(ANIMAIS_ARTE)) {
    put(`animal_${id}`, folhaPorCodigo(40, 32, [20, 28], (g, dir, q) => animalQuadro(g, a, dir, q)));
    put(`animal_${id}_morto`, { imagens: [carcaca(a)], ancora: [20, 28] });
  }
}
