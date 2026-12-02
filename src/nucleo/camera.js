// =====================================================================
// CÂMERA top-down que segue um alvo, com zoom suave e tremor de tela.
// Coordenadas de mundo em px de mundo (tile * CONFIG.TILE).
// =====================================================================
import { CONFIG } from '../config.js';
import { limitar } from '../util.js';

export class Camera {
  constructor() {
    this.x = 0; this.y = 0;           // centro, em px de mundo
    this.zoom = CONFIG.ZOOM_INICIAL;
    this.alvoZoom = CONFIG.ZOOM_INICIAL;
    this.trauma = 0;                  // 0..1, tremor (decai sozinho)
    this.offX = 0; this.offY = 0;     // deslocamento do tremor neste quadro
    this.larguraTela = 1; this.alturaTela = 1;
    this.tempo = 0;
    this.leadX = 0; this.leadY = 0;   // avanço suave na direção da mira
  }

  // Roda do mouse: pula para o degrau de zoom vizinho (CONFIG.ZOOM_DEGRAUS)
  aplicarRoda(degraus) {
    if (!degraus) return;
    const d = CONFIG.ZOOM_DEGRAUS;
    let i = d.indexOf(this.alvoZoom);
    if (i < 0) i = d.findIndex((z) => z >= this.alvoZoom);
    i = limitar(i - Math.sign(degraus), 0, d.length - 1);
    this.alvoZoom = d[i];
  }

  tremer(quantidade) {
    if (this.semTremor) return;   // opção "tremor de tela" desligada
    this.trauma = Math.min(1, this.trauma + quantidade);
  }

  // Tick da simulação: calcula o avanço para a mira, o zoom e o tremor.
  // mouseTela = posição do mouse na tela (ou null). O avanço usa a distância
  // do mouse ao centro da TELA, e não ao mundo, para não "correr atrás de si".
  atualizar(dt, mouseTela = null) {
    this.tempo += dt;
    let lx = 0, ly = 0;
    if (mouseTela) {
      lx = ((mouseTela.x - this.larguraTela / 2) / this.zoom) * CONFIG.CAMERA_AVANCO;
      ly = ((mouseTela.y - this.alturaTela / 2) / this.zoom) * CONFIG.CAMERA_AVANCO;
      const max = CONFIG.CAMERA_AVANCO_MAX * CONFIG.TILE;
      const d = Math.hypot(lx, ly);
      if (d > max) { lx *= max / d; ly *= max / d; }
    }
    const k = 1 - Math.exp(-CONFIG.CAMERA_AVANCO_SUAVIDADE * dt);
    this.leadX += (lx - this.leadX) * k;
    this.leadY += (ly - this.leadY) * k;

    this.zoom += (this.alvoZoom - this.zoom) * (1 - Math.exp(-20 * dt));
    if (Math.abs(this.zoom - this.alvoZoom) < 0.004) this.zoom = this.alvoZoom;

    // Tremor: trauma² dá um decaimento mais natural
    this.trauma = Math.max(0, this.trauma - dt * 3);
    const forca = this.trauma * this.trauma * CONFIG.TILE * 0.16;   // tremor curto e pequeno (golpes não chacoalham a tela)
    this.offX = forca ? (Math.sin(this.tempo * 61.3) + Math.sin(this.tempo * 23.7)) * 0.5 * forca : 0;
    this.offY = forca ? (Math.cos(this.tempo * 57.1) + Math.sin(this.tempo * 31.9)) * 0.5 * forca : 0;
  }

  // A cada quadro desenhado: crava a câmera na posição INTERPOLADA do alvo
  // (a mesma em que o jogador é desenhado), então ela nunca fica "atrás".
  // Com CAMERA_SUAVIDADE > 0, deixa uma folga pequena, que se recupera rápido.
  seguir(alvoX, alvoY, dt) {
    if (CONFIG.CAMERA_SUAVIDADE > 0) {
      const k = 1 - Math.exp(-CONFIG.CAMERA_SUAVIDADE * dt);
      this.x += (alvoX + this.leadX - this.x) * k;
      this.y += (alvoY + this.leadY - this.y) * k;
    } else {
      // Arredonda alvo e avanço para pixels inteiros de mundo, igual ao sprite
      // do jogador: ele fica parado na tela e só o mundo se move (pixel art limpa).
      this.x = Math.round(alvoX) + Math.round(this.leadX);
      this.y = Math.round(alvoY) + Math.round(this.leadY);
    }
  }

  // Coloca a câmera direto no alvo (início do jogo, teletransporte)
  centrar(x, y) { this.x = x; this.y = y; this.leadX = this.leadY = 0; }

  // Aplica a transformação no contexto (o chamador faz save/restore)
  aplicar(ctx) {
    ctx.translate(this.larguraTela / 2, this.alturaTela / 2);
    ctx.scale(this.zoom, this.zoom);
    // Arredonda para o pixel de tela: evita costuras e tremedeira nos tiles
    const px = 1 / this.zoom;
    const cx = Math.round((this.x + this.offX) / px) * px;
    const cy = Math.round((this.y + this.offY) / px) * px;
    ctx.translate(-cx, -cy);
  }

  telaParaMundo(sx, sy) {
    return {
      x: (sx - this.larguraTela / 2) / this.zoom + this.x + this.offX,
      y: (sy - this.alturaTela / 2) / this.zoom + this.y + this.offY,
    };
  }

  // Retângulo visível em px de mundo (com margem)
  visivel(margem = 0) {
    const meiaL = this.larguraTela / 2 / this.zoom + margem;
    const meiaA = this.alturaTela / 2 / this.zoom + margem;
    return { x0: this.x - meiaL, y0: this.y - meiaA, x1: this.x + meiaL, y1: this.y + meiaA };
  }
}
