"use strict";
if (!lab06) for (const id of ["btn-skip", "m-skip"]) document.getElementById(id).style.display = "none";
// Carga transacional: valida antes de mexer no mundo e, se algo falhar no meio, volta à partida em andamento.
const _applySave58 = applySave;
applySave = function (s) {
  if (!s || typeof s !== "object") throw new Error("save");
  // a versão depende do mapa do save: confere com ele ativo e devolve o mapa anterior se não servir
  const mapa0 = window.WORLD,
    sw0 = SW,
    sp0 = spawnBase;
  useMap(["x", "s", "r"].includes(s.map) ? s.map : "c");
  const serve = (s.world || 1) === WORLD_VERSION();
  if (window.WORLD !== mapa0) {
    window.WORLD = mapa0;
    SW = sw0;
    spawnBase = sp0;
  }
  if (!serve) throw new Error("world");
  if (
    !s.p || !Number.isFinite(s.p.x) || !Number.isFinite(s.p.y) ||
    !Array.isArray(s.inv) || !Array.isArray(s.professions) ||
    !s.professions.every((id) => PROFESSIONS[id])
  )
    throw new Error("save");
  const antes = running ? JSON.stringify(serialize()) : null;
  try {
    return _applySave58(s);
  } catch (e) {
    if (antes) _applySave58(JSON.parse(antes));
    throw e;
  }
};
