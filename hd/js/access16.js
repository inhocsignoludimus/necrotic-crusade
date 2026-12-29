// Door-connected floor cells for preview placement only.
const access16=new WeakMap();
function entry16(b){
 if(access16.has(b))return access16.get(b);
 const set=new Set(b.doors.map(([x,y])=>idx(x,y)));
 for(const i of set)for(const j of [i+1,i-1,i+W,i-W]){
  if(!set.has(j)&&bld[j]===b.id&&!solidTile(j%W,j/W|0))set.add(j)
 }
 access16.set(b,set);return set
}
(()=>{
 document.title="After Light · Cedar 16 · Extended Island";
 for(const el of document.querySelectorAll("#town04 small,#albrand small"))el.textContent=el.textContent.replace("CEDAR 15","CEDAR 16");
 if(!lab06)return;
 const select=document.querySelector("#places10");
 const group=document.createElement("optgroup");group.label="Island directory · 17 towns";
 const towns=["Westbrook","Riverside","Ironvale","Millbrook","Brookhaven","Oakridge","Cedar Falls","Ashford","Dunmore","Harlow","Pinecrest","Port Halden","Kingsbridge","Saltmarsh","Elmstead","Ashgrove","Fairview"];
 for(const name of towns.sort())group.append(new Option("Town · "+name,"town16-"+name));
 select.prepend(group);
 function visit(b,inside){
  const points=[];
  for(const [x,y] of b.doors){
   for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){
    for(let m=1;m<=3;m++){
     const a=x+dx*m,d=y+dy*m,i=idx(a,d),px=a*T+8,py=d*T+12;
     if((inside?!entry16(b).has(i):bld[i]>=0)||doors.has(i)||!boxFree(px,py))break;
     if(!objGrid[i]&&!npcs.some(n=>!n.dead&&Math.hypot(n.x-px,n.y-py)<16))points.push({px,py,m})
    }
   }
  }
  const q=points.sort((a,b)=>b.m-a.m)[0];
  if(!q)return false;
  cam.x=player.x=q.px;cam.y=player.y=q.py;player.inB=inside?b.id:-1;b.alpha=inside?0:1;
  document.querySelector("#toasts").replaceChildren();
  return true
 }
 window.route16=visit;
 function directory(city,inside){
  const list=buildings.filter(b=>b&&!b.bunker&&b.doors.length&&(regions[regionId[idx(b.x+(b.w>>1),b.y+(b.h>>1))]]?.name===city||parishes04.some(q=>q.city===city&&q.b===b)||(city==="Kingsbridge"&&b.t==="precinct")));
  list.sort((a,b)=>buildingName(a).localeCompare(buildingName(b)));
  openActions(city+" · "+(inside?"Interior":"Exterior"),[["Test Tour · P reopens this list",null],["Switch to "+(inside?"exterior":"interior"),()=>directory(city,!inside)],...list.map(b=>[buildingName(b)+"  #"+b.id,()=>{
    if(!visit(b,inside)){directory(city,inside);toast("No clear landing near the door.")}
  }])]);
  const l=document.querySelector("#act-list");l.parentElement.scrollTop=0;l.scrollTop=0;
  current=()=>directory(city,inside)
 }
 let current;
 addEventListener("keydown",e=>{
  if(!current||e.code!=="KeyP"||e.repeat||!running||mapOpen||paused())return;
  e.stopImmediatePropagation();e.preventDefault();current()
 },true);
 for(const btn of document.querySelectorAll(".tour10 button"))btn.addEventListener("click",e=>{
  if(!select.value.startsWith("town16-"))return;
  e.stopImmediatePropagation();boot04("clean");time=14;directory(select.value.slice(7),btn.id==="inside10")
 },true)
})();
