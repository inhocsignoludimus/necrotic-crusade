// =====================================================================
// MENUS (HTML por cima do canvas: digita nome, sliders, toque no celular)
//   abertura do estúdio -> título -> seleção de personagem / carregar / opções
//   em jogo: pausa (Esc ou ☰) e tela de morte
// A arte (logo do estúdio, logo do jogo, fundo) entra pelo manifesto:
// ui_abertura, ui_logo, ui_fundo_titulo. Sem arte, usa o texto provisório.
// =====================================================================
import { mostrarHistoria } from './historia.js';
import { ORIGENS, NOMES_SUGERIDOS } from '../jogo/origens.js';
import { listarSaves, apagarSave } from '../jogo/salvamento.js';
import { NOS } from '../jogo/habilidades.js';
import { ITENS } from '../jogo/itens.js';
import { ARMAS, ESCUDOS } from '../jogo/armas.js';
import { CONFIG } from '../config.js';
import { quadroVestido } from '../render/armadura.js';
import { folhaDe, visualPadrao, OPCOES_KIT, NOMES_KIT, KIT_ORIGEM, converterVisual } from '../render/boneco.js';
import { PALETAS } from '../render/paletasKit.js';

const CSS = `
#menus { position: fixed; inset: 0; z-index: 10; display: none; color: #e8dcc0;
  font: 16px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; }
#menus.ativo { display: grid; place-items: center; }
#menus .fundo { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 35%, #2a2418 0%, #120f0a 70%); }
#menus .fundo.img { background-size: cover; background-position: center; }
#menus .fundo.translucido { background: rgba(8,6,4,0.72); }
#menus .caixa { position: relative; width: min(920px, 94vw); max-height: 92vh; overflow: auto; padding: clamp(18px, 3vw, 34px);
  background: rgba(28,24,18,0.94); border: 2px solid #6a5636; box-shadow: inset 0 0 0 5px rgba(200,170,110,0.12), 0 20px 60px rgba(0,0,0,0.6); }
#menus .estreita { width: min(420px, 92vw); text-align: center; }
#menus h1 { font: 900 clamp(28px, 4.6vw, 50px)/1.05 Cinzel, "Palatino Linotype", Georgia, serif; color: #e8c879; margin: 0; letter-spacing: 0.5px; text-wrap: balance; }
#menus h2 { font: 600 24px "Palatino Linotype", "Book Antiqua", Georgia, serif; margin: 0 0 14px; }
#menus .sub { font: 400 clamp(20px, 3vw, 30px) UnifrakturMaguntia, "Palatino Linotype", Georgia, serif; color: #b9ab8c; margin: 6px 0 26px; }
#menus .rodape { position: absolute; bottom: 14px; left: 0; right: 0; text-align: center; font-size: 13px; color: #8f8570; }
#menus button { font: 600 16px system-ui, sans-serif; color: #efe3c4; background: rgba(232,220,192,0.08); border: 1px solid #8a7650;
  padding: 12px 18px; min-height: 46px; cursor: pointer; width: 100%; margin: 6px 0; }
#menus button:hover:not(:disabled), #menus button:focus-visible { background: rgba(232,210,150,0.2); border-color: #e0c98a; outline: none; }
#menus button:disabled { opacity: 0.4; cursor: default; }
#menus button.prim { background: #8a6a2a; border-color: #e0c070; color: #fff8e0; }
#menus .linha { display: flex; gap: 10px; flex-wrap: wrap; }
#menus .linha > * { flex: 1 1 140px; }
#menus .grade { display: grid; grid-template-columns: 220px minmax(0,1fr); gap: 22px; }
@media (max-width: 680px) { #menus .grade { grid-template-columns: minmax(0,1fr); } }
#menus .previa { display: grid; place-items: center; background: rgba(0,0,0,0.35); border: 1px solid rgba(200,170,110,0.25); padding: 10px; }
#menus .previa canvas { image-rendering: pixelated; width: 128px; height: 160px; }
#menus .setas { display: flex; gap: 8px; width: 100%; }
#menus .setas button { margin: 4px 0; }
#menus .amostras { display: flex; gap: 5px; flex-wrap: wrap; margin: 2px 0 4px; }
#menus .amostras button { width: 24px; height: 24px; min-width: 0; padding: 0; margin: 0; border-radius: 4px; border: 2px solid rgba(0,0,0,0.5); }
#menus .amostras button.sel { border-color: #e8c86a; box-shadow: 0 0 0 1px #000; }
#menus .opcs { display: flex; gap: 4px; }
#menus .opcs button { flex: 1; margin: 2px 0; padding: 6px 4px; font-size: 15px; min-height: 40px; }
#menus .opcs button.sel { background: rgba(201,162,60,0.35); border-color: #e8c86a; }
#menus .rot { font-size: 14px; color: #a99d84; margin-top: 6px; }
#menus .caixa:has(.acoes) { padding-bottom: 0; }
#menus .acoes { position: sticky; bottom: 0; margin: 16px calc(-1 * clamp(18px, 3vw, 34px)) 0; box-sizing: border-box; padding: 8px clamp(18px, 3vw, 34px) 10px; background: rgba(24,20,15,0.98); border-top: 1px solid #6a5636; z-index: 2; }
@media (max-height: 600px) { #menus .rodape { display: none; } #menus .caixa { max-height: calc(100vh - 16px); } #menus .acoes button { min-height: 40px; padding: 8px; margin: 2px 0; } #menus .previa canvas { width: 96px; height: 120px; } }
#menus input[type=text] { font: 16px system-ui, sans-serif; width: 100%; padding: 10px 12px; min-height: 44px; color: #efe3c4;
  background: rgba(0,0,0,0.4); border: 1px solid #8a7650; box-sizing: border-box; }
#menus label { display: block; font-size: 14px; color: #b9ab8c; margin: 12px 0 4px; }
#menus .origens { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
#menus .origem { text-align: left; padding: 10px 12px; margin: 0; font-weight: 400; }
#menus .origem b { display: block; font: 600 16px "Palatino Linotype", Georgia, serif; }
#menus .origem small { color: #b9ab8c; font-size: 13.5px; }
#menus .origem.sel { background: rgba(201,162,60,0.25); border-color: #f0d070; }
#menus .kit { font-size: 13px; color: #cfc2a2; margin-top: 8px; min-height: 40px; }
#menus .slot { text-align: left; display: flex; gap: 12px; align-items: center; }
#menus .slot canvas { image-rendering: pixelated; width: 32px; height: 40px; flex: none; }
#menus .slot span { flex: 1; }
#menus .slot small { display: block; color: #9a8f78; font-weight: 400; }
#menus .op { display: grid; grid-template-columns: minmax(0,1fr) 180px; gap: 10px; align-items: center; padding: 6px 0; border-bottom: 1px solid rgba(200,170,110,0.12); text-align: left; }
#menus .op select, #menus .op input[type=range] { width: 100%; min-height: 36px; font-size: 15px; background: #1c1812; color: #efe3c4; border: 1px solid #8a7650; }
#menus .op input[type=checkbox] { width: 24px; height: 24px; justify-self: end; }
/* abertura do estúdio: o selo acende no escuro, pisca como vela e a luz se apaga */
#abertura { position: fixed; inset: 0; z-index: 20; background: #000; display: flex; align-items: center; justify-content: center; text-align: center; cursor: pointer; }
#abertura .marca { opacity: 0; filter: brightness(1.6); transition: opacity 1.4s ease, filter 1.6s ease; }
#abertura.acende .marca { opacity: 1; filter: brightness(1); }
#abertura.apaga .marca { opacity: 0; filter: brightness(0.2); transition: opacity 1.5s ease, filter 1.5s ease; }
#abertura .selo { display: block; margin: 0 auto; width: min(300px, 52vw, 40vh); filter: drop-shadow(0 0 28px rgba(255,140,80,.45)) drop-shadow(0 6px 10px rgba(0,0,0,.8)); }
#abertura.acende .selo { animation: chamaSelo 4.2s ease-in-out forwards; }
@keyframes chamaSelo {
  0% { filter: brightness(1.25) drop-shadow(0 0 40px rgba(255,160,90,.7)); }
  55% { filter: brightness(1) drop-shadow(0 0 26px rgba(255,140,80,.45)); }
  62% { filter: brightness(.55) drop-shadow(0 0 6px rgba(255,140,80,.15)); }
  66% { filter: brightness(1) drop-shadow(0 0 24px rgba(255,140,80,.45)); }
  100% { filter: brightness(.85) drop-shadow(0 0 18px rgba(255,130,70,.3)); } }
#abertura .nome { font: 700 clamp(26px, 5vw, 44px) Cinzel, serif; letter-spacing: .14em; color: #efe4d0; margin-top: 22px; text-shadow: 0 0 18px rgba(255,210,150,.35); }
#abertura .ludimus { font: 400 clamp(14px, 2.4vw, 20px) Cinzel, serif; letter-spacing: .6em; padding-left: .6em; color: #c0473a; margin-top: 6px; }
#abertura .lema { font: italic 400 clamp(16px, 2.4vw, 21px) "Cormorant Garamond", Alegreya, serif; color: #9a8e7c; margin-top: 12px; }
#abertura .apresenta { font: 400 15px Cinzel, serif; letter-spacing: .5em; color: #7c7062; margin-top: 26px; opacity: 0; transition: opacity 1.2s; }
#abertura.apresentando .apresenta { opacity: 1; }
@media (max-height: 480px) { #abertura .selo { width: min(160px, 34vh); } #abertura .nome { margin-top: 8px; } }
`;

function el(tag, attrs = {}, filhos = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null) continue;
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) e.addEventListener(ev, fn);
    else if (k === 'texto') e.textContent = v;
    else e.setAttribute(k, v);
  }
  for (const f of [].concat(filhos)) if (f) e.append(f);
  return e;
}

export class Menus {
  constructor(assets, opcoes, chamadas) {
    this.assets = assets;
    this.opcoes = opcoes;
    this.f = chamadas;   // { iniciar, carregar, opcoes, continuar, salvar, sair }
    const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
    this.raiz = el('div', { id: 'menus' });
    document.body.append(this.raiz);
    this.aberto = false;
    this.anim = 0;
  }

  get ativo() { return this.aberto; }

  mostrar(conteudo, { fundo = 'titulo' } = {}) {
    this.raiz.replaceChildren();
    const f = el('div', { class: 'fundo' + (fundo === 'jogo' ? ' translucido' : '') });
    const img = this.assets.sprites.ui_fundo_titulo?.imagens?.[0];
    if (fundo === 'titulo' && img) { f.classList.add('img'); f.style.backgroundImage = `url(${img.src})`; }
    this.raiz.append(f, conteudo);
    this.raiz.classList.add('ativo');
    this.aberto = true;
    const b = conteudo.querySelector('button:not(:disabled)'); if (b && !('ontouchstart' in window)) b.focus();
  }

  fechar() { this.raiz.classList.remove('ativo'); this.raiz.replaceChildren(); this.aberto = false; cancelAnimationFrame(this.anim); }

  // ---------- abertura do estúdio ----------
  abertura() {
    return new Promise((ok) => {
      const a = el('div', { id: 'abertura', 'aria-label': 'In Hoc Signo Ludimus apresenta' }, [
        el('div', { class: 'marca' }, [
          el('img', { class: 'selo', src: 'assets/ui/estudio/selo.png', alt: 'Selo In Hoc Signo Ludimus' }),
          el('div', { class: 'nome', texto: 'IN HOC SIGNO' }),
          el('div', { class: 'ludimus', texto: 'LUDIMUS' }),
          el('div', { class: 'lema', texto: 'neste sinal, jogamos' }),
          el('div', { class: 'apresenta', texto: 'apresenta' }),
        ]),
      ]);
      document.body.append(a);
      let fim = false;
      const relogios = [];
      const terminar = () => {
        if (fim) return; fim = true; relogios.forEach(clearTimeout);
        window.removeEventListener('keydown', terminar); a.remove(); ok();
      };
      requestAnimationFrame(() => requestAnimationFrame(() => a.classList.add('acende')));
      relogios.push(setTimeout(() => a.classList.add('apresentando'), 2200));
      relogios.push(setTimeout(() => a.classList.add('apaga'), 5200));
      relogios.push(setTimeout(terminar, 6900));
      a.addEventListener('pointerdown', terminar);   // toque ou clique pula
      window.addEventListener('keydown', terminar);
    });
  }

  // ---------- título ----------
  titulo() {
    const saves = listarSaves().filter((s) => !s.vazio).sort((a, b) => b.quando - a.quando);
    const logo = this.assets.sprites.ui_logo?.imagens?.[0];
    const caixa = el('div', { class: 'caixa estreita' }, [
      logo ? el('img', { src: logo.src, style: 'max-width:100%;image-rendering:pixelated;margin-bottom:8px' })
        : el('h1', { texto: 'Necrotic Crusade' }),
      el('div', { class: 'sub', texto: 'Cruciata Mortuorum' }),
      el('p', { style: 'margin:2px 0 12px;font-style:italic;opacity:.85;font-size:1.05em', texto: 'RPG de sobrevivência: evolua seu cruzado, recrute companheiros e quebre o rito.' }),
      saves.length ? el('button', { class: 'prim', texto: `Continuar — ${saves[0].nome}, dia ${saves[0].dia}`, on: { click: () => this.f.carregar(saves[0].espaco) } }) : null,
      el('button', { class: saves.length ? '' : 'prim', texto: 'Novo jogo', on: { click: () => { this.fechar(); mostrarHistoria(this.assets).then(() => this.selecao()); } } }),
      el('button', { texto: 'Carregar', disabled: saves.length ? undefined : 'true', on: { click: () => this.carregar(() => this.titulo()) } }),
      el('button', { texto: 'Opções', on: { click: () => this.telaOpcoes(() => this.titulo()) } }),
    ]);
    this.mostrar(el('div', {}, [caixa, el('div', { class: 'rodape', texto: 'In Hoc Signo Ludimus · Rodrigo Torquato Mazzoli · VibeJam 2026 · arte em pixel do Outremer (mesmo estúdio)' })]));
  }

  // ---------- seleção de personagem ----------
  selecao() {
    const pers = Object.keys(this.assets.sprites).filter((k) => k.startsWith('pers_'));
    let iPers = pers.indexOf(ORIGENS[0].sprite), origem = ORIGENS[0];
    let nome = NOMES_SUGERIDOS[Math.floor(Math.random() * NOMES_SUGERIDOS.length)];
    const saves = listarSaves();
    let espaco = (saves.find((s) => s.vazio) ?? saves[0]).espaco;

    const cv = el('canvas', { width: 32, height: 40 });
    // aparência montada com o kit do Grok: sexo, pele, cabelo (estilo e cor), barba e roupa (estilo e cor)
    const NOMES_H = ['Bernardo', 'Godofredo', 'Tomás', 'Afonso', 'Martim', 'Raimundo', 'Gonçalo', 'Vasco'];
    const NOMES_M = ['Inês', 'Urraca', 'Leonor', 'Teresa', 'Sancha', 'Mafalda', 'Brites', 'Constança'];
    let visual = visualPadrao(NOMES_M.includes(nome) ? 'f' : 'm', origem.id);
    const caixaAparencia = el('div', {});
    const desenharAparencia = () => {
      const opcs = (pares, atual, fn) => el('div', { class: 'opcs' }, pares.map(([v, t]) => el('button', { class: v === atual ? 'sel' : '', texto: t, on: { click: () => { fn(v); desenharAparencia(); } } })));
      const amostras = (ids, atual, rampas, nomes, fn) => el('div', { class: 'amostras' }, ids.map((k) => el('button', { class: k === atual ? 'sel' : '', title: nomes[k], 'aria-label': nomes[k], style: `background:${rampas[k][3]}`, on: { click: () => { fn(k); desenharAparencia(); } } })));
      const ciclo = (rot, lista, atual, nomes, fn) => el('div', { class: 'opcs' }, [
        el('button', { texto: '◀', 'aria-label': rot + ' anterior', on: { click: () => { fn(lista[(lista.indexOf(atual) + lista.length - 1) % lista.length]); desenharAparencia(); } } }),
        el('button', { texto: `${rot}: ${nomes[String(atual)]}`, style: 'flex:4' }),
        el('button', { texto: '▶', 'aria-label': rot + ' seguinte', on: { click: () => { fn(lista[(lista.indexOf(atual) + 1) % lista.length]); desenharAparencia(); } } }),
      ]);
      const cabelos = visual.sexo === 'f' ? OPCOES_KIT.cabeloF : OPCOES_KIT.cabeloM;
      caixaAparencia.replaceChildren(
        opcs([['m', 'Homem'], ['f', 'Mulher']], visual.sexo, (v) => {
          if (v === visual.sexo) return;
          visual = { ...visualPadrao(v, origem.id), pele: visual.pele, corCabelo: visual.corCabelo };
          const lista = v === 'f' ? NOMES_M : NOMES_H;
          if (!lista.includes(nome)) { nome = lista[Math.floor(Math.random() * lista.length)]; inputNome.value = nome; }
        }),
        el('div', { class: 'rot', texto: `Pele: ${NOMES_KIT.pele[visual.pele]}` }), amostras(OPCOES_KIT.pele, visual.pele, PALETAS.pele, NOMES_KIT.pele, (k) => { visual.pele = k; }),
        ciclo('Cabelo', cabelos, visual.cabelo, NOMES_KIT.cabelo, (k) => { visual.cabelo = k; }),
        el('div', { class: 'rot', texto: `Cor do cabelo: ${NOMES_KIT.corCabelo[visual.corCabelo]}` }), amostras(OPCOES_KIT.corCabelo, visual.corCabelo, PALETAS.cabelo, NOMES_KIT.corCabelo, (k) => { visual.corCabelo = k; }),
        ...(visual.sexo === 'm' ? [ciclo('Barba', OPCOES_KIT.barba, visual.barba, NOMES_KIT.barba, (k) => { visual.barba = k; })] : []),
        ciclo('Roupa', OPCOES_KIT.roupa, visual.roupa, NOMES_KIT.roupa, (k) => { visual.roupa = k; }),
        el('div', { class: 'rot', texto: `Cor da roupa: ${NOMES_KIT.pano[visual.corRoupa]}` }), amostras(OPCOES_KIT.pano, visual.corRoupa, PALETAS.pano, NOMES_KIT.pano, (k) => { visual.corRoupa = k; }),
      );
    };
    const inputNome = el('input', { type: 'text', maxlength: '20', value: nome, 'aria-label': 'Nome', on: { input: (e) => { nome = e.target.value; } } });
    const kit = el('div', { class: 'kit' });
    const lista = el('div', { class: 'origens' });
    const desenharKit = () => {
      const k = [`Na mão: ${ARMAS[origem.arma].nome}`, origem.escudo ? ESCUDOS[origem.escudo].nome : null,
        ...origem.kit.map(([id, q]) => `${ITENS[id].nome}${q > 1 ? ' ×' + q : ''}`)].filter(Boolean).join(' · ');
      kit.replaceChildren(el('div', { texto: origem.desc }), el('div', { texto: k, style: 'color:#9a8f78;margin-top:4px' }),
        el('div', { texto: `Habilidade inicial: ${NOS[origem.no].nome}`, style: 'color:#e0c070;margin-top:4px' }));
    };
    const desenharOrigens = () => {
      lista.replaceChildren(...ORIGENS.map((o) => el('button', { class: 'origem' + (o === origem ? ' sel' : ''), on: { click: () => {
        origem = o; iPers = Math.max(0, pers.indexOf(o.sprite)); desenharOrigens(); desenharKit();
        Object.assign(visual, { roupa: visual.sexo === 'f' && KIT_ORIGEM[o.id].roupa === 'tunica' ? 'vestido' : KIT_ORIGEM[o.id].roupa, corRoupa: KIT_ORIGEM[o.id].corRoupa, corCalca: KIT_ORIGEM[o.id].corCalca });
        if (o.id === 'frade' && visual.sexo === 'm') visual.cabelo = 'tonsura';
        desenharAparencia();
      } } }, [el('b', { texto: o.nome }), el('small', { texto: NOS[o.no].nome })])));
    };
    desenharOrigens(); desenharKit();

    const slots = el('div', { class: 'linha' }, saves.map((s) => el('button', {
      class: s.espaco === espaco ? 'prim' : '', 'data-e': s.espaco,
      texto: s.vazio ? `Espaço ${s.espaco} — vazio` : `Espaço ${s.espaco} — ${s.nome} (será apagado)`,
      on: { click: (ev) => { espaco = s.espaco; slots.querySelectorAll('button').forEach((b) => b.classList.toggle('prim', Number(b.dataset.e) === espaco)); } },
    })));

    const caixa = el('div', { class: 'caixa' }, [
      el('h2', { texto: 'Novo sobrevivente' }),
      el('div', { class: 'grade' }, [
        el('div', {}, [
          el('div', { class: 'previa' }, cv),
          caixaAparencia,
          el('label', { texto: 'Nome' }), inputNome,
        ]),
        el('div', {}, [el('label', { texto: 'Origem', style: 'margin-top:0' }), lista, kit, el('label', { texto: 'Espaço de salvamento' }), slots]),
      ]),
      el('div', { class: 'linha acoes' }, [
        el('button', { texto: 'Voltar', on: { click: () => this.titulo() } }),
        el('button', { class: 'prim', texto: 'Começar', on: { click: () => {
          apagarSave(espaco);
          this.f.iniciar({ espaco, personagem: { nome: nome.trim() || 'Sem-Nome', sprite: pers[iPers], origem: origem.id, visual: { ...visual } } });
        } } }),
      ]),
    ]);
    desenharAparencia();
    this.mostrar(caixa);
    // prévia animada: andando de frente
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    let t = 0;
    const animar = () => {
      t++;
      const { s: spr, id } = folhaDe(this.assets, pers[iPers], visual);
      g.clearRect(0, 0, 32, 40);
      if (spr?.imagens) {
        // anda de frente e de vez em quando vira para os lados e de costas (para ver o cabelo)
        const dir = [0, 0, 2, 3, 1][Math.floor(t / 96) % 5], q = [1, 0, 2, 0][Math.floor(t / 12) % 4];
        g.drawImage(spr.folha ? quadroVestido(spr, id, dir * 3 + q, dir, {}, null) : spr.imagens[0], 0, 0, 32, 40, 0, 0, 32, 40);
      }
      this.anim = requestAnimationFrame(animar);
    };
    cancelAnimationFrame(this.anim); animar();
  }

  // ---------- carregar ----------
  carregar(voltar) {
    const saves = listarSaves();
    const linhas = saves.map((s) => {
      if (s.vazio) return el('button', { class: 'slot', disabled: 'true' }, [el('span', { texto: `Espaço ${s.espaco} — vazio` })]);
      const cv = el('canvas', { width: 32, height: 40 });
      { const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; const f = folhaDe(this.assets, s.sprite, converterVisual(s.visual)); g.drawImage(quadroVestido(f.s, f.id, 0, 0, {}, null), 0, 0, 32, 40, 0, 0, 32, 40); }
      const quando = new Date(s.quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
      const nomeOrigem = ORIGENS.find((o) => o.id === s.origem)?.nome ?? '';
      return el('div', { class: 'linha' }, [
        el('button', { class: 'slot', style: 'flex:4', on: { click: () => this.f.carregar(s.espaco) } }, [cv,
          el('span', {}, [document.createTextNode(`${s.nome} — ${nomeOrigem}`), el('small', { texto: `Dia ${s.dia} · salvo em ${quando}` })])]),
        el('button', { texto: 'Apagar', style: 'flex:1', on: { click: () => { if (this.confirmando === s.espaco) { apagarSave(s.espaco); this.confirmando = null; this.carregar(voltar); } else { this.confirmando = s.espaco; this.carregar(voltar); } } } }),
      ]);
    });
    if (this.confirmando) linhas.push(el('div', { texto: 'Clique em Apagar de novo para confirmar.', style: 'color:#e07a5a;font-size:13px;margin-top:6px' }));
    this.mostrar(el('div', { class: 'caixa', style: 'width:min(620px,94vw)' }, [el('h2', { texto: 'Carregar' }), ...linhas,
      el('button', { texto: 'Voltar', style: 'margin-top:14px', on: { click: () => { this.confirmando = null; voltar(); } } })]));
  }

  // ---------- opções ----------
  telaOpcoes(voltar, emJogo = false) {
    const o = this.opcoes;
    const mudar = (k, v) => { o[k] = v; this.f.opcoes(o); };
    const faixa = (k, min, max, passo) => el('input', { type: 'range', min, max, step: passo, value: o[k], on: { input: (e) => mudar(k, Number(e.target.value)) } });
    const marca = (k) => { const c = el('input', { type: 'checkbox', on: { change: (e) => mudar(k, e.target.checked) } }); c.checked = o[k]; return c; };
    const escolha = (k, pares) => { const s = el('select', { on: { change: (e) => mudar(k, isNaN(Number(e.target.value)) ? e.target.value : Number(e.target.value)) } }, pares.map(([v, t]) => el('option', { value: v, texto: t }))); s.value = String(o[k]); return s; };
    const op = (rotulo, ctrl) => el('div', { class: 'op' }, [el('span', { texto: rotulo }), ctrl]);
    this.mostrar(el('div', { class: 'caixa', style: 'width:min(560px,94vw)' }, [
      el('h2', { texto: 'Opções' }),
      op('Volume geral', faixa('volume', 0, 1, 0.05)),
      op('Música', faixa('musica', 0, 1, 0.05)),
      op('Tamanho da interface', escolha('interface', [[0.85, 'Pequeno'], [1, 'Normal'], [1.15, 'Grande']])),
      op('Zoom inicial da câmera', escolha('zoomInicial', CONFIG.ZOOM_DEGRAUS.map((z) => [z, z + '×']))),
      op('Tremor de tela', marca('tremor')),
      op('Dicas de controle', marca('dicas')),
      op('Mira assistida no computador', marca('miraAssistida')),
      op('Controles de toque', escolha('toque', [['auto', 'Automático'], ['sempre', 'Sempre'], ['nunca', 'Nunca']])),
      op('Qualidade', escolha('qualidade', [['alta', 'Alta (tela nítida)'], ['leve', 'Leve (celular fraco)']])),
      op('Mostrar FPS', marca('fps')),
      el('button', { texto: 'Voltar', style: 'margin-top:16px', on: { click: voltar } }),
    ]), { fundo: emJogo ? 'jogo' : 'titulo' });
  }

  // ---------- pausa ----------
  pausa(info) {
    this.mostrar(el('div', { class: 'caixa estreita' }, [
      el('h2', { texto: 'Pausa' }),
      el('div', { texto: `${info.nome} · dia ${info.dia}`, style: 'color:#9a8f78;margin-bottom:10px' }),
      el('button', { class: 'prim', texto: 'Continuar', on: { click: () => this.f.continuar() } }),
      el('button', { texto: 'Salvar', on: { click: (e) => { const ok = this.f.salvar(); e.target.textContent = ok ? 'Salvo ✓' : 'Não deu para salvar'; } } }),
      el('button', { texto: 'Opções', on: { click: () => this.telaOpcoes(() => this.pausa(info), true) } }),
      el('button', { texto: 'Salvar e sair para o título', on: { click: () => { this.f.salvar(); this.f.sair(); } } }),
    ]), { fundo: 'jogo' });
  }

  // ---------- morte ----------
  morte(info) {
    this.mostrar(el('div', { class: 'caixa estreita' }, [
      el('h1', { texto: 'Requiescat', style: 'font-size:44px' }),
      el('div', { class: 'sub', texto: `${info.nome} sobreviveu ${info.dia} dia${info.dia > 1 ? 's' : ''}.` }),
      el('button', { class: 'prim', texto: 'Carregar o último salvamento', on: { click: () => this.f.carregar(info.espaco) } }),
      el('button', { texto: 'Novo sobrevivente', on: { click: () => this.selecao() } }),
      el('button', { texto: 'Título', on: { click: () => this.f.sair() } }),
    ]), { fundo: 'jogo' });
  }
}
