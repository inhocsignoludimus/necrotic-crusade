(()=>{
const $=id=>document.getElementById(id), btn=(text,fn,active=false)=>{
 const b=document.createElement('button');b.innerHTML=text;b.onclick=fn;b.classList.toggle('chosen',active);return b
};
function requirements(cost){
 return Object.entries(cost).map(([id,n])=>{
 const have=countItem(id);
 return '<span class="need21 '+(have<n?'short':'')+'">'+item21(id)+ITEMS[id].name+' <b>'+have+' / '+n+'</b></span>'
 }).join('')
}
// Mirror takeItem order and addItem stack limits without touching real slots.
function fits(r){
 const left={...r.cost},[id,n]=r.out,stack=ITEMS[id].stack;
 let room=0;
 for(let i=0;i<invCap();i++){
  const s=inv[i];if(!s){room+=stack;continue}
  const used=Math.min(left[s.id]||0,s.qty);
  left[s.id]=(left[s.id]||0)-used;
  if(used===s.qty)room+=stack;
  else if(s.id===id)room+=stack-s.qty+used
 }
 return room>=n
}
const ready=r=>canAfford(r.cost)&&fits(r);
let selected,only=false,feedback='';
const name=r=>ITEMS[r.out[0]].name+(r.out[1]>1?' ×'+r.out[1]:'');
renderCraft=function(){
 const tabs=$('craft-tabs'),box=$('craft-list'),offset=box.firstChild?.scrollTop||0;
 $('craft-close').textContent='Close   [C]';
 tabs.replaceChildren();
 for(const cat of ['All','Survival','Medical','Weapons & tools'])tabs.append(btn(cat,()=>{craftTab=cat;selected=null;feedback='';renderCraft()},craftTab===cat));
 const matches=CRAFT.filter(r=>craftTab==='All'||CRAFT_CAT(r)===craftTab);
 tabs.append(btn('Ready  ·  '+matches.filter(ready).length,()=>{only=!only;feedback='';renderCraft()},only));
 const recipes=matches.filter(r=>!only||ready(r));
 if(!recipes.includes(selected))selected=recipes.find(ready)||recipes[0];
 const list=document.createElement('section'),detail=document.createElement('article');
 box.replaceChildren(list,detail);
 for(const r of recipes){
 const ok=ready(r),b=btn(item21(r.out[0])+'<span>'+name(r)+'</span><small>'+(ok?'READY':canAfford(r.cost)?'FULL':'—')+'</small>',()=>{selected=r;feedback='';renderCraft()},selected===r);
 b.classList.toggle('can21',ok);list.append(b)
 }
 list.scrollTop=offset;
 const r=selected;
 if(!r){detail.textContent=feedback||'No recipes available.';detail.append(btn('Show all recipes',()=>{only=false;craftTab='All';feedback='';renderCraft()}));return}
 const id=r.out[0],it=ITEMS[id];
 detail.innerHTML='<small>'+CRAFT_CAT(r)+'   /   Owned '+countItem(id)+'</small><header>'+item21(id)+'<strong>'+name(r)+'</strong></header><p>'+(it.desc||'')+'</p><small>Materials  ·  Have / Need</small>'+requirements(r.cost)+'<output>'+feedback+'</output>';
 const action=btn(!canAfford(r.cost)?'Missing materials':!fits(r)?'Bag full':'Craft  ×'+r.out[1],()=>{
 if(!craftOpen||!ready(r))return renderCraft();
 payCost(r.cost);window.SFX?.cue29("craft",undefined,undefined,24,.34);addItem(id,r.out[1]);feedback='Crafted  ·  '+name(r);renderCraft()
 });
 action.disabled=!ready(r);detail.append(action);
};
const open=openCraft;
openCraft=function(){feedback='';only=false;open()};
const base=renderBuildBar;
renderBuildBar=function(hb){
 base(hb);
 const bi=$('build-info'),p=BUILD[buildSel],d=bi.querySelector('.bdesc');
 d.innerHTML='<div><strong>'+p.name+'</strong> '+(p.desc||'')+'</div><div>'+requirements(buildCost(p))+'</div>';
 bi.insertAdjacentHTML('beforeend','<footer>Q   Category　 /　 '+(buildList().length===1?'1':'1–'+buildList().length)+'   Select　 /　 E   Use　 /　 B   Exit</footer>');
 hb.querySelectorAll('.build').forEach((b,i)=>{const piece=buildList()[i];b.setAttribute('aria-label',piece.name);b.title=piece.name+' · '+(piece.desc||costText(buildCost(piece)))})
};
})();
