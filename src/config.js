// =====================================================================
// CONFIGURAÇÃO GERAL
// Tudo que define escala e ritmo do jogo fica aqui. Quando a escala dos
// sprites for decidida, basta mudar TILE e os tamanhos do personagem.
// Velocidades e raios são em TILES, para que trocar o TILE não quebre nada.
// =====================================================================

export const CONFIG = {
  // --- Escala ---
  TILE: 16,                 // pixels de mundo por tile
  ARTE_PX_POR_TILE: 16,     // pixels de ARTE por tile (os PNGs atuais são de 16 px)
                            // TILE / ARTE_PX_POR_TILE = escala dos sprites
  CHUNK: 16,                // tiles por lado de cada chunk
  MUNDO_CHUNKS_X: 32,       // 32 x 18 chunks = 512 x 288 tiles (proporção 16:9)
  MUNDO_CHUNKS_Y: 18,

  // --- Personagem (em tiles) ---
  PERSONAGEM_RAIO: 0.34,    // raio de colisão (círculo nos pés)
  PERSONAGEM_TAMANHO: 1.4,  // tamanho do placeholder (o PNG usa o tamanho nativo)

  // --- Movimento (tiles por segundo) ---
  VEL_ANDAR: 3.4,
  VEL_CORRER: 5.8,
  LENTIDAO_AGUA: 0.55,      // multiplicador ao atravessar água rasa
  ACELERACAO: 14,           // quão rápido chega à velocidade desejada

  // --- Arma na mão ---
  // 'partes': desenhada por partes (jogo/formasArmas.js) e girada pixel a pixel
  // 'png':    usa o PNG do manifesto (arma_*), girado conforme ARMA_GIRO
  ARMA_VISUAL: 'partes',
  ARMA_GIRO: 'livre',       // só no modo 'png': 'livre' | '8direcoes'

  // --- Câmera ---
  // Degraus de zoom: inteiros e meios deixam a pixel art nítida
  ZOOM_DEGRAUS: [1, 1.5, 2, 2.5, 3, 4],
  ZOOM_INICIAL: 2,
  CAMERA_SUAVIDADE: 0,      // 0 = travada no jogador; >0 = atraso (ex.: 30 bem leve, 10 "mole")
  CAMERA_AVANCO: 0,         // quanto a câmera adianta na direção da mira (0 = nada; o Rodrigo achou "mole" com avanço)
  CAMERA_AVANCO_MAX: 4,     // limite desse avanço, em tiles
  CAMERA_AVANCO_SUAVIDADE: 9, // rapidez com que o avanço acompanha o mouse

  // --- Tempo ---
  PASSO: 1 / 60,            // timestep fixo da simulação
  MAX_PASSOS_POR_QUADRO: 5, // evita "espiral da morte" se a aba travar

  // --- Mundo ---
  SEMENTE: 1177,

  // --- Cache de chunks (quantos chunks de chão ficam pré-desenhados) ---
  CACHE_CHUNKS: 96,
};

// Atalhos derivados (recalculados se alguém mudar CONFIG em tempo de execução)
export const T = () => CONFIG.TILE;
