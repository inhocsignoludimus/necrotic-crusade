"use strict";
window.captions32=(()=>{
 const lines={
  "alex_offer": [
    "Alex Machado",
    "I signed for a truckload of food the morning the sky went white. The truck never came. Three families are still waiting at the loading dock.",
    "Na manhã em que o céu ficou branco, assinei o recebimento de um caminhão de comida. Ele nunca chegou. Três famílias ainda esperam na doca.",
    8.85
  ],
  "alex_end": [
    "Alex Machado",
    "That covers supper. I'll cross their names off the manifest myself.",
    "Isso garante o jantar. Eu mesmo vou riscar os nomes deles da lista.",
    3.77
  ],
  "marcelo_offer": [
    "Marcelo Becker",
    "The roof above the shelter's nursery is sagging. I can brace it with four planks. My crew is already up there, holding it by hand.",
    "O teto do berçário do abrigo está cedendo. Com quatro tábuas, consigo escorá-lo. Minha equipe está lá em cima, segurando tudo com as mãos.",
    6.51
  ],
  "marcelo_end": [
    "Marcelo Becker",
    "Straight grain. Good. Tell the families they can stay another night.",
    "Veios retos. Ótimo. Avise às famílias que podem passar mais uma noite aqui.",
    3.04
  ],
  "beto_offer": [
    "Beto Mendes",
    "Two officers brought a little boy back across the bridge. They cut their hands getting him out of a car. We're out of clean dressings.",
    "Dois policiais trouxeram um garotinho de volta pela ponte. Cortaram as mãos ao tirá-lo de um carro. Acabaram os curativos limpos.",
    7.38
  ],
  "beto_end": [
    "Beto Mendes",
    "I'll take these to the patrol room. You should've seen that boy when he spotted his dad.",
    "Vou levar isso à sala da patrulha. Você precisava ver a cara daquele menino quando viu o pai.",
    4.53
  ],
  "merchant": [
    "Trader|Comerciante",
    "Cash still talks — for now. Let's deal.",
    "Dinheiro ainda manda, por enquanto. Vamos negociar.",
    3.92
  ],
  "survivor": [
    "Survivor|Sobrevivente",
    "I can't do this alone much longer.",
    "Não vou aguentar muito mais tempo por conta própria.",
    2.02
  ],
  "loner": [
    "Traveler|Viajante",
    "Keep walking, friend. I don't want trouble.",
    "Siga em frente, amigo. Não quero confusão.",
    2.89
  ],
  "radio_go": [
    "Radio · Patrol|Rádio · Patrulha",
    "Base, this is patrol. We're moving out. Over.",
    "Base, aqui é a patrulha. Estamos de saída. Câmbio.",
    3.04
  ],
  "radio_win": [
    "Radio · Base|Rádio · Base",
    "Patrol, we copy. Area secure. Come on home.",
    "Patrulha, recebido. Área segura. Podem voltar pra casa.",
    3.48
  ],
  "radio_loss": [
    "Radio · Base|Rádio · Base",
    "Patrol, come in. Anybody still out there?",
    "Patrulha, responda. Ainda tem alguém aí?",
    2.52
  ],
  "help": [
    "Shout|Grito",
    "Help! Somebody, please!",
    "Socorro! Alguém, por favor!",
    2.09
  ]
};
 const box=document.createElement("aside");
 box.id="caption32";box.hidden=true;box.setAttribute("role","status");
 box.setAttribute("aria-live","polite");document.body.append(box);
 let timer,active;
 function clear(onlyTalk=false){
   if(onlyTalk&&!active?.talk)return;
   clearTimeout(timer);active=null;box.hidden=true;box.replaceChildren();
   const preview=document.getElementById("preview32");
   if(preview)preview.replaceChildren();
   document.getElementById("talk32")?.remove();
 }
 function show(key,talk,pan=0){
   clear();
   const line=lines[key],lang=OPTS.captions32??"en";
   if(!line||lang==="off")return;
   const pt=lang==="pt",names=line[0].split("|");
   const who=document.createElement("strong"),words=document.createElement("span");
   who.textContent=names[pt?1:0]||names[0];
   if(key==="help"&&Math.abs(pan)>.18)who.textContent+=pan<0?"  ◀":"  ▶";
   words.textContent=line[pt?2:1];
   let target=document.getElementById("preview32");
   const list=document.getElementById("act-list");
   if(!target&&talk&&list&&typeof actOpen!=="undefined"&&actOpen){
     if(!pt)return;
     target=document.createElement("div");target.id="talk32";list.before(target);
   }
   target=target||box;
   target.lang=pt?"pt-BR":"en";target.replaceChildren(who,words);target.hidden=false;
   active={key,talk,pan};
   timer=setTimeout(()=>clear(),Math.max(line[3]*1000+300,words.textContent.length*61,2700));
 }
 return {show,clear,refresh(){if(active)show(active.key,active.talk,active.pan)}};
})();
