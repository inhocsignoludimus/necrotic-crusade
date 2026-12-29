"use strict";
// =====================================================================
// NECROTIC CRUSADE HD · 17 — HUD pintado (ferro, bronze e ossos)
// A moldura, os painéis, os botões e os ícones são arte pronta em
// assets/hud/, gerada por ferramentas/hud/ (relevo com luz, sombra,
// ferrugem e quinas gastas). Aqui só se encaixa e se dá vida a ela.
// Medidas da moldura em "espaços do cinto" (--cell): 18.6 x 3.7.
// =====================================================================
{
  const IDS = "knife machete hatchet fire_axe spiked_bat pipe sledge spear shovel golf_club bat crowbar fists rod geiger pistol revolver smg sks crossbow ak47 m4 lmg svd battle m82 shotgun dbshotgun rifle mosin sniper dmr ammo ammo_762 ammo_556 shells rifle_ammo ammo_357 ammo_50 bolts beans rotten iodine gascan gascan_e chips mre soda watch water dirty_water bottle meat_raw meat_cooked fish_raw fish_cooked berries vitamins pills bandage splint firstaid repair_kit antibiotics serum prussian nvg charcoal lantern gun_light batteries matches cash gold ring necklace nc_sinete codelock scrap nails planks logs cloth hide helmet_bike hardhat fire_helmet mil_helmet police_cap gasmask vest_light vest_heavy tac_vest plate_heavy hoodie rain_jacket winter_coat camo_jacket ghillie hazmat pack_small pack_hiking pack_mil pack_tac labnotes roadmap nc_pagina sup_pistol sup_rifle red_dot scope_4x scope_8x scope_12x".split(" ");
  for (const id of IDS) ICONS[id] = `assets/hud/ic/${id}.webp`;
  for (const id in ITEMS) if (/^book_/.test(id)) ICONS[id] = "assets/hud/ic/livro.webp";
}
{
  const hud = document.getElementById("hud"), $ = (id) => document.getElementById(id);
  const orbe = (id) => `<div class="gd-orbe" id="${id}"><div class="gd-liquido"><i></i><i></i></div><div class="gd-vidro"></div></div>`;
  hud.insertAdjacentHTML("beforeend", `
  <div id="gd-barra">
    ${orbe("gd-vida")}${orbe("gd-vigor")}
    <div class="gd-frasco" id="gd-fome" title="Hunger"><i></i></div><div class="gd-frasco" id="gd-sede" title="Thirst"><i></i></div>
    <div id="gd-xp"><i></i></div>
    <img src="assets/hud/barra.webp" alt="" draggable="false">
    <b id="gd-hp" class="gd-num"></b><b id="gd-st" class="gd-num"></b>
    <div id="gd-nivel" title="Level · K for skills"><b>1</b><em></em></div>
  </div>`);
  document.body.classList.add("gd-hud");
  $("gd-nivel").onpointerdown = (e) => { e.stopPropagation(); skillMenu(); };
  $("gd-vida").onpointerdown = (e) => { e.stopPropagation(); if (running && !paused()) openInventory(null, "health"); };

  // botões do alto: cada um com o seu ícone pintado
  for (const b of document.querySelectorAll(".hudbtns button")) {
    const k = b.id.slice(4);
    if (/^(map|bag|build|craft|skills|base|fac|menu|fs|skip)$/.test(k)) b.style.setProperty("--ic", `url("${new URL(`assets/hud/ic/bt_${k}.webp`, document.baseURI)}")`);
  }

  // telas estreitas em pé: a moldura não cabe, volta o HUD simples
  const caber = () => document.body.classList.toggle("gd-estreito", innerWidth < 700);
  addEventListener("resize", caber); caber();

  const encher = (id, r) => {
    const el = $(id), v = Math.max(0, Math.min(1, r || 0)), k = Math.round(v * 500);
    if (el._k !== k) { el._k = k; el.firstElementChild.style.height = (v * 100).toFixed(1) + "%"; }
    return v;
  };
  const texto = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  const _upd = updateHud;
  updateHud = function (dt) {
    _upd(dt);
    if (!player) return;
    const p = player;
    const v = encher("gd-vida", p.health / p.maxHealth);
    texto($("gd-hp"), String(Math.ceil(Math.max(0, p.health))));
    $("gd-barra").classList.toggle("gd-perigo", v < 0.3);
    texto($("gd-st"), String(Math.round(encher("gd-vigor", p.stamina / p.maxStamina) * 100)));
    encher("gd-fome", p.hunger / 100);
    encher("gd-sede", p.thirst / 100);
    $("gd-fome").classList.toggle("gd-baixo", p.hunger < 20);
    $("gd-sede").classList.toggle("gd-baixo", p.thirst < 20);
    const S = p.nc;
    if (S) {
      const need = 40 + 35 * (S.lv - 1), w = Math.min(100, (100 * S.xp) / need).toFixed(1) + "%", x = $("gd-xp").firstChild;
      if (x.style.width !== w) x.style.width = w;
      texto($("gd-nivel").firstChild, String(S.lv));
      texto($("gd-nivel").lastChild, S.pts ? "+" + S.pts : "");
      $("gd-xp").title = `Level ${S.lv} · ${S.xp}/${need} XP`;
    }
    // silhueta: osso, ferrugem e sangue no lugar do verde
    PARTS.forEach((k, i) => { $("part19" + i).style.fill = p.bleed[k] || p.limbs[k] < 25 ? "#9c2418" : p.limbs[k] < 65 ? "#a8682c" : "#8f8570"; });
  };

  // o cinto usa os ícones pintados
  const _rh = renderHotbar;
  renderHotbar = function () {
    _rh();
    if (buildMode) return;
    const L = quick20.list();
    [...$("hotbar").children].forEach((s, i) => {
      const sv = s.querySelector("svg.ico19"), id = L[i];
      if (sv && id && ICONS[id]) { const im = document.createElement("img"); im.className = "ico19 nc-ico"; im.src = ICONS[id]; im.alt = ""; sv.replaceWith(im); }
      else if (!id) s.querySelectorAll("svg,span:not(.k)").forEach((e) => e.remove());
    });
  };
}
NC_DIC.push([/\bmatches\b/gi, "flint and steel"]);
ncCacheTxt.clear();
