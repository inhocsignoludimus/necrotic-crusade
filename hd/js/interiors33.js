// Applied once per cached floor tile. No objects, collisions or gameplay RNG.
(()=>{
 const base=drawTile, floors=new Set([TL.LINO,TL.WOOD,TL.KTILE,TL.CARPET,TL.CONC]);
 const themes={diner:1,bar:1,pharmacy:2,hospital:2,books:3,bank:3,hardware:4,warehouse:4,factory:4,supermarket:5,conv:5,kiosk:5,clothes:6};
 drawTile=function(g,x,y,u,v){
  base(g,x,y,u,v);
  if(window.WORLD?.mapId!=="x"||!inB(x,y))return;
  const i=idx(x,y),b=buildings[bld[i]];
  if(!b||!floors.has(map[i])||objGrid[i]||doors.has(i))return;
  const k=themes[businessKind(b)||b.t],r=th(x,y,3301);
  if(!k||r>(TDA?.105:.045)||th(x,y,1423)<.12||th(x,y,1423)>.86)return;
  const p=(a,d,w,h,c)=>{g.fillStyle=c;g.fillRect(u+a,v+d,w,h)};
  const shade="#16151674",paper="#cabd99",rust="#84462d",metal="#879390";
  g.save();
  if(TDA)for(let j=0;j<8;j++)p(1+j,2+j,3,2,"#38251c32");
  switch(k){
   case 1: // coaster, coffee ring, torn receipt
    p(3,6,6,5,shade);p(3,5,6,5,paper);p(4,6,4,3,rust);p(5,7,2,1,paper);
    p(10,3,3,6,"#b8b097");p(10,5,2,1,shade);break;
   case 2: // discarded sterile wrappers
    p(3,7,10,4,shade);p(3,6,10,4,"#afbdb1");p(4,6,1,4,"#527d79");
    for(let a=6;a<12;a+=2)p(a,7,1,2,"#637474");break;
   case 3: // folded ledger with binding
    p(3,5,10,8,shade);p(2,4,11,8,"#674536");p(3,4,9,7,paper);
    p(7,4,1,7,"#897453");for(let a of [4,9])for(let j of [5,7,9])p(a,j,2,1,shade);break;
   case 4: // stencilled loading bay corners
    for(let a=0;a<3;a++){p(2+a*4,10,3,2,"#b59149");p(2,2+a*4,2,3,"#b59149")}
    p(7,5,5,2,shade);p(7,5,5,1,metal);break;
   case 5: // flattened fruit carton
    p(2,5,12,7,shade);p(2,4,12,7,"#91704b");p(4,4,1,7,"#674d35");
    p(11,4,1,7,"#674d35");p(6,6,4,3,"#c2a778");p(7,6,2,2,rust);break;
   case 6: // fabric offcuts
    p(3,4,6,9,"#533c49");p(4,5,4,1,"#9c7280");p(6,8,7,4,"#53646c");p(6,9,7,1,metal);break;
  }
  if(TDA){
    for(let j=0;j<4;j++){p(3+j*3,12-j*2,2,2,shade);p(3+j*3,11-j*2,1,1,paper)}
  }
  g.restore();
 };
})();
