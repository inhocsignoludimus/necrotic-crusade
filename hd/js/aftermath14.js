// Extended Island. Paint only. The scenario is fixed by mode, not elapsed time.
(()=>{
const roof=makeRoof,tile=drawTile,object=drawObj,vehicle=drawVehicle;
const paint=(g,x=0,y=0)=>(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(x+a,y+b,w,h)};
const paper="#d8c9a5",ink="#292322",red="#823628",gold="#bb9354";
const retail=new Set(["supermarket","pharmacy","conv","kiosk","mall","hardware","clothes","books","gunstore"]);
const floors=new Set([TL.LINO,TL.KTILE,TL.CONC,TL.WOOD,TL.CARPET]);
function plank(p,x,y,len,slope){
 for(let i=0;i<len;i++){
  const v=y+Math.floor(i*slope);
  p(x+i,v,1,6,ink);p(x+i,v,1,4,i%7?"#85583b":"#785034");p(x+i,v,1,1,"#c79761");
  if(i===3||i===len-4)p(x+i,v+2,1,1,"#393130")
 }
}
function bags(p,x,y){
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){
  const u=x+10*i+(j%2)*3,v=y+j*5;
  p(u,v,10,6,"#312e23");p(u+1,v,8,5,"#81734e");p(u+1,v,7,1,"#b6a573");p(u+7,v+2,2,2,"#574c34")
 }
}
makeRoof=function(b){
 const c=roof(b);if(!c||window.WORLD.mapId!=="x")return c;
 const h=c.height,w=c.width,p=paint(c.getContext("2d"));
 if(b.parish04){
  const x=(b.doors[0][0]-b.x)*16+10;
  for(const s of [-1,1]){
   const a=x+43*s;
   if(TDA){
    plank(p,a-12,h-43,24,.25);plank(p,a-12,h-22,24,-.23);
    bags(p,a-16,h-18)
   }
   const z=a+s*22;
   p(z-8,h-61,16,33,ink);p(z-7,h-60,14,30,s<0?"#783932":"#364852");
   p(z-6,h-59,12,1,gold);p(z-6,h-34,12,1,gold);
   p(z-1,h-55,3,16,paper);p(z-5,h-50,11,3,paper);
   p(z-10,h-62,20,2,gold)
  }
  p(x-81,h-19,23,15,ink);p(x-80,h-18,21,12,"#835537");
  for(let i=0;i<3;i++){p(x-79+6*i,h-17+i%2,5,8,paper);p(x-78+6*i,h-14,3,1,"#88765e")}
 }
 return c
};
function litter(p,r){
 const a=2+Math.floor(r*6);
 p(a,7,7,6,"#241a1766");p(a,6,6,6,"#c9bfa2");p(a+1,7,4,1,red);p(a+1,9,3,1,"#736652");
 if(TDA){p(1,3,4,2,"#95855f");p(10,4,3,2,"#b1b4a98c");p(13,11,2,3,"#829fa7")}
}
function stain(p,r){
 for(let i=0;i<17;i++){
  const a=1+Math.floor(th(r,i,880)*12),b=1+Math.floor(th(r,i,888)*12);
  p(a,b,1+i%3,1+i%2,"#551d18ac")
 }
 p(5,6,6,5,"#561912a6");p(4,7,8,2,"#470e0b85")
}
drawTile=function(g,x,y,u,v){
 tile(g,x,y,u,v);
 if(window.WORLD.mapId!=="x")return;
 const i=idx(x,y),t=map[i],b=buildings[bld[i]];
 if(t!==TL.ASPH&&t!==TL.WALK&&!(b&&floors.has(t)))return;
 const p=paint(g,u,v),r=th(x,y,1423);
 if(b){
  if(!retail.has(businessKind(b))||doors.has(i)||objGrid[i])return;
  if(r<(TDA?.05:.03))litter(p,r*4);
  else if(TDA&&r>.94)stain(p,i);
  else if(TDA&&r>.869){
   p(2,5,10,6,"#39291e88");p(2,3,10,6,"#95673e");p(3,4,8,4,"#493329");p(0,3,3,5,"#be925e");p(11,4,4,4,"#b07a4e")
  }
 }else if(t===TL.ASPH||t===TL.WALK){
  if(r<(TDA?.022:.007))litter(p,r);
  if(TDA&&r>.982)stain(p,i);
  if(t===TL.ASPH&&TDA&&th(Math.floor(x/5),y,299)<.07){
   for(let a=0;a<16;a++){
    const z=(x%5)*16+a,d=Math.floor(4*(z/80)**2);
    for(const n of [1,9])p(a,n+d,1,2,z%9?"#12131385":"#18151535")
   }
  }
 }
};
drawObj=function(g,o,x,y,t){
 object(g,o,x,y,t);
 if(o.type!=="shelf"||o.removed||o.built||o.searched)return;
 const b=buildings[bld[idx(o.x,o.y)]];
 if(!b||!retail.has(businessKind(b)))return;
 const p=paint(g,x,y);
 for(let j=1;j<14;j+=6)for(let i=2;i<14;i+=3)if(th(o.x+i,o.y+j,141)<(TDA?.77:.22))p(i,j-4,2,4,"#211e1c");
};
drawVehicle=function(g,v,x,y){
 vehicle(g,v,x,y);
 if(!["pickup","sedan","van"].includes(v.kind)||v===driving||Math.abs(v.speed||0)>.1)return;
 const a=VEH_KINDS[v.kind],r=th(v.id,4,91);
 if(r>(TDA?.6:.18))return;
 g.save();g.translate(Math.round(x),Math.round(y));g.rotate(v.ang);
 const p=paint(g),z=Math.floor(a.h/2);
 if(TDA){
  for(let i=0;i<12;i++){p(-7+i,-z+6+Math.floor(i*.5),1,1,"#c2cfcd");p(-2+Math.floor(i*.4),-z+3+i,1,1,"#b7c1bb")}
  p(-6,-z+1,9,3,"#201e1e");p(-4,-z,4,1,"#89837b")
 }else{p(-4,-z+7,6,4,paper);p(-3,-z+8,4,1,ink)}
 g.restore()
};
document.title="After Light · Cedar 15 · Extended Island";
for(const n of document.querySelectorAll("#town04 small,#albrand small"))n.textContent=n.textContent.replace("CEDAR 13","CEDAR 15");
if(!lab06)return;
const select=document.querySelector("#places10");
for(const [id,title] of [["parish","Church"],["market","Market"],["pharmacy","Pharmacy"]])
 for(const mode of ["clean","tda"])select.add(new Option(title+" · "+(mode==="tda"?"Day 9":"Day 4"),"compare-"+mode+"-"+id));
window.compare14=function(id,inside){
 time=14;weather.kind="cloudy";weather.int=.2;
 const b=id==="parish"?parishes04.find(q=>q.city==="Kingsbridge").b:buildings.filter(b=>b&&businessKind(b)===(id==="market"?"supermarket":"pharmacy")&&b.doors.some(d=>d[1]===b.y+b.h-1)).sort((a,b)=>b.w*b.h-a.w*a.h)[0];
 if(!b)return false;
 const [dx,dy]=b.doors.find(d=>d[1]===b.y+b.h-1)||b.doors[0],spots=[];
 for(let y=b.y-3;y<b.y+b.h+4;y++)for(let x=b.x-2;x<b.x+b.w+2;x++){
  const a=idx(x,y),px=x*T+8,py=y*T+12;
  if((inside?bld[a]!==b.id:bld[a]>=0)||!walk[a]||objGrid[a]||doors.has(a)||!boxFree(px,py)||npcs.some(n=>!n.dead&&Math.hypot(n.x-px,n.y-py)<16))continue;
  if(inside&&!entry16(b).has(a))continue;
  spots.push({px,py,d:Math.hypot(x-(inside?b.x+b.w/2:dx),y-(inside?b.y+b.h/2:dy+2))})
 }
 if(!spots.length)return false;
 const q=spots.sort((a,b)=>a.d-b.d)[0];cam.x=player.x=q.px;cam.y=player.y=q.py;player.inB=inside?b.id:-1;b.alpha=inside?0:1;
 document.querySelector("#toasts").replaceChildren();return [b.id,b.name,q.px,q.py,boxFree(q.px,q.py)]
};
for(const btn of document.querySelectorAll(".tour10 button"))btn.addEventListener("click",e=>{
 if(!select.value.startsWith("compare-"))return;
 e.stopImmediatePropagation();const [,mode,id]=select.value.split("-");boot04(mode);
 if(!compare14(id,btn.id==="inside10"))toast("No open spot found.")
},true)
})();
