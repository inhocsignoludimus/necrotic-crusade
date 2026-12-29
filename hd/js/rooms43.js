// Cached wall elevations. Rasterize once per variant, never edit objects or saves.
const rooms43=(()=>{
 const locations=new WeakMap(),build=buildWorld;
 buildWorld=function(...args){
  const out=build(...args);
  for(const r of shelters42.homes)locations.set(r.L.b,r.L);
  return out
 };
 const cache=new Map(),oldTile=drawTile,oldObj=drawObj;
 const ink='#151a1c',bone='#ddcba1',rust='#ad5537',gold='#ce9c57',metal='#899691';
 const themes=['photo','clock','map','medical','tools','photo','stocks','painting','books'];
 function profile(b){
  if(!b||b.parish04||b.barn)return -1;
  if(b.private42)return 9+b.tier42;
  if(b.t==='mansion')return 7;
  if(b.t==='apartment')return 8;
  return b.t==='house_s'||b.t==='house_m'?(Math.imul(b.id+31,2654435761)>>>0)%7:-1
 }
 function panel(k,art,late){
  const key=k+'/'+art+'/'+late;
  if(cache.has(key))return cache.get(key);
  const c=document.createElement('canvas');c.width=16;c.height=24;
  const g=c.getContext('2d'),p=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  const bunker=k>=9;
  if(bunker){
   const hue=['#47433b','#374745','#494f53'][k-9];
   p(0,0,16,24,hue);p(0,4,16,1,ink);p(0,5,16,1,'#ffffff28');
   p(15,5,1,19,'#10191d66');p(1,6,1,1,metal);p(13,6,1,1,metal);
   p(0,21,16,3,ink);p(0,21,16,1,k===11?gold:metal);
   p(0,0,16,4,'#161e21');p(0,1,16,2,k===11?'#b18959':'#767971');p(0,1,16,1,k===11?'#eac791':'#b3b4a2');
   p(2,0,3,4,ink);p(3,0,1,3,metal)
  }else{
   p(0,0,16,3,'#140f1160');p(0,20,16,4,'#342820');p(0,20,16,1,'#aa8761')
  }
  if(art==='photo'||art==='painting'){
   p(3,7,12,12,'#10131980');p(2,6,12,12,ink);p(3,7,10,10,gold);p(4,8,8,8,'#6e8784');
   if(art==='photo'){
    for(const [x,y,col] of [[5,9,'#713c2e'],[9,9,'#31444a'],[7,11,'#b88c4b']]){
     p(x,y,2,3,bone);p(x,y,2,1,ink);p(x-1,y+3,4,4,col)
    }
   }else{
    p(4,13,8,3,'#344539');p(5,9,2,2,bone);
    for(let j=0;j<5;j++)p(6+j,12-Math.min(j,4-j),1,3,'#424748')
   }
  }else if(art==='map'){
   p(1,7,14,13,ink);p(2,8,12,10,'#c3b991');p(3,9,4,4,'#889066');
   for(let j=0;j<10;j++){p(7+(j>>2),8+j,2,1,'#647d83');p(3+j,15-(j>>1),1,1,'#845a41')}
   p(4,13,2,2,rust);p(11,10,2,2,rust);p(10,16,3,1,'#6a5845')
  }else if(art==='stocks'||art==='books'){
   p(1,6,14,15,ink);
   for(const y of [8,15]){
    for(let x=2;x<14;x+=3){
     if(late&&x===8)continue;
     p(x,y,2,5,[rust,'#577169','#9e8147','#787563'][(x+y)%4]);
     p(x,y+1,2,art==='stocks'?2:1,bone);p(x,y-1,2,1,metal)
    }
    p(1,y+5,14,1,'#886043')
   }
  }else if(art==='filter'){
   p(1,8,14,12,ink);p(2,7,12,12,metal);p(3,8,10,10,'#475050');
   for(let y=9;y<17;y+=2){p(4,y,8,1,ink);p(4,y+1,8,1,'#707973')}
   p(3,18,3,1,gold)
  }else if(art==='medical'){
   p(2,7,13,13,ink);p(2,6,12,12,'#a9b4a9');p(3,7,10,9,bone);
   p(7,8,2,7,'#903e30');p(5,10,6,2,'#903e30');p(4,17,3,1,ink)
  }else if(art==='tools'){
   p(1,7,14,12,'#382f27');p(2,8,12,10,'#72533a');
   for(let x=3;x<14;x+=3){p(x,9,1,7,metal);p(x-1,9,3,2,ink);p(x,13,2,4,x%2?rust:gold)}
  }else if(art==='clock'){
   p(5,6,6,14,'#472d21');p(7,14,1,4,gold);p(6,17,3,2,gold);p(3,5,10,9,ink);p(4,6,8,7,bone);p(7,7,1,4,ink);p(8,10,2,1,ink)
  }else if(art==='valve'){
   p(6,1,5,23,ink);p(7,1,3,22,metal);p(8,1,1,21,'#c5bdaa');
   p(4,10,9,7,ink);p(5,9,7,7,rust);p(6,10,5,5,ink);p(8,10,1,5,rust);p(6,12,5,1,rust);p(8,12,1,1,bone)
  }
  if(late){p(1,6,1,11,'#17151850');p(12,16,2,5,'#20191559')}
  cache.set(key,c);return c
 }
 const layouts=[
  {1:'stocks',2:'photo',4:'map',5:'valve',6:'filter'},
  {1:'valve',2:'photo',4:'filter',6:'map',7:'tools',9:'stocks',10:'filter'},
  {1:'painting',2:'photo',4:'filter',6:'map',7:'books',9:'valve',11:'medical',12:'filter',14:'stocks'}
 ];
 function wall(g,x,y,sx,sy){
  if(window.WORLD?.mapId!=='x'||y+1>=H||map[idx(x,y)]!==TL.WALL)return;
  const i=idx(x,y+1),b=buildings[bld[i]],k=profile(b);
  if(k<0||bld[idx(x,y)]!==b.id||isWallish(x,y+1)||doors.has(i)||(wallFlags(x,y)&10)!==10)return;
  const a=(x+b.id)%5;
  let art;
  if(k<9){
   if(a===0)art=themes[k];
   else if(a===2)art=k===4||k===6?'map':k===1?'books':'photo';
   else return
  }else{
   const L=locations.get(b);if(!L)return;
   const u=x-L.x0;
   art=layouts[b.tier42][u]||'' 
  }
  g.drawImage(panel(k,art,!!TDA),sx,sy+16)
 }
 drawTile=function(g,x,y,u,v){
  oldTile(g,x,y,u,v);
  if(window.WORLD?.mapId!=='x'||!inB(x,y))return;
  const i=idx(x,y),b=buildings[bld[i]];
  if(!b?.private42||map[i]===TL.WALL||objGrid[i]||doors.has(i))return;
  const p=(a,d,w,h,c)=>{g.fillStyle=c;g.fillRect(u+a,v+d,w,h)};
  const up=map[i-W]===TL.WALL,side=map[i-1]===TL.WALL;
  if(up)p(0,0,16,5,'#11131850');
  if(side)p(0,0,4,16,'#15141644');
  const L=locations.get(b);if(!L)return;
  const a=x-L.x0,d=y-L.y0;
  if(b.tier42>0&&d===L.h-3&&a>=1&&a<=4){
   p(0,12,16,4,ink);
   for(let j=0;j<4;j++)for(let z=0;z<16;z+=8)p(z+3-j,12+j,4,1,'#b58b45')
  }
  if(b.tier42===2){
   p(0,0,16,16,'#20273545');p(1,1,14,1,'#d9c39155');p(1,1,1,14,'#d9c39155');
   if(side){p(2,0,3,16,ink);p(3,0,1,16,gold)}
   if(d===5&&a>=4&&a<=12){
    p(0,0,16,16,'#392322');p(0,1,16,14,'#733f39');
    for(const row of [2,13])p(0,row,16,1,gold);
    for(let j=0;j<8;j++){const h=Math.abs(4-j);p(2*j,4+h,2,1,bone);p(2*j,11-h,2,1,bone)}
    p(7,7,3,2,gold)
   }
   if(d===3&&a===13){p(2,2,12,12,'#ddd4bd');p(6,3,4,10,rust);p(3,6,10,4,rust)}
  }else if(side){
   p(1,0,5,16,ink);for(let j=0;j<16;j+=3)p(2,j,3,1,'#6e7470')
  }
  if(TDA&&th(x,y,4302)<.13){p(8,8,5,4,'#9b927e');p(9,9,3,1,'#454643');p(6,4,2,2,'#796652')}
 };
 drawObj=function(g,o,x,y,t){
  oldObj(g,o,x,y,t);
  if(window.WORLD?.mapId!=='x'||!['bed','desk','table','shelf'].includes(o.type))return;
  const b=buildings[bld[idx(o.x,o.y)]];
  if(!b?.private42)return;
  const p=(a,d,w,h,c)=>{g.fillStyle=c;g.fillRect(x+a,y+d,w,h)};
  if(o.type==='bed'){
   p(3,5,10,21,['#82604a','#495e4c','#344a59'][b.tier42]);p(3,6,10,2,bone);
   for(let j=10;j<26;j+=4)p(4,j,8,1,'#10171653')
  }else if(o.type==='desk'){
   p(3,-4,12,10,ink);p(4,-3,10,4,'#354e47');p(5,-2,5,1,isPowered(o)?'#b9c27d':'#617469');
   p(5,3,5,1,metal);p(12,2,2,2,gold);p(13,-10,1,7,metal);
   p(18,1,10,7,bone);p(20,2,1,5,rust);p(22,3,4,1,ink)
  }else if(o.type==='table'){
   p(2,1,11,7,'#87715b');p(4,2,5,4,bone);p(10,1,3,3,ink);p(10,1,3,1,metal)
  }else if(!o.searched&&o.kind==='food'){
   for(let a=2;a<15;a+=4){p(a,5,3,5,rust);p(a,5,3,1,metal);p(a,7,3,1,bone)}
  }
 };
 return {wall,profile}
})();
