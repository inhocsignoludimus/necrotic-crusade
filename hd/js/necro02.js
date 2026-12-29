"use strict";
// =====================================================================
// NECROTIC CRUSADE HD · 02 — o mapa do Necrotic Crusade dentro do motor do After Light.
// Lê window.NC_MAPA (exportado do jogo da Vibe Jam com a mesma semente) e monta um
// WORLD no formato do After Light, com cada tile do Necrotic virando 2×2 tiles aqui
// (os bonecos do After Light pedem casas e ruas mais largas).
//  · chão tile a tile (WD.base), com tiles novos: neve, gelo, calçamento e estrada de terra
//  · prédios do Necrotic como prédios do After Light (o motor gera os interiores)
//  · muralhas, cercas e ruínas como muros; árvores e pinheiros como árvores
//  · os 29 lugares viram regiões com nome (Burgo de Santa Cruz, Valmorto, castelos…)
// =====================================================================
const NC_S = 2;
TL.SNOW = 22;
TL.ICE = 23;
TL.COBBLE = 24;
TL.ROAD = 25;

function ncDecode(b64) {
  const s = atob(b64), a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return a;
}

let NC_WORLD = null;
function necroWorld() {
  if (NC_WORLD) return NC_WORLD;
  const M = window.NC_MAPA, C = M.CHAO, O = M.OBJ, S = NC_S;
  const chao = ncDecode(M.chao), obj = ncDecode(M.obj), teto = ncDecode(M.teto);
  const W0 = M.W, H0 = M.H, W = W0 * S, H = H0 * S;
  const at = (a, x, y) => (x < 0 || y < 0 || x >= W0 || y >= H0 ? 0 : a[y * W0 + x]);

  // chão do Necrotic -> tile do After Light
  const TMAP = {};
  const put = (codes, t) => codes.forEach((c) => (TMAP[C[c]] = t));
  put(["GRAMA"], TL.GRASS);
  put(["GRAMA_ESCURA"], TL.FOREST);
  put(["TERRA", "LAMA", "PISO_MADEIRA"], TL.DIRT);
  put(["ESTRADA"], TL.ROAD);
  put(["CAMPO_ARADO", "TRIGO"], TL.FIELD);
  put(["AGUA", "AGUA_FUNDA"], TL.WATER);
  put(["MAR"], TL.SEA);
  put(["AREIA", "DUNA", "PRAIA"], TL.SAND);
  put(["PONTE"], TL.PIER);
  put(["PISO_PEDRA", "CALCAMENTO"], TL.COBBLE);
  put(["NEVE"], TL.SNOW);
  put(["GELO"], TL.ICE);
  put(["ROCHA", "CHAO_DESFILADEIRO"], TL.SCREE);
  put(["MONTANHA", "MONTANHA_NEVE", "MESA"], TL.ROCK);

  // prédios
  const TIPO = {
    casa_cidade: { t: "house_m", mat: 12 },
    casa: { t: "house_s", mat: 12 },
    igreja: { t: "church", mat: 6 },
    capela: { t: "church", mat: 6 },
    dormitorio: { t: "house_m", mat: 6 },
    torre: { t: "house_s", mat: 6 },
    quartel: { t: "police", mat: 6 },
    estabulo: { t: "warehouse", mat: 8 },
    celeiro: { t: "warehouse", mat: 8 },
  };
  const TELHA = { telhado_telha: "#6e3a2a", telhado_palha: "#7a6638", telhado_ardosia: "#3b4046" };
  const buildings = [];
  for (const p of M.predios) {
    const d = TIPO[p.tipo];
    if (!d) continue; // ruínas: só as paredes que sobraram (abaixo)
    const x = p.x * S, y = p.y * S, w = p.w * S, h = p.h * S;
    const doors = p.portas.map(([tx, ty]) => {
      if (ty === p.y) return [tx * S, y];
      if (ty === p.y + p.h - 1) return [tx * S, y + h - 1];
      if (tx === p.x) return [x, ty * S];
      return [x + w - 1, ty * S];
    });
    if (!doors.length) doors.push([x + (w >> 1), y + h - 1]);
    // igrejas e capelas recebem o nome do lugar onde estão (Igreja de Santa Cruz, Capela de Vau-Velho…)
    let ncName;
    if (p.tipo === "igreja" || p.tipo === "capela") {
      const l = M.lugares.find((l) => (l.tipo === "igreja" || l.tipo === "capela") && p.x >= l.x - 2 && p.y >= l.y - 2 && p.x < l.x + l.w + 2 && p.y < l.y + l.h + 2);
      if (l) ncName = l.nome.toUpperCase();
    }
    buildings.push({ id: buildings.length, t: d.t, x, y, w, h, doors, mat: d.mat, roof: TELHA[p.telhado] || "#5a4a3a", nc: p.tipo, ncName });
  }

  // muros (muralha, paredes de pedra/madeira fora de prédios = ruínas e castelos) e cercas
  const walls = [], fences = [], props = [];
  const wallCodes = new Set([O.MURALHA, O.PAREDE_PEDRA, O.PAREDE_MADEIRA]);
  const treeCodes = new Set([O.ARVORE, O.PINHEIRO, O.ARVORE_MORTA, O.PALMEIRA, O.OLIVEIRA, O.PINHEIRO_NEVE]);
  for (let y = 0; y < H0; y++) {
    let run = -1, kind = 0;
    const flush = (xEnd) => {
      if (run < 0) return;
      const r = { x: run * S, y: y * S, w: (xEnd - run) * S, h: S };
      if (kind === 1) walls.push({ ...r, mat: 6 });
      else fences.push(r);
      run = -1;
    };
    for (let x = 0; x <= W0; x++) {
      const o = x < W0 ? at(obj, x, y) : 0, inside = x < W0 && at(teto, x, y);
      const k = wallCodes.has(o) && !inside ? 1 : o === O.CERCA ? 2 : 0;
      if (k !== kind || !k) { flush(x); kind = k; if (k) run = x; }
      if (k && run < 0) run = x;
      if (x < W0 && treeCodes.has(o)) props.push({ t: "tree", x: x * S, y: y * S });
      else if (x < W0 && !inside && o === O.BARRIL) props.push({ t: "barrel", x: x * S, y: y * S });
      else if (x < W0 && !inside && o === O.CAIXOTE) props.push({ t: "crate", x: x * S, y: y * S });
    }
  }

  // lugares -> regiões
  const KIND = { cidade: "city", cidade_caida: "city", aldeia: "town", vila: "town", fazenda: "town", mosteiro: "town", castelo: "town", torre: "town", oasis: "town", ruina: "town" };
  const regions = [];
  for (const l of M.lugares) {
    const k = KIND[l.tipo];
    if (!k) continue; // igrejas e capelas ficam como prédios
    const x = l.x * S, y = l.y * S, w = l.w * S, h = l.h * S;
    // com "poly" o motor só limpa a mata dentro da região, sem apagar ruas e calçamento
    regions.push({ name: l.nome, kind: k, nc: l.tipo, x, y, w, h, poly: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fallen: l.tipo === "cidade_caida" || l.tipo === "ruina" });
  }

  // começo: uma casa da Aldeia do Lago, no nordeste, bem longe de Valmorto (≈400 tiles)
  const vau = M.lugares.find((l) => l.nome === "Aldeia do Lago") || M.lugares.find((l) => /Vau-Velho/.test(l.nome));
  let inicio = [M.spawn.tx * S + 1, M.spawn.ty * S + 1];
  if (vau) {
    const lx = (vau.x + vau.w / 2) * S, ly = (vau.y + vau.h / 2) * S;
    const casas = buildings.filter((b) => (b.t === "house_s" || b.t === "house_m") && b.x + b.w > vau.x * S && b.x < (vau.x + vau.w) * S && b.y + b.h > vau.y * S && b.y < (vau.y + vau.h) * S);
    casas.sort((a, b) => Math.hypot(a.x - lx, a.y - ly) - Math.hypot(b.x - lx, b.y - ly));
    inicio = casas[0] ? [casas[0].x + Math.floor(casas[0].w / 2), casas[0].y + Math.floor(casas[0].h / 2)] : [Math.floor(lx), Math.floor(ly)];
  }
  NC_WORLD = {
    version: 1,
    mapId: "n",
    W, H,
    spawn: vau ? vau.nome : regions[0].name,
    coast: null,
    regions,
    roads: [], walks: [], lots: [], lakes: [],
    river: { w: 0, pts: [] },
    forests: [],
    buildings, fences, walls,
    pools: [], props, cars: [], boats: [],
    ncSpawn: inicio,
    base(map, fden, mat, W, H) {
      for (let y = 0; y < H; y++) {
        const y0 = (y / S) | 0;
        for (let x = 0; x < W; x++) {
          const c = chao[y0 * W0 + ((x / S) | 0)], t = TMAP[c] ?? TL.GRASS, i = y * W + x;
          map[i] = t;
          if (t === TL.FOREST) fden[i] = 18;
        }
      }
    },
  };
  return NC_WORLD;
}

// o mapa do Necrotic substitui todos os mapas do After Light
{
  const _scaledN = scaledWorld;
  scaledWorld = function (D) {
    const o = _scaledN(D);
    for (const k of ["base", "ncSpawn", "mapId"]) if (D[k] !== undefined) o[k] = D[k];
    return o;
  };
  const _useMapN = useMap;
  useMap = function () {
    const want = necroWorld();
    if (window.WORLD !== want) { window.WORLD = want; SW = null; spawnBase = null; }
  };
  chosenMap = "n";
  // começo: a casa na Aldeia do Lago (ver ncSpawn)
  const _findSpawnN = findSpawn;
  findSpawn = function (...a) {
    const w = window.WORLD;
    if (w && w.mapId === "n" && w.ncSpawn) return [w.ncSpawn[0], w.ncSpawn[1], w.spawn];
    return _findSpawnN(...a);
  };
  // lista de cidades do começo = lugares do Necrotic
  const nomes = window.NC_MAPA.lugares.filter((l) => ["cidade", "aldeia", "vila", "fazenda", "mosteiro"].includes(l.tipo)).map((l) => l.nome);
  TOWNS59.splice(0, TOWNS59.length, ...nomes);
  WARDS59.splice(0, WARDS59.length, ...nomes);
}

// ---------------- tiles novos ----------------
{
  const _drawTileN = drawTile;
  drawTile = function (g, x, y, px, py) {
    const t = map[idx(x, y)];
    if (t === TL.SNOW) {
      g.fillStyle = "#cfd6da"; g.fillRect(px, py, T, T);
      speck(g, px, py, ["#e4e9ec", "#b9c2c8", "#dfe5e8", "#aab4ba"], 16, x, y);
    } else if (t === TL.ICE) {
      g.fillStyle = "#9fb8c6"; g.fillRect(px, py, T, T);
      speck(g, px, py, ["#b8ccd8", "#8aa6b6", "#c8dae4"], 10, x, y);
      if (th(x, y, 91) > 0.8) { g.fillStyle = "#dfeaf0"; g.fillRect(px + Math.floor(th(x, y, 92) * 10), py + Math.floor(th(x, y, 93) * 12), 5, 1); }
    } else if (t === TL.COBBLE) {
      g.fillStyle = "#4e4a44"; g.fillRect(px, py, T, T);
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 4; c++) {
          const ox = (r & 1) * 2, v = th(x * 4 + c, y * 4 + r, 95);
          g.fillStyle = v > 0.66 ? "#6e685e" : v > 0.33 ? "#625d54" : "#58534b";
          g.fillRect(px + c * 4 + ox - 1, py + r * 4, 3, 3);
        }
    } else if (t === TL.ROAD) {
      g.fillStyle = "#5c4b33"; g.fillRect(px, py, T, T);
      speck(g, px, py, ["#4f402b", "#6a573c", "#463826", "#75634a"], 22, x, y);
      if (th(x, y, 97) > 0.86) { g.fillStyle = "#3d3122"; g.fillRect(px + Math.floor(th(x, y, 98) * 12), py + 2, 1, 12); }
    } else if (t === TL.WOOD) { // tábuas largas e gastas
      g.fillStyle = "#5a3e28"; g.fillRect(px, py, T, T);
      for (let r = 0; r < 4; r++) {
        const tom = th(x, y * 4 + r, 102);
        g.fillStyle = tom > 0.66 ? "#5e4630" : tom > 0.33 ? "#54402b" : "#4c3a27"; g.fillRect(px, py + r * 4, T, 3);
        g.fillStyle = "#2e2116"; g.fillRect(px, py + r * 4 + 3, T, 1);
        g.fillStyle = "rgba(30,20,12,.35)"; g.fillRect(px + Math.floor(th(x, y * 4 + r, 103) * 10), py + r * 4 + 1, 5, 1);
        if (th(x, y * 4 + r, 104) > 0.82) { g.fillStyle = "#2e2116"; g.fillRect(px + Math.floor(th(x, y * 4 + r, 105) * 15), py + r * 4, 1, 3); }
      }
      if (th(x, y, 99) > 0.9) { g.fillStyle = "#2e1f14"; g.fillRect(px + Math.floor(th(x, y, 100) * 12), py + Math.floor(th(x, y, 101) * 12), 2, 1); }
    } else if (t === TL.KTILE || t === TL.LINO || t === TL.CONC) { // lajes de pedra irregulares
      const base = t === TL.CONC ? "#4a463f" : "#5a554b";
      g.fillStyle = "#2f2c27"; g.fillRect(px, py, T, T);
      const sh = (x + y) & 1;
      const pedras = sh ? [[0, 0, 9, 7], [10, 0, 6, 7], [0, 8, 5, 8], [6, 8, 10, 8]] : [[0, 0, 6, 9], [7, 0, 9, 6], [7, 7, 9, 9], [0, 10, 6, 6]];
      for (const [a, b2, w, h] of pedras) {
        g.fillStyle = shade(base, 0.88 + th(x * 3 + a, y * 3 + b2, 103) * 0.24);
        g.fillRect(px + a, py + b2, w - 1, h - 1);
      }
    } else _drawTileN(g, x, y, px, py);
  };
}
