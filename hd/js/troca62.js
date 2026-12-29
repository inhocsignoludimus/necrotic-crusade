"use strict";
// Cedar 62 · Balcão de troca: quem vende de um lado, sua mochila do outro, e a conta escrita à mão no meio.
// Preços, limites e estoque continuam no renderTrade original.
const troca62 = (() => {
  const $ = (id) => document.getElementById(id),
    TIPOS = ["Everything", "Food", "Medicine", "Weapons", "Materials", "Valuables", "Other"];
  let tipo = "Everything",
    conta = [],
    fala = "";
  function classe(id) {
    if (WEAPONS[id] || /ammo|shells|bolts|scope|vest|helmet|plate/.test(id)) return "Weapons";
    if (DEPOSIT.food[id] || /berries|mre|meat|fish|rabbit|soda|water|coffee|bottle/.test(id)) return "Food";
    if (DEPOSIT.meds[id] || /serum|iodine|kit$/.test(id) && !/repair/.test(id)) return "Medicine";
    if (DEPOSIT.mats[id] || /gascan|batteries|repair_kit|codelock|matches/.test(id)) return "Materials";
    if (ITEMS[id].value) return "Valuables";
    return "Other";
  }
  const dizer = (L) => (fala = rpick(L));
  function anotar(id, valor) {
    if (!valor) return;
    const u = conta.find((c) => c.id === id && Math.sign(c.v) === Math.sign(valor));
    if (u) {
      u.q++;
      u.v += valor;
    } else conta.push({ id, q: 1, v: valor });
    dizer(valor < 0
      ? ['"Good choice."', '"Take care of it."', '"That one kept me alive, once."', '"Cash first. Thank you."']
      : ['"I can find someone for that."', '"Fair enough."', '"Not much, but it\'s money."', '"Where did you get this? Never mind."']);
  }
  function nota() {
    const cx = $("nota62");
    if (!cx) return;
    cx.replaceChildren();
    const h = document.createElement("h4");
    h.textContent = `Day ${day}`;
    cx.append(h);
    for (const c of conta.slice(-9)) {
      const d = document.createElement("div");
      d.innerHTML = "<span></span><b></b>";
      d.firstChild.textContent = `${ITEMS[c.id].name}${c.q > 1 ? ` ×${c.q}` : ""}`;
      d.lastChild.textContent = `${c.v < 0 ? "−" : "+"}$${Math.abs(c.v)}`;
      cx.append(d);
    }
    const t = conta.reduce((s, c) => s + c.v, 0),
      f = document.createElement("footer");
    f.textContent = !conta.length ? "Nothing on the bill yet." : t < 0 ? `You paid $${-t}` : t > 0 ? `You earned $${t}` : "Even.";
    cx.append(f);
  }
  function montar() {
    const pn = $("trade-panel"),
      cols = pn.querySelector?.(".inv-cols");
    if (!cols?.insertBefore || $("nota62")) return;
    const f = document.createElement("div");
    f.id = "vend62";
    f.innerHTML = '<div id="foto62"></div><p></p>';
    const n = document.createElement("aside");
    n.id = "nota62";
    const k = document.createElement("nav");
    k.id = "tipos62";
    for (const t of TIPOS) {
      const b = document.createElement("button");
      b.textContent = t;
      b.onclick = () => {
        tipo = t;
        renderTrade();
      };
      k.append(b);
    }
    cols.parentNode.insertBefore(f, cols);
    cols.parentNode.insertBefore(k, cols);
    cols.insertBefore(n, cols.children[1]);
    pn.classList.add("balcao62");
  }
  const _abre = openTrade;
  openTrade = function (n) {
    conta = [];
    tipo = "Everything";
    dizer(['"Look all you want. Touching costs."', '"Cash, or something worth cash."', '"Tell me what the roads are like, and I\'ll tell you what I have."', '"Take your time. Nobody\'s in a hurry any more."']);
    _abre(n);
  };
  const _desenha = renderTrade;
  renderTrade = function () {
    _desenha();
    const pn = $("trade-panel"),
      buy = $("trade-buy"),
      sell = $("trade-sell");
    if (!tradeWith || !pn.querySelector || !buy.insertBefore) return;
    montar();
    const foto = $("foto62"),
      cara = pn.querySelector(".ghead canvas");
    if (!foto) return;
    if (cara) foto.replaceChildren(cara);
    $("vend62").querySelector("p").textContent = fala;
    $("trade-cash").textContent = `$${countItem("cash")} in your pocket`;
    buy.previousElementSibling.firstChild.textContent = "On the counter";
    sell.previousElementSibling.firstChild.textContent = "In your bag";
    for (const b of $("tipos62").children) b.classList.toggle("on", b.textContent === tipo);
    for (const cx of [buy, sell]) {
      let vis = 0;
      for (const r of [...cx.children]) {
        const id = r.dataset?.item;
        if (!id) continue;
        const mostra = tipo === "Everything" || classe(id) === tipo;
        r.style.display = mostra ? "" : "none";
        vis += mostra;
        const b = r.lastChild,
          f = b.onclick;
        b.onclick = () => {
          const a = countItem("cash");
          f();
          anotar(id, countItem("cash") - a);
          renderTrade();
        };
        const tem = cx === buy ? tradeWith.stock.find((s) => s.id === id)?.qty : countItem(id);
        if (tem >= 5) {
          const m = document.createElement("button");
          m.textContent = "×5";
          m.className = "cinco62";
          m.disabled = b.disabled;
          m.title = `${b.textContent} five`;
          m.onclick = () => {
            for (let i = 0; i < 5; i++) {
              const l = [...cx.children].find((v) => v.dataset?.item === id)?.lastChild;
              if (!l || l.disabled) break;
              l.onclick();
            }
          };
          r.insertBefore(m, b);
        }
      }
      if (!vis && cx.querySelector(".trow")) {
        const p = document.createElement("p");
        p.className = "vazio62";
        p.textContent = "Nothing of that kind.";
        cx.append(p);
      }
    }
    nota();
  };
  return { classe, get conta() { return conta; } };
})();
