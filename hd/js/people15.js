(()=>{
const jobs=[
 {id:7800902,name:"Alex Machado",site:16,place:"Island Freight",role:"Warehouse owner",title:"The last manifest",item:"beans",qty:3,pay:45,
 line:"I signed for a truckload of food the morning the sky went white. The truck never came. Three families are still waiting at the loading dock.",
 end:"That covers supper. I'll cross their names off the manifest myself."},
 {id:7800903,name:"Marcelo Becker",site:69,place:"Becker Construction",role:"Builder",title:"Before the next rain",item:"planks",qty:4,pay:60,
 line:"The roof above the shelter's nursery is sagging. I can brace it with four planks. My crew is already up there, holding it by hand.",
 end:"Straight grain. Good. Tell the families they can stay another night."},
 {id:7800901,name:"Beto Mendes",role:"KPD Chief",title:"The night patrol",item:"bandage",qty:2,pay:40,
 line:"Two officers brought a little boy back across the bridge. They cut their hands getting him out of a car. We're out of clean dressings.",
 end:"I'll take these to the patrol room. You should've seen that boy when he spotted his dad."}
];
const world=buildWorld,save=serialize,load=applySave,speak=talkTo,draw=drawNPC;
let state={};
let step=0;
const arc=[
 [0,"A missing driver","The driver on my manifest is my sister, June. Her truck never made it here. Marcelo's crew saw it near the bridge. Will you take him this delivery slip?","Take the slip"],
 [1,"The blue truck","That's June's signature. We found her truck empty, but she left a message in chalk on the cab. ‘Walking the children to KPD.’ Give Beto the plate number, WB 42.","Copy the plate number"],
 [2,"The intake book","WB 42. Here it is. June signed in with six kids. She stayed to help in the shelter. Take this page to Alex. He'll recognize the handwriting.","Take the signed page"],
 [0,"Proof of life","She always draws that little star beside her name. I thought I'd never see it again. Take this for the road. I'll keep her place at the table.","Give Alex the page · $90"]
];
const target=()=>step<4?jobs[arc[step][0]]:null;
const person=j=>npcs.find(n=>n.id===j.id);
// Each post retains its mission ID. A new person gets fresh combat state.
let posts={},clock15=0;
const roster=[["Luis Torres","Noah Ward","Peter Alvarez"],["Rafael Costa","James Miller","Otis Cruz"],["Daniel Reed","Alan Shaw","Sam Hayes"]];
const postName=j=>person(j)?.name||j.name;
function identify(n,j,gen){
 const k=jobs.indexOf(j),rr=mulberry32(j.id+gen*127);
 n.name=roster[k][(gen-1)%3]+(gen>3?" "+Math.ceil(gen/3):"");
 n.look={...randomLookR("m",rr),jacket:["#426057","#aa6937","#304867"][k],jacketD:["#233a30","#70432a","#162a42"][k]};
 n.successor15=gen;
 if(k===2)n.pd09="KPD";
 for(const m of markers)if(m.cedar12===j.id)m.label=n.name
}
function succession(){
 for(const j of jobs){
  const n=person(j);if(!n?.dead)continue;
  const rec=posts[j.id]??={gen:n.successor15||0};
  rec.since??=day;
  if(day<=rec.since||Math.hypot(player.x-n.hx,player.y-n.hy)<40*T)continue;
  const b=buildings[n.home];if(!b)continue;
  let pos=null;
  for(let y=b.y+1;y<b.y+b.h-2;y++)for(let x=b.x+1;x<b.x+b.w-1;x++){
   const px=x*T+8,py=y*T+12,d=Math.hypot(px-n.hx,py-n.hy);
   if((!pos||d<pos.d)&&clear(b,x,y)&&clear(b,x,y+1)&&boxFree(px,py)&&boxFree(px,py+T))pos={px,py,d}
  }
  if(!pos)continue;
  const next=guardNPC(j.id,"delegate",pos.px,pos.py,mulberry32(j.id+rec.gen+1),{weapon:"pistol",gear:{head:null,body:j.site?null:"vest_light"}});
  next.home=n.home;next.t=Infinity;rec.gen++;delete rec.since;
  identify(next,j,rec.gen);npcs[npcs.indexOf(n)]=next;
  for(const m of markers)if(m.cedar12===j.id){m.x=next.hx;m.y=next.hy}
  toast(next.name+" has taken over at "+site(j)+".")
 }
}
const update15=updateNPCs;
updateNPCs=function(dt){update15(dt);clock15+=dt;if(clock15>=.5){clock15=0;succession()}};
function story15(i){
 if(!jobs.some(j=>person(j)?.successor15||person(j)?.dead))return arc[i][2];
 return [
 "Alex's manifest lists his sister June as the driver. Take a copy to Becker Construction. Their crew was on the bridge.",
 "A note in the site log says June walked the children to KPD. Ask the desk about truck WB 42.",
 "June signed in with six children. Take this page to Island Freight so the warehouse can close the search.",
 "June drew a star by her name. That's how the dock crew knows it's hers. We can finally stop searching."
 ][i]
}

const trust=j=>state[j.id]!==2?"Stranger":arc.slice(0,step).some(a=>jobs[a[0]]===j)?"Trusted":"Known";
const site=j=>j.site?j.place+" · Westbrook":"KPD Headquarters · Kingsbridge";
const pin=j=>{
 markers=markers.filter(m=>!m.cedar12);
 if(j){const n=person(j);markers.push({x:n.hx,y:n.hy,home:false,cedar12:j.id,label:postName(j)})}
};
function journal(){
 const t=target(),rows=[[t?"PAPER TRAIL   /   "+(step+1)+" of 4   ·   "+arc[step][1]:"PAPER TRAIL   /   Complete   ·   $90 paid",null],
 [t?(person(t)?.dead?"Post vacant. Return tomorrow after moving 40 tiles away.":(state[t.id]===2?"Talk to ":"Help ")+postName(t)+" at "+site(t)+"."):"June reached Kingsbridge with all six children. Her letter reached the warehouse.",null]];
 for(const j of jobs){
  const n=person(j),done=state[j.id]===2,marked=markers.some(m=>m.cedar12===j.id);
  rows.push([postName(j)+"   /   "+trust(j)+"   ·   "+site(j),null],
  [j.title+"   ·   "+(done?"Complete":(state[j.id]?"Active":"Available")+"   ·   "+ITEMS[j.item].name+" "+countItem(j.item)+"/"+j.qty+"   ·   $"+j.pay),null]);
  if(n&&!n.dead)rows.push([(marked?"Remove pin":"Pin on map")+"   ·   "+postName(j),()=>{pin(marked?null:j);journal()}]);
  else rows.push(["Vacant until the next day and 40 tiles away",null]);
 }
 rows.push(["Close",()=>{}]);openActions("Field journal   /   J",rows);
 const l=document.querySelector("#act-list");l.classList.add("field12");
 const entries=[...l.children];
 const intro=document.createElement("header");intro.append(entries[0],entries[1]);l.prepend(intro);
 jobs.forEach((j,i)=>{
  const n=person(j),card=document.createElement("section"),b=entries[4+i*3];
  const copy=document.createElement("div"),name=document.createElement("strong");
  name.textContent=postName(j);copy.append(name);
  const info=entries[2+i*3];info.textContent=trust(j)+"   ·   "+site(j);copy.append(info,entries[3+i*3]);
  const count=Math.min(countItem(j.item),j.qty);
  const meter=document.createElement('progress');meter.max=j.qty;meter.value=state[j.id]===2?j.qty:count;copy.append(meter);
  if(n)portrait(n,card);
  if(b.tagName==='BUTTON')b.textContent=b.textContent.split('·')[0].trim();
  card.append(copy,b);l.insertBefore(card,entries.at(-1))
 });
 document.querySelector("#act-panel .gpanel-inner")?.scrollTo(0,0)
}
const style=document.createElement("style");
style.textContent='#act-list.field12 .info{color:#d3c7ae;font-size:13px;line-height:1.38}#act-list.field12 .info:first-child,#act-list.field12 .info:nth-child(3n){color:#efbf74;font-weight:bold;padding-top:8px;border-top:1px solid #524132}#act-list.field12 button{color:#a9ccc3}#act-list.field12{overflow:auto;max-height:72vh}';
document.head.append(style);
const actions=openActions;
openActions=function(...args){document.querySelector("#act-list").classList.remove("field12");return actions(...args)};
addEventListener("keydown",e=>{
 if(e.key.toLowerCase()!=="j"||e.repeat||e.ctrlKey||e.altKey||e.metaKey||!running||mapOpen||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
 if(actOpen&&document.querySelector("#act-list.field12"))closeActions();
 else if(!paused())journal()
});
title04.querySelector("footer").textContent+="     J   Journal";
function chapter(j,face){
 const i=step,a=arc[i];
 openActions(postName(j)+" · "+a[1],[[story15(i),null],[i===3?"Deliver the page · $90":a[3],()=>{
  if(step!==i||target()!==j||state[j.id]!==2||person(j)?.dead)return;
  step++;
  if(step===4)addItem("cash",90);
  if(markers.some(m=>m.cedar12===j.id))pin(target());
  journal()
 }],["Not yet",()=>{}]]);
 document.querySelector("#act-list").prepend(face)
}

serialize=function(){return {...save(),cedar11:{...state},cedar12:step,cedar15:JSON.parse(JSON.stringify(posts))}};
applySave=function(s){const result=load(s);for(const j of jobs)state[j.id]=[1,2].includes(s.cedar11?.[j.id])?s.cedar11[j.id]:0;step=Number.isInteger(s.cedar12)&&s.cedar12>=0&&s.cedar12<=4?s.cedar12:0;for(const j of jobs){
 const r=s.cedar15?.[j.id],n=person(j);if(!n)continue;
 const gen=Number.isSafeInteger(r?.gen)&&r.gen>0?r.gen:0;
 posts[j.id]={gen};if(gen)identify(n,j,gen);
 if(n.dead)posts[j.id].since=Number.isInteger(r?.since)?Math.min(day,r.since):day
 }return result};
function clear(b,x,y){
 const i=idx(x,y);
 return bld[i]===b.id&&walk[i]&&!objGrid[i]&&!npcs.some(n=>!n.dead&&Math.hypot(n.x-(x*T+8),n.y-(y*T+12))<16)
}
buildWorld=function(){
 world();state={};step=0;posts={};clock15=0;
 if(window.WORLD.mapId!=="x")return;
 for(const j of jobs.slice(0,2)){
  const b=buildings.find(o=>o?.id===j.site);
  if(!b||npcs.some(n=>n.id===j.id))continue;
  const spots=[];
  for(let y=b.y+1;y<b.y+b.h-2;y++)for(let x=b.x+1;x<b.x+b.w-1;x++)
   if(clear(b,x,y)&&clear(b,x,y+1))spots.push([x,y,Math.hypot(x-b.x-b.w/2,y-b.y-b.h/2)]);
  if(!spots.length)continue;
  const [x,y]=spots.sort((a,b)=>a[2]-b[2])[0],rr=mulberry32(j.id);
  b.name=j.place.toUpperCase();
  const n=guardNPC(j.id,"delegate",x*T+8,y*T+12,rr,{name:j.name,weapon:"pistol",gear:{head:null,body:null}});
  n.look={...randomLookR("m",rr),style:"short",beard:j===jobs[0],skin:j===jobs[0]?"#aa704c":"#d49971",hair:j===jobs[0]?"#342826":"#695648",jacket:j===jobs[0]?"#51736a":"#bd7837",jacketD:j===jobs[0]?"#304840":"#784523"};
  n.home=b.id;n.t=Infinity;npcs.push(n);
 }
};
drawNPC=function(g,n,x,y){
 draw(g,n,x,y);
 if(!n.dead&&n.id>=7800902&&n.id<=7800903&&player.inB===n.home&&Math.hypot(player.x-n.x,player.y-n.y)<6*T){
 g.fillStyle="#10191ee6";g.fillRect(x-39,y-42,78,11);drawText(g,n.name.toUpperCase(),x,y-36,1,"#edd3a0")}
};
window.portrait25=portrait;
function portrait(n,list=document.querySelector("#act-list")){
 if(n.id===7800901&&!n.successor15&&!list.querySelector("canvas"))return chief25(list);
 if(list.querySelector("canvas"))return;
 const c=document.createElement("canvas");c.width=64;c.height=72;c.style.cssText="display:block;width:128px;height:144px;margin:0 auto 8px;image-rendering:pixelated";
 const g=c.getContext("2d"),p=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 const l=n.look||{},s=l.skin||"#bc855e",h=l.hair||"#332625",j=l.jacket||"#495c65",d=l.jacketD||"#263439",ink="#151b20",gold="#c7a869",shade="#28131455",light="#ffe9af40";
 const alex=n.id===7800902,mar=n.id===7800903;
 p(0,0,64,72,mar?"#414039":"#23363b");
 for(let i=0;i<64;i+=6)p(i,0,2,72,"#ffffff08");
 g.strokeStyle=gold;g.strokeRect(3.5,3.5,57,65);
 for(let i=0;i<22;i++){let r=12+Math.floor(i*.9);p(32-r,46+i,2*r,1,i<2?ink:j)}
 p(24,36,16,17,s);p(24,36,16,13,shade);
 for(let i=0;i<10;i++){p(16+i,45+i,7,3,d);p(41-i,45+i,7,3,d)}
 p(31,55,2,13,ink);p(32,56,1,11,gold);
 for(let x of [12,44]){p(x,51,7,17,mar?"#d69c39":d);p(x,59,7,3,mar?"#f0dc9f":ink)}
 p(16,13,32,l.style==="long"?38:19,h);p(15,25,34,8,s);
 for(let i=0;i<31;i++){let r=14-Math.max(0,i-24);p(32-r,14+i,r*2,1,s);p(36,14+i,r-4,1,shade)}
 p(19,18,5,13,light);p(17,12,30,6,h);p(20,9,24,5,h);p(22,11,13,2,light);
 if(l.style==="bald")p(18,12,28,8,s);
 for(let x of [21,35]){p(x,22,8,2,h);p(x,26,6,2,"#eed6b5");p(x+2,25,3,3,ink);p(x,29,6,1,shade)}
 p(30,26,2,7,light);p(32,27,2,7,shade);p(29,33,6,1,shade);
 if(l.beard){p(19,33,4,7,h);p(41,33,4,7,h);p(22,37,20,6,h);p(25,43,14,3,h);p(26,35,12,3,h)}
 p(27,38,10,1,l.beard?s:"#663e33");p(29,40,6,1,light);
 if(alex){p(16,12,32,7,"#37534f");p(20,9,24,4,"#47655a");p(13,18,32,3,ink);p(25,12,8,4,gold);p(37,54,13,5,ink);p(39,56,9,1,gold)}
 if(mar){p(16,12,32,7,"#c58a31");p(19,9,26,6,"#e8ae42");p(28,7,8,11,"#ffd15f");p(13,18,38,3,"#f5bc54");p(24,35,16,3,h);p(18,25,28,1,ink);for(let x of [19,34]){g.strokeStyle=ink;g.strokeRect(x+.5,24.5,10,6)}}
 list.prepend(c);
}
talkTo=function(n){
 const job=jobs.find(j=>j.id===n.id);
 if(n.dead||n.state==="hostile"||n.foe)return speak(n);
 if(!job||(!job.site&&!n.successor15))speak(n);
 else openActions(n.name+" · "+(n.successor15?"Acting coordinator":job.role),[[site(job),null],["Stay safe.",()=>{}]]);
 if(!actOpen)return;
 portrait(n);
 if(!job)return;
 const {id,item,qty,pay,title}=job;
 const face=document.querySelector("#act-list canvas");
 let offered31=false;
 const panel=()=>{
  const stage=state[id]||0,have=countItem(item);
  const actions=[[n.successor15?(stage===2?"The delivery is logged. Thank you for seeing it through.":"I took over this post. We still need the supplies listed below."):(stage===2?job.end:job.line),null]];
  if(stage!==2)actions.push([ITEMS[item].name+" · "+have+" / "+qty+" in bag   ·   $"+pay+" reward",null]);
  if(!stage)actions.push(["Accept mission",()=>{state[id]=1;panel()}]);
  if(stage===1&&have>=qty)actions.push(["Hand over "+qty+" × "+ITEMS[item].name,()=>{
    if(state[id]!==1||countItem(item)<qty||n.dead)return;
    state[id]=2;takeItem(item,qty);addItem("cash",pay);panel()
  }]);
  if(stage===2)actions.push(["Mission complete · $"+pay+" paid",null]);
  actions.push(["Back",()=>talkTo(n)],["Leave",()=>{}]);
  openActions(n.name+" · "+title,actions);document.querySelector("#act-list").prepend(face);
  if(!n.successor15&&(!offered31||stage===2)){
    const speaker={7800901:"beto",7800902:"alex",7800903:"marcelo"}[id];
    window.SFX?.say31(speaker+(stage===2?"_end":"_offer"));
    offered31=true;
  }
 };
 const btn=document.createElement("button");
 btn.textContent=["Mission","In progress","Completed"][state[id]||0]+" · "+title;
 btn.onpointerdown=e=>{e.stopPropagation();e.preventDefault();panel()};
 face.after(btn);
 const info=document.createElement("div");info.className="info";info.textContent="Trust · "+trust(job)+"    /    J  Field journal";face.after(info);
 if(trust(job)==="Trusted"){
  const extra=document.createElement("button");extra.textContent="How are people holding up?";
  extra.onpointerdown=e=>{e.stopPropagation();e.preventDefault();openActions(n.name,[[[
  "We leave three bowls on the loading dock after dark. By dawn they're washed and stacked. Whoever comes here still has manners.",
  "The children drew windows on the plywood. Now the whole nursery has a view of the sea.",
  "People come here to read the names in the intake book. I keep a pencil tied to it so they can add their own."
  ][jobs.indexOf(job)],null],["Back",()=>talkTo(n)]]);document.querySelector("#act-list").prepend(face)};
  btn.after(extra)
 }
 if(job===target()&&state[id]===2){
  const b=document.createElement("button");b.textContent="Paper trail · "+arc[step][1];b.style.color="#efbf74";
  b.onpointerdown=e=>{e.preventDefault();e.stopPropagation();chapter(job,face)};info.after(b)
 }
};
document.title="After Light · Cedar 15 · Extended Island";
for(const el of document.querySelectorAll("#town04 small,#albrand small"))el.textContent=el.textContent.replace(/CEDAR (09|10)/,"CEDAR 15");
if(lab06){
 const select=document.querySelector("#places10");
 for(const j of jobs)select.add(new Option("Meet "+j.name,String(j.id)));
 for(const button of document.querySelectorAll(".tour10 button"))button.addEventListener("click",e=>{
  const job=jobs.find(j=>j.id===+select.value);if(!job)return;
  e.stopImmediatePropagation();boot04("clean");
  const n=npcs.find(n=>n.id===job.id),b=buildings[n.home];
  cam.x=player.x=n.x;cam.y=player.y=n.y+T;player.inB=b.id;b.alpha=0;n.active=true;talkTo(n)
 },true);
}
})();
