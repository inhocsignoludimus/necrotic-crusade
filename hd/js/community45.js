// BASE and CREW are already saved by base.js. IDs are scoped to one campaign.
const community45=(()=>{
 const shop=commerce44;
 const recipes={
  grocer:['Quartermaster','Scavenging','food',2,'beans'],
  cafe:['Cook','Cooking','food',2,'meat_cooked'],
  tools:['Mechanic','Mechanics','mats',1,'planks'],
  med:['Medic','Medicine','meds',1,'bandage'],
  arms:['Armorer','Shooting','ammo',1,'ammo'],
  books:['Clerk','Leadership','mats',1,'scrap'],
  fabric:['Tailor','Scavenging','mats',1,'cloth']
 };
 const products={meat_cooked:'Cooked meat',beans:'Canned beans',planks:'Planks',bandage:'Bandages',ammo:'9mm rounds',scrap:'Scrap',cloth:'Cloth'};
 Object.assign(products,{water:'Clean water',fish_cooked:'Cooked fish',nails:'Nails',repair_kit:'Repair kit',firstaid:'First aid kit',splint:'Splint',shells:'Shells'});
 const extras={
  grocer:[['water',{food:1}]],cafe:[['fish_cooked',{food:2}]],
  tools:[['nails',{mats:1}],['repair_kit',{mats:4}]],
  med:[['firstaid',{meds:3,mats:1}],['splint',{meds:1,mats:1}]],
  arms:[['shells',{ammo:1}]],books:[['cloth',{mats:1}]],fabric:[['bandage',{mats:1,meds:1}]]
 };
 const kind=b=>shop.spec(b)[2],recipe=b=>recipes[kind(b)];
 const choices=b=>{const [,,k,c,id]=recipe(b);return [[id,{[k]:c}],...extras[kind(b)]]};
 const levels=['Low','Normal','High'];
 function plan(b){
  const s=state(),key=shop.code(b);
  s.plans46??={};
  return s.plans46[key]??={pick:0,priority:1,mode:'batch',target:5}
 }
 function label46(b){
  const p=plan(b);
  return p.mode==='loop'?'Continuous':p.mode==='refill'?'Keep '+p.target:(state().orders[shop.code(b)]||0)+' left'
 }
 function configure(b,field,value){
  if(!state()||!shop.list().includes(b))return false;
  const p=plan(b);
  if(field==='pick'&&Number.isInteger(value)&&choices(b)[value]){
   if(p.pick!==value){order(b,0);p.pick=value;if(p.retail)p.retail.open=false}
  }else if(field==='priority'&&[0,1,2].includes(value))p.priority=value;
  else if(field==='mode'&&['loop','refill'].includes(value)){order(b,0);p.mode=value}
  else if(field==='target'&&[5,10,20].includes(value)){order(b,0);p.target=value;p.mode='refill'}
  else return false;
  return true
 }
 const costsText=cost=>Object.entries(cost).map(([k,v])=>v+' '+RES[k].toLowerCase()).join(' + ');

 Object.defineProperty(JOBS,'store45',{value:'Shop staff',enumerable:false});
 function state(){
  if(!BASE||window.WORLD?.mapId!=='x')return null;
  return BASE.community45??={id:['x',day,Math.floor(BASE.x/T),Math.floor(BASE.y/T)].join('-'),name:'New settlement',color:0,stock:{},goods:{},orders:{},last:day,report:[]}
 }
 const available=n=>n&&!n.dead&&n.alive!==false&&!n.squad&&n.role==='member'&&!crewOf(n).away;
 const staff=b=>members().find(n=>available(n)&&crewOf(n).job==='store45'&&crewOf(n).site45===shop.code(b));
 function target(b){
  for(let y=b.y+1;y<b.y+b.h-1;y++)for(let x=b.x+1;x<b.x+b.w-1;x++){
   const i=idx(x,y);
   if(bld[i]===b.id&&!solidTile(x,y)&&!objGrid[i]&&!doors.has(i))return [x*T+8,y*T+12]
  }
 }
 function post(n){
  const c=crewOf(n),b=shop.list().find(q=>shop.code(q)===c.site45),p=b&&target(b);
  if(!p)return false;
  n.state='guard';[n.hx,n.hy]=p;return true
 }
 function assign(n,b){
  if(!state()||!shop.list().includes(b)||!members().includes(n)||!available(n)||staff(b)||['store45','plant52'].includes(crewOf(n).job)||!target(b))return false;
  const c=crewOf(n);c.person45??=state().id+'-member-'+n.id;c.prev45=c.job;c.job='store45';c.site45=shop.code(b);
  sendToJob(n);return true
 }
 function unassign(n){
  const c=crewOf(n);if(c.job!=='store45')return;
  c.job=Object.keys(JOBS).includes(c.prev45)?c.prev45:'guard';
  delete c.site45;delete c.prev45;sendToJob(n)
 }
 function free(b){
  const s=state();if(!s)return;
  for(const n of members()){const c=crewOf(n);if(c.job==='store45'&&c.site45===shop.code(b))unassign(n)}
  delete s.orders[shop.code(b)];if(s.plans46)delete s.plans46[shop.code(b)]
 }
 function transfer(k,amount){
  const s=state();
  if(!s||!nearBase()||!Object.hasOwn(RES,k)||!Number.isSafeInteger(amount)||!amount)return false;
  const left=BASE.res[k]-amount,next=(s.stock[k]||0)+amount;
  if(!Number.isFinite(left)||next<0||!Number.isSafeInteger(next))return false;
  if(amount>0&&left<(k==='food'?dailyNeed():0)||amount<0&&left>capOf(k))return false;
  BASE.res[k]=left;s.stock[k]=next;return true
 }
 function take(id){
  const s=state();
  if(!s||!nearBase()||!Object.hasOwn(products,id)||!(s.goods[id]>=1)||addItem(id,1)!==0)return false;
  s.goods[id]--;return true
 }
 function order(b,n){
  if(!state()||!shop.list().includes(b)||![0,1,5,10].includes(n))return false;
  plan(b).mode='batch';state().orders[shop.code(b)]=n;return true
 }
 // Daily retail simulation. Customers are selected from the living population.
 function market(){
  return state().market47??={cash:0,history:[],last:day-1}
 }
 function retail(b){
  return plan(b).retail??={open:false,rate:100,rep:50,keep:0}
 }
 // Regional prices apply to community sales only. Positive index = unmet demand.
 const sectors48={
  food:['Food','beans','meat_cooked','fish_cooked'],water:['Water','water'],
  health:['Medicine','bandage','firstaid','splint'],supplies:['Materials','planks','nails','scrap','cloth'],
  service:['Repairs','repair_kit'],arms:['Ammunition','ammo','shells']
 };
 const profiles48={
  cargo:['Freight port','supplies','service'],quay:['Fishing port','food','service'],
  steel:['Steelworks','service','food'],farm:['Farming','food','supplies'],
  civic:['City center','health','food'],market:['Trading post','supplies','water'],
  garden:['Residential','food','health'],ridge:['Highlands','water','arms'],
  yard:['Industrial yards','service','health'],timber:['Sawmills','supplies','service']
 };
 const cities48=Object.keys(streets39.towns),groups48=Object.keys(sectors48);
 const group48=id=>groups48.find(k=>sectors48[k].slice(1).includes(id));
 function city48(b){
  const name=regions[regionId[idx(b.x+(b.w>>1),b.y+(b.h>>1))]]?.name;
  return cities48.includes(name)?name:null
 }
 function demand48(city,k,d=day){
  if(!city)return {index:100,event:'',relief:0};
  const i=cities48.indexOf(city),j=groups48.indexOf(k);
  const [,supply,need]=profiles48[streets39.towns[city][0]];
  const episode=Math.floor((d+i%3)/3);
  const surge=Math.floor(th(i,episode,4810)*9)===j;
  const event=surge?['Food shortage','Water outage','Medical emergency','Rebuilding','Equipment failures','Security alert'][j]:'';
  const deliveries=state().relief48?.[city]?.[k];
  const relief=deliveries?Math.max(0,deliveries.value-4*Math.max(0,d-deliveries.day)):0;
  const swing=Math.floor(th(i*8+j,d,4811)*11)-5;
  const index=100+(supply===k?-18:need===k?18:0)+(surge?30:0)+(TDA&&k==='health'?8:0)+swing-relief;
  return {index:Math.min(160,Math.max(65,index)),event,relief}
 }
 function deliver48(city,k,count){
  if(!city||!count)return;
  const table=state().relief48??={},entry=table[city]??={};
  entry[k]={day,value:Math.min(40,demand48(city,k).relief+count*6)}
 }
 function board48(k='health',page=0){
  const rows=cities48.map(city=>({city,...demand48(city,k)})).sort((a,b)=>b.index-a.index);
  const acts=[['Community shops • Current local prices • 100% = baseline',null],
   ['Category • '+sectors48[k][0],()=>panel('Compare markets',groups48.map(g=>[sectors48[g][0],()=>board48(g)]).concat([['Back',()=>board48(k,page)]]))]];
  const best=rows[0],low=rows[rows.length-1];
  acts.push(['Highest • '+best.city+' '+best.index+'%   /   Lowest • '+low.city+' '+low.index+'%',null]);
  for(const r of rows.slice(page*6,page*6+6))acts.push([r.city+' • '+r.index+'%'+(r.event?' • '+r.event:''),()=>{
   const [type,supply,need]=profiles48[streets39.towns[r.city][0]];
   const detail=[[type+' • Produces '+sectors48[supply][0]+' • Needs '+sectors48[need][0],null]];
   for(const g of groups48){
    const q=demand48(r.city,g);
    detail.push([sectors48[g][0]+' • '+q.index+'%'+(q.event?' • '+q.event:'')+(q.relief?' • Supply effect −'+q.relief+' pts':'')+'\n'+sectors48[g].slice(1).map(id=>products[id]+' $'+price47(id,100,q.index)).join(' / '),null])
   }
   detail.push(['Back',()=>board48(k,page)]);panel(r.city,detail)
  }]);
  if(page)acts.push(['Previous',()=>board48(k,page-1)]);
  if((page+1)*6<rows.length)acts.push(['Next',()=>board48(k,page+1)]);
  acts.push(['Back to community',menu]);panel('Regional markets • '+(page+1)+' / '+Math.ceil(rows.length/6),acts)
 }
 function price47(id,rate,index=100){
  return Math.max(1,Math.round((ITEMS[id]?.value||PRICE[id]||5)*rate*index/10000))
 }
 function settle(s,sites){
  const active=sites.filter(b=>plan(b).retail?.open);
  if(!active.length)return;
  const m=market();if(m.last>=day)return;
  const pool=npcs.filter(n=>['wanderer','loner'].includes(n.role)&&!n.dead&&n.alive!==false&&n.hp>0&&n.state!=='hostile');
  const used=new Set(),rows=[],floors={};
  for(const b of active){const [id]=choices(b)[plan(b).pick];floors[id]=Math.max(floors[id]||0,retail(b).keep)}
  let gross=0,expense=0;
  for(const b of active){
   const cfg=retail(b),[id]=choices(b)[plan(b).pick],city=city48(b),sector=group48(id),quote=demand48(city,sector),unit=price47(id,cfg.rate,quote.index);
   const row={regional:quote.index,site:shop.label(b),id,unit,buyers:[],status:'No staff',fee:0};
   rows.push(row);
   if(!staff(b))continue;
   let left=Math.max(0,(s.goods[id]||0)-floors[id]);
   if(!left){row.status='No stock above reserve';continue}
   row.status='No buyers in range';
   const cx=b.x+b.w/2,cy=b.y+b.h/2;
   const candidates=pool.filter(n=>!used.has(n.id)&&Math.hypot(n.x/T-cx,n.y/T-cy)<=120);
   for(const n of candidates){
    const budget=80+Math.floor(th(n.id,day,4711)*51)+Math.floor((cfg.rep-50)/5);
    if(cfg.rate>budget+Math.trunc((quote.index-100)/5)){row.status='Price declined';continue}
    used.add(n.id);row.buyers.push(n.name||'Traveler');
    if(--left===0||row.buyers.length>=3)break
   }
   const count=row.buyers.length;
   if(count){
    s.goods[id]-=count;deliver48(city,sector,count);
    const total=count*unit;
    row.fee=Math.floor(total*.1);gross+=total;expense+=row.fee;
    row.status='Sold';cfg.rep=Math.min(100,cfg.rep+(cfg.rate<=100?2:1))
   }else if(candidates.length)cfg.rep=Math.max(0,cfg.rep-1)
  }
  m.cash+=gross-expense;m.last=day;
  m.history.unshift({day,gross,expense,rows});m.history.length=Math.min(m.history.length,14);
  s.report.push('Sales $'+gross+' • Fees $'+expense+' • Net $'+(gross-expense))
 }
 function collect(){
  if(!nearBase())return false;
  const m=market();
  if(!Number.isSafeInteger(m.cash)||m.cash<=0)return false;
  // cash goes to the wallet (qol.js) and never needs bag space; without a wallet, check the whole withdrawal first
  if(typeof wallet!=='function'&&typeof invCap==='function'){
   const limit=ITEMS.cash.stack,cap=invCap();
   let space=0;
   for(let i=0;i<cap&&space<m.cash;i++){
    const slot=inv[i];
    if(!slot)space+=limit;
    else if(slot.id==='cash')space+=Math.max(0,limit-slot.qty)
   }
   if(space<m.cash){toast('Make room for the full withdrawal. The till is unchanged.');return false}
  }
  if(addItem('cash',m.cash)!==0)return false;
  m.cash=0;return true
 }
 function ledger(){
  const m=market(),acts=[['Community till $'+m.cash+' • 14 most recent trading days',null]];
  if(m.cash)acts.push([nearBase()?'Collect $'+m.cash:'Return to base to collect',nearBase()?()=>{collect();ledger()}:null]);
  for(const h of m.history)acts.push(['Day '+h.day+' • Sales $'+h.gross+' • Fees $'+h.expense+' • Net $'+(h.gross-h.expense),()=>{
   const rows=h.rows.map(r=>[r.site+(r.regional?' • '+r.regional+'%':'')+' • '+products[r.id]+' • '+(r.buyers.length?r.buyers.join(', ')+' • '+r.buyers.length+' × $'+r.unit+' • Fees $'+r.fee:r.status),null]);
   panel('Day '+h.day,rows.concat([['Back',ledger]]))
  }]);
  acts.push(['Back',menu]);panel('Sales ledger',acts)
 }
 function salesMenu(b){
  const cfg=retail(b),[id]=choices(b)[plan(b).pick];
  const city=city48(b),quote=demand48(city,group48(id));
  const acts=[[(city||'Island')+' • Local index '+quote.index+'% '+quote.event,null],[products[id]+' • $'+price47(id,cfg.rate,quote.index)+' each • Reputation '+cfg.rep+'/100',null],
   ['Daily sales use shared finished goods. Up to 3 buyers. Fee 10%, rounded down. Closing retail does not stop production.',null],
   [cfg.open?'Close shop':'Open shop',()=>{cfg.open=!cfg.open;salesMenu(b)}],
   ['Shared reserve • '+cfg.keep+' units',()=>panel('Keep for community',[0,1,2,5,10].map(v=>['Keep '+v,()=>{cfg.keep=v;salesMenu(b)}]).concat([['Back',()=>salesMenu(b)]]))]];
  for(const v of [75,90,100,110,120,125])acts.push([(v===cfg.rate?'✓ ':'')+v+'% • $'+price47(id,v,quote.index),()=>{cfg.rate=v;salesMenu(b)}]);
  acts.push(['Back',()=>site(b)]);panel('Retail • '+(cfg.open?'Open':'Closed'),acts)
 }
 // Contract carriers are independent of the player's physical fleet and crew.
 const fleet49=[['Van',6,350,7],['Truck',15,230,14]];
 const freight49=()=>state().freight49??={seq:0,trip:null,log:[]};
 function spare49(id){
  let keep=0;
  for(const b of shop.list()){
   const p=plan(b);
   if(p.retail?.open&&choices(b)[p.pick][0]===id)keep=Math.max(keep,p.retail.keep)
  }
  return Math.max(0,(state().goods[id]||0)-keep)
 }
 function bid49(d){
  if(!state()||!cities48.includes(d.city)||!Object.hasOwn(products,d.id)||![0,1].includes(d.v)||![0,1,2].includes(d.guards))return null;
  const r=regions.find(a=>a.name===d.city);
  if(!r)return null;
  const km=Math.ceil(Math.hypot(BASE.x/T-r.x-r.w/2,BASE.y/T-r.y-r.h/2));
  if(!Number.isFinite(km)||km<30)return null;
  const [vehicle,cap,range,hire]=fleet49[d.v],distance=2*km;
  const index=demand48(d.city,group48(d.id)).index;
  const unit=price47(d.id,100,index),limit=Math.min(cap,Math.max(1,Math.round((index-55)/5)));
  const fuel=Math.ceil(distance/range),days=Math.ceil(distance/1200);
  const fee=hire+days*3+d.guards*6;
  const risk=Math.max(3,Math.min(55,8+Math.ceil(km/80)+(TDA?10:0))-d.guards*12);
  const qty=d.qty,stock=spare49(d.id);
  const problem=freight49().trip?'Already on the road':!nearBase()?'Return to base':!Number.isInteger(qty)||qty<1||qty>limit?'Select a valid quantity':qty>stock?'Not enough unreserved goods':BASE.res.fuel<fuel?'Not enough base fuel':market().cash<fee?'Not enough in the community till':'';
  return {city:d.city,id:d.id,v:d.v,guards:d.guards,qty,vehicle,unit,limit,distance,fuel,fee,risk,stock,problem,start:day,due:day+days}
 }
 function dispatch49(d){
  const t=bid49(d);if(!t||t.problem)return false;
  const f=freight49();
  t.serial=++f.seq;
  t.hit=th(t.serial,day,4901+cities48.indexOf(t.city))<t.risk/100;
  market().cash-=t.fee;BASE.res.fuel-=t.fuel;state().goods[t.id]-=t.qty;
  f.trip=t;return true
 }
 function return49(s){
  const f=s.freight49,t=f?.trip;
  if(!t||day<t.due)return;
  const lost=t.hit?Math.ceil(t.qty/3):0,sold=t.qty-lost,gross=t.unit*sold;
  f.trip=null;
  market().cash+=gross;
  if(sold)deliver48(t.city,group48(t.id),sold);
  const description=t.city+' • '+sold+'/'+t.qty+' '+products[t.id]+(lost?' • Ambush: '+lost+' lost':' • Safe return');
  f.log.unshift({description,day,gross,fee:t.fee,fuel:t.fuel,net:gross-t.fee});
  f.log.length=Math.min(14,f.log.length);
  s.report.push(description+' • Net $'+(gross-t.fee))
 }
 function quote49(d){
  const t=bid49(d);if(!t)return routes49(d.id);
  const next=patch=>()=>quote49({...d,...patch});
  const acts=[[products[t.id]+' • $'+t.unit+' each • '+t.distance+' tiles round trip • Return day '+t.due,null],
   [t.vehicle+' • Driver included • '+t.guards+' guards • Ambush '+t.risk+'% (lose one third, rounded up)',null],
   ['Base fuel '+t.fuel+'/'+BASE.res.fuel+' • Hire $'+t.fee+' / Till $'+market().cash+' • Stock '+t.stock,null],
   ['Deliver '+t.qty+' • Net before fuel $'+(t.unit*t.qty-t.fee)+' • If ambushed $'+(t.unit*(t.qty-Math.ceil(t.qty/3))-t.fee),null],
   ['Switch to '+fleet49[1-t.v][0],next({v:1-t.v,qty:1})],
   ['Change escort • '+t.guards+'/2',next({guards:(t.guards+1)%3})]];
  for(const n of new Set([1,Math.ceil(t.limit/2),Math.min(t.limit,t.stock),t.limit]))if(n>0)acts.push([(n===t.qty?'✓ ':'')+'Load '+n,next({qty:n})]);
  acts.push([t.problem||'Confirm contract and dispatch',t.problem?null:()=>{if(!dispatch49(d))toast('Contract unavailable');caravans49()}],['Back',()=>routes49(d.id)]);
  panel(t.city,acts)
 }
 function routes49(id,page=0){
  const bids=cities48.map(city=>bid49({city,id,v:0,guards:0,qty:1})).filter(Boolean).sort((a,b)=>b.unit-a.unit||a.distance-b.distance);
  const acts=[['Price locked at departure • Round trip estimates',null]];
  for(const t of bids.slice(page*6,page*6+6))acts.push([t.city+' • $'+t.unit+' each • '+t.distance+' tiles',()=>quote49(t)]);
  if(page)acts.push(['Previous',()=>routes49(id,page-1)]);
  if((page+1)*6<bids.length)acts.push(['Next',()=>routes49(id,page+1)]);
  acts.push(['Back',caravans49]);panel(products[id],acts)
 }
 function caravans49(){
  const f=freight49(),t=f.trip;
  const acts=[['Till $'+market().cash+' • Base fuel '+BASE.res.fuel+' • One hired caravan at a time',null]];
  if(t)acts.push([[t.vehicle,t.city,t.qty+' '+products[t.id],'Due day '+t.due].join(' • '),null]);
  else if(!nearBase())acts.push(['Return to base to dispatch.',null]);
  else{
   for(const id of Object.keys(products))if(spare49(id)>0)acts.push([products[id]+' ×'+spare49(id)+' • Find contracts',()=>routes49(id)]);
   if(acts.length===1)acts.push(['Produce goods above your retail reserve first.',null])
  }
  if(f.log.length)acts.push(['Trip reports',()=>panel('Trip reports',f.log.map(r=>['Day '+r.day+' • '+r.description+'\nSales $'+r.gross+' • Hire $'+r.fee+' • Fuel '+r.fuel+' • Net before fuel $'+r.net,null]).concat([['Back',caravans49]]))]);
  acts.push(['Back',menu]);panel('Caravans',acts)
 }
 function morning(){
  const s=BASE?.community45;
  if(!s||window.WORLD?.mapId!=='x'||s.last>=day)return;
  s.last=day;s.report=[];return49(s);
  const sites=shop.list().sort((a,b)=>plan(b).priority-plan(a).priority);
  for(const b of sites){
   const key=shop.code(b),p=plan(b),[id,cost]=choices(b)[p.pick];
   const left=p.mode==='loop'?Infinity:p.mode==='refill'?p.target-(s.goods[id]||0):s.orders[key];
   if(!(left>0))continue;
   const n=staff(b),parts=Object.entries(cost);
   let status='No staff';
   if(n){
    const limit=Math.min(left,hasSkill(n,recipe(b)[1])?2:1);
    const usable=k=>Math.max(0,(s.stock[k]||0)-(s.floor46?.[k]||0));
    const count=Math.min(limit,...parts.map(([k,v])=>Math.floor(usable(k)/v)));
    if(count>0){
     for(const [k,v] of parts)s.stock[k]-=count*v;
     s.goods[id]=(s.goods[id]||0)+count;
     if(p.mode==='batch')s.orders[key]-=count;
     status=products[id]+' +'+count
    }
    if(count<limit)status=(count?status+' • ':'')+'Needs '+parts.filter(([k,v])=>usable(k)<v).map(([k])=>RES[k]).join(', ')+' above reserve'
   }
   s.report.push((b.name||shop.spec(b)[0])+' • '+status)
  }
  settle(s,sites);
  if(s.report.length)BASE.log.push('Day '+day+' • '+s.report.join(' / '))
  if(BASE.log.length>20)BASE.log.splice(0,BASE.log.length-20);
 }
 const oldDay=baseDay;
 baseDay=function(...args){const r=oldDay(...args);morning();return r};
 const colors=['#d5ae6b','#88b3a2','#b38d81','#90a8c7'];
 function panel(title,acts){
  openActions(title,acts);
  const h=document.getElementById('act-title'),s=state();
  if(h&&s){const badge=document.createElement('span');badge.textContent='◆  ';badge.style.color=colors[s.color];h.prepend(badge)}
 }
 function identity(){
  const s=state();
  panel('Community identity',[['Name • '+s.name,null],['Save name',()=>{
   const name=input.value.trim().replace(/\s+/g,' ').slice(0,32);
   if(name)s.name=name;menu()
  }],['Change emblem color',()=>{s.color=(s.color+1)%colors.length;identity()}],['Back',menu]]);
  const input=document.createElement('input');input.maxLength=32;input.value=s.name;input.setAttribute('aria-label','Community name');
  input.style.cssText='width:100%;box-sizing:border-box;padding:12px;background:#141817;border:1px solid #897657;color:#ede4d1;font:inherit';
  input.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){s.name=input.value.trim()||s.name;menu()}else if(e.key==='Escape')menu()};
  document.getElementById('act-list').prepend(input);input.focus();input.select()
 }
 function inventory(){
  const s=state(),acts=[['Base → Trade   /   Food kept for the next day: '+dailyNeed(),null]];
  if(!nearBase())acts.push(['Return to base to move supplies or collect goods.',null]);
  s.floor46??={};
  for(const k of ['food','meds','mats','ammo']){
   const options=[0,1,2,5,10,20];
   acts.push([RES[k]+' • Protect '+(s.floor46[k]||0)+' from production…',()=>panel('Protected trade stock',options.map(v=>['Keep '+v+' '+RES[k].toLowerCase(),()=>{s.floor46[k]=v;inventory()}]).concat([['Back',inventory]]))]);
   acts.push([RES[k]+'   '+Math.floor(BASE.res[k])+' base   /   '+(s.stock[k]||0)+' trade',null]);
   if(nearBase())for(const n of [1,5,-1,-5]){
    if(n<0&&(s.stock[k]||0)<-n||n>0&&BASE.res[k]<n+(k==='food'?dailyNeed():0))continue;
    acts.push([(n>0?'Set aside ':'Return ')+Math.abs(n)+' '+RES[k].toLowerCase(),()=>{
     if(!transfer(k,n))toast('Transfer unavailable');inventory()
    }])
   }
  }
  for(const [id,name] of Object.entries(products))if(s.goods[id]>0)acts.push([name+' ×'+s.goods[id]+(nearBase()?' • Take one':''),nearBase()?()=>{if(!take(id))toast('Check bag space');inventory()}:null]);
  acts.push(['Back',menu]);panel('Trade stock',acts)
 }
 function site(b){
  if(!shop.list().includes(b))return menu();
  const s=state(),n=staff(b),[role,skill]=recipe(b),p=plan(b),[id,cost]=choices(b)[p.pick];
  const set=(field,v)=>()=>{configure(b,field,v);site(b)};
  const acts=[[shop.label(b),null],[role+' • '+skill+' ★   /   '+(n?n.name:'Vacant'),null],
   [costsText(cost)+' per unit • '+(s.goods[id]||0)+' ready • '+(n?(hasSkill(n,skill)?2:1):0)+' per morning',null],
   ['Recipe • '+products[id]+'…',()=>panel('Change recipe',[['Changing the product stops the order and closes retail.',null],...choices(b).map(([item,c],i)=>[products[item]+' • '+costsText(c),set('pick',i)]),['Back',()=>site(b)]])],
   ['Priority • '+levels[p.priority]+'…',()=>panel('Production priority',levels.map((v,i)=>[v,set('priority',i)]).concat([['Back',()=>site(b)]]))],
   ['Order • '+label46(b)+'…',()=>panel('Production order',[
    ['Continuous',set('mode','loop')],...[5,10,20].map(v=>['Maintain '+v+' in shared stock',set('target',v)]),
    ...[1,5,10,0].map(v=>[v?'Make '+v:'Stop production',()=>{order(b,v);site(b)}]),['Back',()=>site(b)]])]];
  if(n)acts.push(['Return '+n.name+' to previous job',()=>{unassign(n);site(b)}]);
  else acts.push(['Assign a worker…',()=>roster(b)]);
  acts.push(['Retail • '+(retail(b).open?'Open':'Closed'),()=>salesMenu(b)]);
  acts.push(['Release premises…',()=>shop.details(b)],['Back',menu]);panel(shop.spec(b)[0],acts)
 }
 function roster(b){
  const skill=recipe(b)[1],acts=[['Assignment replaces the current job. '+skill+' ★ doubles daily capacity.',null]];
  for(const n of members()){
   const c=crewOf(n),ok=available(n)&&!['store45','plant52'].includes(c.job);
   acts.push([(hasSkill(n,skill)?'★ ':'')+n.name+' • '+JOBS[c.job]+' • '+c.skills.join(', ')+(ok?'':' • Unavailable'),ok?()=>{if(!assign(n,b))toast('Assignment unavailable');site(b)}:null])
  }
  if(!members().length)acts.push(['Recruit a survivor first.',null]);
  acts.push(['Back',()=>site(b)]);panel('Choose staff',acts)
 }
 function menu(){
  const s=state();if(!s)return;
  const sites=shop.list(),b=shop.here();
  const acts=[[members().length+' people • '+sites.filter(staff).length+'/'+sites.length+' staffed • Food '+Math.floor(BASE.res.food)+' / '+dailyNeed()+' per day',null],
   ['Caravans',caravans49],...(typeof cargo57==='undefined'?[]:[['Supply runs',cargo57.menu]]),...(typeof service55==='undefined'?[]:[['Maintenance crew',()=>service55.menu(menu)]]),...(typeof grid53==='undefined'?[]:[['Energy receipts',()=>grid53.ledger(menu)]]),['Regional markets',()=>board48()],['Sales ledger • $'+market().cash,ledger],['Community identity',identity],['Trade stock & finished goods',inventory]];
  if(shop.valid(b)&&!sites.includes(b))acts.push(['Reserve '+(b.name||shop.spec(b)[0])+'…',()=>shop.details(b)]);
  else if(!sites.includes(b))acts.push([b?.safe?'Protected trader premises.':'Enter a shop to reserve it.',null]);
  for(const q of sites)acts.push([shop.label(q)+' • '+(staff(q)?.name||'Vacant')+' • '+label46(q)+' • '+levels[plan(q).priority],()=>site(q)]);
  if(s.report.length)acts.push(['Morning report • Day '+s.last,()=>panel('Production',s.report.map(t=>[t,null]).concat([['Back',menu]]))]);
  acts.push(['Back to base',baseMenu]);panel(s.name,acts)
 }
 return {state,menu,post,assign,staff,free,transfer,take,order,morning,plan,configure,choices,retail,market,collect,demand48,city48,deliver48,group48,price47,board48,dispatch49,bid49,freight49,caravans49}
})();
