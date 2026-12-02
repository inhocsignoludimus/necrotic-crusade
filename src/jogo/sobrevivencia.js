// =====================================================================
// SOBREVIVÊNCIA
//   vida      0..100  (0 = morte)
//   fome      0..100  (100 = saciado; cai com o tempo)
//   sede      0..100  (100 = hidratado; cai mais rápido que a fome)
//   folego    0..100  (gasta correndo, volta andando/parado)
//   cansaco   0..100  (sobe com o tempo acordado; dormir zera)
//   sangrando bool    (tira vida até uma atadura)
//   doenca    0..1    (água suja; tira vida aos poucos e passa sozinha)
// Valores de ritmo em CONFIG_SOBREVIVENCIA, para ajustar fácil.
// =====================================================================
import { ITENS } from './itens.js';

export const CONFIG_SOBREVIVENCIA = {
  FOME_POR_MIN: 2.6,        // ~38 min de cheio a vazio
  SEDE_POR_MIN: 4.2,        // ~24 min
  CANSACO_POR_MIN: 2.2,     // ~45 min acordado até exausto
  FOLEGO_GASTO: 14,         // por segundo correndo
  FOLEGO_VOLTA: 11,         // por segundo sem correr
  FOLEGO_MIN_CORRER: 20,    // depois de zerar, só volta a correr com isso
  DANO_FOME_SEDE: 0.6,      // vida/s com fome ou sede zeradas
  DANO_SANGUE: 0.9,         // vida/s sangrando
  DANO_DOENCA: 0.25,        // vida/s doente
  CURA_NATURAL: 0.08,       // vida/s quando bem alimentado e hidratado
};

export class Sobrevivencia {
  constructor() {
    this.vida = 100; this.fome = 85; this.sede = 80; this.folego = 100; this.cansaco = 10;
    this.sangrando = false; this.doenca = 0;
    this.frio = 0;           // 0..100: sobe à noite ao relento, desce com fogo, abrigo e sol
    this.semFolego = false;
    this.morto = false;
  }

  podeCorrer() { return !this.semFolego && this.folego > 0; }

  atualizar(dt, { correndo, mult = {} }) {
    const C = CONFIG_SOBREVIVENCIA;
    const min = dt / 60;
    this.fome = Math.max(0, this.fome - C.FOME_POR_MIN * min * (correndo ? 1.5 : 1) * (mult.fome ?? 1));
    this.sede = Math.max(0, this.sede - C.SEDE_POR_MIN * min * (correndo ? 1.8 : 1) * (mult.sede ?? 1));
    this.cansaco = Math.min(100, this.cansaco + C.CANSACO_POR_MIN * min * (mult.cansaco ?? 1) * (this.frio > 50 ? 1.5 : 1));

    // fôlego: cansaço alto diminui o teto
    const teto = 100 - Math.max(0, this.cansaco - 60);
    if (correndo) this.folego = Math.max(0, this.folego - C.FOLEGO_GASTO * dt * (mult.folego ?? 1));
    else this.folego = Math.min(teto, this.folego + C.FOLEGO_VOLTA * dt * (this.frio > 50 ? 0.7 : 1));
    if (this.folego <= 0) this.semFolego = true;
    if (this.semFolego && this.folego >= C.FOLEGO_MIN_CORRER) this.semFolego = false;

    let dano = 0;
    if (this.fome <= 0) dano += C.DANO_FOME_SEDE * (mult.danoFome ?? 1);
    if (this.sede <= 0) dano += C.DANO_FOME_SEDE;
    if (this.sangrando) dano += C.DANO_SANGUE * (mult.sangue ?? 1);
    if (this.doenca > 0) { dano += C.DANO_DOENCA; this.doenca = Math.max(0, this.doenca - dt / 90); }
    if (this.frio >= 85) dano += 0.25;   // congelando
    if (dano) this.vida -= dano * dt;
    else if (this.fome > 50 && this.sede > 50) this.vida = Math.min(100, this.vida + C.CURA_NATURAL * dt);
    if (this.vida <= 0) { this.vida = 0; this.morto = true; }
  }

  // Aplica os efeitos de um consumível. Retorna a frase para a tela.
  consumir(idItem, bonus = {}) {
    const def = ITENS[idItem];
    const e = def.efeitos ?? {};
    if (e.fome) this.fome = Math.max(0, Math.min(100, this.fome + e.fome * (def.cozido ? bonus.cozido ?? 1 : 1)));
    if (e.sede) this.sede = Math.max(0, Math.min(100, this.sede + e.sede));
    if (e.vida) this.vida = Math.min(100, this.vida + e.vida * (def.tipo === 'medico' ? bonus.medicina ?? 1 : 1));
    // Primeiros Socorros / Sutura: curativo rende mais
    if (def.tipo === 'medico' && e.paraSangue) this.vida = Math.min(100, this.vida + (bonus.ataduraVida ?? 0));
    if (idItem === 'kit_socorro') this.vida = Math.min(100, this.vida + (bonus.suturaVida ?? 0));
    if (e.cansaco) this.cansaco = Math.max(0, Math.min(100, this.cansaco + e.cansaco));
    if (e.paraSangue) this.sangrando = false;
    if (e.doenca > 0 && Math.random() < e.doenca * (bonus.resistencia ?? 1)) { this.doenca = 1; return `${def.nome}: a barriga revirou...`; }
    if (e.doenca < 0) this.doenca = 0;
    const verbo = def.tipo === 'comida' ? 'Comeu' : def.tipo === 'bebida' ? 'Bebeu' : 'Usou';
    return `${verbo}: ${def.nome}`;
  }

  dormir() { this.cansaco = 0; this.folego = 100; }

  paraSalvar() { const { vida, fome, sede, folego, cansaco, sangrando, doenca, frio } = this; return { vida, fome, sede, folego, cansaco, sangrando, doenca, frio }; }
  carregar(d) { Object.assign(this, d); }
}
