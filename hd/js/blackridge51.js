// Cedar 51 — Blackridge exploration & recovery. All tasks are fictional gameplay.
const blackridge51=(()=>{
 const rooms=[
  {id:'tower1',name:'COOLING TOWER 01',x:3,y:3,w:8,h:9,door:[6,11],station:[6,6]},
  {id:'tower2',name:'COOLING TOWER 02',x:13,y:3,w:8,h:9,door:[16,11],station:[16,6]},
  {id:'turbine',name:'MACHINE HALL',x:24,y:3,w:13,h:10,door:[30,12],station:[30,8]},
  {id:'workshop',name:'WORKSHOP',x:3,y:23,w:9,h:8,door:[7,30],station:[7,27]},
  {id:'control',name:'ADMIN / CONTROL',x:14,y:23,w:9,h:8,door:[18,30],station:[18,27]}
 ];
 const stations=[...rooms.map(r=>({id:r.id,x:r.station[0],y:r.station[1],name:r.name})),{id:'yard',x:27,y:25,name:'SWITCHYARD'}];
 const spots=[[6,14],[16,14],[29,15],[37,16],[43,19],[24,23],[10,21],[23,31],[30,30],[39,31],[12,13],[45,14]];
 const build=buildWorld,save=serialize,load=applySave,oldTarget=findTarget,kill=killRaider,tick=sharedTick,power=isPowered;
 const fresh=()=>({dead:[],claimed:false,done:[],online:false,fuelUntil:0,crewAtClaim:0});
 let state=fresh(),loading=null,active=false,roomArt=new Map();
 const site=()=>blackridge50.site;
 const valid=()=>!!site()&&window.WORLD?.mapId==='x';
 const modeCount=()=>TDA?12:8;
 const here=(x,y)=>valid()&&x>=site().x&&x<site().x+48&&y>=site().y&&y<site().y+34;
 const near=(st,r=23)=>valid()&&Math.hypot(player.x-(site().x+st.x)*T-8,player.y-(site().y+st.y)*T-12)<=r;
 const clock=()=>day*24+time;
 const engineer=()=>!!player.professions?.includes('engineer');
 const crew=()=>typeof members==='function'?members().filter(n=>!n.dead&&n.alive!==false&&!crewOf(n).away).length:0;
 const count=()=>modeCount()-state.dead.filter(i=>i>=0&&i<modeCount()).length;
 const online=()=>valid()&&state.online&&clock()<state.fuelUntil;
 const roomAt=(x,y)=>rooms.find(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h);
 const roomOpen=r=>!!doors.get(idx(site().x+r.door[0],site().y+r.door[1]))?.open;
 function normalize(raw){
  const q=fresh();if(!raw||typeof raw!=='object')return q;
  q.dead=[...new Set(Array.isArray(raw.dead)?raw.dead.filter(i=>Number.isInteger(i)&&i>=0&&i<spots.length):[])];
  q.claimed=raw.claimed===true;q.done=[...new Set(Array.isArray(raw.done)?raw.done.filter(id=>stations.some(s=>s.id===id)&&id!=='control'):[])];
  q.online=q.claimed&&q.done.length===5&&raw.online===true;
  q.fuelUntil=Number.isFinite(raw.fuelUntil)?Math.max(0,raw.fuelUntil):0;
  q.crewAtClaim=Number.isFinite(raw.crewAtClaim)?Math.max(0,raw.crewAtClaim):0;return q
 }
 buildWorld=function(...args){
  state=normalize(loading?.blackridge51);active=false;roomArt.clear();
  const out=build(...args);if(!valid())return out;
  for(const r of rooms){
   const x=site().x+r.door[0],y=site().y+r.door[1],i=idx(x,y);
   const oldPlayer=loading?.p,standing=oldPlayer&&Math.floor(oldPlayer.x/T)===x&&Math.floor((oldPlayer.y-3)/T)===y;
   const d={x,y,open:!!standing,b:-1,blackridge51:true};
   doors.set(i,d);chunkDoors[cidx(x,y)].push(d);refreshWalk(x,y);
  }
  chunkCache.clear();return out
 };
 serialize=function(...a){const s=save(...a);if(valid())s.blackridge51=JSON.parse(JSON.stringify(state));return s};
 applySave=function(s,...a){
  loading=s;
  try{
   const out=load(s,...a);
   // Older Cedar 50 saves may be standing in a threshold narrowed in Cedar 51.
   if(valid()&&player&&!driving&&here(Math.floor(player.x/T),Math.floor((player.y-3)/T))&&!boxFree(player.x,player.y,true)){
    const tx=Math.floor(player.x/T),ty=Math.floor((player.y-3)/T);
    outer:for(let radius=1;radius<=4;radius++)for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
     const x=(tx+dx)*T+8,y=(ty+dy)*T+12;
     if(boxFree(x,y,true)){player.x=x;player.y=y;if(typeof cam!=='undefined'){cam.x=x;cam.y=y-8}break outer}
    }
   }
   return out
  }finally{loading=null}
 };
 function spawn(){
  if(!valid()||state.claimed)return;
  const pt=site(),dist=Math.hypot(player.x-(pt.x+24)*T,player.y-(pt.y+17)*T)/T;
  if(dist>75){raiders=raiders.filter(r=>r.blackridge51===undefined);active=false;return}
  if(dist>44||active)return;
  for(let i=0;i<modeCount();i++){
   if(state.dead.includes(i)||raiders.some(r=>r.blackridge51===i))continue;
   const [u,v]=spots[i],x=(pt.x+u)*T+8,y=(pt.y+v)*T+12;
   if(!boxFree(x,y,true))continue;
   const r=TDA?spawnZed(x,y,{kind:i%3===0?'worker':'civ',keep:true}):raiderAt(x,y,{state:'guard',weapon:['pistol','shotgun','rifle','pistol','bat','shotgun','pipe','pistol'][i]});
   if(r){r.blackridge51=i;if(!TDA&&typeof militiaGear==='function')militiaGear(r);
    if(!TDA&&typeof blackridge52!=='undefined'&&blackridge52.occupier&&typeof FAC_LOOK!=='undefined'&&FAC_LOOK[blackridge52.occupier])r.fac=blackridge52.occupier
   }
  }
  active=true;
 }
 killRaider=function(r,...a){
  const key=r.blackridge51,out=kill(r,...a);
  if(Number.isInteger(key)&&valid()&&!raiders.includes(r)&&!state.dead.includes(key)){
   state.dead.push(key);
   if(count()===0)toast('Blackridge: occupation cleared. Report to Administration.');
  }
  return out
 };
 sharedTick=function(dt){
  spawn();
  const out=tick(dt);
  // Disappearing due to distance or sleep is not a victory: retry on next visit.
  if(active&&!state.claimed&&count()&&raiders.filter(r=>Number.isInteger(r.blackridge51)).length<count())active=false;
  if(state.online&&!online()){state.online=false;toast('Blackridge: power offline — fuel exhausted.')}
  return out
 };
 const costs=()=>({tower1:{scrap:engineer()?2:3},tower2:{scrap:engineer()?2:3},turbine:{repair_kit:engineer()?1:2},workshop:{scrap:engineer()?3:4,nails:2},yard:{scrap:engineer()?3:5,repair_kit:1}});
 const costText=c=>Object.entries(c).map(([id,n])=>n+' × '+(ITEMS[id]?.name||id)).join(' + ');
 function safe(st){return near(st)&&!raiders.some(r=>r.hp>0&&Math.hypot(r.x-player.x,r.y-player.y)<9*T)}
 function pay(c){if(!Object.entries(c).every(([id,n])=>countItem(id)>=n))return false;for(const [id,n] of Object.entries(c))takeItem(id,n);return true}
 function claim(st){
  if(!safe(st)||count()||state.claimed||crew()<2){toast('Blackridge: clear the occupation and recruit two available community members.');return false}
  state.claimed=true;state.crewAtClaim=crew();if(typeof blackridge52!=='undefined')blackridge52.onClaim();toast('Blackridge secured. Restore five systems to bring local power online.');return true
 }
 function repair(st){
  const c=costs()[st.id];if(!c||!state.claimed||state.done.includes(st.id)||!safe(st))return false;
  if(!pay(c)){toast('Missing materials: '+costText(c));return false}
  state.done.push(st.id);toast(st.name+' restored · '+state.done.length+'/5 systems');return true
 }
 function start(st){
  if(!safe(st)||!state.claimed||state.done.length!==5)return false;
  if(online()){toast('Blackridge already running.');return false}
  if(!pay({gascan:2})){toast('Bring two full fuel cans.');return false}
  state.online=true;state.fuelUntil=clock()+24;if(typeof grid53!=='undefined')grid53.sync();toast('Blackridge online for 24 game hours. Site lighting and devices powered.');return true
 }
 function panel(st){
  const acts=[];
  if(!state.claimed){
   acts.push([count()+' '+(typeof blackridge52!=='undefined'&&blackridge52.occupier?blackridge52.occupier:TDA?'infected':'raiders')+' remaining · '+crew()+'/2 available community members',null]);
   acts.push([st.id==='control'?'Secure Blackridge':'Report to Administration',st.id==='control'?()=>claim(st):null]);
  }else{
   acts.push(['Blackridge secured · Systems '+state.done.length+'/5 · '+(online()?'ONLINE':'OFFLINE'),null]);
   if(st.id==='control'){
    for(const r of stations.filter(q=>q.id!=='control'))acts.push([(state.done.includes(r.id)?'✓ ':'○ ')+r.name,null]);
    acts.push([online()?'Fuel remaining: '+Math.ceil(state.fuelUntil-clock())+'h':state.done.length===5?'Start local power · 2 full fuel cans':'Complete all five repairs',!online()&&state.done.length===5?()=>start(st):null]);
    if(online()&&state.fuelUntil-clock()<=48)acts.push(['Refuel +24h · 2 full fuel cans',()=>{if(safe(st)&&online()&&state.fuelUntil-clock()<=48&&pay({gascan:2})){state.fuelUntil+=24;if(typeof grid53!=='undefined')grid53.sync();toast('Blackridge fuel extended by 24 hours.')}else toast('Refueling unavailable or missing fuel.');panel(st)}]);
    if(typeof blackridge52!=='undefined')acts.push(...blackridge52.options(()=>panel(st)));
   }else{
    const c=costs()[st.id];
    acts.push([state.done.includes(st.id)?'System restored':'Repair: '+costText(c),state.done.includes(st.id)?null:()=>repair(st)]);
    if(engineer())acts.push(['Engineer: reduced material requirement',null]);
   }
  }
  acts.push(['Leave',()=>{}]);openActions(st.name,acts)
 }
 findTarget=function(){
  const t=oldTarget();if(t||!valid()||!player||driving)return t;
  const [fx,fy]=FACE[player.face]||[0,1],ix=player.x+fx*11,iy=player.y-3+fy*11;
  for(const st of stations){
   const x=site().x+st.x,y=site().y+st.y;
   if(Math.hypot(ix-x*T-8,iy-y*T-8)<14&&near(st))return {kind:'blackridge51',ref:{...st,x,y}};
  }return null
 };
 const use=interact;
 interact=function(...a){
  if(running&&!search&&!driving&&!player.onTower){
   const t=findTarget();if(t?.kind==='blackridge51'){const st=stations.find(s=>s.id===t.ref.id);panel(st);return}
  }return use(...a)
 };
 // Local power only: no global island/grid claim in this version.
 isPowered=function(o){return power(o)||(online()&&here(o.x,o.y))};
 function roomImage(r){
  if(roomArt.has(r.id))return roomArt.get(r.id);
  const c=document.createElement('canvas');c.width=r.w*T;c.height=r.h*T;
  const g=c.getContext('2d'),p=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  const wall='#5b6461',dark='#222a2a',steel='#838b82',floor='#424945',gold='#c9a46a';
  for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++){
   const solid=blackridge50.solid(site().x+r.x+x,site().y+r.y+y);
   p(x*T,y*T,T,T,solid?dark:floor);p(x*T+1,y*T+1,T-2,T-2,solid?wall:((x+y)%2?'#4c514b':'#545850'));
   if(solid){p(x*T+2,y*T+2,T-4,3,steel);p(x*T+2,y*T+11,T-4,3,'#343b39')}
  }
  if(r.id.startsWith('tower')){
   for(let x=1;x<r.w-1;x++){p(x*T,18,T,5,'#957259');p(x*T,19,T,2,'#c5a47c')}
   for(let y=2;y<r.h-2;y++){p(20,y*T,5,T,'#947458');p((r.w-2)*T+6,y*T,5,T,'#947458')}
  }
  function machine(u,v,w,h,col){
   const x=u*T,y=v*T,a=w*T,b=h*T;
   p(x+1,y+1,a-2,b-2,dark);p(x+3,y+3,a-6,b-5,col);p(x+4,y+4,a-8,2,steel);
   for(let k=7;k<a-5;k+=8){p(x+k,y+8,3,b-12,'#262f32');p(x+k,y+8,1,b-12,'#a6a99c')}
  }
  if(r.id==='turbine'){machine(3,2,7,2,'#40565a');machine(3,6,2,2,'#70634d');machine(8,6,2,2,'#70634d')}
  if(r.id==='workshop'||r.id==='control'){
   machine(2,2,5,1,r.id==='workshop'?'#8b674e':'#45676b');
   machine(2,4,1,2,'#535d56');machine(6,4,1,2,'#535d56');
  }
  const sx=(r.station[0]-r.x)*T,sy=(r.station[1]-r.y)*T;
  p(sx+1,sy+1,14,14,dark);p(sx+3,sy+3,10,7,'#6f8f83');p(sx+3,sy+12,3,2,gold);
  g.fillStyle=gold;g.font='bold 9px monospace';g.textAlign='center';g.fillText(r.name,c.width/2,12);
  roomArt.set(r.id,c);return c
 }
 function paint(g,x,y){
  if(!valid())return;
  const localX=player?(player.x/T-site().x):0,localY=player?((player.y-3)/T-site().y):0;
  for(const r of rooms){
   if(roomOpen(r)||roomAt(localX,localY)===r)g.drawImage(roomImage(r),x+r.x*T,y+r.y*T);
   else if(r.id==='workshop'||r.id==='control'){
    // Cedar 50 showed these interiors permanently; cover them until the door is open.
    const a=x+r.x*T,b=y+r.y*T;g.fillStyle='#293436';g.fillRect(a,b,r.w*T,r.h*T);
    for(let k=1;k<r.w;k++){g.fillStyle='#53605d';g.fillRect(a+k*T,b+3,2,r.h*T-6)}
    g.fillStyle='#d3a751';g.font='bold 10px monospace';g.textAlign='center';g.fillText(r.name,a+r.w*T/2,b+14);
   }
   const [u,v]=r.door;g.fillStyle='#d3a751';g.fillRect(x+u*T+2,y+v*T+13,12,2)
  }
  for(const st of stations){
   const r=rooms.find(q=>q.id===st.id);
   if(r&&!roomOpen(r)&&roomAt(localX,localY)!==r)continue;
   const a=x+st.x*T,b=y+st.y*T;g.fillStyle='#181f20';g.fillRect(a+3,b+3,10,10);
   g.fillStyle=state.done.includes(st.id)||st.id==='control'&&online()?'#80d49a':'#e4bb64';g.fillRect(a+5,b+5,6,6);
  }
  g.fillStyle='#23292a';g.fillRect(x+392,y+245,190,25);
  g.font='bold 12px monospace';g.textAlign='center';g.fillStyle=online()?'#86dba4':'#e4c58a';
  g.fillText(online()?'BLACKRIDGE ONLINE':state.claimed?'REPAIRS '+state.done.length+'/5':typeof blackridge52!=='undefined'&&blackridge52.occupier?'OCCUPIED':TDA?'INFECTED OCCUPATION':'RAIDER OCCUPATION',x+487,y+261);
 }
 function lose(){
  if(!state.claimed)return false;
  state.claimed=false;state.dead=[];state.done=state.done.filter(id=>id!=='yard'&&id!=='turbine');state.online=false;state.fuelUntil=0;state.crewAtClaim=0;active=false;
  return true
 }
 function status(){return {claimed:state.claimed,repaired:state.done.length,fuelUntil:state.fuelUntil}}
 function lights(cx,cy,bw,bh){
  if(!online())return [];
  return stations.map(st=>({x:(site().x+st.x)*T+8-cx,y:(site().y+st.y)*T+8-cy,r:65,a:.9,warm:.2})).filter(l=>l.x>-80&&l.y>-80&&l.x<bw+80&&l.y<bh+80)
 }
 return {paint,lights,rooms,stations,spawn,claim,repair,start,online,lose,status,get state(){return JSON.parse(JSON.stringify(state))},count};
})();
