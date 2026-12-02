// =====================================================================
// INTERAÇÃO (E e R)
// Procura a coisa mais próxima à frente do jogador e oferece a ação:
//   porta ......... E abrir/fechar · R tomar a casa como base
//   contêiner ..... E vasculhar (abre a tela de saque)
//   item no chão .. E pegar
//   árvore ........ E cortar (precisa de machado) -> madeira
//   rocha ......... E quebrar -> pedra
//   água/poço ..... E encher garrafa ou beber
//   altar ......... E rezar · R benzer água (talento Água benta)
//   cama/saco ..... E dormir
// Ações demoradas viram uma "ação em andamento" com barra; andar cancela.
// =====================================================================
import { CONFIG } from '../config.js';
import { OBJ, DEF_OBJ } from '../mundo/tiles.js';
import { sobrepoe } from '../mundo/colisao.js';
import { ITENS } from './itens.js';
import { MADEIRA_DE, MACHADOS, tipoConteiner } from './construcao.js';
import { zonaEm, motivoSemBase } from './regras.js';

const ALCANCE = 1.5; // tiles
const TIPOS_CASA = new Set(['casa', 'casa_cidade', 'celeiro', 'ruina']);

export function procurarInteracao(jogo) {
  const { mundo: m, jogador: j } = jogo;
  const T = CONFIG.TILE;
  const fx = j.x + Math.cos(j.angulo) * T * 0.6, fy = j.y + Math.sin(j.angulo) * T * 0.6;
  let melhor = null, melhorD = Infinity;
  const considerar = (alvo, cx, cy) => {
    if (Math.hypot(cx - j.x, cy - j.y) > ALCANCE * T) return;
    const d = Math.hypot(cx - fx, cy - fy);
    if (d < melhorD) { melhorD = d; melhor = alvo; }
  };

  // itens no chão
  for (const it of m.itensChao) {
    if (Math.abs(it.x - j.x) > T * 2 || Math.abs(it.y - j.y) > T * 2) continue;
    considerar({ tipo: 'item', ref: it, texto: `Pegar ${ITENS[it.id].nome}${it.qtd > 1 ? ' (' + it.qtd + ')' : ''}` }, it.x, it.y);
  }

  const ctx = Math.floor(fx / T), cty = Math.floor(fy / T);
  for (let ty = cty - 2; ty <= cty + 2; ty++) {
    for (let tx = ctx - 2; tx <= ctx + 2; tx++) {
      const o = m.getObj(tx, ty);
      const cx = (tx + 0.5) * T, cy = (ty + 0.5) * T;
      if (!o) {
        // água ao alcance (beira de rio, lago)
        if (m.defChao(tx, ty).agua && !m.ehBorda(tx, ty)) considerar(alvoAgua(jogo, tx, ty), cx, cy);
        continue;
      }
      if (o === OBJ.PORTA_FECHADA || o === OBJ.PORTA_ABERTA) {
        const alvo = { tipo: 'porta', tx, ty, texto: o === OBJ.PORTA_FECHADA ? 'Abrir porta' : 'Fechar porta' };
        const p = predioDaPorta(m, tx, ty);
        if (p && TIPOS_CASA.has(p.tipo) && !motivoSemBase(m, tx, ty)) {
          alvo.predio = p;
          alvo.textoR = jogo.base?.predio === p ? null : 'Tomar como base';
        }
        considerar(alvo, cx, cy);
      } else if (tipoConteiner(o)) {
        const c = m.conteineres.get(ty * m.largura + tx);
        const visto = c && c.inv && c.inv.vazio() ? ' (vazio)' : '';
        considerar({ tipo: 'conteiner', tx, ty, texto: `Vasculhar ${nomeObj(o)}${visto}` }, cx, cy);
      } else if (MADEIRA_DE[o]) {
        considerar({ tipo: 'arvore', tx, ty, texto: MACHADOS.has(j.arma) ? 'Cortar árvore' : 'Cortar árvore (precisa de machado)' }, cx, cy);
      } else if (o === OBJ.ARBUSTO_FRUTOS) {
        considerar({ tipo: 'frutos', tx, ty, texto: 'Colher frutos' }, cx, cy);
      } else if (o === OBJ.FOGUEIRA) {
        const inv = jogo.inventario;
        const cru = Object.keys(ITENS).find((id) => ITENS[id].cozinha && inv.contar(id) > 0);
        const suja = ['agua_suja', 'cantil_sujo'].find((id) => inv.contar(id) > 0);
        const b = jogo.habilidades.bonus();
        const textoR = suja ? (b.ferverAgua ? 'Ferver água' : null) : null;
        considerar({ tipo: 'fogueira', tx, ty, cru, suja, texto: cru ? `Assar ${ITENS[cru].nome.toLowerCase()}` : suja && !b.ferverAgua ? 'Ferver água (precisa do nó Ferver Água)' : 'Aquecer-se', textoR }, cx, cy);
      } else if (o === OBJ.ROCHA) {
        considerar({ tipo: 'rocha', tx, ty, texto: j.arma === 'maos' ? 'Quebrar rocha (precisa de ferramenta)' : 'Quebrar rocha' }, cx, cy);
      } else if (o === OBJ.POCO || o === OBJ.FONTE) {
        considerar({ ...alvoAgua(jogo, tx, ty), poco: true }, cx, cy);
      } else if (o === OBJ.ALTAR) {
        const b = jogo.habilidades.bonus();
        const temAgua = jogo.inventario.contar('agua_suja') + jogo.inventario.contar('agua') > 0;
        considerar({ tipo: 'altar', tx, ty, texto: 'Rezar', textoR: temAgua ? (b.benzerAgua ? 'Benzer água' : null) : null }, cx, cy);
      } else if (o === OBJ.CAMA || o === OBJ.SACO_DORMIR) {
        considerar({ tipo: 'dormir', tx, ty, texto: 'Dormir' }, cx, cy);
      }
    }
  }
  return melhor;
}

function alvoAgua(jogo, tx, ty) {
  const inv = jogo.inventario;
  const vazio = ['garrafa_vazia', 'cantil_vazio'].find((id) => inv.contar(id) > 0);
  return { tipo: 'agua', tx, ty, recipiente: vazio, texto: vazio ? `Encher ${ITENS[vazio].nome.toLowerCase()}` : 'Beber água', textoR: vazio ? 'Beber água' : null };
}

const nomeObj = (o) => ({ bau: 'o baú', barril: 'o barril', caixote: 'o caixote', armario: 'o armário', estante: 'a estante', prateleira: 'a prateleira', cama: 'a cama', arsenal: 'o suporte de armas', barraca: 'a banca' }[DEF_OBJ[o].conteiner] ?? '');

function predioDaPorta(m, tx, ty) {
  const t = m.getTeto(tx, ty);
  return t ? m.predios[t - 1] : null;
}

// Executa a interação. "tecla" = 'E' ou 'R'. Retorna { texto } ou { acao } ou { abrir }.
export function interagir(jogo, alvo, tecla = 'E') {
  if (!alvo) return null;
  const { mundo: m, jogador: j, inventario: inv, habilidades: hab, sobrevivencia: sob } = jogo;
  const b = hab.bonus();
  const T = CONFIG.TILE;
  const avisar = (lista) => lista.forEach((a) => jogo.hud.avisar(a));

  switch (alvo.tipo) {
    case 'porta': {
      if (tecla === 'R' && alvo.textoR) {
        jogo.base = { predio: alvo.predio, nome: alvo.predio.nome ?? 'Casa' };
        alvo.predio.dono = 'jogador';
        return { texto: 'Esta casa agora é a sua base. Guarde coisas nos baús e armários dela.' };
      }
      const o = m.getObj(alvo.tx, alvo.ty);
      if (o === OBJ.PORTA_FECHADA) { m.setObj(alvo.tx, alvo.ty, OBJ.PORTA_ABERTA); return { som: 'porta' }; }
      m.setObj(alvo.tx, alvo.ty, OBJ.PORTA_FECHADA);
      if (sobrepoe(m, j.x, j.y, j.raio)) { m.setObj(alvo.tx, alvo.ty, OBJ.PORTA_ABERTA); return { texto: 'Tem algo no caminho' }; }
      return { som: 'porta' };
    }
    case 'conteiner': {
      const z = zonaEm(m, alvo.tx, alvo.ty);
      if (z?.tipo === 'segura') return { texto: 'Isso é do povo do Burgo. Aqui não se saqueia.' };
      const c = jogo.abrirConteiner(alvo.tx, alvo.ty);
      return { abrir: c };
    }
    case 'item': {
      const it = alvo.ref;
      const n = inv.adicionar(it.id, it.qtd);
      if (!n) return { texto: 'Não cabe na mochila' };
      it.qtd -= n;
      if (it.qtd <= 0) m.itensChao.splice(m.itensChao.indexOf(it), 1);
      return { texto: `Pegou ${ITENS[it.id].nome}${n > 1 ? ' ×' + n : ''}` };
    }
    case 'arvore': {
      if (!MACHADOS.has(j.arma)) return { texto: 'Precisa de um machado na mão para cortar.' };
      const o = m.getObj(alvo.tx, alvo.ty);
      return { acao: { texto: 'Cortando...', duracao: 3.2 * b.tempoCorte, aoTerminar: () => {
        if (m.getObj(alvo.tx, alvo.ty) !== o) return;
        m.setObj(alvo.tx, alvo.ty, OBJ.TOCO);
        const n = inv.adicionar('madeira', MADEIRA_DE[o] + b.toraExtra);
        jogo.hud.avisar(n ? `+${n} madeira` : 'Mochila cheia: a madeira ficou no chão');
        if (!n) jogo.largarNoChao('madeira', MADEIRA_DE[o] + b.toraExtra, (alvo.tx + 0.5) * T, (alvo.ty + 0.5) * T);
      } } };
    }
    case 'rocha': {
      if (j.arma === 'maos') return { texto: 'Precisa de uma ferramenta (qualquer arma serve).' };
      return { acao: { texto: 'Quebrando pedra...', duracao: 3.8 * b.tempoPedra, aoTerminar: () => {
        if (m.getObj(alvo.tx, alvo.ty) !== OBJ.ROCHA) return;
        m.setObj(alvo.tx, alvo.ty, OBJ.NADA);
        const q = 2 + b.pedraExtra, n = inv.adicionar('pedra', q);
        jogo.hud.avisar(n ? `+${n} pedra` : 'Mochila pesada demais: a pedra ficou no chão');
        if (n < q) jogo.largarNoChao('pedra', q - n, (alvo.tx + 0.5) * T, (alvo.ty + 0.5) * T);
      } } };
    }
    case 'agua': {
      const beber = tecla === 'R' || !alvo.recipiente;
      if (beber) {
        return { acao: { texto: 'Bebendo...', duracao: 1.5, aoTerminar: () => {
          sob.sede = Math.min(100, sob.sede + 20);
          if (!alvo.poco && Math.random() < 0.25 * b.resistencia) { sob.doenca = 1; jogo.hud.avisar('A água do rio caiu mal...'); }
          else jogo.hud.avisar(alvo.poco ? 'Água fresca do poço' : 'Bebeu do rio');
        } } };
      }
      return { acao: { texto: 'Enchendo...', duracao: 1.2, aoTerminar: () => {
        if (!inv.remover(alvo.recipiente, 1)) return;
        // água de poço é limpa
        const cheio = alvo.poco ? (alvo.recipiente === 'cantil_vazio' ? 'cantil' : 'agua') : ITENS[alvo.recipiente].enche;
        inv.adicionar(cheio, 1);
        jogo.hud.avisar(`Encheu: ${ITENS[cheio].nome}`);
      } } };
    }
    case 'altar': {
      if (tecla === 'R' && alvo.textoR) {
        return { acao: { texto: 'Benzendo a água...', duracao: 3, aoTerminar: () => {
          let n = 0;
          for (const id of ['agua_suja', 'agua']) { const k = inv.contar(id); inv.remover(id, k); n += k; }
          inv.adicionar('agua_benta', n);
          jogo.hud.avisar(`${n} garrafa(s) de água benta`);
          avisar(hab.registrar('agua_benzida', n));
        } } };
      }
      const chave = alvo.ty * m.largura + alvo.tx;
      const ultima = jogo.oracoes.get(chave) ?? -1e9;
      if (jogo.tempo - ultima < 180) return { texto: 'Você já rezou aqui há pouco.' };
      return { acao: { texto: 'Rezando... Pater noster, qui es in caelis...', duracao: 6 * b.tempoReza, aoTerminar: () => {
        jogo.oracoes.set(chave, jogo.tempo);
        sob.cansaco = Math.max(0, sob.cansaco - b.rezaCansaco);
        jogo.hud.avisar('Uma paz estranha. O cansaço diminui.');
        avisar(hab.registrar('oracao'));
      } } };
    }
    case 'dormir': {
      if (sob.cansaco < 30) return { texto: 'Você ainda não está cansado.' };
      const sagrado = zonaEm(m, alvo.tx, alvo.ty)?.tipo === 'sagrado';
      return { acao: { texto: sagrado ? 'Dormindo sob o teto da Igreja...' : 'Dormindo...', duracao: 4, aoTerminar: () => {
        sob.dormir();
        if (sagrado && b.refugio) {
          sob.vida = Math.min(100, sob.vida + 15 * b.refugio);
          sob.doenca = 0;
          jogo.hud.avisar('Refúgio: dormiu em solo sagrado. Acordou curado.');
        } else jogo.hud.avisar('Dormiu. O corpo agradece.');
        if (sagrado) avisar(hab.registrar('descanso_sagrado'));
      } } };
    }
    case 'frutos': {
      return { acao: { texto: 'Colhendo...', duracao: 1.6, aoTerminar: () => {
        if (m.getObj(alvo.tx, alvo.ty) !== OBJ.ARBUSTO_FRUTOS) return;
        m.setObj(alvo.tx, alvo.ty, OBJ.ARBUSTO);
        const q = 1 + Math.floor(Math.random() * 2) + b.frutasExtra;
        const n = inv.adicionar('frutas', q);
        jogo.hud.avisar(n ? `+${n} frutas silvestres` : 'Mochila cheia');
        avisar(hab.registrar('colheita'));
      } } };
    }
    case 'fogueira': {
      if (tecla === 'R' && alvo.textoR) {
        return { acao: { texto: 'Fervendo água...', duracao: 4, aoTerminar: () => {
          let n = 0;
          for (const [suja, limpa] of [['agua_suja', 'agua'], ['cantil_sujo', 'cantil']]) { const k = inv.contar(suja); if (k) { inv.remover(suja, k); inv.adicionar(limpa, k); n += k; } }
          jogo.hud.avisar(`${n} recipiente(s) de água fervida — pode beber sem medo`);
        } } };
      }
      if (!alvo.cru) return { texto: 'O fogo aquece as mãos.' };
      return { acao: { texto: `Assando ${ITENS[alvo.cru].nome.toLowerCase()}...`, duracao: 3.5, aoTerminar: () => {
        if (!inv.remover(alvo.cru, 1)) return;
        const pronto = ITENS[alvo.cru].cozinha;
        if (!inv.adicionar(pronto, 1)) jogo.largarNoChao(pronto, 1, j.x, j.y);
        jogo.hud.avisar(`Pronto: ${ITENS[pronto].nome}`);
        avisar(hab.registrar('refeicao'));
      } } };
    }
  }
  return null;
}
