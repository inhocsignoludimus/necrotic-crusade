// Extended Island railway. All detail is baked into existing chunk / roof canvases.
(() => {
  "use strict";
  const expanded=()=>!!EXPANDED_WORLD && window.WORLD===EXPANDED_WORLD;
  const previousTile=drawTile, previousRoof=makeRoof;
  drawTile=function(g,x,y,u,v) {
    previousTile(g,x,y,u,v);
    if (!expanded() || !RDIR) return;
    const i=idx(x,y), mask=RDIR[i], tile=map[i];
    const p=(a,b,w,h,c)=>{g.fillStyle=c; g.fillRect(u+a,v+b,w,h);};
    if(tile===TL.CONC && !mask){
      for(const dy of [-1,1]){
        if (!inB(x,y+dy) || tileAt(x,y+dy)!==TL.RAIL || !(RDIR[idx(x,y+dy)]&3)) continue;
        p(0,dy<0?0:13,16,3,"#23252a");
        p(0,dy<0?3:12,16,1,"#978d79");
        p(0,dy<0?5:9,15,2,"#b69855");
        for(let j=1;j<16;j+=3) p(j,dy<0?5:9,1,1,"#665439");
      }
      return;
    }
    if(!mask || (tile!==TL.ASPH && tile!==TL.RAIL)) return;
    for(const vertical of [false,true]){
      if(!(mask & (vertical?12:3))) continue;
      const paint=vertical?(a,b,w,h,c)=>p(b,a,h,w,c):p;
      const first=mask&(vertical?4:1), start=first?3:0;
      if(tile===TL.RAIL){
        for(let k=1;k<=13;k+=6){
          paint(k,start,3,13,"#3f3129");
          paint(k,start,1,13,"#866344");
          paint(k+2,start,1,13,"#292220");
          paint(k-1,5,4,6,"#232325");
          paint(k,5,1,1,"#a18b6c");
          paint(k,10,1,1,"#796856");
        }
      } else {
        paint(0,4,16,8,"#382f29");
        for(let j=0;j<16;j+=4) paint(j,4,3,8,"#595249");
      }
      paint(0,6,16,4,"#252124");
      paint(0,7,16,2,"#8f664d");
      paint(0,7,16,1,"#a4aaab");
      paint(1,7,4,1,"#d9d4c6");
      paint(12,7,1,2,"#433833");
    }
  };
  makeRoof=function(b){
    const c=previousRoof(b);
    if(!expanded() || (b.t!=="station" && b.t!=="train")) return c;
    const g=c.getContext("2d"), w=c.width, h=c.height;
    const p=(x,y,a,d,col)=>{g.fillStyle=col;g.fillRect(Math.floor(x),Math.floor(y),a,d);};
    function panel(x,y,a,d){
      p(x+2,y+3,a,d,"#0d121aa5");
      p(x,y,a,d,"#858177");
      p(x+1,y+1,a-1,d-1,"#323537");
      p(x+2,y+2,a-4,d-4,"#161d20");
      for(let k=3;k<d-3;k+=3) p(x+3,y+k,a-6,1,"#575755");
    }
    function dial(x,y,r){
      for(let j=-r;j<=r;j++){
        const m=Math.round(Math.sqrt(r*r-j*j));
        p(x-m,y+j,m*2+1,1,"#1d2124");
        if(m>2)p(x-m+2,y+j,m*2-3,1,"#454744");
      }
      for(let j=0;j<8;j++) for(let k=2;k<r-1;k++){
        const a=j*Math.PI/4+k*.045;
        p(x+Math.cos(a)*k,y+Math.sin(a)*k,2,2,"#74736a");
      }
      p(x-2,y-2,5,5,"#202529");
      p(x-1,y-1,2,2,"#9a8569");
    }
    if(b.t==="station"){
      // Ribbed canopy with a double glazed ridge and a stopped station clock.
      const y=Math.floor(h*.4);
      p(7,y-3,w-14,38,"#1d242a80");
      for(let x=10;x<w-31;x+=24){
        p(x,y,23,28,"#928b7b");
        p(x+1,y+1,22,27,"#1e2729");
        p(x+2,y+2,20,12,"#516467");
        p(x+2,y+16,20,10,"#334449");
        for(let j=0;j<9;j++) p(x+3+j,y+10-j,5,1,"#9eafa949");
        p(x+11,y+1,2,25,"#292d2f");
      }
      const m=Math.floor(w/2), v=y+14;
      for(let j=-20;j<=20;j++){
        const d=Math.round(Math.sqrt(400-j*j));
        p(m-d,v+j,2*d+1,1,"#202425");
        if(d>3)p(m-d+3,v+j,2*d-5,1,"#c9b88d");
      }
      for(let j=0;j<12;j++) p(m-1+Math.cos(j*Math.PI/6)*14,v-1+Math.sin(j*Math.PI/6)*14,2,2,"#292529");
      for(let j=0;j<10;j++) p(m+j,v-j,2,2,"#242327");
      p(m-8,v,10,2,"#242327");
      return c;
    }
    const loco=b.car==="loco", cargo=b.car==="freight";
    const accent=loco?"#b38645":cargo?"#873e2b":b.car==="sleep"?"#52727a":"#6b7854";
    for(const y of [5,h-12]){
      p(5,y,w-10,5,accent);
      p(5,y,w-10,1,"#c5b189");
      p(5,y+5,w-10,1,"#171d1f");
      for(let i=9;i<w-8;i+=12)p(i,y+2,2,1,"#222324");
    }
    if(loco){
      panel(15,15,w-76,54);
      for(let x=36;x<w-75;x+=40)dial(x,41,16);
      panel(w-56,16,22,15);
      panel(w-56,52,22,15);
      for(let y=13;y<73;y+=9) for(let j=0;j<6;j++)p(w-22+j,y+j,2,3,"#312e27");
    }else if(cargo){
      for(let x=12;x<w-11;x+=8){
        p(x,12,3,h-26,"#291d1b84");
        p(x+3,12,1,h-26,"#b581606f");
      }
      for(const x of [24,w-45])panel(x,28,20,24);
    }else{
      for(let x=20;x<w-38;x+=55){
        panel(x,21,31,35);
        dial(x+15,38,12);
      }
    }
    for(let i=0;i<80;i++){
      const x=7+Math.floor(th(i,b.id,702)*(w-20));
      const y=6+Math.floor(th(i,b.id,703)*(h-20));
      p(x,y,2+i%4,1,i%3?"#16191d66":"#c3845066");
    }
    return c;
  };
})();
