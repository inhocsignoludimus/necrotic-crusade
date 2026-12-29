// Blackridge, Extended Island. Static plant, no public grid or spawning.
const blackridge50=(()=>{
 const w=48,h=34,mask=new Uint8Array(w*h),build=buildWorld,save=serialize,load=applySave;
 let site=null,art=null,loading=null;
 const solid=(x,y)=>!!site&&x>=site.x&&x<site.x+w&&y>=site.y&&y<site.y+h&&!!mask[(y-site.y)*w+x-site.x];
 function block(x,y,a,b){for(let j=y;j<y+b;j++)mask.fill(1,j*w+x,j*w+x+a)}
 function fit(x,y,avoid){
  if(x<3||y<3||x+w+3>=W||y+h+3>=H)return false;
  if(typeof plant!=='undefined'&&plant&&Math.hypot(plant.cx-x-24,plant.cy-y-17)<110)return false;
  for(let v=-1;v<=h;v++)for(let u=-1;u<=w;u++){
   const i=idx(x+u,y+v),t=map[i],o=objGrid[i];
   if(bld[i]>=0||doors.has(i)||avoid.has(i)||o&&o.type!=='tree'||t!==TL.GRASS&&t!==TL.FOREST&&t!==TL.DIRT)return false
  }
  return true
 }
 function locate(){
  const avoid=new Set();
  const exclude=(x,y)=>{for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)avoid.add(idx(x+i,y+j))};
  for(const a of [...vehicles,...(typeof npcs==='undefined'?[]:npcs)])exclude(Math.floor(a.x/T),Math.floor(a.y/T));
  for(const [x,y] of loading?.veh||[])exclude(Math.floor(x/T),Math.floor(y/T));
  for(const a of loading?.placed||[])exclude(a.x,a.y);
  for(const [,x,y] of loading?.built||[])exclude(x,y);
  if(loading?.p&&!loading.blackridge50)exclude(Math.floor(loading.p.x/T),Math.floor(loading.p.y/T));
  const prev=loading?.blackridge50;
  if(prev&&Number.isInteger(prev.x)&&Number.isInteger(prev.y)&&fit(prev.x,prev.y,new Set()))return {x:prev.x,y:prev.y};
  const cx=(W>>1)-24,cy=(H>>1)-17;
  for(let r=0;r<=440;r+=6)for(let j=-r;j<=r;j+=6)for(const [dx,dy] of [[j,r],[j,-r],[r,j],[-r,j]]){
   if(fit(cx+dx,cy+dy,avoid))return {x:cx+dx,y:cy+dy}
  }
  return null
 }
 function plan(){
  mask.fill(0);block(0,0,w,1);block(0,1,1,33);block(47,1,1,15);block(47,20,1,14);block(1,33,20,1);block(27,33,20,1);
  // Accessible maintenance chambers at ground level; upper cooling towers remain scenic.
  for(const x of [3,13]){
   block(x,3,8,1);block(x,4,1,8);block(x+7,4,1,8);
   block(x+1,11,2,1);block(x+4,11,3,1);
  }
  block(24,3,13,1);block(24,4,1,9);block(36,4,1,9);
  block(25,12,5,1);block(31,12,5,1);
  block(27,5,7,2);block(27,9,2,2);block(32,9,2,2);
  block(39,3,6,10);
  for(const x of [3,9,15])block(x,16,4,4);
  for(const x of [28,34,40])block(x,22,4,7);
  for(const x of [3,14]){
   block(x,23,9,1);block(x,24,1,7);block(x+8,24,1,7);
   block(x+1,30,3,1);block(x+5,30,3,1);
   block(x+2,25,5,1);block(x+2,27,1,2);block(x+6,27,1,2)
  }
 }
 buildWorld=function(...args){
  site=null;art=null;const out=build(...args);
  if(window.WORLD?.mapId!=='x')return out;
  plan();site=locate();if(!site)return out;
  for(let y=site.y-1;y<=site.y+h;y++)for(let x=site.x-1;x<=site.x+w;x++){
   const i=idx(x,y);
   if(objGrid[i]?.type==='tree')removeObjRaw(objGrid[i]);
   if(x>=site.x&&x<site.x+w&&y>=site.y&&y<site.y+h){map[i]=solid(x,y)?TL.WALL:TL.CONC;fden[i]=0;mat[i]=5}
   refreshWalk(x,y)
  }
  chunkCache.clear();return out
 };
 serialize=function(...a){const s=save(...a);if(site)s.blackridge50={...site};return s};
 applySave=function(s,...a){loading=s;try{return load(s,...a)}finally{loading=null}};
 function paint(g,cx,cy,bw,bh){
  if(!site)return;
  const x=site.x*T-cx,y=site.y*T-cy;
  if(x>=bw||y>=bh||x+w*T<=0||y+h*T<=0)return;
  if(!art)art=render();
  g.drawImage(art,x,y);
  if(typeof blackridge51!=='undefined')blackridge51.paint(g,x,y)
 }
 function render(){
  const c=document.createElement('canvas');c.width=w*T;c.height=h*T;const g=c.getContext('2d');
  const p=(x,y,a,b,col)=>{g.fillStyle=col;g.fillRect(x,y,a,b)};
  const ink='#171e20',dim='#11171a80',steel='#78807b',rust='#9d5239',gold='#d3a751',ivory='#dbd1b8';
  const oval=(x,y,a,b,col)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fill()};
  const label=(x,y,t,col=ivory,size=11)=>{g.fillStyle=col;g.font='bold '+size+'px monospace';g.textAlign='center';g.fillText(t,x,y)};
  function hazard(x,y,a){
   p(x,y,a,6,ink);for(let j=0;j<6;j++)for(let i=0;i<a-9;i+=12)p(x+i+j,y+j,5,1,gold)
  }
  for(let y=0;y<544;y+=16)for(let x=0;x<768;x+=16){
   p(x,y,16,16,'#484b46');p(x,y,15,15,th(x,y,50)<.5?'#56574f':'#50544e');
   for(let i=0;i<7;i++)p(x+Math.floor(th(x,y,i)*14),y+Math.floor(th(y,x,i)*15),2,1,'#25272350')
  }
  p(18,233,750,105,'#373b3b');p(368,327,64,217,'#373b3b');
  for(let i=20;i<768;i+=30)p(i,285,16,2,'#c2b99b8a');
  for(let j=342;j<540;j+=21)p(398,j,2,12,'#c2b99b8a');
  for(let i=0;i<2200;i++)p(Math.floor(th(i,3,4)*766),Math.floor(th(i,4,5)*542),3,2,'#17191528');
  function rim(x,y,a,b){p(x+4,y+5,a,b,dim);p(x,y,a,b,ink);p(x+2,y+2,a-4,b-4,steel);p(x+3,y+4,a-6,b-7,'#404748')}
  function pipe(x,y,len){
   p(x,y,len,10,ink);p(x,y+1,len,6,'#85624c');p(x,y+2,len,2,'#ba9d77');
   for(let i=4;i<len-4;i+=24){p(x+i,y-1,5,11,ink);p(x+i+2,y,2,8,steel)}
  }
  for(let i=0;i<mask.length;i++)if(mask[i]){
   const x=i%w*16,y=(i/w|0)*16;
   if(x===0||y===0||x===752||y===528){rim(x,y,16,16);p(x+3,y+4,10,7,'#656861')}
  }
  for(const x of [48,208]){
   const mid=x+64;
   oval(mid+4,154,66,44,dim);oval(mid,151,64,40,ink);
   for(let j=0;j<105;j++){
    const r=Math.floor(43+17*((j-35)/70)**2);
    for(let k=-r;k<r;k+=2){
     const z=Math.floor(92-30*k/r+11*Math.sin(k*2)+(j%23===0?-22:0));
     p(mid+k,68+j+Math.floor(16*Math.sqrt(1-(k/r)**2)),2,3,'rgb('+z+','+(z+4)+','+z+')')
    }
   }
   for(const [a,b,col] of [[51,24,ink],[49,22,'#989983'],[43,18,'#484d45'],[38,14,'#151d1c']])oval(mid,69,a,b,col);
   label(mid,143,x===48?'01':'02',ivory,21);
   hazard(x,192,128)
  }
  rim(384,48,208,160);
  for(let i=0;i<6;i++){
   const x=390+33*i;p(x,54,29,146,'#697172');p(x+21,54,8,146,'#363f43');
   for(let j=57;j<198;j+=7)p(x,j,21,1,'#92948b');
   for(let j=66;j<178;j+=32){p(x+3,j,14,19,ink);p(x+5,j+2,10,15,'#43585b')}
  }
  pipe(36,213,688);rim(398,143,181,47);label(488,164,'BLACKRIDGE',ivory,21);label(488,180,'THERMAL STATION',gold);
  rim(624,48,96,160);
  for(const y of [78,151]){
   oval(677,y+12,37,26,dim);
   for(let j=0;j<36;j++)oval(672,y+23-j,25,13,j%18<9?rust:ivory);
   oval(672,y-12,25,13,steel);oval(672,y-12,19,9,ink)
  }
  for(const x of [48,144,240]){
   oval(x+34,299,32,24,dim);oval(x+32,296,31,23,ink);oval(x+32,286,30,24,'#875643');oval(x+32,281,28,22,'#b98158');oval(x+32,281,25,19,'#946345');oval(x+38,276,6,4,ink)
  }
  for(const x of [448,544,640]){
   rim(x,352,64,112);
   for(let j=359;j<452;j+=23){
    p(x+6,j,52,18,ink);for(let i=9;i<=55;i+=7)p(x+i,j+2,3,12,steel);
    p(x+16,j+6,32,3,'#9f724e')
   }
   hazard(x,458,64)
  }
  for(const x of [48,224]){
   for(let j=0;j<8;j++)for(let i=0;i<9;i++)if(mask[(23+j)*w+x/16+i])rim(x+i*16,368+j*16,16,16);
   p(x+16,384,112,96,x===48?'#594f42':'#38484a');
   rim(x+32,400,80,16);
   for(let i=36;i<108;i+=18){p(x+i,403,13,9,ink);p(x+i+1,404,11,1,steel)}
   for(const i of [32,96]){rim(x+i,432,16,32);p(x+i+3,435,10,23,x===48?rust:'#475963')}
   p(x,368,144,16,ink);label(x+72,380,x===48?'WORKSHOP':'ADMIN / CONTROL',gold)
  }
  label(485,264,'UNIT 01    /    STATUS','#b0a890',14);label(575,493,'SWITCHYARD',ivory,15);
  hazard(336,525,96);hazard(756,256,12);label(400,516,'GATE A');label(717,314,'GATE B');
  return c
 }
 return {get site(){return site},solid,paint,render}
})();
