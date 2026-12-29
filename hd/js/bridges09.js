// Surveyed spans in Extended 605. Refuse to open a channel if geometry changes.
const spans06 = [[1706,1188,1715,1190],[100,704,103,714],[366,748,369,757],
 [428,742,435,754],[700,708,703,721],[1040,734,1043,747],[1164,739,1167,752],
 [1241,763,1242,774],[1480,799,1483,812]];
const deck06 = new Set();
function under06(px,py){ return deck06.has(idx(Math.floor(px/T),Math.floor(py/T))); }
const world06=buildWorld;
buildWorld=function(){
  deck06.clear();
  world06();
  if(window.WORLD.mapId!=="x")return;
  const wet=(x,y)=>[TL.WATER,TL.SEA].includes(tileAt(x,y));
  for(const [l,t,r,b] of spans06){
    const across=r-l>b-t;
    for(let x=l;x<=r;x++) for(let y=t;y<=b;y++){
      if(![TL.ASPH,TL.RAIL].includes(tileAt(x,y))) continue;
      if(across ? wet(x,t-1)&&wet(x,b+1) : wet(l-1,y)&&wet(r+1,y)) deck06.add(idx(x,y));
    }
  }
};
const tile06=drawTile;
drawTile=function(g,x,y,u,v){
  tile06(g,x,y,u,v);
  if(!deck06.has(idx(x,y)))return;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    if(![TL.SEA,TL.WATER].includes(tileAt(x+dx,y+dy)))continue;
    function line(d,s,w,h,c){
      g.fillStyle=c;
      const q=dx+dy>0?16-d-h:d;
      if(dx)g.fillRect(u+q,v+s,h,w);else g.fillRect(u+s,v+q,w,h);
    }
    line(0,0,16,4,"#191c20");line(1,0,16,1,"#999785");
    line(0,1,3,4,"#5b5e5a");line(0,1,3,1,"#c8c1a1");
    line(3,6,5,1,"#cb9c51");
  }
};
const vehicle06=drawVehicle;
drawVehicle=function(g,v,x,y){
  if(v.kind!=="boat" || !vehCorners(v).some(([a,b])=>under06(a,b))&&!under06(v.x,v.y))
    return vehicle06(g,v,x,y);
  // Clip the hull to visible water. Keep a ghost silhouette for the driver.
  g.save();g.beginPath();
  for(let i=Math.floor(v.x/T)-3;i<=Math.floor(v.x/T)+3;i++)
    for(let j=Math.floor(v.y/T)-3;j<=Math.floor(v.y/T)+3;j++)
      if(!deck06.has(idx(i,j)))g.rect(x+i*T-v.x,y+j*T-v.y,T,T);
  g.clip();vehicle06(g,v,x,y);g.restore();
  if(v===driving){
    g.save();g.globalAlpha=.27;vehicle06(g,v,x,y);g.restore();
  }
};

function visit06(id){
  const c=window.WORLD.castle,m=milBases[0],b=BUNKERS[0];
  let x,y;
  if(id==='boat'){
    x=1710;y=1183;
    const v=vehAt("boat",x*T+8,y*T+8,Math.PI,{fuel:100});
    enterVehicle(v);
  }else{
    const pos={gate:[c.L-5,c.bridgeY+1],base:[m.x0+13,m.y0+10],hatch:[b.x,b.y+1],road:[1702,1189]}[id];
    [x,y]=pos;
    outer:for(let d=0;d<10;d++)for(let i=-d;i<=d;i++)for(let j=-d;j<=d;j++){
      if(boxFree((pos[0]+i)*T+8,(pos[1]+j)*T+12)){
        x=pos[0]+i;y=pos[1]+j;break outer;
      }
    }
  }
  cam.x=player.x=x*T+8;cam.y=player.y=y*T+(driving?14:12);
  time=14;weather.kind="cloudy";weather.int=.2;
  document.querySelector("#toasts").replaceChildren();
  toast(id==="boat"?"S · Sail south under the bridge":id==="road"?"D · Cross the bridge to the castle":"Test Tour · Temporary game");
}
