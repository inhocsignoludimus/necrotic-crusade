// Cedar 07 — residential roofs. Generated once, using world coordinates as seeds.
(() => {
  "use strict";
  const previous = makeRoof;
  makeRoof = function(b) {
    const keep = window.WORLD.castle;
    if (window.WORLD.mapId !== "x" || b.metal ||
        !["house_s","house_m","mansion"].includes(b.t) ||
        (keep && b.x>=keep.L && b.x<=keep.R && b.y>=keep.T && b.y<=keep.B) ||
        b.w<6 || b.h<6) return previous(b);
    // Preserve the original dimensions, anchors, fade and cache lifecycle.
    const c=document.createElement("canvas");
    const w=c.width=b.w*T+4, h=c.height=(b.h-1)*T+22;
    const g=c.getContext("2d"), mid=(h-4)>>1;
    const r=(i,j=0)=>th(i,j,b.id+7153);
    const p=(x,y,a,d,k)=>{g.fillStyle=k;g.fillRect(x,y,a,d);};
    const base=b.roof||"#42434a", hip=r(3)<.57, step=r(1)<.45?9:12;
    const reach=hip?Math.min(mid-3,Math.floor(w*.31)):0;
    const tones=Array.from({length:27},(_,i)=>shade(base,.37+i*.048));
    p(0,0,w,h,"#1b1c1e");
    // Broken-bond shingles. Each course has an overlap, a shadow and a thin bevel.
    for(let y=2,row=0;y<h-5;y+=5,row++) {
      const lo=y>mid?6:13, d=Math.min(5,h-5-y);
      for(let x=2-(row%2)*(step>>1);x<w-2;x+=step) {
        const a=Math.max(2,x), len=Math.min(w-2,x+step)-a;
        const tone=lo+Math.floor(4*r(x,y));
        p(a,y,len,d,tones[tone]);
        p(a,y,len,1,tones[tone+3]);
        p(a,y,1,d,tones[tone-4]);
        if (d>2) p(a,y+d-1,len,1,tones[tone-5]);
        if(r(y,x)<.33) p(a+1,y,Math.max(1,len>>1),1,"#c8ba972b");
      }
    }
    // Hipped ends have a separate exposure. Horizontal caps meet the rakes.
    if(hip) for(let y=2;y<h-5;y++){
      const span=Math.round(reach*(1-Math.abs(mid-y)/(mid-1)));
      if(span<1) continue;
      p(2,y,span,1,"#c6b09231");
      p(w-2-span,y,span,1,"#0d141968");
      for(const a of [span,w-3-span]){
        p(a,y,4,1,tones[2]);
        p(a,y,2,1,tones[y%6?17:9]);
        p(a,y,1,1,tones[21]);
      }
    }
    p(reach+1,mid-2,w-2*reach-2,6,"#14181b9a");
    for(let x=reach+1;x<w-reach-1;x+=9){
      const a=Math.min(8,w-reach-1-x);
      p(x,mid-2,a,4,tones[14]);
      p(x,mid-2,a,1,tones[23]);
      p(x,mid+1,a,1,tones[7]);
    }
    // Gutter, steel clips and fallen leaves.
    p(1,h-5,w-2,3,"#353739");
    p(1,h-5,w-2,1,"#76776d");
    for(let x=5;x<w-6;x+=19){
      p(x,h-5,2,4,"#24272b");p(x,h-5,1,3,"#929083");
      if(r(x,17)<.37)p(x+2,h-4,3,1,"#856337");
    }
    // Flashed brick stack with a recessed ceramic flue.
    if(r(5)<.84){
      const x=Math.floor(w*(r(8)<.5?.25:.7)), y=Math.floor(mid*.53);
      for(let j=0;j<11;j++)p(x+j,y+6+j,14,2,"#11161b38");
      p(x-3,y+6,19,11,"#20242a");p(x-2,y+6,17,9,"#74736a");
      p(x,y,13,14,"#382828");
      for(let j=0;j<3;j++) {
        p(x,y+5+j*3,10,2,j===1?"#865141":"#774c3c");
        p(x+2+j%2*4,y+5+j*3,1,2,"#49372e");
      }
      p(x-1,y-1,15,7,"#272422");p(x-1,y-2,15,6,"#998875");
      p(x+1,y,11,3,"#181719");p(x+6,y,1,3,"#645549");
    }
    // Small slate-framed roof lights with sky reflections only.
    const n=b.t==="mansion"?2:r(12)<.43?1:0;
    for(let j=0;j<n;j++) {
      const x=Math.floor(w*(n===1?.5:j?.68:.32))-9,y=mid+Math.floor(mid*.33);
      p(x+3,y+4,20,16,"#090e1566");p(x-1,y-1,20,16,"#242425");
      p(x,y,18,14,"#85827a");p(x+1,y+1,16,12,"#181d22");
      for(const a of [x+2,x+10]){
        p(a,y+2,6,10,"#354650");p(a,y+2,6,3,"#607078");
        for(let k=0;k<4;k++) p(a+k,y+8-k,2,1,"#96b6c343");
      }
      p(x+8,y,1,14,"#858584");
      if(TDA && r(22,j)<.32) p(x+11,y+6,4,5,"#141a1e");
    }
    if(TDA && r(24)<.29) {
      const x=Math.floor(w*.43), y=Math.floor(mid*.63);
      for(let j=0;j<3;j++){
        const off=Math.floor(r(27,j)*8);
        p(x+off,y+5*j,14,5,"#1f1a19");
        p(x+off+2,y+5*j+1,10,1,"#5a4231");
        p(x+off-2,y+5*j+4,3,2,tones[18]);
      }
    }
    return c;
  };
})();
