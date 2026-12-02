// =====================================================================
// GERADOR DO MUNDO — Necrotic Crusade: Cruciata Mortuorum
// 512 x 288 tiles, planejado por regiões (como no mapa de referência),
// com contornos orgânicos dados por ruído:
//
//   norte ........ Montes Brancos (terraços nevados, picos de rocha)
//   noroeste ..... vale do Castelo de Roca Negra
//   oeste ........ Desfiladeiro Rubro (mesas de rocha vermelha, rio no fundo)
//   centro-oeste . Planalto de São Jorge (cercado de paredões)
//   centro ....... Lago de Prata e o Burgo de Santa Cruz (cidade murada)
//   nordeste ..... Pinhal do Norte e Colinas do Leste
//   leste ........ Costa das Gaivotas e o Mar Oriental (ilhas)
//   sudeste ...... Mar de Areia (deserto) e um oásis
//   sudoeste ..... Floresta Negra, Castelo de Valdemonte, Pântano dos Afogados
//   sul .......... Bosque dos Enforcados e a vila murada de fronteira
//
// ALTURA: cada tile recebe um nível de 0 a 4. Paredões entre níveis só
// se atravessam por rampas (criadas pelas estradas). Rios descem de nível
// formando cascatas. Ver mundo/relevo.js.
// =====================================================================
import { CONFIG } from '../config.js';
import { criarRNG, criarRuido, limitar } from '../util.js';
import { CHAO, OBJ, DEF_CHAO } from './tiles.js';
import { Mundo } from './mundo.js';
import {
  Construtor, construirAldeia, construirFazenda, construirMosteiro, construirCastelo,
  construirCidade, construirTorre, construirCapela, construirVilaMurada, construirOasis,
  construirAldeiaAbandonada, construirCidadeCaida,
} from './estruturas.js';
import { itemSolto } from '../jogo/saque.js';
import { ligar } from './estradas.js';
import { calcularRelevo } from './relevo.js';

// Biomas (índice na camada mundo.bioma)
const B = {
  PLANICIE: 0, MONTANHA: 1, FLORESTA_SO: 2, BOSQUE_SUL: 3, PINHAL: 4, DESFILADEIRO: 5,
  PLANALTO: 6, LAGO: 7, DESERTO: 8, COSTA: 9, MAR: 10, PANTANO: 11, COLINAS: 12,
};
const NOMES_BIOMAS = [
  { nome: 'Planícies de Santa Cruz', tipo: 'planicie' },
  { nome: 'Montes Brancos', tipo: 'montanha' },
  { nome: 'Floresta Negra', tipo: 'floresta' },
  { nome: 'Bosque dos Enforcados', tipo: 'floresta' },
  { nome: 'Pinhal do Norte', tipo: 'floresta' },
  { nome: 'Desfiladeiro Rubro', tipo: 'desfiladeiro' },
  { nome: 'Planalto de São Jorge', tipo: 'planalto' },
  { nome: 'Lago de Prata', tipo: 'lago' },
  { nome: 'Mar de Areia', tipo: 'deserto' },
  { nome: 'Costa das Gaivotas', tipo: 'costa' },
  { nome: 'Mar Oriental', tipo: 'mar' },
  { nome: 'Pântano dos Afogados', tipo: 'pantano' },
  { nome: 'Colinas do Leste', tipo: 'colinas' },
];

// Interpola uma lista de pontos de controle [chave, valor]
function curva(pontos, k) {
  if (k <= pontos[0][0]) return pontos[0][1];
  for (let i = 1; i < pontos.length; i++) {
    if (k <= pontos[i][0]) {
      const [k0, v0] = pontos[i - 1], [k1, v1] = pontos[i];
      const t = (k - k0) / (k1 - k0);
      return v0 + (v1 - v0) * (t * t * (3 - 2 * t));
    }
  }
  return pontos[pontos.length - 1][1];
}

export function gerarMundo(semente = CONFIG.SEMENTE) {
  const t0 = performance.now();
  const m = new Mundo();
  const rng = criarRNG(semente);
  const r = criarRuido(semente);
  const r2 = criarRuido(semente + 101);
  const W = m.largura, H = m.altura;
  const g = new Construtor(m, rng);
  m.biomas = NOMES_BIOMAS;
  const idx = (x, y) => y * W + x;

  // ------------------------------------------------------------------
  // 1. Formas das regiões
  // ------------------------------------------------------------------
  // Pé das montanhas (acima disso = Montes Brancos)
  const peMontanha = (x) => curva([[0, 80], [60, 84], [130, 72], [180, 62], [215, 44], [300, 40], [330, 66],
    [380, 60], [420, 30], [470, 16], [512, 12]], x) + (r.fbm(x * 0.03, 3.1, 3) - 0.5) * 18;
  // Linha da costa (x a partir do qual é mar), por y
  const costaX = (y) => W * curva([[0, 0.9], [0.12, 0.86], [0.22, 0.8], [0.32, 0.84], [0.42, 0.82], [0.5, 0.9],
    [0.62, 0.93], [0.74, 0.94], [0.84, 0.9], [0.92, 0.8], [1, 0.72]], y / H) + (r.fbm(y * 0.04, 9.7, 3) - 0.5) * 18;
  const LAGO = { x: 241, y: 89, rx: 34, ry: 16 };
  const PLANALTO = { x: 172, y: 186, rx: 30, ry: 20 };
  const PANTANO = { x: 150, y: 258, r: 22 };
  const ILHAS = [{ x: 461, y: 112, r: 9 }, { x: 492, y: 142, r: 6 }];
  const noLago = (x, y) => ((x - LAGO.x) / LAGO.rx) ** 2 + ((y - LAGO.y) / LAGO.ry) ** 2 + (r.fbm(x * 0.08, y * 0.08, 2) - 0.5) * 0.5 < 1;
  const noPlanalto = (x, y) => ((x - PLANALTO.x) / PLANALTO.rx) ** 2 + ((y - PLANALTO.y) / PLANALTO.ry) ** 2 + (r.fbm(x * 0.07, y * 0.07, 3) - 0.5) * 0.7 < 1;
  const noPantano = (x, y) => Math.hypot(x - PANTANO.x, y - PANTANO.y) / PANTANO.r + (r.fbm(x * 0.1, y * 0.1, 2) - 0.5) * 0.6 < 1;
  const noDesfiladeiro = (x, y) => x < 150 + (r.fbm(y * 0.04, 2.2, 3) - 0.5) * 34 && y > 90 + (r.fbm(x * 0.04, 5.5, 2) - 0.5) * 16 && y < 194 + (r.fbm(x * 0.05, 7.7, 2) - 0.5) * 20;

  // ------------------------------------------------------------------
  // 2. Rios (linhas com curvas naturais). Pontos do nascente para a foz.
  // ------------------------------------------------------------------
  const RIOS = [
    { nome: 'R1', larg: 2.2, pts: [[40, 34], [62, 58], [100, 80], [145, 96], [190, 98], [212, 92]] },
    { nome: 'R2', larg: 1.8, pts: [[222, 6], [226, 30], [232, 52], [238, 76]] },
    { nome: 'R3', larg: 2.6, pts: [[272, 94], [290, 104], [315, 108], [335, 100], [355, 84], [385, 72], [420, 62], [470, 52]] },
    { nome: 'R4', larg: 2.2, pts: [[22, 74], [28, 110], [50, 150], [80, 186], [110, 204], [135, 222], [160, 240], [172, 262], [182, 287]] },
    { nome: 'R5', larg: 2.0, pts: [[335, 100], [340, 128], [330, 160], [312, 186], [305, 206], [312, 236], [304, 264], [300, 287]] },
  ];
  // Amostra cada rio em passos de ~0.5 tile, com um leve serpentear
  for (const rio of RIOS) {
    rio.amostras = [];
    for (let k = 0; k < rio.pts.length - 1; k++) {
      const [x0, y0] = rio.pts[k], [x1, y1] = rio.pts[k + 1];
      const L = Math.hypot(x1 - x0, y1 - y0), passos = Math.ceil(L * 2);
      const nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
      for (let s = 0; s < passos; s++) {
        const t = s / passos;
        const bx = x0 + (x1 - x0) * t, by = y0 + (y1 - y0) * t;
        const serp = (r2.fbm(bx * 0.05, by * 0.05, 2) - 0.5) * 9 * Math.sin(Math.PI * t);
        rio.amostras.push([bx + nx * serp, by + ny * serp]);
      }
    }
  }
  // x do rio R5 em cada y (limite oeste do deserto)
  const r5x = new Float32Array(H).fill(9999);
  for (const [x, y] of RIOS[4].amostras) { const yy = Math.round(y); if (yy >= 0 && yy < H) r5x[yy] = Math.min(r5x[yy], x); }
  for (let y = 1; y < H; y++) if (r5x[y] === 9999) r5x[y] = r5x[y - 1];
  for (let y = 0; y < 100; y++) r5x[y] = 9999;
  // distância ao rio R4 (para o desfiladeiro não fechar o rio com mesas)
  const pertoR4 = new Uint8Array(W * H);
  for (const [x, y] of RIOS[3].amostras)
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) if (i * i + j * j <= 25) { const tx = Math.round(x) + i, ty = Math.round(y) + j; if (m.dentro(tx, ty)) pertoR4[idx(tx, ty)] = 1; }

  // ------------------------------------------------------------------
  // 3. Bioma e elevação contínua por tile
  // ------------------------------------------------------------------
  const elev = new Float32Array(W * H);
  const bioma = m.bioma;
  const pico = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    const cx = costaX(y);
    for (let x = 0; x < W; x++) {
      const i = idx(x, y);
      const base = r.fbm(x * 0.03, y * 0.03, 4);
      let e = 1.5 + (base - 0.5) * 1.4;      // planície ondulada: quase tudo nível 1, colinas 2
      let b = B.PLANICIE;
      const dM = peMontanha(x) - y;           // > 0 = dentro das montanhas

      if (x > cx) { b = B.MAR; e = 0; }
      else if (ILHAS.some((il) => Math.hypot(x - il.x, y - il.y) < il.r * (0.8 + r.fbm(x * 0.2, y * 0.2, 2) * 0.5))) { b = B.COSTA; e = 1.2; }
      else if (dM > 0) {
        b = B.MONTANHA;
        const crista = r2.fbm(x * 0.06, y * 0.06, 4);
        e = 2 + dM / 6 + (crista - 0.5) * 1.8;
        // picos: cristas de rocha sólida (nevadas no alto), mais densos quanto mais fundo
        if ((e > 4.3 && crista > 0.54) || (e > 3 && crista > 0.64) || (dM > 36 && crista > 0.5)) pico[i] = 1;
        if (y < 3) pico[i] = 1;
      } else if (noLago(x, y)) { b = B.LAGO; e = 1.5; }
      else if (noDesfiladeiro(x, y)) {
        b = B.DESFILADEIRO;
        const mesa = r2.fbm(x * 0.055, y * 0.055 + 50, 3);
        e = 0.4;
        if (!pertoR4[i]) { if (mesa > 0.56) e = 3.3; else if (mesa > 0.51) e = 2.3; }
      } else if (noPlanalto(x, y)) { b = B.PLANALTO; e = 2.5; }
      else if (noPantano(x, y)) { b = B.PANTANO; e = 0.5; }
      else if (y > 150 + (r.fbm(x * 0.03, 1.3, 2) - 0.5) * 24 && x > r5x[y] + 4 + (r.fbm(y * 0.05, 4.4, 2) - 0.5) * 10) {
        b = B.DESERTO;
        const duna = r2.fbm(x * 0.04, y * 0.09, 3);
        e = 0.5 + (duna - 0.5) * 1.6;
        if (r.fbm(x * 0.05 + 80, y * 0.05, 3) > 0.66) e = 2.3;  // rochedos no deserto
      } else if (x < 125 && y > 196) { b = B.FLORESTA_SO; e += (r2.fbm(x * 0.05, y * 0.05, 3) - 0.5) * 1.2; }
      else if (x > 185 && x < 300 && y > 196) b = B.BOSQUE_SUL;
      else if (x > 330 && x < 450 && y < 132) b = B.PINHAL;
      else if (x > 380 && y < 160) b = B.COLINAS;

      // em volta do planalto a planície é baixa: o paredão fica contínuo
      if (b !== B.PLANALTO) {
        const dp = ((x - PLANALTO.x) / (PLANALTO.rx + 12)) ** 2 + ((y - PLANALTO.y) / (PLANALTO.ry + 12)) ** 2;
        if (dp < 1) e = Math.min(e, 1.9);
      }
      // sopé: sobe suavemente perto das montanhas
      if (dM <= 0 && dM > -12 && b !== B.LAGO && b !== B.MAR) e = Math.max(e, 1 + (1 + dM / 12) * 1.2);
      // descida para o mar (com falésias onde o ruído manda)
      const dc = cx - x;
      if (b !== B.MAR && dc < 9) {
        if (r.fbm(y * 0.06, 33.3, 2) > 0.6 && b !== B.DESERTO) { e = Math.max(e, 1.5); }
        else { e = Math.min(e, dc / 6); if (dc < 3.5 && b !== B.DESERTO) b = B.COSTA; }
      }
      elev[i] = e;
      bioma[i] = b;
    }
  }

  // ------------------------------------------------------------------
  // 4. Quantiza em níveis e suaviza (sem degraus de um tile só)
  // ------------------------------------------------------------------
  const alt = m.niveis;
  for (let i = 0; i < alt.length; i++) alt[i] = limitar(Math.floor(elev[i]), 0, 4);
  const tmp = new Uint8Array(alt.length);
  for (let passe = 0; passe < 3; passe++) {
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const cont = [0, 0, 0, 0, 0];
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
          const xx = limitar(x + i, 0, W - 1), yy = limitar(y + j, 0, H - 1);
          cont[alt[idx(xx, yy)]]++;
        }
        let melhor = alt[idx(x, y)];
        for (let k = 0; k < 5; k++) if (cont[k] > cont[melhor]) melhor = k;
        tmp[idx(x, y)] = cont[alt[idx(x, y)]] >= 4 ? alt[idx(x, y)] : melhor;
      }
    }
    alt.set(tmp);
  }

  // ------------------------------------------------------------------
  // 5. Chão por bioma e nível
  // ------------------------------------------------------------------
  for (let y = 0; y < H; y++) {
    const cx = costaX(y);
    for (let x = 0; x < W; x++) {
      const i = idx(x, y), h = alt[i], b = bioma[i];
      const v = r.fbm(x * 0.09 + 17, y * 0.09, 2);
      let c = CHAO.GRAMA;
      switch (b) {
        case B.MAR: c = x - cx < 4 ? CHAO.AGUA : CHAO.MAR; break;
        case B.MONTANHA:
          if (pico[i]) c = h >= 4 ? CHAO.MONTANHA_NEVE : CHAO.MONTANHA;
          else if (h >= 4) c = v > 0.62 ? CHAO.GELO : CHAO.NEVE;
          else if (h === 3) c = v > 0.68 ? CHAO.NEVE : CHAO.ROCHA;
          else c = v > 0.55 ? CHAO.ROCHA : CHAO.GRAMA_ESCURA;
          break;
        case B.DESFILADEIRO: c = h >= 2 ? CHAO.MESA : (v > 0.62 ? CHAO.ROCHA : CHAO.CHAO_DESFILADEIRO); break;
        case B.PLANALTO: c = v > 0.58 ? CHAO.GRAMA_ESCURA : CHAO.GRAMA; break;
        case B.LAGO: c = CHAO.AGUA_FUNDA; break;
        case B.PANTANO: c = v > 0.6 ? CHAO.AGUA : CHAO.LAMA; break;
        case B.DESERTO: c = h >= 2 ? CHAO.MESA : (v > 0.6 ? CHAO.AREIA : CHAO.DUNA); break;
        case B.COSTA: c = CHAO.PRAIA; break;
        case B.FLORESTA_SO: case B.BOSQUE_SUL: case B.PINHAL: c = v > 0.65 ? CHAO.GRAMA : CHAO.GRAMA_ESCURA; break;
        case B.COLINAS: c = v > 0.45 ? CHAO.GRAMA_ESCURA : CHAO.GRAMA; break;
        default: c = v > 0.66 ? CHAO.GRAMA_ESCURA : v < 0.28 ? CHAO.TERRA : CHAO.GRAMA;
      }
      m.setChao(x, y, c);
    }
  }
  // margem do lago: água rasa e areia
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (bioma[idx(x, y)] !== B.LAGO) continue;
    let borda = false;
    for (let j = -2; j <= 2 && !borda; j++) for (let i = -2; i <= 2; i++) if (bioma[idx(x + i, y + j)] !== B.LAGO) { borda = true; break; }
    if (borda) m.setChao(x, y, CHAO.AGUA);
  }
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (bioma[idx(x, y)] === B.LAGO) { alt[idx(x, y)] = 1; continue; }
    if (bioma[idx(x + 1, y)] === B.LAGO || bioma[idx(x - 1, y)] === B.LAGO || bioma[idx(x, y + 1)] === B.LAGO || bioma[idx(x, y - 1)] === B.LAGO) {
      m.setChao(x, y, CHAO.AREIA); alt[idx(x, y)] = 1;
    }
  }

  // ------------------------------------------------------------------
  // 6. Rios: o nível só desce rio abaixo (degrau = cascata)
  // ------------------------------------------------------------------
  for (const rio of RIOS) {
    let nivel = 4;
    for (const [sx, sy] of rio.amostras) {
      const tx = Math.round(sx), ty = Math.round(sy);
      if (!m.dentro(tx, ty)) continue;
      nivel = Math.min(nivel, alt[idx(tx, ty)]);
      if (bioma[idx(tx, ty)] === B.LAGO) nivel = Math.min(nivel, 1);
      const R = rio.larg + 1.6;
      for (let j = -Math.ceil(R); j <= Math.ceil(R); j++) {
        for (let i = -Math.ceil(R); i <= Math.ceil(R); i++) {
          const d = Math.hypot(tx + i - sx, ty + j - sy);
          if (d > R) continue;
          const x = tx + i, y = ty + j;
          if (!m.dentro(x, y) || bioma[idx(x, y)] === B.MAR) continue;
          alt[idx(x, y)] = nivel;
          m.setObj(x, y, OBJ.NADA);
          const atual = m.getChao(x, y);
          if (d < rio.larg * 0.55) m.setChao(x, y, CHAO.AGUA_FUNDA);
          else if (d < rio.larg) { if (atual !== CHAO.AGUA_FUNDA) m.setChao(x, y, CHAO.AGUA); }
          else if (!DEF_CHAO[atual].agua && !DEF_CHAO[atual].solido && bioma[idx(x, y)] !== B.DESERTO) m.setChao(x, y, bioma[idx(x, y)] === B.MONTANHA ? CHAO.ROCHA : CHAO.AREIA);
        }
      }
    }
  }

  // ------------------------------------------------------------------
  // 7. Vegetação
  // ------------------------------------------------------------------
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = idx(x, y), b = bioma[i], c = m.getChao(x, y);
      const d = DEF_CHAO[c];
      if (d.solido || d.agua || c === CHAO.AREIA || c === CHAO.PRAIA && b !== B.COSTA) continue;
      let dens = r2.fbm(x * 0.045, y * 0.045, 4);
      const dM = peMontanha(x) - y;
      if (b === B.FLORESTA_SO) dens += 0.32;
      else if (b === B.BOSQUE_SUL) dens += 0.28;
      else if (b === B.PINHAL) dens += 0.3;
      else if (b === B.COLINAS) dens += 0.12;
      else if (b === B.PLANICIE) { dens += dM > -26 ? 0.18 : -0.22; }
      else if (b === B.PLANALTO) dens -= 0.08;
      else if (b === B.MONTANHA) dens -= 0.12;
      const sorte = rng();
      let o = OBJ.NADA;
      if (b === B.DESERTO) {
        if (sorte < 0.006) o = OBJ.CACTO; else if (sorte < 0.008) o = OBJ.ARVORE_MORTA; else if (sorte < 0.012) o = OBJ.ROCHA;
      } else if (b === B.DESFILADEIRO) {
        if (sorte < 0.012) o = OBJ.ROCHA; else if (sorte < 0.017) o = OBJ.ARVORE_MORTA; else if (sorte < 0.02) o = OBJ.ARBUSTO;
      } else if (b === B.PANTANO) {
        if (sorte < 0.05) o = OBJ.ARVORE_MORTA; else if (sorte < 0.08) o = OBJ.ARBUSTO;
      } else if (b === B.COSTA) {
        if (y > 150 && sorte < 0.03) o = OBJ.PALMEIRA; else if (sorte < 0.01) o = OBJ.ROCHA;
      } else {
        const neve = c === CHAO.NEVE || c === CHAO.GELO;
        const tipoArvore = neve ? OBJ.PINHEIRO_NEVE
          : (b === B.PINHAL || b === B.MONTANHA || dM > -30) ? (sorte < 0.25 ? OBJ.ARVORE : OBJ.PINHEIRO)
          : (y > 170 && x > 230 && b === B.PLANICIE) ? OBJ.OLIVEIRA
          : (sorte < 0.15 ? OBJ.PINHEIRO : OBJ.ARVORE);
        if (dens > 0.62 && rng() < 0.5) o = tipoArvore;
        else if (dens > 0.52 && rng() < 0.12) o = tipoArvore;
        else if (rng() < 0.01) o = tipoArvore;
        else if (rng() < 0.012) o = rng() < 0.4 ? OBJ.ARBUSTO_FRUTOS : OBJ.ARBUSTO;
        else if (rng() < (c === CHAO.ROCHA ? 0.04 : 0.004)) o = OBJ.ROCHA;
      }
      if (o) m.setObj(x, y, o);
    }
  }
  // árvores não grudam umas nas outras (dá para passar entre elas)
  const alta = (o) => o === OBJ.ARVORE || o === OBJ.PINHEIRO || o === OBJ.OLIVEIRA || o === OBJ.PINHEIRO_NEVE || o === OBJ.PALMEIRA;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++)
    if (alta(m.getObj(x, y)) && (alta(m.getObj(x - 1, y)) || alta(m.getObj(x, y - 1)))) m.setObj(x, y, OBJ.NADA);

  // ------------------------------------------------------------------
  // 8. Lugares
  // ------------------------------------------------------------------
  const L = {};
  L.cidade = construirCidade(g, 225, 114, 'Burgo de Santa Cruz');
  L.aldeia = construirAldeia(g, 188, 138, 'Aldeia de Vau-Velho', { ladosCampos: [0, 2] });
  L.vilaLago = construirAldeia(g, 300, 72, 'Aldeia do Lago', { ladosCampos: [1], telhado: 'telhado_telha' });
  L.mosteiro = construirMosteiro(g, 135, 55, 'Mosteiro de São Bento do Ermo');
  L.rocaNegra = construirCastelo(g, 96, 26, 'Castelo de Roca Negra');
  L.passo = construirCastelo(g, 250, 18, 'Fortaleza do Passo Alto');
  L.valdemonte = construirCastelo(g, 44, 211, 'Castelo de Valdemonte');
  // Valdemonte está abandonado: entulho e terra no pátio, onde o Cavaleiro do Cavalo Morto espera
  for (let k = 0; k < 60; k++) {
    const tx = 44 + 3 + g.rng.int(0, 25), ty = 211 + 3 + g.rng.int(0, 27);
    if (Math.abs(tx - 60) < 5 && Math.abs(ty - 229) < 4) continue;        // centro do pátio livre
    if (m.getChao(tx, ty) === CHAO.CALCAMENTO && !m.getObj(tx, ty)) {
      if (g.rng.chance(0.3)) m.setObj(tx, ty, OBJ.ENTULHO); else m.setChao(tx, ty, CHAO.TERRA);
    }
  }
  m.lugares.find((l) => l.nome === 'Castelo de Valdemonte').abandonado = true;
  L.fazenda = construirFazenda(g, 90, 234, 'Herdade do Moinho');
  L.fronteira = construirVilaMurada(g, 250, 214, 'Vila de Fronteira');
  L.oasis = construirOasis(g, 420, 206, 'Oásis das Palmeiras');
  L.atalaia = construirTorre(g, 290, 124, 'Atalaia do Lago');
  L.torreCosta = construirTorre(g, 396, 136, 'Torre da Costa');
  L.atalaiaRubra = construirTorre(g, 70, 140, 'Atalaia Rubra', 0);   // no fundo do desfiladeiro
  L.lazaro = construirCapela(g, 236, 178, 'Capela de São Lázaro');
  L.ermida = construirCapela(g, 172, 182, 'Ermida de São Jorge');
  // abandonados: é onde está o saque
  L.valmorto = construirCidadeCaida(g, 196, 236, 'Cidade de Valmorto');
  L.saoMamede = construirAldeiaAbandonada(g, 368, 112, 'Arraial de São Mamede', { telhado: 'telhado_telha' });
  L.queimada = construirAldeiaAbandonada(g, 45, 268, 'Vila Queimada');
  L.areiaVelha = construirAldeiaAbandonada(g, 378, 252, 'Povoado de Areia Velha', { telhado: 'telhado_adobe', piso: CHAO.PRAIA, chao: CHAO.DUNA });

  // ------------------------------------------------------------------
  // 9. Estradas (A*): a ordem importa, as próximas reaproveitam as anteriores
  // ------------------------------------------------------------------
  const e = (lugar, k = 0) => lugar.entradas[Math.min(k, lugar.entradas.length - 1)];
  const [cS, cO, cN, cL] = [0, 1, 2, 3].map((k) => e(L.cidade, k));
  for (const lugar of Object.values(L)) for (const en of lugar.entradas) { m.setObj(en.tx, en.ty, OBJ.NADA); }
  const ligacoes = [
    [e(L.aldeia), cO], [cN, e(L.vilaLago)], [e(L.vilaLago), e(L.passo)],
    [e(L.aldeia), e(L.mosteiro)], [e(L.mosteiro), e(L.rocaNegra)],
    [e(L.aldeia), e(L.ermida)], [e(L.aldeia), e(L.valdemonte)], [e(L.valdemonte), e(L.fazenda)],
    [e(L.valdemonte), e(L.atalaiaRubra)],
    [cS, e(L.lazaro)], [e(L.lazaro), e(L.fronteira, 0)], [e(L.fronteira, 1), e(L.oasis, 1)],
    [cL, e(L.atalaia)], [e(L.atalaia), e(L.torreCosta)],
    [e(L.lazaro), e(L.valmorto, 2)], [e(L.valmorto, 3), e(L.fronteira, 0)],
    [e(L.torreCosta), e(L.saoMamede)], [e(L.valdemonte), e(L.queimada)], [e(L.oasis, 0), e(L.areiaVelha)],
  ];
  let ok = 0;
  for (const [a, b] of ligacoes) if (ligar(m, a, b)) ok++;

  // ------------------------------------------------------------------
  // 10. Relevo final (paredões, cascatas) e ponto de partida
  // ------------------------------------------------------------------
  calcularRelevo(m);

  // saque largado no chão dos lugares abandonados
  const tiposDosLugares = new Map(m.lugares.map((l) => [l.nome, l]));
  for (const [chave, nomeL] of [['valmorto', 'Cidade de Valmorto'], ['saoMamede', 'Arraial de São Mamede'], ['queimada', 'Vila Queimada'], ['areiaVelha', 'Povoado de Areia Velha']]) {
    const lg = tiposDosLugares.get(nomeL);
    let n = L[chave].saqueChao ?? 8, tentativas = 0;
    while (n > 0 && tentativas++ < 400) {
      const tx = lg.x + rng.int(1, lg.w - 2), ty = lg.y + rng.int(1, lg.h - 2);
      const d = m.defChao(tx, ty);
      if (m.getObj(tx, ty) || d.solido || d.agua || m.ehBorda(tx, ty)) continue;
      const it = itemSolto(rng, lg.tipo);
      m.itensChao.push({ ...it, x: (tx + 0.5) * CONFIG.TILE, y: (ty + 0.5) * CONFIG.TILE });
      n--;
    }
  }
  m.spawn = { tx: L.aldeia.centro.tx + 3, ty: L.aldeia.centro.ty + 1 };
  m.estatisticas = { ms: Math.round(performance.now() - t0), estradas: `${ok}/${ligacoes.length}` };
  return m;
}
