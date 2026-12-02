// =====================================================================
// ORIGENS (escolhidas na criação do personagem)
// Cada uma dá um kit inicial, a arma na mão e um nó da árvore já liberado
// (sem gastar ponto). "veste": roupas já no corpo.
// =====================================================================
export const ORIGENS = [
  { id: 'campones', nome: 'Camponês', desc: 'Sabe onde nasce a comida. Começa com o forcado e o que sobrou da colheita.',
    arma: 'forcado', escudo: null, no: 'forragear', sprite: 'pers_citizen_4',
    kit: [['pao', 2], ['maca', 3], ['cantil', 1], ['atadura', 1]], veste: ['botas'] },
  { id: 'soldado', nome: 'Soldado', desc: 'Desertor da guarda do conde. Espada, escudo e pouca comida.',
    arma: 'espada', escudo: 'madeira', no: 'laminas', sprite: 'pers_guard_1',
    kit: [['carne_seca', 2], ['cantil', 1], ['atadura', 2]], veste: ['gibao', 'botas'] },
  { id: 'frade', nome: 'Frade', desc: 'Fugiu do mosteiro com o breviário e duas garrafas de água benta. O caminho do Exorcismo.',
    arma: 'porrete', escudo: null, no: 'oracao', sprite: 'pers_priest_1',
    kit: [['pao', 1], ['vinho', 1], ['vela', 3], ['agua_benta', 2], ['atadura', 2]], veste: ['capuz'] },
  { id: 'carpinteiro', nome: 'Carpinteiro', desc: 'Machado no ombro e pregos no bolso. Levanta uma base antes de todos.',
    arma: 'machado', escudo: null, no: 'carpintaria', sprite: 'pers_citizen_7',
    kit: [['pregos', 12], ['madeira', 4], ['pao', 2], ['cantil', 1]], veste: ['luvas', 'botas'] },
  { id: 'barbeiro', nome: 'Barbeiro', desc: 'Cirurgião de feira. Pouca força, muita atadura.',
    arma: 'faca', escudo: null, no: 'primeiros_socorros', sprite: 'pers_trader_1',
    kit: [['atadura_limpa', 4], ['unguento', 1], ['kit_socorro', 1], ['pao', 2], ['cantil', 1]] },
];

export const NOMES_SUGERIDOS = ['Bernardo', 'Inês', 'Godofredo', 'Urraca', 'Tomás', 'Leonor', 'Afonso', 'Teresa', 'Martim', 'Sancha', 'Raimundo', 'Mafalda'];
