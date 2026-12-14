# Necrotic Crusade: Cruciata Mortuorum

Sobrevivência medieval top-down para o VibeJam (dezembro de 2026). In Hoc Signo Ludimus.

Motor escrito do zero durante a jam. JavaScript puro (módulos ES) + Canvas 2D,
sem dependências e sem etapa de build.

## Como rodar

Módulos ES não abrem direto de `file://`, então é preciso um servidor estático
qualquer (só para desenvolver; o jogo não tem backend):

```bash
cd jogo
python -m http.server 8000      # ou: npx serve .
```

Abra http://localhost:8000 no navegador.

Para publicar (itch.io, GitHub Pages, VibeJam), suba a pasta inteira. O SDK do
VibeJam já está no `<head>` do `index.html`, com o ID do jogo (`vj_93c3770d34ae`).

## Telas e fluxo

- **Abertura In Hoc Signo Ludimus**, depois a **tela título**: Continuar, Novo jogo, Carregar e Opções.
- **Novo sobrevivente:**
  - aparência: 21 personagens do pacote, com prévia animada;
  - nome;
  - **origem**, que define arma, kit e um nó da árvore já liberado:

    | Origem | Arma | Nó inicial |
    |---|---|---|
    | Camponês | forcado | Forragear |
    | Soldado | espada + escudo | Lâminas |
    | Frade | porrete + água benta | Oração (caminho do Exorcismo) |
    | Carpinteiro | machado + pregos e madeira | Carpintaria |
    | Barbeiro | faca + curativos | Primeiros Socorros |

  - espaço de salvamento (1 a 3).
- **Pausa** (Esc ou ☰): Continuar, Salvar, Opções, Salvar e sair.
- **Morte:** "Requiescat". Dá para carregar o último salvamento, criar um novo sobrevivente ou voltar ao título.
- Origens em `src/jogo/origens.js`, menus em `src/ui/menus.js` (HTML por cima do canvas).

### Arte da interface (para o Grok)

Entra pelo manifesto, sem mexer no código. Com `src: null`, o jogo usa o texto provisório.

| Chave | O que é |
|---|---|
| `ui_abertura` | logotipo do estúdio na abertura |
| `ui_logo` | logotipo do jogo na tela título |
| `ui_fundo_titulo` | fundo da tela título |
| `ui_historia_1`…`6` | quadros da história de abertura |

### História de abertura e capa

- **Novo jogo** mostra 6 quadros antes da seleção de personagem (`src/ui/historia.js`):
  clique, Espaço ou Enter avança; **Esc pula**. Imagens pelo manifesto: `ui_historia_1` … `ui_historia_6`
  (`assets/ui/historia/*.jpg`, 1600×900). Sem imagem, o quadro fica escuro e o texto aparece igual.
- `ui_fundo_titulo` agora aponta para `assets/ui/capa/fundo_titulo.jpg` (capa sem título); o título
  continua em texto, com Cinzel e UnifrakturMaguntia.

## Salvamento

- 3 espaços no `localStorage` do navegador (`src/jogo/salvamento.js`).
- Salva sozinho a cada 2 minutos, ao sair da aba ou fechar a página e ao começar uma partida; dá para salvar também na pausa.
- O mundo nasce sempre igual da semente, então o save guarda só o que mudou: árvores cortadas, portas, frutos colhidos, construções, baús já abertos, itens no chão, base, mochila, atributos, habilidades, dia e posição.

## Opções

Volume e música, tamanho da interface (Pequeno, Normal, Grande; a escala já acompanha o tamanho da janela), zoom inicial, tremor de tela, dicas, controles de toque (automático, sempre ou nunca), qualidade (alta ou leve, para celular fraco) e contador de FPS. Ficam guardadas no navegador (`src/jogo/opcoes.js`).

## Modo mobile

Liga sozinho em tela de toque (ou pelas Opções). Código em `src/ui/toque.js`.

- **Analógico de movimento:** metade esquerda da tela. Ele aparece onde o dedo toca, e a intensidade controla a velocidade.
- **Analógico de mira:** canto direito. Empurrado até a borda, **golpeia**. Solto, o personagem olha para onde anda.
- **Botões:**
  - Usar (E) e Correr (liga e desliga);
  - Extra (R), que só aparece quando existe a ação;
  - Girar, no alto, quando há um item na mão no inventário;
  - + e − para o zoom, no canto de cima à esquerda;
  - mochila, diário, habilidades, mapa, construir e menu: os próprios botões do painel de baixo.
  - Usar, Correr e a mira ficam **acima** do painel de baixo, sem cobrir os globos nem o minimapa.
- **Telas:** tocar é clicar, e segurar é o botão direito (largar ou guardar um item, desmontar uma peça).
- **Construção:** toque no lugar onde quer erguer a peça.
- **Orientação:** em pé, o jogo pede para girar o celular.

## Controles

| Tecla | Ação |
|---|---|
| WASD / setas | andar |
| Shift | correr (gasta fôlego); também levanta quem está agachado |
| C | agachar / levantar (anda devagar e faz menos ruído) |
| Mouse / clique | mirar / golpear; com arco ou besta, atirar (gasta flechas ou virotes) |
| Z (segurar) | rezar a ladainha (nó Ladainha): os mortos por perto param; cansa |
| E | interagir: porta, vasculhar, pegar, cortar árvore, quebrar rocha, beber/encher água, rezar, dormir |
| Shift+E | com um contêiner aberto: pegar tudo |
| R | ação extra: tomar casa como base, benzer água no altar, beber quando dava para encher |
| Q | troca o conjunto de armas (I ⇄ II). No modo construção continua trocando a peça |
| 1-4 | usa o item do cinto. No modo construção (1-6) escolhe a peça |
| Tab / I | inventário (e saque, com um contêiner aberto) |
| J | diário (Q/E trocam a aba enquanto ele está aberto) |
| K | habilidades |
| M | mapa do mundo |
| B | modo construção: X alterna **Livre** (peça por peça) e **Planta** (a casa inteira) |
| X | no modo construção: Livre ⇄ Planta |
| Esc | fecha o painel aberto; sem painel, pausa |
| Roda do mouse | zoom (sobre um painel, rola o painel) |
| F3 | depuração |

**Mouse nos painéis:** arrastar move itens (mochila ⇄ contêiner ⇄ mãos ⇄ cinto ⇄ chão);
botão direito usa/equipa/desequipa; Shift+clique move direto para o outro painel;
Ctrl+clique divide a pilha. Soltar um item no cinto só cria o atalho (o item fica na mochila).

**Por que agachar é C e não Ctrl:** Ctrl+W fecha a aba do navegador (o navegador não deixa o
jogo bloquear isso), e Ctrl+clique já divide pilhas. A aba Ofícios do inventário saiu do C
por isso (é só clicar nela).

No console do navegador, `__jogo` dá acesso ao estado (`__jogo.inventario.adicionar('madeira', 20)` para testar).

## Etapa 5: ofícios, armadilhas, facções, missões e recrutas

- **Ofícios** (aba do inventário, `src/jogo/oficios.js`): 16 receitas. À mão (ataduras, tábuas, flechas, virotes,
  escudo, gibão, afiar a arma), no fogo (atadura limpa) e na bigorna (pregos, faca, machado, lança, maça, espada,
  cota de malha, flechas de ferro). Há bigorna nos castelos e na praça do Burgo, e dá para construir uma (Ferraria).
  Cada receita pede o nó certo (Flecheiro, Ferraria, Armeiro, Afiar e Reparar, Carpintaria).
- **Armadilhas:** peça "Estacas" no modo construção (nó Armadilhas): fere e prende os mortos que pisam, e o sino
  toca. Quebra depois de 6 pegadas. **Fortificar:** as portas da sua base aguentam mais.
- **Facções** (`src/jogo/faccoes.js`): Irmandade de São Bento, Guarda do Burgo e Andarilhos, com reputação
  (Hostis → Aliados). Amigáveis: Burgo e mosteiro vendem 10% mais barato. Página no Diário (J → Facções).
- **Missões:** o Capitão Ordonho (na praça do Burgo), o Irmão Gualter (mosteiro) e os sobreviventes dão
  trabalhos: entregar itens, abater necróticos, resgatar alguém num lugar perigoso e trazê-lo ao Burgo, e
  recuperar um objeto num baú (o relicário em Valmorto, o selo do conde em Valdemonte). Marca clara sobre a
  cabeça = tem trabalho; dourada = pronto para entregar. As ativas aparecem embaixo do relógio.
- **Recrutas** (`src/entidades/recruta.js`, `src/jogo/pessoas.js`): sobreviventes nas aldeias aceitam seguir você
  com 2 comidas ou depois de um favor. Ordens (E perto dele): me siga, fique de guarda aqui, vá para a base.
  Lutam com a arma deles, os mortos também os atacam, comem uma comida por dia (mochila ou baú da base) e vão
  embora com fome (Juramento impede). Na base avisam quando os mortos chegam (Vigias) e juntam lenha e pedra
  no baú (Dividir Tarefas). Quantos: 1 + nível de Recrutar (+2 com Senhor do Burgo).
- Todos os nós da árvore agora têm efeito.

## Etapa 4: solo sagrado, comércio, frio e rastros

- **Solo sagrado** (capelas, igrejas e o mosteiro, com o adro): os necróticos não entram; param na borda rosnando.
  Quem estiver dentro queima e foge, sem morder. Nenhum nasce ali.
- **Comércio** (`src/jogo/comercio.js`): um mercador atrás de cada banca do Burgo (Vendeiro, Armeiro,
  Armadureiro, Flecheiro, Boticário) e o Irmão Gualter na porta da igreja do mosteiro (água benta, incenso,
  velas, às vezes um relicário). **E** perto dele abre a loja no painel da esquerda. Arrastar da loja para a
  mochila **compra**; da mochila para a loja **vende**; clique direito compra 1 ou vende a pilha. O estoque
  muda a cada dia. Barganha: compra mais barato e vende mais caro. Esmola: soltar moedas na loja do irmão
  conta para o nó, e com ele monges e o Burgo vendem mais barato.
- **Frio:** à noite ao relento o frio sobe (mais nas montanhas e na neve; menos com roupa quente e com
  Resistir ao Inverno); fogo por perto, abrigo e o sol fazem descer. Com frio: cansa mais e o fôlego volta
  devagar; congelando: perde vida. Borda azulada na tela e estado na HUD.
- **Vigília:** à noite a sua luz alcança mais longe. **Ler Rastros:** pegadas dos necróticos aparecem no chão.

## Aparência do personagem

Na criação: **sexo** (homem/mulher), **pele** (5 tons), **cabelo** (6 cores), **barba** (sem, curta, cheia)
e a **roupa** (◀ ▶, a folha base). Tudo é pintado por código por cima da folha (`src/render/armadura.js`,
`pintarAparencia`), então funciona com qualquer folha 32×40 nas faixas padrão; a mulher ganha cabelo comprido.
Capacetes da folha base não são repintados. Quando o Grok entregar bonecos novos, dá para trocar a pintura por
camadas desenhadas (corpo, cabelo, barba) sem mudar a tela.

## Construção em duas etapas (planta)

Modo construção (B), aba **Planta da casa inteira** (X ou clique na aba):
1. **Planta:** escolha a casa (1-4: cabana 4×4, casa de madeira 5×5, casa de pedra 5×5, casa grande 7×6),
   R gira a porta, clique risca o terreno. Não gasta nada. Vermelho = terreno ocupado (limpe árvores e pedras).
2. **Obra:** perto da planta, **E** ergue a peça mais próxima; parado e com material, a obra segue sozinha.
   Com planta as peças saem 25% mais baratas. Por último vem o telhado: a casa vira um prédio de verdade
   (teto que some quando você entra, piso, porta) e vira a sua base, se você ainda não tiver uma.
A aba **Livre** continua como antes (peça por peça, fogueira, baú, saco de dormir).

## Luz dentro das casas

Lareiras e velas só ficam acesas onde ainda vive gente. A luz fica presa nas paredes: com o telhado à vista
(você do lado de fora), só aparece o que escapa pela porta aberta; ao entrar, a casa se ilumina por dentro.
A lanterna do jogador também não atravessa paredes. (Ainda não há janelas no motor: quando houver, entram
como mais um ponto de vazamento.)

## Necróticos, combate e noite (Etapa 2)

**Necróticos** (`src/jogo/necroticos.js`, `horda.js`, `chefe.js`). Arte provisória do pacote do Outremer.

| Tipo | Como age |
|---|---|
| Comum | Lento, em bando, vira para qualquer barulho. |
| Inchado | Aguenta muito; ao morrer estoura numa nuvem que adoece (mais no pântano). |
| Noturno | De dia fica parado na sombra (dentro de casas, junto de árvores) e só ataca quem chega perto. À noite enxerga longe, corre mais que você, olhos vermelhos. |
| Arauto do Rito | O do ritual. Pálido; ao vê-lo, grita e chama os mortos num raio grande. Cai, mas levanta em 10 s: só acaba com água benta, arma benta, oração sobre o corpo (E) ou o nó Exorcista. Larga uma página do rito. Mais em Valmorto e nas ruínas. |
| Cavaleiro | Armadura: lâminas arranham, impacto e haste entram. Guarda os castelos. |
| Cavaleiro do Cavalo Morto (chefe) | No pátio do Castelo de Valdemonte (abandonado). Fase 1 montado: rodeia e investe em linha (o chão marca antes); lança/forcado em estocada contra a investida derruba o cavalo; bater no muro o atordoa. Fase 2 a pé: gira a espada a cada três golpes e avança quando você se afasta. Ao cair: uma peça nova do conjunto de Valdemonte, uma armadura comum e, na primeira vez, o sinete. Volta 3 dias depois. |

- **Sentidos:** visão em cone (paredes tapam; agachado e no escuro é mais difícil de ver) e audição pelo ruído (`jogo.ruido`).
- **Caminho:** campo de distância (BFS) a partir do jogador; portas fechadas seguram até serem arrombadas.
- **Onde nascem:** fora da tela, pela densidade do lugar (cidade caída e ruínas cheias, Burgo e solo sagrado vazios), ×1,8 à noite; somem longe.
- **Combate** (`src/jogo/combate.js`): acerto na janela do golpe, com parada rápida, tremor, sangue e empurrão. Arco e besta disparam projéteis e a munição quase sempre dá para recolher. Escudo de frente bloqueia parte do dano. Mordida pode fazer sangrar ou adoecer.
- **Mira assistida:** no celular, sem tocar na mira, trava no necrótico mais próximo à frente (marcador dourado); mexendo na mira, puxa para quem estiver perto da direção. No computador é opção (arco e besta puxam para quem estiver perto do cursor).
- **Ritos:** água benta atirada (clique direito ou cinto) queima os mortos e acaba com o Arauto caído; com o nó Bênção da Arma e arma de corpo a corpo na mão, unge a lâmina (dano em dobro). Incenso cria um círculo de fumaça que os mortos evitam. Relicário + nó Consagrar o Chão: círculo de solo sagrado.
- **Dia e noite** (`src/jogo/ciclo.js`, `src/render/luz.js`): escurece das 18h às 20h30 e clareia das 4h30 às 6h30. Você enxerga um pouco em volta; vela e lanterna na mochila iluminam mais; fogueiras e lareiras de lugares habitados iluminam.
- **Armaduras** (`src/jogo/armaduras.js`): cabeça, costas, tronco, mãos, cintura, pernas e pés no boneco do inventário. Proteção soma (teto 75%), tira dano e chance de sangrar; armadura pesada cansa e deixa mais lento (o conjunto de Valdemonte completo não). O personagem muda: a peça é pintada por cima da folha (`src/render/armadura.js`), sem precisar de folha nova.
- **Sons** (`src/nucleo/som.js`): efeitos gravados em `assets/som` (16 sons com 4 variações, tom levemente sorteado), ambiente de dia e de noite em loop e 4 músicas (menu, dia, noite e chefe) que trocam sozinhas com a hora e com a luta. Flecha, besta, gemido e estouro continuam gerados em WebAudio, que também serve de reserva se um arquivo não carregar. Volume geral e de música nas Opções.

## Interface (HUD v2)

Integrada a partir do kit de interface (`ui_spec.md`). Tudo desenhado no canvas numa grade
nativa de **640×360**, multiplicada por um fator inteiro (1920×1080 → ×3, 1280×720 → ×2),
pixel art sem suavização. Em telas mais largas o painel de baixo fica no centro e as laterais
são preenchidas com pedra. Todo o texto está em pt-BR e **não há números de dano nem de vida**.

| Parte | Estado |
|---|---|
| Globos de Vida e Vigor (pulsa com vida baixa, pisca ao levar dano) | feito |
| Mãos (principal/secundária), conjunto I/II com Q, recarga do golpe | feito |
| Frascos de fome, sede e descanso (borda vermelha abaixo de 25%) | feito |
| Barra de ruído (parado / agachado / andando / correndo / golpe / porta) | feito; a IA dos mortos lê `jogo.ruido` na Etapa 2 |
| Cinto de 4 atalhos (1-4), preenchido pelo kit inicial | feito |
| Estados (sangrando, doente, faminto, sedento, exausto, frio…) com dica | feito |
| Botões Inventário / Diário / Habilidades / Mapa / Construir / Menu, com selo de cera quando há novidade | feito |
| Faixa do lugar + versículo em solo sagrado (uma vez por lugar por dia) | feito |
| Minimapa e relógio (Dia N · fase · hora; 1 dia = 24 min, começa às 6h) | feito; o ciclo dia/noite visual é só a vinheta até a Etapa 4 |
| Inventário em grade ("Tetris"): mochila 10×6, itens com formato, prévia verde/dourada/vermelha, R gira, peso, mãos, dicas, contêiner à esquerda | feito |
| Inventário: roupas e armaduras (espaços do boneco) | **inerte**, aguardando o sistema de armadura |
| Inventário: aba Ofícios | **esboço** |
| Diário: entradas automáticas (início, lugares, noite, ferimentos, base, relíquia) | feito |
| Diário: Lugares | feito |
| Diário: Bestiário (3 criaturas, 3 notas cada, boatos quando não visto) | feito; as notas abrem pelos ganchos `jogo.diario.encontro/abate/ferido/bloqueio/noiteComEles`, que o combate da Etapa 2 deve chamar |
| Diário: Facções | **esboço** |
| Diário: Relíquias | mostra relicários levados; o resto é esboço |
| Habilidades: 6 ramos, nós com estados, linhas de requisito, dica com fontes de pontos | feito |
| Retratos de recrutas | aparecem quando `jogo.faccao.recrutas` existir (Etapa 3) |
| Borda de perigo | aparece quando `jogo.perigoPerto` for verdadeiro (Etapa 2) |

**Fontes** (em `assets/fonts/`, sem CDN, licença OFL ao lado de cada uma): Cinzel, Alegreya e
UnifrakturMaguntia. **Molduras e ícones** da interface em `assets/ui/` (kit próprio). Alguns ícones de
item e os retratos do bestiário ainda reaproveitam PNGs do pacote Outremer (ver abaixo).

## Sobrevivência, itens e saque

- **Atributos** (`src/jogo/sobrevivencia.js`): vida, fome, sede, fôlego e cansaço, mais sangramento (a atadura para) e doença (por água do rio). Ritmos em `CONFIG_SOBREVIVENCIA`.
- **Itens** (`src/jogo/itens.js`): 63 itens com ícones do pacote. Comida, bebida, curativos, luz, materiais, munição, valores, ritos (água benta, incenso, relicário), além de todas as armas e escudos.
- **Mochila** (`src/jogo/inventario.js`): grade de 10×6 células com limite de 25 kg. Cada item ocupa o seu
  formato (`ITENS[id].forma`, em `itens.js`): pão, maçã, atadura 1×1; cantil e garrafas 1×2; madeira 2×1;
  escudo 2×2 (heráldico e amendoado 2×3); espada 1×3; machado 2×3; lança e forcado 1×5; alabarda 2×5;
  besta 3×3. Itens iguais empilham no mesmo lugar. Os contêineres também são grades (baú 8×5, barril 4×4,
  suporte de armas 8×6...; ver `GRADES` em `saque.js`).
- **Arrastar:** clique pega o item, que fica no cursor no tamanho da grade. A prévia mostra onde ele cai:
  **verde** cabe (ou junta com a pilha igual), **dourado** troca com o item de baixo, **vermelho** não cabe.
  **R** gira o item na mão (no celular, botão **Girar** no alto da tela). Esc devolve ao lugar de onde saiu.
  As armas aparecem na grade com a própria arte em pixel, em pé ou deitadas.
- **Compatibilidade:** as funções do inventário mantêm os nomes (`adicionar`, `remover`, `contar`, `cabe`,
  `removerDoEspaco`, `moverPara`, `vazio`, `peso`, `paraSalvar`, `carregar`); `espacos` virou a lista de itens
  colocados (`{ id, qtd, x, y, r }`). Saves antigos (de espaços) carregam e os itens são arrumados na grade.
- **Saque** (`src/jogo/saque.js`): o conteúdo de cada contêiner é sorteado na primeira vez que ele é aberto. Depende do tipo de lugar (fazenda dá comida, capela dá ataduras e velas, castelo dá armas raras, oásis dá tâmaras e água) e do contêiner (barril dá bebida, suporte de armas dá armas...). Lugares abandonados dão mais. O Burgo de Santa Cruz não se saqueia.
- **Água**: E na beira de rio ou lago enche garrafas (água do rio pode fazer mal); o poço dá água limpa.

## Lugares abandonados

| Lugar | Onde |
|---|---|
| Cidade de Valmorto (cidade caída) | Bosque dos Enforcados, sul |
| Arraial de São Mamede | Pinhal do Norte |
| Vila Queimada | Floresta Negra, sudoeste |
| Povoado de Areia Velha | Mar de Areia, sudeste |

Têm casas em ruína (sem telhado, paredes caídas, portas arrancadas), entulho, barricadas, contêineres mais fartos e itens largados no chão. A igreja ou capela de cada um continua de pé.

## Base

- **Tomar uma casa:** R na porta de uma casa (fora do Burgo e do solo sagrado). Os baús e armários dela viram seu depósito, e o mapa mostra "Sua base".
- **Construir** (B): parede de madeira, porta, parede de pedra, fogueira, baú e saco de dormir. A peça fantasma fica verde ou vermelha; o clique direito desmonta o que você construiu e devolve metade.
- **Material:** madeira vem de cortar árvore (machado na mão), pedra de quebrar rocha (qualquer arma), e pregos, pano e couro do saque. Tábuas valem como madeira.
- Não se constrói em solo sagrado nem no Burgo (`src/jogo/regras.js`).

## Habilidades (K)

- **Seis ramos** (`src/jogo/habilidades.js`): Combate, Sobrevivência, Ofícios, Fé, Liderança e **Exorcismo**, 8 nós cada.
  A posição dos nós na tela vem de `assets/ui/arvore_habilidades.json` (só o desenho; a regra é a do `habilidades.js`).
- **Pontos:** 2 iniciais, +1 por dia sobrevivido, +1 a cada 3 lugares descobertos e +1 por anotação nova no bestiário (Etapa 2).
  Um ponto libera o nível 1 de um nó; os níveis seguintes sobem **só com o uso** (barra embaixo do nó).
- **Exorcismo:** é a "classe mago", sem magia. Fé e rito: rezar nos altares, benzer água, incenso, consagrar o chão com um relicário, arma benzida.
- Nós cujo efeito ainda não existe podem ser aprendidos; a dica avisa "O efeito chega na Etapa N".
- Com 3 ou mais nós num ramo, o personagem ganha o título do ramo.

## Trocar placeholders por sprites

Tudo que aparece na tela vem de `assets/manifesto.json`. Cada entrada tem um
placeholder (`forma` + `cor`) e um campo `src`:

```json
"grama": { "src": "assets/sprites/grama.png", "forma": "chao", "cor": "#4f6b33" }
```

- `src: null` → desenha o placeholder.
- `src: "arquivo.png"` → usa o PNG. Se o arquivo não existir, avisa no console e volta ao placeholder.
- `src: ["a.png", "b.png"]` → variações sorteadas por tile.
- Personagens e armas: o sprite deve **olhar para a direita (+x)**; o jogo gira.
- `escala` multiplica o tamanho (1 = um tile). Árvores usam ~2.

## Áudio

**Crédito:** efeitos, ambientes e músicas gerados com **ElevenLabs** (Sound Effects e Eleven Music) na conta do autor, em dezembro de 2026, durante a jam.

## Arte atual: pacote em pixel art do Outremer

**Crédito:** a arte em pixel de chão, objetos, natureza, telhados, personagens, monstros, ícones de item
e retratos do bestiário vem do jogo **Outremer**, do estúdio **In Hoc Signo Ludimus** (Rodrigo Torquato
Mazzoli), o mesmo autor deste jogo. Nenhum código do Outremer foi usado. Se as regras do VibeJam pedirem
arte feita durante a jam, esses PNGs devem ser trocados (basta mudar os `src` no manifesto).

Os PNGs ficam em `assets/sprites/` (chão, objetos, natureza, telhados,
personagens, monstros e ícones). O manifesto já usa chão, paredes, árvores,
móveis, telhados e o personagem do jogador (`citizen_4`). Monstros e ícones
foram copiados para as Etapas 2 e 3.

- Os marcadores azuis acima da cabeça dos NPCs foram apagados na importação.
- Ainda são placeholder: porta, cerca, poço, túmulo e campo arado (o pacote não tem esses).
- Para trocar o personagem do jogador: mude o `src` de `"jogador"` para outra folha em `assets/sprites/personagens/`.

## Armas em pixel, por partes

As armas não são imagens: cada uma é uma lista de partes em `src/jogo/formasArmas.js`.

```js
// [a, b, comprimento, largura, cor]
// a = ao longo da arma (mão em 0, positivo rumo à ponta)
// b = de lado (negativo = lado de cima quando a arma aponta para a direita)
espada: [ ...empunhadura(-2, -1), ...guarda(0, 2), ...lamina(1, 9, 2) ],
```

- `src/render/armaPixel.js` rasteriza as partes e gira **pixel a pixel** (mapeamento inverso, sem buracos e sem borrão), com cache por ângulo de 2°.
- Mirando para a esquerda, o lado é espelhado para a cabeça do machado continuar para cima.
- `src/jogo/poseArma.js` controla a pose:
  - **repouso erguido** (corpo a corpo ~70°, lanças ~35°, arcos e bestas quase na mira);
  - **golpe em arco**: preparação acima do repouso, varredura rápida do arco da arma e volta, com rastro;
  - **estocada** (lança, forcado): abaixa até a mira e a arma desliza para a frente.
  - `pose.golpeAtivo` marca a janela de acerto que o combate da Etapa 2 vai usar.
- Atributos (alcance, cadência, arco do golpe, empurrão, barulho, peso, duas mãos) ficam em `src/jogo/armas.js`. Nenhum número aparece na tela.
- Escudos: ícones do pacote, na mão livre. Armas de duas mãos guardam o escudo.
- Os PNGs das armas do pacote também estão em `assets/sprites/armas/`. Com `CONFIG.ARMA_VISUAL = 'png'`, o jogo usa eles em vez das partes.

## Câmera

Em `src/config.js`:

- `CAMERA_SUAVIDADE`: `0` deixa a câmera travada no jogador (padrão). Valores maiores que zero criam atraso (30 = leve, 10 = "mole").
- `CAMERA_AVANCO` / `CAMERA_AVANCO_MAX`: quanto a câmera adianta na direção da mira, com limite em tiles. Com `0`, ela fica centrada.
- `CAMERA_AVANCO_SUAVIDADE`: rapidez com que esse avanço acompanha o mouse.

A câmera usa a mesma posição interpolada e arredondada do sprite. Assim o jogador fica parado na tela e só o mundo se move.

## Escala e perspectiva

Em `src/config.js`:

- `TILE` = 16 px de mundo por tile, e `ARTE_PX_POR_TILE` = 16 px de arte por tile. A razão entre os dois é a escala dos sprites.
- `ZOOM_DEGRAUS`: a roda do mouse pula entre esses valores (inteiros e meios deixam a pixel art nítida).
- Raio do personagem e velocidades são em tiles.

A vista é top-down em 3/4, como no After Light:

- Personagens usam folhas de 12 quadros: frente, esquerda, direita e costas, com parado + 2 passos em cada direção. A direção vem da mira.
- Árvores, móveis e personagens são ordenados pela base: você passa atrás ou na frente deles do jeito certo.
- Árvores, pilares e estandartes ficam translúcidos quando o jogador está atrás.
- Telhados: o jogo recorta a textura das duas águas e cobre o prédio no tamanho dele, sem esticar os pixels.

Se a arte nova do Grok vier em outra escala (por exemplo 32 px), basta mudar `ARTE_PX_POR_TILE` (e `TILE`, se quiser o mundo maior).

## Estrutura

```
index.html
assets/manifesto.json         sprites (placeholder ou PNG)
assets/sprites/               PNGs (pacote do Outremer)
src/
  config.js                   escala, velocidades, zoom, semente
  util.js                     aleatório com semente, ruído, cores
  main.js                     junta tudo
  nucleo/loop.js              timestep fixo 60 Hz + interpolação + hitstop
  nucleo/entrada.js           teclado (KeyboardEvent.code) e mouse
  nucleo/camera.js            segue o jogador, zoom suave, tremor de tela
  assets/carregador.js        lê o manifesto, carrega PNG ou desenha placeholder
  mundo/tiles.js              tipos de chão e de objeto (colisão, lentidão, barulho)
  mundo/mundo.js              chunks com camadas chão / objetos / teto
  mundo/colisao.js            círculo contra tiles, desliza nas paredes
  mundo/gerador.js            mundo por regiões, altura, rios e vegetação
  mundo/estruturas.js         prédios, muralhas, mobília e assentamentos
  mundo/estradas.js           estradas por A* (pontes e rampas)
  mundo/relevo.js             paredões, rampas e cascatas
  ui/mapa.js                  mapa do mundo (tecla M)
  ui/menus.js                 abertura, título, seleção, carregar, opções, pausa, morte
  ui/historia.js              história de abertura (6 quadros, antes da seleção)
  ui/toque.js                 controles de toque (modo mobile)
  jogo/partida.js             cria e roda uma partida
  jogo/salvamento.js          salvar e carregar (3 espaços)
  jogo/opcoes.js              opções do jogador
  jogo/origens.js             origens do personagem
  ui/interface.js             orquestra painéis, teclas, mouse, arrastar e soltar
  ui/painelInferior.js        painel de baixo: globos, mãos, frascos, ruído, cinto, estados
  ui/telaInventario.js        inventário, equipamento e contêiner (Tab / I)
  ui/telaDiario.js            diário, lugares e bestiário (J)
  ui/telaHabilidades.js       árvore de habilidades, 6 ramos (K)
  ui/dica.js                  caixas de dica (tooltip)
  ui/ui9.js                   grade 640×360, molduras 9-slice/3-slice, fontes, textos
  ui/assetsUi.js              carrega molduras, ícones, fontes e o layout da árvore
  ui/textos.js                todo o texto da interface (versículos, diário, bestiário)
  jogo/diario.js              entradas do diário, lugares e notas do bestiário
  jogo/itens.js               catálogo de itens
  jogo/inventario.js          espaços, pilhas e peso
  jogo/saque.js               tabelas de saque por lugar e contêiner
  jogo/sobrevivencia.js       vida, fome, sede, fôlego, cansaço, sangramento
  jogo/habilidades.js         perícias e talentos
  jogo/construcao.js          peças, coleta de madeira e pedra
  jogo/regras.js              solo sagrado e cidade segura
  entidades/jogador.js
  render/renderizador.js      chão em cache por chunk, copas e telhados com fade
  jogo/interacao.js           tecla E
  ui/hud.js                   faixa do lugar, versículo, minimapa, relógio, avisos [E], depuração
```

## O mundo (512 × 288 tiles)

Gerado por código a partir da semente `CONFIG.SEMENTE`, seguindo a planta de
referência (`src/mundo/gerador.js`). Tecla **M** abre o mapa.

| Região | O que tem |
|---|---|
| Montes Brancos (norte) | terraços de rocha, neve e gelo, picos intransponíveis; Castelo de Roca Negra, Fortaleza do Passo Alto, Mosteiro de São Bento do Ermo |
| Desfiladeiro Rubro (oeste) | fundo de rocha com rio, mesas de pedra vermelha em 2 e 3 níveis; Atalaia Rubra |
| Planalto de São Jorge | planalto cercado de paredões; Ermida de São Jorge (subida pela rampa da estrada) |
| Centro | Lago de Prata, Burgo de Santa Cruz (cidade murada), Aldeia de Vau-Velho (início), Capela de São Lázaro |
| Nordeste | Aldeia do Lago, Pinhal do Norte, Colinas do Leste, Atalaia do Lago, Torre da Costa |
| Leste | Costa das Gaivotas (praias e falésias), Mar Oriental e duas ilhas |
| Sudeste | Mar de Areia (dunas e rochedos), Oásis das Palmeiras |
| Sudoeste e sul | Floresta Negra, Castelo de Valdemonte, Herdade do Moinho, Pântano dos Afogados, Bosque dos Enforcados, Vila de Fronteira |

### Altura

- Cada tile tem um **nível de 0 a 4** (`mundo.niveis`). Onde um nível encontra um mais baixo nasce um **paredão** (sólido), desenhado como face de terra, rocha ou pedra vermelha, conforme o chão. Desnível de 2 ou mais faz um paredão mais alto.
- **Rampas** (degraus) só existem onde as estradas cruzam um paredão. As estradas sobem um nível por vez.
- Os rios só descem; onde mudam de nível vira **cascata**.
- Picos de montanha são sólidos, com face de rocha.
- Lógica em `src/mundo/relevo.js` e desenho em `Renderizador.desenharRelevo`.

### Estradas

Traçadas por A* (`src/mundo/estradas.js`): reaproveitam estradas existentes, contornam lago e picos, evitam plantações e florestas, criam pontes sobre rios e rampas nos paredões.

### Lugares

Cada lugar fica em `mundo.lugares` com um `tipo` (`cidade`, `aldeia`, `vila`, `castelo`, `mosteiro`, `capela`, `igreja`, `torre`, `fazenda`, `oasis`), e cada tile tem uma região (`mundo.getBioma`). As próximas etapas usam isso para o saque, o solo sagrado e a zona segura.

## Licença

**Todos os direitos reservados** © 2026 Rodrigo Torquato Mazzoli — In Hoc Signo Ludimus.

O código e os recursos deste repositório estão disponíveis para consulta e para jogar online, mas **não** podem ser copiados, modificados ou redistribuídos sem autorização por escrito. Todos os jogos do estúdio In Hoc Signo Ludimus são de propriedade exclusiva de Rodrigo Torquato Mazzoli, sem licença de código aberto. As fontes Alegreya, Cinzel, Cormorant Garamond e Unifraktur Maguntia mantêm a licença SIL Open Font License 1.1, nos arquivos `assets/fonts/OFL-*.txt`.
