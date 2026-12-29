// CEDAR 52 — Blackridge regional services, community posts and fictional contested ownership.
const blackridge52=(()=>{
 const slots=[
  {id:'opsA',name:'Operator A',kind:'operator',x:18,y:26},
  {id:'opsB',name:'Operator B',kind:'operator',x:17,y:26},
  {id:'guardA',name:'Guard A',kind:'guard',x:23,y:31},
  {id:'guardB',name:'Guard B',kind:'guard',x:43,y:18}
 ];
 const attackSpots=[[25,35],[22,35],[28,35],[49,16],[49,19],[50,22],[20,36],[30,36]];
 const fresh=()=>({feeders:[],next:0,warned:false,attack:null,occupier:null,history:[]});
 let state=fresh(),validRegions=[],regionByName=new Map(),fed=new Set(),staff=[],capacity=0,used=0,ready=false,elapsed=0;
 const build=buildWorld,save=serialize,load=applySave,tick=sharedTick,kill=killRaider,power=isPowered,job=sendToJob;
 const now=()=>day*24+time,site=()=>blackridge50.site;
 const valid=()=>!!site()&&window.WORLD?.mapId==='x';
 const controlled=()=>valid()&&blackridge51.status().claimed;
 const within=(n,r=72)=>valid()&&Math.hypot(n.x-(site().x+24)*T,n.y-(site().y+17)*T)<=r*T;
 const alive=n=>n&&n.role==='member'&&!n.dead&&n.alive!==false&&!n.squad&&!crewOf(n).away;
 const slotOf=n=>crewOf(n).job==='plant52'?slots.find(s=>s.id===crewOf(n).plant52):null;
 // Derived only. Keep the map's distance order, but check live power and repairs on demand.
 let operators=0;
 const supplied=[];
 const operatorCount=()=>operators;
 const guards=()=>staff.filter(e=>e.slot.kind==='guard');
 const costs=r=>r.kind==='city'?2:1;
 const info=()=>({claimed:controlled(),operators:operatorCount(),guards:staff.length-operators,capacity,used,ready:ready&&blackridge51.online(),active:activeNames(),configured:state.feeders.slice(),occupier:state.occupier,attack:state.attack?{...state.attack,dead:state.attack.dead.slice()}:null,next:state.next,warned:state.warned,history:state.history.slice()});
 const localControl=()=>valid()&&player&&!driving&&Math.hypot(player.x-(site().x+18)*T-8,player.y-(site().y+27)*T-12)<26&&!raiders.some(r=>r.hp>0&&Math.hypot(r.x-player.x,r.y-player.y)<9*T);
 Object.defineProperty(JOBS,'plant52',{value:'Blackridge duty',enumerable:false});
 function record(text){state.history.unshift('Day '+day+' · '+text);state.history=state.history.slice(0,12);toast('Blackridge: '+text)}
 function normalize(raw){
  const q=fresh();if(!raw||typeof raw!=='object')return q;
  q.feeders=[...new Set(Array.isArray(raw.feeders)?raw.feeders.filter(n=>typeof n==='string').slice(0,12):[])];
  q.next=Number.isFinite(raw.next)?Math.max(0,raw.next):0;q.warned=raw.warned===true;
  q.occupier=typeof raw.occupier==='string'?raw.occupier.slice(0,70):null;
  q.history=Array.isArray(raw.history)?raw.history.filter(x=>typeof x==='string').slice(0,12):[];
  const a=raw.attack;
  if(a&&Number.isFinite(a.deadline)&&Number.isInteger(a.total)&&a.total>0&&a.total<=8){
   q.attack={label:typeof a.label==='string'?a.label.slice(0,70):'Raiders',kind:['faction','horde','raiders'].includes(a.kind)?a.kind:'raiders',deadline:a.deadline,total:a.total,
    dead:[...new Set(Array.isArray(a.dead)?a.dead.filter(i=>Number.isInteger(i)&&i>=0&&i<a.total):[])]};
  }
  return q
 }
 function indexRegions(){
  regionByName.clear();validRegions=[];if(!valid())return;
  validRegions=regions.map((r,i)=>{
   const [cx,cy]=regionCenter(r);return {id:i,name:r.name,kind:r.kind,cx,cy,dist:Math.hypot(cx-site().x-24,cy-site().y-17)}
  }).filter(r=>r.kind==='city'||r.kind==='town').sort((a,b)=>a.dist-b.dist||a.id-b.id);
  for(const r of validRegions)regionByName.set(r.name,r);
 }
 function resetSupply(){
  staff.length=supplied.length=0;fed.clear();operators=used=capacity=0;ready=false
 }
 function recalc(){
  resetSupply();
  if(!controlled())return;
  const occupied=new Set();
  for(const n of members()){
   if(!alive(n))continue;
   const slot=slotOf(n);
   if(slot&&!occupied.has(slot.id)&&within(n,30)){occupied.add(slot.id);staff.push({n,slot})}
  }
  updateSupply()
 }
 function updateSupply(){
  let bonus=0;
  for(const e of staff)if(e.slot.kind==='operator'){
   operators++;if(crewOf(e.n).skills?.includes('Mechanics'))bonus++
  }
  ready=operators===2;
  if(!ready)return;
  capacity=4+bonus;
  for(const name of state.feeders){
   const r=regionByName.get(name);if(!r||used+costs(r)>capacity)continue;
   fed.add(r.id);used+=costs(r)
  }
  if(fed.size)for(const r of validRegions)if(fed.has(r.id))supplied.push(r)
 }
 const connected=id=>typeof grid53==='undefined'||grid53.connected(id);
 function activeNames(){
  const names=[];
  if(supplied.length&&blackridge51.online())for(const r of supplied)if(connected(r.id))names.push(r.name);
  return names
 }
 function regionPowered(id){return fed.has(id)&&blackridge51.online()&&connected(id)}
 function regionFor(x,y){
  if(!Number.isInteger(x)||!Number.isInteger(y)||!inB(x,y))return -1;
  const cell=idx(x,y),b=buildings[bld[cell]];
  if(b&&(b.bunker||b.private42))return -1;
  // Off-map stacked floors and shelters do not get regional grid power.
  if(typeof P2!=='undefined'&&P2&&x>=P2.x0&&x<=P2.x1&&y>=P2.y0&&y<=P2.y1)return -1;
  return regionId[cell]
 }
 function tilePowered(x,y){return fed.size!==0&&regionPowered(regionFor(x,y))}
 function buildingPowered(b){
  if(!fed.size||!b||b.bunker||b.private42)return false;
  return tilePowered(b.x+(b.w>>1),b.y+(b.h>>1))
 }
 isPowered=function(o){return power(o)||!!o&&tilePowered(o.x,o.y)};
 function postPoint(slot){
  const pt=site();if(!pt)return null;
  for(let r=0;r<=2;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
   const x=pt.x+slot.x+dx,y=pt.y+slot.y+dy;
   if(x<pt.x+1||x>=pt.x+47||y<pt.y+1||y>=pt.y+33||doors.has(idx(x,y)))continue;
   if(slot.kind==='operator'&&(x<pt.x+15||x>pt.x+21||y<pt.y+24||y>pt.y+29))continue;
   if(boxFree(x*T+8,y*T+12,true))return [x*T+8,y*T+12]
  }
  return null
 }
 function post(n){
  const s=slotOf(n);if(!controlled()||!s)return false;
  const p=postPoint(s);if(!p)return false;
  n.state='guard';[n.hx,n.hy]=p;n.wp=null;n.t=0;return true
 }
 sendToJob=function(n,...args){if(post(n))return;return job(n,...args)};
 function eligible(n){return alive(n)&&crewOf(n).job!=='store45'&&crewOf(n).job!=='plant52'}
 function assign(id,slotId){
  if(!controlled()||!BASE||!localControl())return false;
  const n=members().find(n=>n.id===id),slot=slots.find(s=>s.id===slotId);
  if(!slot||!eligible(n)||members().some(n=>alive(n)&&slotOf(n)?.id===slotId))return false;
  const p=postPoint(slot);if(!p)return false;
  const c=crewOf(n);c.plantPrev52=c.job;c.job='plant52';c.plant52=slotId;
  post(n);[n.x,n.y]=p;n.foe=null;recalc();if(typeof grid53!=='undefined')grid53.sync();record(n.name+' assigned as '+slot.name+'.');return true
 }
 function release(n,retreat=false){
  const c=crewOf(n);if(c.job!=='plant52')return false;
  c.job=Object.keys(JOBS).includes(c.plantPrev52)?c.plantPrev52:'guard';delete c.plantPrev52;delete c.plant52;
  if(n.dead||n.role!=='member')return true;
  job(n);
  if(retreat&&BASE&&!n.dead&&n.alive!==false){
   // Simulated transfer back to the community, only to a walkable location.
   const tx=Math.floor(BASE.x/T),ty=Math.floor((BASE.y-3)/T);
   outer:for(let r=1;r<=8;r++)for(let y=ty-r;y<=ty+r;y++)for(let x=tx-r;x<=tx+r;x++){
    if(boxFree(x*T+8,y*T+12,true)){n.x=x*T+8;n.y=y*T+12;n.wp=null;break outer}
   }
  }
  return true
 }
 function recall(id){
  if(!controlled()||!localControl())return false;
  const n=members().find(n=>n.id===id);if(!n||!release(n,true))return false;
  recalc();if(typeof grid53!=='undefined')grid53.sync();record(n.name+' returned to community duty.');return true
 }
 function reconcile(){
  // Called only while controlled. Gather the validated posts during this NPC pass.
  resetSupply();
  const seen=new Set();
  for(const n of npcs){
   if(CREW[n.id]?.job!=='plant52')continue;
   const s=slotOf(n);
   if(!alive(n)||!s||seen.has(s.id)){release(n,!n.dead&&n.role==='member');continue}
   seen.add(s.id);
   // A direct "Follow me" or another guard command cancels the plant assignment.
   const p=postPoint(s);
   if(!p){release(n,false);continue}
   if(n.state!=='guard'||Math.hypot(n.hx-p[0],n.hy-p[1])>T*2){
    const c=crewOf(n);c.job=n.state==='follow'?'follow':'guard';delete c.plantPrev52;delete c.plant52;continue
   }
   if(within(n,30))staff.push({n,slot:s})
  }
  updateSupply()
 }
 function toggle(name){
  if(!controlled()||!localControl()||!regionByName.has(name))return false;
  if(state.feeders.includes(name)){state.feeders=state.feeders.filter(n=>n!==name);recalc();return true}
  const load=state.feeders.reduce((a,n)=>a+(regionByName.has(n)?costs(regionByName.get(n)):0),0);
  if(!ready||load+costs(regionByName.get(name))>capacity){toast('No available grid capacity. Two operators are required.');return false}
  state.feeders.push(name);recalc();return true
 }
 function onClaim(){
  state.occupier=null;state.attack=null;state.next=now()+72;state.warned=false;recalc();
 }
 function chooseAttacker(){
  if(TDA)return {kind:'horde',label:'Infected'};
  const candidates=typeof allFactions==='function'?allFactions().filter(f=>f!==FAC.member&&FAC_SITES.some(s=>s.fac===f&&siteAlive(s))):[];
  if(candidates.length)return {kind:'faction',label:candidates[(Math.floor(day)+state.history.length)%candidates.length]};
  return {kind:'raiders',label:'Raiders'}
 }
 function remaining(){return state.attack?state.attack.total-state.attack.dead.length:0}
 function startAttack(){
  if(!controlled()||state.attack)return false;
  const a=chooseAttacker();state.attack={...a,deadline:now()+8,total:a.kind==='horde'?8:6,dead:[]};
  record(a.label+' contest the plant. Defend within 8 game hours.');return true
 }
 function clearAttackActors(){
  const first=raiders.findIndex(r=>Number.isInteger(r.blackridge52));
  if(first<0)return;
  const keep=raiders.slice(0,first);
  for(let i=first+1;i<raiders.length;i++)if(!Number.isInteger(raiders[i].blackridge52))keep.push(raiders[i]);
  raiders=keep
 }
 function spawnAttack(){
  // At most eight attack slots. Identify existing actors in one pass.
  const a=state.attack;let occupied=0;
  for(const r of raiders)if(Number.isInteger(r.blackridge52)&&r.blackridge52>=0&&r.blackridge52<a.total)occupied|=1<<r.blackridge52;
  for(let i=0;i<a.total;i++){
   if(a.dead.includes(i)||(occupied&(1<<i)))continue;
   const [u,v]=attackSpots[i],pt=site();let pos=null;
   for(let r=0;r<=4&&!pos;r++)for(let dy=-r;dy<=r&&!pos;dy++)for(let dx=-r;dx<=r&&!pos;dx++){
    const x=(pt.x+u+dx)*T+8,y=(pt.y+v+dy)*T+12;
    if(boxFree(x,y,true)&&!raiders.some(e=>Math.hypot(e.x-x,e.y-y)<8)&&Math.hypot(player.x-x,player.y-y)>3*T)pos=[x,y]
   }
   if(!pos)continue;
   const [x,y]=pos,r=a.kind==='horde'?spawnZed(x,y,{kind:'civ',keep:true,state:'search',tx:(pt.x+24)*T,ty:(pt.y+17)*T}):raiderAt(x,y,{state:'raid',tx:(pt.x+24)*T,ty:(pt.y+17)*T,weapon:i%2?'pistol':'shotgun'});
   if(r){r.blackridge52=i;if(a.kind!=='horde'){if(typeof militiaGear==='function')militiaGear(r);if(a.kind==='faction')r.fac=a.label}}
  }
 }
 function defense(){
  return guards().reduce((n,e)=>n+2+(typeof WEAPONS!=='undefined'&&WEAPONS[e.n.weapon]?.ranged?2:0)+(crewOf(e.n).skills?.includes('Shooting')?1:0),0);
 }
 function resolve(won){
  if(!state.attack)return;
  const a=state.attack;clearAttackActors();state.attack=null;state.warned=false;
  if(won){state.next=now()+72;record('Defense successful against '+a.label+'.');return}
  state.occupier=a.label;state.next=0;
  for(const n of npcs)if(CREW[n.id]?.job==='plant52')release(n,true);
  blackridge51.lose();recalc();record(a.label+' took control. Regional power interrupted. Reclaim Blackridge.')
 }
 function advance(){
  if(!valid())return;
  if(!controlled()){if(staff.length||fed.size)resetSupply();return}
  const wasReady=ready;reconcile();
  if(wasReady&&!ready&&state.feeders.length)record('Regional service suspended: operator vacancy.');
  if(!state.next&&!state.attack)state.next=now()+72;
  if(!state.attack&&now()>=state.next)startAttack();
  else if(!state.attack&&!state.warned&&state.next-now()<=12){state.warned=true;record('Scouts report a threat in the next 12 hours.')}
  const a=state.attack;if(!a)return;
  if(!remaining()){resolve(true);return}
  if(now()>=a.deadline){
   // If the player is away, staffed defense is simulated; on-site victory requires clearing the attackers.
   resolve(!within(player,68)&&defense()>=remaining());return
  }
  if(within(player,68))spawnAttack();else if(!within(player,90))clearAttackActors()
 }
 killRaider=function(r,...args){
  const key=r.blackridge52,out=kill(r,...args);
  if(state.attack&&Number.isInteger(key)&&!raiders.includes(r)&&!state.attack.dead.includes(key)){state.attack.dead.push(key);if(!remaining())resolve(true)}
  return out
 };
 // Plant combatants must be hostile to community members even if player is unaffiliated.
 if(typeof facHostile==='function'){
  const hostile=facHostile;
  facHostile=function(a,b){
   if(a&&b&&(Number.isInteger(a.blackridge52)||Number.isInteger(a.blackridge51)&&state.occupier)&&(b===player||b.role==='member'))return true;
   if(a&&b&&(Number.isInteger(b.blackridge52)||Number.isInteger(b.blackridge51)&&state.occupier)&&(a===player||a.role==='member'))return true;
   return hostile(a,b)
  }
 }
 sharedTick=function(dt){const ret=tick(dt);elapsed+=dt;if(elapsed>=.5){elapsed=0;advance()}return ret};
 buildWorld=function(...args){state=fresh();elapsed=0;const ret=build(...args);indexRegions();resetSupply();return ret};
 serialize=function(...args){const s=save(...args);if(valid())s.blackridge52=JSON.parse(JSON.stringify(state));return s};
 applySave=function(s,...args){
  const ret=load(s,...args);state=normalize(s.blackridge52);indexRegions();
  state.feeders=state.feeders.filter(n=>regionByName.has(n));if(!controlled())state.attack=null;elapsed=0;recalc();return ret
 };
 function staffing(back){
  recalc();const acts=[['Two operators are required for regional service. Guards defend the compound. Transfers are simulated.',null]];
  const rosterMembers=members();
  for(const slot of slots){
   const n=rosterMembers.find(n=>alive(n)&&slotOf(n)?.id===slot.id);
   acts.push([slot.name+' · '+(n?.name||'Vacant'),n?()=>{recall(n.id);staffing(back)}:()=>roster(slot,back)])
  }
  acts.push(['Back',back]);openActions('BLACKRIDGE / STAFF',acts)
 }
 function roster(slot,back){
  const acts=[[slot.name+' · choose available community member',null]];
  for(const n of members().filter(eligible))acts.push([n.name+' · '+(crewOf(n).skills||[]).join(', '),()=>{if(!assign(n.id,slot.id))toast('Assignment unavailable. You need a base and a safe control room.');staffing(back)}]);
  if(acts.length===1)acts.push(['No available members; recruit someone or release a shop worker first.',null]);
  acts.push(['Back',()=>staffing(back)]);openActions('BLACKRIDGE / ROSTER',acts)
 }
 function gridMenu(back,offset=0){
  recalc();const configured=state.feeders.reduce((v,n)=>v+(regionByName.has(n)?costs(regionByName.get(n)):0),0);
  const acts=[[operatorCount()+'/2 operators · '+configured+'/'+capacity+' circuit capacity · '+(blackridge51.online()?'Generation online':'Generation offline'),null],
   ['Town = 1 capacity, City = 2. Open Field work to restore new circuits.',null]];
  for(const r of validRegions.slice(offset,offset+8)){
   const selected=state.feeders.includes(r.name),on=regionPowered(r.id);
   acts.push([(on?'● ':selected?'○ ':'＋ ')+r.name+' · '+r.kind+' ('+costs(r)+')',()=>{if(toggle(r.name)&&typeof grid53!=='undefined'&&!selected){grid53.sync();grid53.overview(()=>gridMenu(back,offset));return}if(typeof grid53!=='undefined')grid53.sync();gridMenu(back,offset)}])
  }
  if(offset>0)acts.push(['Previous towns',()=>gridMenu(back,Math.max(0,offset-8))]);
  if(offset+8<validRegions.length)acts.push(['More towns',()=>gridMenu(back,offset+8)]);
  acts.push(['Back',back]);openActions('BLACKRIDGE / REGIONAL GRID',acts)
 }
 function defenseMenu(back){
  const a=state.attack;
  openActions('BLACKRIDGE / SECURITY',[[a?a.label+' · '+remaining()+' remaining · '+Math.max(0,Math.ceil(a.deadline-now()))+'h left':state.next?'Estimated next threat in '+Math.max(0,Math.ceil(state.next-now()))+'h':'First threat not scheduled yet',null],
   ['Posted guards: '+guards().length+'/2 · Defense score '+defense(),null],
   ['If away at deadline, a defense score equal to remaining enemies holds the plant.',null],
   ...state.history.slice(0,5).map(x=>[x,null]),['Back',back]])
 }
 function options(back){
  if(!controlled())return [];
  recalc();
  return [
   ['Personnel · '+operatorCount()+'/2 operators · '+guards().length+'/2 guards',()=>staffing(back)],
   ['Regional grid · '+activeNames().length+' powered settlements',()=>gridMenu(back)],
   ...(typeof grid53==='undefined'?[]:[['Field work & energy contracts',()=>grid53.overview(back)]]),
   ['Security · '+(state.attack?'CONTESTED':state.warned?'WARNING':'Monitoring'),()=>defenseMenu(back)]
  ]
 }
 function drawGrid(g,ox,oy,s,dpr=1){
  if(!valid())return;
  const pt=site(),sx=ox+(pt.x+24)*s,sy=oy+(pt.y+17)*s;
  g.save();g.lineWidth=Math.max(1,1.4*dpr);
  for(const name of state.feeders){
   const r=regionByName.get(name);if(!r)continue;
   const x=ox+r.cx*s,y=oy+r.cy*s,on=regionPowered(r.id);
   g.strokeStyle=on?'#69d4aa':'#9a9174';g.setLineDash(on?[]:[4*dpr,4*dpr]);g.beginPath();g.moveTo(sx,sy);if(typeof grid53!=='undefined')for(const o of grid53.points(name))g.lineTo(ox+(o.x+o.w/2)*s,oy+(o.y+.5)*s);g.lineTo(x,y);g.stroke();
   g.setLineDash([]);g.fillStyle=on?'#8af0ba':'#b4a58b';g.beginPath();g.arc(x,y-10*dpr,3.4*dpr,0,Math.PI*2);g.fill()
  }
  if(state.attack){g.strokeStyle='#f1855c';g.lineWidth=2*dpr;g.beginPath();g.arc(sx,sy,12*dpr,0,Math.PI*2);g.stroke()}
  g.restore()
 }
 return {assign,recall,toggle,recalc,advance,onClaim,regionPowered,tilePowered,buildingPowered,drawGrid,options,info,eligible,defense,startAttack,resolve,get regions(){return validRegions.slice()},get occupier(){return state.occupier},get attack(){return state.attack}};
})();
