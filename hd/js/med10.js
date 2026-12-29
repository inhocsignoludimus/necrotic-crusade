// Cedar 10 • clinics and hospital wards. Static pigments, no power or gameplay state.
(() => {
  "use strict";
  const tile=drawTile, object=drawObj;
  const medical=i=>{
    if(bld[i]<0) return null;
    const b=buildings[bld[i]];
    return b && (b.t==="hospital" || b.t==="clinic") ? b : null;
  };
  const frame="#303939", linen="#dbd9c8", steel="#939b94", shade="#465756", teal="#477875";
  drawTile=function(g,x,y,u,v){
    tile(g,x,y,u,v);
    const i=idx(x,y);
    if(map[i]!==TL.LINO) return;
    const b=medical(i);
    if(!b) return;
    const p=(a,d,w,h,c)=>{g.fillStyle=c; g.fillRect(u+a,v+d,w,h);};
    const clinic=b.t==="clinic";
    p(0,0,16,16,clinic?"#66655b":"#576260");
    for(let j=0;j<4;j++){
      const a=(j%2)*8,d=(j>>1)*8;
      p(a+1,d+1,7,7,clinic?["#898577","#918f7d"][j%2^(j>>1)]:["#808a83","#8f9588"][j%2^(j>>1)]);
      p(a+1,d+1,7,1,"#ebefd125");
      p(a+1,d+1,1,7,"#e3eced15");
    }
    const wall=t=>t===TL.WALL || t===TL.WINDOW;
    // Skirting doubles as a painted route stripe. Leave door thresholds free.
    for(const side of [-1,1]){
      if(wall(tileAt(x,y+side))){
        p(0,side<0?0:14,16,2,"#19252778");
        p(0,side<0?3:11,16,2,clinic?"#6d5651":teal);
        p(0,side<0?5:10,16,1,"#cdd6c06e");
      }
      if(wall(tileAt(x+side,y))){
        p(side<0?0:14,0,2,16,"#19252778");
        p(side<0?3:11,0,2,16,clinic?"#6d5651":teal);
        p(side<0?5:10,0,1,16,"#cdd6c06e");
      }
    }
    for(let j=0;j<6;j++)p(Math.floor(th(x,y,51+j)*14),Math.floor(th(x,y,80+j)*16),2,1,"#2d3b3e30");
    if(wall(tileAt(x-1,y)) && wall(tileAt(x+1,y)) && !doors.has(i)){
      p(1,6,14,4,"#385451");p(2,7,12,1,"#beae79");
    }
  };
  drawObj=function(g,o,x,y,t){
    if(!["hbed","bench","desk","shelf","cabinet"].includes(o.type) || !medical(idx(o.x,o.y)))
      return object(g,o,x,y,t);
    const p=(a,d,w,h,c)=>{g.fillStyle=c;g.fillRect(x+a,y+d,w,h);};
    const cross=(a,d,col)=>{p(a-3,d-1,7,3,col);p(a-1,d-3,3,7,col);};
    const n=th(o.x,o.y,191);
    g.save();
    if(o.type==="hbed"){
      p(2,2,14,29,"#0e1b1c73");
      p(0,-2,16,30,frame);
      p(1,-1,14,28,steel);
      p(2,0,12,25,"#bcbfb6");
      p(3,0,10,5,linen);p(4,0,8,1,"#eeeada");
      p(3,5,10,1,"#838e86");
      p(2,10,12,16,n>.48?"#557674":"#677f86");
      p(2,9,12,2,"#c0c9b4");p(3,11,10,1,"#374f50");
      p(4,14,1,9,"#ccdfc435");p(11,16,1,9,"#263a3a66");
      p(6,19,5,1,"#dae1cb26");
      for(const a of [0,14]){
        p(a,5,2,14,shade);p(a,5,1,12,"#b2bbb6");
        p(a,27,2,3,frame);
      }
      p(1,25,14,2,"#a4aaa1"); p(5,25,6,3,linen);p(6,26,4,1,shade);
      if(n<.48){
        p(14,-9,1,17,frame);p(10,-9,6,1,frame);
        p(10,-8,4,6,linen);p(11,-6,2,3,"#87a0a0");
        p(11,-2,1,4,"#b7c7b4");
      }
    } else if(o.type==="cabinet"){
      p(1,-6,14,21,frame);p(2,-5,12,18,steel);
      p(2,-5,12,1,linen);p(3,-3,10,9,"#c2c6b9");
      cross(8,1,"#954a44");
      p(2,6,12,1,shade);p(6,8,4,1,frame);
      if(o.searched){p(2,9,12,5,frame);p(2,13,12,2,teal);}
    } else if(o.type==="shelf"){
      p(0,-7,16,22,frame);p(1,-7,14,2,steel);
      for(let j=0;j<3;j++){
        const d=j*6;
        p(1,d,14,1,steel);
        for(let k=0;k<4;k++){
          if(th(o.x,o.y,19+j*4+k)<(o.searched ? .87 : .15))continue;
          const a=k*3+2;
          p(a,d-4,2,4,linen);p(a,d-3,2,1,[teal,"#ac6341","#526b96"][k%3]);
        }
      }
    } else if(o.type==="bench"){
      p(1,4,30,7,frame);
      for(const a of [2,12,22]){
        p(a,-1,8,10,teal);p(a,0,8,1,"#91a6a0");
        p(a,3,8,1,frame);p(a,5,8,1,"#769894");
      }
      for(const a of [2,28])p(a,10,2,3,shade);
    } else {
      p(1,-1,30,15,frame);p(1,-1,30,10,"#afa993");
      p(1,-1,30,1,linen);p(2,10,28,3,teal);
      p(4,1,8,6,"#464849");p(5,1,6,4,"#191e20");
      p(15,2,6,6,linen);p(16,3,4,1,shade);p(16,5,3,1,shade);
      p(22,-8,1,12,shade);p(12,-10,19,8,"#334b48");
      drawText(g,"INFO",x+21,y-6,1,linen);
      if(o.searched)p(10,9,11,4,frame);
    }
    g.restore();
  };
})();
