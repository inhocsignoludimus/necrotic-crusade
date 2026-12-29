"use strict";
// =====================================================================
// NECROTIC CRUSADE HD · 10 — sons e músicas do Necrotic Crusade
// (gravados no ElevenLabs para o jogo original, em assets/som/).
// Músicas: menu, dia, noite e a do chefe trocam sozinhas.
// Efeitos: golpes de arma branca, acertos, portas, porta arrombada, sino da
// igreja, e os sons novos do arauto, do inchado e do Cavaleiro do Cavalo Morto.
// Os gemidos dos mortos continuam os do After Light.
// =====================================================================
window.NC_MUSICA = {
  menu: "assets/som/mus_menu.mp3",
  nc_dia: "assets/som/mus_dia.mp3",
  nc_noite: "assets/som/mus_noite.mp3",
  nc_chefe: "assets/som/mus_chefe.mp3",
};
if (window.bank27) for (const k of ["nc_dia", "nc_noite", "nc_chefe"]) bank27[k] = "";
window.ncChefeAtivo = () =>
  !!(typeof ncChefe !== "undefined" && ncChefe && ncChefe.cEst !== "aguarda" && player && Math.hypot(ncChefe.x - player.x, ncChefe.y - player.y) < 30 * T);

// chave do After Light -> arquivos do Necrotic (sem _1.._4)
const NC_SONS = {
  arauto_grito: "grito",
  chefe_grito: "relincho",
  chefe_investida: "galope",
  chefe_cavalo_cai: "queda",
  chefe_morte: "morte_chefe",
  inchado_estouro: "queda",
  break_in: "porta_quebra",
  door_open: "porta",
  church: "sino",
  impact_metal: "acerto_metal",
  impact_wood: "acerto",
  hit_flesh: "acerto",
  hurt: "dor",
  block: "bloqueio",
  holy_water: "agua_benta",
};
// todas as armas brancas soam como os golpes gravados
for (const w of ["fists", "knife", "bat", "spiked_bat", "pipe", "crowbar", "hatchet", "fire_axe", "shovel", "spear", "machete", "sledge", "golf_club"])
  NC_SONS["swing_" + w] = "golpe";

{
  let carregado = false;
  const carregar = async () => {
    if (carregado || !window.SFX || !SFX.ready || !SFX.addFile29) return;
    const t = SFX.tap();
    if (!t || !t.ac) return;
    carregado = true;
    const cache = {};
    const ler = (nome) =>
      (cache[nome] ||= Promise.all(
        [1, 2, 3, 4].map((i) =>
          fetch(`assets/som/${nome}_${i}.mp3`)
            .then((r) => (r.ok ? r.arrayBuffer() : null))
            .then((b) => (b ? t.ac.decodeAudioData(b) : null))
            .catch(() => null),
        ),
      ));
    for (const [chave, nome] of Object.entries(NC_SONS)) {
      ler(nome).then((bufs) => {
        let novo = true;
        for (const b of bufs) if (b) { SFX.addFile29(chave, b, novo); novo = false; }
      });
    }
  };
  setInterval(carregar, 1000);
}

// morte do chefe e água benta com som próprio
{
  const _killRaiderS = killRaider;
  killRaider = function (r, ang) {
    const eraChefe = r.chefe && r.fase === 2;
    _killRaiderS(r, ang);
    if (eraChefe) window.SFX?.cue29?.("chefe_morte", r.x / T, r.y / T, 40, 1);
  };
  if (ITEMS.serum && ITEMS.serum.use) {
    const _usar = ITEMS.serum.use;
    ITEMS.serum.use = function (...a) {
      const r = _usar.apply(this, a);
      if (r && r.consume) window.SFX?.cue29?.("holy_water", player.x / T, player.y / T, 10, 0.8);
      return r;
    };
  }
}
