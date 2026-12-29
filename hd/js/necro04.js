"use strict";
// =====================================================================
// NECROTIC CRUSADE HD · 04 — móveis e objetos medievais.
// Os interiores continuam sendo montados pelo After Light (mesmos tipos e
// mesmas posições, mesmo saque); aqui só muda o desenho e o nome de cada um.
// =====================================================================
Object.assign(OBJ_NAMES, {
  fridge: "Larder", tv: "Shrine", sofa: "Settle", armchair: "Chair", toilet: "Chamber Pot",
  stove: "Hearth", sink: "Basin", bathtub: "Wash Tub", washer: "Wash Barrel", flamp: "Candelabrum",
  filing: "Chest of Drawers", cooler: "Water Barrel", pallet: "Hay Bale", drum: "Barrel",
  locker: "Weapon Rack", ctable: "Low Table", trash: "Basket", dumpster: "Cart", cabinet: "Cupboard",
  counter: "Counter", shelf: "Shelf", desk: "Writing Desk", safe: "Strongbox", gunsafe: "Armoury Chest",
  barrel: "Brazier", plant: "Herb Pot", nightstand: "Bedside Chest", dresser: "Chest", rug: "Rug",
  bookcase: "Bookshelf", display: "Display Case", storage: "Storage Chest", lamp: "Lantern", mailbox: "Post",
  bench: "Bench",
});
POWERED_USERS.clear();

{
  const _drawObjN = drawObj;
  drawObj = function (g, o, sx, sy, now) {
    const P = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(sx + a, sy + b, w, h); };
    const vazio = o.searched;
    switch (o.type) {
      case "fridge": // despensa: armário alto de madeira com ferragens
        P(1, -9, 14, 23, "#4e3422"); P(1, -9, 14, 2, "#634430");
        P(2, -6, 5, 18, "#5c3e28"); P(9, -6, 5, 18, "#5c3e28");
        P(7, -6, 2, 18, "#2e1f14");
        for (const y of [-4, 8]) { P(2, y, 12, 1, "#5f5a52"); }
        P(6, 2, 1, 2, "#b89a52"); P(9, 2, 1, 2, "#b89a52");
        if (vazio) P(9, -6, 5, 18, "#1c130c");
        return;
      case "tv": // oratório: prateleira com cruz e vela
        P(2, 8, 12, 6, "#4a3222"); P(2, 8, 12, 1, "#5e412c");
        P(7, -4, 2, 12, "#c9a24e"); P(4, -1, 8, 2, "#c9a24e");
        P(3, 4, 2, 4, "#e8dcc0");
        if (Math.floor(now / 160) % 3) P(3, 2, 2, 2, "#ffcf6a"); else P(3, 3, 2, 1, "#ffb040");
        P(11, 5, 2, 3, "#8e2a20");
        return;
      case "sofa": // banco de espaldar (settle)
        P(1, -6, 30, 8, "#4a3121"); P(1, -6, 30, 1, "#5f402c");
        for (let k = 4; k < 30; k += 6) P(k, -5, 1, 7, "#3a2618");
        P(1, 2, 30, 7, "#5c3e28"); P(1, 2, 30, 1, "#71503a");
        P(1, 2, 3, 11, "#3e2a1b"); P(28, 2, 3, 11, "#3e2a1b");
        P(6, 3, 9, 4, "#6e2c22"); P(17, 3, 9, 4, "#6e2c22");
        return;
      case "armchair": // cadeira de braços de madeira
        P(2, -5, 12, 7, "#4e3422"); P(2, -5, 12, 1, "#664630");
        P(2, 2, 12, 7, "#5c3e28"); P(2, 2, 2, 11, "#3e2a1b"); P(12, 2, 2, 11, "#3e2a1b");
        P(5, 3, 6, 4, "#5a4a32");
        return;
      case "toilet": // penico ao lado de um banquinho
        P(2, 5, 8, 6, "#4e3422"); P(3, 11, 1, 3, "#3a2618"); P(8, 11, 1, 3, "#3a2618");
        P(10, 8, 5, 5, "#8a7e6a"); P(10, 8, 5, 1, "#a89c86"); P(11, 9, 3, 2, "#4a4034");
        return;
      case "stove": { // lareira de pedra com fogo
        P(0, -8, 16, 22, "#5e584c"); P(0, -8, 16, 2, "#77705f");
        for (let k = 0; k < 6; k++) P(1 + (k % 3) * 5, -5 + ((k / 3) | 0) * 4, 4, 1, "#4a4539");
        P(3, 3, 10, 10, "#1b1410");
        const f = Math.floor(now / 120) % 3;
        P(5, 8 - f, 6, 4 + f, "#d9702a"); P(6, 9 - f, 4, 3 + f, "#f2b24a"); P(7, 11, 2, 1, "#fff0b0");
        P(4, 12, 8, 1, "#3a2a1a");
        return;
      }
      case "sink": // bacia num suporte
        P(3, 4, 10, 10, "#4e3422"); P(4, 10, 1, 4, "#3a2618"); P(11, 10, 1, 4, "#3a2618");
        P(1, 1, 14, 4, "#8a7e6a"); P(2, 2, 12, 2, "#6a8a98");
        P(11, -4, 3, 6, "#8a6a40"); P(11, -4, 3, 1, "#a8865a");
        return;
      case "bathtub": // tina de madeira com aros
        P(1, 0, 14, 30, "#6a4a2e"); P(1, 0, 14, 1, "#84603e");
        P(3, 3, 10, 24, "#5a7a88"); P(4, 4, 3, 6, "#7a9aa6");
        for (const y of [6, 15, 24]) { P(1, y, 2, 1, "#5f5a52"); P(13, y, 2, 1, "#5f5a52"); }
        return;
      case "washer": // barril de lavar com tábua
        P(3, -2, 10, 15, "#6a4a2e"); P(3, -2, 10, 2, "#84603e");
        P(3, 2, 10, 1, "#5f5a52"); P(3, 8, 10, 1, "#5f5a52"); P(4, 0, 8, 1, "#5a7a88");
        P(12, -6, 3, 12, "#8a6a40");
        return;
      case "flamp": { // candelabro de ferro
        P(7, -6, 2, 19, "#3a3632"); P(4, 12, 8, 2, "#2a2622"); P(3, -6, 10, 1, "#3a3632");
        for (const x of [3, 7, 11]) {
          P(x, -10, 2, 4, "#e8dcc0");
          P(x, -12 + (Math.floor(now / 140 + x) % 2), 2, 2, "#ffcf6a");
        }
        return;
      }
      case "filing": // cômoda de madeira
        P(2, -6, 12, 20, "#5a3a26"); P(2, -6, 12, 1, "#6e4a32");
        for (let k = 0; k < 3; k++) { P(3, -4 + k * 6, 10, 5, "#4a3020"); P(7, -2 + k * 6, 2, 1, "#b89a52"); }
        if (vazio) P(3, 2, 10, 5, "#1c130c");
        return;
      case "cooler": // barril de água com caneca
        P(3, 0, 10, 14, "#6a4a2e"); P(3, 0, 10, 2, "#84603e");
        P(3, 4, 10, 1, "#5f5a52"); P(3, 10, 10, 1, "#5f5a52"); P(4, 1, 8, 1, "#5a7a88");
        P(10, -3, 3, 3, "#8a7e6a");
        return;
      case "pallet": // fardo de feno
        P(1, -1, 14, 15, "#b09a52"); P(1, -1, 14, 2, "#c9b46a");
        for (let k = 0; k < 6; k++) P(2 + k * 2, 1 + (k % 3), 1, 11, "#8e7a3c");
        P(1, 4, 14, 1, "#6a5a2a"); P(1, 9, 14, 1, "#6a5a2a");
        return;
      case "drum": // barril
        P(3, -1, 10, 15, "#6a4a2e"); P(3, -1, 10, 2, "#84603e");
        P(3, 3, 10, 1, "#5f5a52"); P(3, 9, 10, 1, "#5f5a52"); P(4, 0, 1, 13, "#7e5a38");
        return;
      case "locker": // armeiro com lanças e escudo
        P(1, -8, 14, 3, "#4e3422"); P(1, 10, 14, 3, "#4e3422");
        if (!vazio) {
          P(3, -14, 1, 24, "#7a6248"); P(3, -15, 1, 2, "#c8ccd0");
          P(7, -14, 1, 24, "#7a6248"); P(7, -15, 1, 2, "#c8ccd0");
          P(10, -4, 5, 7, "#8e2a20"); P(12, -4, 1, 7, "#d9a94e");
        }
        return;
      case "ctable": // mesa baixa com pão e jarra
        P(2, 3, 28, 8, "#5c4230"); P(2, 3, 28, 1, "#76563c");
        P(3, 11, 2, 3, "#3b291b"); P(27, 11, 2, 3, "#3b291b");
        P(8, 4, 6, 3, "#b07a3a"); P(9, 4, 4, 1, "#c99050");
        P(19, 2, 3, 4, "#8a6a40");
        return;
      case "trash": // cesto de vime
        P(4, 3, 8, 11, "#8a6a3a"); P(3, 1, 10, 3, "#a07c46");
        for (let k = 0; k < 4; k++) P(4 + k * 2, 4, 1, 10, "#6a4e28");
        if (vazio) P(4, 1, 8, 2, "#1c130c");
        return;
      case "desk": // escrivaninha com livro, pena e vela
        P(1, 0, 30, 10, "#5a3e2a"); P(1, 0, 30, 1, "#6e4e36");
        P(2, 10, 3, 4, "#3b291b"); P(27, 10, 3, 4, "#3b291b");
        P(16, 2, 9, 6, "#e3d3a8"); P(20, 2, 1, 6, "#9a8458"); P(17, 3, 2, 1, "#5a4a32"); P(22, 4, 2, 1, "#5a4a32");
        P(6, -2, 2, 5, "#e8dcc0"); P(6, -4 + (Math.floor(now / 150) % 2), 2, 2, "#ffcf6a");
        P(11, 3, 1, 4, "#e8e0d0");
        if (vazio) P(12, 7, 8, 4, "#1c130c");
        return;
      case "hbed": // catre de palha
        P(1, -1, 14, 30, "#5c3e28"); P(2, 3, 12, 24, "#b8a46a"); P(2, 3, 12, 1, "#cfbc84");
        P(3, 0, 10, 4, "#d8ccaa"); P(2, 14, 12, 1, "#8e7a48");
        return;
      case "dumpster": // carroça
        P(1, -2, 30, 4, "#6a4a2e"); P(1, 2, 30, 10, "#5c3e28"); P(1, 2, 30, 1, "#71503a");
        for (let k = 5; k < 30; k += 7) P(k, 2, 1, 10, "#3e2a1b");
        P(3, 10, 6, 6, "#3a2618"); P(23, 10, 6, 6, "#3a2618"); P(5, 12, 2, 2, "#7a6a58"); P(25, 12, 2, 2, "#7a6a58");
        if (vazio) P(2, -2, 13, 3, "#1c130c");
        return;
    }
    return _drawObjN(g, o, sx, sy, now);
  };
}
