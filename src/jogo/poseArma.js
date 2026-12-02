// =====================================================================
// POSE DA ARMA: repouso erguido, golpe em arco e estocada.
//
// O ângulo final da arma é: mira + lado * desvio
//   lado = -1 mirando para a direita, +1 mirando para a esquerda, para que
//   "desvio positivo" sempre signifique "erguida, para o alto da tela".
//
// Golpe em arco (espadas, machados, maças...):
//   preparação: sobe além do repouso   -> golpe: varre o arco inteiro
//   (rápido, com desaceleração)        -> volta: retorna ao repouso
// Estocada (lança, forcado): abaixa até a mira e projeta a arma para a
// frente, depois recolhe.
// Arcos e bestas: ficam apontados para a mira (o disparo vem na Etapa 2).
//
// "golpeAtivo" fica true só no trecho do golpe: é a janela de acerto que
// o combate da Etapa 2 vai usar.
// =====================================================================
import { ARMAS } from './armas.js';

const GRAU = Math.PI / 180;
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

// Quanto a arma fica erguida em repouso, por tipo
function desvioRepouso(def) {
  if (def.tipo !== 'corpo') return 12 * GRAU;
  if (def.estocada) return 35 * GRAU;
  return 70 * GRAU;
}

export class PoseArma {
  constructor() {
    this.fase = 'repouso';  // repouso | preparo | golpe | volta
    this.t = 0;             // tempo dentro da fase
    this.desvio = 0;        // radianos (multiplicado pelo lado na hora de desenhar)
    this.avanco = 0;        // px de arte para a frente (estocada)
    this.espera = 0;        // tempo até poder golpear de novo
    this.rastro = [];       // desvios recentes (rastro do golpe)
    this.idArma = null;
    this.golpeAtivo = false;
    this.progressoGolpe = 0;
  }

  get pronta() { return this.espera <= 0 && this.fase === 'repouso'; }

  // Tempos de cada fase, derivados da cadência da arma
  tempos(def) {
    const c = def.cadencia;
    return { preparo: Math.min(0.12, c * 0.2), golpe: Math.min(0.14, c * 0.22), volta: Math.max(0.12, c * 0.45) };
  }

  // Começa um ataque. Retorna true se começou (para som/barulho).
  atacar(idArma) {
    const def = ARMAS[idArma];
    if (!this.pronta || def.tipo !== 'corpo') return false;
    this.fase = 'preparo';
    this.t = 0;
    this.espera = def.cadencia;
    return true;
  }

  atualizar(dt, idArma) {
    const def = ARMAS[idArma];
    if (idArma !== this.idArma) {           // trocou de arma: volta ao repouso na hora
      this.idArma = idArma;
      this.fase = 'repouso'; this.t = 0; this.espera = 0;
      this.desvio = desvioRepouso(def); this.avanco = 0; this.rastro.length = 0;
    }
    this.espera -= dt;
    this.t += dt;
    const rep = desvioRepouso(def);
    const tm = this.tempos(def);
    const meioArco = (def.arco ?? 90) * GRAU / 2;
    this.golpeAtivo = false;

    if (def.estocada) {
      // ---------- estocada ----------
      const alcancePx = 3 + def.alcance * 1.5;   // a arma desliza na mão; o corpo não se solta
      if (this.fase === 'preparo') {
        const k = Math.min(1, this.t / tm.preparo);
        this.desvio = rep * (1 - k);
        this.avanco = -2 * k;                 // recolhe um pouco antes de estocar
        if (k >= 1) this.mudar('golpe');
      } else if (this.fase === 'golpe') {
        const k = Math.min(1, this.t / tm.golpe);
        this.desvio = 0;
        this.avanco = -2 + (alcancePx + 2) * easeOut(k);
        this.golpeAtivo = true; this.progressoGolpe = k;
        if (k >= 1) this.mudar('volta');
      } else if (this.fase === 'volta') {
        const k = Math.min(1, this.t / tm.volta);
        this.desvio = rep * easeInOut(k);
        this.avanco = alcancePx * (1 - easeInOut(k));
        if (k >= 1) this.mudar('repouso');
      } else {
        this.desvio = rep; this.avanco = 0;
      }
    } else if (def.tipo === 'corpo') {
      // ---------- golpe em arco ----------
      const topo = meioArco + 20 * GRAU;     // ergue além do repouso para pegar impulso
      if (this.fase === 'preparo') {
        const k = Math.min(1, this.t / tm.preparo);
        this.desvio = rep + (topo - rep) * easeOut(k);
        if (k >= 1) this.mudar('golpe');
      } else if (this.fase === 'golpe') {
        const k = Math.min(1, this.t / tm.golpe);
        this.desvio = topo - (topo + meioArco) * easeOut(k);
        this.golpeAtivo = true; this.progressoGolpe = k;
        if (k >= 1) this.mudar('volta');
      } else if (this.fase === 'volta') {
        const k = Math.min(1, this.t / tm.volta);
        this.desvio = -meioArco + (rep + meioArco) * easeInOut(k);
        if (k >= 1) this.mudar('repouso');
      } else {
        this.desvio = rep;
      }
      this.avanco = this.fase === 'golpe' ? 2 : 0;
    } else {
      // arco / besta
      this.desvio = rep; this.avanco = 0;
    }

    // rastro: guarda os últimos desvios durante o golpe
    if (this.golpeAtivo) {
      this.rastro.unshift(this.desvio);
      if (this.rastro.length > 4) this.rastro.pop();
    } else if (this.rastro.length) {
      this.rastro.pop();
    }
  }

  mudar(fase) { this.fase = fase; this.t = 0; }
}
