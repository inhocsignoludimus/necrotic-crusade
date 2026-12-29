// Extended Island: inlaid shop floors and merchandise. Render-only overlays.
(() => {
  "use strict";
  const tile = drawTile, object = drawObj;
  const styles = {
    diner:["#923e32","#d8be94"],bar:["#33432c","#c4a961"],
    hardware:["#9e682c","#d4aa68"],pharmacy:["#315b52","#c8d5bf"],
    clothes:["#693d55","#ddbaa2"],bank:["#33455a","#c6ac79"],
    books:["#633629","#c7995a"],conv:["#83372c","#dbbc90"],
    kiosk:["#92611f","#c5aa63"],supermarket:["#41583c","#c4b282"],
    gunstore:["#434737","#b69251"],mall:["#494459","#c5b68d"]
  };
  const kind=(x,y)=>{
    if(window.WORLD.mapId!=="x"||!inB(x,y))return null;
    const b=buildings[bld[idx(x,y)]];
    if(!b)return null;
    const k=businessKind(b);
    return Object.hasOwn(styles,k)?k:null;
  };
  const floor=new Set([TL.LINO,TL.WOOD,TL.KTILE,TL.CARPET,TL.CONC]);
  drawTile=function(g,x,y,u,v){
    tile(g,x,y,u,v);
    if(!floor.has(tileAt(x,y)))return;
    const k=kind(x,y);
    if(!k || doors.has(idx(x,y)))return;
    const [paint,trim]=styles[k], b=buildings[bld[idx(x,y)]];
    const a=x-b.x,d=y-b.y;
    const p=(i,j,w,h,c)=>{g.fillStyle=c;g.fillRect(u+i,v+j,w,h);};
    if(k==="diner"){
      for(let i=0;i<16;i+=8)for(let j=0;j<16;j+=8){
        p(i,j,8,8,"#4d463d");
        p(i+1,j+1,7,7,i===j?"#a39880":"#424847");
        p(i+1,j+1,7,1,"#dacda93c");
      }
    }else if(k==="books"||k==="bar"){
      p(0,0,16,16,paint+"4a");
      for(let j=0;j<16;j+=4){
        p(0,j,16,1,"#21191283");p((j*2+a*3)%11,j+1,5,1,"#d79f601f");
      }
    }else if(k==="pharmacy"||k==="bank"||k==="mall"){
      p(0,0,16,16,k==="pharmacy"?"#a9b5a2ad":"#a79981a6");
      p(0,0,16,1,"#3537398f");p(0,0,1,16,"#38393699");
      p(0,0,3,3,paint);p(3,1,9,1,"#f2e7b446");
    }else{
      p(0,0,16,16,paint+"45");
      p(0,0,1,16,"#21191852");p(0,0,16,1,"#21191852");
      if(k==="clothes")for(let j=2;j<16;j+=4)p(0,j,16,1,trim+"20");
    }
    if(a===1||a===b.w-2||d===1||d===b.h-2){
      const vert=a===1||a===b.w-2;
      const z=a===1||(!vert&&d===1)?1:12;
      p(vert?z:0,vert?0:z,vert?3:16,vert?16:3,paint);
      p(vert?z+1:0,vert?0:z+1,vert?1:16,vert?16:1,trim+"8b");
    }
    for(let j=0;j<6;j++)p(th(x,y,j+710)*15|0,th(x,y,j+725)*15|0,1,1,"#171b1d33");
  };
  const types=new Set(["counter","table","shelf","fridge","rack","safe"]);
  drawObj=function(g,o,x,y,t){
    object(g,o,x,y,t);
    if(!types.has(o.type)||o.built||o.removed)return;
    const k=kind(o.x,o.y);
    if(!k)return;
    const [paint,trim]=styles[k], dark="#211e1c", cream="#e5d5ae";
    const p=(i,j,w,h,c)=>{g.fillStyle=c;g.fillRect(x+i,y+j,w,h);};
    const r=n=>th(o.x,o.y,n+9031);
    function cup(i,j){
      p(i,j+3,6,2,"#5e4634");p(i,j+3,6,1,cream);
      p(i+1,j,4,3,"#d5b795");p(i+1,j-1,4,2,cream);
      p(i+2,j,2,1,"#462d22");p(i+5,j+1,1,1,cream);
      p(i+1,j,1,3,"#ffedd3");
    }
    function bottle(i,j,c){
      p(i,j,3,5,c);p(i+1,j-2,1,2,c);p(i+1,j-2,1,1,"#d5ae69");
      p(i,j+2,3,2,cream);p(i+1,j,1,2,"#d7e5d151");
    }
    if(o.type==="table" && (k==="bar"||k==="diner")){
      p(1,1,14,9,"#774e32");p(1,1,14,1,"#ab8056");p(1,9,14,1,dark);
      p(3,1,4,9,paint);p(4,1,1,9,trim);
      if(k==="diner"){
        cup(2,2);p(9,4,5,4,cream);p(10,3,3,6,cream);
        p(10,5,3,2,"#be843f");p(11,5,1,1,"#884324");
      }else{bottle(3,0,"#374c30");p(9,4,3,3,"#bf8a47");p(9,3,3,1,cream);}
    }else if(o.type==="counter"){
      p(0,3,16,10,paint);p(0,4,16,1,trim);p(0,11,16,1,dark);
      p(1,5,1,6,"#f4c79343");p(14,5,1,6,"#19141556");
      if(o.container)return;
      if(k==="diner"||k==="bar"){
        p(0,-3,16,5,"#92745a");p(0,-3,16,1,cream);
        if(k==="bar")bottle(7,-6,"#5a663e");
        else if(r(1)>.47)cup(5,-4);
        else{
          p(2,-7,12,8,dark);p(3,-6,10,6,"#465454");
          for(let i=4;i<13;i+=3)p(i,-3,2,2,"#d39146");
          p(3,-6,10,1,"#9cafaa");p(5,-5,1,4,"#a4cbc46f");
        }
      }
    }else if(o.type==="fridge"&&(k==="diner"||k==="bar"||k==="conv")){
      p(2,-3,12,15,dark);p(3,-2,10,13,"#304041");
      if(!o.searched)for(let i=4;i<=10;i+=3)bottle(i,4,i===7?paint:"#5d7142");
      p(3,9,10,1,trim);p(5,-2,1,12,"#abd2ca60");p(12,1,1,6,"#9f9f91");
    }else if(o.type==="shelf"){
      p(1,-4,14,18,dark);p(1,-6,14,2,paint);
      const colors=[paint,trim,"#7b4c38","#54717c","#627346"];
      for(let j=1;j<14;j+=6){
        p(1,j,14,1,"#92765c");
        for(let i=2;i<14;i+=3){
          if(r(i+j*7)<(o.searched?.91:.19))continue;
          const h=2+Math.floor(r(i*j+21)*3);
          p(i,j-h,2,h,k==="pharmacy"?cream:colors[(i+j)%5]);
          p(i,j-h,2,1,k==="pharmacy"?"#a13430":"#d4b88591");
          if(k==="books")p(i,j-1,2,1,"#ab874a");
        }
      }
    }else if(o.type==="rack"&&k==="clothes"&&!o.searched){
      p(1,-2,14,1,trim);
      for(let i=2;i<14;i+=3){p(i,-1,1,2,dark);p(i-1,1,3,3,trim);p(i,2,2,8,[paint,"#465d66","#946443","#886049"][(i-2)/3]);}
    }else if(o.type==="safe"&&k==="bank"){
      p(4,4,5,5,dark);p(5,5,3,3,trim);p(6,6,1,1,dark);
    }
  };
})();
