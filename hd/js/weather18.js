// Scene effects are a function of world coordinates and render time only.
(()=>{
 document.title="After Light · Cedar 18 · Extended Island";
 for(const n of document.querySelectorAll("#town04 small,#albrand small"))n.textContent=n.textContent.replace("CEDAR 17","CEDAR 18");
 const weatherDraw=drawWeather,actor=drawPlayer;
 const road=(x,y)=>inB(x,y)&&bld[idx(x,y)]<0&&[TL.ASPH,TL.WALK,TL.CONC,TL.PIER].includes(map[idx(x,y)]);
 drawWeather=function(g,w,h,t,cx,cy){
  weatherDraw(g,w,h,t,cx,cy);
  if(OPTS.low26)return;
  if(player.inB>=0||levelAt(player.x,player.y))return;
  const rain=rainAmount();
  g.save();
  // One candidate per 32-pixel square, no growing particle list.
  for(let j=Math.floor(cy/32);j<=(cy+h)/32;j++)for(let i=Math.floor(cx/32);i<=(cx+w)/32;i++){
   const seed=th(i,j,1809);
   const a=32*i+Math.floor(seed*31),b=32*j+Math.floor(th(i,j,1810)*31);
   if(!road(a>>4,b>>4))continue;
   const x=Math.round(a-cx),y=Math.round(b-cy);
   if(rain>0){
    const age=(t*.0014+seed*7)%1;
    if(age>.55)continue;
    const r=1+Math.floor(age*9);
    g.fillStyle="#adcddd";g.globalAlpha=(.58-age)*Math.min(1,rain*1.6);
    g.fillRect(x-r,y,2,1);g.fillRect(x+r-1,y,2,1);
    if(r>2){g.fillRect(x-1,y-1,3,1);g.fillRect(x-1,y+1,3,1)}
   }else if(!wx().snow&&seed<.11){
    const f=t*.001+seed*100;
    const u=x+Math.round(5*Math.sin(f)),v=y+Math.round(2*Math.sin(f*2));
    g.globalAlpha=.72;g.fillStyle="#896345";g.fillRect(u,v,3,1);
    g.fillStyle="#c2a062";g.fillRect(u+1,v-1,2,1)
   }
  }
  g.restore()
 };
 drawPlayer=function(g,x,y){
  const h=player;
  if(h.moving&&h.inB<0&&rainAmount()>0&&road(h.x>>4,h.y>>4)){
   const phase=((h.phase/Math.PI+.5)%1+1)%1;
   if(phase<.65){
    const a=Math.round(x)+(Math.sin(h.phase)>0?3:-3),b=Math.round(y),r=2+Math.floor(phase*8);
    g.fillStyle="#b5d4dd88";g.fillRect(a-r,b,2,1);g.fillRect(a+r,b,2,1);
    g.fillRect(a-1,b+1,3,1);
    if(h.sprint03){g.fillRect(a-r+1,b-2,1,1);g.fillRect(a+r-1,b-3,1,1)}
   }
  }
  actor(g,x,y)
 };
})();
