"use strict";
const streets39=(()=>{
 // Local materials, roof finish and pavement motif. No changes to saved map IDs.
 const towns={
 "Port Halden":["cargo","#375862","#c39653"],Saltmarsh:["quay","#456d69","#d3c4a1"],
 Ironvale:["steel","#574641","#d39443"],Kingsbridge:["civic","#495664","#c8aa71"],
 Elmstead:["farm","#82603d","#c4ad6c"],Ashgrove:["market","#7e3d31","#e0b679"],
 Fairview:["garden","#576746","#b6bb96"],Highcrest:["ridge","#485662","#b3bdbd"],
 Redwater:["yard","#6d3330","#ce8d6a"],"Cedar Falls":["timber","#475641","#c29564"],
 Westbrook:["civic","#514944","#cba27e"],Riverside:["quay","#34545b","#a8b9ae"],
 Millbrook:["timber","#6c5035","#bcaa76"],Brookhaven:["garden","#395451","#c2b798"],
 Oakridge:["ridge","#4c4939","#d5b581"],Ashford:["market","#72473f","#c39867"],
 Dunmore:["yard","#4f4840","#bc8454"],Harlow:["civic","#40625e","#c6c6a9"],
 Pinecrest:["timber","#324737","#a7a66f"]};
 const lanes=new Map(),profiles=new Map(),routes=[];
 const city=(x,y)=>regions[regionId[idx(x,y)]]?.name;
 const outside=(x,y)=>{
  if(!inB(x,y))return false;
  const i=idx(x,y);
  return bld[i]<0&&!doors.has(i)&&walk[i]&&!RDIR?.[i]&&
    [TL.GRASS,TL.DIRT,TL.CONC,TL.PARK,TL.WALK].includes(map[i])&&boxFree(x*T+8,y*T+11,true);
 };
 // Draw inside the cached building silhouette. Keep the entire walkable strip clear.
 // Only paint along the wall. Each tile is drawn independently across chunk seams.
 function traces(p,story,late){
  const ink='#181b1e',paper='#d4c7a6',grey='#85877d';
  if(story==='departure'){
   p(1,2,10,12,'#12131685');p(3,1,5,3,ink);p(4,2,3,1,grey);
   p(0,3,10,9,ink);p(1,4,8,7,'#93583c');p(1,4,8,1,'#c18355');
   for(const y of [5,9])p(1,y,8,1,'#4c3328');
   p(5,6,3,2,paper);p(11,11,3,4,paper);p(12,12,1,2,grey);
   if(late){p(1,6,8,5,ink);p(2,7,4,3,'#687580');p(5,8,3,4,'#96826c');p(9,3,4,2,'#aeaaa0')}
  }else if(story==='camp'){
   p(1,1,10,15,'#10161ba6');p(1,0,8,15,'#454e39');p(2,1,6,13,'#747752');
   p(2,1,6,3,late?'#847b67':paper);
   for(let j=5;j<14;j+=3)p(2,j,5,1,'#515739');
   p(10,5,3,4,ink);p(10,5,3,1,grey);p(10,7,3,1,'#98543d');
   if(late){p(4,8,5,3,'#302e28');p(6,7,3,1,'#302e28');p(11,11,3,2,grey)}
  }else if(story==='poster'){
   p(2,3,10,13,'#15171999');p(1,2,10,12,paper);p(2,3,8,2,'#8f3529');
   p(3,6,6,5,'#807d70');p(5,6,2,3,ink);p(4,9,4,2,ink);p(3,12,6,1,'#564d45');
   if(late){p(1,10,3,4,'#443f39');p(0,13,3,2,paper)}
  }else if(story==='glass'){
   for(let j=0;j<(late?12:4);j++){
    const x=2+(j*7)%11,y=1+j*5%13;
    p(x,y,2,2,'#54727c');p(x,y,1,1,'#b2d1ca')
   }
  }
  if(late&&story==='fight'){
   for(let j=0;j<9;j++){
    const x=1+j*7%13,y=1+j*5%13;
    p(x,y+1,2,1,ink);p(x,y,2,1,'#bf995b')
   }
   p(2,8,4,7,ink);p(3,9,2,4,grey);
   if(typeof OPTS!=='undefined'&&OPTS.blood){p(6,5,6,4,'#642d26ab');p(8,3,2,8,'#652d29ac')}
  }
 }
 function glazing(p,late){
  p(0,-15,32,15,'#15181b');p(1,-14,30,11,'#39505a');
  for(let i=0;i<8;i++)p(3+i,-13,2,9-i,'#667e83');
  p(15,-14,2,11,'#181b1c');p(0,-3,32,2,'#827b6e');
  for(let i=0;i<6;i++){
   p(21+i,-10+i,1,1,'#bccac5');p(21-i%3,-10-i%4,1,1,'#bccac5')
  }
  p(20,-10,4,4,'#111618');p(22,-12,3,5,'#111618');
  if(late){
   p(18,-13,10,9,'#111618');
   for(let i=0;i<28;i++){
    const y=-13+Math.floor(i/4);p(2+i,y,1,4,'#513427');p(2+i,y,1,2,'#a37950');
    p(2+i,-18-y,1,3,'#795337')
   }
   for(let x of [4,27])p(x,-10,1,1,'#271e1a')
  }
 }
 const backs=new Map();
 function service(g,b,trim){
  for(const {vertical,j,type} of backs.get(b.id)||[]){
   g.save();
   if(vertical){g.translate(b.w*T+1,6+j*T);g.transform(0,1,1,0,0,0)}
   else g.translate(2+j*T,b.h*T+5);
   const p=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
   const dark='#141a1c',steel='#677274',light='#a2aaa0';
   if(type==='window41')glazing(p,!!TDA);
   else if(type==='escape'){
    p(0,-17,32,17,'#10131595');
    for(let x=0;x<32;x+=3)p(x,-9,1,8,steel);
    for(let i=0;i<9;i++){
     p(3+i*2,-18+i,10,3,dark);p(3+i*2,-18+i,9,1,light)
    }
    for(let x=0;x<32;x+=5)p(x,-9,2,9,dark);
    p(0,-10,32,2,dark);p(0,-10,32,1,steel);p(0,-2,32,2,dark)
   }else if(type==='laundry'){
    for(let x=0;x<32;x++)p(x,-15+Math.floor(Math.sin(x/10)*3),1,1,dark);
    ['#aeab92','#586b76','#8d5041','#847e69'].forEach((c,i)=>{
     const x=2+i*8,y=-15+(i===1||i===2?2:1);
     p(x+1,y+2,6,9,'#16161788');p(x,y,6,8+i%2,c);p(x+1,y,1,7,'#fff3cb45');p(x+4,y,1,8,'#160f2244');p(x,y-1,1,2,trim)
    })
   }else if(type==='bin'){
    p(4,-13,24,13,dark);p(5,-12,22,10,'#455948');p(5,-12,22,1,'#90a18a');
    for(let x=7;x<27;x+=4)p(x,-11,2,6,'#283b36');
    p(4,-5,24,1,steel);p(8,-3,4,1,trim);p(21,-3,4,1,trim)
   }else if(type==='mesh'){
    p(0,-9,32,9,'#13171988');
    for(let x=0;x<32;x++)for(let y=0;y<8;y++)if((x+y)%6===0||(x-y)%6===0)p(x,y-8,1,1,steel);
    for(let x=0;x<=30;x+=15)p(x,-10,2,10,dark);
    p(0,-9,32,1,light)
   }else{
    // Sealed loading shutter, no interaction prompt.
    p(5,-16,22,16,dark);p(7,-14,18,12,steel);
    for(let y=-13;y<-2;y+=3)p(7,y,18,1,'#384244');
    p(5,-16,22,2,trim);p(14,-5,4,2,dark);
    for(let x=6;x<26;x+=4)p(x,-2,2,2,'#bf9047')
   }
   g.restore()
  }
 }
 function scan(){
  backs.clear();
  lanes.clear();profiles.clear();routes.length=0;
  if(window.WORLD?.mapId!=="x")return;
  for(const b of buildings){
   if(!b||b.bunker||b.t==="train")continue;
   const name=city(b.x+(b.w>>1),b.y+(b.h>>1));
   if(!Object.hasOwn(towns,name))continue;
   profiles.set(b.id,towns[name]);
   // Scan along the east and south facades. Both sides must face buildings.
   for(const vertical of [true,false]){
    const len=vertical?b.h:b.w;
    const at=(j,d)=>vertical?[b.x+b.w+d,b.y+j]:[b.x+j,b.y+b.h+d];
    let run=[],gap=0;
    function flush(){
     if(run.length>=4){
      const ends=[run[0].j-1,run.at(-1).j+1].map(j=>{
       for(let d=0;d<gap;d++){const [x,y]=at(j,d);if(outside(x,y)||inB(x,y)&&map[idx(x,y)]===TL.ASPH&&!solidTile(x,y))return true}
       return false;
      });
      if(ends.some(Boolean)){
       const route={name,vertical,gap,ends,tiles:[]};
       for(const row of run)for(let d=0;d<gap;d++){
        const key=row.cells[d];
        lanes.set(key,{vertical,d,gap,j:row.j,style:towns[name]});route.tiles.push(key);
       }
       routes.push(route);
       if(!b.parish04&&!b.barn&&["house_s","house_m","apartment","mansion","warehouse","shop"].includes(b.t)){
        const seed=(b.x*37+b.y*71+run[0].j*17+Number(vertical))>>>0;
        const home=b.t.startsWith("house")||b.t==="mansion";
        const options=home?["laundry","mesh","bin"]:b.t==="apartment"?["escape","laundry"]:["bin","shutter","mesh"];
        const list=backs.get(b.id)||[];
        for(let j=run[0].j+1;j+1<run.at(-1).j;j+=4){
         if([j-1,j,j+1,j+2].some(k=>doors.has(idx(...at(k,-1)))))continue;
         const type=b.t==="shop"&&seed%3===0&&list.length===0?"window41":options[(seed+list.length)%options.length];
         list.push({vertical,j,type});
         if(gap>=2){
          const tile=run[j-run[0].j].cells[0],other=run[j-run[0].j+1].cells[0];
          const story=type==="window41"?"glass":b.t==="apartment"?"departure":["poster","camp","departure","fight"][(seed+list.length)%4];
          lanes.get(tile).story=story;
          if(story!=="fight"&&seed%2===0)lanes.get(other).story="fight";
         }
         route.detail=type;
        }
        if(list.length)backs.set(b.id,list);
       }
      }
     }
     run=[];
    }
    for(let j=0;j<len;j++){
     const cells=[];let found=false;
     for(let d=0;d<=7;d++){
      const [x,y]=at(j,d);if(!inB(x,y))break;
      const key=idx(x,y);
      if(bld[key]>=0){found=bld[key]!==b.id;break}
      if(!outside(x,y))break;
      cells.push(key);
     }
     if(!found||!cells.length||cells.length!==gap)flush();
     if(found&&cells.length){gap=cells.length;run.push({j,cells})}
    }
    flush();
   }
  }
 }
 const build=buildWorld,base=drawTile,roof=makeRoof;
 buildWorld=function(...a){const result=build(...a);scan();chunkCache.clear();return result};
 drawTile=function(g,x,y,u,v){
  base(g,x,y,u,v);
  if(window.WORLD?.mapId!=="x"||!inB(x,y))return;
  const i=idx(x,y),t=map[i],lane=lanes.get(i);
  if(t!==TL.WALK&&!lane)return;
  if(lane&&!outside(x,y))return;
  const style=lane?.style||towns[city(x,y)];
  if(!style)return;
  const [kind,baseColor,trim]=style;
  const p=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(u+a,v+b,w,h)};
  const r=th(x,y,3901);
  if(!lane){
   p(0,0,16,16,baseColor+"55");
   if(["market","civic","garden"].includes(kind)){
    for(let j=4;j<16;j+=4){p(0,j,16,1,"#18191c49");p((j%8)+4,j-3,1,3,"#18191c55")}
    if((x+y)%4===0){p(6,6,4,4,trim+"ac");p(7,7,2,2,baseColor)}
   }else if(["cargo","steel","yard"].includes(kind)){
    if((x+2*y)%6===0){p(4,4,9,8,"#23292a");for(let j=5;j<13;j+=2)p(j,5,1,6,"#616060")}
   }else if(r<.45){for(let j=0;j<4;j++)p(2+j*3,4+Math.floor(th(x,y,j)*8),2,1,trim+"87")}
   return;
  }
  const line=(a,b,w,h,c)=>lane.vertical?p(a,b,w,h,c):p(b,a,h,w,c);
  if(kind==="farm"){
   p(0,0,16,16,"#69533b");
   for(let j=0;j<22;j++)p(Math.floor(15*th(x,y,j)),Math.floor(16*th(y,x,80+j)),2,1,j%3?"#514531":"#8b7351");
   for(let a of [3,12]){line(a,0,2,16,"#332c2388");line(a+2,0,1,16,"#a88a5440")}
   for(let j=0;j<5;j++)line(1,3*j,2,2,j%2?"#536131":"#9d914a");
   return;
  }
  const dock=kind==="quay"||kind==="timber"||kind==="cargo";
  p(0,0,16,16,dock?"#494236":"#35383a");
  p(0,0,16,16,baseColor+"48");
  for(let j=0;j<16;j+=dock?4:8){
   line(0,j,16,1,"#14191c80");line(0,j+1,16,1,"#d5c59923");
   line((j+lane.j%2*4)%12,j+1,1,dock?3:7,"#13171c66")
  }
  if(lane.d===0){
   line(0,0,5,16,"#10141b68");line(0,0,2,16,"#090c1090");
   if(!dock&&lane.j%4===1){
    line(2,3,6,10,"#161a1b");for(let j=4;j<13;j+=2)line(3,j,4,1,"#63605a")
   }
  }
  if(lane.d===lane.gap-1){
   line(14,0,2,16,"#14171b75");
   if(["cargo","steel","yard"].includes(kind))for(let j=1;j<16;j+=5)line(12,j,1,3,trim)
  }
  if(kind==="cargo"&&lane.d===0){
    line(1,0,1,16,"#bc975d");
    if(lane.j%3===0){
     line(1,3,6,9,"#191e1e");line(2,4,3,7,"#71716a");
     line(1,5,5,1,"#bfab79");line(2,9,4,1,"#b49969");
    }
  }
  if(kind==="steel"&&lane.d===0){
   line(0,0,4,16,"#222123");line(1,0,2,16,"#88472f");line(1,0,1,16,"#bb7957");
   line(0,7,4,2,"#4b5050");line(0,7,4,1,"#a59e85");
  }
  if(r<.28){line(4,6,9,4,"#1a2a31a5");line(6,5,5,1,"#7889887e");line(7,8,5,1,"#6e858957")}
  if(lane.story)traces(line,lane.story,!!TDA);
  if(r>(TDA?.72:.93)){p(5,9,4,3,"#aa9d81");p(6,10,2,1,"#524c41");p(11,6,2,2,trim)}
 };
 makeRoof=function(b){
  const c=roof(b),style=profiles.get(b.id);
  if(!c||!style||window.WORLD?.mapId!=="x"||b.parish04||b.barn||!["house_s","house_m","apartment","mansion","warehouse","shop"].includes(b.t))return c;
  const [kind,baseColor,trim]=style,g=c.getContext("2d"),w=c.width,h=c.height;
  if(w<54||h<50)return c;
  const p=(x,y,a,d,col)=>{g.fillStyle=col;g.fillRect(x,y,a,d)};
  const ink="#15191b",shadow="#100f1280";
  g.save();
  const store=b.t==="shop",shed=b.t==="warehouse";
  if(!store){
   p(1,1,w-2,h-3,baseColor+"60");
   if(["cargo","steel","yard","ridge"].includes(kind)){
    for(let x=6;x<w-3;x+=9){
     p(x,2,1,h-5,"#f6dfb732");p(x+1,2,1,h-5,"#1414196a");
    }
   }
   p(1,h-5,w-2,3,ink);p(2,h-5,w-4,1,trim);
  }
  const band=store?6:9;
  p(2,1,w-4,band,baseColor);p(2,1,w-4,1,trim);p(2,band+1,w-4,2,shadow);
  if(kind==="cargo"){
   for(let a=9;a<w-9;a+=24){
    p(a,2,12,4,"#243337");p(a+1,2,10,1,"#608387");p(a+3,4,6,1,trim);
   }
  }else if(["steel","yard"].includes(kind)){
   for(let x=6;x<w-10;x+=10)for(let j=0;j<4;j++)p(x+3-j,2+j,4,1,trim);
  }else if(["market","quay"].includes(kind)){
   for(let x=3;x<w-7;x+=12)p(x,2,5,band-1,trim);
  }else for(let x=5;x<w-7;x+=16)p(x,3,3,3,trim);
  if(store){service(g,b,trim);g.restore();return c}
  // Roof hardware stays on the top slope, clear of entrance signs.
  const x=9+Math.floor(th(b.id,1,3991)*(w-46)),y=13;
  if(kind==="cargo"||kind==="quay"){
   p(x+2,y+10,24,5,shadow);p(x,y+8,24,4,ink);p(x+2,y+8,20,1,trim);
   p(x+4,y,2,9,ink);p(x+5,y,1,8,trim);
   for(let i=0;i<5;i++)p(x+6+i*2,y+i,11-i*2,1,kind==="quay"?"#c07549":"#c2b175");
   for(let i=0;i<3;i++)p(x+15+i*3,y+5,2,3,"#707e7a");
  }else if(kind==="steel"||kind==="yard"||shed){
   const count=shed?Math.min(4,Math.floor((w-14)/23)):1;
   for(let n=0;n<count;n++){
    const a=shed?8+n*23:x;
    p(a+3,y+4,17,13,shadow);p(a,y,17,13,ink);p(a+1,y+1,15,10,"#767976");
    for(let j=0;j<4;j++)p(a+3,y+2+j*2,11,1,"#252d31");
    p(a+1,y+11,15,1,trim);
   }
  }else if(kind==="garden"||kind==="civic"||kind==="market"){
   p(x+3,y+3,24,12,shadow);p(x,y,24,12,ink);p(x+1,y+1,22,10,trim);
   for(let j=0;j<3;j++){p(x+2+j*7,y+2,6,8,"#263b43");p(x+2+j*7,y+2,6,2,"#667776")}
  }else{
   p(x+3,y+5,13,13,shadow);p(x,y,12,14,ink);p(x+1,y+2,10,11,"#764934");
   for(let j=4;j<13;j+=3)p(x+1,y+j,10,1,"#482c23");
   p(x-1,y,14,4,trim);p(x+2,y+1,8,2,ink);
  }
  service(g,b,trim);g.restore();return c;
 };
 return {scan,lanes,profiles,routes,towns,backs};
})();
