// =====================================================================
// ITENS LENDÁRIOS E DE SET (proposta do pacote de arte — dados puros)
// Sem imports: armas.js, armaduras.js, formasArmas.js, itens.js e saque.js
// leem daqui e mesclam (ver PARA_CLAUDE.md). Nada aqui renomeia chave antiga.
//
// Armas/escudos lendários herdam tudo da arma "base" e trocam só o que
// está escrito. Efeitos novos (todos opcionais, lidos em combate.js):
//   benta: true       golpe/flecha conta como bento (fere o Arauto; NÃO dobra o dano —
//                     só a Bênção da Arma dobra)
//   vigor: 0.8        multiplica o fôlego gasto por golpe
//   cura: 4           vida devolvida a cada abate com essa arma
//   atordExtra: 0.3   segundos extras de atordoamento no acerto
//   (escudos) atordoaBloqueio: true | bento: true (bloquear fere com dano bento)
// Peças de armadura têm "efeitos" (somados em resumoEquip):
//   protecao, calor (somam) | danoMult, folego, velocidade, ritoMult,
//   visaoComuns, visaoTodos (multiplicam) | resDoenca, resSangue (somam, teto 0,8)
//   bento, semPeso (liga/desliga)
// A peste é a AUSÊNCIA de fé: nada aqui liga a doença a santo ou relíquia.
// =====================================================================

export const RARIDADE_COR = { comum: "#c8c0a8", incomum: "#6fa86a", rara: "#5b8fd0", lendaria: "#d9a441", set: "#4fb3a0" };

// Onde cada item pode aparecer (chaves usadas em "fontes" e em SORTEIO_LENDARIO)
export const FONTES_LENDARIAS = {
  chefe: "Cavaleiro do Cavalo Morto (40% por queda, além da peça de Valdemonte)",
  arauto: "Arauto (6% por abate)",
  cavaleiro: "Cavaleiro necrótico (3% por abate)",
  castelo: "Arsenais e baús do Castelo de Valdemonte",
  torre: "Torres e atalaias (Atalaia Rubra)",
  fe: "Capelas, igrejas e mosteiro (armários e estantes)",
  cidade: "Cidade caída (São Mamede) e bancas de mercadores",
  ruina: "Ruínas e a Queimada",
};

// ---------------------------------------------------------------- armas (19, uma por tipo)
export const ARMAS_LENDARIAS = {
  faca_parteira: { base: "faca", nome: "Faca da Parteira", raridade: "lendaria", lendario: true, feminina: true, icone: "lend_faca_parteira", dano: 12, cura: 4, desc: "Cortou mais cordões de vida do que de morte. Quem a empunha sente a vida voltar a cada morto que cai. Cada abate devolve 4 de vida.", fontes: ["fe", "cidade"] },
  adaga_vespera: { base: "adaga", nome: "Adaga da Véspera", raridade: "lendaria", lendario: true, feminina: true, icone: "lend_adaga_vespera", dano: 16, cadencia: 0.3, benta: true, desc: "Afiada numa noite de vigília, à luz de uma única vela. Nunca perdeu a bênção. Conta como arma benta (fere o Arauto); mais rápida.", fontes: ["fe", "arauto"] },
  espada_alvorada: { base: "espada", nome: "Alvorada", raridade: "lendaria", lendario: true, feminina: true, icone: "lend_espada_alvorada", dano: 28, benta: true, desc: "Forjada com o bronze do sino da capela de São Mamede. Brilha como a primeira luz do dia. Conta como arma benta; fere mais que a espada comum.", fontes: ["chefe", "fe"] },
  espada_longa_vigilia: { base: "espada_longa", nome: "Vigília Perpétua", raridade: "lendaria", lendario: true, feminina: true, icone: "lend_espada_longa_vigilia", dano: 36, alcance: 1.8, vigor: 0.8, desc: "A espada da guarda que nunca dormiu. Pesa menos nos braços de quem também não dorme. Golpes gastam 20% menos fôlego; alcance um pouco maior.", fontes: ["chefe", "castelo"] },
  falcata_mare: { base: "falcata", nome: "Falcata da Maré Vermelha", raridade: "lendaria", lendario: true, feminina: true, icone: "lend_falcata_mare", dano: 31, cura: 3, desc: "Veio do sul num navio que chegou sem marinheiros. O aço bebe e devolve. Cada abate devolve 3 de vida.", fontes: ["cidade", "castelo"] },
  porrete_ermitao: { base: "porrete", nome: "Cajado do Ermitão", raridade: "lendaria", lendario: true, feminina: false, icone: "lend_porrete_ermitao", dano: 16, alcance: 1.3, benta: true, atordExtra: 0.25, desc: "O ermitão da Ermida rezava apoiado nele todas as manhãs. Os mortos ainda o reconhecem e recuam. Conta como arma benta; atordoa mais.", fontes: ["fe", "arauto"] },
  maca_sineira: { base: "maca", nome: "Maça Sineira", raridade: "lendaria", lendario: true, feminina: true, icone: "lend_maca_sineira", dano: 28, barulho: 9, atordExtra: 0.3, desc: "Fundida do badalo de um sino rachado. Cada golpe dobra como finados — e tudo ao redor escuta. Atordoa bem mais; faz muito barulho.", fontes: ["fe", "torre"] },
  mangual_debulha: { base: "mangual", nome: "Debulhadora de Mortos", raridade: "lendaria", lendario: true, feminina: true, icone: "lend_mangual_debulha", dano: 34, empurrao: 1.6, desc: "Era um mangual de eira. Na Queimada, os camponeses debulharam outra coisa. Fere e derruba mais que o mangual comum.", fontes: ["cidade", "ruina"] },
  machado_lenhador: { base: "machado", nome: "Machado do Lenhador Velho", raridade: "lendaria", lendario: true, feminina: false, icone: "lend_machado_lenhador", dano: 28, vigor: 0.8, desc: "Quarenta invernos de lenha no mesmo cabo. Sobe e desce sozinho, sem cansar. Golpes gastam 20% menos fôlego. Também corta árvores.", fontes: ["ruina", "torre"] },
  machado_guerra_inverno: { base: "machado_guerra", nome: "Fim do Inverno", raridade: "lendaria", lendario: true, feminina: false, icone: "lend_machado_guerra_inverno", dano: 44, cadencia: 0.95, desc: "Dizem que o frio acaba no dia em que ele parte o último morto. Até lá, o aço não aquece. Muito dano; um pouco mais rápido. Também corta árvores.", fontes: ["chefe", "castelo"] },
  martelo_bigorna: { base: "martelo", nome: "Bigorna de Atalaia", raridade: "lendaria", lendario: true, feminina: true, icone: "lend_martelo_bigorna", dano: 38, atordExtra: 0.35, desc: "A cabeça é um pedaço da bigorna da forja da Atalaia Rubra. Ainda guarda brasa no rosto. Fura armadura; atordoa muito.", fontes: ["torre", "castelo"] },
  lanca_marco: { base: "lanca", nome: "Lança do Marco de Pedra", raridade: "lendaria", lendario: true, feminina: true, icone: "lend_lanca_marco", dano: 25, alcance: 2.5, benta: true, desc: "Fincada no marco da estrada para que os vivos soubessem onde a terra ainda era guardada. Conta como arma benta; alcance maior.", fontes: ["fe", "torre"] },
  alabarda_ponte: { base: "alabarda", nome: "Guarda da Ponte", raridade: "lendaria", lendario: true, feminina: true, icone: "lend_alabarda_ponte", dano: 38, alcance: 2.6, desc: "Ninguém passou pela ponte de Valdemonte enquanto ela esteve de pé. Ninguém. Mais dano e alcance que a alabarda comum.", fontes: ["castelo", "chefe"] },
  foice_colheita: { base: "foice", nome: "Foice da Última Colheita", raridade: "lendaria", lendario: true, feminina: true, icone: "lend_foice_colheita", dano: 25, arco: 160, cura: 2, desc: "Ceifou o último trigo antes da peste. A lâmina ficou dourada e o golpe, largo como o campo. Arco de golpe enorme; cada abate devolve 2 de vida.", fontes: ["ruina", "cidade"] },
  forcado_levante: { base: "forcado", nome: "Forcado do Primeiro Levante", raridade: "lendaria", lendario: true, feminina: false, icone: "lend_forcado_levante", dano: 20, empurrao: 1.4, desc: "Quando a aldeia resolveu lutar, foi ele que saiu na frente, com a fita vermelha amarrada. Empurra e derruba mais.", fontes: ["ruina", "cidade"] },
  arco_cotovia: { base: "arco", nome: "Cotovia", raridade: "lendaria", lendario: true, feminina: true, icone: "lend_arco_cotovia", dano: 24, cadencia: 0.75, barulho: 0, desc: "Leve como o pássaro que lhe deu o nome, e mais silenciosa ainda. Dispara mais rápido; silencioso.", fontes: ["torre", "ruina"] },
  arco_longo_adro: { base: "arco_longo", nome: "Teixo do Adro", raridade: "lendaria", lendario: true, feminina: false, icone: "lend_arco_longo_adro", dano: 34, alcance: 23, benta: true, desc: "Cortado do teixo que crescia no adro da igreja. As flechas saem abençoadas. Flechas contam como bentas; alcance maior.", fontes: ["fe", "arauto"] },
  besta_relojoeiro: { base: "besta", nome: "Besta do Relojoeiro", raridade: "lendaria", lendario: true, feminina: true, icone: "lend_besta_relojoeiro", cadencia: 1.7, desc: "Um relojoeiro de São Mamede pôs engrenagens onde havia só corda. Recarrega sozinha pela metade. Recarrega bem mais rápido.", fontes: ["cidade", "castelo"] },
  besta_pesada_cerco: { base: "besta_pesada", nome: "Rompe-Portão", raridade: "lendaria", lendario: true, feminina: false, icone: "lend_besta_pesada_cerco", dano: 70, empurrao: 1.6, desc: "Feita para derrubar portões. Contra um morto, sobra força. Muito dano e empurrão.", fontes: ["castelo", "chefe"] },
};

// ---------------------------------------------------------------- escudos (sprite novo na mão: escudo_<id>)
export const ESCUDOS_LENDARIOS = {
  cometa: { base: "broquel", nome: "Broquel do Cometa", sprite: "escudo_cometa", raridade: "lendaria", lendario: true, icone: "lend_cometa", defesa: 0.42, peso: 1.2, lentidao: 1.0, atordoaBloqueio: true, desc: "O ferreiro o bateu na noite em que o cometa cruzou o céu, antes de tudo. Quem bate nele fica tonto. Bloquear atordoa quem atacou.", fontes: ["torre", "cidade"] },
  alva: { base: "heraldico", nome: "Escudo da Alva", sprite: "escudo_alva", raridade: "lendaria", lendario: true, icone: "lend_alva", defesa: 0.68, peso: 4.0, bento: true, desc: "Branco como a roupa do batismo, com o sol nascendo no centro. Os mortos queimam ao tocá-lo. Bloquear fere o atacante com dano bento.", fontes: ["fe", "chefe"] },
  muralha: { base: "amendoado", nome: "Pavês da Muralha", sprite: "escudo_muralha", raridade: "lendaria", lendario: true, icone: "lend_muralha", defesa: 0.85, peso: 8.0, lentidao: 0.86, desc: "Uma porta da muralha velha, ferrada e cortada à medida de um homem. Quase nada passa. Defesa altíssima; pesado e lento.", fontes: ["castelo"] },
  lobo_cinzento: { base: "redondo", nome: "Escudo do Lobo Cinzento", sprite: "escudo_lobo_cinzento", raridade: "lendaria", lendario: true, icone: "lend_lobo_cinzento", defesa: 0.6, peso: 3.5, lentidao: 0.97, atordoaBloqueio: true, desc: "Da última patrulha da Atalaia. Mordido por dentes de gente e de lobo, nunca rachou. Leve para o que defende; bloquear atordoa.", fontes: ["torre", "ruina"] },
  altar_partido: { base: "madeira", nome: "Escudo do Altar Partido", sprite: "escudo_altar_partido", raridade: "lendaria", lendario: true, icone: "lend_altar_partido", defesa: 0.55, peso: 3.0, bento: true, desc: "Tábuas do altar de uma capela que desabou, ainda com a cera das velas. A fé não ficou nos escombros. Bloquear fere o atacante com dano bento.", fontes: ["fe", "arauto"] },
};

// ---------------------------------------------------------------- armaduras: únicas e peças de set
// visual.acento troca o dourado (listra/cimo) pela cor do set (render/armadura.js)
export const ARMADURAS_LENDARIAS = {
  // únicas
  elmo_sentinela: { nome: "Elmo da Sentinela Insone", espaco: "cabeca", icone: "lend_elmo_sentinela", protecao: 0.12, peso: 1.8, calor: 0, lendario: true, raridade: "lendaria", visual: { cor: ["#8d939a", "#5d636a", "#c8ced4"], tipo: "elmo", acento: "#d9a441" }, efeitos: { folego: 0.95 }, grade: [2, 2], desc: "A sentinela da torre norte morreu de pé, de olhos abertos. O elmo continua vigiando. Fôlego dura 5% mais.", fontes: ["torre", "castelo"] },
  capuz_cinzas: { nome: "Capuz das Cinzas Frias", espaco: "cabeca", icone: "lend_capuz_cinzas", protecao: 0.06, peso: 0.4, calor: 1, lendario: true, raridade: "lendaria", visual: { cor: ["#5a5654", "#3a3836", "#7c7874"], tipo: "capuz" }, efeitos: { resDoenca: 0.3 }, grade: [2, 2], desc: "Tecido com a cinza das fogueiras que limparam a Queimada. A peste não atravessa o que já foi fogo. −30% de chance de adoecer.", fontes: ["fe", "ruina"] },
  brigantina_sineiro: { nome: "Brigantina do Sineiro", espaco: "torso", icone: "lend_brigantina_sineiro", protecao: 0.26, peso: 7.0, calor: 0, lendario: true, raridade: "lendaria", visual: { cor: ["#6a4a3a", "#46302a", "#8c6a54"], tipo: "malha", acento: "#c89a54" }, efeitos: { resSangue: 0.2 }, grade: [2, 3], desc: "Placas de bronze de sino costuradas por dentro do couro. O sineiro tocou até o fim. Boa proteção sem o peso da cota; −20% de sangramento.", fontes: ["fe", "torre"] },
  gibao_romeiro: { nome: "Gibão do Romeiro", espaco: "torso", icone: "lend_gibao_romeiro", protecao: 0.14, peso: 2.5, calor: 3, lendario: true, raridade: "lendaria", visual: { cor: ["#6a5e4c", "#4a4034", "#8c7e66"], tipo: "pano", acento: "#e8e0c8" }, efeitos: { resSangue: 0.3, velocidade: 1.02 }, grade: [2, 3], desc: "Andou mil léguas de estrada sem rasgar. As conchas costuradas tilintam baixinho. Esquenta; −30% de sangramento; anda um pouco mais rápido.", fontes: ["cidade", "fe"] },
  luvas_ferrador: { nome: "Luvas do Ferrador", espaco: "maos", icone: "lend_luvas_ferrador", protecao: 0.04, peso: 0.5, calor: 0, lendario: true, raridade: "lendaria", visual: { cor: ["#5a3e28", "#3a2818", "#7c5a3c"], tipo: "maos", acento: "#868b94" }, efeitos: { danoMult: 1.05 }, grade: [2, 2], desc: "Couro grosso, chamuscado de forja. Seguram qualquer cabo como se fosse ferradura. +5% de dano corpo a corpo.", fontes: ["torre", "cidade"] },
  manoplas_juramento: { nome: "Manoplas do Juramento", espaco: "maos", icone: "lend_manoplas_juramento", protecao: 0.07, peso: 1.2, calor: 0, lendario: true, raridade: "lendaria", visual: { cor: ["#a9b0b8", "#6c737b", "#e2e6ea"], tipo: "maos", acento: "#d9a441" }, efeitos: { folego: 0.92 }, grade: [2, 2], desc: "Um cavaleiro jurou não soltar a espada enquanto houvesse um vivo atrás dele. Cumpriu. Fôlego dura 8% mais.", fontes: ["castelo", "chefe"] },
  perneiras_vau: { nome: "Perneiras do Vau", espaco: "pernas", icone: "lend_perneiras_vau", protecao: 0.07, peso: 1.4, calor: 0, lendario: true, raridade: "lendaria", visual: { cor: ["#4a5a52", "#2e3a34", "#6a7c72"], tipo: "pernas" }, efeitos: { velocidade: 1.04 }, grade: [2, 3], desc: "Do barqueiro do vau, que atravessava o rio mais rápido que a correnteza. Anda 4% mais rápido.", fontes: ["ruina", "cidade"] },
  botas_estrada_velha: { nome: "Botas da Estrada Velha", espaco: "pes", icone: "lend_botas_estrada_velha", protecao: 0.03, peso: 0.8, calor: 1, lendario: true, raridade: "lendaria", visual: { cor: ["#4e3a2a", "#32241a", "#6e5440"], tipo: "pes" }, efeitos: { velocidade: 1.06, folego: 0.95 }, grade: [2, 2], desc: "Conhecem o caminho de volta para casa, mesmo quando a casa já não existe. Anda 6% mais rápido; fôlego dura mais.", fontes: ["ruina", "torre"] },
  manto_brasa: { nome: "Manto da Brasa Guardada", espaco: "costas", icone: "lend_manto_brasa", protecao: 0.03, peso: 1.4, calor: 5, lendario: true, raridade: "lendaria", visual: { cor: ["#6e2a22", "#4a1a16", "#9a4434"], tipo: "capa", acento: "#e8642a" }, grade: [2, 3], desc: "Forrado com lã que nunca esfria. Quem dorme enrolado nele acorda quente, mesmo na neve. Muito calor nas noites frias.", fontes: ["castelo", "cidade"] },
  capa_estandarte: { nome: "Capa do Estandarte Rasgado", espaco: "costas", icone: "lend_capa_estandarte", protecao: 0.04, peso: 1.2, calor: 2, lendario: true, raridade: "lendaria", visual: { cor: ["#8a2a2a", "#5a1a1a", "#b04a3a"], tipo: "capa", acento: "#d9a441" }, efeitos: { folego: 0.92 }, grade: [2, 3], desc: "O estandarte de Valdemonte, rasgado na última carga e vestido por quem sobreviveu. Fôlego dura 8% mais; esquenta.", fontes: ["chefe", "castelo"] },
  cinto_relicario: { nome: "Cinto-Relicário", espaco: "cintura", icone: "lend_cinto_relicario", protecao: 0.0, peso: 0.5, calor: 0, lendario: true, raridade: "lendaria", efeitos: { resDoenca: 0.2, ritoMult: 1.15 }, grade: [2, 1], desc: "Uma caixinha de prata presa ao couro, com uma oração escrita à mão. Não tem osso de ninguém — só fé. −20% de doença; água benta 15% mais forte.", fontes: ["fe", "arauto"] },
  bandoleira_besteiro: { nome: "Bandoleira do Besteiro", espaco: "cintura", icone: "lend_bandoleira_besteiro", protecao: 0.02, peso: 0.6, calor: 0, lendario: true, raridade: "lendaria", efeitos: { resSangue: 0.15, danoMult: 1.03 }, grade: [2, 1], desc: "Gasta nos ombros de três gerações de besteiros da muralha. +3% de dano; −15% de sangramento.", fontes: ["castelo", "torre"] },
  // set: Vestes da Aurora
  capuz_aurora: { nome: "Capuz da Aurora", espaco: "cabeca", icone: "lend_capuz_aurora", protecao: 0.05, peso: 0.4, calor: 1, lendario: true, raridade: "set", set: "aurora", visual: { cor: ["#d6ccb0", "#a89a78", "#f2ead2"], tipo: "capuz", acento: "#d9a441" }, grade: [2, 2], desc: "Linho cru, alvejado ao sol de muitas manhãs.", fontes: ["fe"] },
  tunica_aurora: { nome: "Túnica da Aurora", espaco: "torso", icone: "lend_tunica_aurora", protecao: 0.12, peso: 2.0, calor: 2, lendario: true, raridade: "set", set: "aurora", visual: { cor: ["#d6ccb0", "#a89a78", "#f2ead2"], tipo: "pano", acento: "#d9a441" }, grade: [2, 3], desc: "Bordada com um sol nascente no peito.", fontes: ["fe", "arauto"] },
  manto_aurora: { nome: "Manto da Aurora", espaco: "costas", icone: "lend_manto_aurora", protecao: 0.03, peso: 1.0, calor: 2, lendario: true, raridade: "set", set: "aurora", visual: { cor: ["#d6ccb0", "#a89a78", "#f2ead2"], tipo: "capa", acento: "#d9a441" }, grade: [2, 3], desc: "O manto dos peregrinos que saíam de madrugada para levar pão às aldeias.", fontes: ["fe"] },
  sandalias_aurora: { nome: "Sandálias da Aurora", espaco: "pes", icone: "lend_sandalias_aurora", protecao: 0.02, peso: 0.4, calor: 0, lendario: true, raridade: "set", set: "aurora", visual: { cor: ["#d6ccb0", "#a89a78", "#f2ead2"], tipo: "pes", acento: "#d9a441" }, grade: [2, 2], desc: "Couro claro, tiras trançadas. Leves para a estrada.", fontes: ["fe", "cidade"] },
  // set: Trajes da Vigília Noturna
  capuz_vigilia: { nome: "Capuz da Vigília", espaco: "cabeca", icone: "lend_capuz_vigilia", protecao: 0.05, peso: 0.4, calor: 1, lendario: true, raridade: "set", set: "vigilia", visual: { cor: ["#3c4452", "#262b35", "#5a6476"], tipo: "capuz", acento: "#b8c2d0" }, grade: [2, 2], desc: "Azul de meia-noite. Some na sombra de qualquer muro.", fontes: ["torre", "ruina"] },
  gibao_vigilia: { nome: "Gibão da Vigília", espaco: "torso", icone: "lend_gibao_vigilia", protecao: 0.12, peso: 2.4, calor: 2, lendario: true, raridade: "set", set: "vigilia", visual: { cor: ["#3c4452", "#262b35", "#5a6476"], tipo: "pano", acento: "#b8c2d0" }, grade: [2, 3], desc: "Acolchoado sem fivelas de metal, para não fazer som.", fontes: ["torre", "cidade"] },
  luvas_vigilia: { nome: "Luvas da Vigília", espaco: "maos", icone: "lend_luvas_vigilia", protecao: 0.03, peso: 0.3, calor: 0, lendario: true, raridade: "set", set: "vigilia", visual: { cor: ["#3c4452", "#262b35", "#5a6476"], tipo: "maos" }, grade: [2, 2], desc: "Finas o bastante para sentir a corda do arco no escuro.", fontes: ["ruina", "torre"] },
  botas_vigilia: { nome: "Botas da Vigília", espaco: "pes", icone: "lend_botas_vigilia", protecao: 0.02, peso: 0.6, calor: 0, lendario: true, raridade: "set", set: "vigilia", visual: { cor: ["#3c4452", "#262b35", "#5a6476"], tipo: "pes" }, grade: [2, 2], desc: "Sola de feltro. Os mortos não ouvem quem anda com elas.", fontes: ["ruina", "cidade"] },
  // set: Forja da Atalaia Rubra
  elmo_atalaia: { nome: "Elmo da Atalaia Rubra", espaco: "cabeca", icone: "lend_elmo_atalaia", protecao: 0.15, peso: 2.8, calor: 0, lendario: true, raridade: "set", set: "atalaia", visual: { cor: ["#8a5c52", "#5c3a34", "#b88a7e"], tipo: "elmo_fechado", acento: "#c8873a" }, grade: [2, 2], desc: "Aço temperado no sangue-de-boi da forja vermelha.", fontes: ["torre", "castelo"] },
  placas_atalaia: { nome: "Couraça da Atalaia Rubra", espaco: "torso", icone: "lend_placas_atalaia", protecao: 0.33, peso: 12.0, calor: 0, lendario: true, raridade: "set", set: "atalaia", visual: { cor: ["#8a5c52", "#5c3a34", "#b88a7e"], tipo: "placa", acento: "#c8873a" }, grade: [3, 3], desc: "Batida por sete ferreiros, um por dia da semana.", fontes: ["castelo", "chefe"] },
  manoplas_atalaia: { nome: "Manoplas da Atalaia Rubra", espaco: "maos", icone: "lend_manoplas_atalaia", protecao: 0.06, peso: 1.3, calor: 0, lendario: true, raridade: "set", set: "atalaia", visual: { cor: ["#8a5c52", "#5c3a34", "#b88a7e"], tipo: "maos", acento: "#c8873a" }, grade: [2, 2], desc: "Dedos articulados como os de um ferreiro.", fontes: ["torre", "castelo"] },
  grevas_atalaia: { nome: "Grevas da Atalaia Rubra", espaco: "pernas", icone: "lend_grevas_atalaia", protecao: 0.1, peso: 3.5, calor: 0, lendario: true, raridade: "set", set: "atalaia", visual: { cor: ["#8a5c52", "#5c3a34", "#b88a7e"], tipo: "pernas", acento: "#c8873a" }, grade: [2, 3], desc: "Rebites de bronze em cada junta.", fontes: ["torre", "castelo"] },
  botas_atalaia: { nome: "Botas da Atalaia Rubra", espaco: "pes", icone: "lend_botas_atalaia", protecao: 0.04, peso: 2.0, calor: 0, lendario: true, raridade: "set", set: "atalaia", visual: { cor: ["#8a5c52", "#5c3a34", "#b88a7e"], tipo: "pes", acento: "#c8873a" }, grade: [2, 2], desc: "Ferradas como cascos. Fazem tremer o chão.", fontes: ["torre", "cidade"] },
  // set: Hábito da Irmandade de São Mamede
  capuz_irmandade: { nome: "Capuz da Irmandade", espaco: "cabeca", icone: "lend_capuz_irmandade", protecao: 0.04, peso: 0.4, calor: 1, lendario: true, raridade: "set", set: "irmandade", visual: { cor: ["#5a4a3c", "#3a3028", "#7a6652"], tipo: "capuz", acento: "#d8c8a0" }, grade: [2, 2], desc: "Lã grossa de ovelha negra, tingida com casca de nogueira.", fontes: ["fe"] },
  habito_irmandade: { nome: "Hábito da Irmandade", espaco: "torso", icone: "lend_habito_irmandade", protecao: 0.1, peso: 2.2, calor: 3, lendario: true, raridade: "set", set: "irmandade", visual: { cor: ["#5a4a3c", "#3a3028", "#7a6652"], tipo: "pano", acento: "#d8c8a0" }, grade: [2, 3], desc: "Os irmãos de São Mamede cuidaram dos doentes até o fim — e não adoeceram.", fontes: ["fe", "arauto"] },
  cordao_irmandade: { nome: "Cordão da Irmandade", espaco: "cintura", icone: "lend_cordao_irmandade", protecao: 0.0, peso: 0.2, calor: 0, lendario: true, raridade: "set", set: "irmandade", grade: [2, 1], desc: "Três nós: um para cada promessa.", fontes: ["fe"] },
  sandalias_irmandade: { nome: "Sandálias da Irmandade", espaco: "pes", icone: "lend_sandalias_irmandade", protecao: 0.02, peso: 0.4, calor: 0, lendario: true, raridade: "set", set: "irmandade", visual: { cor: ["#5a4a3c", "#3a3028", "#7a6652"], tipo: "pes" }, grade: [2, 2], desc: "Gastas de tanto ir ao leito dos enfermos.", fontes: ["fe", "cidade"] },
};

// Valdemonte já existe em armaduras.js: aqui só o ícone novo de cada peça
export const ICONES_VALDEMONTE = { elmo_valdemonte: "lend_elmo_valdemonte", peitoral_valdemonte: "lend_peitoral_valdemonte", manoplas_valdemonte: "lend_manoplas_valdemonte", grevas_valdemonte: "lend_grevas_valdemonte" };

// ---------------------------------------------------------------- sets: bônus por nº de peças vestidas (cumulativos)
// Valdemonte reproduz o comportamento atual quando completo (+0,08, sem peso, comuns veem 15% menos).
export const SETS_LENDARIOS = {
  valdemonte: { nome: "Armadura de Valdemonte", pecas: 4, desc: "Forjada para o senhor do castelo antes da peste.",
    bonus: {
      2: { efeitos: { protecao: 0.03 }, texto: "+3% de proteção" },
      3: { efeitos: { visaoComuns: 0.85 }, texto: "os mortos comuns hesitam (enxergam 15% menos)" },
      4: { efeitos: { protecao: 0.05, semPeso: true }, texto: "+5% de proteção (total +8%) e a armadura não pesa no fôlego nem na corrida" },
    } },
  aurora: { nome: "Vestes da Aurora", pecas: 4, desc: "Dos peregrinos que levavam pão e água às aldeias isoladas.",
    bonus: {
      2: { efeitos: { resDoenca: 0.15 }, texto: "−15% de chance de adoecer" },
      3: { efeitos: { velocidade: 1.03, calor: 1 }, texto: "anda 3% mais rápido e esquenta" },
      4: { efeitos: { bento: true }, texto: "todo golpe corpo a corpo conta como bento (fere o Arauto)" },
    } },
  vigilia: { nome: "Trajes da Vigília Noturna", pecas: 4, desc: "Da guarda que patrulhava as muralhas sem tocha.",
    bonus: {
      2: { efeitos: { visaoComuns: 0.9 }, texto: "os mortos comuns enxergam 10% menos" },
      3: { efeitos: { folego: 0.9 }, texto: "fôlego dura 10% mais" },
      4: { efeitos: { velocidade: 1.05, visaoTodos: 0.85 }, texto: "anda 5% mais rápido e todos os mortos enxergam 15% menos" },
    } },
  atalaia: { nome: "Forja da Atalaia Rubra", pecas: 5, desc: "A armadura pesada da torre vermelha, onde o ferro nunca esfriava.",
    bonus: {
      2: { efeitos: { protecao: 0.03 }, texto: "+3% de proteção" },
      3: { efeitos: { danoMult: 1.08 }, texto: "+8% de dano corpo a corpo" },
      5: { efeitos: { protecao: 0.06, semPeso: true, resSangue: 0.25 }, texto: "+6% de proteção, não pesa e −25% de sangramento" },
    } },
  irmandade: { nome: "Hábito da Irmandade de São Mamede", pecas: 4, desc: "Dos monges que cuidaram dos doentes até o fim.",
    bonus: {
      2: { efeitos: { ritoMult: 1.2 }, texto: "água benta 20% mais forte e com raio maior" },
      3: { efeitos: { resDoenca: 0.3 }, texto: "−30% de chance de adoecer" },
      4: { efeitos: { resSangue: 0.3, folego: 0.9 }, texto: "−30% de sangramento e fôlego dura 10% mais" },
    } },
};

// ---------------------------------------------------------------- formas na mão (mesmo formato de formasArmas.js)
export const FORMAS_LENDARIAS = {
  faca_parteira: [[-2, 0, 2, 1, "#8a7c62"], [0, 0, 2, 1, "#b9c0c9"], [0, -1, 1, 1, "#e2e6ec"], [2, 0, 1, 1, "#ffffff"], [-2, 0, 1, 1, "#b04040"]],
  adaga_vespera: [[-2, 0, 1, 1, "#c9a23c"], [-1, 0, 1, 1, "#2a2440"], [0, -1, 1, 3, "#8c6d22"], [1, 0, 2, 1, "#e2e6ec"], [3, 0, 1, 1, "#ffffff"], [-2, 0, 1, 1, "#8fd4ff"]],
  espada_alvorada: [[-1, 0, 1, 1, "#5a2a1c"], [-2, 0, 1, 1, "#c9a23c"], [-2, 0, 1, 1, "#c9a23c"], [0, -1, 1, 3, "#c9a23c"], [1, 0, 7, 1, "#e2d6a8"], [2, 0, 5, 1, "#fff4d2"], [8, 0, 1, 1, "#ffffff"], [0, -2, 1, 1, "#e5c566"], [0, 2, 1, 1, "#e5c566"], [0, 0, 1, 1, "#ffd24a"]],
  espada_longa_vigilia: [[-3, 0, 3, 1, "#1e2230"], [-4, 0, 1, 1, "#b9c0c9"], [0, -2, 1, 5, "#b9c0c9"], [1, 0, 10, 1, "#4a4f57"], [2, 0, 8, 1, "#7d848d"], [11, 0, 1, 1, "#b4bcc6"], [1, 0, 2, 1, "#2c3036"], [-2, 0, 1, 1, "#e8f0ff"]],
  falcata_mare: [[-1, 0, 1, 1, "#3a1a14"], [-2, 0, 1, 1, "#9a6e34"], [-2, 0, 1, 1, "#6a4a24"], [0, -1, 1, 2, "#6a4a24"], [1, 0, 6, 1, "#8a3e38"], [1, -1, 3, 1, "#4e2422"], [4, 1, 3, 1, "#b86a5e"], [6, 1, 1, 1, "#8a3e38"], [7, 0, 1, 1, "#b86a5e"], [7, 1, 1, 1, "#efb4a4"]],
  porrete_ermitao: [[-2, 0, 7, 1, "#c4b28a"], [5, -1, 3, 2, "#c4b28a"], [5, 0, 3, 1, "#c4b28a"], [5, -1, 2, 1, "#e4d8bc"], [7, 0, 1, 1, "#9c8a66"], [3, 0, 1, 1, "#868b94"], [6, 0, 1, 1, "#868b94"]],
  maca_sineira: [[-2, 0, 7, 1, "#7e5c38"], [-2, 0, 1, 1, "#9a6e34"], [5, -1, 3, 3, "#9a6e34"], [5, -1, 3, 1, "#c89a54"], [7, 1, 1, 1, "#6a4a24"], [6, -2, 1, 1, "#c89a54"], [6, 2, 1, 1, "#6a4a24"]],
  mangual_debulha: [[-2, 0, 5, 1, "#3a2818"], [3, 0, 1, 1, "#4a4f57"], [4, 0, 1, 1, "#7d848d"], [5, 0, 1, 1, "#4a4f57"], [6, -1, 2, 3, "#4a4f57"], [6, -1, 2, 1, "#7d848d"], [7, 1, 1, 1, "#2c3036"], [6, -2, 1, 1, "#b4bcc6"], [7, 2, 1, 1, "#b4bcc6"]],
  machado_lenhador: [[-2, 0, 9, 1, "#7e5c38"], [5, 1, 2, 1, "#b9c0c9"], [4, 2, 3, 2, "#b9c0c9"], [4, 4, 3, 1, "#e2e6ec"], [6, 2, 1, 2, "#7d848e"]],
  machado_guerra_inverno: [[-4, 0, 16, 1, "#24180e"], [8, 1, 2, 1, "#86aec6"], [8, -1, 1, 1, "#86aec6"], [7, 2, 4, 3, "#86aec6"], [7, 4, 4, 1, "#c2def0"], [10, 2, 1, 2, "#4f6f86"]],
  martelo_bigorna: [[-3, 0, 13, 1, "#3a2818"], [9, -1, 2, 4, "#4a4f57"], [9, 2, 2, 1, "#7d848d"], [11, 0, 1, 1, "#7d848d"], [10, -3, 1, 2, "#2c3036"], [10, -1, 1, 1, "#e8642a"]],
  lanca_marco: [[-6, 0, 20, 1, "#7e5c38"], [-6, 0, 1, 1, "#b9c0c9"], [14, 0, 1, 1, "#b9c0c9"], [15, -1, 1, 3, "#b9c0c9"], [15, -1, 1, 1, "#e2e6ec"], [16, 0, 1, 1, "#e2e6ec"], [17, 0, 1, 1, "#ffffff"], [16, -3, 3, 2, "#ece4cc"]],
  alabarda_ponte: [[-6, 0, 20, 1, "#24180e"], [10, 2, 3, 2, "#4a4f57"], [10, 3, 3, 1, "#7d848d"], [11, 1, 1, 1, "#4a4f57"], [11, -1, 1, 1, "#7d848d"], [14, 0, 3, 1, "#4a4f57"], [15, 0, 1, 1, "#7d848d"], [17, 0, 1, 1, "#b4bcc6"]],
  foice_colheita: [[-4, 0, 17, 1, "#c4b28a"], [5, 1, 1, 1, "#9c8a66"], [12, 0, 1, 1, "#c9a23c"], [12, 1, 1, 2, "#c9a23c"], [11, 2, 1, 2, "#c9a23c"], [10, 4, 1, 2, "#c9a23c"], [9, 5, 1, 1, "#e5c566"], [11, 1, 1, 1, "#e5c566"], [10, 3, 1, 1, "#e5c566"]],
  forcado_levante: [[-6, 0, 18, 1, "#c4b28a"], [12, -1, 1, 3, "#585d66"], [13, -1, 2, 1, "#868b94"], [13, 1, 2, 1, "#868b94"], [14, 0, 1, 1, "#585d66"], [9, 1, 1, 1, "#a03028"], [10, 1, 1, 1, "#a03028"]],
  arco_cotovia: [[-2, -5, 1, 11, "#e8eef4"], [1, -1, 1, 3, "#5a4026"], [0, -3, 1, 2, "#c4b28a"], [0, 2, 1, 2, "#c4b28a"], [-1, -5, 1, 2, "#c4b28a"], [-1, 4, 1, 2, "#c4b28a"], [-2, -6, 1, 1, "#e4d8bc"], [-2, 6, 1, 1, "#e4d8bc"]],
  arco_longo_adro: [[-3, -7, 1, 15, "#e5c566"], [1, -1, 1, 3, "#3b2716"], [1, -3, 1, 2, "#5a3a24"], [1, 2, 1, 2, "#5a3a24"], [0, -5, 1, 2, "#5a3a24"], [0, 4, 1, 2, "#5a3a24"], [-1, -7, 1, 2, "#5a3a24"], [-1, 6, 1, 2, "#5a3a24"], [-2, -8, 1, 1, "#7c5636"], [-2, 8, 1, 1, "#7c5636"]],
  besta_relojoeiro: [[-3, 0, 8, 1, "#3a2818"], [-3, 1, 2, 1, "#24180e"], [4, -3, 1, 7, "#9a6e34"], [4, -3, 1, 1, "#c89a54"], [4, 3, 1, 1, "#c89a54"], [3, -2, 1, 1, "#d6c7a0"], [2, -1, 1, 1, "#d6c7a0"], [2, 1, 1, 1, "#d6c7a0"], [3, 2, 1, 1, "#d6c7a0"], [1, 0, 5, 1, "#d6c7a0"], [6, 0, 1, 1, "#c89a54"], [-1, 1, 1, 1, "#f0d08c"]],
  besta_pesada_cerco: [[-4, 0, 10, 1, "#24180e"], [-4, -1, 3, 3, "#3a2818"], [0, 1, 2, 1, "#4a4f57"], [5, -4, 2, 9, "#4a4f57"], [5, -4, 1, 9, "#7d848d"], [4, -3, 1, 1, "#d6c7a0"], [3, -2, 1, 1, "#d6c7a0"], [2, -1, 1, 1, "#d6c7a0"], [2, 1, 1, 1, "#d6c7a0"], [3, 2, 1, 1, "#d6c7a0"], [4, 3, 1, 1, "#d6c7a0"], [1, 0, 7, 1, "#d6c7a0"], [8, 0, 1, 1, "#7d848d"]],
};

// ---------------------------------------------------------------- sorteio
// id do ITEM (arma_<id>, escudo_<id> ou id da peça) por fonte
const ID_ITEM = {};
for (const id of Object.keys(ARMAS_LENDARIAS)) ID_ITEM[id] = 'arma_' + id;
for (const id of Object.keys(ESCUDOS_LENDARIOS)) ID_ITEM[id] = 'escudo_' + id;
for (const id of Object.keys(ARMADURAS_LENDARIAS)) ID_ITEM[id] = id;
export const SORTEIO_LENDARIO = {};
for (const [id, d] of Object.entries({ ...ARMAS_LENDARIAS, ...ESCUDOS_LENDARIOS, ...ARMADURAS_LENDARIAS })) {
  for (const f of d.fontes) (SORTEIO_LENDARIO[f] ??= []).push(ID_ITEM[id]);
}
// o cavaleiro necrótico leva o que é de castelo e de torre
SORTEIO_LENDARIO.cavaleiro = [...new Set([...(SORTEIO_LENDARIO.castelo ?? []), ...(SORTEIO_LENDARIO.torre ?? [])])];

// Chance de queda por inimigo (combate.js aoMorrer)
export const CHANCE_LENDARIO = { chefe: 0.4, arauto: 0.06, cavaleiro: 0.03 };

// Sorteia um item lendário de uma fonte; evita repetir o que o jogador já achou quando dá
export function sortearLendario(fonte, rng = Math.random, achados = []) {
  const lista = SORTEIO_LENDARIO[fonte] ?? [];
  const novos = lista.filter((id) => !achados.includes(id));
  const de = novos.length ? novos : lista;
  return de.length ? de[Math.floor(rng() * de.length)] : null;
}

// Grupos de saque para saque.js: [id, peso, 1, 1] e pesos por lugar/contêiner
export const GRUPOS_SAQUE_LENDARIO = {};
for (const [f, lista] of Object.entries(SORTEIO_LENDARIO)) GRUPOS_SAQUE_LENDARIO['lendario_' + f] = lista.map((id) => [id, 1, 1, 1]);
export const PESO_LENDARIO_POR_LUGAR = {
  castelo: { lendario_castelo: 0.35 }, torre: { lendario_torre: 0.25 }, cidade_caida: { lendario_cidade: 0.25 },
  capela: { lendario_fe: 0.12 }, igreja: { lendario_fe: 0.15 }, mosteiro: { lendario_fe: 0.18 }, ruina: { lendario_ruina: 0.12 },
};
export const CONTEINER_LENDARIO = {
  arsenal: ['lendario_castelo', 'lendario_torre', 'lendario_cidade', 'lendario_ruina'],
  armario: ['lendario_fe', 'lendario_cidade'], estante: ['lendario_fe'], cama: ['lendario_ruina'], barraca: ['lendario_cidade'],
};
