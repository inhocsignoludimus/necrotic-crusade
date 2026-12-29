// Reservations live exclusively on BASE. No production, NPC job or inventory mutation.
const commerce44=(()=>{
 const catalog={
  supermarket:['Supermarket','#537258','grocer'],conv:['General store','#846743','grocer'],
  diner:['Diner','#90483b','cafe'],bar:['Tavern','#735044','cafe'],
  hardware:['Workshop','#936632','tools'],pharmacy:['Pharmacy','#427876','med'],
  gunstore:['Gun store','#5a624a','arms'],books:['Bookshop','#675675','books'],
  clothes:['Tailor','#855566','fabric']
 };
 const expanded=()=>window.WORLD?.mapId==='x';
 const spec=b=>b&&!b.parish04&&!b.bunker&&!b.barn?catalog[businessKind(b)]:null;
 const valid=b=>!!spec(b)&&!b.safe&&!b.safeTrader&&!b.bm&&!b.tower&&!!b.doors?.length;
 const here=()=>{
  if(!expanded()||!player||driving)return null;
  const x=Math.floor(player.x/T),y=Math.floor((player.y-3)/T);
  if(!inB(x,y))return null;
  const i=idx(x,y);
  return doors.has(i)||solidTile(x,y)?null:buildings[bld[i]]
 };
 const code=b=>[b.id,b.x,b.y,businessKind(b)].join('/');
 function list(){
  if(!expanded()||!Array.isArray(BASE?.sites44))return [];
  return [...new Set(BASE.sites44)].map(key=>{
   const b=buildings[Number(String(key).split('/')[0])];
   return valid(b)&&code(b)===key?b:null
  }).filter(Boolean)
 }
 function label(b){
  const city=regions[regionId[idx(b.x+(b.w>>1),b.y+(b.h>>1))]]?.name;
  return [city,b.name||spec(b)[0],b.x+', '+b.y].filter(Boolean).join(' • ')
 }
 function reserve(b){
  if(!BASE||!valid(b)||here()!==b||list().includes(b))return false;
  BASE.sites44=[...list(),b].map(code);return true
 }
 function release(b){
  if(!BASE||!list().includes(b))return false;
  if(typeof community45!=="undefined")community45.free(b);
  BASE.sites44=list().filter(q=>q!==b).map(code);return true
 }
 function details(b){
  const active=list().includes(b),owner=BASE;
  openActions(spec(b)[0],[[label(b),null],
   [active?'Release the worker and cancel orders. Trade stock stays with the community.':'Reserve this site for your community. Production starts only when ordered.',null],
   [active?'Confirm release':'Confirm reservation',()=>{
    const ok=owner===BASE&&(active?release(b):reserve(b));
    toast(ok?(active?'Site released':'Site reserved'):'Site unavailable');menu()
   }],['Back',menu]])
 }
 function menu(){
  if(!expanded())return;
  if(!BASE){baseMenu();return}
  if(typeof community45!=="undefined")return community45.menu();
  const b=here(),rows=list(),acts=[['Reserved sites • '+rows.length+'   /   Planning only',null]];
  if(valid(b)){
   if(!rows.includes(b))acts.push(['Reserve '+(b.name||spec(b)[0])+'…',()=>details(b)]);
   else acts.push(['This site is already reserved.',null])
  }else acts.push([b?.safe||b?.bm?'Protected trader premises.':'Stand inside a shop, pharmacy, supermarket, diner, bar or hardware store to reserve it.',null]);
  for(const site of rows)acts.push([label(site),()=>details(site)]);
  acts.push(['Back to base',baseMenu]);openActions('Community businesses',acts)
 }
 document.getElementById('m-sites44').addEventListener('click',()=>{
  if(!running||!expanded())return;
  closeMenu();menu()
 });
 addEventListener('keydown',e=>{
  if(e.key!=='F7'||e.altKey||e.ctrlKey||e.metaKey||!running||!expanded()||e.target?.isContentEditable||/INPUT|TEXTAREA/.test(e.target?.tagName))return;
  e.preventDefault();if(!e.repeat&&!paused()&&!buildMode&&!driving)menu()
 });
 const cache=new Map(),tile=drawTile,obj=drawObj;
 function art(s,alternate){
  const [label,color,type]=s;
  const key=label+Number(alternate);
  if(cache.has(key))return cache.get(key);
  const cv=document.createElement('canvas');cv.width=16;cv.height=24;
  const g=cv.getContext('2d'),p=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const ink='#151b1c',cream='#e4d6ad',brass='#bd9457';
  p(0,0,16,24,'#17181a66');p(0,19,16,5,color);p(0,19,16,1,brass);
  p(1,4,14,14,ink);p(2,5,12,12,color);p(3,6,10,1,'#ffffff30');
  if(type==='med'){p(6,7,4,9,cream);p(4,10,8,3,cream)}
  if(type==='cafe'){p(4,10,6,4,cream);p(10,10,2,3,cream);p(10,11,1,1,ink);p(3,15,10,1,cream);p(5,7,1,2,cream);p(8,8,1,1,cream)}
  if(type==='grocer'){p(4,10,8,5,cream);p(6,8,4,2,cream);for(let x=5;x<12;x+=2)p(x,11,1,3,color)}
  if(type==='tools'){for(let j=0;j<6;j++)p(4+j,14-j,2,2,cream);p(8,7,2,4,cream);p(10,10,3,2,cream)}
  if(type==='arms'){for(let j=0;j<4;j++)p(4+j,7+j,8-2*j,9-2*j,j%2?color:cream)}
  if(type==='books'){for(let x=4;x<=10;x+=3)p(x,8,2,7,cream);p(3,15,10,1,ink)}
  if(type==='fabric'){p(3,8,10,3,cream);p(5,10,6,5,cream);p(7,8,2,1,color)}
  if(alternate){
   p(1,4,14,14,ink);p(2,5,12,12,'#383c36');
   if(type==='cafe'){
    for(let j=0;j<4;j++){p(3,7+j*2,4+j%3,1,cream);p(11,7+j*2,2,1,brass)}
   }else{
    for(let j=0;j<2;j++){
     for(let x=3;x<13;x+=3){
      p(x,7+j*5,2,4,[brass,cream,color,'#976247'][(x+j)%4]);p(x,8+j*5,2,1,'#daceac')
     }
     p(2,11+j*5,12,1,'#896647')
    }
   }
  }
  cache.set(key,cv);return cv
 }
 function wall(g,x,y,u,v){
  if(!expanded()||y+1>=H)return;
  const i=idx(x,y),b=buildings[bld[i]],s=spec(b);
  if(!s||map[i]!==TL.WALL||bld[i+W]!==b.id||isWallish(x,y+1)||doors.has(i+W)||(wallFlags(x,y)&10)!==10)return;
  if((x-b.x)%4===2)g.drawImage(art(s,(x-b.x)%8===6),u,v+16);
  else {g.fillStyle=s[1];g.fillRect(u,v+35,16,5);g.fillStyle='#b49864';g.fillRect(u,v+35,16,1)}
 }
 drawTile=function(g,x,y,u,v){
  tile(g,x,y,u,v);if(!expanded()||!inB(x,y))return;
  const i=idx(x,y),b=buildings[bld[i]],s=spec(b);
  if(!s||doors.has(i)||objGrid[i]||solidTile(x,y))return;
  const a=x-b.x,d=y-b.y,kind=s[2];
  const p=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(u+x,v+y,w,h)};
  p(0,0,16,16,s[1]+'40');
  if(kind==='cafe'){
   for(let j=0;j<2;j++)for(let k=0;k<2;k++)p(k*8,j*8,8,8,j===k?'#34282a88':'#deca984a')
  }else if(kind==='med'){
   p(0,0,16,1,'#c4dcd68c');p(0,0,1,16,'#c4dcd68c');
   if(a===Math.floor(b.w/2)){p(6,0,4,16,'#246060aa');p(7,0,1,16,'#b3dacf99')}
  }else if(kind==='tools'||kind==='arms'){
   if(a===1||a===b.w-2){p(4,0,7,16,'#242222');for(let j=0;j<16;j++)p(5,j,5,1,(j%8)<4?'#b68b43':'#302a24')}
  }else if(kind==='grocer'){
   if(d%4===2){p(0,6,16,4,'#18392d66');p(0,6,16,1,'#b39d6599')}
  }else if(a%3===1){p(0,0,16,16,s[1]+'66');p(1,0,1,16,'#d4bb8899');p(14,0,1,16,'#d4bb8899')}
 };
 drawObj=function(g,o,x,y,t){
  obj(g,o,x,y,t);
  if(!expanded()||o.searched||o.placed||!['counter','shelf','table','rack'].includes(o.type))return;
  const s=spec(buildings[bld[idx(o.x,o.y)]]);if(!s)return;
  const p=(a,d,w,h,c)=>{g.fillStyle=c;g.fillRect(x+a,y+d,w,h)};
  if(o.type==='counter'){p(1,6,14,3,s[1]);p(1,6,14,1,'#cfac72');return}
  if(o.type==='table'&&s[2]==='cafe'){p(2,1,7,6,'#c8ba97');p(3,2,5,4,'#855637');p(10,1,3,3,'#ede4c9');p(10,1,2,1,'#432f2a')}
  if(o.type==='shelf'&&s[2]==='med')for(let a=2;a<14;a+=4){p(a,4,3,5,'#d1dac5');p(a,4,3,1,s[1]);p(a+1,6,1,2,'#a44235')}
  if(o.type==='rack'&&s[2]==='arms'){p(1,8,14,2,'#86613a');p(6,8,4,2,'#cda95d')}
 };
 return {menu,reserve,release,list,spec,wall,here,label,code,details,valid}
})();
