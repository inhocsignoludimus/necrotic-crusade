// =====================================================================
// REGRAS DE ZONA
//  sagrado: capelas, igrejas e o mosteiro inteiro. Necróticos não entram
//           (Etapa 4) e não se monta base.
//  segura:  o Burgo de Santa Cruz, a cidade que não caiu. Comércio e
//           nada de base. Os contêineres de lá não se saqueiam.
// =====================================================================

const SAGRADOS = new Set(['capela', 'igreja', 'mosteiro']);

export function zonaEm(mundo, tx, ty) {
  for (const l of mundo.lugares) {
    if (tx < l.x || ty < l.y || tx >= l.x + l.w || ty >= l.y + l.h) continue;
    if (SAGRADOS.has(l.tipo)) return { tipo: 'sagrado', lugar: l };
    if (l.tipo === 'cidade') return { tipo: 'segura', lugar: l };
  }
  return null;
}

export function motivoSemBase(mundo, tx, ty) {
  const z = zonaEm(mundo, tx, ty);
  if (!z) return null;
  return z.tipo === 'sagrado' ? 'Solo sagrado: aqui não se monta base.' : 'Dentro do Burgo não se monta base.';
}
