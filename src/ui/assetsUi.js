// =====================================================================
// ASSETS DA INTERFACE (arte original da UI + fontes OFL locais)
// Carrega as molduras (9-slice), os ícones de 16 px, os retratos do
// bestiário e a disposição da árvore de habilidades. Fontes: FontFace,
// todas em assets/fonts (sem CDN). Se algo falhar, a UI continua com
// o que carregou (e as fontes de sistema como reserva).
// =====================================================================

const MOLDURAS = [
  'aba_ativa', 'aba_inativa', 'barra_moldura', 'botao', 'botao_ativo', 'botao_premido', 'faixa_lugar',
  'frasco_cansaco', 'frasco_fome', 'frasco_sede', 'frasco_vazio', 'globo_vazio', 'globo_vida_cheio', 'globo_vigor_cheio',
  'minimapa_moldura', 'painel_couro', 'painel_couro_ouro', 'painel_inferior', 'painel_pedra', 'painel_pedra_tile',
  'pergaminho', 'slot_bloqueado', 'slot_hover', 'slot_normal', 'slot_ok', 'tooltip',
];
for (const r of ['combate', 'sobrevivencia', 'oficios', 'fe', 'lideranca', 'exorcismo']) MOLDURAS.push(`aba_ramo_${r}_ativa`, `aba_ramo_${r}_inativa`);
for (const c of ['sangue', 'verde', 'madeira', 'ouro', 'azul', 'roxo']) for (const e of ['bloqueado', 'disponivel', 'aprendido']) MOLDURAS.push(`no_${c}_${e}`);

const ICONES = [
  'vida', 'vigor', 'fome', 'sede', 'cansaco', 'sangramento', 'doenca', 'frio', 'medo', 'ruido', 'furtivo', 'correr', 'sol', 'lua',
  'solo_sagrado', 'cidade_segura', 'peso', 'atadura', 'pao', 'odre', 'tocha', 'vela', 'porrete', 'adaga', 'espada', 'falcata',
  'maca', 'machado', 'lanca', 'arco', 'besta', 'escudo', 'inventario', 'diario', 'habilidades', 'mapa', 'construir', 'menu',
  'selo', 'reliquia', 'bandeira', 'aldeia', 'fazenda', 'capela', 'mosteiro', 'castelo', 'cidade', 'pantano',
  'turibulo', 'agua_benta', 'rosario', 'lamina_benta',
];

// Retratos do bestiário (pacote de pixel art que o jogo já usa)
const RETRATOS = { comum: 'zombie', inchado: 'zombie_rotting', cavaleiro: 'skeleton_knight', noturno: 'zombie_dark', arauto: 'zombie_ghost', montado: 'skeleton_knight_boss' };

const FONTES = [
  ['Cinzel', 'Cinzel-Regular.ttf', { weight: '400' }],
  ['Cinzel', 'Cinzel-Bold.ttf', { weight: '700' }],
  ['Cinzel', 'Cinzel-Black.ttf', { weight: '900' }],
  ['Alegreya', 'Alegreya-VariableFont_wght.ttf', { weight: '400 900' }],
  ['Alegreya', 'Alegreya-Italic-VariableFont_wght.ttf', { weight: '400 900', style: 'italic' }],
  ['Cormorant Garamond', 'cormorant-garamond-latin-400-italic.woff2', { weight: '400', style: 'italic' }],
  ['UnifrakturMaguntia', 'UnifrakturMaguntia-Book.ttf', { weight: '400' }],
];

function carregarImagem(src) {
  return new Promise((ok) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => { console.warn('[ui] imagem não encontrada:', src); ok(null); };
    im.src = src;
  });
}

export const UI = {
  m: {},          // molduras
  i: {},          // ícones
  retratos: {},
  layoutArvore: {},   // id do nó -> { col, lin, icone }
  iconeRamo: {},      // id do ramo -> ícone
  corRamo: {},        // id do ramo -> cor do vitral
  pronto: false,
  mold(n) { return this.m[n] ?? null; },
  ic(n) { return this.i[n] ?? null; },
};

// Ids do jogo que mudaram de nome em relação ao JSON da árvore
const ALIAS = { resistir_inverno: 'resistir', construcao_base: 'construcao', afiar_reparar: 'afiar', dividir_tarefas: 'oficio_recrutas' };
export const idLayout = (id) => ALIAS[id] ?? id;

export async function carregarUi() {
  const fontes = FONTES.map(async ([familia, arq, desc]) => {
    try { const f = new FontFace(familia, `url(assets/fonts/${arq})`, desc); await f.load(); document.fonts.add(f); }
    catch (e) { console.warn('[ui] fonte não carregou:', arq, e); }
  });
  const molds = MOLDURAS.map(async (n) => { UI.m[n] = await carregarImagem(`assets/ui/molduras/${n}.png`); });
  const ics = ICONES.map(async (n) => { UI.i[n] = await carregarImagem(`assets/ui/icones/${n}.png`); });
  const rets = Object.entries(RETRATOS).map(async ([k, n]) => { UI.retratos[k] = await carregarImagem(`assets/sprites/monstros/${n}.png`); });
  const arvore = (async () => {
    try {
      const d = await (await fetch('assets/ui/arvore_habilidades.json')).json();
      for (const r of d.ramos) {
        UI.iconeRamo[r.id] = r.icone; UI.corRamo[r.id] = r.cor;
        for (const n of r.nos) UI.layoutArvore[n.id] = { col: n.col, lin: n.lin, icone: n.icone };
      }
    } catch (e) { console.warn('[ui] arvore_habilidades.json não carregou', e); }
  })();
  await Promise.all([...fontes, ...molds, ...ics, ...rets, arvore]);
  UI.pronto = true;
}
