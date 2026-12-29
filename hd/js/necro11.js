"use strict";
// =====================================================================
// NECROTIC CRUSADE HD · 11 — níveis, XP e a árvore de habilidades
// O After Light já tem uma árvore (10 ramos, 5 graus, liberados lendo
// livros). Aqui ela fica medieval e ganha o que o Necrotic tinha:
//  · XP por necrótico abatido (comum 6, noturno/inchado 10, arauto 22,
//    cavaleiro 30, Cavaleiro do Cavalo Morto 120). Cada nível: +3% de dano
//    e 1 ponto de habilidade.
//  · +1 ponto por dia sobrevivido.
//  · Um ponto treina o próximo grau de um ramo (os tratados continuam
//    valendo: ler um também sobe um grau, sem gastar ponto).
//  · Ramo novo: Fé (coragem cercado, vigor ao amanhecer, água benta cura).
// Tecla K abre a árvore.
// =====================================================================
const NC_RAMOS = {
  farming: { name: "Husbandry", vols: ["Soil & Seed", "The Three Fields", "Ditches & Water", "Walled Gardens", "Feeding a Burgo"] },
  medicine: { name: "Physick", vols: ["Binding Wounds", "Poultices", "Herbals", "Barber-Surgery", "The Physician"] },
  cooking: { name: "Cookery", vols: ["Hearth Cooking", "Salting & Smoking", "Stretching the Larder", "Butchery", "The Great Hall"] },
  mechanics: {
    name: "Smithing", vols: ["Mending", "Mills & Wheels", "Fletching", "Metalwork", "The Master Smith"],
    tiers: ["Works cost 8% less", "Works −16% · smithy +3 bolts/day", "Works −24% · smithy +6", "Works −32% · smithy +9", "Works −40% · smithy +12"],
  },
  firearms: {
    name: "Bow & Crossbow", vols: ["The Mark", "Breath & Release", "Drawing the Bow", "Moving Targets", "The Long Shot"],
    tiers: ["Aim 8% steadier", "Aim +16% · the draw is easier", "Aim +24%", "Aim +32%", "Aim +40% · the draw much easier"],
  },
  melee: { name: "Swordsmanship", vols: ["Brawling", "Blades", "Maces & Axes", "Footwork", "The Champion"] },
  fitness: { name: "Endurance", vols: ["Running", "Long Days", "Strength", "Long Marches", "Iron Body"] },
  scavenging: { name: "Foraging", vols: ["Where Things Hide", "Quick Hands", "Reading a House", "Surviving Towns", "The Scrounger"] },
  stealth: { name: "Stealth", vols: ["Soft Steps", "Cover & Shadow", "Cloak & Leaf", "The Hunter's Patience", "Ghost"],
    tiers: ["Seen from 6% closer", "12% · stacks with a leaf cloak", "18%", "24%", "30%"] },
  leadership: { name: "Leadership", vols: ["Winning Men Over", "Keeping Heart", "Running a Camp", "Command", "Lord of the Burgo"] },
};
for (const [k, R] of Object.entries(NC_RAMOS)) {
  const S = SKILLTREE[k];
  if (!S) continue;
  S.name = R.name;
  S.vols = R.vols;
  if (R.tiers) S.tiers = R.tiers;
}
SKILLTREE.faith = {
  name: "Faith",
  col: "#c9a23c",
  vols: ["Courage", "Hope", "Vigil", "Steadfast", "The Exorcist"],
  tiers: [
    "Surrounded by 3+ necrotics, take 6% less damage",
    "12% · dawn restores your stamina",
    "18% · holy water also heals you",
    "24%",
    "30% · your blows strike the dead 10% harder",
  ],
};
// nomes dos tratados (livros) já com os ramos novos
for (const [k, S] of Object.entries(SKILLTREE))
  S.vols.forEach((v, i) => {
    const id = bookId(k, i + 1);
    if (!ITEMS[id]) {
      ITEMS[id] = { stack: 1, book: k, vol: i + 1, use() { return readBook(k, i + 1); } };
      if (typeof PRICE === "object") PRICE[id] = 25 + i * 10;
      if (typeof ICONS === "object") ICONS[id] = ICONS[bookId("leadership", i + 1)];
    }
    ITEMS[id].name = `${S.name}, Book ${ROMAN[i]}: ${v}`;
    ITEMS[id].desc = `A treatise on ${S.name.toLowerCase()}. Read it (1 hour, needs light) to learn: ${S.tiers[i]}. Single use. Or give it to one of your people to teach them.`;
  });
if (LOOT.church) for (let i = 1; i <= 5; i++) LOOT.church.table.push([bookId("faith", i), (6 - i) * 2]);
if (LOOT.books) for (let i = 1; i <= 5; i++) LOOT.books.table.push([bookId("faith", i), (6 - i) * 2]);

// ---------------- XP e níveis ----------------
const ncXpPara = (n) => 40 + 35 * (n - 1);
function ncEstado() {
  if (!player) return null;
  if (!player.nc) player.nc = { lv: 1, xp: 0, pts: 2, dia: day };
  return player.nc;
}
window.ncGanharXP = function (q, fonte) {
  const S = ncEstado();
  if (!S) return;
  S.xp += q;
  let subiu = 0;
  while (S.xp >= ncXpPara(S.lv)) { S.xp -= ncXpPara(S.lv); S.lv++; S.pts++; subiu++; }
  if (subiu) {
    recalcSkillMods();
    toast(`Level ${S.lv}! +1 skill point — press K to train.`);
    window.SFX?.church27?.();
  }
  ncDesenharNivel();
};
{
  const _recalc = recalcSkillMods;
  recalcSkillMods = function () {
    _recalc();
    if (!player || !player.mods) return;
    const lv = player.nc?.lv || 1;
    player.mods.strength = (player.mods.strength || 1) * (1 + 0.03 * (lv - 1)) * (skillLv("faith") >= 5 ? 1.1 : 1);
  };
}
// treinar um grau com um ponto
function ncTreinar(k) {
  const S = ncEstado(), L = skillLv(k);
  if (!S || S.pts <= 0 || L >= 5) return;
  if (!player.skills) player.skills = {};
  player.skills[k] = L + 1;
  S.pts--;
  recalcSkillMods();
  toast(`${SKILLTREE[k].name} ${L + 1}/5 — ${SKILLTREE[k].tiers[L]}`);
  ncDesenharNivel();
}
// pontos por dia sobrevivido
{
  const _lifeTickN = lifeTick;
  lifeTick = function (dt) {
    _lifeTickN(dt);
    const S = ncEstado();
    if (!S) return;
    if (day > S.dia) {
      const n = day - S.dia;
      S.dia = day;
      S.pts += n;
      toast(`Another day alive. +${n} skill point${n > 1 ? "s" : ""} (K).`);
      ncDesenharNivel();
      // Fé 2: o amanhecer devolve o vigor
      if (skillLv("faith") >= 2) player.stamina = player.maxStamina;
    }
  };
}

// ---------------- Fé: coragem cercado, água benta cura ----------------
{
  const _hurt = hurtPlayer;
  hurtPlayer = function (dmg, src, part, blunt) {
    const F = skillLv("faith");
    if (F > 0) {
      let perto = 0;
      for (const r of raiders) if (r.zed && Math.hypot(r.x - player.x, r.y - player.y) < 3 * T) perto++;
      if (perto >= 3) dmg *= 1 - 0.06 * F;
    }
    return _hurt(dmg, src, part, blunt);
  };
  if (ITEMS.serum && ITEMS.serum.use) {
    const _u = ITEMS.serum.use;
    ITEMS.serum.use = function (...a) {
      if (skillLv("faith") >= 3 && player.health < player.maxHealth && !(player.inf > 0)) {
        player.health = Math.min(player.maxHealth, player.health + 35);
        return { msg: "You drink the blessed water. Warmth spreads through your wounds.", consume: true };
      }
      const r = _u.apply(this, a);
      if (r && r.consume && skillLv("faith") >= 3) player.health = Math.min(player.maxHealth, player.health + 35);
      return r;
    };
  }
}

// ---------------- painel da árvore (K e botão 📖) ----------------
function ncPainel() {
  let p = document.getElementById("nc-hab");
  if (!p) {
    p = document.createElement("div");
    p.id = "nc-hab";
    p.className = "gbox";
    document.body.appendChild(p);
    p.addEventListener("click", (e) => {
      const b = e.target.closest("[data-k]");
      if (b) { ncTreinar(b.dataset.k); ncRender(); }
      if (e.target.closest(".nc-fechar")) p.style.display = "none";
    });
  }
  return p;
}
function ncRender() {
  const p = ncPainel(), S = ncEstado();
  if (!S) return;
  const lidos = (player.readBooks || []).length;
  let h = `<div class="nc-topo"><h2>The Crusader's Path</h2><button class="nc-fechar">✕</button></div>
  <div class="nc-lv"><b>Level ${S.lv}</b><span><i style="width:${(100 * S.xp) / ncXpPara(S.lv)}%"></i></span><em>${S.xp}/${ncXpPara(S.lv)} XP</em><strong>${S.pts} point${S.pts === 1 ? "" : "s"}</strong></div>
  <p class="nc-ajuda">Points come from levels (slay necrotics) and from each day you survive. One point trains the next rank of a path. Treatises found in churches, shelves and desks also teach a rank. Each level also adds 3% to your blows. Treatises read: ${lidos}.</p><div class="nc-ramos">`;
  for (const [k, R] of Object.entries(SKILLTREE)) {
    const L = skillLv(k);
    h += `<div class="nc-ramo" style="--c:${R.col}"><h3>${R.name}<small>${"◆".repeat(L)}${"◇".repeat(5 - L)}</small></h3><ol>`;
    R.tiers.forEach((t, i) => (h += `<li class="${i < L ? "ok" : i === L ? "prox" : ""}">${t}</li>`));
    h += `</ol>${L < 5 ? `<button data-k="${k}" ${S.pts > 0 ? "" : "disabled"}>Train rank ${L + 1} · 1 point</button>` : `<em>Mastered</em>`}</div>`;
  }
  p.innerHTML = h + "</div>";
}
function ncAbrir() {
  if (!running || !player) return;
  const p = ncPainel();
  if (p.style.display === "block") { p.style.display = "none"; return; }
  ncRender();
  p.style.display = "block";
}
skillMenu = ncAbrir;
{
  const b = document.getElementById("btn-skills");
  if (b) {
    const nb = b.cloneNode(true);
    b.replaceWith(nb);
    nb.title = "The Crusader's Path · K";
    tap("btn-skills", ncAbrir);
  }
  document.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase(), f = document.activeElement;
    if (f && f.tagName === "INPUT") return;
    if (k === "k" && running) { e.preventDefault(); ncAbrir(); }
    if (k === "escape") { const p = document.getElementById("nc-hab"); if (p && p.style.display === "block") { p.style.display = "none"; e.stopImmediatePropagation(); } }
  }, true);
}

// ---------------- selo de nível no HUD ----------------
function ncDesenharNivel() {
  const S = ncEstado();
  if (!S) return;
  let e = document.getElementById("nc-nivel");
  if (!e) {
    const life = document.getElementById("life19");
    if (!life) return;
    e = document.createElement("div");
    e.id = "nc-nivel";
    e.title = "Level · press K for skills";
    e.onclick = ncAbrir;
    life.appendChild(e);
  }
  e.innerHTML = `<b>LV ${S.lv}</b><span><i style="width:${(100 * S.xp) / ncXpPara(S.lv)}%"></i></span>${S.pts ? `<em>+${S.pts}</em>` : ""}`;
}

// ---------------- salvar ----------------
{
  const _ser = serialize;
  serialize = function () {
    const s = _ser();
    s.ncNivel = player.nc || null;
    return s;
  };
  const _app = applySave;
  applySave = function (s) {
    _app(s);
    player.nc = s.ncNivel || { lv: 1, xp: 0, pts: 2, dia: day };
    recalcSkillMods();
    setTimeout(ncDesenharNivel, 0);
  };
  const _start = startGame;
  startGame = function () {
    _start();
    if (player) { player.nc = { lv: 1, xp: 0, pts: 2, dia: day }; recalcSkillMods(); setTimeout(ncDesenharNivel, 0); }
  };
}
