// =====================================================================
// NECROTIC CRUSADE HD · 01 — identidade medieval sobre o motor do After Light HD.
// Nomes e textos das origens, prólogos e títulos. Os ids internos ficam
// iguais (engineer, police...) para não mexer nos sistemas que leem bônus.
// =====================================================================
(() => {
  const P = PROFESSIONS;
  const set = (id, name, desc) => { if (P[id]) { P[id].name = name; P[id].desc = desc; P[id].soon = false; } };
  set("engineer", "Carpenter", "Cheaper builds; salvages faster and gets more back. Starts with timber and nails");
  set("medic", "Friar", "Heals better with herbs and bandages, and uses fewer of them");
  set("police", "Man-at-arms", "Starts armed. Steadier aim and quicker with bow and crossbow");
  set("athlete", "Messenger", "Runs faster, with more stamina and strength");
  set("lawyer", "Merchant", "Better words in parley and better prices at every market");
  set("scavenger", "Forager", "Finds more and better spoils, and searches faster");
})();

window.NC_TITLE = { name: "Necrotic<br>Crusade", sub: "CRUCIATA MORTUORUM", doc: "Necrotic Crusade · Cruciata Mortuorum", build: "HD 01" };
window.NC_SCEN = { clean: "Year of Ashes", tda: "Cruciata Mortuorum" };

// Prólogos (EN e PT). "clean" = só gente; "tda" = os mortos se levantam.
window.NC_STORY = {
  clean: {
    en: [
      "Anno Domini 1190. The crusade came home broken. Of every ten men who marched to Outremer, three returned.",
      "Then came the drought, and after it the hunger. Granaries were emptied, lords shut their gates, and the roads filled with the desperate.",
      "Bandits took the old forts. Mercenary bands sell their swords to whoever pays in bread. In the villages, people bar their doors and decide whom to trust.",
      "There are no monsters here. Only people remain. You are one of them.",
    ],
    pt: [
      "Ano do Senhor de 1190. A cruzada voltou quebrada. De cada dez homens que marcharam para o Ultramar, três regressaram.",
      "Depois veio a seca, e com ela a fome. Os celeiros se esvaziaram, os senhores fecharam os portões e as estradas se encheram de desesperados.",
      "Bandidos tomaram os fortes antigos. Bandos de mercenários vendem a espada a quem paga em pão. Nas aldeias, o povo tranca as portas e decide em quem confiar.",
      "Aqui não há monstros. Só restam pessoas. Você é uma delas.",
    ],
  },
  tda: {
    en: [
      "Anno Domini 1190. The crusade came home broken, and it did not come home alone.",
      "In the chapel of Valmorto, a heretic order read the Cruciata Mortuorum, the rite of the dead crusade. The bells rang by themselves until dawn.",
      "The fever spread like a plague. First the chills, then the bites. Some of those who died rose again, and walked toward the living.",
      "The town of Valmorto fell in a single night. The Burgo of Santa Cruz still holds its walls. Its captain calls for anyone who can hold a sword.",
      "You wake in a cottage at the Aldeia do Lago, far from the walls of the Burgo. The chapel bell is silent. Somewhere in the yard, something drags its feet.",
    ],
    pt: [
      "Ano do Senhor de 1190. A cruzada voltou quebrada, e não voltou sozinha.",
      "Na capela de Valmorto, uma ordem herege leu a Cruciata Mortuorum, o rito da cruzada morta. Os sinos tocaram sozinhos até o amanhecer.",
      "A febre se espalhou como peste. Primeiro os calafrios, depois as mordidas. Alguns dos que morreram se levantaram e foram atrás dos vivos.",
      "A cidade de Valmorto caiu numa única noite. O Burgo de Santa Cruz ainda segura as muralhas. O capitão chama todos os que puderem empunhar uma espada.",
      "Você acorda numa casa da Aldeia do Lago, longe dos muros do Burgo. O sino da capela está mudo. Em algum lugar do terreiro, algo arrasta os pés.",
    ],
  },
};
