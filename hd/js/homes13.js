// Residential paint layer. No world objects, inventory, power or random calls.
(()=>{
const names=["Family home","Grandparents' house","Officer's home","Doctor's home","Hunter's lodge","Interrupted supper","Storm shutters","Mansion","Apartment"];
const colors=["#477a80","#915854","#485978","#679185","#696847","#964d38","#655c50","#713544","#526474"];
const cream="#dfcba0",black="#282525",red="#ab4937",brass="#c59650";
const kind=b=>!b?-1:b.t==="mansion"?7:b.t==="apartment"?8:b.t==="house_s"||b.t==="house_m"?((Math.imul(b.id+31,2654435761)>>>0)%7):-1;
const old=buildWorld,tile=drawTile,obj=drawObj;
const rugs=new Map(),profiles=new Map(),woven=new Set();
const brush=(g,x,y)=>(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(x+a,y+b,w,h)};
function weave(k){
 const c=document.createElement("canvas");c.width=48;c.height=32;
 const p=brush(c.getContext("2d"),0,0);
 for(let x=2;x<46;x+=2)p(x,0,1,32,"#bdad86");
 p(1,2,46,28,black);p(2,3,44,26,colors[k]);
 for(const l of [4,26])for(let i=4;i<45;i+=4)p(i,l,2,2,cream);
 for(let x of [4,42])p(x,7,2,18,brass);
 for(let y=7;y<26;y+=3)for(let x=7;x<41;x+=4)p(x+(y%2),y,1,1,"#ffffff36");
 if(k===0){
  p(8,7,32,18,"#384043");p(13,12,22,8,"#688259");
  for(let x=11;x<38;x+=5){p(x,9,2,1,cream);p(x,22,2,1,cream)}
  for(const [x,y,b] of [[16,7,red],[29,20,brass]]){p(x,y,7,5,black);p(x-1,y+1,9,3,b);p(x+2,y+1,3,2,cream)}
  p(19,13,7,6,cream);p(18,13,9,2,red);p(22,16,2,3,black);
 }else if(k===3||k===8){
  for(let j=7;j<25;j+=4){p(7,j,34,2,j%8===7?cream:black);p(8,j,31,1,colors[k])}
  if(k===3){p(17,6,14,20,colors[k]);p(22,9,4,14,cream);p(18,14,12,4,cream)}
 }else if(k===5){
  for(let i=7;i<41;i+=4)for(let j=6;j<26;j+=4)if((i+j)%8===5)p(i,j,4,4,"#dbc797aa")
 }else if(k===6||k===4){
  for(let x=9;x<=37;x+=7)for(let i=0;i<8;i++){
   p(x+Math.abs(4-i),8+i*2,2,2,k===6?black:cream)
  }
 }else{
  for(let n of [-1,0,1])for(let y=-8;y<=8;y++){
   const w=Math.floor((8-Math.abs(y))*(n?0.55:0.9));
   p(24+n*12-w,16+y,2*w+1,1,Math.abs(y)%4===0?cream:brass);
   if(w>1)p(26+n*12-w,16+y,2*w-3,1,n?black:colors[k])
  }
  if(k===4)for(let i=0;i<5;i++){p(19+i,10+i,2,2,cream);p(28-i,10+i,2,2,cream)}
  if(k===2){p(21,12,7,6,brass);p(23,18,3,2,brass);p(22,13,5,3,colors[k])}
 }
 return c
}
const cloth=names.map((_,i)=>weave(i));
buildWorld=function(){
 old();rugs.clear();woven.clear();profiles.clear();
 if(window.WORLD.mapId!=="x")return;
 for(const b of buildings){
  const k=kind(b);if(k<0)continue;
  profiles.set(b.id,k);
  let best=null,score=Infinity;
  for(let y=b.y+1;y<b.y+b.h-2;y++)for(let x=b.x+1;x<b.x+b.w-3;x++){
   let ok=true;
   for(let j=0;j<2&&ok;j++)for(let i=0;i<3;i++){
    const a=idx(x+i,y+j);
    if(bld[a]!==b.id||!walk[a]||objGrid[a]||doors.has(a)||![TL.CARPET,TL.WOOD].includes(map[a])){ok=false;break}
   }
   if(!ok)continue;
   const s=Math.abs(x+1.5-b.x-b.w/2)+Math.abs(y+1-b.y-b.h/2);
   if(s<score){best={x,y};score=s}
  }
  if(best)woven.add(b.id);
  if(best)for(let j=0;j<2;j++)for(let i=0;i<3;i++)rugs.set(idx(best.x+i,best.y+j),[i*16,j*16,k])
 }
};
drawTile=function(g,x,y,u,v){
 tile(g,x,y,u,v);
 const a=idx(x,y),k=profiles.get(bld[a]);if(k===undefined)return;
 const p=brush(g,u,v),t=map[a];
 if(t===TL.CARPET||t===TL.WOOD){
  p(0,0,16,16,colors[k]+(t===TL.WOOD?"44":"92"));
  if(t===TL.WOOD)for(let i=0;i<16;i+=4){
   const s=(x*11+y*7+i*3)&15;p(s,i,1,4,"#20171160");p(0,i,16,1,"#e8c89618")
  }
  const r=rugs.get(a);if(r)g.drawImage(cloth[r[2]],r[0],r[1],16,16,u,v,16,16)
 }
 if(k===6&&t===TL.WINDOW){
  for(let i=0;i<2;i++){p(0,3+i*6,16,4,"#533923");p(0,3+i*6,16,1,"#b18a60");for(const z of [2,13])p(z,5+i*6,1,1,black)}
 }
};
drawObj=function(g,o,x,y,t){
 obj(g,o,x,y,t);
 const k=profiles.get(bld[idx(o.x,o.y)]);if(k===undefined)return;
 const p=brush(g,x,y),c=colors[k];
 if(o.type==="bed"){
  p(3,0,10,4,"#e6dac1");p(2,6,12,20,c);p(2,6,12,2,cream);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
   const a=2+j*4,b=9+i*4;
   if(k===1||k===0)p(a,b,4,4,[c,cream,brass,"#4d675f"][(j+i*3)%4]);
   else p(a,b,3,k===7?3:1,(j+i)%2?"#ffffff29":"#11090030")
  }
  p(2,24,12,1,cream);p(12,7,2,19,"#18150e38")
 }
 if(o.type==="sofa"){
  p(2,-1,28,5,c);p(2,-1,28,1,"#ffffff38");p(5,5,22,7,c);p(15,5,1,7,black);
  for(const a of [5,21]){p(a,1,6,6,black);p(a,0,6,6,k===7?brass:cream);p(a+1,1,4,4,c)}
  if(k===0){p(11,4,5,6,brass);p(10,3,2,2,brass);p(15,3,2,2,brass);p(12,5,1,1,black);p(14,5,1,1,black)}
  if(k===8){p(17,3,9,8,cream);p(21,3,1,8,black);for(let j=4;j<10;j+=2)p(18,j,3,1,"#605d57")}
 }
 if(o.type==="fridge"){p(4,1,7,7,cream);p(6,1,2,2,red);p(5,5,4,1,c);p(9,3,1,2,brass)}
 if(o.type==="table"||o.type==="dresser"&&!o.searched){
  if(k===5||k===7){p(1,1,14,8,k===5?red:"#b49769");for(const z of [2,9]){p(z,3,5,5,cream);p(z+1,4,3,3,"#947042")}p(7,-1,2,6,"#374a39")}
  if(k===3){p(2,0,12,9,"#d9d6c0");p(7,1,2,7,red);p(5,3,6,3,red)}
  if(k===2){p(2,0,9,8,cream);p(5,0,1,8,"#90876a");p(10,-2,4,10,black);p(11,0,2,2,"#6c9588");p(12,-6,1,5,black)}
  if(k===0){p(2,1,11,8,cream);p(4,4,4,4,c);p(3,3,6,2,red);p(10,2,2,2,brass)}
  if(k===1){p(3,-3,9,10,brass);p(4,-2,7,8,black);p(6,-1,3,3,cream);p(5,2,5,4,c)}
  if(k===4||k===6){p(2,0,12,8,"#484732");p(4,0,2,8,brass);p(10,0,2,8,brass);p(5,-2,6,2,black)}
 }
};
document.title="After Light · Cedar 13 · Extended Island";
for(const n of document.querySelectorAll("#town04 small,#albrand small"))n.textContent=n.textContent.replace("CEDAR 12","CEDAR 13");
if(lab06){
 const select=document.querySelector("#places10");
 names.forEach((s,i)=>select.add(new Option("Home · "+s,"home"+i)));
 window.visitHome13=(k,inside=true)=>{
  const list=buildings.filter(b=>b&&profiles.get(b.id)===k).sort((a,b)=>1000*(woven.has(b.id)-woven.has(a.id))+b.w*b.h-a.w*a.h);
  for(const b of list){
   const points=[];
   for(let y=b.y-1;y<=b.y+b.h;y++)for(let x=b.x-1;x<=b.x+b.w;x++){
    const a=idx(x,y),px=x*T+8,py=y*T+12;
    if((inside?bld[a]!==b.id:bld[a]>=0)||!walk[a]||objGrid[a]||doors.has(a)||!boxFree(px,py)||npcs.some(n=>!n.dead&&Math.hypot(n.x-px,n.y-py)<16))continue;
    if(inside&&!entry16(b).has(a))continue;
    points.push({px,py,d:Math.hypot(x-b.x-b.w/2,y-b.y-b.h*(inside?.62:1))+(rugs.has(a)?4:0)})
   }
   if(!points.length)continue;
   const q=points.sort((a,b)=>a.d-b.d)[0];cam.x=player.x=q.px;cam.y=player.y=q.py;player.inB=inside?b.id:-1;b.alpha=inside?0:1;
   document.querySelector("#toasts").replaceChildren();return [b.id,list.length,boxFree(q.px,q.py)]
  }
  toast("No free spot found.");return false
 };
 for(const btn of document.querySelectorAll(".tour10 button"))btn.addEventListener("click",e=>{
  if(!select.value.startsWith("home"))return;
  e.stopImmediatePropagation();boot04("clean");time=14;visitHome13(+select.value.slice(4),btn.id==="inside10")
 },true)
}
})();
