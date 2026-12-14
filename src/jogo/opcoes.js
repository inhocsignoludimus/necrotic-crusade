// =====================================================================
// OPÇÕES do jogador (guardadas no localStorage, valem para todos os saves)
// =====================================================================
const CHAVE = 'necrotic_opcoes';

export const PADRAO = {
  volume: 0.8,          // 0..1 (efeitos e ambiente)
  miraAssistida: false, // computador: arco/besta puxam para o necrótico perto do cursor (no celular é sempre ligada)
  musica: 0.5,
  zoomInicial: 2,       // um dos ZOOM_DEGRAUS
  tremor: true,         // tremor de tela nos golpes
  dicas: true,          // dicas de controle no começo
  toque: 'auto',        // 'auto' | 'sempre' | 'nunca'
  qualidade: 'alta',    // 'alta' (tela retina) | 'leve' (1x, para celular fraco)
  fps: false,           // contador de fps no canto
  interface: 1,         // tamanho da interface: 0.85 | 1 | 1.15 (sobre a escala automática)
};

export function carregarOpcoes() {
  try { return { ...PADRAO, ...JSON.parse(localStorage.getItem(CHAVE) || '{}') }; }
  catch { return { ...PADRAO }; }
}

export function salvarOpcoes(o) {
  try { localStorage.setItem(CHAVE, JSON.stringify(o)); } catch { /* sem armazenamento: segue sem salvar */ }
}

export function usarToque(o) {
  if (o.toque === 'sempre') return true;
  if (o.toque === 'nunca') return false;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}
