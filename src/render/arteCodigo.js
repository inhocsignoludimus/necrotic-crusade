// =====================================================================
// ARTE POR CÓDIGO — necróticos, chefe e animais de caça
// Mesmo estilo dos bonecos (render/boneco.js): blocos chapados, poucas
// cores, contorno escuro de 1 px. As folhas entram em assets.sprites com
// as mesmas chaves que a arte antiga usava, então o resto do jogo não muda.
//   necróticos: 40×44 por quadro, pés em (20,38), 12 quadros
//   animais:    40×32 por quadro, pés em (20,28), 12 quadros
// =====================================================================
import { folhaPorCodigo, contornar } from './boneco.js';
import { desenharCorpo } from './corpo.js';

const ESCURO = '#1a1012', DENTE = '#d8d0b0', SANGUE = '#5a1410', SANGUE2 = '#7a1c14';

// Necróticos: o mesmo corpo limpo dos vivos (render/corpo.js), com pele de morto,
// trapos, olhos acesos e a postura de cada tipo. [escuro, base, claro]
const NEC = {
  comum: { pele: ['#4a5a44', '#6a7a5c', '#8a9a78'], roupa: ['#3e3226', '#584834', '#6e5c44'], calca: ['#2e2a26', '#433c34'],
    cabelo: ['#1e1a16', '#2e2620'], estilo: 'ralo', olho: '#d8d090', boca: '#2a1410', curva: 1, torta: 1, rasgo: true, bracosFrente: true },
  noturno: { pele: ['#2e333c', '#4a5260', '#646e80'], roupa: ['#111116', '#1c1c24', '#2a2a34'], calca: ['#111116', '#1c1c24'],
    olho: '#ff3b22', boca: '#3a0a08', curva: 2, magro: true, bracoLongo: 1, bracosFrente: true, garras: true },
  inchado: { pele: ['#6a6838', '#8e8c50', '#aeac6a'], roupa: ['#3e3424', '#5a4a30', '#6e5c3e'], calca: ['#3e3424', '#5a4a30'],
    cabelo: ['#3e3a22', '#4e4a2c'], estilo: 'ralo', olho: '#e8e0a0', boca: '#3a1a10', largo: true, tipoRoupa: 'camisa', curva: 1, pustulas: true },
  arauto: { pele: ['#9a98a0', '#c0bec6', '#e4e2ea'], roupa: ['#16101a', '#261c2a', '#382a3e'], calca: ['#16101a', '#261c2a'],
    estilo: 'capuz', cobertura: ['#16101a', '#261c2a', '#382a3e'], olho: '#eaf2ff', boca: '#3a2a3a', tipoRoupa: 'habito', runa: '#a01a1a', maosAlto: true },
  cavaleiro: { pele: ['#4a5a44', '#6a7a5c', '#8a9a78'], roupa: ['#5a1616', '#7a2020', '#9a3030'], calca: ['#545a62', '#767c86'],
    olho: '#ff4a2a', boca: '#2a1410', tipoRoupa: 'tunica', elmo: ['#545a62', '#767c86', '#9aa0aa'], cruz: '#d8c890', espada: true },
  montado: { pele: ['#2e333c', '#4a5260', '#646e80'], roupa: ['#1e1e24', '#34343e', '#4e4e5a'], calca: ['#1e1e24', '#34343e'],
    olho: '#ff3b22', boca: '#1a0a0a', tipoRoupa: 'tunica', elmo: ['#1e1e24', '#34343e', '#4e4e5a'], coroa: '#c8a040', capa: ['#4a1010', '#7a1a1a'], espada: true },
};
// cavaleiros errantes: o montado em outras cores
const ERR = {
  cinzas: { roupa: ['#4a4846', '#6a6764', '#8a8682'], calca: ['#3a3836', '#4a4846'], elmo: ['#5a5856', '#7a7774', '#a09c98'], capa: ['#3a3836', '#5a5856'], coroa: '#a09080', olho: '#ffb03a' },
  sangue: { roupa: ['#3a0a0a', '#5a1010', '#7a1a1a'], calca: ['#2a0808', '#3a0a0a'], elmo: ['#4a1010', '#6a1818', '#8a2a2a'], capa: ['#1a0606', '#3a0a0a'], coroa: '#c8a040', olho: '#ff2a1a' },
  geada: { roupa: ['#5e6e7c', '#8a9aa8', '#b8c8d4'], calca: ['#4e5e6c', '#6e7e8c'], elmo: ['#7e8e9c', '#a8b8c4', '#dce8f0'], capa: ['#2e4a64', '#4a6e8e'], coroa: '#dce8f0', olho: '#7ae0ff' },
  peste: { roupa: ['#2e3420', '#4a5230', '#666e44'], calca: ['#24281a', '#363c26'], elmo: ['#3e4428', '#5a6238', '#7a8450'], capa: ['#3a2a14', '#5a4420'], coroa: '#8a8a40', olho: '#c8ff3a', pele: ['#4a5a30', '#6a7a44', '#8a9a5c'] },
};
for (const [id, v] of Object.entries(ERR)) NEC['montado_' + id] = { ...NEC.montado, ...v };

function necQuadro(g, t, dir, q) {
  const OX = 4, OY = 2, Q = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x + OX, y + OY, w, h); };
  const lado = dir === 2, costas = dir === 3;
  // capa atrás do corpo
  if (t.capa) { if (lado) Q(10, 22, 4, 12, t.capa[1]); else if (costas) Q(10, 22, 12, 12, t.capa[1]); else { Q(10, 23, 1, 9, t.capa[0]); Q(21, 23, 1, 9, t.capa[0]); } }
  desenharCorpo(g, {
    pele: t.pele, cabelo: t.cabelo, roupa: t.roupa, calca: t.calca, bota: [t.pele[0]],
    estilo: t.estilo, cobertura: t.cobertura, tipoRoupa: t.tipoRoupa ?? 'tunica', olho: t.olho, boca: t.boca,
    curva: t.curva, torta: t.torta, magro: t.magro, largo: t.largo, bracoLongo: t.bracoLongo,
    bracosFrente: t.bracosFrente, rasgos: t.rasgo ? t.pele : null,
  }, dir, q, OX, OY);
  const hy = 16 + (t.curva ?? 0), hx = (lado ? 13 + (t.bracosFrente ? 1 + (t.curva ?? 0) : 0) : 13 + (t.torta ?? 0));
  // trapos: a barra da roupa puída
  if (t.rasgo && !lado) for (let x = 11; x < 21; x += 3) Q(x, 30, 1, 1, t.calca[1]);
  if (t.garras) { if (lado) Q(hx + 9, 26, 1, 1, '#d8d0b0'); else { Q(11, 31, 1, 1, '#d8d0b0'); Q(20, 31, 1, 1, '#d8d0b0'); } }
  if (t.pustulas && !costas) { Q(lado ? 20 : 12, 25, 1, 1, '#c8d070'); Q(lado ? 18 : 19, 27, 1, 1, '#c8d070'); Q(lado ? 21 : 15, 28, 1, 1, '#7a3020'); }
  if (t.runa && !costas && !lado) { Q(15, 23, 2, 5, t.runa); Q(14, 24, 4, 1, t.runa); }
  if (t.maosAlto && !lado) { Q(9, 19, 2, 3, t.pele[1]); Q(21, 19, 2, 3, t.pele[1]); }      // mãos erguidas no rito
  if (t.cruz && !costas && !lado) { Q(15, 23, 2, 5, t.cruz); Q(14, 24, 4, 1, t.cruz); }
  if (t.elmo) {
    const [mE, mB, mC] = t.elmo;
    Q(hx - 1, hy - 1, 8, 3, mB); Q(hx - 1, hy - 1, 8, 1, mC);
    if (costas) Q(hx - 1, hy + 2, 8, 4, mB);
    else if (lado) { Q(hx - 1, hy + 2, 3, 4, mB); Q(hx + 5, hy + 2, 1, 2, mE); }
    else { Q(hx - 1, hy + 2, 1, 4, mE); Q(hx + 6, hy + 2, 1, 4, mE); Q(hx + 2, hy + 2, 2, 2, mE); }
    if (t.coroa) for (let x = hx - 1; x < hx + 7; x += 2) Q(x, hy - 3, 1, 2, t.coroa);
  }
  if (t.espada && !costas) {
    const sx = lado ? hx + 6 : 22, sy = lado ? 18 : 20;
    Q(sx, sy, 1, 11, '#c8ccd2'); Q(sx - 1, sy + 9, 3, 1, '#6a5030');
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
  // sem contorno, como o resto
  return c;
}

// Põe toda a arte por código no lugar da arte antiga (chaves do manifesto)
export function gerarArteCodigo(assets) {
  const put = (k, s) => { assets.sprites[k] = { ...(assets.sprites[k] ?? {}), ...s }; };
  for (const [tipo, t] of Object.entries(NEC)) put(`nec_${tipo}`, folhaPorCodigo(40, 44, [20, 38], (g, dir, q) => necQuadro(g, t, dir, q)));   // sem contorno, como os vivos
  for (const [id, a] of Object.entries(ANIMAIS_ARTE)) {
    put(`animal_${id}`, folhaPorCodigo(40, 32, [20, 28], (g, dir, q) => animalQuadro(g, a, dir, q)));
    put(`animal_${id}_morto`, { imagens: [carcaca(a)], ancora: [20, 28] });
  }
}
