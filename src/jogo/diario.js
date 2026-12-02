// =====================================================================
// DIÁRIO DE VIAGEM (dados): entradas em 1ª pessoa geradas por gatilhos,
// lugares visitados e o bestiário. A tela fica em ui/telaDiario.js.
//
//   diario.registrar(gatilho, { lugar, arma, ... }, dia, fase)
//   diario.encontro(tipo) / diario.abate(tipo) / diario.ferido(tipo)
//     (ganchos para o combate da Etapa 2: abrem notas do bestiário,
//      e cada nota nova dá 1 ponto de habilidade)
// =====================================================================
import { MODELOS_DIARIO, BESTIARIO } from '../ui/textos.js';

export class Diario {
  constructor() {
    this.entradas = [];         // { dia, fase, texto, nova }
    this.lugares = {};          // nome -> { tipo, dia }
    this.bestiario = {};        // tipo -> { encontros, abates, feridas, bloqueios, noites, notas: [bool,bool,bool], nova }
    for (const b of BESTIARIO) this.bestiario[b.id] = { encontros: 0, abates: 0, feridas: 0, bloqueios: 0, noites: 0, notas: [false, false, false], nova: false };
    this.usados = {};           // gatilho -> índice da última variante (evita repetir)
  }

  get temNova() { return this.entradas.some((e) => e.nova) || Object.values(this.bestiario).some((b) => b.nova); }

  registrar(gatilho, dados, dia, fase) {
    const modelos = MODELOS_DIARIO[gatilho];
    if (!modelos) return null;
    let k = Math.floor(Math.random() * modelos.length);
    if (modelos.length > 1 && k === this.usados[gatilho]) k = (k + 1) % modelos.length;
    this.usados[gatilho] = k;
    const d = dados?.lugar ? { ...comArtigos(dados.lugar), ...dados } : dados;
    const texto = modelos[k].replace(/\{(\w+)\}/g, (_, c) => d?.[c] ?? '…');
    const e = { dia, fase, texto, nova: true };
    this.entradas.unshift(e);
    if (this.entradas.length > 80) this.entradas.pop();
    return e;
  }

  visitar(nome, tipo, dia) { if (!this.lugares[nome]) this.lugares[nome] = { tipo, dia }; }

  // ---- bestiário: devolve quantas notas novas abriram ----
  _abrir(tipo) {
    const b = this.bestiario[tipo];
    if (!b) return 0;
    const cond = {
      comum: [b.encontros >= 1, b.abates >= 10, b.noites >= 1],
      inchado: [b.encontros >= 1, b.abates >= 3, b.feridas >= 1],
      cavaleiro: [b.encontros >= 1, b.abates >= 1, b.bloqueios >= 1],
      noturno: [b.encontros >= 1, b.abates >= 5, b.noites >= 1],
      arauto: [b.encontros >= 1, b.abates >= 1, b.feridas >= 1],
      montado: [b.encontros >= 1, b.abates >= 1, b.bloqueios >= 1],
    }[tipo];
    if (!cond) return 0;
    let novas = 0;
    cond.forEach((ok, i) => { if (ok && !b.notas[i]) { b.notas[i] = true; novas++; } });
    if (novas) b.nova = true;
    return novas;
  }
  encontro(tipo) { const b = this.bestiario[tipo]; if (!b) return 0; b.encontros++; return this._abrir(tipo); }
  abate(tipo) { const b = this.bestiario[tipo]; if (!b) return 0; b.abates++; return this._abrir(tipo); }
  ferido(tipo) { const b = this.bestiario[tipo]; if (!b) return 0; b.feridas++; return this._abrir(tipo); }
  bloqueio(tipo) { const b = this.bestiario[tipo]; if (!b) return 0; b.bloqueios++; return this._abrir(tipo); }
  noiteComEles(tipo) { const b = this.bestiario[tipo]; if (!b) return 0; b.noites++; return this._abrir(tipo); }

  marcarLidas(aba) {
    if (aba === 'diario') for (const e of this.entradas) e.nova = false;
    if (aba === 'bestiario') for (const b of Object.values(this.bestiario)) b.nova = false;
  }

  paraSalvar() { return { entradas: this.entradas, lugares: this.lugares, bestiario: this.bestiario }; }
  carregar(d) {
    if (!d) return;
    this.entradas = d.entradas ?? [];
    this.lugares = d.lugares ?? {};
    for (const [k, v] of Object.entries(d.bestiario ?? {})) if (this.bestiario[k]) Object.assign(this.bestiario[k], v);
  }
}

// "Capela de X" -> à / na / da / pela Capela de X (português com artigo e crase)
const FEM = new Set(['capela', 'aldeia', 'vila', 'cidade', 'fortaleza', 'ermida', 'atalaia', 'herdade', 'torre', 'igreja', 'abadia', 'quinta', 'granja', 'ponte', 'casa', 'floresta', 'colina', 'colinas']);
function comArtigos(nome) {
  const f = FEM.has(nome.split(/[\s-]/)[0].toLowerCase());
  return { a_lugar: (f ? 'à ' : 'ao ') + nome, em_lugar: (f ? 'na ' : 'no ') + nome, de_lugar: (f ? 'da ' : 'do ') + nome,
    por_lugar: (f ? 'pela ' : 'pelo ') + nome, O_lugar: (f ? 'A ' : 'O ') + nome, Em_lugar: (f ? 'Na ' : 'No ') + nome };
}
