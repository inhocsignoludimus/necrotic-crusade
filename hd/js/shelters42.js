// Private shelters. Separate registry keeps military encounters and recon unchanged.
const shelters42=(()=>{
 const homes=[],names=['Storm Shelter','Survival Bunker','Luxury Bunker'];
 const build=buildWorld,use=useDevice,save=serialize,load=applySave,tile=drawTile;
 let reserved=new Set(),prior=null;
 function hatchSite(b){
  const cells=[];
  if(prior){
   const row=prior.get(b.id);
   if(!row)return null;
   const x=row[3],y=row[4];
   if(Number.isInteger(x)&&Number.isInteger(y)&&inB(x,y)&&x>=b.x&&x<b.x+b.w&&y>=b.y-1&&y<b.y+b.h&&!objGrid[idx(x,y)]&&!solidTile(x,y)&&!reserved.has(x+','+y))return {x,y}
  }
  if(th(b.x,b.y,4212)<.36)for(let x=b.x+1;x<b.x+b.w-1;x++){
   const y=b.y-1,i=idx(x,y);
   if(inB(x,y-1)&&[TL.GRASS,TL.DIRT].includes(map[i])&&!objGrid[i]&&bld[i]<0&&!solidTile(x,y-1)&&!reserved.has(x+','+y))cells.push({x,y,rank:3+th(x,y,4208)})
  }
  for(let y=b.y+1;y<b.y+b.h-1;y++)for(let x=b.x+1;x<b.x+b.w-1;x++){
   const i=idx(x,y);
   if(bld[i]!==b.id||objGrid[i]||doors.has(i)||solidTile(x,y)||reserved.has(x+','+y))continue;
   const free=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>!solidTile(x+dx,y+dy));
   if(free.length<2)continue;
   cells.push({x,y,rank:th(x,y,4203)+(y===b.y+1?1:0)})
  }
  return cells.sort((a,b)=>b.rank-a.rank)[0]
 }
 function add(home,site,k,x0,y0){
  const w=[8,12,16][k],h=[7,9,11][k],cy=h>>1,id=homes.length;
  const name=names[k],rec={id:buildings.length,t:'bunker',bunker:true,private42:true,name,
   x:site.x,y:site.y,w:1,h:1,doors:[],mat:5,roof:'#353838',tier42:k};
  const L={x0,y0,w,h,k:1,b:rec,idx:LEVELS.length,bunker:true,roof:false};
  buildings.push(rec);LEVELS.push(L);
  const hatch=addObj({x:site.x,y:site.y,type:'hatch',solid:false,home42:id,sortY:site.y*T});
  const room={name,home:home.id,hatch,L,k,story:id%5,helped:false,visited:false};
  homes.push(room);
  for(let v=0;v<h;v++)for(let u=0;u<w;u++){
   const i=idx(x0+u,y0+v);
   const edge=!u||!v||u===w-1||v===h-1;
   const partition=k>0&&Math.abs(v-cy)>1&&(u===5||k===2&&u===10);
   map[i]=edge||partition?TL.WALL:k===2&&u>10?TL.KTILE:TL.CONC;
   mat[i]=5;bld[i]=rec.id;fden[i]=0;
  }
  function put(type,u,v,extra={}){
   return addObj({type,x:x0+u,y:y0+v,solid:true,...extra})
  }
  L.ladder=put('ladder',1,cy,{solid:false,home42:id,sortY:(y0+cy)*T});
  put('bed',2,1,{h:2});put('shelf',w-2,1,{container:'shelf_food',kind:'food'});
  put('crate',w-2,h-2,{container:'crate'});
  if(k){
   put('generator',2,h-2,{on:false,fuel:0});
   put('lamp',4,1,{solid:false});
   put('desk',6,1,{w:2,container:'desk'});
   put('cabinet',7,h-2,{container:'cabinet'});
   put('battery',3,h-2,{charge:0});
  }
  if(k===2){
   put('fridge',13,h-2,{container:'fridge'});put('table',13,7);
   put('hbed',12,1,{h:2});put('shelf',13,1,{container:'med',kind:'med'});
   put('shelf',12,h-2,{container:'shelf_food',kind:'food'});
   put('safe',8,h-2,{container:'safe'});put('bed',4,3,{h:2});
   put('lamp',11,h-2,{solid:false})
  }
  for(let v=0;v<h;v++)for(let u=0;u<w;u++)refreshWalk(x0+u,y0+v)
 }
 function install(){
  const list=buildings.filter(b=>['house_s','house_m','mansion'].includes(b.t)&&!b.parish04&&!b.barn&&!b.bunker)
   .sort((a,b)=>th(a.x,a.y,4201)-th(b.x,b.y,4201));
  const slots=[];
  const targets=[.08,.03,.005].map((rate,k)=>prior?[...prior.values()].filter(r=>r[5]===k).length:Math.round(list.length*rate));
  for(let row=0;row<3;row++)for(let x=P2.x0+(row?2:260);x+16<=P2.x1;x+=21){
   const y=P2.y0+2+row*18;
   if(y+11>P2.y1||LEVELS.some(l=>x<l.x0+l.w+2&&x+18>l.x0&&y<l.y0+l.h+2&&y+13>l.y0))continue;
   let ok=true;
   for(let v=0;v<11;v++)for(let u=0;u<16;u++){
    const i=idx(x+u,y+v);if(objGrid[i]||bld[i]>=0||doors.has(i))ok=false
   }
   if(ok)slots.push([x,y])
  }
  const first=nextObjId;
  for(const k of [2,1,0]){
   let n=targets[k];
   while(n&&list.length&&slots.length){
    const b=list.pop(),site=hatchSite(b);if(!site)continue;
    add(b,site,k,...slots.shift());n--
   }
  }
  for(let j=objs.length-1;j>=0&&objs[j].id>=first;j--)objById[objs[j].id]=objs[j];
  worldObjCount=nextObjId;recomputePower();chunkCache.clear()
 }
 buildWorld=function(...a){
  homes.length=0;
  const result=build(...a);
  if(window.WORLD?.mapId==='x')install();
  return result
 };
 function move(x,y){
  player.x=x*T+8;player.y=y*T+12;cam.x=player.x;cam.y=player.y-8;search=null
 }
 function enter(r){
  const {L}=r,l=L.ladder;
  const x=l.x+(solidTile(l.x+1,l.y)?0:1);
  move(x,l.y);
  if(TDA&&r.story===3&&!r.visited){
   const tx=L.x0+L.w-3;
   if(!solidTile(tx,l.y))spawnZed(tx*T+8,l.y*T+12,{kind:'civ',keep:true})
  }
  r.visited=true;toast(r.name+' • '+(isPowered(l)?'Power online':'No power'))
 }
 useDevice=function(o){
  if(o.home42===undefined)return use(o);
  const r=homes[o.home42];
  if(!r)return;
  if(o.type==='ladder'){
   const leave=()=>move(r.hatch.x,r.hatch.y);
   if(!r.k||!isPowered(o)){leave();return}
   openActions(r.name,[['Climb out',leave],['Listen to the shielded radio',()=>toast(TDA?'Emergency broadcast • Avoid contact with the infected.':'Civil defense • Grid offline. Conserve fuel and water.')],['Stay',()=>{}]]);
   return
  }
  const acts=[];
  if(r.story===0&&!r.helped){
   acts.push(['A family calls through the hatch. “We need two bandages.”',null]);
   if(countItem('bandage')>=2)acts.push(['Give 2 bandages and enter',()=>{
    if(!r.helped&&countItem('bandage')>=2){takeItem('bandage',2);r.helped=true;enter(r)}
   }])
  }else if(r.story===1&&!r.visited&&(r.waitDay==null||day<=r.waitDay)){
   r.waitDay??=day;
   acts.push(['“Stay away. Come back tomorrow.” The bolt slides shut.',null])
  }else{
   acts.push([[r.helped?'“Thank you. Come in.”':'The hatch is unlocked.','The occupants have gone.','A supply list is taped to the lid.',TDA?'Scratching below. A warning reads: BITTEN.':'A family photo lies under the handle.',r.k?'Generator log: out of fuel.':'A lantern lies empty.'][r.story],null]);
   acts.push(['Climb down',()=>enter(r)])
  }
  acts.push(['Leave',()=>{}]);openActions(r.name,acts)
 };
 serialize=function(...args){
  const s=save(...args);
  if(homes.length)s.shelters42=homes.map(r=>[r.home,r.helped,r.visited,r.hatch.x,r.hatch.y,r.k,r.waitDay??null]);
  return s
 };
 applySave=function(s,...args){
  // Respect furniture placed before this feature was introduced.
  reserved=new Set();
  prior=Array.isArray(s.shelters42)?new Map(s.shelters42.map(row=>[row[0],row])):null;
  for(const o of s.placed||[])reserved.add(o.x+','+o.y);
  {
   for(const [,x,y] of s.built||[])reserved.add(x+','+y);
  }
  try{
   const out=load(s,...args);
   for(const [id,help,seen,,,tier,wait] of s.shelters42||[]){
    const r=homes.find(q=>q.home===id);if(r){r.helped=!!help;r.visited=!!seen;r.waitDay=wait}
   }
   return out
  }finally{reserved.clear();prior=null}
 };
 drawTile=function(g,x,y,u,v){
  tile(g,x,y,u,v);
  if(!homes.length||!inB(x,y))return;
  const i=idx(x,y),b=buildings[bld[i]];
  if(!b?.private42||map[i]===TL.WALL)return;
  const p=(a,d,w,h,c)=>{g.fillStyle=c;g.fillRect(u+a,v+d,w,h)};
  p(0,0,16,16,['#705d4536','#334b4d42','#897c594d'][b.tier42]);
  p(0,15,16,1,'#10191948');p(15,0,1,16,'#10191948');
  if(objGrid[i]?.type==='ladder'){
   for(let a=0;a<16;a+=4)p(a,14,2,2,'#d2a254')
  }else if(b.tier42===2){p(1,1,14,1,'#e5d4aa44');p(1,2,1,13,'#e5d4aa44')}
 };
 return {homes}
})();
