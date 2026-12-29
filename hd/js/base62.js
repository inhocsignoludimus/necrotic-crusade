"use strict";
// Cedar 62 · O livro da base: caderno aberto com abas, no lugar da lista de botões.
// As regras continuam nos menus originais. Aqui eles são lidos (texto e função de cada linha) e redesenhados.
const base62 = (() => {
  const $ = (id) => document.getElementById(id),
    ABAS = [["geral", "Overview"], ["estoque", "Stores"], ["gente", "People"], ["obra", "Buildings"], ["defesa", "Defences"], ["diario", "Reports"]];
  let aba = "geral",
    aberto = false,
    rola = 0;
  const S = (d, w = 64) => `<svg class="tr62" viewBox="0 0 ${w} 64" aria-hidden="true"><path d="${d}"/></svg>`;
  const TRACO = {
    food: "M10 20q10-6 20 0v32q-10 6-20 0zM10 20q10 6 20 0M10 30q10 6 20 0M10 43q10 6 20 0M36 46q-4-16 10-17 14 1 10 17-10 5-20 0M41 33l4 5M47 31l4 5",
    meds: "M8 22h48v32H8zM24 22v-8h16v8M32 29v18M23 38h18M8 27h48",
    mats: "M6 44l40-26 8 6-40 27zM6 44v7l8 7v-7M14 51l40-27v6M16 34l24-22 7 5M50 40v14M46 40h8M58 44v10M55 44h6",
    ammo: "M12 54V28q0-10 5-16 5 6 5 16v26zM12 32h10M12 49h10M28 54V28q0-10 5-16 5 6 5 16v26zM28 32h10M28 49h10M44 54V28q0-10 5-16 5 6 5 16v26zM44 32h10M44 49h10",
    fuel: "M14 24l8-9h22l8 9v32H14zM26 15v-5h16v5M20 29l24 22M44 29L20 51",
    bunks: "M8 8v50M56 8v50M8 22h48M8 28h48M8 46h48M8 52h48M12 22q0-7 7-7h6v7M12 46q0-7 7-7h6v7M34 28v18M40 28v18M34 34h6M34 40h6",
    kitchen: "M12 30h40l-4 22H16zM8 30h48M22 30q0-9 10-9t10 9M32 21v-4M20 14q-4-4 0-8M32 12q-4-4 0-8M44 14q-4-4 0-8M10 58h44",
    garden: "M6 54q12-6 26 0 12-6 26 0M14 52V38M14 44q-8 0-8-8 8 0 8 8M14 42q8 0 8-8-8 0-8 8M32 51V30M32 40q-9 0-9-9 9 0 9 9M32 36q9 0 9-9-9 0-9 9M50 52V38M50 45q-8 0-8-8 8 0 8 8M50 43q8 0 8-8-8 0-8 8",
    infirmary: "M6 26v30M6 46h52v10M6 38h52v8M10 38q0-7 7-7h6v7M36 8h14v14H36zM43 11v8M39 15h8",
    workshop: "M6 36h52v7H6zM12 43v15M52 43v15M16 36l14-20M27 12l9 6-3 5-10-6zM42 36V22M38 22q0-8 8-8M46 14v8M38 22h8",
    storage: "M8 18h48v38H8zM8 30h48M8 44h48M20 18v38M44 18v38M4 18L14 8h36l10 10",
    watch: "M18 28L10 60M46 28l8 32M14 44h36M18 28l32 16M46 28L14 44M12 28h40V16H12zM8 16L32 5l24 11",
    radio: "M8 34h36v24H8zM14 40h12v10H14zM33 42h.5M38 42h.5M33 50h6M40 34L54 8M54 8q6 2 6 9M50 13q4 1 5 7",
  };
  const el = (t, c, txt) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (txt !== undefined) e.textContent = txt;
    return e;
  };
  // lê um menu original sem abri-lo
  function ler(f) {
    const oa = openActions;
    let L = [];
    openActions = (t, A) => {
      openActions = oa;
      L = A;
    };
    try {
      f();
    } finally {
      openActions = oa;
    }
    return L;
  }
  function fazer(fn, fica = true) {
    rola = $("act-list").querySelector?.(".pag62")?.scrollTop || 0;
    closeActions();
    fn();
    renderHotbar();
    if (fica && running && !actOpen && !invOpen && !tradeWith && !buildMode && BASE) baseMenu();
  }
  function botao(txt, fn, c = "", fica = true) {
    const b = el("button", c, txt);
    b.disabled = !fn;
    if (fn) b.onclick = () => fazer(fn, fica);
    return b;
  }
  const medida = (v, c) => {
    const m = el("i", "med62" + (c ? " " + c : ""));
    m.style.setProperty("--v", Math.max(0, Math.min(1, v)) * 100 + "%");
    return m;
  };
  const linha = (a, b, c) => {
    const d = el("div", "lin62" + (c ? " " + c : ""));
    d.append(el("span", "", a), el("b", "", b));
    return d;
  };
  const CONHECIDAS = [/^Morale \d/, /^Food \d/, /^Defense \d/, /^⚔/, /^Facilities/, /^Your people/, /^Last reports/, /^Close$/, /^Take supplies/, /^Deposit supplies/, /^Move the base/];
  function geral(L, E, D) {
    const m = members(),
      aqui = m.filter((n) => !crewOf(n).away),
      come = dailyNeed(),
      dias = come ? Math.floor(BASE.res.food / come) : null;
    const h = el("div", "hum62");
    h.append(el("small", "", "How we are holding up"), el("strong", "", moraleWord(BASE.morale)), medida(BASE.morale / 100, BASE.morale < 40 ? "ruim" : ""));
    E.append(h, linha("People here", `${aqui.length}${m.length > aqui.length ? `, and ${m.length - aqui.length} out` : ""}`), linha("Beds", `${bedCount()}${aqui.length > bedCount() ? `, ${aqui.length - bedCount()} on the floor` : ""}`, aqui.length > bedCount() ? "mal" : ""), linha("Food eaten each day", String(come)), linha("Food lasts", dias === null ? "no one to feed" : dias > 60 ? "more than two months" : dias === 1 ? "one day" : `${dias} days`, dias !== null && dias < 3 ? "mal" : ""), linha("Defence", String(Math.round(baseDefense()))), linha("Eyes on us", (BASE.threat || 0) > 60 ? "someone is watching" : (BASE.threat || 0) > 25 ? "we have been noticed" : "nobody knows this place", (BASE.threat || 0) > 60 ? "mal" : ""));
    D.append(el("h4", "", "To do"));
    const perto = nearBase(),
      acha = (r) => L.find((v) => r.test(v[0]));
    if (!perto) D.append(el("p", "nota62", acha(/^You're \d/)?.[0] || ""));
    const dep = acha(/^Deposit supplies/);
    if (dep) D.append(botao(dep[0], dep[1], "forte"));
    if (acha(/^Take supplies/)) D.append(botao("Take supplies…", () => { aba = "estoque"; }));
    for (const v of L) if (!CONHECIDAS.some((r) => r.test(v[0])) && !/^You're \d/.test(v[0])) D.append(v[1] ? botao(v[0], v[1]) : el("p", "nota62", v[0]));
    const mv = acha(/^Move the base/);
    if (mv) {
      const b = el("button", "fraco", mv[0]);
      let certo = false;
      b.onclick = () => {
        if (certo) return fazer(mv[1]);
        certo = true;
        b.textContent = "Move everything to where I'm standing?";
      };
      D.append(b);
    }
  }
  const DE = [[/2 food|1 food/, "food"], [/meds?\)/, "meds"], [/materials\)/, "mats"], [/ammo\)/, "ammo"], [/fuel\)/, "fuel"]];
  function estoque(L, E, D) {
    const perto = nearBase(),
      W = perto ? ler(retirarOriginal) : [],
      come = dailyNeed();
    Object.keys(RES).forEach((k, i) => {
      const c = el("section", "prat62"),
        v = Math.floor(BASE.res[k]),
        cap = capOf(k);
      c.innerHTML = S(TRACO[k]);
      const t = el("div", "", "");
      t.append(el("h4", "", RES[k]), linha(`${v} of ${cap}`, k === "food" && come ? `${Math.floor(v / come)} days` : v >= cap ? "full" : ""), medida(v / cap, v / cap < 0.12 ? "ruim" : ""));
      const f = el("div", "tira62");
      for (const w of W) if (w[1] && (DE.find((r) => r[0].test(w[0])) || [])[1] === k) f.append(botao(w[0], w[1]));
      t.append(f);
      c.append(t);
      (i < 3 ? E : D).append(c);
    });
    const dep = L.find((v) => /^Deposit supplies/.test(v[0]));
    if (dep) D.append(botao(dep[0], dep[1], "forte"));
    else D.append(el("p", "nota62", "You have to be at the base to put things in or take them out."));
  }
  function gente(L, E, D) {
    const m = members();
    if (!m.length) E.append(el("p", "nota62", "Nobody yet. Talk to survivors you meet on the road, and share what you have."));
    m.forEach((n, i) => {
      const c = crewOf(n),
        s = el("section", "ficha62" + (c.away ? " fora" : "")),
        foto = el("div", "foto62"),
        t = el("div");
      try {
        window.portrait25?.(n, foto);
      } catch (e) {}
      const par = typeof FAM !== "undefined" && FAM?.par === n.id;
      t.append(el("h4", "", n.name + (par ? (n.look.sex === "f" ? ", your wife" : ", your husband") : "")), el("p", "hab62", c.skills.join(" and ")), medida(n.hp / n.max, n.hp < n.max * 0.4 ? "ruim" : ""));
      if (c.away) t.append(el("p", "nota62", "Out scavenging. Back in the morning."));
      else {
        const f = el("div", "tira62 of62");
        for (const v of ler(() => jobMenu(n)).slice(1, -1)) {
          const nome = v[0].replace(/ —.*| ✓|★/g, "").replace(/\s*\(needs.*/, "").trim(),
            b = botao(nome + (v[0].includes("★") ? " ★" : ""), v[1], v[0].includes("✓") ? "on" : "");
          b.title = v[0].replace(" ✓", "");
          f.append(b);
        }
        t.append(f);
        if (Math.hypot(n.x - player.x, n.y - player.y) < 8 * T) t.append(botao("Open their bag", () => openCrewInv(n), "fraco", false));
      }
      s.append(foto, t);
      (i % 2 ? D : E).append(s);
    });
    if (typeof FAM !== "undefined" && FAM?.filhos?.length) {
      D.append(el("h4", "", "Our children"));
      for (const f of FAM.filhos) D.append(linha(f.nome, `${familia61.idade(f)} years old`));
    }
    (m.length % 2 ? D : E).append(el("p", "nota62", `${m.length} ${m.length === 1 ? "person" : "people"}, ${bedCount()} beds. ★ marks what each one is good at.`));
  }
  function obra(L, E, D) {
    const F = ler(facOriginal),
      K = Object.keys(BASE.fac),
      pl = el("div", "planta62");
    E.append(el("h4", "", "Plan of the base"));
    for (let i = 0; i < FAC_SLOTS; i++) {
      const k = K[i],
        q = el("div", k ? "feito" : "");
      if (k) {
        q.innerHTML = S(TRACO[k]);
        q.append(el("b", "", FACS[k].name), el("small", "", BASE.fac[k] >= 2 ? "level 2" : "level 1"));
      } else q.append(el("small", "", "empty plot"));
      pl.append(q);
    }
    E.append(pl, linha("Materials in store", String(Math.floor(BASE.res.mats))), linha("Plots used", `${K.length} of ${FAC_SLOTS}`));
    for (const [k, f] of Object.entries(FACS)) {
      const v = F.find((r) => new RegExp(`(^|Build |Upgrade )${f.name}( |$)`).test(r[0])),
        lv = BASE.fac[k] || 0,
        s = el("section", "obra62");
      s.innerHTML = S(TRACO[k]);
      const t = el("div");
      t.append(el("h4", "", f.name), el("p", "", f.desc));
      s.append(t);
      if (lv >= 2) s.append(el("em", "", "done"));
      else {
        const c = facCost(k, lv),
          b = botao(`${lv ? "Upgrade" : "Build"}, ${c}`, v?.[1] && BASE.res.mats >= c ? v[1] : null);
        b.title = v?.[1] ? `${c} materials` : "No free plot";
        s.append(b);
      }
      D.append(s);
    }
  }
  const NOMES = { wall: "Walls", window: "Windows", fence: "Fences", barricade: "Barricades", sandbags: "Sandbags", wire: "Barbed wire", spikes: "Spike boards", cans: "Tin can lines", floodlight: "Floodlights" };
  function defesa(L, E, D) {
    const r = defesas62.resumo(),
      g = members().filter((n) => !n.dead && !crewOf(n).away && crewOf(n).job === "guard").length;
    E.append(el("h4", "", "What stands between us and them"));
    for (const k in NOMES) if (r.q[k]) {
      const d = linha(NOMES[k], k === "floodlight" ? `${r.q[k]}, ${r.acesos} lit` : String(r.q[k])),
        c = el("canvas");
      c.width = 16;
      c.height = 28;
      try {
        window.preview22?.(c.getContext("2d"), BUILD.find((p) => p.id === k), 0, 12);
      } catch (e) {}
      d.prepend(c);
      E.append(d);
    }
    if (!Object.keys(r.q).length) E.append(el("p", "nota62", "Nothing yet. Anyone can walk in."));
    E.append(linha("Guards on duty", String(g), g ? "" : "mal"), linha("Defence", String(Math.round(baseDefense()))));
    D.append(el("h4", "", "Upkeep"));
    D.append(el("p", "nota62", r.ruins ? `${r.ruins} ${r.ruins === 1 ? "piece is" : "pieces are"} damaged. Mending all of it takes ${r.custo} materials.` : "Everything is standing."));
    if (r.ruins) D.append(botao(`Repair everything, ${r.custo} materials`, BASE.res.mats >= 1 && nearBase() ? () => {
      const v = defesas62.consertar();
      toast(`${v.n} ${v.n === 1 ? "piece" : "pieces"} mended for ${v.gasto} materials.`);
    } : null, "forte"));
    if (nearBase()) D.append(botao("Build defences here", () => {
      buildCat = "Defense";
      buildSel = BUILD.findIndex((p) => p.cat === "Defense");
      if (!buildMode) toggleBuild(true);
      else renderHotbar();
    }, "", false));
    const u = el("ul", "dica62");
    for (const t of ["Wire slows and cuts. Put it where your guards can shoot.", "Barricades hold until they break. Leave one weak spot, and wait there.", "Next to sandbags you fire over the top. Shots coming in stop there.", "Cans warn you at night. A lit floodlight helps your guards aim.", "A mechanic mends a little every morning."]) u.append(el("li", "", t));
    D.append(u);
  }
  function diario(L, E, D) {
    E.append(el("h4", "", "What happened"));
    if (!BASE.log.length) E.append(el("p", "nota62", "Blank pages. The first report comes in the morning."));
    for (const l of BASE.log.slice(-9).reverse()) {
      const m = /^(Day \d+)[:—\s-]*(.*)$/s.exec(l),
        p = el("p", "dia62");
      if (m) p.append(el("b", "", m[1]), " " + m[2].replace(/^— ?/, ""));
      else p.textContent = l;
      E.append(p);
    }
    D.append(el("h4", "", "Faces I remember"));
    const G = typeof encontros62 !== "undefined" ? encontros62.lembrados() : [],
      T_ = { ajudou: "I helped them.", roubou: "I took what they had.", abandonou: "I walked away.", perdoou: "They stole from me. I let them go." };
    if (!G.length) D.append(el("p", "nota62", "Nobody yet."));
    for (const g of G) D.append(linha(`${g.nome}, day ${g.dia}`, T_[g.feito] || "", ["roubou", "abandonou"].includes(g.feito) ? "mal" : ""));
  }
  const PAG = { geral, estoque, gente, obra, defesa, diario };
  function desenhar(titulo, L) {
    const cx = $("act-list"),
      pn = $("act-panel");
    if (!cx?.querySelector || !pn.classList) return;
    aberto = true;
    pn.classList.add("livro62");
    $("act-title").textContent = titulo.replace("🏠 ", "");
    const nav = el("nav", "abas62"),
      pag = el("div", "pag62"),
      E = el("div", "folha62"),
      D = el("div", "folha62");
    for (const [k, n] of ABAS) {
      const b = el("button", k === aba ? "on" : "", n);
      b.setAttribute("aria-pressed", String(k === aba));
      b.onclick = () => {
        aba = k;
        rola = 0;
        baseMenu();
        [...$("act-list").querySelectorAll(".abas62 button")].find((v) => v.textContent === n)?.focus();
      };
      nav.append(b);
    }
    const A = BASE.attack;
    if (SIEGE) E.append(el("p", "verm62", `Under attack. ${SIEGE.list.filter((e) => !e.loot).length} attackers left.`));
    else if (A && BASE.fac.watch && A.warned) E.append(el("p", "verm62", `${attackWho(A)[0].toUpperCase() + attackWho(A).slice(1)} is coming from the ${dirWord(A.dir)}.`));
    PAG[aba](L, E, D);
    pag.append(E, D);
    cx.replaceChildren(nav, pag);
    pag.scrollTop = rola;
    rola = 0;
  }
  function fechar() {
    if (!aberto) return;
    aberto = false;
    $("act-panel").classList.remove("livro62");
  }
  const _abre = openActions;
  openActions = function (t, A) {
    fechar();
    return _abre(t, A);
  };
  const _fecha = closeActions;
  closeActions = function () {
    fechar();
    return _fecha();
  };
  const _menu = baseMenu,
    retirarOriginal = withdrawMenu,
    facOriginal = facMenu,
    pessoasOriginal = peopleMenu;
  baseMenu = function () {
    if (!running || !BASE || (typeof LEG !== "undefined" && LEG.casa)) return _menu();
    const oa = openActions;
    let L = null,
      t = "";
    openActions = function (a, b) {
      openActions = oa;
      t = a;
      L = b;
      oa(a, b);
    };
    try {
      _menu();
    } finally {
      openActions = oa;
    }
    if (L) desenhar(t, L);
  };
  const levar = (f, k) => function () {
    f();
    if (!BASE || (typeof LEG !== "undefined" && LEG.casa)) return;
    aba = k;
    desenhar(FAC.own ? `${FAC.member} HQ` : "Base", ler(_menu));
  };
  withdrawMenu = levar(retirarOriginal, "estoque");
  facMenu = levar(facOriginal, "obra");
  peopleMenu = levar(pessoasOriginal, "gente");
  // abrir pelo botão começa sempre na primeira página
  document.getElementById("btn-base")?.addEventListener("pointerdown", () => {
    if (!actOpen) aba = "geral";
  }, true);
  addEventListener("keydown", (e) => {
    if (!aberto || !actOpen || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    const i = ABAS.findIndex((v) => v[0] === aba) + (e.key === "ArrowRight" ? 1 : -1);
    if (!ABAS[i]) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    aba = ABAS[i][0];
    baseMenu();
  }, true);
  return { get aberto() { return aberto; }, get aba() { return aba; }, set aba(v) { aba = v; }, ler };
})();
