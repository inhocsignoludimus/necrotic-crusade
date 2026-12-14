// =====================================================================
// NECROTIC CRUSADE: CRUCIATA MORTUORUM
// PONTO DE ENTRADA — abertura, menus, partida, pausa, morte e salvamento.
// =====================================================================
import { definirEscalaUi } from './ui/ui9.js';
import { carregarAssets } from './assets/carregador.js';
import { gerarArteCodigo } from './render/arteCodigo.js';
import { iniciarLoop } from './nucleo/loop.js';
import { criarEntrada } from './nucleo/entrada.js';
import { Renderizador } from './render/renderizador.js';
import { Menus } from './ui/menus.js';
import { Toque } from './ui/toque.js';
import { criarPartida } from './jogo/partida.js';
import { carregarOpcoes, salvarOpcoes, usarToque } from './jogo/opcoes.js';
import { salvar, lerSave } from './jogo/salvamento.js';
import { carregarUi } from './ui/assetsUi.js';
import { vigiarSeloVibejam } from './ui/seloVibejam.js';
import { som } from './nucleo/som.js';

vigiarSeloVibejam();

const AUTOSALVAR_S = 120;

async function carregarManifesto() {
  // A versão de demonstração em arquivo único embute o manifesto aqui:
  if (window.__MANIFESTO__) return window.__MANIFESTO__;
  const r = await fetch('assets/manifesto.json');
  return r.json();
}

async function iniciar() {
  const canvas = document.getElementById('tela');
  const telaCarregando = document.getElementById('carregando');
  const [assets] = await Promise.all([carregarAssets(await carregarManifesto()), carregarUi()]);
  gerarArteCodigo(assets);   // necróticos, chefe e animais desenhados por código
  const opcoes = carregarOpcoes();
  const entrada = criarEntrada(canvas);
  const render = new Renderizador(canvas, assets, null);
  const toque = new Toque(canvas, entrada);
  let jogo = null, pausado = false, autosalvo = 0;

  const aplicarOpcoes = () => {
    render.dprMax = opcoes.qualidade === 'leve' ? 1 : 2;
    render.redimensionar();
    toque.ligar(usarToque(opcoes) && !!jogo);
    canvas.style.cursor = usarToque(opcoes) ? 'default' : 'none';
    som.definirVolume(opcoes.volume);
    som.definirMusica(opcoes.musica ?? 0.5);
    definirEscalaUi(opcoes.interface ?? 1);
    if (jogo) { jogo.hud.mostrarFps = opcoes.fps; jogo.camera.semTremor = !opcoes.tremor; }
  };

  const menus = new Menus(assets, opcoes, {
    iniciar: (cfg) => comecar(cfg, null),
    carregar: (espaco) => {
      const save = lerSave(espaco);
      if (!save) { menus.titulo(); return; }
      comecar({ espaco, personagem: save.personagem }, save);
    },
    opcoes: (o) => { salvarOpcoes(o); aplicarOpcoes(); },
    continuar: () => { pausado = false; menus.fechar(); },
    salvar: () => (jogo ? salvar(jogo) : false),
    sair: () => { jogo = null; pausado = false; toque.ligar(false); som.ambiente(null); som.musica('menu'); menus.titulo(); },
  });

  // Gera o mundo e começa (a geração leva ~0,6 s: mostra um aviso antes)
  function comecar(cfg, save) {
    menus.fechar();
    const aviso = document.createElement('div');
    aviso.id = 'carregando';
    aviso.innerHTML = save ? `${save.personagem.nome}<br><small>voltando ao dia ${save.dia}…</small>` : 'Necrotic Crusade<br><small>erguendo o mundo…</small>';
    document.body.append(aviso);
    setTimeout(() => {
      jogo = criarPartida({ assets, entrada, render, toque, opcoes, personagem: cfg.personagem, espaco: cfg.espaco, save });
      jogo.loop = loop;
      pausado = false;
      autosalvo = jogo.tempo;
      aplicarOpcoes();
      if (!save) salvar(jogo);
      jogo.hud.avisar(save ? 'Jogo carregado' : `${cfg.personagem.nome}, que Deus te guarde.`);
      window.__jogo = jogo;   // acesso pelo console para testar
      aviso.remove();
    }, 40);
  }

  function atualizar(dt) {
    if (jogo && pausado && menus.ativo && entrada.apertou('Escape') && !jogo.sobrevivencia.morto) { pausado = false; menus.fechar(); }
    if (jogo && !pausado && !menus.ativo) {
      jogo.atualizar(dt);
      if (jogo.pedirPausa) {
        jogo.pedirPausa = false; pausado = true;
        menus.pausa({ nome: jogo.personagem.nome, dia: (jogo.diasVividos ?? 0) + 1 });
      }
      if (jogo.tempo - autosalvo > AUTOSALVAR_S) { autosalvo = jogo.tempo; if (salvar(jogo)) jogo.hud.avisar('Jogo salvo'); }
      if (jogo.sobrevivencia.morto && !jogo.mostrouMorte) {
        jogo.mostrouMorte = true; pausado = true;
        setTimeout(() => menus.morte({ nome: jogo.personagem.nome, dia: (jogo.diasVividos ?? 0) + 1, espaco: jogo.espaco }), 1200);
      }
    }
    entrada.fimDoTick();
  }

  function desenhar(alfa, dt) {
    if (jogo) jogo.desenhar(alfa, dt);
    else { const c = render.ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#10140f'; c.fillRect(0, 0, canvas.width, canvas.height); }
  }

  const loop = iniciarLoop({ atualizar, desenhar });
  aplicarOpcoes();
  // salva ao sair da aba ou fechar a página
  document.addEventListener('visibilitychange', () => { if (document.hidden && jogo && !jogo.sobrevivencia.morto) salvar(jogo); });
  window.addEventListener('pagehide', () => { if (jogo && !jogo.sobrevivencia.morto) salvar(jogo); });

  telaCarregando.remove();
  await menus.abertura();
  som.musica('menu');   // toca assim que o primeiro clique liberar o áudio
  menus.titulo();
}

iniciar().catch((e) => {
  console.error(e);
  const el = document.getElementById('carregando');
  if (el) el.textContent = 'Erro ao iniciar: ' + e.message;
});
