// Extended Island. Keep the object and its ID; only change its footprint.
(()=>{
 const old=buildWorld;
 const moves=[];
 function repair(L){
  const cells=new Set(),things=new Set(),dirs=[1,-1,W,-W];
  const stair=idx(L.stairs.x,L.stairs.y);
  const rect=(o,x,y)=>{
   const r=[];for(let v=0;v<o.h;v++)for(let u=0;u<o.w;u++)r.push(idx(x+u,y+v));return r
  };
  for(let y=L.y0+1;y<L.y0+L.h-1;y++)for(let x=L.x0+1;x<L.x0+L.w-1;x++){
   const i=idx(x,y),o=objGrid[i];
   if(!solidTile(x,y))cells.add(i);
   if(o&&(o.container||ACT_TYPES.has(o.type)))things.add(o)
  }
  const reachable=(o,at=rect(o,o.x,o.y))=>at.some(i=>dirs.some(d=>cells.has(i+d)));
  for(const target of things){
   if(reachable(target))continue;
   const nearby=new Set(rect(target,target.x,target.y).flatMap(i=>dirs.map(d=>objGrid[i+d])));
   for(const o of nearby){
   if(!o?.solid||o===target||!reachable(o))continue;
   const from=rect(o,o.x,o.y),options=[];
   for(const i of cells){
    const x=i%W,y=i/W|0,to=rect(o,x,y);
    if(to.some(j=>!cells.has(j)||objGrid[j]||Math.max(Math.abs(j%W-L.stairs.x),Math.abs((j/W|0)-L.stairs.y))<2))continue;
    options.push({x,y,to,d:Math.abs(x-o.x)+Math.abs(y-o.y)})
   }
   options.sort((a,b)=>a.d-b.d);
   const protectedItems=[...things].filter(t=>t!==o&&reachable(t));
   for(const {x,y,to} of options){
    from.forEach(i=>cells.add(i));to.forEach(i=>cells.delete(i));
    const seen=new Set([stair]);
    for(const i of seen)for(const d of dirs)if(cells.has(i+d))seen.add(i+d);
    if(seen.size!==cells.size||!reachable(target)||!reachable(o,to)||protectedItems.some(t=>!reachable(t))){
     from.forEach(i=>cells.delete(i));to.forEach(i=>cells.add(i));continue
    }
    moves.push([L.b.id,L.k,o.id,o.type,o.x,o.y,x,y]);
    const src=chunkObjs[cidx(o.x,o.y)],dst=chunkObjs[cidx(x,y)];
    if(src!==dst){const p=src.indexOf(o);if(p>=0)src.splice(p,1);dst.push(o)}
    o.sortY+=(y-o.y)*T;o.x=x;o.y=y;
    from.forEach(i=>objGrid[i]=null);to.forEach(i=>objGrid[i]=o);
    for(const i of [...from,...to])refreshWalk(i%W,i/W|0);
    break
   }
   if(reachable(target))break
   }
  }
 }
 buildWorld=function(){
  old();moves.length=0;
  if(window.WORLD.mapId==="x")for(const b of TOWERS)for(const L of b.levels)if(!L.roof)repair(L)
 };
 document.title="After Light · Cedar 17 · Extended Island";
 for(const n of document.querySelectorAll("#town04 small,#albrand small"))n.textContent=n.textContent.replace("CEDAR 16","CEDAR 17");
 if(!lab06)return;
 window.moves17=moves;
 const select=document.querySelector("#places10");
 for(const [key,label] of [["hospital","Hospitals"],["office","Offices"]])select.add(new Option("Floors · "+label,"tower17-"+key));
 let last;
 function menu(b){
  last=b;
  const rows=[["Choose a level. Press L to return to this list.",null]];
  for(let k=0;k<=b.floors;k++)rows.push([levelName(b,k)+(k===b.floors&&b.heli?" · Helipad":""),()=>{
   gotoLevel(b,k);player.inB=b.id;b.alpha=0
  }]);
  rows.push(["Other buildings",()=>directory(b.t)]);
  openActions(buildingName(b)+" #"+b.id,rows)
 }
 function directory(t){
  openActions("Tower directory",TOWERS.filter(b=>b.t===t).map(b=>[buildingName(b)+" #"+b.id,()=>menu(b)]))
 }
 addEventListener("keydown",e=>{
  if(e.code==="KeyL"&&last&&running&&!mapOpen&&!paused()&&!e.repeat){e.stopImmediatePropagation();e.preventDefault();menu(last)}
 },true);
 for(const btn of document.querySelectorAll(".tour10 button"))btn.addEventListener("click",e=>{
  if(!select.value.startsWith("tower17-"))return;
  e.stopImmediatePropagation();boot04("clean");time=14;
  const t=select.value.slice(8);
  if(btn.id==="inside10")directory(t);
  else openActions("Tower exteriors",TOWERS.filter(b=>b.t===t).map(b=>[buildingName(b)+" #"+b.id,()=>route16(b,false)]))
 },true)
})();
