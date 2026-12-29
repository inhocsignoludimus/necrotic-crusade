// Maintenance uses the base's existing away roster and persisted community inventory.
const service55=(()=>{
 const fee=20,now=()=>Math.floor((day*24+time)*60+1e-6);
 const state=()=>BASE&&window.WORLD?.mapId==='x'?community45.state():null;
 const current=()=>state()?.mission55||null;
 const line=name=>grid53.lines.find(q=>q.name===name);
 const due=q=>q?.line&&q.sub&&q.wear>=84*60;
 const reserved=name=>{const a=current();return a?.name===name&&a.phase!=='Returning'};
 const eligible=n=>!!n&&n.hp>0&&blackridge52.eligible(n)&&crewOf(n).job!=='follow'&&n.state!=='follow'&&!n.tower;
 const duration=q=>Math.max(30,15*Math.ceil(Math.hypot(BASE.x/T-q.points[1].x,BASE.y/T-q.points[1].y)/70));
 const stocked=s=>Number.isSafeInteger(s.goods.repair_kit)&&s.goods.repair_kit>=1;
 function log(s,msg){
  const rows=s.serviceLog55??=[];rows.unshift('Day '+day+' · '+msg);rows.length=Math.min(8,rows.length);toast(msg)
 }
 function start(name,id){
  const s=state(),q=line(name),n=npcs.find(v=>v.id===id);
  if(!s||current()||!nearBase()||!blackridge51.status().claimed||!due(q)||!eligible(n)||!stocked(s))return false;
  const m=community45.market();if(!Number.isSafeInteger(m.cash)||m.cash<fee)return false;
  const trip=duration(q),serial=(s.serial55||0)+1,c=crewOf(n);
  s.serial55=serial;s.goods.repair_kit--;m.cash-=fee;
  s.mission55={name,workerId:id,worker:n.name,serial,phase:'Outbound',trip,work:hasSkill(n,'Mechanics')?30:60,
   since:now(),until:now()+trip,done:false};
  c.away=true;c.maintenance55=serial;n.dead=true;n.alive=false;
  log(s,n.name+' departed for '+name);return true
 }
 function phase(a,key,t,dt){a.phase=key;a.since=t;a.until=t+dt}
 function recall(s,a,t,reason){
  const distance=a.phase==='Outbound'?Math.min(a.trip,Math.max(1,t-a.since)):a.trip;
  phase(a,'Returning',t,distance);log(s,a.name+' · '+reason+'. Crew returning')
 }
 function cancel(){
  tick();const a=current();if(!a||a.phase==='Returning')return false;
  recall(state(),a,now(),'Cancelled');return true
 }
 function finish(s,a,n){
  s.mission55=null;
  if(!a.done){s.goods.repair_kit=(s.goods.repair_kit||0)+1;community45.market().cash+=fee}
  const c=CREW[a.workerId];
  if(c?.maintenance55===a.serial){
   delete c.maintenance55;c.away=false;
   if(n&&n.role==='member'&&n.hp>0){
    n.dead=false;n.alive=true;n.wp=null;n.foe=null;
    let x=BASE.x,y=BASE.y;
    outer:for(let r=1;r<=8;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
     const u=BASE.x+i*T,v=BASE.y+j*T;
     if(boxFree(u,v,true)){x=u;y=v;break outer}
    }
    n.x=x;n.y=y;sendToJob(n)
   }
  }
  log(s,a.name+' · '+(a.done?'Service complete':'Kit and $20 refunded')+' · '+a.worker+' back')
 }
 function tick(){
  const a=current();if(!a)return;
  const t=now(),s=state(),q=line(a.name),n=npcs.find(v=>v.id===a.workerId);
  if(a.phase!=='Returning'&&(!blackridge51.status().claimed||!due(q)||!n||n.role!=='member'||CREW[a.workerId]?.maintenance55!==a.serial))
    recall(s,a,t,'Work suspended');
  if(t>=a.until&&a.phase==='Outbound')phase(a,'Servicing',a.until,a.work);
  if(t>=a.until&&a.phase==='Servicing'){
   q.wear=0;a.done=true;phase(a,'Returning',a.until,a.trip);
   log(s,a.name+' · Substation serviced');grid53.sync()
  }
  if(t>=a.until&&a.phase==='Returning')finish(s,a,n)
 }
 function deposit(){
  const s=state();if(!s||!nearBase()||countItem('repair_kit')<1)return false;
  takeItem('repair_kit',1);s.goods.repair_kit=(s.goods.repair_kit||0)+1;return true
 }
 function draw(g){
  const a=current(),mins=a?Math.max(0,a.until-now()):0;
  dispatchArt55.draw(g,a?{name:a.name,worker:a.worker,phase:a.phase,minutes:mins,progress:1-mins/Math.max(1,a.until-a.since)}:
   {name:'Blackridge',worker:'Standby',phase:'Ready',minutes:0,progress:0})
 }
 function roster(q,back){
  const rows=[['Reserve $20 and 1 community kit. The assigned member is off duty until return.',null]];
  for(const n of members().filter(eligible)){
   const work=hasSkill(n,'Mechanics')?30:60;
   rows.push([n.name+' · '+(work===30?'Mechanics · ':'')+(duration(q)*2+work)+' min round trip',()=>{
    if(!start(q.name,n.id))toast('Dispatch unavailable. Check supplies and crew.');
    back()
   }])
  }
  if(rows.length===1)rows.push(['No free members. Operators, shop staff, followers and guards at the plant are unavailable.',null]);
  rows.push(['Back',back]);openActions(q.name+' / SELECT TECHNICIAN',rows)
 }
 function menu(back=community45.menu){
  const s=state();if(!s)return;
  tick();const a=current(),again=()=>menu(back),rows=[];
  rows.push(['Community till $'+community45.market().cash+' · Repair kits '+(s.goods.repair_kit||0),null]);
  if(a){
   rows.push([a.done?'Service completed. Technician returning.':a.phase==='Returning'?'Kit and $20 will be returned on arrival.':'$20 and 1 kit reserved. Travel is simulated.',null]);
   if(a.phase!=='Returning')rows.push(['Recall technician',()=>{cancel();again()}])
  }else{
   if(nearBase()&&countItem('repair_kit'))rows.push(['Deposit 1 personal repair kit',()=>{deposit();again()}]);
   const issue=!blackridge51.status().claimed?'Secure Blackridge first.':!nearBase()?'Go to your base to dispatch a technician.':!stocked(s)?'Deposit a repair kit or produce one at a tool shop.':community45.market().cash<fee?'Need $20 in the community till.':'';
   if(issue)rows.push([issue,null]);
   const lines=grid53.lines.filter(due).sort((x,y)=>y.wear-x.wear);
   if(!lines.length)rows.push(['No work due. Service opens after 84 hours of supply.',null]);
   for(const q of lines)rows.push([q.name+' · '+(q.wear>=5760?'Offline':(5760-q.wear)+' min to cutoff')+' · '+duration(q)+' min each way',issue?null:()=>roster(q,again)])
  }
  rows.push(['Dispatch history',()=>openActions('MAINTENANCE / HISTORY',(s.serviceLog55||['No dispatches yet.']).map(t=>[t,null]).concat([['Back',again]]))],['Back',back]);
  openActions('BLACKRIDGE / MAINTENANCE',rows);
  const list=document.getElementById('act-list'),wrap=document.createElement('div'),c=document.createElement('canvas');
  c.width=1040;c.height=296;c.style.cssText='display:block;width:100%;height:auto;border-radius:5px';
  const g=c.getContext('2d');g.scale(2,2);draw(g);wrap.append(c);wrap.className='route53';list.prepend(wrap);list.scrollTop=0
 }
 return {current,start,tick,cancel,reserved,deposit,menu,draw}
})();
