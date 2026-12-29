"use strict";
// =====================================================================
// NECROTIC CRUSADE HD · 09 — O CAVALEIRO DO CAVALO MORTO
// Espera no pátio do Castelo de Valdemonte (como no original).
// Fase 1, montado: rodeia, marca o chão e faz investidas em linha reta.
//   Bater numa parede o atordoa. Os golpes ferem o cavalo.
// Fase 2, a pé: o cavalo cai e o cavaleiro luta de espada, com avanços
//   curtos quando você se afasta. A armadura (malha + elmo) segura lâmina.
// Ao cair: uma peça de armadura boa, prata e, na primeira vez, o sinete
// de Valdemonte. Volta depois de 3 dias.
// Por baixo é um necrótico do After Light (raiders[]), então tiro,
// golpe, sangue e corpo funcionam igual.
// =====================================================================
const NC_CHEFE = { vidaCavalo: 260, vidaPe: 300, nome: "Knight of the Dead Horse", nomePe: "The Knight of Valdemonte, on foot" };
let ncChefe = null,               // o necrótico vivo
  ncChefeMorto = -99,             // dia em que caiu
  ncChefeVezes = 0;

function ncLugarChefe() {
  return regions.find((r) => r && r.name === "Castelo de Valdemonte");
}
function ncCriarChefe() {
  const L = ncLugarChefe();
  if (!L) return;
  let x = (L.x + L.w / 2) * T, y = (L.y + L.h / 2) * T;
  // procura chão livre perto do centro do pátio
  for (let r = 0; r < 12; r++) {
    const a = Math.random() * 6.28, tx = Math.floor(x / T + Math.cos(a) * r), ty = Math.floor(y / T + Math.sin(a) * r);
    if (inB(tx, ty) && walk[idx(tx, ty)] && !objGrid[idx(tx, ty)] && bld[idx(tx, ty)] < 0) { x = tx * T + 8; y = ty * T + 12; break; }
  }
  const z = spawnZed(x, y, { kind: "cop", nc: "cavaleiro", keep: true });
  Object.assign(z, {
    chefe: true, fase: 1, ncSp: 0, speed: 0,
    hp: NC_CHEFE.vidaCavalo, max: NC_CHEFE.vidaCavalo,
    cEst: "aguarda", cT: 0, cAng: Math.PI / 2, casa: { x, y }, sentido: 1,
  });
  z.equip.head = "mil_helmet";
  z.equip.body = "vest_heavy";
  z.look.jacket = "#3a3a38"; z.look.jacketD = "#2a2a28"; z.look.ncCross = "#7a1a14";
  ncChefe = z;
}

// aparece quando o jogador chega perto do castelo e não está "de folga"
{
  let tChefe = 0;
  const _lifeTickC = lifeTick;
  lifeTick = function (dt) {
    _lifeTickC(dt);
    if (!TDA || !player) return;
    if (ncChefe && !raiders.includes(ncChefe)) ncChefe = null;
    if ((tChefe -= dt) > 0) return;
    tChefe = 2;
    if (ncChefe || day - ncChefeMorto < 3) return;
    const L = ncLugarChefe();
    if (!L) return;
    const d = Math.hypot(player.x / T - (L.x + L.w / 2), player.y / T - (L.y + L.h / 2));
    if (d < 48 && d > 14) ncCriarChefe();
  };
}

// ---------------- comportamento ----------------
function ncLinhaLivre(x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6);
  for (let k = 1; k < n; k++) {
    const x = x0 + ((x1 - x0) * k) / n, y = y0 + ((y1 - y0) * k) / n, tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (!inB(tx, ty) || !walk[idx(tx, ty)]) return false;
  }
  return true;
}
function ncChefeFase1(z, dt) {
  if (z.hurtT > 0) z.hurtT -= dt;
  z.cT += dt;
  const dx = player.x - z.x, dy = player.y - z.y, d = Math.hypot(dx, dy), aP = Math.atan2(dy, dx);
  const mover = (ang, vel) => {
    const ox = z.x, oy = z.y;
    slide(z, Math.cos(ang) * vel * dt, Math.sin(ang) * vel * dt);
    z.moving = Math.hypot(z.x - ox, z.y - oy) > 0.1;
    z.phase += dt * (vel > 90 ? 16 : 9);
    z.face = faceFromAng(ang);
    return Math.hypot(z.x - ox, z.y - oy) / Math.max(0.001, vel * dt);
  };
  if (z.atord > 0) { z.atord -= dt; z.moving = false; return; }
  switch (z.cEst) {
    case "aguarda":
      z.moving = false;
      if (d < 11 * T && player.health > 0) {
        z.cEst = "rodear"; z.cT = 0;
        window.SFX?.cue29?.("chefe_grito", z.x / T, z.y / T, 40, 1);
        toast(`${NC_CHEFE.nome}! Sidestep the charge — make it hit the walls.`);
        tip("chefe", "The Knight of the Dead Horse charges in straight lines. Watch the ground: it marks the path before he comes. Step aside and let him crash into walls — that stuns him. Hits land on the horse first.");
      }
      break;
    case "rodear": {
      const alvoR = 5.5 * T, tang = aP + Math.PI / 2 * z.sentido, puxa = (d - alvoR) / alvoR;
      mover(tang + Math.max(-0.8, Math.min(0.8, puxa)) * z.sentido, 58);
      if (z.cT > 2.2 + Math.random() * 1.5 && ncLinhaLivre(z.x, z.y, player.x, player.y)) { z.cEst = "prepara"; z.cT = 0; z.cAng = aP; }
      if (d > 26 * T) { z.cEst = "volta"; z.cT = 0; }
      if (Math.random() < dt * 0.2) z.sentido *= -1;
      break;
    }
    case "prepara":
      z.moving = false;
      z.cAng = z.cAng + Math.max(-dt, Math.min(dt, Math.atan2(Math.sin(aP - z.cAng), Math.cos(aP - z.cAng)))) * 1.2;
      z.face = faceFromAng(z.cAng);
      if (z.cT > 0.9) { z.cEst = "investida"; z.cT = 0; z.acertou = false; window.SFX?.cue29?.("chefe_investida", z.x / T, z.y / T, 30, 1); }
      break;
    case "investida": {
      const f = mover(z.cAng, 165);
      if (!z.acertou && d < 15 && player.health > 0 && !player.onTower) {
        z.acertou = true;
        hurtPlayer(26 * (1 + 0.1 * ncChefeVezes), z, null, true);
        slide(player, Math.cos(z.cAng) * 18, Math.sin(z.cAng) * 18);
        shake = Math.max(shake, 5);
        if (player.health <= 0) player.cause = "zeds";
      }
      if (f < 0.3 && z.cT > 0.1) {   // bateu
        z.atord = 2.2; z.cEst = "rodear"; z.cT = 0;
        shake = Math.max(shake, 3);
        if (d < 20 * T) toast("The dead horse slams into the wall — strike now!");
      } else if (z.cT > 1.3) { z.cEst = "rodear"; z.cT = 0; }
      break;
    }
    case "volta": {
      const a = Math.atan2(z.casa.y - z.y, z.casa.x - z.x);
      mover(a, 50);
      if (Math.hypot(z.casa.x - z.x, z.casa.y - z.y) < 2 * T) { z.cEst = "aguarda"; z.hp = z.max; }
      if (d < 9 * T) { z.cEst = "rodear"; z.cT = 0; }
      break;
    }
  }
}
{
  const _updateZedC = updateZed;
  updateZed = function (z, dt) {
    if (z.chefe && z.fase === 1) return ncChefeFase1(z, dt);
    if (z.chefe && z.fase === 2) {
      // avanço curto quando o jogador se afasta
      z.tAv = (z.tAv ?? 3) - dt;
      const d = Math.hypot(player.x - z.x, player.y - z.y);
      if (z.tAv <= 0 && d > 3 * T && d < 9 * T && z.state === "chase") {
        z.tAv = 3.5; z.avT = 0.4; z.avA = Math.atan2(player.y - z.y, player.x - z.x);
      }
      if (z.avT > 0) { z.avT -= dt; slide(z, Math.cos(z.avA) * 110 * dt, Math.sin(z.avA) * 110 * dt); z.face = faceFromAng(z.avA); z.moving = true; }
    }
    _updateZedC(z, dt);
  };
  // montado não é empurrado
  const _damageRaiderC = damageRaider;
  damageRaider = function (r, dmg, ang, knock, src) {
    if (r.chefe) knock = r.fase === 1 ? 0 : Math.min(knock, 2);
    _damageRaiderC(r, dmg, ang, knock, src);
  };
  // dano maior a pé
  const _zedHitC = zedHit;
  zedHit = function (z, foe) {
    _zedHitC(z, foe);
    if (z.chefe && foe === player) hurtPlayer(8 * (1 + 0.1 * ncChefeVezes), z, null, false);
  };
  // morte: o cavalo cai (fase 2) ou o cavaleiro cai de vez
  const _killRaiderC = killRaider;
  killRaider = function (r, ang) {
    if (r.chefe && r.fase === 1) {
      r.fase = 2;
      r.hp = r.max = NC_CHEFE.vidaPe;
      r.ncSp = r.speed = 30;
      r.state = "chase"; r.foe = player;
      if (!raiders.includes(r)) raiders.push(r);
      blood(r.x, r.y - 6, ang, 24);
      for (let k = 0; k < 10; k++) addDecal(r.x + (Math.random() - 0.5) * 20, r.y + (Math.random() - 0.5) * 8, Math.random() < 0.5 ? "#3a1a10" : "#2a2a26", 2);
      const tx = Math.floor(r.x / T), ty = Math.floor(r.y / T);
      if (inB(tx, ty) && !objGrid[idx(tx, ty)]) addObj({ type: "nc_cavalo", x: tx, y: ty, solid: false, dir: Math.cos(ang) >= 0 ? 1 : -1, sortY: ty * T });
      window.SFX?.cue29?.("chefe_cavalo_cai", r.x / T, r.y / T, 30, 1);
      toast(`The horse falls. ${NC_CHEFE.nomePe} rises with his sword.`);
      return;
    }
    const chefe = r.chefe;
    _killRaiderC(r, ang);
    if (!chefe) return;
    ncChefe = null;
    ncChefeMorto = day;
    ncChefeVezes++;
    const corpo = zBodies[zBodies.length - 1];
    const premio = [rpick(["vest_heavy", "mil_helmet", "tac_vest", "fire_helmet"]), "cash", "cash", "cash"];
    if (ncChefeVezes === 1) premio.push("nc_sinete");
    if (corpo && Math.hypot(corpo.x * T - r.x, corpo.y * T - r.y) < 3 * T) corpo.gear = (corpo.gear || []).concat(premio);
    else for (const id of premio) addItem?.(id, 1);
    if (typeof window.ncGanharXP === "function") window.ncGanharXP(120, "chefe");
    toast(ncChefeVezes === 1 ? "The Knight of Valdemonte falls. Search his body — his signet is yours." : "The Knight of Valdemonte falls again. He will ride once more in three days.");
  };
}
ITEMS.nc_sinete = {
  name: "Signet of Valdemonte", stack: 1,
  desc: "The black-iron signet of the lords of Valdemonte, pried from a dead knight's gauntlet. Proof that the Knight of the Dead Horse fell to your hand.",
};

// ---------------- desenho ----------------
function ncDesenharCavalo(g, x, y, dir, fase, caido) {
  const P = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + (dir < 0 ? -a - w : a), y + b, w, h); };
  const pelo = "#4a3e36", sombra = "#2e2620", osso = "#e0d8c0", oco = "#1a1412", crina = "#1a1614";
  if (caido) {
    P(-12, -4, 22, 5, pelo); P(-12, 0, 22, 1, sombra); P(8, -6, 7, 4, pelo); P(12, -5, 3, 2, osso);
    P(-6, -3, 2, 1, osso); P(-2, -3, 2, 1, osso); P(2, -3, 2, 1, osso); P(-14, -2, 3, 1, crina);
    P(-8, 1, 2, 3, sombra); P(4, 1, 2, 3, sombra);
    return;
  }
  const passo = Math.round(Math.sin(fase) * 2);
  // pernas
  P(-9, -6, 2, 6 + passo, sombra); P(-5, -6, 2, 6 - passo, pelo); P(5, -6, 2, 6 - passo, sombra); P(9, -6, 2, 6 + passo, pelo);
  P(-9, -1 + passo, 2, 1, osso); P(9, -1 + passo, 2, 1, osso);
  // corpo
  P(-11, -13, 23, 8, pelo); P(-11, -6, 23, 1, sombra);
  P(-6, -11, 1, 4, osso); P(-3, -11, 1, 4, osso); P(0, -11, 1, 4, osso); P(-4, -9, 6, 2, oco);   // costelas à mostra
  P(-13, -12, 3, 6, crina);                                                                   // cauda
  // pescoço e cabeça (caveira)
  P(10, -19, 5, 8, pelo); P(11, -21, 8, 5, osso); P(17, -19, 3, 3, osso); P(13, -20, 2, 2, oco);
  P(14, -20, 1, 1, "#ff4a2a"); P(9, -20, 3, 9, crina);
  // sela e manta
  P(-4, -15, 9, 3, "#3a2018"); P(-6, -13, 13, 5, "#5a1a14"); P(-6, -9, 13, 1, "#3a0e0a");
}
{
  const _drawZedC = drawZed;
  drawZed = function (g, r, x, y) {
    if (r.chefe && r.fase === 1) {
      const dir = r.face === "left" ? -1 : r.face === "right" ? 1 : Math.cos(r.cAng || 0) >= 0 ? 1 : -1;
      // marca da investida no chão
      if (r.cEst === "prepara") {
        g.save();
        g.translate(x, y);
        g.rotate(r.cAng);
        g.fillStyle = `rgba(160,30,20,${0.15 + 0.25 * Math.min(1, r.cT / 0.9)})`;
        g.fillRect(8, -7, 165 * 1.3, 14);
        g.restore();
      }
      ncDesenharCavalo(g, x, y, dir, r.phase || 0, false);
      const face = r.face === "up" || r.face === "down" ? (dir < 0 ? "left" : "right") : r.face;
      _drawZedC(g, { ...r, face, moving: false, state: "idle", wind: 0, hp: r.max }, x, y - 10);
      if (r.atord > 0) { g.fillStyle = "#f0e0a0"; for (let k = 0; k < 3; k++) { const a = performance.now() / 200 + k * 2.1; g.fillRect(x + Math.cos(a) * 6, y - 38 + Math.sin(a) * 2, 1, 1); } }
      return;
    }
    _drawZedC(g, r, x, y);
  };
  const _drawObjC = drawObj;
  drawObj = function (g, o, sx, sy, now) {
    if (o.type === "nc_cavalo") return ncDesenharCavalo(g, Math.round(sx + 8), Math.round(sy + 12), o.dir, 0, true);
    return _drawObjC(g, o, sx, sy, now);
  };
}

// barra de vida do chefe no topo da tela
{
  let barra = null, quadro = 0;
  addEventListener("resize", () => { quadro = 0; });
  const _lifeTickB = lifeTick;
  lifeTick = function (dt) {
    _lifeTickB(dt);
    const z = ncChefe, ver = z && z.cEst !== "aguarda" && Math.hypot(z.x - player.x, z.y - player.y) < 30 * T;
    if (!barra) {
      barra = document.createElement("div");
      barra.id = "nc-chefe";
      barra.innerHTML = '<b></b><i><s></s></i>';
      document.body.appendChild(barra);
    }
    barra.style.display = ver ? "block" : "none";
    if (ver) {
      if (!(quadro++ % 10)) {   // logo abaixo do objetivo, em qualquer tela
        const r = document.getElementById("objective19")?.getBoundingClientRect();
        barra.style.top = Math.round((r && r.height ? r.bottom : 58) + 8) + "px";
      }
      barra.firstChild.textContent = z.fase === 1 ? NC_CHEFE.nome : NC_CHEFE.nomePe;
      barra.querySelector("s").style.width = Math.max(0, (100 * z.hp) / z.max) + "%";
    }
  };
}

// guardar quando caiu
{
  const _serializeC = serialize;
  serialize = function () {
    const s = _serializeC();
    s.ncChefe = { morto: ncChefeMorto, vezes: ncChefeVezes };
    return s;
  };
  const _applySaveC = applySave;
  applySave = function (s) {
    _applySaveC(s);
    ncChefe = null;
    ncChefeMorto = s.ncChefe?.morto ?? -99;
    ncChefeVezes = s.ncChefe?.vezes ?? 0;
  };
}

if (typeof OBJ_NAMES === "object") OBJ_NAMES.nc_cavalo = "Dead Horse";
