// =====================================================================
// HISTÓRIA DE ABERTURA — 6 quadros antes da seleção de personagem.
// Imagens pelo manifesto (ui_historia_1..6). Sem imagem, o quadro fica
// escuro e só o texto aparece.
// Clique / Espaço / Enter: avança (se o texto ainda está surgindo, mostra
// tudo). Esc: pula a história. Fontes OFL locais (Cinzel, UnifrakturMaguntia).
// =====================================================================

export const HISTORIA = [
  { texto: 'Europa, 1190 d.C.', estilo: 'data' },
  { texto: 'Os reis tomaram a cruz e partiram para o Oriente. Com eles foram os cavaleiros, a espada e a lei.' },
  { texto: 'Na terra que ficou, homens sem temor a Deus fecharam as igrejas, expulsaram os monges e saquearam os túmulos em busca de ouro.' },
  { texto: 'Os sinos se calaram. E os mortos não ficaram em suas covas.' },
  { texto: 'Onde a fé se apagou, a peste avança. Só a terra consagrada ainda resiste.' },
  { texto: 'Non moriar, sed vivam.', extra: 'Sobreviva.', estilo: 'final' },
];

const CSS = `
#historia { position: fixed; inset: 0; z-index: 30; background: #000; overflow: hidden; cursor: pointer; user-select: none; }
#historia .quadro { position: absolute; inset: 0; background: #000 center / cover no-repeat; opacity: 0;
  transition: opacity 1.1s ease; transform: scale(1.0); }
#historia .quadro.vis { opacity: 1; animation: hist-zoom 14s linear forwards; }
@keyframes hist-zoom { from { transform: scale(1.0); } to { transform: scale(1.06); } }
#historia .veu { position: absolute; left: 0; right: 0; bottom: 0; height: 46%;
  background: linear-gradient(to top, rgba(6,4,2,0.92) 0%, rgba(6,4,2,0.7) 45%, rgba(6,4,2,0) 100%); pointer-events: none; }
#historia .texto { position: absolute; left: 50%; bottom: 11vh; transform: translateX(-50%); width: min(1100px, 86vw);
  text-align: center; color: #efe3c4; font: 700 clamp(18px, 2.3vw, 34px)/1.45 Cinzel, Georgia, serif; letter-spacing: 0.5px;
  text-shadow: 0 2px 0 #000, 0 0 18px rgba(0,0,0,0.9); opacity: 0; transition: opacity 1.2s ease 0.5s; text-wrap: balance; }
#historia .texto.vis { opacity: 1; }
#historia .texto.data { font: 400 clamp(40px, 5.4vw, 84px)/1.1 UnifrakturMaguntia, Georgia, serif; color: #e8c879; letter-spacing: 1px; }
#historia .texto.final { font: 400 clamp(40px, 5vw, 78px)/1.1 UnifrakturMaguntia, Georgia, serif; color: #e8c879; }
#historia .texto .extra { display: block; margin-top: 0.4em; font: 900 clamp(20px, 2.4vw, 36px) Cinzel, Georgia, serif; color: #efe3c4; letter-spacing: 4px; }
#historia .dica { position: absolute; left: 22px; bottom: 16px; font: 400 13px Cinzel, Georgia, serif; color: rgba(232,220,192,0.55); }
#historia .pontos { position: absolute; left: 50%; bottom: 18px; transform: translateX(-50%); display: flex; gap: 8px; }
#historia .pontos i { width: 8px; height: 8px; background: rgba(232,220,192,0.25); transform: rotate(45deg); }
#historia .pontos i.on { background: #e8c879; }
#historia.saindo { transition: opacity 0.8s ease; opacity: 0; }
`;

export function mostrarHistoria(assets) {
  return new Promise((ok) => {
    if (!document.getElementById('css-historia')) {
      const st = document.createElement('style'); st.id = 'css-historia'; st.textContent = CSS; document.head.append(st);
    }
    const raiz = document.createElement('div'); raiz.id = 'historia';
    raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-label', 'História de abertura');
    const quadros = HISTORIA.map((_, i) => {
      const q = document.createElement('div'); q.className = 'quadro';
      const img = assets?.sprites?.[`ui_historia_${i + 1}`]?.imagens?.[0];
      if (img) q.style.backgroundImage = `url(${img.src})`;
      raiz.append(q); return q;
    });
    const veu = document.createElement('div'); veu.className = 'veu';
    const texto = document.createElement('div'); texto.className = 'texto'; texto.setAttribute('aria-live', 'polite');
    const pontos = document.createElement('div'); pontos.className = 'pontos';
    HISTORIA.forEach(() => pontos.append(document.createElement('i')));
    const dica = document.createElement('div'); dica.className = 'dica';
    dica.textContent = ('ontouchstart' in window) ? 'Toque para continuar' : 'Clique, Espaço ou Enter para continuar · Esc pula';
    raiz.append(veu, texto, pontos, dica);
    document.body.append(raiz);

    let i = -1, t0 = 0, fim = false;
    const ir = (n) => {
      if (i >= 0) quadros[i].classList.remove('vis');
      i = n; t0 = performance.now();
      quadros[i].classList.add('vis');
      const h = HISTORIA[i];
      texto.className = 'texto' + (h.estilo ? ' ' + h.estilo : '');
      texto.textContent = h.texto;
      if (h.extra) { const e = document.createElement('span'); e.className = 'extra'; e.textContent = h.extra; texto.append(e); }
      [...pontos.children].forEach((p, k) => p.classList.toggle('on', k === i));
      requestAnimationFrame(() => requestAnimationFrame(() => texto.classList.add('vis')));
    };
    const sair = () => {
      if (fim) return; fim = true;
      window.removeEventListener('keydown', tecla, true);
      raiz.classList.add('saindo');
      setTimeout(() => { raiz.remove(); ok(); }, 800);
    };
    const avancar = () => {
      if (fim) return;
      // ainda surgindo: o primeiro toque só termina o fade
      if (performance.now() - t0 < 900 && !texto.dataset.pronto) { texto.style.transition = 'none'; texto.dataset.pronto = '1'; requestAnimationFrame(() => { texto.style.transition = ''; }); return; }
      delete texto.dataset.pronto;
      if (i + 1 < HISTORIA.length) ir(i + 1); else sair();
    };
    const tecla = (e) => {
      if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); sair(); }
      else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) avancar(); }
    };
    window.addEventListener('keydown', tecla, true);
    raiz.addEventListener('pointerdown', (e) => { e.preventDefault(); avancar(); });
    ir(0);
  });
}
