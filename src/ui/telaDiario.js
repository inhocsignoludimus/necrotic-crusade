// =====================================================================
// DIÁRIO DE VIAGEM (J) — metade esquerda (ui_spec.md §5)
// Abas: Diário (entradas automáticas), Lugares, Bestiário, Facções e
// Relíquias. Q/E trocam a aba com o diário aberto; a roda rola a página.
// Facções e Relíquias ainda não têm sistema: mostram a página vazia.
// =====================================================================
import { UI } from './assetsUi.js';
import { COR, F, texto, nove, tres, icone, quebrar, paragrafo, barra } from './ui9.js';
import { ABAS_DIARIO, BESTIARIO, iconeLugar } from './textos.js';
import { zonaEm } from '../jogo/regras.js';
import { FACCOES, palavraRep } from '../jogo/faccoes.js';
const F2 = F;

export class TelaDiario {
  constructor(ui) { this.ui = ui; this.aba = 0; this.rolagem = 0; this.alturaConteudo = 0; }

  trocar(d) { this.aba = (this.aba + d + ABAS_DIARIO.length) % ABAS_DIARIO.length; this.rolagem = 0; }
  rolar(d) { this.rolagem = Math.max(0, Math.min(Math.max(0, this.alturaConteudo - 220), this.rolagem + d * 18)); }

  desenhar(ctx, T, jogo, assets) {
    const ui = this.ui, s = T.s;
    const X = (x) => T.X.tl(x), Y = (y) => T.Y.t(y);
    nove(ctx, T, 'painel_couro', X(2), Y(2), 316 * s, 286 * s, 12);
    ui.reg({ id: 'fundoDiario', fundo: true, rolar: true, x: X(2), y: Y(2), w: 316 * s, h: 286 * s });
    nove(ctx, T, 'pergaminho', X(14), Y(42), 292 * s, 236 * s, 12);
    ctx.fillStyle = COR.pal.ouro[1]; ctx.fillRect(X(14), Y(41), 292 * s, s);
    ctx.font = F.fraktur(T, 38); texto(ctx, T, 'Diário de Viagem', X(160), Y(10.5), COR.ouro, 'center', 'middle');
    // fechar
    nove(ctx, T, ui.hoverId === 'fecharDiario' ? 'botao_ativo' : 'botao', X(298), Y(6), 14 * s, 13 * s, 3);
    ctx.font = F.cinzel(T, 22, 700); texto(ctx, T, '×', X(305), Y(12), COR.claro, 'center', 'middle');
    ui.reg({ id: 'fecharDiario', clique: 'fecharDiario', x: X(298), y: Y(6), w: 14 * s, h: 13 * s });
    // abas
    ABAS_DIARIO.forEach((a, i) => {
      const x = 14 + i * 58, ativa = i === this.aba;
      tres(ctx, T, ativa ? 'aba_ativa' : 'aba_inativa', X(x), Y(18), 56 * s, 22 * s, 6);
      icone(ctx, T, a.icone, X(x + 3), Y(20));
      ctx.font = F.cinzel(T, 14, 700);
      texto(ctx, T, a.nome, X(x + 35), Y(28), ativa ? '#FAE8B4' : COR.mudo, 'center', 'middle');
      const nova = (a.id === 'diario' && jogo.diario.entradas.some((e) => e.nova)) || (a.id === 'bestiario' && Object.values(jogo.diario.bestiario).some((b) => b.nova));
      if (nova && !ativa) { ctx.fillStyle = COR.pal.sangue[4]; ctx.fillRect(X(x + 50), Y(19), 4 * s, 4 * s); }
      ui.reg({ id: 'abaDiario' + i, abaDiario: i, x: X(x), y: Y(18), w: 56 * s, h: 22 * s });
    });

    // página (recortada)
    ctx.save();
    ctx.beginPath(); ctx.rect(X(20), Y(47), 280 * s, 224 * s); ctx.clip();
    const id = ABAS_DIARIO[this.aba].id;
    const y0 = 50 - this.rolagem;
    let fim = y0;
    if (id === 'diario') fim = this.paginaDiario(ctx, T, jogo, y0);
    else if (id === 'lugares') fim = this.paginaLugares(ctx, T, jogo, y0);
    else if (id === 'bestiario') fim = this.paginaBestiario(ctx, T, jogo, y0);
    else if (id === 'faccoes') fim = this.paginaFaccoes(ctx, T, jogo, y0);
    else fim = this.paginaReliquias(ctx, T, jogo, y0);
    ctx.restore();
    this.alturaConteudo = fim - y0;
    jogo.diario.marcarLidas(id);
    ctx.font = F.cinzel(T, 13, 400);
    texto(ctx, T, '‹  J fecha  ·  Q/E troca a aba  ·  roda rola  ›', X(160), Y(281.5), COR.mudo, 'center', 'middle');
  }

  paginaDiario(ctx, T, jogo, y) {
    const s = T.s, X = (x) => T.X.tl(x), Y = (v) => T.Y.t(v);
    const ents = jogo.diario.entradas;
    if (!ents.length) return this.paginaVazia(ctx, T, y, 'Página em branco', 'Ainda não escrevi nada.', '');
    let primeiro = true;
    for (const e of ents) {
      if (!primeiro) { ctx.fillStyle = COR.pal.perg[1]; ctx.fillRect(X(40), Y(y - 4), 240 * s, s); }
      primeiro = false;
      if (e.nova) {
        icone(ctx, T, 'selo', X(22), Y(y));
        ctx.font = F.italico(T, 18); texto(ctx, T, 'novo', X(282), Y(y + 1), COR.tintaVerm, 'right', 'top', false);
      }
      ctx.font = F.cinzel(T, 22, 700); texto(ctx, T, `Dia ${e.dia} — ${e.fase}`, X(42), Y(y), COR.tintaVerm, 'left', 'top', false);
      ctx.font = F.cinzel(T, 66, 900); texto(ctx, T, e.texto[0], X(41), Y(y + 8.5), COR.tintaVerm, 'left', 'top', false);
      const recuo = Math.max(X(58), X(41) + ctx.measureText(e.texto[0]).width + 2 * s);
      ctx.font = F.alegreya(T, 24);
      const entre = Math.round(8.6 * s);
      // as duas primeiras linhas recuam para a capitular
      const linhas = quebrar(ctx, e.texto.slice(1), 222 * s - (recuo - X(58)));
      let yy = Y(y + 10.5);
      linhas.forEach((ln, i) => { texto(ctx, T, ln, i < 2 ? recuo : X(42), yy, COR.tinta, 'left', 'top', false); yy += entre; });
      y = Math.max((yy - T.Y.t(0)) / s, y + 30) + 8;
    }
    return y;
  }

  paginaLugares(ctx, T, jogo, y) {
    const s = T.s, X = (x) => T.X.tl(x), Y = (v) => T.Y.t(v);
    const lista = Object.entries(jogo.diario.lugares);
    if (!lista.length) return this.paginaVazia(ctx, T, y, 'Lugares', 'Nenhum lugar anotado ainda.', '');
    const ordem = ['cidade', 'mosteiro', 'igreja', 'capela', 'castelo', 'vila', 'aldeia', 'fazenda', 'torre', 'oasis', 'ruina', 'cidade_caida'];
    lista.sort((a, b) => (ordem.indexOf(a[1].tipo) - ordem.indexOf(b[1].tipo)) || a[1].dia - b[1].dia);
    for (const [nome, l] of lista) {
      icone(ctx, T, iconeLugar(l.tipo), X(24), Y(y));
      const lugar = jogo.mundo.lugares.find((q) => q.nome === nome);
      const z = lugar ? zonaEm(jogo.mundo, lugar.x + (lugar.w >> 1), lugar.y + (lugar.h >> 1)) : null;
      const marcas = [z?.tipo === 'sagrado' ? '☩ solo sagrado' : '', z?.tipo === 'segura' ? 'zona segura' : '', jogo.base && lugar && jogo.base.predio && dentroLugar(jogo.base.predio, lugar) ? '⚑ base' : ''].filter(Boolean).join(' · ');
      ctx.font = F.cinzel(T, 19, 700); texto(ctx, T, nome, X(44), Y(y - 1), COR.tintaVerm, 'left', 'top', false);
      ctx.font = F.italico(T, 17);
      texto(ctx, T, `${tipoLegivel(l.tipo)} · visitado no Dia ${l.dia}${marcas ? ' · ' + marcas : ''}`, X(44), Y(y + 7), '#6E5032', 'left', 'top', false);
      y += 18;
    }
    return y;
  }

  paginaBestiario(ctx, T, jogo, y) {
    const s = T.s, X = (x) => T.X.tl(x), Y = (v) => T.Y.t(v);
    for (const b of BESTIARIO) {
      const d = jogo.diario.bestiario[b.id], visto = d.encontros > 0;
      ctx.fillStyle = COR.pal.madeira[1]; ctx.fillRect(X(24), Y(y), 47 * s, 57 * s);
      ctx.fillStyle = COR.pal.perg[2]; ctx.fillRect(X(25), Y(y + 1), 45 * s, 55 * s);
      this.retrato(ctx, T, b.id, X(47), Y(y + 54), visto);
      const abertas = d.notas.filter(Boolean).length;
      ctx.font = F.cinzel(T, 24, 700); texto(ctx, T, visto ? b.nome : '? ? ?', X(78), Y(y), COR.tintaVerm, 'left', 'top', false);
      ctx.font = F.italico(T, 17);
      texto(ctx, T, visto ? `Encontros: ${d.encontros} · notas ${abertas}/3` : 'Ainda não visto', X(78), Y(y + 9), '#6E5032', 'left', 'top', false);
      for (let i = 0; i < 3; i++) barra(ctx, T, X(226 + i * 9), Y(y + 2), 7 * s, 7 * s, d.notas[i] ? 1 : 0, COR.pal.ouro[4]);
      if (d.nova) { icone(ctx, T, 'selo', X(284), Y(y)); }
      ctx.font = F.alegreya(T, 21);
      let yy = Y(y + 17);
      const entre = Math.round(7.4 * s);
      if (!visto) { yy = paragrafo(ctx, T, 'Boato: ' + b.boato, X(78), yy, 222 * s, '#78603F', entre); }
      else {
        for (let i = 0; i < 3; i++) {
          const n = b.notas[i];
          yy = paragrafo(ctx, T, d.notas[i] ? n.texto : `Nota trancada: ${n.abre.toLowerCase()}.`, X(78), yy, 222 * s, d.notas[i] ? COR.tinta : '#8A7050', entre);
        }
      }
      y = Math.max((yy - T.Y.t(0)) / s, y + 58) + 8;
    }
    ctx.font = F.italico(T, 16);
    texto(ctx, T, 'Cada nota nova vale 1 ponto de habilidade. Nada aqui mostra vida ou dano em números.', X(24), Y(y), '#6E5032', 'left', 'top', false);
    return y + 10;
  }

  paginaFaccoes(ctx, T, jogo, y) {
    const s = T.s, X = (x) => T.X.tl(x), Y = (v) => T.Y.t(v), F = jogo.faccao;
    if (!F) return y;
    for (const [id, f] of Object.entries(FACCOES)) {
      ctx.font = F2.cinzel(T, 20, 700); texto(ctx, T, f.nome, X(24), Y(y), COR.tintaVerm, 'left', 'top', false);
      ctx.font = F2.italico(T, 17); texto(ctx, T, `${palavraRep(F.rep[id])} · ${f.desc}`, X(24), Y(y + 7), '#6E5032', 'left', 'top', false);
      barra(ctx, T, X(24), Y(y + 14), 120 * s, 3 * s, (F.rep[id] + 100) / 200, COR.pal.ouro[3]);
      y += 21;
    }
    ctx.font = F2.cinzel(T, 20, 700); texto(ctx, T, 'Trabalhos aceitos', X(24), Y(y + 2), COR.tintaVerm, 'left', 'top', false); y += 11;
    ctx.font = F2.alegreya(T, 19);
    if (!F.missoes.length) { texto(ctx, T, 'Nenhum. O Capitão do Burgo e o Irmão Gualter sempre têm serviço.', X(30), Y(y), COR.tinta, 'left', 'top', false); y += 8; }
    for (const ms of F.missoes) { texto(ctx, T, `${F.pronta(ms) ? '◆' : '◇'} ${ms.titulo} — ${ms.deNome}: ${F.progresso(ms)}`, X(30), Y(y), COR.tinta, 'left', 'top', false); y += 8; }
    ctx.font = F2.cinzel(T, 20, 700); texto(ctx, T, 'Quem anda comigo', X(24), Y(y + 4), COR.tintaVerm, 'left', 'top', false); y += 13;
    ctx.font = F2.alegreya(T, 19);
    const rs = F.recrutas.filter((r) => !r.escolta);
    if (!rs.length) { texto(ctx, T, 'Ninguém. Sobreviventes nas aldeias aceitam vir com comida ou um favor.', X(30), Y(y), COR.tinta, 'left', 'top', false); y += 8; }
    for (const r of rs) { texto(ctx, T, `${r.nome} — ${r.tarefa}, ${r.hp > 50 ? 'inteiro' : r.hp > 25 ? 'ferido' : 'mal'}`, X(30), Y(y), COR.tinta, 'left', 'top', false); y += 8; }
    ctx.font = F2.italico(T, 16);
    texto(ctx, T, `Trabalhos cumpridos: ${F.feitas.filter((f) => f.titulo !== 'resgatado').length}`, X(24), Y(y + 3), '#6E5032', 'left', 'top', false);
    return y + 12;
  }

  paginaReliquias(ctx, T, jogo, y) {
    const s = T.s, X = (x) => T.X.tl(x), Y = (v) => T.Y.t(v);
    const n = jogo.inventario.contar('reliquia');
    if (!n) return this.paginaVazia(ctx, T, y, 'Relíquias', 'Nenhuma relíquia, carta ou página de crônica anotada ainda. Capelas e mosteiros às vezes guardam um relicário.', 'Cartas e crônicas chegam numa próxima etapa.');
    icone(ctx, T, 'reliquia', X(24), Y(y), 2);
    ctx.font = F.cinzel(T, 22, 700); texto(ctx, T, n > 1 ? `Relicários (${n})` : 'Relicário', X(62), Y(y + 2), COR.tintaVerm, 'left', 'top', false);
    ctx.font = F.alegreya(T, 21);
    paragrafo(ctx, T, 'Osso de um santo em seda velha. Sem poder mágico: vale pela fé, fortalece os ritos e se troca bem no Burgo.', X(62), Y(y + 11), 220 * s, COR.tinta, Math.round(7.4 * s));
    return y + 50;
  }

  paginaVazia(ctx, T, y, titulo, txt, nota) {
    const s = T.s, X = (x) => T.X.tl(x), Y = (v) => T.Y.t(v);
    ctx.font = F.cinzel(T, 24, 700); texto(ctx, T, titulo, X(160), Y(y + 4), COR.tintaVerm, 'center', 'top', false);
    ctx.font = F.alegreya(T, 22);
    let yy = Y(y + 16);
    for (const ln of quebrar(ctx, txt, 240 * s)) { texto(ctx, T, ln, X(160), yy, COR.tinta, 'center', 'top', false); yy += Math.round(7.8 * s); }
    if (nota) { ctx.font = F.italico(T, 17); texto(ctx, T, nota, X(160), yy + 4 * s, '#6E5032', 'center', 'top', false); yy += 10 * s; }
    return (yy - T.Y.t(0)) / s;
  }

  retrato(ctx, T, tipo, cx, baseY, visto) {
    const im = UI.retratos[tipo];
    if (!im) return;
    const s = T.s, fw = im.width / 12, fh = im.height;
    if (!this.silhuetas) this.silhuetas = {};
    let src = im;
    if (!visto) {
      // silhueta em tinta (o mesmo sprite, preenchido)
      if (!this.silhuetas[tipo]) {
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
        const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#4a3420'; g.fillRect(0, 0, c.width, c.height);
        this.silhuetas[tipo] = c;
      }
      src = this.silhuetas[tipo];
    }
    if (!this.caixas) this.caixas = {};
    let bb = this.caixas[tipo];
    if (!bb) {
      const c = document.createElement('canvas'); c.width = fw; c.height = fh;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0, fw, fh, 0, 0, fw, fh);
      const d = g.getImageData(0, 0, fw, fh).data;
      let x0 = fw, y0 = fh, x1 = 0, y1 = 0;
      for (let yy = 0; yy < fh; yy++) for (let xx = 0; xx < fw; xx++) if (d[(yy * fw + xx) * 4 + 3] > 0) { x0 = Math.min(x0, xx); y0 = Math.min(y0, yy); x1 = Math.max(x1, xx); y1 = Math.max(y1, yy); }
      bb = this.caixas[tipo] = x1 >= x0 ? { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } : { x: 0, y: 0, w: fw, h: fh };
    }
    const esc = bb.h * 2 <= 54 ? 2 : 1;
    ctx.drawImage(src, bb.x, bb.y, bb.w, bb.h, Math.round(cx - (bb.w * esc * s) / 2), Math.round(baseY - bb.h * esc * s), bb.w * esc * s, bb.h * esc * s);
  }
}

function tipoLegivel(t) {
  return { cidade: 'cidade murada', mosteiro: 'mosteiro', igreja: 'igreja', capela: 'capela', castelo: 'castelo', vila: 'vila', aldeia: 'aldeia', fazenda: 'herdade', torre: 'torre', oasis: 'oásis', ruina: 'abandonada', cidade_caida: 'cidade caída' }[t] ?? t;
}
function dentroLugar(p, l) { return p.x >= l.x && p.y >= l.y && p.x < l.x + l.w && p.y < l.y + l.h; }
