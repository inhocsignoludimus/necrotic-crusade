// =====================================================================
// BONECO DO KIT DO GROK (sem uso — guardado para reverter)
// Monta a folha em camadas PNG tingidas pela paleta. Só funciona com as
// camadas no manifesto: veja assets/sprites/_sem_uso_grok/LEIA-ME.md.
// =====================================================================
import { PALETAS } from './paletasKit.js';

const COBERTURAS = new Set(['touca', 'veu', 'coifa', 'capuz']);
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const CINZAS = PALETAS.cinza_indices.map(hex);
const indiceCinza = (r, g, b) => CINZAS.findIndex((c) => c[0] === r && c[1] === g && c[2] === b);

// devolve o canvas da folha (12 quadros de 32×40) ou null se faltar camada
export function montarBonecoKit(assets, v) {
  const sx = v.sexo === 'f' ? 'f' : 'm';
  const camadas = [
    [`corpo_${sx}`, PALETAS.pele[v.pele] ?? PALETAS.pele.clara],
    [`calca_${sx}`, PALETAS.pano[v.corCalca] ?? PALETAS.pano.pardo],
    [`sapatos_${sx}`, PALETAS.couro_sapato],
    [`roupa_${v.roupa}_${sx}`, PALETAS.pano[v.corRoupa] ?? PALETAS.pano.la_crua],
  ];
  if (v.barba) camadas.push([`barba_${v.barba}`, PALETAS.cabelo[v.corCabelo] ?? PALETAS.cabelo.castanho]);
  if (v.cabelo) camadas.push([`cabelo_${v.cabelo}`, COBERTURAS.has(v.cabelo) ? (PALETAS.pano[v.corRoupa] ?? PALETAS.pano.linho) : (PALETAS.cabelo[v.corCabelo] ?? PALETAS.cabelo.castanho)]);
  const base = assets.sprites[`corpo_${sx}`];
  if (!base?.imagens) return null;
  const W = base.imagens[0].width, H = base.imagens[0].height;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H;
  const gt = tmp.getContext('2d', { willReadFrequently: true });
  for (const [k, rampa] of camadas) {
    const sp = assets.sprites[k];
    if (!sp?.imagens) continue;
    gt.clearRect(0, 0, W, H); gt.drawImage(sp.imagens[0], 0, 0);
    const im = gt.getImageData(0, 0, W, H), d = im.data, R = rampa.map(hex);
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const n = indiceCinza(d[i], d[i + 1], d[i + 2]);
      if (n >= 0) { d[i] = R[n][0]; d[i + 1] = R[n][1]; d[i + 2] = R[n][2]; }
    }
    gt.putImageData(im, 0, 0);
    g.drawImage(tmp, 0, 0);
  }
  return c;
}
