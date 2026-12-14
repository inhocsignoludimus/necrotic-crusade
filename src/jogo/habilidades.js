// =====================================================================
// ÁRVORE DE HABILIDADES — Necrotic Crusade
// (segue o documento "arvore_habilidades.md" do Rodrigo, + ramo Exorcismo:
//  a "classe mago" do jogo, sem magia — fé, rito, água benta, relíquias)
//
// PONTOS vêm de: dias sobrevividos, lugares descobertos e anotações no
// bestiário. Um ponto LIBERA O NÍVEL 1 de um nó (se os requisitos já
// estiverem liberados). Os NÍVEIS SEGUINTES sobem SÓ COM O USO: cada nó
// conta um tipo de evento (ex.: Primeiros Socorros conta ataduras
// aplicadas). Eventos só contam depois que o nó foi liberado.
//
// "ativo": true = já tem efeito no jogo; texto = etapa em que o efeito chega.
// =====================================================================

export const FONTES_DE_PONTOS = {
  INICIAIS: 2,
  POR_DIA: 1,              // cada dia sobrevivido
  LUGARES_POR_PONTO: 3,    // a cada 3 lugares descobertos
  POR_ANOTACAO: 1,         // cada anotação nova no bestiário (Etapa 2)
  DURACAO_DIA_S: 1440,     // 24 min reais por dia até o ciclo dia/noite (Etapa 4) existir
};

// usos: quantos eventos para ir ao nível 2, 3... (acumulado desde o nível 1)
const n = (id, nome, max, req, evento, desc, sobe, ativo = true, usos = null) =>
  ({ id, nome, max, req, evento, desc, sobe, ativo, usos: usos ?? [12, 30].slice(0, max - 1) });

export const RAMOS = [
  { id: 'combate', nome: 'Combate', cor: '#b0463a', nos: [
    n('laminas', 'Lâminas', 3, [], 'acerto_lamina', 'Golpes de lâmina voltam mais rápido e cortam mais fundo.', 'acertos com espada, adaga ou falcata', true),
    n('impacto', 'Impacto', 3, [], 'acerto_impacto', 'Armas de impacto atordoam por mais tempo e derrubam com mais frequência.', 'acertos com porrete, maça ou machado', true),
    n('haste', 'Haste', 3, [], 'acerto_haste', 'A lança empurra mais longe e mantém os mortos a distância.', 'acertos com lança', true),
    n('escudo_erguido', 'Escudo Erguido', 3, ['laminas'], 'bloqueio', 'Bloquear gasta menos vigor e segura mais; no nível 2 o bloqueio atordoa quem mordeu.', 'golpes bloqueados', true),
    n('arco_besta', 'Arco e Besta', 3, ['haste'], 'disparo_acerto', 'Mira parada balança menos; recarga da besta mais curta.', 'disparos que acertam', true),
    n('golpe_cranio', 'Golpe no Crânio', 2, ['laminas', 'impacto'], 'abate_cabeca', 'Golpes pela cabeça derrubam comuns de uma vez com mais frequência.', 'necróticos abatidos na cabeça', true, [8]),
    n('disparo_silencioso', 'Disparo Silencioso', 2, ['arco_besta'], 'abate_silencioso', 'Arco e besta fazem bem menos ruído.', 'abates sem ser notado', true, [8]),
    n('maos_calejadas', 'Mãos Calejadas', 1, ['escudo_erguido', 'golpe_cranio'], null, 'Sequências de golpes cansam menos; a arma gasta mais devagar.', 'nível único', true),
  ] },
  { id: 'sobrevivencia', nome: 'Sobrevivência', cor: '#4f7a3a', nos: [
    n('forragear', 'Forragear', 3, [], 'colheita', 'Acha mais comida no mato e reconhece o que é venenoso.', 'plantas e frutos colhidos'),
    n('cozinhar', 'Cozinhar', 3, [], 'refeicao', 'Comida cozida sacia mais e estraga mais devagar.', 'refeições preparadas', true, [6, 15]),
    n('primeiros_socorros', 'Primeiros Socorros', 3, [], 'atadura', 'Ataduras param o sangramento mais rápido e duram mais.', 'ataduras aplicadas', true, [6, 15]),
    n('furtividade', 'Furtividade', 3, ['forragear'], 'agachado', 'Andar agachado faz menos ruído; os mortos demoram a notar.', 'tempo agachado perto de necróticos', true),
    n('ferver_agua', 'Ferver Água', 1, ['cozinhar'], null, 'Água do rio fervida não adoece.', 'nível único'),
    n('sutura', 'Sutura', 2, ['primeiros_socorros'], 'ferida_tratada', 'Costura feridas fundas com agulha e linha: a vida volta mais rápido.', 'feridas tratadas', true, [6]),
    n('ler_rastros', 'Ler Rastros', 2, ['furtividade'], 'rastro', 'Vê pegadas recentes de necróticos e de gente no chão.', 'rastros seguidos', true, [8]),
    n('resistir_inverno', 'Resistir ao Inverno', 2, ['ferver_agua'], 'noite_relento', 'Fome, sede e frio caem mais devagar fora de casa.', 'noites ao relento', true, [4]),
  ] },
  { id: 'oficios', nome: 'Ofícios', cor: '#8a6a3a', nos: [
    n('carpintaria', 'Carpintaria', 3, [], 'peca_madeira', 'Tábuas, cabos e porretes saem melhores e com menos madeira.', 'peças de madeira feitas'),
    n('ferraria', 'Ferraria', 3, [], 'peca_forjada', 'Forja pregos, facas, machados, lanças (e maças e espadas nos níveis altos) na bigorna (aba Ofícios).', 'peças forjadas', true),
    n('construcao_base', 'Construção de Base', 3, ['carpintaria'], 'peca_base', 'Paredes, portas e paliçadas mais resistentes e rápidas de erguer.', 'peças de base erguidas'),
    n('flecheiro', 'Flecheiro', 2, ['carpintaria'], 'flecha_feita', 'Faz flechas e virotes (aba Ofícios); recupera mais flechas dos corpos.', 'flechas e virotes feitos', true, [10]),
    n('afiar_reparar', 'Afiar e Reparar', 3, ['ferraria'], 'arma_reparada', 'Afia a arma da mão na pedra: corta mais fundo por um dia (aba Ofícios).', 'armas reparadas', true),
    n('armadilhas', 'Armadilhas', 2, ['construcao_base'], 'armadilha', 'Estacas com sino (modo construção): ferem e prendem os mortos e tocam quando pegam um.', 'armadilhas que pegaram algo', true, [6]),
    n('fortificar', 'Fortificar', 2, ['flecheiro', 'armadilhas'], 'noite_sem_brecha', 'As portas da sua base aguentam mais antes de serem arrombadas.', 'noites sem brecha na base', true, [4]),
    n('armeiro', 'Armeiro', 1, ['afiar_reparar'], null, 'Monta escudos e cotas simples com couro e ferro.', 'nível único', true),
  ] },
  { id: 'fe', nome: 'Fé', cor: '#c9a23c', nos: [
    n('coragem', 'Coragem', 3, [], 'necrotico_perto', 'Cercado por três ou mais, você leva um pouco menos de dano.', 'necróticos enfrentados de perto', true),
    n('esperanca', 'Esperança', 3, [], 'noite_sobrevivida', 'Ao amanhecer recupera vigor; o cansaço pesa menos.', 'noites sobrevividas', true, [3, 8]),
    n('caridade', 'Caridade', 3, [], 'doacao_comida', 'Dar comida a quem precisa; estranhos confiam mais em você.', 'comida e ataduras dadas a outros', true),
    n('vigilia', 'Vigília', 2, ['coragem'], 'hora_noite', 'À noite a sua luz alcança mais longe.', 'horas acordado à noite', true, [10]),
    n('refugio', 'Refúgio', 2, ['esperanca'], 'descanso_sagrado', 'Dormir em igreja, capela ou mosteiro cura mais e tira a doença leve.', 'descansos em solo sagrado', true, [4]),
    n('esmola', 'Esmola', 2, ['caridade'], 'doacao_mosteiro', 'Monges e mercadores do Burgo vendem mais barato. (Esmola: solte moedas na loja do irmão do mosteiro.)', 'doações em mosteiros', true, [5]),
    n('jejum', 'Jejum', 1, ['refugio'], null, 'A fome cai mais devagar; ficar com fome não tira vida tão cedo.', 'nível único'),
    n('firmeza', 'Firmeza', 1, ['vigilia', 'refugio'], null, 'Cercado, o dano cai ainda mais; os recrutas por perto não entram em pânico (Etapa 5).', 'nível único', true),
  ] },
  { id: 'lideranca', nome: 'Liderança', cor: '#5a7aa0', nos: [
    n('recrutar', 'Recrutar', 3, [], 'recrutado', 'Cada nível: mais um recruta pode seguir você.', 'sobreviventes convencidos', true, [3, 8]),
    n('barganha', 'Barganha', 3, [], 'troca', 'Preços melhores com mercadores e na cidade murada.', 'trocas feitas', true),
    n('comandar', 'Comandar', 2, ['recrutar'], 'ordem', 'Dar ordens aos recrutas (seguir, ficar de guarda, ir para a base) faz o nó subir.', 'ordens cumpridas', true, [10]),
    n('vigias', 'Vigias', 2, ['comandar'], 'ataque_avisado', 'Recrutas na base avisam de mais longe quando os mortos chegam.', 'ataques avisados a tempo', true, [4]),
    n('dividir_tarefas', 'Dividir Tarefas', 2, ['comandar'], 'tarefa_recruta', 'Recrutas na base juntam lenha e pedra no baú mais rápido.', 'tarefas concluídas por recrutas', true, [10]),
    n('reputacao', 'Reputação', 3, ['barganha'], 'favor_faccao', 'Missões rendem mais reputação com as facções.', 'favores feitos a facções', true, [3, 8]),
    n('juramento', 'Juramento', 1, ['dividir_tarefas', 'reputacao'], null, 'Recrutas juramentados não desertam com fome ou medo.', 'nível único', true),
    n('senhor_burgo', 'Senhor do Burgo', 1, ['juramento', 'vigias'], null, 'Sua base vira um burgo: mais dois recrutas.', 'nível único', true),
  ] },
  { id: 'exorcismo', nome: 'Exorcismo', cor: '#d8c8a0', nos: [
    n('oracao', 'Oração', 3, [], 'oracao', 'Rezar no altar leva menos tempo e tira mais cansaço; acalma o medo.', 'orações feitas em altares', true, [5, 12]),
    n('agua_benta', 'Água Benta', 3, ['oracao'], 'agua_benzida', 'Benze água no altar (R). Atirada num necrótico, queima a carne podre.', 'garrafas benzidas', true, [6, 15]),
    n('incenso', 'Incenso', 3, ['oracao'], 'incenso_queimado', 'O turíbulo aceso afasta os mortos por um tempo; dura mais e alcança mais longe.', 'incensos queimados', true),
    n('bencao_arma', 'Bênção da Arma', 2, ['agua_benta'], 'golpe_bento', 'Usar água benta com arma de corpo a corpo na mão unge a lâmina: fere em dobro por um tempo.', 'necróticos feridos com arma benzida', true, [10]),
    n('ladainha', 'Ladainha', 2, ['agua_benta', 'incenso'], 'hesitacao', 'Rezar em voz alta (segurar Z) faz os necróticos por perto pararem; cansa.', 'necróticos que hesitaram', true, [10]),
    n('reliquias', 'Relíquias', 2, ['incenso'], 'reliquia_achada', 'Carregar um relicário protege da doença da peste e do medo.', 'relicários encontrados', true, [2]),
    n('consagrar', 'Consagrar o Chão', 2, ['ladainha', 'reliquias'], 'circulo_consagrado', 'Use o relicário (clique direito): um círculo de solo sagrado por um tempo, onde os mortos não entram.', 'círculos consagrados', true, [4]),
    n('exorcista', 'Exorcista', 1, ['consagrar', 'bencao_arma'], null, 'O golpe final derruba de vez até o Arauto do Rito: ninguém se levanta mais.', 'nível único', true),
  ] },
];
export const NOS = Object.fromEntries(RAMOS.flatMap((r) => r.nos.map((no) => [no.id, { ...no, ramo: r.id }])));

// Arma -> evento de acerto (para os nós de combate)
export const EVENTO_ACERTO = {
  adaga: 'acerto_lamina', faca: 'acerto_lamina', espada: 'acerto_lamina', espada_longa: 'acerto_lamina', falcata: 'acerto_lamina',
  porrete: 'acerto_impacto', maca: 'acerto_impacto', mangual: 'acerto_impacto', martelo: 'acerto_impacto', machado: 'acerto_impacto', machado_guerra: 'acerto_impacto',
  lanca: 'acerto_haste', alabarda: 'acerto_haste', forcado: 'acerto_haste', foice: 'acerto_haste',
  arco: 'disparo_acerto', arco_longo: 'disparo_acerto', besta: 'disparo_acerto', besta_pesada: 'disparo_acerto',
};

export class Habilidades {
  constructor() {
    this.niveis = {};          // id -> nível (0 = não liberado)
    this.usos = {};            // id -> usos acumulados desde a liberação
    this.pontos = FONTES_DE_PONTOS.INICIAIS;
    this.ganhos = { dias: 0, lugares: 0, bestiario: 0 };   // de onde vieram os pontos
    this.lugaresDescobertos = 0;
    this.xp = 0;               // experiência dentro do nível atual
    this.nivelPersonagem = 1;
  }

  // ---- nível do personagem (XP de abates, capítulos, chefes, recrutas) ----
  xpParaSubir(n = this.nivelPersonagem) { return 40 + 35 * (n - 1); }
  // devolve quantos níveis subiu (0 se nenhum)
  ganharXp(q) {
    this.xp += q; let subiu = 0;
    while (this.xp >= this.xpParaSubir()) { this.xp -= this.xpParaSubir(); this.nivelPersonagem++; this.pontos++; subiu++; }
    return subiu;
  }
  // cada nível acima do 1 dá +3% de dano
  get bonusNivel() { return 1 + 0.03 * (this.nivelPersonagem - 1); }

  nivel(id) { return this.niveis[id] ?? 0; }
  tem(id) { return this.nivel(id) > 0; }
  requisitosOk(id) { return NOS[id].req.every((r) => this.tem(r)); }
  podeLiberar(id) { return !this.tem(id) && this.pontos > 0 && this.requisitosOk(id); }

  liberar(id) {
    if (!this.podeLiberar(id)) return false;
    this.niveis[id] = 1; this.usos[id] = 0; this.pontos--;
    return true;
  }

  // Quanto falta para o próximo nível: { feito, alvo } ou null se no máximo
  progresso(id) {
    const no = NOS[id], nv = this.nivel(id);
    if (!nv || nv >= no.max || !no.evento) return null;
    return { feito: this.usos[id] ?? 0, alvo: no.usos[nv - 1] };
  }

  // Registra um evento de uso. Sobe os nós liberados que contam esse evento.
  registrar(evento, qtd = 1) {
    const avisos = [];
    for (const no of Object.values(NOS)) {
      if (no.evento !== evento || !this.tem(no.id) || this.nivel(no.id) >= no.max) continue;
      this.usos[no.id] = (this.usos[no.id] ?? 0) + qtd;
      while (this.nivel(no.id) < no.max && this.usos[no.id] >= no.usos[this.nivel(no.id) - 1]) {
        this.niveis[no.id]++;
        avisos.push(`${no.nome} subiu para o nível ${this.niveis[no.id]}`);
      }
    }
    return avisos;
  }

  // ---- fontes de pontos ----
  diaSobrevivido() { this.pontos += FONTES_DE_PONTOS.POR_DIA; this.ganhos.dias++; return '+1 ponto de habilidade: mais um dia vivo (K)'; }
  lugarDescoberto() {
    this.lugaresDescobertos++;
    if (this.lugaresDescobertos % FONTES_DE_PONTOS.LUGARES_POR_PONTO === 0) { this.pontos++; this.ganhos.lugares++; return '+1 ponto de habilidade: lugares descobertos (K)'; }
    return null;
  }
  anotacaoBestiario() { this.pontos += FONTES_DE_PONTOS.POR_ANOTACAO; this.ganhos.bestiario++; return '+1 ponto de habilidade: anotação no bestiário (K)'; }

  // Título: o ramo com mais níveis somados
  titulo() {
    let melhor = null, mx = 0;
    for (const r of RAMOS) { const k = r.nos.reduce((s, no) => s + this.nivel(no.id), 0); if (k > mx) { mx = k; melhor = r; } }
    const nomes = { combate: 'Guerreiro', sobrevivencia: 'Andarilho', oficios: 'Artífice', fe: 'Devoto', lideranca: 'Líder', exorcismo: 'Exorcista' };
    return mx >= 3 ? nomes[melhor.id] : 'Sobrevivente';
  }
  get totalNiveis() { return Object.values(this.niveis).reduce((s, v) => s + v, 0); }

  // Multiplicadores que o resto do jogo consulta (só os nós com efeito já ativo)
  bonus() {
    const nv = (id) => this.nivel(id);
    return {
      // sobrevivência
      fome: (this.tem('jejum') ? 0.8 : 1),
      sede: 1,
      foraDeCasa: 1 - 0.08 * nv('resistir_inverno'),          // fome/sede ao relento
      danoFome: this.tem('jejum') ? 0.5 : 1,
      cansaco: 1 - 0.1 * nv('esperanca'),
      folego: 1,
      ataduraVida: 4 * nv('primeiros_socorros'),
      suturaVida: 10 * nv('sutura'),
      medicina: 1 + 0.25 * nv('sutura'),
      resistencia: 1,
      ferverAgua: this.tem('ferver_agua'),
      cozido: 1 + 0.15 * nv('cozinhar'),
      frutasExtra: nv('forragear'),
      refugio: nv('refugio'),
      // ofícios
      madeiraConstrucao: 1 - 0.1 * nv('carpintaria'),
      custoConstrucao: 1,
      tempoConstrucao: 1 - 0.2 * nv('construcao_base'),
      // sem nó no documento (ficam neutros)
      tempoCorte: 1, toraExtra: 0, tempoPedra: 1, pedraExtra: 0, pesoExtra: 0, saqueExtra: 0,
      // exorcismo
      tempoReza: 1 - 0.2 * nv('oracao'),
      rezaCansaco: 25 + 12 * nv('oracao'),
      benzerAgua: this.tem('agua_benta'),
      reliquia: nv('reliquias'),
    };
  }

  paraSalvar() { return { niveis: this.niveis, usos: this.usos, pontos: this.pontos, ganhos: this.ganhos, lugaresDescobertos: this.lugaresDescobertos, xp: this.xp, nivelPersonagem: this.nivelPersonagem }; }
  carregar(d) { Object.assign(this, d); }
}
