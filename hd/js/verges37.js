// Render only on the land side of edges. Keep bridge decks and channels clear.
(()=>{
 const base=drawTile,dirs=[[0,-1],[1,0],[0,1],[-1,0]];
 const ground=new Set([TL.GRASS,TL.FOREST,TL.PARK,TL.DIRT,TL.SAND,TL.FIELD]);
 drawTile=function(g,x,y,u,v){
  base(g,x,y,u,v);
  if(!EXPANDED_WORLD||window.WORLD!==EXPANDED_WORLD||!inB(x,y))return;
  const i=idx(x,y),t=map[i];
  if(!ground.has(t)||RDIR?.[i]||bld[i]>=0||doors.has(i))return;
  const p=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(u+a,v+b,w,h)};
  let reed=false;
  for(let side=0;side<4;side++){
   const [dx,dy]=dirs[side],n=tileAt(x+dx,y+dy);
   const river=n===TL.WATER,sea=n===TL.SEA,road=n===TL.ASPH,walk=n===TL.WALK;
   const fringe=n===TL.FOREST&&(t===TL.GRASS||t===TL.PARK||t===TL.DIRT);
   if(!(river||sea||road||walk||fringe))continue;
   const edge=(a,b,w,h,c)=>{
    const q=dx+dy>0?16-b-h:b;
    if(dx)p(q,a,h,w,c);else p(a,q,w,h,c)
   };
   const rnd=k=>th(x,y,37300+side*100+k);
   for(let j=0;j<8;j++){
    const a=2*j,f=rnd(j),h=1+Math.floor(f*4);
    if(river||sea){
     edge(a,0,2,h+2,river?"#1e382c88":"#503e3278");
     edge(a,0,2,h,river?"#212719a0":"#3f464b66");
     if(f>.66)edge(a,h,2,1,river?"#89935996":"#ead5a592");
    }else if(fringe){
     edge(a,0,2,2*h,"#14251e67");if(f>.56)edge(a,h,2,1,"#738051ae");
    }else{
     edge(a,0,2,walk?h:h+2,walk?"#262a2480":"#86786379");
     if(f>.32){edge(a,1,1+h%2,1,"#29271fc0");edge(a,h,1,1,"#aea58cab")}
    }
   }
   if(river&&!reed&&rnd(20)>.25&&!objGrid[i]){
    reed=true;
    const a=dx>0?11:dx<0?2:4+Math.floor(rnd(21)*5),b=dy<0?6:dy>0?14:9;
    for(let j=0;j<4;j++){
     const h=2+Math.floor(rnd(23+j)*4);
     p(a+j,b-h,1,h,j%2?"#8e904e":"#525e32");p(a+j,b,1,1,"#222a20");
     if(h>3)p(a+j,b-h-1,1,2,"#ac8146");
    }
   }
  }
  if(t!==TL.GRASS&&t!==TL.FOREST&&t!==TL.PARK)return;
  const patch=th(x>>2,y>>2,3777);
  if(patch<.55||th(x,y,3778)<.56||objGrid[i])return;
  const a=4+Math.floor(th(x,y,3779)*8),b=6+Math.floor(th(x,y,3780)*8);
  p(a-3,b,7,2,"#18221979");
  for(let j=0;j<5;j++){
   const h=2+Math.floor(th(x+j,y,3781)*4);
   p(a-2+j,b-h,1,h,j%2?"#434d2c":"#68723e");
   p(a-2+j,b-h,1,1,patch>.87?"#b7a26a":"#899558");
  }
 };
})();
