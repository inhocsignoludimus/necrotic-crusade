// =====================================================================
// CHÃO RICO (módulo novo, aditivo) — desenhado uma vez no cache do chunk
//   1. transições: franjas de um chão sobre o vizinho (borda_<chão>, canto_<chão>)
//   2. tom por região: variação grande e suave de claro/escuro (quebra a repetição)
//   3. enfeites: decalques espalhados por tile (enfeites_<chão>)
// Tudo vem do manifesto. Se uma chave não existir ou não tiver PNG, a parte
// correspondente simplesmente não é desenhada. Determinístico (hash2 por tile).
// =====================================================================
import { hash2, criarRuido } from '../util.js';

const LADOS = [            // dx, dy, rotação (a franja do PNG está no lado de cima)
  [0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3],
];
const CANTOS = [           // diagonal, os dois lados que a formam, rotação (o PNG tem o canto em cima à esquerda)
  [-1, -1, 0, 3, 0], [1, -1, 0, 1, 1], [1, 1, 2, 1, 2], [-1, 1, 2, 3, 3],
];

let ruido = null;
let cacheConfig = null;

function config(assets) {
  if (cacheConfig && cacheConfig.assets === assets) return cacheConfig;
  const sp = assets.sprites;
  const cfg = sp.chao_rico ?? {};
  const bordas = new Map();     // chão vizinho -> { lado, canto, sobre:Set, prioridade }
  const enfeites = new Map();   // chão -> { imagens, chance, pesos }
  for (const [id, s] of Object.entries(sp)) {
    if (id.startsWith('borda_') && s.imagens) {
      const chao = id.slice(6);
      // porLado: n -> as imagens vêm em grupos de n por lado (N, L, S, O), já desenhadas com a luz certa (sem girar)
      const canto = sp['canto_' + chao];
      bordas.set(chao, { lado: s.imagens, porLado: s.porLado ?? 0, canto: canto?.imagens ?? null, cantoPorLado: canto?.porLado ?? 0,
        sobre: new Set(s.sobre ?? []), prioridade: s.prioridade ?? 0 });
    } else if (id.startsWith('enfeites_') && s.imagens) {
      const pesos = s.pesos && s.pesos.length === s.imagens.length ? s.pesos : null;
      enfeites.set(id.slice(9), { imagens: s.imagens, chance: s.chance ?? 0.1, pesos, total: pesos ? pesos.reduce((a, b) => a + b, 0) : 0 });
    }
  }
  cacheConfig = {
    assets, bordas, enfeites,
    tinta: cfg.tinta ?? 0,                     // força do tom por região (0 = desliga)
    escala: cfg.escalaTinta ?? 8,              // tamanho das regiões, em tiles
    semTinta: new Set(cfg.semTinta ?? []),     // chãos que não recebem o tom (pisos internos, água)
    corClara: cfg.corClara ?? '255,246,214',
    corEscura: cfg.corEscura ?? '16,22,10',
    pantano: cfg.pantano ?? null,              // { bioma, cor, alfa }: água turva nos biomas desse tipo
  };
  return cacheConfig;
}

function escolher(lista, h) { return lista[Math.min(lista.length - 1, Math.floor(h * lista.length))]; }

// escolhe a imagem da franja: pré-desenhada por lado (sem girar) ou girada
function franja(b, lista, porLado, rot, h) {
  if (porLado && lista.length >= porLado * 4) return { img: lista[rot * porLado + Math.min(porLado - 1, Math.floor(h * porLado))], rot: 0 };
  return { img: escolher(lista, h), rot };
}

function girado(g, img, x, y, T, rot) {
  if (!rot) { g.drawImage(img, x, y, T, T); return; }
  g.save();
  g.translate(x + T / 2, y + T / 2);
  g.rotate(rot * Math.PI / 2);
  g.drawImage(img, -T / 2, -T / 2, T, T);
  g.restore();
}

export function enfeitarChunk(g, mundo, assets, chunk, T) {
  const c = config(assets);
  const n = mundo.n;
  const chaoDe = (tx, ty) => mundo.defChao(tx, ty);

  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const tx = chunk.cx * n + i, ty = chunk.cy * n + j;
      const x = i * T, y = j * T;
      const d = chaoDe(tx, ty);
      const aqui = d.sprite;

      // 1. transições (os vizinhos de prioridade menor primeiro)
      if (c.bordas.size && !(d.solido && !d.agua)) {   // água entra só se o manifesto pedir (sobre)
        const vizinhos = [];
        for (const [dx, dy, rot] of LADOS) {
          const v = chaoDe(tx + dx, ty + dy).sprite;
          const b = v !== aqui && c.bordas.get(v);
          if (b && b.sobre.has(aqui)) vizinhos.push({ b, ...franja(b, b.lado, b.porLado, rot, hash2(tx * 4 + rot, ty, 61)) });
        }
        for (const [dx, dy, l1, l2, rot] of CANTOS) {
          const v = chaoDe(tx + dx, ty + dy).sprite;
          const b = v !== aqui && c.bordas.get(v);
          if (!b || !b.canto || !b.sobre.has(aqui)) continue;
          const a1 = chaoDe(tx + LADOS[l1][0], ty + LADOS[l1][1]).sprite, a2 = chaoDe(tx + LADOS[l2][0], ty + LADOS[l2][1]).sprite;
          if (a1 === v || a2 === v) continue;  // o lado já desenha a franja
          vizinhos.push({ b, ...franja(b, b.canto, b.cantoPorLado, rot, 0) });
        }
        vizinhos.sort((p, q) => p.b.prioridade - q.b.prioridade);
        for (const v of vizinhos) girado(g, v.img, x, y, T, v.rot);
      }

      // 3. enfeites (antes do tom, para o tom cobrir os dois por igual)
      const e = c.enfeites.get(aqui);
      if (e && !mundo.getObj(tx, ty) && hash2(tx, ty, 71) < e.chance) {
        let h = hash2(tx, ty, 73), img;
        if (e.pesos) {
          let alvo = h * e.total, k = 0;
          while (k < e.pesos.length - 1 && alvo >= e.pesos[k]) { alvo -= e.pesos[k]; k++; }
          img = e.imagens[k];
        } else img = escolher(e.imagens, h);
        const espelho = hash2(tx, ty, 79) < 0.5;
        if (espelho) { g.save(); g.translate(x + T, y); g.scale(-1, 1); g.drawImage(img, 0, 0, T, T); g.restore(); }
        else g.drawImage(img, x, y, T, T);
      }
    }
  }

  // 2. tom por região: uma imagem de 1 px por tile, ampliada com suavização
  if (c.tinta > 0) {
    ruido = ruido ?? criarRuido(4242);
    const m = n + 2;
    const tela = document.createElement('canvas');
    tela.width = tela.height = m;
    const tg = tela.getContext('2d');
    const dados = tg.createImageData(m, m);
    const [cr, cg, cb] = c.corClara.split(',').map(Number);
    const [er, eg, eb] = c.corEscura.split(',').map(Number);
    for (let j = 0; j < m; j++) {
      for (let i = 0; i < m; i++) {
        const tx = chunk.cx * n + i - 1, ty = chunk.cy * n + j - 1;
        const d = chaoDe(tx, ty);
        const k = (j * m + i) * 4;
        if (d.agua && c.pantano && ehPantano(mundo, tx, ty, c.pantano.bioma)) {
          const [pr, pg, pb] = c.pantano.cor.split(',').map(Number);
          dados.data[k] = pr; dados.data[k + 1] = pg; dados.data[k + 2] = pb; dados.data[k + 3] = Math.round((c.pantano.alfa ?? 0.4) * 255);
          continue;
        }
        if (d.agua || c.semTinta.has(d.sprite)) { dados.data[k + 3] = 0; continue; }
        const v = ruido.fbm(tx / c.escala, ty / c.escala, 3) * 2 - 1;   // -1..1
        const a = Math.min(1, Math.abs(v) * 1.6) * c.tinta;
        const cor = v > 0 ? [cr, cg, cb] : [er, eg, eb];
        dados.data[k] = cor[0]; dados.data[k + 1] = cor[1]; dados.data[k + 2] = cor[2];
        dados.data[k + 3] = Math.round(a * 255);
      }
    }
    tg.putImageData(dados, 0, 0);
    g.save();
    g.imageSmoothingEnabled = true;
    g.drawImage(tela, -T, -T, m * T, m * T);
    g.restore();
  }
}

// tipo do bioma num tile (mundo.bioma guarda o índice em mundo.biomas)
export function ehPantano(mundo, tx, ty, tipo) {
  if (!mundo.dentro(tx, ty)) return false;
  const b = mundo.biomas[mundo.bioma[ty * mundo.largura + tx]];
  return !!b && b.tipo === tipo;
}

// Paredes com "orientar" giram 90° quando correm na vertical; com "sequencia" a variação
// segue a posição ao longo da parede (desenho que continua de um tile para o outro).
// Devolve null quando o manifesto não pede nada (o renderizador segue como antes).
export function opcoesParede(mundo, assets, def, tx, ty) {
  const s = assets.sprites[def.sprite];
  if (!s || !(s.orientar || s.sequencia)) return null;
  const parede = (o) => o === def.id;
  const vertical = !!s.orientar && (parede(mundo.getObj(tx, ty - 1)) || parede(mundo.getObj(tx, ty + 1)))
    && !(parede(mundo.getObj(tx - 1, ty)) || parede(mundo.getObj(tx + 1, ty)));
  const n = s.imagens?.length ?? 1;
  const pos = vertical ? ty : tx;
  const variacao = s.sequencia ? ((((pos % n) + n) % n) + 0.5) / n : hash2(tx, ty, 5);
  return { rot: vertical ? Math.PI / 2 : 0, variacao };
}
