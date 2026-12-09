// =====================================================================
// CORPO — o boneco base de todos os personagens (vivos e necróticos)
// Estilo limpo: blocos chapados, SEM contorno, cabeça grande (6×6),
// tronco quadrado, braços por fora do tronco, pernas finas, poucas cores.
// Desenha um quadro num canvas de 32×40 (pés em 16,36); ox/oy deslocam
// para quadros maiores (os necróticos usam 40×44, pés em 20,38).
// Faixas fixas (a armadura pinta por elas): cabelo 15, cabeça 16–21,
// tronco 22–29, pernas 30–34, botas 35.
// dir: 0 baixo, 2 direita (a esquerda é o espelho), 3 cima · q: 0 parado, 1/2 passos
//
// o = {
//   pele, cabelo, roupa, calca, bota: rampas [escuro, base, claro]
//   sexo 'm'|'f', estilo (cabelo), barba, tipoRoupa, cobertura (rampa de pano)
//   olho (cor), boca (cor), curva (px que a cabeça desce), torta (px para o lado),
//   bracosFrente (necrótico de lado), magro, largo (barriga), rasgos (rampa de pele à mostra)
// }
// =====================================================================

const OLHO = '#1a1412', LABIO = '#9a4a4a';
const COBRE = new Set(['touca', 'veu', 'coifa', 'capuz']);

export function desenharCorpo(g, o, dir, q, ox = 0, oy = 0) {
  const P = (x, y, w, h, c) => { if (w > 0 && h > 0) { g.fillStyle = c; g.fillRect(x + ox, y + oy, w, h); } };
  const [pE, pB, pC] = o.pele, [cE, cB] = o.cabelo ?? o.pele, [rE, rB, rC] = o.roupa, [kE, kB] = o.calca, [bE] = o.bota;
  const fem = o.sexo === 'f', tipo = o.tipoRoupa ?? 'tunica', est = o.estilo;
  const saia = tipo === 'vestido' || tipo === 'habito';
  const barra = tipo === 'camisa' ? 29 : tipo === 'tunica' ? 30 : tipo === 'longa' ? 32 : 34;
  const sobe = q === 1 ? 1 : 0, desce = q === 2 ? 1 : 0;          // pernas alternam no passo
  const cv = o.curva ?? 0, ct = o.torta ?? 0;
  const cob = COBRE.has(est) ? (o.cobertura ?? o.roupa) : null;

  if (dir === 0 || dir === 3) {
    const costas = dir === 3;
    // pernas e botas
    if (!saia) {
      P(12, 30 + sobe, 3, 5 - sobe, kB); P(17, 30 + desce, 3, 5 - desce, kB);
      P(12, 35, 3, 1, bE); P(17, 35, 3, 1, bE);
    } else { P(12, 35, 3, 1, bE); P(17, 35, 3, 1, bE); }
    // tronco
    const larg = o.largo ? 12 : o.magro ? 8 : fem ? 8 : 10, t0 = 16 - larg / 2;
    P(t0, 22, larg, 8, rB);
    P(t0, 29, larg, 1, rE);
    if (barra > 29) {   // túnica, veste longa, vestido, hábito: desce sobre as pernas, abrindo um pouco
      for (let y = 30; y <= barra; y++) {
        const a = saia ? Math.min(2, (y - 29 + 1) >> 1) : 0;
        P(t0 - a, y, larg + a * 2, 1, y === barra ? rE : rB);
      }
    }
    if (fem && !costas && !saia) P(t0, 25, larg, 1, rE);             // cintura
    if (tipo === 'camisa') P(t0, 28, larg, 1, bE);                    // cinto
    if (tipo === 'tunica' || tipo === 'longa' || tipo === 'vestido') P(t0, 26, larg, 1, rE);
    if (tipo === 'habito') P(t0, 26, larg, 1, '#b8a878');             // cordão
    if (o.largo) { P(t0 + 2, 24, larg - 4, 5, pB); P(t0 + 3, 25, 2, 1, pC); }   // barriga à mostra (inchado)
    if (o.rasgos && !costas) { P(t0 + 1, 24, 2, 2, o.rasgos[1]); P(t0 + larg - 3, 27, 2, 1, o.rasgos[1]); }
    if (o.rasgos && costas) P(15, 23, 2, 6, o.rasgos[1]);              // espinha à mostra
    // braços por fora do tronco, mãos embaixo (balançam no passo)
    const bL = t0 - 2, bR = t0 + larg;
    P(bL, 23 + desce, 2, 6, rE); P(bR, 23 + sobe, 2, 6, rE);
    P(bL, 29 + desce, 2, 1 + (o.bracoLongo ?? 0), pB); P(bR, 29 + sobe, 2, 1 + (o.bracoLongo ?? 0), pB);
    // cabeça
    const hx = 13 + ct, hy = 16 + cv;
    P(hx, hy, 6, 6, pB);
    if (!costas) {
      P(hx + 1, hy + 2, 1, 1, o.olho ?? OLHO); P(hx + 4, hy + 2, 1, 1, o.olho ?? OLHO);
      P(hx + 2, hy + 4, 2, 1, o.boca ?? (fem ? LABIO : pE));
    }
    // barba
    if (o.barba && !costas) {
      const b = o.barba;
      if (b === 'bigode' || b === 'cavanhaque') P(hx + 1, hy + 3, 4, 1, cB);
      if (b === 'cavanhaque') P(hx + 2, hy + 5, 2, 2, cB);
      if (b === 'rala') { P(hx, hy + 4, 1, 2, cE); P(hx + 5, hy + 4, 1, 2, cE); P(hx + 1, hy + 5, 4, 1, cE); }
      if (b === 'cheia' || b === 'longa') { P(hx, hy + 3, 6, 3, cB); P(hx + 1, hy + 6, 4, 1, cB); P(hx + 2, hy + 4, 2, 1, cE); }
      if (b === 'longa') P(hx + 1, hy + 7, 4, 2, cB);
    }
    // cabelo e coberturas
    if (cob) {
      const [tE, tB] = cob;
      P(hx - 1, hy - 1, 8, 2, tB);
      if (costas) P(hx - 1, hy + 1, 8, 5, tB);
      else { P(hx - 1, hy + 1, 1, est === 'touca' ? 1 : 5, tB); P(hx + 6, hy + 1, 1, est === 'touca' ? 1 : 5, tB); }
      if (est === 'veu') { P(hx - 1, hy + 6, 2, 4, tB); P(hx + 5, hy + 6, 2, 4, tB); }
      if (est === 'coifa' && !costas) P(hx, hy + 6, 6, 1, tE);
      if (est === 'capuz') { P(hx - 2, hy + 5, 10, 2, tB); if (costas) P(hx - 2, hy + 7, 10, 2, tE); }
    } else if (est === 'rapado') P(hx, hy - 1, 6, 1, cE);
    else if (est === 'tonsura') { P(hx - 1, hy, 1, 3, cB); P(hx + 6, hy, 1, 3, cB); if (costas) P(hx, hy + 1, 6, 3, cB); P(hx + 1, hy - 1, 4, 1, pC); }
    else if (est) {
      P(hx, hy - 1, 6, 2, cB);
      if (costas) P(hx, hy + 1, 6, 4, cB);
      else { P(hx, hy + 1, 1, 1, cB); P(hx + 5, hy + 1, 1, 1, cB); }
      if (est === 'franja' && !costas) P(hx + 1, hy + 1, 3, 1, cB);
      if (est === 'cacheado') { P(hx - 1, hy - 2, 8, 2, cB); P(hx - 1, hy, 1, 3, cB); P(hx + 6, hy, 1, 3, cB); }
      if (est === 'longo') { P(hx - 1, hy, 1, 8, cB); P(hx + 6, hy, 1, 8, cB); if (costas) P(hx, hy + 5, 6, 3, cB); }
      if (est === 'tranca') { if (costas) P(hx + 2, hy + 5, 2, 7, cB); else P(hx + 6, hy + 1, 1, 9, cB); }
      if (est === 'coque') P(hx + 2, hy - 3, 2, 2, cB);
      if (est === 'ralo') { P(hx + 1, hy - 1, 1, 1, pB); P(hx + 4, hy - 1, 1, 1, pB); }   // necrótico: falhas no cabelo
    }
    return;
  }

  // ---- de lado (virado para a direita) ----
  const pa = q === 0 ? 0 : q === 1 ? 1 : -1;      // passada
  if (!saia) {
    P(13 + pa, 30, 3, 5, kE); P(16 - pa, 30, 3, 5, kB);
    P(13 + pa, 35, 4, 1, bE); P(16 - pa, 35, 4, 1, bE);
  } else { P(13 + pa, 35, 4, 1, bE); P(16 - pa, 35, 4, 1, bE); }
  const larg = o.largo ? 9 : o.magro ? 6 : fem ? 6 : 7, t0 = 16 - Math.ceil(larg / 2);
  P(t0, 22, larg, 8, rB); P(t0, 29, larg, 1, rE);
  if (barra > 29) for (let y = 30; y <= barra; y++) { const a = saia ? Math.min(2, (y - 29 + 1) >> 1) : 0; P(t0 - a, y, larg + a * 2, 1, y === barra ? rE : rB); }
  if (tipo === 'camisa') P(t0, 28, larg, 1, bE);
  if (tipo === 'tunica' || tipo === 'longa' || tipo === 'vestido') P(t0, 26, larg, 1, rE);
  if (tipo === 'habito') P(t0, 26, larg, 1, '#b8a878');
  if (fem) P(t0 + larg, 24, 1, 2, rB);
  if (o.largo) { P(t0 + larg, 25, 2, 4, pB); P(t0 + larg - 1, 26, 2, 2, pC); }
  if (o.rasgos) P(t0 + 1, 24, 2, 2, o.rasgos[1]);
  // braço: balança no passo; o necrótico estende para a frente
  if (o.bracosFrente) { P(t0 + larg - 2, 24 + (q === 1 ? 1 : 0), 6, 2, rE); P(t0 + larg + 4, 24 + (q === 1 ? 1 : 0), 2 + (o.bracoLongo ?? 0), 2, pB); }
  else { const bx = 15 + (q === 1 ? 1 : q === 2 ? -1 : 0); P(bx, 23, 2, 6, rE); P(bx, 29, 2, 1, pB); }
  // cabeça (olha para a direita)
  const hx = 13 + (o.bracosFrente ? 1 + cv : 0), hy = 16 + cv;
  P(hx, hy, 6, 6, pB);
  P(hx + 4, hy + 2, 1, 1, o.olho ?? OLHO);
  if (o.boca) P(hx + 4, hy + 4, 2, 1, o.boca); else if (fem) P(hx + 5, hy + 4, 1, 1, LABIO);
  if (o.barba) {
    const b = o.barba;
    if (b === 'bigode' || b === 'cavanhaque') P(hx + 3, hy + 3, 3, 1, cB);
    if (b === 'cavanhaque') P(hx + 4, hy + 5, 2, 2, cB);
    if (b === 'rala') P(hx + 2, hy + 4, 4, 2, cE);
    if (b === 'cheia' || b === 'longa') { P(hx + 2, hy + 3, 4, 3, cB); P(hx + 3, hy + 6, 3, 1, cB); }
    if (b === 'longa') P(hx + 3, hy + 7, 3, 2, cB);
  }
  if (cob) {
    const [, tB] = cob;
    P(hx - 1, hy - 1, 8, 2, tB); P(hx - 1, hy + 1, 3, est === 'touca' ? 1 : 5, tB);
    if (est === 'veu') P(hx - 1, hy + 6, 3, 4, tB);
    if (est === 'capuz') P(hx - 1, hy + 5, 5, 2, tB);
  } else if (est === 'rapado') P(hx, hy - 1, 6, 1, cE);
  else if (est === 'tonsura') { P(hx, hy, 2, 3, cB); P(hx + 1, hy - 1, 4, 1, pC); }
  else if (est) {
    P(hx, hy - 1, 6, 2, cB); P(hx, hy + 1, 2, 3, cB);
    if (est === 'franja') P(hx + 4, hy + 1, 2, 1, cB);
    if (est === 'cacheado') { P(hx - 1, hy - 2, 7, 2, cB); P(hx - 1, hy, 2, 4, cB); }
    if (est === 'longo') P(hx - 1, hy + 1, 2, 7, cB);
    if (est === 'tranca') P(hx - 1, hy + 2, 2, 8, cB);
    if (est === 'coque') P(hx - 2, hy, 2, 2, cB);
    if (est === 'ralo') P(hx + 3, hy - 1, 1, 1, pB);
  }
}
