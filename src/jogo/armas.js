// =====================================================================
// CATÁLOGO DE ARMAS E ESCUDOS
// Nada disso aparece como número na tela (estilo DayZ): o jogador sente
// a diferença pelo alcance, pela velocidade, pelo empurrão e pelo som.
// Os valores serão usados pelo combate na Etapa 2.
//
// tipo: 'corpo' (corpo a corpo) | 'arco' | 'besta'
// dano: dano por acerto | alcance: em tiles | cadencia: segundos entre golpes
// empurrao: força do empurrão (tiles) | arco: abertura do golpe (graus)
// barulho: raio de barulho do golpe (tiles) | peso: kg | duasMaos: sem escudo
// raridade: 'comum' | 'incomum' | 'rara' (castelo dá raras na Etapa 3)
// =====================================================================

import { ARMAS_LENDARIAS, ESCUDOS_LENDARIOS } from './lendarios.js';

export const ARMAS = {
  maos:        { nome: 'Mãos nuas',      sprite: null,                tipo: 'corpo', dano: 4,  alcance: 0.8, cadencia: 0.45, empurrao: 0.3, arco: 60,  barulho: 2, peso: 0,   duasMaos: false, raridade: null },
  porrete:     { nome: 'Porrete',        sprite: 'arma_porrete',      tipo: 'corpo', dano: 14, alcance: 1.1, cadencia: 0.6,  empurrao: 0.9, arco: 90,  barulho: 4, peso: 1.2, duasMaos: false, raridade: 'comum' },
  adaga:       { nome: 'Adaga',          sprite: 'arma_adaga',        tipo: 'corpo', dano: 12, alcance: 0.9, cadencia: 0.35, empurrao: 0.2, arco: 50,  barulho: 2, peso: 0.4, duasMaos: false, raridade: 'comum' },
  faca:        { nome: 'Faca',           sprite: 'arma_faca',         tipo: 'corpo', dano: 9,  alcance: 0.8, cadencia: 0.32, empurrao: 0.15,arco: 50,  barulho: 2, peso: 0.3, duasMaos: false, raridade: 'comum' },
  espada:      { nome: 'Espada',         sprite: 'arma_espada',       tipo: 'corpo', dano: 24, alcance: 1.4, cadencia: 0.55, empurrao: 0.5, arco: 110, barulho: 4, peso: 1.4, duasMaos: false, raridade: 'incomum' },
  espada_longa:{ nome: 'Espada longa',   sprite: 'arma_espada_longa', tipo: 'corpo', dano: 32, alcance: 1.7, cadencia: 0.75, empurrao: 0.7, arco: 130, barulho: 5, peso: 2.0, duasMaos: true,  raridade: 'rara' },
  falcata:     { nome: 'Falcata',        sprite: 'arma_falcata',      tipo: 'corpo', dano: 28, alcance: 1.3, cadencia: 0.6,  empurrao: 0.6, arco: 110, barulho: 4, peso: 1.3, duasMaos: false, raridade: 'rara' },
  maca:        { nome: 'Maça',           sprite: 'arma_maca',         tipo: 'corpo', dano: 26, alcance: 1.2, cadencia: 0.7,  empurrao: 1.2, arco: 90,  barulho: 6, peso: 2.2, duasMaos: false, raridade: 'incomum', furaArmadura: true },
  mangual:     { nome: 'Mangual',        sprite: 'arma_mangual',      tipo: 'corpo', dano: 30, alcance: 1.4, cadencia: 0.85, empurrao: 1.3, arco: 120, barulho: 7, peso: 2.4, duasMaos: false, raridade: 'rara', furaArmadura: true },
  machado:     { nome: 'Machado',        sprite: 'arma_machado',      tipo: 'corpo', dano: 24, alcance: 1.2, cadencia: 0.7,  empurrao: 0.8, arco: 90,  barulho: 5, peso: 1.6, duasMaos: false, raridade: 'comum' },
  machado_guerra:{ nome: 'Machado de guerra', sprite: 'arma_machado_guerra', tipo: 'corpo', dano: 38, alcance: 1.5, cadencia: 1.0, empurrao: 1.4, arco: 120, barulho: 7, peso: 3.2, duasMaos: true, raridade: 'rara' },
  martelo:     { nome: 'Martelo de guerra', sprite: 'arma_martelo',   tipo: 'corpo', dano: 34, alcance: 1.5, cadencia: 0.95, empurrao: 1.6, arco: 100, barulho: 8, peso: 3.0, duasMaos: true,  raridade: 'rara', furaArmadura: true },
  lanca:       { nome: 'Lança',          sprite: 'arma_lanca',        tipo: 'corpo', dano: 22, alcance: 2.2, cadencia: 0.7,  empurrao: 0.9, arco: 30,  barulho: 4, peso: 2.0, duasMaos: true,  raridade: 'comum', estocada: true },
  alabarda:    { nome: 'Alabarda',       sprite: 'arma_alabarda',     tipo: 'corpo', dano: 34, alcance: 2.4, cadencia: 1.0,  empurrao: 1.2, arco: 60,  barulho: 6, peso: 3.4, duasMaos: true,  raridade: 'rara' },
  foice:       { nome: 'Foice',          sprite: 'arma_foice',        tipo: 'corpo', dano: 20, alcance: 1.6, cadencia: 0.8,  empurrao: 0.6, arco: 140, barulho: 4, peso: 2.0, duasMaos: true,  raridade: 'comum' },
  forcado:     { nome: 'Forcado',        sprite: 'arma_forcado',      tipo: 'corpo', dano: 16, alcance: 2.0, cadencia: 0.7,  empurrao: 1.0, arco: 30,  barulho: 4, peso: 1.8, duasMaos: true,  raridade: 'comum', estocada: true },
  arco:        { nome: 'Arco curto',     sprite: 'arma_arco',         tipo: 'arco',  dano: 20, alcance: 14,  cadencia: 0.9,  empurrao: 0.3, barulho: 1, peso: 0.8, duasMaos: true, municao: 'flecha', raridade: 'incomum' },
  arco_longo:  { nome: 'Arco longo',     sprite: 'arma_arco_longo',   tipo: 'arco',  dano: 30, alcance: 20,  cadencia: 1.2,  empurrao: 0.4, barulho: 1, peso: 1.2, duasMaos: true, municao: 'flecha', raridade: 'rara' },
  besta:       { nome: 'Besta',          sprite: 'arma_besta',        tipo: 'besta', dano: 40, alcance: 18,  cadencia: 2.2,  empurrao: 0.8, barulho: 2, peso: 3.0, duasMaos: true, municao: 'virote', raridade: 'rara' },
  besta_pesada:{ nome: 'Besta pesada',   sprite: 'arma_besta_pesada', tipo: 'besta', dano: 60, alcance: 22,  cadencia: 3.2,  empurrao: 1.2, barulho: 3, peso: 5.0, duasMaos: true, municao: 'virote', raridade: 'rara' },
};

// defesa: fração do dano frontal bloqueado | lentidao: multiplicador ao andar
export const ESCUDOS = {
  broquel:   { nome: 'Broquel',             sprite: 'escudo_broquel',  defesa: 0.35, peso: 1.5, lentidao: 1.0,  raridade: 'incomum' },
  madeira:   { nome: 'Escudo de madeira',   sprite: 'escudo_madeira',  defesa: 0.45, peso: 3.0, lentidao: 0.97, raridade: 'comum' },
  redondo:   { nome: 'Escudo redondo',      sprite: 'escudo_redondo',  defesa: 0.55, peso: 4.0, lentidao: 0.95, raridade: 'incomum' },
  heraldico: { nome: 'Escudo heráldico',    sprite: 'escudo_heraldico',defesa: 0.65, peso: 4.5, lentidao: 0.94, raridade: 'rara' },
  amendoado: { nome: 'Escudo amendoado',    sprite: 'escudo_amendoado',defesa: 0.75, peso: 6.0, lentidao: 0.9,  raridade: 'rara' },
};

// Ordem usada pela tecla de teste Q (some quando o inventário existir)
// Lendários (jogo/lendarios.js): herdam da arma/escudo "base" e trocam o que mudar
for (const [id, l] of Object.entries(ARMAS_LENDARIAS)) ARMAS[id] = { ...ARMAS[l.base], ...l };
for (const [id, l] of Object.entries(ESCUDOS_LENDARIOS)) ESCUDOS[id] = { ...ESCUDOS[l.base], ...l };

export const ORDEM_TESTE_ARMAS = ['maos', 'porrete', 'adaga', 'espada', 'falcata', 'maca', 'machado', 'lanca', 'arco', 'besta',
  'faca', 'espada_longa', 'mangual', 'machado_guerra', 'martelo', 'alabarda', 'foice', 'forcado', 'arco_longo', 'besta_pesada'];
export const ORDEM_TESTE_ESCUDOS = [null, 'madeira', 'broquel', 'redondo', 'heraldico', 'amendoado'];
