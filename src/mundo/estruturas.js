// =====================================================================
// ESTRUTURAS: prédios, muralhas, mobília e assentamentos inteiros.
// Cada assentamento recebe uma posição, aplaina o terreno embaixo, se
// registra em mundo.lugares e devolve as "entradas" (pontos do lado de
// fora dos portões) para o traçado de estradas ligar tudo.
// =====================================================================
import { CHAO, OBJ, DEF_CHAO } from './tiles.js';

// Objetos de natureza que podem ser removidos ao abrir espaço/estrada
export const NATUREZA = new Set([OBJ.ARVORE, OBJ.PINHEIRO, OBJ.ARVORE_MORTA, OBJ.ARBUSTO, OBJ.ARBUSTO_FRUTOS, OBJ.ROCHA,
  OBJ.PALMEIRA, OBJ.CACTO, OBJ.OLIVEIRA, OBJ.PINHEIRO_NEVE]);

export class Construtor {
  constructor(m, rng) { this.m = m; this.rng = rng; }

  limpar(x, y, w, h) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.m.setObj(i, j, OBJ.NADA);
  }

  preencherChao(x, y, w, h, chao) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.m.setChao(i, j, chao);
  }

  // Deixa a área plana e andável, num nível só (o do centro, ou "nivel"):
  // troca pico, água etc. pelo chão dado e remove objetos. Mantém o chão que
  // já é andável (grama, areia...) se "manter".
  aplainar(x, y, w, h, chao = CHAO.GRAMA, manter = true, nivel = null) {
    const m = this.m;
    const nv = nivel ?? m.getAltura(x + (w >> 1), y + (h >> 1));
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        const d = DEF_CHAO[m.getChao(i, j)];
        if (!manter || d.solido || d.agua || d.lentidao < 0.9) m.setChao(i, j, chao);
        m.setObj(i, j, OBJ.NADA);
        m.setAltura(i, j, nv);
      }
    }
    return nv;
  }

  // Prédio com paredes, portas, piso e telhado. Retorna o registro do prédio.
  // portas: [{ lado: 'n'|'s'|'l'|'o', pos?: deslocamento ao longo do lado, aberta? }]
  predio(x, y, w, h, op) {
    const m = this.m;
    const parede = op.parede ?? OBJ.PAREDE_MADEIRA;
    this.limpar(x - 1, y - 1, w + 2, h + 2);
    this.preencherChao(x, y, w, h, op.piso ?? CHAO.PISO_MADEIRA);
    for (let i = x; i < x + w; i++) { m.setObj(i, y, parede); m.setObj(i, y + h - 1, parede); }
    for (let j = y; j < y + h; j++) { m.setObj(x, j, parede); m.setObj(x + w - 1, j, parede); }

    const id = m.predios.length;
    const registro = {
      id, x, y, w, h,
      interior: { x: x + 1, y: y + 1, w: w - 2, h: h - 2 },
      telhado: op.telhado ?? 'telhado_palha',
      tipo: op.tipo ?? 'casa',
      nome: op.nome ?? null,
      alfaTelhado: 1,
      portas: [],
    };
    m.predios.push(registro);
    for (let j = y + 1; j < y + h - 1; j++)
      for (let i = x + 1; i < x + w - 1; i++) m.setTeto(i, j, id + 1);

    for (const p of op.portas ?? [{ lado: 's' }]) {
      let px, py, fx = 0, fy = 0;
      if (p.lado === 's') { px = x + (p.pos ?? (w >> 1)); py = y + h - 1; fy = 1; }
      if (p.lado === 'n') { px = x + (p.pos ?? (w >> 1)); py = y; fy = -1; }
      if (p.lado === 'l') { px = x + w - 1; py = y + (p.pos ?? (h >> 1)); fx = 1; }
      if (p.lado === 'o') { px = x; py = y + (p.pos ?? (h >> 1)); fx = -1; }
      m.setObj(px, py, p.aberta ? OBJ.PORTA_ABERTA : OBJ.PORTA_FECHADA);
      m.setChao(px, py, op.piso ?? CHAO.PISO_MADEIRA);
      m.setTeto(px, py, id + 1);
      const fora = m.getChao(px + fx, py + fy);
      if (fora !== CHAO.ESTRADA && fora !== CHAO.CALCAMENTO) m.setChao(px + fx, py + fy, op.soleira ?? CHAO.TERRA);
      m.setObj(px + fx, py + fy, OBJ.NADA);
      registro.portas.push({ tx: px, ty: py, fora: { tx: px + fx, ty: py + fy } });
    }

    if (['capela', 'igreja'].includes(registro.tipo)) {
      m.lugares.push({ nome: registro.nome ?? 'Capela', tipo: registro.tipo, x, y, w, h, predio: id });
    }
    if (op.ruina) this.arruinar(registro, op.ruina);
    return registro;
  }

  // Deixa o prédio em ruína: sem telhado (se "forte"), paredes caídas,
  // porta arrancada, chão de terra e mato. Os contêineres vêm depois.
  arruinar(p, intensidade = 1) {
    const m = this.m, rng = this.rng;
    if (intensidade >= 1) p.telhado = null;
    p.tipo = 'ruina';
    const { x, y, w, h } = p;
    for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) {
      const borda = i === x || j === y || i === x + w - 1 || j === y + h - 1;
      const canto = (i === x || i === x + w - 1) && (j === y || j === y + h - 1);
      const o = m.getObj(i, j);
      if (borda && !canto && o !== OBJ.PORTA_FECHADA && o !== OBJ.PORTA_ABERTA && rng.chance(0.28 * intensidade)) {
        m.setObj(i, j, rng.chance(0.4) ? OBJ.ENTULHO : OBJ.NADA);
      }
      if (!borda && rng.chance(0.35)) m.setChao(i, j, CHAO.TERRA);
    }
    for (const d of p.portas) m.setObj(d.tx, d.ty, rng.chance(0.6) ? OBJ.NADA : OBJ.PORTA_ABERTA);
  }

  // Muralha retangular com portões. Retorna a lista de portões com o ponto de fora.
  muralha(x, y, w, h, portoes, espessura = 1, tipo = OBJ.MURALHA) {
    const m = this.m;
    for (let e = 0; e < espessura; e++) {
      for (let i = x + e; i < x + w - e; i++) { m.setObj(i, y + e, tipo); m.setObj(i, y + h - 1 - e, tipo); }
      for (let j = y + e; j < y + h - e; j++) { m.setObj(x + e, j, tipo); m.setObj(x + w - 1 - e, j, tipo); }
    }
    const saidas = [];
    for (const p of portoes) {
      const larg = p.largura ?? 3;
      for (let k = 0; k < larg; k++) {
        for (let e = 0; e < espessura; e++) {
          let tx, ty;
          if (p.lado === 's') { tx = x + p.pos + k; ty = y + h - 1 - e; }
          if (p.lado === 'n') { tx = x + p.pos + k; ty = y + e; }
          if (p.lado === 'o') { tx = x + e; ty = y + p.pos + k; }
          if (p.lado === 'l') { tx = x + w - 1 - e; ty = y + p.pos + k; }
          m.setObj(tx, ty, OBJ.NADA);
          m.setChao(tx, ty, CHAO.CALCAMENTO);
        }
      }
      const meio = p.pos + (larg >> 1);
      const fora = { s: [x + meio, y + h + 1], n: [x + meio, y - 2], o: [x - 2, y + meio], l: [x + w + 1, y + meio] }[p.lado];
      saidas.push({ lado: p.lado, tx: fora[0], ty: fora[1] });
    }
    return saidas;
  }

  cerca(x, y, w, h, aberturas = []) {
    const m = this.m;
    const aberto = (i, j) => aberturas.some((a) => a.x === i && a.y === j);
    for (let i = x; i < x + w; i++) {
      if (!aberto(i, y)) m.setObj(i, y, OBJ.CERCA);
      if (!aberto(i, y + h - 1)) m.setObj(i, y + h - 1, OBJ.CERCA);
    }
    for (let j = y; j < y + h; j++) {
      if (!aberto(x, j)) m.setObj(x, j, OBJ.CERCA);
      if (!aberto(x + w - 1, j)) m.setObj(x + w - 1, j, OBJ.CERCA);
    }
  }

  // Campo cultivado cercado, com fileiras de trigo e terra arada
  campo(x, y, w, h) {
    this.aplainar(x, y, w, h);
    for (let j = y + 1; j < y + h - 1; j++)
      for (let i = x + 1; i < x + w - 1; i++)
        this.m.setChao(i, j, ((j - y) >> 1) % 3 === 0 ? CHAO.CAMPO_ARADO : CHAO.TRIGO);
    const ax = x + (w >> 1);
    this.cerca(x, y, w, h, [{ x: ax, y: y + h - 1 }, { x: ax + 1, y: y + h - 1 }]);
  }
}

// ---------------------------------------------------------------------
// Mobília
// ---------------------------------------------------------------------
export function mobiliarIgreja(g, p) {
  const m = g.m;
  const { x: ix, y: iy, w: iw, h: ih } = p.interior;
  const porta = (tx, ty) => p.portas.some((d) => Math.abs(d.tx - tx) + Math.abs(d.ty - ty) <= 1);
  const portaNorte = p.portas[0].ty === p.y;
  const ay = portaNorte ? iy + ih - 1 : iy;
  const ax = ix + (iw >> 1) - 1;
  m.setObj(ax, ay, OBJ.ALTAR); m.setObj(ax + 1, ay, OBJ.OCUPADO);
  if (ax - 1 >= ix) m.setObj(ax - 1, ay, OBJ.VELA);
  if (ax + 2 < ix + iw) m.setObj(ax + 2, ay, OBJ.VELA);
  const passo = portaNorte ? -2 : 2;
  for (let j = ay + passo; portaNorte ? j > iy : j < iy + ih - 1; j += passo) {
    if (iw >= 6) {
      if (!porta(ix, j)) { m.setObj(ix, j, OBJ.BANCO); m.setObj(ix + 1, j, OBJ.OCUPADO); }
      if (!porta(ix + iw - 2, j)) { m.setObj(ix + iw - 2, j, OBJ.BANCO); m.setObj(ix + iw - 1, j, OBJ.OCUPADO); }
    } else if (iw >= 4) {
      // capela estreita: bancos de um lado só, o corredor fica do outro
      if (!porta(ix, j) && !porta(ix + 1, j)) { m.setObj(ix, j, OBJ.BANCO); m.setObj(ix + 1, j, OBJ.OCUPADO); }
    } else if (!porta(ix, j)) m.setObj(ix, j, OBJ.BANCO);
  }
}

export function mobiliarCasa(g, p, extras = []) {
  const m = g.m, rng = g.rng;
  const { x: ix, y: iy, w: iw, h: ih } = p.interior;
  const perto = (tx, ty) => p.portas.some((d) => Math.abs(d.tx - tx) + Math.abs(d.ty - ty) <= 1);
  const livre = (tx, ty) => tx >= ix && ty >= iy && tx < ix + iw && ty < iy + ih && !m.getObj(tx, ty) && !perto(tx, ty);
  const por = (o, tx, ty) => { if (livre(tx, ty)) { m.setObj(tx, ty, o); return true; } return false; };
  const cx = rng.chance(0.5) ? ix : ix + iw - 1;
  if (livre(cx, iy) && livre(cx, iy + 1)) { m.setObj(cx, iy + 1, OBJ.CAMA); m.setObj(cx, iy, OBJ.OCUPADO); }
  por(OBJ.LAREIRA, cx === ix ? ix + iw - 1 : ix, iy);
  const mx = ix + (iw >> 1), my = iy + (ih >> 1);
  if (por(OBJ.MESA, mx, my)) por(OBJ.CADEIRA, mx - 1, my);
  const cantos = [[ix, iy + ih - 1], [ix + iw - 1, iy + ih - 1], [ix + iw - 1, iy + 1], [ix, iy + 1]];
  const itens = [OBJ.BAU, rng.chance(0.5) ? OBJ.BARRIL : OBJ.CAIXOTE, OBJ.ARMARIO, ...extras];
  for (const o of itens) for (const [tx, ty] of cantos) if (por(o, tx, ty)) break;
}

// ---------------------------------------------------------------------
// Assentamentos. Todos devolvem { entradas: [{tx,ty}], centro: {tx,ty} }
// ---------------------------------------------------------------------

// Capela solta (beira de estrada, ermida no planalto...)
export function construirCapela(g, x, y, nome, tipo = 'capela') {
  g.aplainar(x - 2, y - 2, 10, 13);
  const p = g.predio(x, y, 6, 8, {
    piso: CHAO.PISO_PEDRA, parede: OBJ.PAREDE_PEDRA, telhado: 'telhado_igreja',
    portas: [{ lado: 's' }], tipo, nome,
  });
  mobiliarIgreja(g, p);
  // pequeno cemitério
  for (let i = 0; i < 3; i++) g.m.setObj(x + i * 2, y + 10, OBJ.TUMULO);
  return { entradas: [p.portas[0].fora], centro: { tx: x + 3, ty: y + 4 } };
}

// Aldeia: praça com poço, casas em anel, capela e campos.
// ladosCampos: quais lados recebem campos (0 = oeste, 1 = leste, 2 = norte)
export function construirAldeia(g, cx, cy, nome, { capela = null, ladosCampos = [0, 1], telhado = 'telhado_palha' } = {}) {
  const m = g.m, rng = g.rng;
  const W = 44, H = 38, x0 = cx - (W >> 1), y0 = cy - (H >> 1);
  m.lugares.push({ nome, tipo: 'aldeia', x: x0, y: y0, w: W, h: H });
  g.aplainar(x0, y0, W, H);
  g.preencherChao(cx - 3, cy - 3, 7, 7, CHAO.TERRA);
  m.setObj(cx, cy, OBJ.POCO);
  // casas: fileira de cima (porta ao sul) e de baixo (porta ao norte), com rua no meio
  const casas = [];
  for (let i = 0; i < 4; i++) casas.push([x0 + 3 + i * 9 + rng.int(0, 1), cy - 12 + rng.int(0, 1), rng.int(6, 7), 6, 's']);
  for (let i = 0; i < 4; i++) if (i !== 2) casas.push([x0 + 3 + i * 9 + rng.int(0, 1), cy + 6 + rng.int(0, 1), rng.int(6, 7), 6, 'n']);
  for (const [x, y, w, h, lado] of casas) {
    const casa = g.predio(x, y, w, h, { portas: [{ lado }], telhado, tipo: 'casa' });
    mobiliarCasa(g, casa);
    if (rng.chance(0.5)) m.setObj(x + w, y + 2, OBJ.LENHA);
  }
  // capela no lugar da 3ª casa de baixo
  const cpx = x0 + 3 + 2 * 9, cpy = cy + 6;
  const p = g.predio(cpx, cpy, 6, 9, {
    piso: CHAO.PISO_PEDRA, parede: OBJ.PAREDE_PEDRA, telhado: 'telhado_igreja',
    portas: [{ lado: 'n' }], tipo: 'capela', nome: capela ?? `Capela de ${nome.replace(/^Aldeia (de |do |da )?/, '')}`,
  });
  mobiliarIgreja(g, p);
  for (let i = 0; i < 3; i++) m.setObj(cpx + i * 2, cpy + 11, OBJ.TUMULO);
  m.setObj(cx - 5, cy + 2, OBJ.TRONCO); m.setObj(cx - 4, cy + 2, OBJ.OCUPADO);
  // campos fora da aldeia
  const lados = [[x0 - 16, cy - 8], [x0 + W + 2, cy - 8], [cx - 7, y0 - 15]];
  for (const k of ladosCampos) g.campo(lados[k][0], lados[k][1], 14, 13);
  return { entradas: [{ tx: cx + 3, ty: cy + 2 }], centro: { tx: cx, ty: cy + 2 } };
}

export function construirFazenda(g, x, y, nome) {
  const m = g.m;
  const W = 34, H = 30;
  m.lugares.push({ nome, tipo: 'fazenda', x, y, w: W, h: H });
  g.aplainar(x, y, W, H);
  g.campo(x + 1, y + 13, 24, 16);
  const casa = g.predio(x + 4, y + 3, 8, 7, { portas: [{ lado: 'l' }], telhado: 'telhado_palha', tipo: 'casa' });
  mobiliarCasa(g, casa, [OBJ.BARRIL, OBJ.PRATELEIRA]);
  const cel = g.predio(x + 16, y + 2, 10, 9, { portas: [{ lado: 's', aberta: true }], telhado: 'telhado_palha', tipo: 'celeiro' });
  for (let i = 0; i < 4; i++) m.setObj(cel.interior.x + 1 + i * 2, cel.interior.y + 1, OBJ.FENO);
  for (let i = 0; i < 3; i++) m.setObj(cel.interior.x, cel.interior.y + 3 + i, i === 1 ? OBJ.BARRIL : OBJ.CAIXOTE);
  m.setObj(x + 28, y + 18, OBJ.FENO); m.setObj(x + 29, y + 20, OBJ.FENO);
  return { entradas: [{ tx: x + 14, ty: y + 11 }], centro: { tx: x + 14, ty: y + 11 } };
}

export function construirMosteiro(g, x, y, nome) {
  const m = g.m;
  const W = 30, H = 30;
  m.lugares.push({ nome, tipo: 'mosteiro', x, y, w: W, h: H });
  g.aplainar(x - 2, y - 2, W + 4, H + 4, CHAO.GRAMA, false);
  const saidas = g.muralha(x, y, W, H, [{ lado: 's', pos: 19, largura: 3 }], 1, OBJ.PAREDE_PEDRA);
  g.preencherChao(x + 14, y + 13, 12, 10, CHAO.CALCAMENTO);
  m.setObj(x + 20, y + 18, OBJ.POCO);
  const igreja = g.predio(x + 3, y + 3, 9, 15, {
    piso: CHAO.PISO_PEDRA, parede: OBJ.PAREDE_PEDRA, telhado: 'telhado_igreja',
    portas: [{ lado: 's' }, { lado: 'l', pos: 10 }], tipo: 'igreja', nome: `Igreja do ${nome.replace(/^Mosteiro/, 'Mosteiro')}`,
  });
  mobiliarIgreja(g, igreja);
  const dorm = g.predio(x + 14, y + 3, 13, 8, {
    piso: CHAO.PISO_PEDRA, parede: OBJ.PAREDE_PEDRA, telhado: 'telhado_ardosia', portas: [{ lado: 's' }], tipo: 'dormitorio', nome: 'Dormitório',
  });
  for (let i = 0; i < 5; i++) { m.setObj(dorm.interior.x + i * 2, dorm.interior.y + 1, OBJ.CAMA); m.setObj(dorm.interior.x + i * 2, dorm.interior.y, OBJ.OCUPADO); }
  for (let i = 0; i < 3; i++) m.setObj(dorm.interior.x + i * 2, dorm.interior.y + 5, OBJ.ESTANTE);
  m.setObj(dorm.interior.x + 10, dorm.interior.y + 5, OBJ.BAU);
  m.setObj(x + 20, y + 15, OBJ.ESTATUA);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) m.setObj(x + 3 + i * 2, y + 21 + j * 3, OBJ.TUMULO);
  return { entradas: saidas, centro: { tx: x + 15, ty: y + 15 } };
}

export function construirCastelo(g, x, y, nome) {
  const m = g.m;
  const W = 32, H = 34;
  m.lugares.push({ nome, tipo: 'castelo', x, y, w: W, h: H });
  g.aplainar(x - 3, y - 3, W + 6, H + 6, CHAO.ROCHA);
  g.preencherChao(x, y, W, H, CHAO.CALCAMENTO);
  const saidas = g.muralha(x, y, W, H, [{ lado: 's', pos: (W >> 1) - 1, largura: 3 }], 2, OBJ.MURALHA);
  for (const [tx, ty] of [[x, y], [x + W - 4, y], [x, y + H - 4], [x + W - 4, y + H - 4]])
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) m.setObj(tx + i, ty + j, OBJ.MURALHA);
  const torre = g.predio(x + 9, y + 5, 14, 11, {
    piso: CHAO.PISO_PEDRA, parede: OBJ.PAREDE_PEDRA, telhado: 'telhado_ardosia', portas: [{ lado: 's' }], tipo: 'torre', nome: 'Torre de Menagem',
  });
  { const { x: ix, y: iy, w: iw } = torre.interior;
    for (let i = 0; i < iw; i += 3) m.setObj(ix + i, iy, OBJ.SUPORTE_ARMAS);
    m.setObj(ix + 1, iy + 2, OBJ.BANDEIRA); m.setObj(ix + iw - 2, iy + 2, OBJ.BANDEIRA);
    m.setObj(ix + 5, iy + 4, OBJ.MESA); m.setObj(ix + 6, iy + 4, OBJ.MESA);
    m.setObj(ix + 4, iy + 4, OBJ.CADEIRA); m.setObj(ix + 7, iy + 4, OBJ.CADEIRA);
    m.setObj(ix, iy + 7, OBJ.BAU); m.setObj(ix + iw - 1, iy + 7, OBJ.BAU);
    m.setObj(ix + 3, iy + 2, OBJ.PILAR); m.setObj(ix + iw - 4, iy + 2, OBJ.PILAR); }
  const quartel = g.predio(x + 4, y + 19, 9, 7, { piso: CHAO.PISO_MADEIRA, parede: OBJ.PAREDE_PEDRA, telhado: 'telhado_telha', portas: [{ lado: 'l' }], tipo: 'quartel', nome: 'Quartel' });
  for (let i = 0; i < 3; i++) { m.setObj(quartel.interior.x + i * 2, quartel.interior.y + 1, OBJ.CAMA); m.setObj(quartel.interior.x + i * 2, quartel.interior.y, OBJ.OCUPADO); }
  m.setObj(quartel.interior.x, quartel.interior.y + 4, OBJ.SUPORTE_ARMAS);
  m.setObj(quartel.interior.x + 2, quartel.interior.y + 4, OBJ.BAU);
  const estab = g.predio(x + 20, y + 19, 8, 7, { piso: CHAO.TERRA, parede: OBJ.PAREDE_MADEIRA, telhado: 'telhado_palha', portas: [{ lado: 'o', aberta: true }], tipo: 'estabulo', nome: 'Estábulo' });
  for (let j = 0; j < 5; j += 2) m.setObj(estab.interior.x + 5, estab.interior.y + j, OBJ.FENO);
  m.setObj(x + 6, y + 17, OBJ.BIGORNA); m.setObj(x + 8, y + 17, OBJ.CAIXOTE);
  m.setObj(x + 14, y + 28, OBJ.BANDEIRA); m.setObj(x + 18, y + 28, OBJ.BANDEIRA);
  return { entradas: saidas, centro: { tx: x + 16, ty: y + 17 } };
}

// Torre de vigia isolada
export function construirTorre(g, x, y, nome, nivel = null) {
  const m = g.m;
  m.lugares.push({ nome, tipo: 'torre', x: x - 3, y: y - 3, w: 13, h: 13 });
  g.aplainar(x - 3, y - 3, 13, 14, CHAO.TERRA, true, nivel);
  const t = g.predio(x, y, 7, 7, { piso: CHAO.PISO_PEDRA, parede: OBJ.PAREDE_PEDRA, telhado: 'telhado_ardosia', portas: [{ lado: 's' }], tipo: 'torre', nome });
  m.setObj(t.interior.x, t.interior.y, OBJ.SUPORTE_ARMAS);
  m.setObj(t.interior.x + 4, t.interior.y, OBJ.BAU);
  m.setObj(t.interior.x + 4, t.interior.y + 3, OBJ.BARRIL);
  m.setObj(x - 2, y + 7, OBJ.BANDEIRA);
  return { entradas: [t.portas[0].fora], centro: { tx: x + 3, ty: y + 3 } };
}

// Cidade murada (a que não caiu): ruas em cruz, praça do mercado, igreja
export function construirCidade(g, x, y, nome) {
  const m = g.m, rng = g.rng;
  const W = 52, H = 52;
  m.lugares.push({ nome, tipo: 'cidade', x, y, w: W, h: H });
  g.aplainar(x - 3, y - 3, W + 6, H + 6, CHAO.TERRA, false);
  g.preencherChao(x, y + 24, W, 4, CHAO.CALCAMENTO);
  g.preencherChao(x + 24, y, 4, H, CHAO.CALCAMENTO);
  g.preencherChao(x + 18, y + 18, 16, 16, CHAO.CALCAMENTO);
  const saidas = g.muralha(x, y, W, H, [
    { lado: 's', pos: 24, largura: 4 }, { lado: 'o', pos: 24, largura: 4 },
    { lado: 'n', pos: 24, largura: 4 }, { lado: 'l', pos: 24, largura: 4 },
  ], 2, OBJ.MURALHA);
  m.setObj(x + 26, y + 26, OBJ.FONTE); m.setObj(x + 25, y + 26, OBJ.OCUPADO);
  for (let i = 0; i < 5; i++) { m.setObj(x + 19 + i * 3, y + 19, OBJ.BARRACA); m.setObj(x + 19 + i * 3, y + 32, OBJ.BARRACA); }
  // ferraria aberta ao público (forja da aba Ofícios)
  for (const [bx, by] of [[x + 34, y + 25], [x + 34, y + 27], [x + 16, y + 25]]) if (!m.getObj(bx, by)) { m.setObj(bx, by, OBJ.BIGORNA); break; }
  for (let i = 0; i < 4; i++) m.setObj(x + 20 + i * 3, y + 20, i % 2 ? OBJ.BARRIL : OBJ.CAIXOTE);
  const quadras = [[x + 3, y + 3], [x + 31, y + 3], [x + 3, y + 31], [x + 31, y + 31]];
  for (const [qx, qy] of quadras) {
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 3; i++) {
        if (qx === x + 31 && qy === y + 3 && j === 0 && i < 2) continue; // espaço da igreja
        const casa = g.predio(qx + i * 6, qy + j * 9, rng.int(5, 6), rng.int(5, 6), { portas: [{ lado: j === 0 ? 's' : 'n' }], telhado: 'telhado_telha', tipo: 'casa_cidade' });
        mobiliarCasa(g, casa);
      }
    }
  }
  const igreja = g.predio(x + 31, y + 3, 11, 9, {
    piso: CHAO.PISO_PEDRA, parede: OBJ.PAREDE_PEDRA, telhado: 'telhado_igreja', portas: [{ lado: 's' }], tipo: 'igreja', nome: `Igreja de ${nome.replace(/^Burgo de /, '')}`,
  });
  mobiliarIgreja(g, igreja);
  return { entradas: saidas, centro: { tx: x + 26, ty: y + 26 } };
}

// Vila murada de fronteira: paliçada de madeira, casas e capela
export function construirVilaMurada(g, x, y, nome) {
  const m = g.m;
  const W = 34, H = 28;
  m.lugares.push({ nome, tipo: 'vila', x, y, w: W, h: H });
  g.aplainar(x - 3, y - 3, W + 6, H + 6, CHAO.TERRA, false);
  const saidas = g.muralha(x, y, W, H, [{ lado: 'n', pos: 15, largura: 3 }, { lado: 'l', pos: 12, largura: 3 }], 1, OBJ.PAREDE_MADEIRA);
  g.preencherChao(x + 1, y + 12, W - 2, 3, CHAO.ESTRADA);
  g.preencherChao(x + 15, y + 1, 3, 12, CHAO.ESTRADA);
  const casas = [[x + 3, y + 3, 's'], [x + 21, y + 3, 's'], [x + 3, y + 17, 'n'], [x + 12, y + 17, 'n']];
  for (const [cx, cy, lado] of casas) mobiliarCasa(g, g.predio(cx, cy, 7, 6, { portas: [{ lado }], telhado: 'telhado_telha', tipo: 'casa' }));
  const p = g.predio(x + 22, y + 16, 7, 9, { piso: CHAO.PISO_PEDRA, parede: OBJ.PAREDE_PEDRA, telhado: 'telhado_igreja', portas: [{ lado: 'n' }], tipo: 'capela', nome: `Capela de ${nome.replace(/^Vila (de |do |da )?/, '')}` });
  mobiliarIgreja(g, p);
  return { entradas: saidas, centro: { tx: x + 16, ty: y + 13 } };
}

// Oásis no deserto: lagoa, palmeiras e casas de adobe
export function construirOasis(g, cx, cy, nome) {
  const m = g.m, rng = g.rng;
  const R = 22;
  m.lugares.push({ nome, tipo: 'oasis', x: cx - R, y: cy - R, w: R * 2, h: R * 2 });
  const nv = m.getAltura(cx, cy);
  for (let j = -R; j <= R; j++) {
    for (let i = -R; i <= R; i++) {
      const d = Math.hypot(i, j * 1.2);
      if (d > R) continue;
      const tx = cx + i, ty = cy + j;
      m.setObj(tx, ty, OBJ.NADA);
      m.setAltura(tx, ty, nv);
      if (d < 4.5) m.setChao(tx, ty, CHAO.AGUA_FUNDA);
      else if (d < 6.5) m.setChao(tx, ty, CHAO.AGUA);
      else if (d < 9) { m.setChao(tx, ty, CHAO.GRAMA); if (rng.chance(0.25)) m.setObj(tx, ty, OBJ.PALMEIRA); }
      else if (d < 12) m.setChao(tx, ty, rng.chance(0.5) ? CHAO.GRAMA : CHAO.PRAIA);
      else m.setChao(tx, ty, CHAO.PRAIA);
    }
  }
  const casas = [[cx - 18, cy - 15, 's'], [cx - 6, cy - 19, 's'], [cx + 8, cy - 16, 's'], [cx - 18, cy + 9, 'n'], [cx + 9, cy + 10, 'n']];
  for (const [x, y, lado] of casas) {
    const c = g.predio(x, y, 7, 6, { piso: CHAO.PRAIA, parede: OBJ.PAREDE_PEDRA, telhado: 'telhado_adobe', portas: [{ lado }], tipo: 'casa', soleira: CHAO.PRAIA });
    mobiliarCasa(g, c, [OBJ.BARRIL]);
  }
  for (let i = 0; i < 3; i++) m.setObj(cx - 4 + i * 3, cy + 13, OBJ.BARRACA);
  const p = g.predio(cx - 4, cy + 15, 7, 7, { piso: CHAO.PISO_PEDRA, parede: OBJ.PAREDE_PEDRA, telhado: 'telhado_adobe', portas: [{ lado: 'n' }], tipo: 'capela', nome: `Capela do ${nome.replace(/^Oásis (de |do |da |das |dos )?/, 'Oásis ')}` });
  mobiliarIgreja(g, p);
  return { entradas: [{ tx: cx, ty: cy - 10 }, { tx: cx - 12, ty: cy }], centro: { tx: cx, ty: cy - 8 } };
}

// ---------------------------------------------------------------------
// LUGARES ABANDONADOS (para saquear)
// ---------------------------------------------------------------------

// Aldeia abandonada: casas em ruína ou largadas de porta aberta, entulho,
// mato crescendo, capela de pé (refúgio sagrado). Lugar tipo 'ruina'.
export function construirAldeiaAbandonada(g, cx, cy, nome, { telhado = 'telhado_palha', piso = CHAO.PISO_MADEIRA, chao = CHAO.GRAMA } = {}) {
  const m = g.m, rng = g.rng;
  const W = 44, H = 38, x0 = cx - (W >> 1), y0 = cy - (H >> 1);
  m.lugares.push({ nome, tipo: 'ruina', x: x0, y: y0, w: W, h: H });
  g.aplainar(x0, y0, W, H, chao);
  g.preencherChao(cx - 3, cy - 3, 7, 7, CHAO.TERRA);
  m.setObj(cx, cy, OBJ.POCO);
  const casas = [];
  for (let i = 0; i < 4; i++) casas.push([x0 + 3 + i * 9 + rng.int(0, 1), cy - 12 + rng.int(0, 1), rng.int(6, 7), 6, 's']);
  for (let i = 0; i < 4; i++) if (i !== 2) casas.push([x0 + 3 + i * 9 + rng.int(0, 1), cy + 6 + rng.int(0, 1), rng.int(6, 7), 6, 'n']);
  for (const [x, y, w, h, lado] of casas) {
    const ruina = rng.chance(0.55) ? 1 : 0.4;
    const casa = g.predio(x, y, w, h, { portas: [{ lado }], telhado, piso, tipo: 'casa', ruina, soleira: chao === CHAO.GRAMA ? CHAO.TERRA : chao });
    mobiliarCasa(g, casa, rng.chance(0.5) ? [OBJ.CAIXOTE] : []);
    if (ruina >= 1) for (let k = 0; k < 2; k++) {
      const tx = x + 1 + rng.int(0, w - 3), ty = y + 1 + rng.int(0, h - 3);
      if (!m.getObj(tx, ty)) m.setObj(tx, ty, rng.chance(0.5) ? OBJ.ARBUSTO : OBJ.ENTULHO);
    }
  }
  const cpx = x0 + 3 + 2 * 9, cpy = cy + 6;
  const p = g.predio(cpx, cpy, 6, 9, { piso: CHAO.PISO_PEDRA, parede: OBJ.PAREDE_PEDRA, telhado: 'telhado_igreja', portas: [{ lado: 'n' }], tipo: 'capela', nome: `Capela de ${nome.replace(/^(Aldeia|Arraial|Povoado|Vila) (de |do |da |das |dos )?/, '')}` });
  mobiliarIgreja(g, p);
  // carroças viradas, entulho e árvores mortas pelas ruas
  for (let k = 0; k < 10; k++) {
    const tx = x0 + rng.int(1, W - 2), ty = y0 + rng.int(1, H - 2);
    if (!m.getObj(tx, ty) && !m.getTeto(tx, ty)) m.setObj(tx, ty, rng.escolher([OBJ.ENTULHO, OBJ.ENTULHO, OBJ.CAIXOTE, OBJ.BARRIL, OBJ.ARVORE_MORTA, OBJ.TRONCO]));
  }
  return { entradas: [{ tx: cx + 3, ty: cy + 2 }], centro: { tx: cx, ty: cy + 2 }, saqueChao: 9 };
}

// Cidade caída: muralha rompida, casas arrasadas, barricadas na praça,
// a igreja ainda de pé. Lugar tipo 'cidade_caida'. Muito saque.
export function construirCidadeCaida(g, x, y, nome) {
  const m = g.m, rng = g.rng;
  const W = 44, H = 44;
  m.lugares.push({ nome, tipo: 'cidade_caida', x, y, w: W, h: H });
  g.aplainar(x - 3, y - 3, W + 6, H + 6, CHAO.TERRA, false);
  g.preencherChao(x, y + 20, W, 4, CHAO.CALCAMENTO);
  g.preencherChao(x + 20, y, 4, H, CHAO.CALCAMENTO);
  g.preencherChao(x + 15, y + 15, 14, 14, CHAO.CALCAMENTO);
  const saidas = g.muralha(x, y, W, H, [{ lado: 's', pos: 20, largura: 4 }, { lado: 'o', pos: 20, largura: 4 }, { lado: 'n', pos: 20, largura: 4 }, { lado: 'l', pos: 20, largura: 4 }], 2, OBJ.MURALHA);
  // brechas na muralha
  for (let k = 0; k < 7; k++) {
    const lado = rng.int(0, 3), pos = rng.int(4, W - 8), larg = rng.int(2, 4);
    for (let i = 0; i < larg; i++) for (let e = 0; e < 2; e++) {
      const [tx, ty] = [[x + pos + i, y + e], [x + pos + i, y + H - 1 - e], [x + e, y + pos + i], [x + W - 1 - e, y + pos + i]][lado];
      m.setObj(tx, ty, rng.chance(0.5) ? OBJ.ENTULHO : OBJ.NADA);
    }
  }
  m.setObj(x + 22, y + 22, OBJ.FONTE); m.setObj(x + 21, y + 22, OBJ.OCUPADO);
  // barricadas na praça
  for (let k = 0; k < 14; k++) {
    const tx = x + 15 + rng.int(0, 13), ty = y + 15 + rng.int(0, 13);
    if (!m.getObj(tx, ty)) m.setObj(tx, ty, rng.escolher([OBJ.CAIXOTE, OBJ.BARRIL, OBJ.ENTULHO, OBJ.ENTULHO, OBJ.TRONCO]));
  }
  const quadras = [[x + 3, y + 3], [x + 26, y + 3], [x + 3, y + 26], [x + 26, y + 26]];
  for (const [qx, qy] of quadras) {
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      if (qx === x + 26 && qy === y + 3 && j === 0) continue; // igreja
      const casa = g.predio(qx + i * 8, qy + j * 8, rng.int(6, 7), rng.int(5, 6), { portas: [{ lado: j === 0 ? 's' : 'n' }], telhado: 'telhado_telha', tipo: 'casa_cidade', ruina: rng.chance(0.7) ? 1 : 0.5 });
      mobiliarCasa(g, casa, [rng.escolher([OBJ.CAIXOTE, OBJ.BARRIL, OBJ.PRATELEIRA])]);
    }
  }
  const igreja = g.predio(x + 26, y + 3, 14, 7, { piso: CHAO.PISO_PEDRA, parede: OBJ.PAREDE_PEDRA, telhado: 'telhado_igreja', portas: [{ lado: 's' }], tipo: 'igreja', nome: `Igreja de ${nome.replace(/^(Cidade|Burgo) (de |do |da )?/, '')}` });
  mobiliarIgreja(g, igreja);
  m.setObj(igreja.interior.x, igreja.interior.y, OBJ.ESTANTE);
  // quartel da guarda, com o arsenal saqueado pela metade
  const q = g.predio(x + 3, y + 30, 9, 6, { piso: CHAO.PISO_MADEIRA, parede: OBJ.PAREDE_PEDRA, telhado: 'telhado_ardosia', portas: [{ lado: 'n' }], tipo: 'quartel', nome: 'Quartel da guarda', ruina: 0.5 });
  m.setObj(q.interior.x, q.interior.y + 3, OBJ.SUPORTE_ARMAS); m.setObj(q.interior.x + 6, q.interior.y + 3, OBJ.SUPORTE_ARMAS);
  m.setObj(q.interior.x + 3, q.interior.y + 3, OBJ.BAU);
  return { entradas: saidas, centro: { tx: x + 22, ty: y + 24 }, saqueChao: 16 };
}
