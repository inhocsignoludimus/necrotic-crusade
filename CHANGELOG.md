# Changelog

## v8.8 — Leitura, níveis e um começo mais justo — 14 dez 2026
- Interface maior no PC: a escala acompanha a janela em degraus de 0,25 (antes só subia em números inteiros e ficava em 1× em notebooks). Nova opção "Tamanho da interface" (Pequeno, Normal, Grande). Textos miúdos e avisos ficaram maiores e com fundo.
- Níveis do personagem: XP por necrótico abatido, capítulo concluído, chefe, companheiro recrutado e lugar novo. Barra "Nível" abaixo do relógio, "+XP" na tela e aviso grande ao subir: +1 ponto de habilidade, +3% de dano, vida e fôlego renovados.
- Começo mais justo: nos 2 primeiros dias há menos necróticos e as mordidas doem menos; todos começam com 2 ataduras e 1 pão a mais; depois da conversa com o Capitão Ordonho, o soldado Baltasar passa a seguir você.
- Telhados ficam translúcidos quando você chega perto da casa ou passa atrás dela (e somem ao entrar).
- Menu diz o que o jogo é: RPG de sobrevivência.

## v8.7 — Som de verdade — 11 dez 2026
- Efeitos gravados (ElevenLabs): golpe, acerto, acerto em metal, bloqueio, dor, grito, rosnado, queda, passos, porta, porta quebrando, sino, relincho, galope, água benta e morte do chefe; 4 variações cada, com tom levemente sorteado.
- Ambiente em loop: vento e pássaros de dia, grilos e gemidos distantes à noite, com troca suave às 20h.
- Música: tema do menu, exploração de dia, tensão à noite e batalha quando um chefe desperta por perto. O volume da música é a faixa "Música" nas Opções.
- Se um arquivo falhar, volta o som sintetizado de antes.

## v8.6 — Cavaleiros Errantes — 11 dez 2026
- Depois do primeiro sinete, surgem Cavaleiros Errantes: de Cinzas, Sangrento (mais dano), da Geada (mais vida) e da Peste (golpes adoecem). Aparecem um de cada vez, bem longe do jogador (135 a 225 m), e esperam parados; é preciso explorar o mapa para achá-los (a caveira vermelha na borda do minimapa aponta a direção).
- Cada errante derrotado deixa o próximo 15% mais resistente e 10% mais forte; largam moedas, uma armadura e têm boa chance de lendário (sobe a cada um). O próximo só vem uns 15 min depois (10 min depois do rito quebrado).
- O Cavaleiro de Valdemonte continua voltando a cada 3 dias de jogo; o jogo segue depois do final.

## v8.5 — Tutorial, campanha e final — 11 dez 2026
- Tutorial opcional (9 passos: andar, correr, pegar, mochila, comer, lutar, construir, mapa), oferecido no começo de um jogo novo; "Pular tutorial" a qualquer hora. Textos próprios para teclado e para toque.
- Campanha em 7 capítulos, com quadro de objetivo no canto (seta e distância) e marca dourada no minimapa: falar com o Capitão Ordonho → tomar uma casa e construir → sobreviver à primeira noite → 3 páginas do rito em Valmorto → derrotar o Cavaleiro do Cavalo Morto (sinete) → acender o altar do rito no coração de Valmorto → vigília de 2 minutos contra ondas de mortos.
- Final: o rito quebrado derruba os mortos em volta e abre a tela de vitória (dias, necróticos abatidos, lendários); dá para continuar jogando.
- Jogo novo começa ao meio-dia (antes 6h): o tutorial e a base ficam prontos perto do pôr do sol, e a primeira noite cai nos primeiros 10–15 minutos.
- Correção: amostras de cor apareciam por baixo dos botões fixos na criação de personagem.

## v8.4 — Bonecos no estilo limpo — 8 dez 2026
- Todos os personagens (jogador, NPCs, recrutas, necróticos, chefe) num corpo base novo (src/render/corpo.js): sem contorno preto, cabeça grande, tronco quadrado, braços por fora, cores suaves e poucos detalhes, no espírito do After Light (código novo).
- Animais de caça também sem contorno.
- Armaduras ajustadas ao corpo novo: capuz que emoldura o rosto e cai nos ombros, cota de malha em fileiras (sem xadrez), placas em aço cinza (antes quase branco).

## v8.3 — Leitura (retorno da jam) — 3 dez 2026
- Conversas: o painel abre ao lado do personagem (não mais no canto de cima), com letra maior; no celular, letra e botões ainda maiores.
- Criação de personagem: os botões Voltar/Começar ficam sempre visíveis embaixo (fixos), letras das opções maiores.
- Cola de comandos no canto com letra maior.

## v8.2 — Tudo no mesmo estilo + caça — 1º dez 2026
- Celular: os botões do HUD do lado esquerdo (mochila, diário, habilidades, frascos, mãos, globo de vida) não respondiam ao toque — o toque virava o analógico de andar. Agora toque em cima do HUD é sempre botão.
- Capuz de couro (o do Frade) agora é pardo e só cobre o alto e a volta da cabeça; o rosto aparece. Antes era verde-musgo e cobria a cabeça toda, e o frade parecia um necrótico.
- Necróticos (Comum, Inchado, Noturno, Arauto, Cavaleiro) e o Cavaleiro do Cavalo Morto redesenhados por código, no estilo dos bonecos (src/render/arteCodigo.js). O chefe monta o cavalo morto em pixel, no tamanho certo.
- Animais de caça: cervo (em bando), javali (investe quando ferido ou acuado) e lebre. Nascem na mata, fogem de quem chega perto (agachado chega mais perto). Golpes e flechas acertam; a mira do celular prefere necrótico, mas também mira bicho.
- Carcaça: E para esfolar (2 s), dá carne crua e couro; com faca, +1 carne. Carcaças não esfoladas ficam no save.
- Arte do Grok dos necróticos e do cavalo também guardada em assets/sprites/_sem_uso_grok.

## v8.1 — Abertura do estúdio — 1º dez 2026
- Bonecos (jogador, recrutas, sobreviventes, NPCs e mercadores) agora desenhados por código: blocos chapados, cabeça grande, contorno de 1 px, no espírito do After Light (código novo). As mesmas opções de criação (pele, cabelo, barba, roupa, cores); armaduras continuam pintando por cima.
- Arte de personagens do Grok (folhas pers_* e kit de camadas) guardada em assets/sprites/_sem_uso_grok, fora do manifesto; para voltar, veja o LEIA-ME.md de lá. A demo ficou mais leve.
- Celular: saiu o analógico de mira; no lugar, um botão Atacar (segurar ataca). A mira trava sozinha no necrótico mais próximo, em qualquer direção.
- Abertura da In Hoc Signo Ludimus igual à dos outros jogos do estúdio: o selo de cera acende no escuro, "neste sinal, jogamos", "apresenta" e a luz se apaga (~7 s; toque ou tecla pula). Código novo, com o selo e a fonte Cormorant Garamond (OFL) como arte.
- Cavaleiro do Cavalo Morto menor (escala 0,55).

## v8 — Pacote do Grok (lendários + arte nova) — 1º dez 2026

### Novo
- Lendários: 19 armas, 5 escudos, 12 peças únicas e 5 sets com bônus de 2/3/completo (src/jogo/lendarios.js), com 57 ícones; os lendários já achados ficam no salvamento.
- Arte v3.1 dos personagens e necróticos; o Cavaleiro Morto agora monta o cavalo desenhado pelo Grok (com sela e cadáver caído).
- Criação de personagem com o kit de bonecos: homem/mulher, 6 tons de pele, cortes de cabelo (8/10), 8 cores de cabelo, barba (5), 5 roupas e 10 cores de pano. Recrutas e sobreviventes também são montados pelo kit.

### Corrigido
- Formas e orientação das armas, mão da frente de perfil, listra do Valdemonte, pernas com vestido, cor do capuz, manifesto dos escudos.
- Luvas pintavam uma coluna a mais na mão.
- Saves antigos convertem a aparência para o kit.

## v7 — Etapa 5 — 1º dez 2026

### Novo
- Aba Ofícios com 16 receitas (mão, fogo, bigorna); bigorna no Burgo e construível; estacas com sino (armadilha).
- Facções (Irmandade, Guarda, Andarilhos) com reputação e página no Diário.
- Missões de entrega, caça, resgate e recuperação; Capitão Ordonho e Irmão Gualter; sobreviventes nas aldeias.
- Recrutas com ordens, combate, fome, vigia e trabalho na base; retratos na HUD.
- Todos os nós da árvore ativos (Fortificar, Juramento, Senhor do Burgo...).
- Zoom do celular foi para a direita, abaixo do relógio (o canto de cima à esquerda é do selo e dos recrutas).

## v6 — Etapa 4 e aparência — 1º dez 2026

### Novo
- Solo sagrado: necróticos não entram (queimam e fogem se estiverem dentro).
- Comércio: 8 mercadores no Burgo e o Irmão Gualter no mosteiro; loja abre como contêiner (comprar/vender arrastando),
  estoque diário, Barganha e Esmola com efeito.
- Frio à noite (roupas, fogo, abrigo, bioma), estados "Com frio"/"Congelando" e "Arma benta" na HUD.
- Vigília (luz maior à noite) e Ler Rastros (pegadas) com efeito.
- Criação de personagem: sexo, tom de pele, cor do cabelo e barba; prévia girando; carregar mostra a aparência.

## v5 — arte do terreno do Grok + ajustes — 1º dez 2026

### Novo
- Arte do terreno do Grok integrada (308 PNGs, `chaoRico.js`, `aguaViva.js`, mesa_movel), conferida e sem conflitos com a Etapa 2.
- Construção em duas etapas: planta da casa inteira (risca o terreno) e obra (E ergue peça por peça e o telhado);
  a casa pronta vira prédio e base. Salva e carrega.
- Luz das casas presa nas paredes; só escapa por porta aberta.

### Mudou
- Câmera sem avanço para a mira (não "flutua" mais); tremor dos golpes bem menor e mais curto.
- Cavalo e cavaleiro do chefe menores.
- Capelas estreitas ganham bancos (antes eram cadeiras).
- Selo do VibeJam: procura também dentro de invólucros e shadow roots e reconfere de tempos em tempos.

## Etapa 2: necróticos, combate, noite e armaduras — 1º dez 2026

### Novo
- Necróticos: Comum, Inchado, Noturno, Arauto do Rito, Cavaleiro e o chefe Cavaleiro do Cavalo Morto
  (Castelo de Valdemonte, agora abandonado). IA por visão e ruído, campo de distância, portas arrombadas.
- Combate com impacto (parada rápida, tremor, sangue, empurrão), arco e besta com munição recolhível,
  bloqueio com escudo, sangramento e doença por mordida, miasma do Inchado.
- Dia e noite: escuridão com luzes (sobrevivente, vela, lanterna, fogueira, lareira), olhos dos noturnos.
- Mira assistida (sempre no celular; opção no computador).
- Armaduras e roupas nos espaços do boneco, visual pintado no personagem, conjunto lendário de Valdemonte.
- Ritos: água benta atirada ou na lâmina, incenso, chão consagrado, ladainha (segurar Z).
- Sons em WebAudio. Bestiário com 6 criaturas (as notas dão pontos). Nós de Combate, Exorcismo,
  Furtividade, Coragem e Firmeza passam a ter efeito.
- Origens começam vestidas (Soldado de gibão e botas, Frade de capuz...).

### Mudou
- `partida.js` liga horda, combate, luz, mira assistida e equipamento; `jogador.js` ganhou `equip`, `multVel`, `rezando`.
- Saves guardam equipamento, chefe e peças do conjunto já ganhas.

## Inventário em grade ("Tetris") e ajustes do v2 — 1º dez 2026

### Novo
- Inventário em grade: mochila 10×6 (célula de 16 px nativos, ícone 1:1; 48 px em 1080p), itens com formato
  (`ITENS[id].forma`), prévia verde / dourada (troca) / vermelha, R gira o item na mão, armas desenhadas
  com a arte em pixel. Contêineres viraram grades (`GRADES` em `saque.js`).
- Botão Girar no modo toque (aparece com um item na mão).
- `src/ui/seloVibejam.js`: o selo "Sign in with VibeJam" sai de cima do globo de Vigor e vai para o
  canto de cima à esquerda, um pouco menor (não mexe no funcionamento do SDK).

### Mudou
- `src/jogo/inventario.js` reescrito com **as mesmas funções**; `espacos` agora é a lista de itens colocados.
  Novas: `itemEm`, `sobrepostos`, `cabeEm`, `acharLugar`, `colocar`, `copiarDe`, `Inventario.tam`. Saves antigos carregam.
- `src/ui/interface.js`: pegar, soltar, trocar e devolver trabalham na grade; `previa(grade)` calcula o encaixe.
- `src/ui/toque.js`: saíram os botões do topo (o painel de baixo já tem todos); Usar, Correr e a mira
  ficam acima do painel; zoom desceu um pouco para dar lugar ao selo.
- Crédito da arte do Outremer no README e no rodapé do título.

## v2 + HUD novo — 1º dez 2026

Interface nova integrada ao motor v2 do Rodrigo. A lógica do jogo (mundo, sobrevivência,
saque, construção, habilidades) não mudou; os pontos tocados estão listados abaixo.

### Novo
- Painel de baixo completo: globos de Vida e Vigor, mãos e conjuntos de arma (Q),
  frascos de fome/sede/descanso, barra de ruído, cinto de 4 atalhos (1-4), estados,
  botões com selo de novidade.
- Faixa do lugar com cor por tipo, versículo em solo sagrado, minimapa redondo e relógio.
- Inventário novo (Tab / I): mochila, peso, mãos, arrastar e soltar, dicas, Shift/Ctrl+clique,
  contêiner no painel da esquerda com "Pegar tudo" (Shift+E). Fecha sozinho se você se afastar.
- Diário (J): Diário, Lugares e Bestiário; Facções e Relíquias como esboço.
- Árvore de habilidades nova (K) com os 6 ramos, layout de `assets/ui/arvore_habilidades.json`.
- Agachar (C) e modelo de ruído (`jogo.ruido`, 0..1) pronto para a IA da Etapa 2.
- Fontes OFL locais (Cinzel, Alegreya, UnifrakturMaguntia), sem CDN.
- História de abertura em 6 quadros antes da seleção de personagem (fade, texto em Cinzel /
  UnifrakturMaguntia; clique/Espaço/Enter avança, Esc pula). Novas chaves no manifesto: `ui_historia_1..6`.
- Capa como fundo da tela título (`ui_fundo_titulo` → `assets/ui/capa/fundo_titulo.jpg`).
- Favicon (evita o 404 no console).

### Mudou
- `src/ui/hud.js`: visual novo, **mesmas funções e assinaturas** (`avisarLugar`, `avisar`, `atualizar`,
  `desenhar(ctx, l, a, jogo, assets)`, `desenharIndicadores`, `desenharConstrucao`) e os mesmos dados;
  `desenharIndicadores` agora desenha o painel inferior. `telaInventario.js` e `telaHabilidades.js` reescritos para o kit novo.
- `src/nucleo/entrada.js`: `apertouComShift(codigo)` (Shift+E funciona mesmo se o Shift for solto no mesmo quadro).
- `src/ui/menus.js`: "Novo jogo" passa pela história; título em Cinzel/UnifrakturMaguntia.
- `src/jogo/partida.js`: liga a interface, cinto, ruído, diário e conjuntos de arma.
- `src/entidades/jogador.js`: `agachado`, `conjunto`, `reserva`, `trocarConjunto()`.
- `src/jogo/salvamento.js`: salva conjunto, agachado, cinto e diário (saves antigos continuam abrindo;
  o cinto é preenchido com o que houver na mochila).
- `src/main.js`: carrega a interface junto com os sprites.
- `src/ui/toque.js`: botão 📖 para o diário no modo toque.
- README: controles, seção da interface e a árvore de habilidades (estava descrita com 4 ramos).

### Ainda não
- Espaços de roupa/armadura, aba Ofícios, Facções, retratos de recrutas, borda de perigo e notas do
  bestiário dependem de sistemas das Etapas 2-4. Os ganchos estão no código.
