// Cedar 53. Field sites do not consume object IDs from the existing save format.
const grid53=(()=>{
 const build=buildWorld,load=applySave,save=serialize,tick=sharedTick,use=useDevice;
 const grid=blackridge52,plant=blackridge51,period=6*60,life=96*60;
 const clock=()=>Math.floor((day*24+time)*60+1e-6);
 const routes=new Map(),units=[],ids=new Map();
 let pending=null,focus='',journal=[],last=null,active=[],end=0;
 const valid=()=>window.WORLD?.mapId==='x'&&!!blackridge50.site;
 const clean=(x,max=1e9)=>Number.isSafeInteger(x)&&x>=0?Math.min(x,max):0;
 const kinds=['tower','substation'],names=['Transmission tower','Substation'];
 const next=q=>!q.line?0:!q.sub||q.wear>=life?1:-1;
 const preventive=q=>q.line&&q.sub&&q.wear>=life-720&&q.wear<life;
 const connected=id=>ids.has(id)&&next(ids.get(id))<0;
 const selected=q=>grid.info().configured.includes(q.name);
 const control=()=>valid()&&plant.status().claimed&&player&&!driving&&Math.hypot(player.x-(blackridge50.site.x+18)*T-8,player.y-(blackridge50.site.y+27)*T-12)<26;
 const at=o=>o&&player&&!driving&&Math.hypot(Math.max(0,Math.abs(player.x/T-o.x-o.w/2)-o.w/2),Math.max(0,Math.abs((player.y-3)/T-o.y-.5)-.5))<1.45;
 const record=t=>{journal.unshift('Day '+day+' · '+t);journal.length=Math.min(12,journal.length)};
 function factions(){
  return [...new Set(FAC_SITES.filter(s=>siteAlive(s)&&s.fac&&s.fac!==FAC.member&&rep(s.fac)>=0).map(s=>s.fac))]
 }
 const localPrice=q=>q.kind==='city'?30:18;
 const quote=(q,n)=>localPrice(q)+(n===8?10:6);
 const price=q=>q.deal56?.rate??(localPrice(q)+(q.buyer&&q.buyer!==q.name?6:0));
 function negotiate(q,buyer,periods){
  if(!q||routes.get(q.name)!==q||q.buyer||![4,8].includes(periods)||!factions().includes(buyer)||buyer===q.name)return false;
  if(periods===8&&rep(buyer)<10)return false;
  if(!sign(q,buyer))return false;
  q.deal56={periods,done:0,rate:quote(q,periods)};
  record(q.name+' · '+buyer+' · '+periods*6+'h at $'+q.deal56.rate+'/6h');return true
 }
 function settle(q,n){
  const d=q.deal56;if(!d)return;
  d.done+=n;
  if(d.done<d.periods)return;
  const f=q.buyer,prev=rep(f);
  addRep(f,d.periods/2);
  const msg=q.name+' · '+f+' paid $'+(d.periods*d.rate)+' in total · Rep +'+(rep(f)-prev);
  q.buyer=null;q.deal56=null;q.partial=0;
  record(msg);toast(msg)
 }
 function dealData(q,buyer=q.buyer,periods=q.deal56?.periods||4){
  const done=q.deal56?.done||0;
  return {buyer,name:q.name,rate:quote(q,periods),periods,done,partial:q.partial,rep:rep(buyer),
    paused:!!q.buyer&&(!grid.regionPowered(q.id)||!factions().includes(buyer))}
 }
 function dealCard(q,buyer,periods){
  const el=document.getElementById('act-list'),wrap=document.createElement('div'),cv=document.createElement('canvas');
  cv.width=1040;cv.height=308;cv.style.cssText='display:block;width:100%;height:auto;border-radius:5px';
  const g=cv.getContext('2d');g.scale(2,2);contractArt56.draw(g,dealData(q,buyer,periods));
  wrap.className='route53';wrap.append(cv);el.prepend(wrap);el.scrollTop=0
 }
 function offers(q,f,back,n=4){
  const rate=quote(q,n),total=rate*n,allowed=factions().includes(f),long=n===8;
  const rows=[['Supply '+f+' via '+q.name+' · Reputation '+rep(f),null],
   [n*6+' supplied hours · $'+rate+' every 6h · $'+total+' total · +'+n/2+' rep on completion (max 100)',null],
   ['Power cuts pause progress. Cancellation keeps payments but loses partial hours and the reputation bonus.',null]];
  if(!allowed)rows.push(['Requires a standing stronghold, nonnegative reputation and a faction other than your own.',null]);
  else{
   if(!long||rep(f)>=10)rows.push(['Accept '+n*6+'h agreement',()=>{if(!negotiate(q,f,n))toast('Offer unavailable.');back()}]);
   else rows.push(['48h requires reputation 10.',null]);
   rows.push([long?'Review 24h terms':'Review 48h terms · Rep 10',()=>offers(q,f,back,long?4:8)],
    ['Continuous supply · $'+quote(q,4)+'/6h · No rep bonus',()=>{if(!sign(q,f))toast('Contract unavailable.');back()}])
  }
  rows.push(['Back',back]);openActions('BLACKRIDGE / NEGOTIATE',rows);dealCard(q,f,n)
 }
 function sign(q,buyer){
  if(!control()||!BASE||routes.get(q.name)!==q||!selected(q)||(buyer!==null&&next(q)!==-1))return false;
  if(buyer!==null&&buyer!==q.name&&!factions().includes(buyer))return false;
  if(q.buyer===buyer)return false;
  account();q.buyer=buyer;q.partial=0;q.deal56=null;
  record(q.name+' · '+(buyer?'Contract with '+buyer:'Contract closed'));snapshot();return true
 }
 // Charge previously delivered minutes once, including sleep and partial fuel periods.
 function snapshot(){
  active=[];last=clock();end=0;
  if(!valid()||!plant.online())return;
  end=Math.floor(plant.status().fuelUntil*60+1e-6);
  if(grid.attack)end=Math.min(end,Math.floor(grid.attack.deadline*60));
  let buyers;
  for(const n of grid.info().active){
   const q=routes.get(n);if(!q||next(q)>=0)continue;
   const paid=!!(BASE&&q.buyer&&(q.buyer===n||(buyers??=factions()).includes(q.buyer)));
   active.push({q,paid})
  }
 }
 function account(){
  if(last===null)return;
  const stamp=clock(),delta=Math.min(stamp,end)-last;last=stamp;
  if(delta<=0||!valid())return;
  for(const {q,paid} of active){
   const m=Math.min(delta,life-q.wear);if(m<=0)continue;
   q.wear+=m;
   if(paid&&BASE&&q.buyer){
    q.partial+=m;
    const batches=Math.min(Math.floor(q.partial/period),q.deal56?q.deal56.periods-q.deal56.done:Infinity);
    if(batches){
     const value=batches*price(q),market=community45.market();
     if(Number.isSafeInteger(market.cash+value)){
      market.cash+=value;q.earned+=value;q.partial%=period;
      record(q.name+' · '+q.buyer+' paid $'+value);settle(q,batches)
     }
    }
   }
   if(q.wear>=life){focus=q.name;record(q.name+' · Service due');toast(q.name+' offline. Service the substation on map M.')}
   else if(q.wear>=life-720&&q.wear-m<life-720)toast(q.name+' · 12 hours until service.')
  }
 }
 // Flood fill the same walk grid as the NPC pathfinder, from the plant's south gate.
 function reachable(){
  const flags=new Uint8Array(N),queue=new Int32Array(N),p=blackridge50.site;
  let a=0,b=0;
  for(let x=21;x<=26;x++){const i=idx(p.x+x,p.y+33);if(walk[i]){flags[i]=1;queue[b++]=i}}
  function add(i){if(!flags[i]&&walk[i]){flags[i]=1;queue[b++]=i}}
  while(a<b){const i=queue[a++],x=i%W;if(x)add(i-1);if(x+1<W)add(i+1);if(i>=W)add(i-W);if(i+W<N)add(i+W)}
  return flags
 }
 function install(s){
  routes.clear();units.length=0;ids.clear();last=null;active=[];focus='';journal=[];
  if(!valid())return;
  const old=s?.grid53,source=Array.isArray(old?.lines)?old.lines:[],existing=s?.blackridge52?.feeders||[];
  const island=reachable(),avoid=new Set(),occupied=new Set(),p=blackridge50.site;
  function avoidAt(x,y,r=2){occupied.add(idx(x,y));for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)avoid.add(idx(x+i,y+j))}
  const block=(x,y)=>avoidAt(Math.floor(x/T),Math.floor(y/T));
  for(const n of [...vehicles,...npcs])block(n.x,n.y);
  for(const [x,y] of s?.veh||[])block(x,y);
  for(const n of s?.placed||[])avoidAt(n.x,n.y);
  for(const [,x,y] of s?.built||[])avoidAt(x,y);
  if(s?.p)avoidAt(Math.floor(s.p.x/T),Math.floor(s.p.y/T),0);
  for(const n of s?.npcs||[])if(!n.dead)avoidAt(Math.floor(n.x/T),Math.floor(n.y/T),0);
  function fit(x,y,w,saved=false){
   if(x<3||y<5||x+w+3>W||y+3>H||Math.abs(x-p.x-24)<30&&Math.abs(y-p.y-17)<23)return false;
   for(let j=-1;j<=1;j++)for(let i=-1;i<=w;i++){
    const k=idx(x+i,y+j);
    if(!island[k]||objGrid[k]||bld[k]>=0||doors.has(k)||reserved?.[k])return false;
    if(saved ? (!j&&i>=0&&i<w&&occupied.has(k)) : avoid.has(k))return false;
    if(!j&&i>=0&&i<w&&![TL.GRASS,TL.FOREST,TL.PARK,TL.DIRT,TL.FIELD].includes(map[k]))return false
   }
   return true
  }
  function spot(tx,ty,w,prior){
   if(Array.isArray(prior)&&Number.isInteger(prior[0])&&Number.isInteger(prior[1])&&fit(prior[0],prior[1],w,true))return prior;
   tx=Math.round(tx);ty=Math.round(ty);
   for(let d=0;d<=160;d++)for(let i=-d;i<=d;i++){
    if(fit(tx+i,ty+d,w))return [tx+i,ty+d];
    if(fit(tx+i,ty-d,w))return [tx+i,ty-d];
    if(fit(tx+d,ty+i,w))return [tx+d,ty+i];
    if(fit(tx-d,ty+i,w))return [tx-d,ty+i]
   }
  }
  for(const r of grid.regions){
   const src=source.find(row=>row?.name===r.name),legacy=!old&&Array.isArray(existing)&&existing.includes(r.name);
   const q={name:r.name,id:r.id,kind:r.kind,line:legacy||src?.line===true,sub:legacy||src?.sub===true,
    wear:clean(src?.wear,life),partial:clean(src?.partial,period-1),earned:clean(src?.earned),
    buyer:typeof src?.buyer==='string'&&[r.name,...FAC_SITES.map(s=>s.fac)].includes(src.buyer)?src.buyer:null,points:[]};
   const d=src?.deal56;
   q.deal56=null;
   if(q.buyer&&q.buyer!==q.name&&d){
    if([4,8].includes(d.periods)&&Number.isInteger(d.done)&&d.done>=0&&d.done<d.periods)
     q.deal56={periods:d.periods,done:d.done,rate:quote(q,d.periods)};
    else{q.buyer=null;q.partial=0}
   }
   for(let k=0;k<2;k++){
    const w=k?4:2,f=k?.93:.5,xy=spot(p.x+24+(r.cx-p.x-24)*f,p.y+17+(r.cy-p.y-17)*f,w,src?.points?.[k]);
    if(!xy)break;
    const [x,y]=xy;avoidAt(x,y,7);for(let i=1;i<w;i++)occupied.add(idx(x+i,y));
    q.points.push({type:'field53',name:r.name,part:k,x,y,w,h:1,solid:true,sortY:(y+1)*T-2})
   }
   if(q.points.length!==2)continue;
   routes.set(r.name,q);ids.set(r.id,q);
   for(const o of q.points){
    units.push(o);
    for(let i=0;i<o.w;i++){objGrid[idx(o.x+i,o.y)]=o;refreshWalk(o.x+i,o.y)}
   }
  }
  if(routes.has(old?.focus))focus=old.focus;
  if(Array.isArray(old?.journal))journal=old.journal.filter(x=>typeof x==='string').slice(0,12)
 }
 function serializeLines(){
  return {focus,journal:journal.slice(),lines:[...routes.values()].map(q=>({...q,deal56:q.deal56?{...q.deal56}:null,points:q.points.map(o=>[o.x,o.y])}))}
 }
 function repair(o){
  const q=routes.get(o?.name);
  if(!q||q.points[o.part]!==o||!at(o)||!plant.status().claimed)return false;
  if(o.part===1&&typeof service55!=='undefined'&&service55.reserved(q.name)){toast('Technician already assigned.');return false}
  account();
  const early=o.part===1&&preventive(q);
  if(next(q)!==o.part&&!early)return false;
  const item=o.part?'repair_kit':'scrap',num=o.part?1:3;
  if(countItem(item)<num){toast(o.part?'Bring one repair kit.':'Bring 3 scrap metal.');return false}
  takeItem(item,num);
  if(o.part){q.sub=true;q.wear=0}else q.line=true;
  focus=q.name;snapshot();
  const msg=q.name+' · '+(early?'Preventive service completed':o.part?'Circuit restored':'Tower restored. Visit the substation.');
  record(msg);toast(msg);return true
 }
 function field(o){
  const q=routes.get(o.name);if(!q)return;
  const k=next(q),rows=[[q.name+' · '+status(q),null]];
  if(!plant.status().claimed)rows.push(['Secure Blackridge before field work.',null]);
  else if(k===o.part)rows.push([k?'Service substation · 1 repair kit':'Restore transmission tower · 3 scrap',()=>repair(o)]);
  else if(o.part===1&&preventive(q))rows.push(['Preventive service · 1 repair kit · Reset to 96h',()=>repair(o)]);
  if(k>=0&&k!==o.part)rows.push(['Locate '+names[k]+' on M',()=>track(q)]);
  if(typeof cargo57!=='undefined')cargo57.field(o,rows);
  if(k<0)rows.push(['Return to Admin / Control to manage service and contracts.',null]);
  rows.push(['Leave',()=>{}]);openActions(names[o.part],rows)
 }
 function status(q){
  if(!q.line)return 'Tower needs repair';
  if(!q.sub)return 'Substation needs repair';
  if(q.wear>=life)return 'Service due';
  return (grid.regionPowered(q.id)?'Online':'Standby')+' · '+Math.ceil((life-q.wear)/60)+'h to service'
 }
 function track(q){
  focus=q.name;
  const k=next(q),o=q.points[k<0?1:k];
  toast(names[o.part]+' · '+q.name+' · '+o.x+', '+o.y+' · M')
 }
 function overview(back,offset=0){
  const configured=grid.info().configured,ls=[...routes.values()].filter(q=>configured.includes(q.name));
  const rows=[['Select destinations in Regional grid. Field work requires 3 scrap and 1 repair kit per new line.',null]];
  for(const q of ls.slice(offset,offset+6))rows.push([q.name+' · '+status(q)+(q.buyer?' · $'+price(q)+'/6h':''),()=>details(q,()=>overview(back,offset))]);
  if(!ls.length)rows.push(['No selected circuits.',null]);
  if(offset)rows.push(['Previous',()=>overview(back,offset-6)]);
  if(offset+6<ls.length)rows.push(['Next',()=>overview(back,offset+6)]);
  rows.push(['Energy receipts',()=>ledger(()=>overview(back,offset))],['Back',back]);
  openActions('BLACKRIDGE / FIELD WORK',rows)
 }
 function details(q,back){
  const k=next(q),o=q.points[k<0?1:k],rows=[[status(q),null],
   ['Tower · '+q.points[0].x+', '+q.points[0].y+'    /    Substation · '+q.points[1].x+', '+q.points[1].y,null],
   ['Track '+names[o.part]+' on M',()=>track(q)]];
  if(k>=0)rows.push([k?'Bring 1 repair kit.':'Bring 3 scrap, then 1 repair kit for the substation.',null]);
  if(q.buyer){
   const suspended=q.buyer!==q.name&&!factions().includes(q.buyer);
   rows.push([[q.buyer,suspended?'Suspended':'$'+price(q)+' per 6h',q.partial+'/360 min','$'+q.earned+' line lifetime'].join(' · '),null],
   ['End contract and discard incomplete period',()=>{sign(q,null);details(q,back)}])
  }else if(k<0){
   rows.push(['Choose a buyer. Only supplied hours count. Factions need a live stronghold and nonnegative reputation.',null]);
   rows.push(['Supply '+q.name+' · $'+localPrice(q)+'/6h · Continuous',()=>{if(!sign(q,q.name))toast('Contract unavailable.');details(q,back)}]);
   for(const f of new Set(FAC_SITES.map(s=>s.fac).filter(f=>f&&f!==FAC.member)))
    rows.push(['Negotiate · '+f+' · Rep '+rep(f),()=>offers(q,f,()=>details(q,back))])
  }
  if(q.deal56)rows.push([q.deal56.done+'/'+q.deal56.periods+' periods · +'+q.deal56.periods/2+' rep on completion (max 100)',null]);
  rows.push(['Back',back]);openActions(q.name+' / POWER',rows);
  if(q.deal56)dealCard(q);else showDiagram(q)
 }
 function report(){
  const info=grid.info(),allowed=new Set(factions()),items=[];
  let daily=0,earned=0,due=0,paying=0;
  for(const q of routes.values()){
   earned+=q.earned;
   if(q.wear>=life)due++;
   if(!q.buyer)continue;
   const reason=!BASE?'No base':!info.claimed?'Plant lost':!info.configured.includes(q.name)?'Disconnected':
    next(q)>=0?'Service due':info.operators<2?'Missing operator':!plant.online()?'No fuel':
    !grid.regionPowered(q.id)?'Capacity limit':q.buyer!==q.name&&!allowed.has(q.buyer)?'Buyer suspended':'';
   if(!reason){paying++;daily+=Math.min(4,q.deal56?q.deal56.periods-q.deal56.done:4)*price(q)}
   items.push({q,reason})
  }
  // Replacement values are advisory. The game already consumes fuel and kits as items.
  const fuel=plant.online()?2*PRICE.gascan:0,parts=info.active.length*PRICE.repair_kit/4;
  return {cash:BASE?community45.market().cash:0,earned,active:paying,total:items.length,paused:items.length-paying,due,daily,fuel,parts,margin:daily-fuel-parts,items}
 }
 function ledger(back){
  sync();
  const d=report(),again=()=>ledger(back),rows=[];
  const net=(d.margin<0?'−$':'+$')+Math.abs(d.margin);
  rows.push(['24h at current output · Fuel $'+d.fuel+' · Kit reserve $'+d.parts+' · Margin '+net,null],
   ['Estimates at trade prices. Fuel and kits come from inventory. No automatic cash charges.',null]);
  if(plant.online()){
   const hours=Math.max(0,Math.floor((plant.status().fuelUntil-day*24-time)*60+1e-6));
   rows.push(['Fuel left '+Math.floor(hours/60)+'h '+(hours%60)+'m'+(hours<1440?' · Refill to sustain the full day.':''),null])
  }
  if(d.margin<0)rows.push(['Below break-even. Add a buyer or connect another settlement.',null]);
  if(d.cash&&BASE&&nearBase())rows.push(['Collect full community till · $'+d.cash,()=>{if(community45.collect())record('Community till collected · $'+d.cash);again()}]);
  else if(d.cash)rows.push(['Return to base to collect the community till.',null]);
  if(!d.total)rows.push(['No contracts. Visit Admin / Control at Blackridge to sign.',null]);
  for(const {q,reason} of d.items){
   const mins=period-q.partial;
   rows.push([q.name+' · '+q.buyer+' · '+(reason||'$'+price(q)+' in '+Math.floor(mins/60)+'h '+mins%60+'m')+' · '+q.partial+'/360 min',null]);
   if(q.deal56)rows.push([q.deal56.done+'/'+q.deal56.periods+' paid · View agreement',()=>{
    openActions('BLACKRIDGE / AGREEMENT',[[reason||'Supplying · +'+q.deal56.periods/2+' rep at completion (max 100)',null],['Back',again]]);dealCard(q)
   }]);
   if(q.wear>=life-720)rows.push(['Track '+q.name+' substation on M · '+(q.wear>=life?'Service due':'Preventive service available'),()=>track(q)])
  }
  if(BASE&&typeof service55!=='undefined')rows.push(['Maintenance crew',()=>service55.menu(again)]);
  rows.push(['Activity log',()=>openActions('BLACKRIDGE / HISTORY',[...(journal.length?journal:['No activity yet.']).map(t=>[t,null]),['Back',again]])],['Back',back]);
  openActions('BLACKRIDGE / ENERGY RECEIPTS',rows);
  const list=document.getElementById?.('act-list');if(!list)return;
  const wrap=document.createElement('div'),c=document.createElement('canvas');
  c.width=1040;c.height=288;c.style.cssText='display:block;width:100%;height:auto;border-radius:5px';
  const g=c.getContext('2d');g.scale(2,2);receipts54.draw(g,d);
  wrap.append(c);wrap.className='route53';list.prepend(wrap);list.scrollTop=0
 }
 ACT_TYPES.add('field53');
 useDevice=function(o,...a){if(o?.type==='field53')return field(o);return use(o,...a)};
 buildWorld=function(...a){const out=build(...a);install(pending);return out};
 applySave=function(s,...a){pending=s;try{const ret=load(s,...a);snapshot();return ret}finally{pending=null}};
 serialize=function(...a){if(valid())account();const s=save(...a);if(valid())s.grid53=serializeLines();return s};
 function sync(){if(!valid())return;account();snapshot()}
 function onTimeJump(){
  if(!valid())return;
  account();if(plant.status().claimed)grid.advance();snapshot();if(typeof service55!=='undefined')service55.tick();if(typeof cargo57!=='undefined')cargo57.tick()
 }
 sharedTick=function(dt){const before=clock();if(last!==before)sync();const out=tick(dt);if(before!==clock()){
  sync();if(typeof service55!=='undefined')service55.tick();if(typeof cargo57!=='undefined')cargo57.tick()
 }return out};
 // Canvas art shared by the world, the contract panel and the test render.
 function sprite(g,k,c){
  const fill=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  const bar=(x,y,a,b,color,w=1)=>{g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()};
  const ink='#152022',steel='#a6afa7',gray='#536469',amber='#d1a769';
  if(!k){
   fill(-19,-4,38,5,ink);fill(-17,-5,34,3,gray);
   for(const d of [-1,1]){
    bar(0,-76,15*d,-4,ink,5);bar(0,-76,15*d,-4,steel,2);
    for(let j=0;j<4;j++){const a=14-3*j;bar(a*d,-6-j*15,-(a-3)*d,-21-j*15,gray,2);bar(a*d,-6-j*15,0,-6-j*15,steel)}
    for(const y of [-58,-43]){
     bar(0,y-6,23*d,y,ink,3);bar(0,y-6,23*d,y,steel);
     fill(21*d-1,y+1,3,8,ink);for(let j=0;j<3;j++)fill(21*d-2,y+2+j*2,5,1,'#8bbaba')
    }
   }
   for(const y of [-58,-43]){fill(-24,y,48,4,ink);fill(-23,y,46,2,steel)}
   fill(-2,-78,4,5,c);fill(-7,-20,14,15,ink);fill(-5,-18,10,11,gray);fill(-3,-16,6,3,c);fill(-2,-11,4,1,amber)
  }else{
   fill(-33,-6,66,7,ink);fill(-32,-7,64,4,gray);
   for(let i=-28;i<=28;i+=14){
    fill(i,-39,3,34,ink);fill(i,-39,1,34,steel);
    for(let j=0;j<4;j++)fill(i-2,-37+j*3,7,2,'#799e9d')
   }
   fill(-31,-41,61,3,ink);fill(-30,-41,59,1,amber);
   for(const x of [-30,5]){
    fill(x,-25,25,22,ink);fill(x+1,-24,23,17,gray);fill(x+1,-24,23,3,steel);
    for(let i=3;i<23;i+=4)fill(x+i,-19,2,11,ink);
   }
   fill(-8,-31,16,28,ink);fill(-6,-29,12,22,'#8a6143');fill(-4,-26,8,6,ink);fill(-3,-25,6,4,c);
   for(let j=0;j<3;j++)fill(-3,-18+j*3,6,1,amber);
   for(let i=-29;i<28;i+=7)fill(i,-5,4,2,amber)
  }
 }
 function color(q,k){return (!k?q.line:q.sub&&q.wear<life)?grid.regionPowered(q.id)?'#8ae5b9':'#90bccc':'#f1b855'}
 function queue(list,cx,cy,bw,bh){
  for(const o of units){
   const sx=(o.x+o.w/2)*T-cx,sy=(o.y+1)*T-cy;
   if(sx>-40&&sx<bw+40&&sy>0&&sy<bh+90)list.push({k:53,o,sx,sy,y:o.sortY})
  }
 }
 function draw(g,it){
  const {o,sx,sy}=it,q=routes.get(o.name);
  g.save();g.translate(sx,sy);
  if(Math.abs(player.x/T-o.x-o.w/2)<2.3&&player.y/T<o.y+1&&player.y/T>o.y-5)g.globalAlpha=.53;
  sprite(g,o.part,color(q,o.part));g.restore()
 }
 function drawMap(g,ox,oy,s,d){
  if(!valid())return;
  g.save();g.textAlign='center';g.textBaseline='middle';
  g.font='bold '+Math.round(12*d)+'px monospace';
  const chosen=new Set(grid.info().configured);
  const order=typeof cargo57!=='undefined'?cargo57.current():null;
  for(const q of routes.values()){
   const drop=order?.name===q.name;
   if(!chosen.has(q.name)&&focus!==q.name&&!drop)continue;
   const k=next(q);
   for(const o of q.points){
    const x=ox+(o.x+o.w/2)*s,y=oy+(o.y+.5)*s,tracked=drop?o.part===1:focus===q.name&&o.part===(k<0?1:k);
    if(!tracked&&s<.85*d&&k!==o.part)continue;
    g.fillStyle='#0d171a';g.fillRect(x-8*d,y-8*d,16*d,16*d);
    g.fillStyle=color(q,o.part);g.fillText(o.part?'S':'T',x,y);
    if(tracked){
     g.strokeStyle='#ffcd77';g.lineWidth=2*d;g.strokeRect(x-9*d,y-9*d,18*d,18*d);
     const text=q.name+' / '+(drop?'Delivery':names[o.part]),w=g.measureText(text).width+12*d;
     const left=Math.max(0,Math.min(g.canvas.width-w,x-w/2));
     g.fillStyle='#142023';g.fillRect(left,y-32*d,w,19*d);g.fillStyle='#ffcf83';g.fillText(text,left+w/2,y-22*d)
    }
   }
  }
  g.restore()
 }
 function diagram(g,q){
  const txt=(x,y,t,c,size)=>{g.fillStyle=c;g.font='bold '+size+'px monospace';g.fillText(t,x,y)};
  g.save();g.fillStyle='#111e22';g.fillRect(0,0,520,172);g.textAlign='center';
  for(let x=0;x<520;x+=16){g.fillStyle='#18272b';g.fillRect(x,0,1,172)}
  for(let y=0;y<172;y+=16)g.fillRect(0,y,520,1);
  const light=grid.regionPowered(q.id)?'#83ddb0':'#ccac73';
  g.fillStyle='#0c161a';g.fillRect(0,0,520,34);
  txt(260,22,q.name.toUpperCase()+'   /   '+status(q).toUpperCase(),light,14);
  for(const x of [100,269]){g.fillStyle='#63817e';g.fillRect(x,94,117,2)}
  for(const [i,x] of [[0,74],[1,238]]){
   g.save();g.translate(x,123);sprite(g,i,color(q,i));g.restore();
   txt(x,150,i?'SUBSTATION':'TOWER',color(q,i),13)
  }
  for(const [x,h] of [[380,26],[402,45],[426,33],[450,54]]){
   g.fillStyle='#84999a';g.fillRect(x,123-h,20,h);
   g.fillStyle='#34484d';g.fillRect(x+2,125-h,16,h-2);
   for(let i=0;i<2;i++)for(let j=0;j<Math.floor(h/10);j++){
    g.fillStyle=grid.regionPowered(q.id)?'#f0cd80':'#162328';g.fillRect(x+4+i*7,128-h+j*9,4,4)
   }
  }
  txt(423,150,grid.regionPowered(q.id)?'SUPPLIED':'OFFLINE',light,13);g.restore()
 }
 function showDiagram(q){
  const list=document.getElementById?.('act-list');if(!list)return;
  const wrap=document.createElement('div'),c=document.createElement('canvas');
  c.width=520;c.height=172;c.style.cssText='display:block;width:100%;height:auto;border-radius:5px';
  diagram(c.getContext('2d'),q);wrap.append(c);wrap.className='route53';list.prepend(wrap)
 }
 return {at,negotiate,dealData,offers,factions,overview,ledger,report,onTimeJump,draw,queue,drawMap,connected,sync,diagram,repair,track,sign,details,points:name=>routes.get(name)?.points||[],
  get lines(){return [...routes.values()]},get focus(){return focus},get history(){return journal.slice()}}
})();
