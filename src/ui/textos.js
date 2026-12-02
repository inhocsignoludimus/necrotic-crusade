// =====================================================================
// TEXTOS DA INTERFACE (PT-BR), num lugar só para facilitar a revisão.
// Nada aqui mostra número de dano: estados em palavras.
// =====================================================================
import { ARMAS, ESCUDOS } from '../jogo/armas.js';

// Versículos do solo sagrado (sorteados sem repetir até esgotar)
export const VERSICULOS = [
  { la: '“Ego sum resurrectio et vita.”', pt: 'Eu sou a ressurreição e a vida.', ref: '— João 11,25' },
  { la: '“Non timebis a timore nocturno.”', pt: 'Não temerás os terrores da noite; mil cairão ao teu lado, mas nada te atingirá.', ref: '— Salmo 91,5-7' },
  { la: '“Non timebo mala, quoniam tu mecum es.”', pt: 'Ainda que eu ande pelo vale da sombra da morte, não temerei mal algum, porque tu estás comigo.', ref: '— Salmo 23,4' },
  { la: '“Et mors ultra non erit.”', pt: 'E a morte já não existirá.', ref: '— Apocalipse 21,4' },
  { la: '“Ubi est, mors, victoria tua?”', pt: 'Onde está, ó morte, a tua vitória? Onde está, ó morte, o teu aguilhão?', ref: '— 1 Coríntios 15,55' },
];

export const SUB_SAGRADO = 'SOLO SAGRADO · os mortos não entram · não se ergue base aqui';
export const SUB_CIDADE = 'CIDADE MURADA · zona segura · comércio';

export function subtituloLugar(tipo) {
  return {
    aldeia: 'aldeia', fazenda: 'herdade', castelo: 'fortaleza', pantano: 'terras alagadas',
    vila: 'vila murada', oasis: 'oásis', torre: 'torre de vigia', montanha: 'montanhas', floresta: 'floresta',
    desfiladeiro: 'desfiladeiro', planalto: 'planalto', lago: 'lago', deserto: 'deserto', costa: 'litoral',
    mar: 'mar', colinas: 'colinas', planicie: 'planícies', ruina: 'abandonada', cidade_caida: 'cidade caída',
  }[tipo] ?? '';
}

// Cor da faixa do lugar por tipo
export function corFaixa(tipo, zona) {
  if (zona === 'sagrado') return 'cera';
  if (zona === 'segura' || tipo === 'cidade') return 'ouro';
  if (['castelo', 'torre', 'vila'].includes(tipo)) return 'ferro';
  if (['pantano'].includes(tipo)) return 'verde';
  return 'couro';
}

// Ícone de lugar (16 px) por tipo
export function iconeLugar(tipo) {
  return {
    aldeia: 'aldeia', vila: 'aldeia', fazenda: 'fazenda', capela: 'capela', igreja: 'capela', mosteiro: 'mosteiro',
    castelo: 'castelo', torre: 'castelo', cidade: 'cidade', cidade_caida: 'cidade', ruina: 'aldeia', pantano: 'pantano', oasis: 'fazenda',
  }[tipo] ?? 'mapa';
}

// ---- palavras de estado ----
export const palavraVida = (f) => (f > 0.85 ? 'Ilesa' : f > 0.6 ? 'Arranhado' : f > 0.35 ? 'Ferido' : f > 0.15 ? 'Grave' : 'À beira da morte');
export const palavraVigor = (f, sem) => (sem ? 'Sem fôlego' : f > 0.8 ? 'Fôlego cheio' : f > 0.4 ? 'Ofegante' : 'Quase sem fôlego');
export const palavraFome = (f) => (f > 0.6 ? 'Saciado' : f > 0.25 ? 'Com fome' : f > 0.1 ? 'Faminto' : 'Morrendo de fome');
export const palavraSede = (f) => (f > 0.6 ? 'Hidratado' : f > 0.25 ? 'Com sede' : f > 0.1 ? 'Sedento' : 'Desidratado');
export const palavraDescanso = (f) => (f > 0.6 ? 'Descansado' : f > 0.3 ? 'Cansado' : f > 0.12 ? 'Muito cansado' : 'Exausto');

export function faseDoDia(h) {
  return h < 6 ? 'Madrugada' : h < 12 ? 'Manhã' : h < 18 ? 'Tarde' : h < 20 ? 'Entardecer' : 'Noite';
}

// Estados do jogador (ordem de prioridade), com o remédio na dica
export function estadosDoJogador(sob) {
  const e = [];
  if (sob.sangrando) e.push({ icone: 'sangramento', grave: true, dica: 'Sangrando: use uma atadura' });
  if (sob.doenca > 0) e.push({ icone: 'doenca', grave: true, dica: 'Doente: descanse, unguento ou bolsa de barbeiro' });
  if (sob.fome <= 10) e.push({ icone: 'fome', grave: sob.fome <= 0, dica: 'Faminto: coma algo' });
  if (sob.sede <= 10) e.push({ icone: 'sede', grave: sob.sede <= 0, dica: 'Sedento: beba água' });
  if (sob.cansaco >= 85) e.push({ icone: 'cansaco', grave: false, dica: 'Exausto: durma numa cama ou saco' });
  if (sob.frio >= 50) e.push({ icone: 'frio', grave: sob.frio >= 85, dica: sob.frio >= 85 ? 'Congelando: fogo, abrigo ou roupa quente, já' : 'Com frio: perto do fogo, dentro de casa ou mais agasalhado' });
  if (sob.armaBenta) e.push({ icone: 'lamina_benta', grave: false, dica: 'Arma benta: fere os mortos em dobro' });
  return e;
}

// ---- itens: ícones originais quando existem (o resto usa o pacote) ----
export const ICONE_UI_ITEM = {
  pao: 'pao', atadura: 'atadura', vela: 'vela', cantil: 'odre', cantil_vazio: 'odre', cantil_sujo: 'odre',
  agua_benta: 'agua_benta', reliquia: 'reliquia',
  arma_porrete: 'porrete', arma_adaga: 'adaga', arma_espada: 'espada', arma_falcata: 'falcata', arma_maca: 'maca',
  arma_machado: 'machado', arma_lanca: 'lanca', arma_arco: 'arco', arma_besta: 'besta', escudo_madeira: 'escudo',
};

const TIPO_ITEM = {
  comida: 'Comida', bebida: 'Bebida', medico: 'Curativo', luz: 'Luz', material: 'Material', municao: 'Munição',
  valor: 'Objeto de valor', rito: 'Objeto de rito', recipiente: 'Recipiente',
};

export function linhaTipo(def) {
  if (def.tipo === 'arma') {
    const a = ARMAS[def.arma];
    const classe = a.tipo === 'arco' ? 'Arco' : a.tipo === 'besta' ? 'Besta' : a.estocada ? 'Haste' : a.empurrao >= 0.9 ? 'Impacto' : 'Lâmina';
    return `${classe} · ${a.duasMaos ? 'duas mãos' : 'uma mão'}`;
  }
  if (def.tipo === 'escudo') return 'Escudo · mão secundária';
  return TIPO_ITEM[def.tipo] ?? 'Item';
}

// Golpe em palavras (a partir dos dados escondidos da arma)
export function golpeEmPalavras(idArma) {
  const a = ARMAS[idArma];
  if (!a) return '';
  if (a.tipo === 'arco') return a.alcance >= 18 ? 'alcance muito longo, silencioso' : 'alcance longo, silencioso';
  if (a.tipo === 'besta') return a.cadencia > 2.5 ? 'perfura fundo, recarga muito lenta' : 'perfura fundo, recarga lenta';
  const p = [];
  p.push(a.dano >= 30 ? 'fere muito' : a.dano >= 20 ? 'corta fundo' : a.dano >= 12 ? 'fere bem' : 'fere pouco');
  p.push(a.cadencia <= 0.4 ? 'rápida' : a.cadencia >= 0.85 ? 'lenta' : a.cadencia >= 0.65 ? 'pesada' : 'equilibrada');
  if (a.empurrao >= 1.2) p.push('derruba');
  else if (a.empurrao >= 0.9) p.push('atordoa');
  if (a.alcance >= 2) p.push('alcance longo'); else if (a.alcance <= 0.9) p.push('curta');
  return p.join(', ');
}

export function defesaEmPalavras(idEscudo) {
  const e = ESCUDOS[idEscudo];
  if (!e) return '';
  return e.defesa >= 0.7 ? 'segura quase tudo de frente, pesado' : e.defesa >= 0.55 ? 'segura bem de frente' : e.defesa >= 0.45 ? 'segura golpes leves' : 'leve, segura pouco';
}

// ---- Bestiário ----
export const BESTIARIO = [
  {
    id: 'comum', nome: 'O Comum',
    boato: 'Dizem nas aldeias que os mortos andam à toa pelos campos e se viram para qualquer barulho.',
    notas: [
      { abre: 'Primeiro encontro', texto: 'Vaga devagar e se vira para qualquer barulho. Corre atrás de quem corre.' },
      { abre: 'Abater 10', texto: 'Cai com golpes na cabeça; um empurrão de escudo ganha tempo.' },
      { abre: 'Sobreviver a uma noite com eles por perto', texto: 'À noite fica mais rápido e mais teimoso.' },
    ],
  },
  {
    id: 'inchado', nome: 'O Inchado',
    boato: 'Os barqueiros juram que no pântano há mortos inchados que estouram como odres podres.',
    notas: [
      { abre: 'Primeiro encontro', texto: 'Mora no pântano, lento e duro de derrubar.' },
      { abre: 'Abater 3', texto: 'Quando cai, solta um miasma: quem estiver perto adoece. Mate de longe ou se afaste.' },
      { abre: 'Ser ferido por um', texto: 'Aguenta muito golpe de lâmina; fogo e haste o mantêm longe.' },
    ],
  },
  {
    id: 'cavaleiro', nome: 'O Cavaleiro',
    boato: 'Os aldeões falam de um morto de cota de malha que guarda a estrada do castelo. Dizem que espadas só arranham.',
    notas: [
      { abre: 'Primeiro encontro', texto: 'Morto de cota de malha. Lâminas só arranham.' },
      { abre: 'Abater 1', texto: 'Use impacto (maça, porrete, machado) ou haste (lança) para mantê-lo longe.' },
      { abre: 'Bloquear um golpe dele', texto: 'Golpeia devagar e com força; um escudo erguido aguenta.' },
    ],
  },
  {
    id: 'noturno', nome: 'O Noturno',
    boato: 'Dizem que há mortos que não andam ao sol: ficam parados nas sombras das casas, esperando a noite.',
    notas: [
      { abre: 'Primeiro encontro', texto: 'De dia fica imóvel no escuro de uma casa ou debaixo das árvores. Passe longe, ou agachado.' },
      { abre: 'Abater 5', texto: 'À noite corre mais que um homem e enxerga longe. Os olhos brilham vermelhos: é o aviso.' },
      { abre: 'Sobreviver a uma noite com eles por perto', texto: 'Fogo e lanterna não os espantam, mas mostram onde estão. Uma porta trancada segura um bom tempo.' },
    ],
  },
  {
    id: 'arauto', nome: 'O Arauto do Rito',
    boato: 'Os poucos que voltaram de Valmorto falam de mortos pálidos, os primeiros que o rito levantou, que gritam e chamam os outros.',
    notas: [
      { abre: 'Primeiro encontro', texto: 'Pálido, quase brilha. Quando o vê, grita, e todos os mortos em volta vêm.' },
      { abre: 'Abater 1', texto: 'Cai, mas levanta. Só acaba com água benta, uma arma benta ou uma oração sobre o corpo caído.' },
      { abre: 'Ser ferido por um', texto: 'Carrega páginas do livro do rito. Alguém escreveu aquilo de propósito.' },
    ],
  },
  {
    id: 'montado', nome: 'O Cavaleiro do Cavalo Morto',
    boato: 'Contam que o senhor de Valdemonte ainda ronda o pátio do castelo, montado no cavalo que morreu com ele.',
    notas: [
      { abre: 'Primeiro encontro', texto: 'Rodeia e investe em linha reta. O chão marca o caminho um instante antes: saia da frente.' },
      { abre: 'Abater 1', texto: 'Uma lança firme contra a investida derruba o cavalo. A pé, ele gira a espada a cada três golpes.' },
      { abre: 'Bloquear um golpe dele', texto: 'Volta ao pátio três dias depois de cair. Cada vez deixa uma peça da armadura de Valdemonte.' },
    ],
  },
];

// ---- Diário: modelos com lacunas, 2 a 3 variantes por gatilho ----
export const MODELOS_DIARIO = {
  inicio: [
    'Saí de casa ao raiar do dia com {arma} na mão. Os sinos não tocaram. Dizem que onde as igrejas fecharam e ninguém mais rezou, os mortos se levantaram. Vou procurar abrigo em solo sagrado.',
    'Ninguém sabe dizer quando começou. Primeiro fecharam a capela, depois os mortos saíram do cemitério. Tenho {arma}, pouca comida e a estrada pela frente.',
  ],
  lugar_sagrado: [
    'Cheguei {a_lugar}. Ali dentro o ar é outro: os mortos param no adro e não passam. Rezei um pouco e dormiria aqui, se pudesse.',
    'Entrei {em_lugar}. A porta estava aberta e as velas, apagadas. Mesmo assim nenhum morto cruza a soleira.',
  ],
  lugar_cidade: [
    'Avistei os muros {de_lugar}. A cidade não caiu: há guardas nas portas e cheiro de pão. Lá dentro não se saqueia nem se ergue base.',
  ],
  lugar_ruina: [
    'Passei {por_lugar}. Casas sem telhado, portas arrancadas, ninguém. Quem morava aqui fugiu ou se levantou.',
    '{O_lugar} está vazia. A capela continua de pé, mas o resto virou entulho e silêncio.',
  ],
  lugar_castelo: [
    'Vi as torres {de_lugar}. O senhor dali fechou a capela há anos. Não sei se tenho coragem de entrar.',
  ],
  lugar: [
    'Cheguei {a_lugar}. Anotei o caminho para não me perder na volta.',
    'Passei {por_lugar}. Procurei comida e água antes de seguir.',
    '{Em_lugar} tudo parecia quieto demais. Fiquei atento a cada barulho.',
  ],
  noite: [
    'Mais um dia vivo. Contei as provisões e rezei antes de fechar os olhos.',
    'Sobrevivi a mais uma noite. O corpo dói, mas o sol nasceu de novo.',
    'O dia clareou e eu ainda respiro. Já é alguma coisa.',
  ],
  ferida: [
    'Estou ferido. Preciso de ataduras e de um lugar quieto antes que piore.',
    'Sangue na roupa, as mãos tremendo. Não posso me descuidar de novo.',
  ],
  quase_morte: [
    'Quase morri hoje. Vi o céu girar e pensei que ia me levantar como eles.',
  ],
  reliquia: [
    'Achei um relicário. Um osso de santo, embrulhado em seda velha. Carrego-o junto ao peito.',
  ],
  missao: [
    'Cumpri o que {quem} pediu: "{titulo}". Ganhei umas moedas e, mais que isso, um pouco de confiança.',
    'Voltei a {quem} com o serviço feito ({titulo}). Neste mundo, palavra cumprida vale mais que prata.',
  ],
  recrutado: [
    '{quem} agora anda comigo. Dois enxergam mais que um, e comem o dobro.',
    'Não estou mais sozinho: {quem} aceitou seguir comigo.',
  ],
  recruta_morto: [
    'Perdi {quem}. Os mortos chegaram primeiro. Rezei o que sabia e segui, porque parar é morrer.',
    '{quem} caiu hoje. Não vou esquecer o nome.',
  ],
  arauto: [
    'Derrubei um dos pálidos, os que gritam. Ele quis se levantar de novo; só parou quando a água benta tocou a pele. Levava uma folha escrita à mão, com um selo.',
    'O Arauto caiu de vez. Achei no corpo uma página do rito. Quem escreveu aquilo sabia o que fazia.',
  ],
  chefe: [
    'O Cavaleiro de Valdemonte caiu. Primeiro o cavalo, depois ele, a pé, girando a espada como um moinho. Levei comigo uma peça da armadura dele.',
    'Venci o morto montado no pátio de Valdemonte. Dizem que ele volta. Se voltar, estarei mais bem armado.',
  ],
  base: [
    'Tomei uma casa como minha. Baús, uma porta e um telhado. Pouco, mas é meu.',
  ],
};

export const ABAS_DIARIO = [
  { id: 'diario', nome: 'Diário', icone: 'diario' },
  { id: 'lugares', nome: 'Lugares', icone: 'mapa' },
  { id: 'bestiario', nome: 'Bestiário', icone: 'doenca' },
  { id: 'faccoes', nome: 'Facções', icone: 'bandeira' },
  { id: 'reliquias', nome: 'Relíquias', icone: 'reliquia' },
];

export const DICAS_CONTROLE = [
  'WASD  andar · Shift  correr · C  agachar',
  'Mouse  mirar · Clique  golpear ou atirar',
  'E  interagir · R  ação extra · Q  troca armas',
  '1-4  cinto · Tab/I  inventário',
  'J  diário · K  habilidades · M  mapa',
  'B  construir · Roda  zoom',
  'Z (segurar)  rezar a ladainha',
];
