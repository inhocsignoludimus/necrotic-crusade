// One personal courier job, separate from the hired commercial caravan.
const cargo57=(()=>{
 const dayM=1440, fee=66, products=[['beans',4],['water',5],['pills',3]];
 const now=()=>Math.floor((day*24+time)*60+1e-6);
 const base=()=>BASE&&window.WORLD?.mapId==='x'?community45.state():null;
 const current=()=>base()?.cargo57?.job||null;
 const state=()=>base().cargo57??={seq:0,job:null,next:{},log:[],sales:0,donations:0};
 const line=name=>grid53.lines.find(q=>q.name===name);
 const buyers=()=>[...new Set(FAC_SITES.filter(s=>s.fac&&s.fac!==FAC.member&&siteAlive(s)).map(s=>s.fac))];
 const eligible=f=>buyers().includes(f)&&rep(f)>-40;
 const wait=f=>Math.max(0,(base()?.cargo57?.next[f]||0)-now());
 const left=n=>Math.floor(n/60)+'h '+(n%60)+'m';
 function record(s,msg){
  s.log.unshift('Day '+day+' · '+msg);s.log.length=Math.min(10,s.log.length);toast(msg)
 }
 function end(a,stamp,msg){
  const s=state();s.job=null;s.next[a.buyer]=stamp+dayM;
  record(s,'#'+a.serial+' · '+a.buyer+' / '+a.name+' · '+msg)
 }
 function tick(){
  const a=current();if(a&&now()>=a.until)end(a,a.until,'Delivery expired')
 }
 function offer(name,buyer){
  const index=(day+buyers().indexOf(buyer)+Math.max(0,line(name)?.id||0))%products.length;
  const [id,qty]=products[index];
  return {name,buyer,id,qty,donation:rep(buyer)<0}
 }
 function accept(name,buyer,preview){
  tick();const q=line(name);
  if(!q||!base()||current()||!nearBase()||driving||!eligible(buyer)||wait(buyer)||!blackridge52.regionPowered(q.id))return false;
  const a=offer(name,buyer);
  if(preview&&(preview.id!==a.id||preview.donation!==a.donation))return false;
  const s=state();s.job={...a,until:now()+dayM*2,serial:++s.seq};
  grid53.track(q);record(s,'#'+s.seq+' · '+buyer+' · '+name+' · 48h to deliver');return true
 }
 function cancel(){
  tick();const a=current();if(!a)return false;
  end(a,now(),'Cancelled');return true
 }
 function problem(a){
  if(!eligible(a.buyer))return 'Buyer unavailable. Check reputation and strongholds.';
  if(a.donation?rep(a.buyer)>=0:rep(a.buyer)<0)return 'Reputation changed. Terms suspended.';
  const q=line(a.name);if(!q||!blackridge52.regionPowered(q.id))return 'Restore power at '+a.name+' before delivery.';
  const missing=a.qty-countItem(a.id);
  return missing>0?'Bring '+missing+' more · '+ITEMS[a.id].name:''
 }
 function deliver(o){
  tick();const a=current();
  if(!a||!o||o!==line(a.name)?.points[1]||!grid53.at(o)||problem(a))return false;
  const s=state(),m=community45.market(),gain=a.donation?Math.min(5,-rep(a.buyer)):0;
  if(!a.donation&&(!Number.isSafeInteger(m.cash)||!Number.isSafeInteger(m.cash+fee)))return false;
  takeItem(a.id,a.qty);
  if(a.donation){addRep(a.buyer,gain);s.donations++}
  else{m.cash+=fee;s.sales++}
  end(a,now(),a.donation?'Donation · Reputation +'+gain:'Delivered · $66 in community till');
  grid53.sync();return true
 }
 function data(a=current()){
  return {...a,have:countItem(a.id),minutes:a.until?Math.max(0,a.until-now()):dayM*2}
 }
 function card(a){
  const list=document.getElementById('act-list'),wrap=document.createElement('div'),cv=document.createElement('canvas');
  cv.width=1040;cv.height=308;cv.style.cssText='display:block;width:100%;height:auto;border-radius:5px';
  const g=cv.getContext('2d');g.scale(2,2);cargoArt57.draw(g,data(a));
  wrap.className='route53';wrap.append(cv);list.prepend(wrap);list.scrollTop=0
 }
 const reward=a=>a.donation?'Donate · up to +5 rep, capped at 0':'Sell · $66 to the community till';
 function confirm(a){
  const rows=[[reward(a),null],['Deliver in person within 48 hours, even if power is interrupted. A powered substation is required. Items are taken only on delivery.',null],
   ['Accept and mark on M',()=>{if(!accept(a.name,a.buyer,a))toast('Request unavailable.');menu()}],['Back',()=>destinations(a.buyer)]];
  openActions('SUPPLIES / REVIEW REQUEST',rows);card(a)
 }
 function destinations(f){
  const rows=[];
  for(const q of grid53.lines)if(blackridge52.regionPowered(q.id)){
   const a=offer(q.name,f),o=q.points[1],distance=Math.round(Math.hypot(BASE.x/T-o.x,BASE.y/T-o.y));
   rows.push([q.name+' · '+distance+' tiles · '+a.qty+' × '+ITEMS[a.id].name,()=>confirm(a)])
  }
  if(!rows.length)rows.push(['Bring a regional circuit online at Blackridge first.',null]);
  rows.push(['Back',menu]);openActions('SUPPLIES / '+f,rows)
 }
 function menu(){
  if(!base())return;
  tick();const a=current(),s=state(),rows=[];
  if(a){
   const o=line(a.name)?.points[1];
   rows.push([reward(a)+' · '+left(a.until-now())+' left',null],[problem(a)||'Use E at the destination and confirm the handover.',null]);
   if(o)rows.push(['Track on M · '+o.x+', '+o.y,()=>grid53.track(line(a.name))]);
   rows.push(['Cancel request…',()=>openActions('CANCEL REQUEST?',[
    ['Keep your items. This buyer will wait 24h before offering another request.',null],
    ['Confirm cancellation',()=>{cancel();menu()}],['Keep request',menu]])])
  }else{
   rows.push(['One delivery at a time · 48h deadline · 24h between requests per buyer',null]);
   if(!nearBase())rows.push(['Return to base to accept a request.',null]);
   for(const f of buyers()){
    const blocked=wait(f)?'Available in '+left(wait(f)):!eligible(f)?'Hostile':null;
    rows.push([f+' · Rep '+rep(f)+' · '+(blocked||(rep(f)<0?'Reconciliation':'$66 sale')),blocked||!nearBase()?null:()=>destinations(f)])
   }
   if(!buyers().length)rows.push(['No outside faction has a standing stronghold.',null])
  }
  rows.push(['History · '+s.sales+' sales / '+s.donations+' donations',()=>openActions('DELIVERY HISTORY',(s.log.length?s.log:['No records yet.']).map(t=>[t,null]).concat([['Back',menu]]))],['Back',community45.menu]);
  openActions('SUBSTATION / SUPPLY RUNS',rows);if(a)card(a)
 }
 function field(o,rows){
  tick();const a=current();if(!a||o.part!==1||o.name!==a.name)return;
  const error=problem(a);
  rows.push([a.buyer+' · '+countItem(a.id)+'/'+a.qty+' '+ITEMS[a.id].name+' · '+left(a.until-now()),null],
   [error||reward(a),error?null:()=>{if(!deliver(o))toast('Delivery unavailable. Check supplies, power and buyer.')}]);
 }
 return {current,tick,accept,cancel,deliver,menu,data,field}
})();
