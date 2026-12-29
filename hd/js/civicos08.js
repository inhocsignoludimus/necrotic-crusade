// Cedar 08 • institutional front elevations. Paint before drawFacade's original signs.
// The cache is external to buildings. No extra map objects or interactions.
var civico08 = (() => {
  "use strict";
  const cache = new WeakMap();
  // Cast shadow, cladding, edge, painted band, glint.
  const colors = {
    hospital:  ["#364644","#9a9d8e","#c7c4a9","#366463","#84a7a0"],
    clinic:    ["#40473a","#8f937a","#c6b995","#516e51","#8fb4a0"],
    police:    ["#252d36","#626a70","#969895","#263e58","#63798f"],
    firestation:["#402922","#844933","#bb8263","#8e3028","#9b8071"],
    office:    ["#202c34","#47535a","#8c918c","#344247","#6c8e97"],
    warehouse: ["#343632","#66685d","#888977","#75412d","#767e79"],
    factory:   ["#352e28","#766454","#988b77","#ab7832","#788784"]
  };
  function build(b,w,h,style) {
    const cv=document.createElement("canvas");
    cv.width=w;cv.height=h;
    const z=cv.getContext("2d");
    const p=(a,d,u,v,c)=>{z.fillStyle=c;z.fillRect(a,d,u,v);};
    const [deep,wall,light,band,glass]=colors[style];
    const ink="#141b1e", gold="#ceb06a", cream="#d5ceb0";
    const rng=(k,j=0)=>th(k,j,b.id+8504);
    const factory=style==="factory", shed=factory||style==="warehouse";
    const fire=style==="firestation", law=style==="police", office=style==="office";
    const medical=style==="hospital"||style==="clinic";
    const levels=Math.max(1,Math.floor((h+6)/20)), ground=h-Math.min(24,h);
    const spans=b.doors.filter(d=>d[1]===b.y+b.h-1).map(d=>(d[0]-b.x)*16);
    const doorAt=k=>spans.some(a=>k>=a&&k<a+16);
    p(0,0,w,h,wall);
    if(shed){
      for(let a=0;a<w;a+=4){
        p(a,0,1,h,deep);p(a+1,0,1,h,light);
        if(rng(a)<.4)p(a+2,0,1,Math.floor(h*rng(a,11)),"#773a2360");
      }
    }else if(fire||law||style==="clinic"){
      for(let y=1;y<h;y+=4){
        p(0,y,w,1,"#171c214e");
        for(let x=y%8===1?0:5;x<w;x+=10){
          p(x,y,1,4,"#1f1a1755");
          if(rng(x,y)<.42)p(x+1,y+1,8,2,"#dfc09623");
        }
      }
    }else{
      for(let a=8;a<w;a+=16){p(a,0,1,h,deep);p(a+1,0,1,h,light);}
    }
    // The ward and office curtain walls have different bay spacing.
    function windowBay(a,v,ww,hh,bars) {
      p(a,v,ww,hh,ink);
      p(a+1,v+1,ww-2,hh-3,"#26353b");
      p(a+1,v+1,ww-2,2,glass);
      for(let j=0;j<Math.min(5,hh-4);j++)
        p(a+2+j,v+hh-3-j,2,1,"#bdd4cf49");
      p(a+(ww>>1),v,1,hh-1,deep);
      p(a,v+hh-1,ww,1,light);
      if(bars)for(let u=2;u<ww-1;u+=3)p(a+u,v,1,hh-1,ink);
    }
    for(let i=0;i<levels;i++){
      const y=Math.floor(i*h/levels), end=Math.floor((i+1)*h/levels);
      p(0,y,w,3,deep);p(0,y+1,w,1,light);
      p(0,end-4,w,4,deep);p(0,end-4,w,1,band);
      p(1,y+3,w-2,3,band);
      for(let a=0;a<w;a+=16){
        const bottom=i===levels-1;
        if(bottom && doorAt(a))continue;
        const real=bottom && tileAt(b.x+(a>>4),b.y+b.h-1)===TL.WINDOW;
        if(real||!bottom||office){
          windowBay(a+(office?1:3),y+6,office?14:10,Math.max(7,end-y-10),law);
        }else if((fire||shed)&&a>0&&a<w-16){
          // Ribbed steel fire shutters, no decorative door handles.
          p(a,y+6,16,end-y-9,deep);
          for(let k=y+7;k<end-4;k+=3){
            p(a+1,k,15,2,fire?"#82382c":"#515551");
            p(a+1,k,15,1,fire?"#a9563d":"#717570");
          }
          if(fire){p(a+2,y+8,12,4,ink);p(a+3,y+8,10,1,glass);}
          if(shed&&a%64===16){
            for(let j=0;j<4;j++)p(a+2,y+7+j*3,11,1,ink);
          }
        }
      }
      for(let a=0;a<w;a+=office?48:64){
        p(a,y,3,end-y,deep);p(a,y,1,end-y,light);
        if(fire||shed)for(let k=0;k<3;k++)p(a,end-4-3*k,3,2,gold);
      }
    }
    // Unpowered enamel markers. A graphite shield, an ivory first-aid cross,
    // or a line of brass chevrons remain legible at the native resolution.
    for(const a of [4,w-16]){
      if(doorAt(a)||doorAt(a+11))continue;
      const y=h-17;
      if(medical){
        p(a,y,12,12,deep);p(a+1,y+1,10,10,band);
        p(a+5,y+2,2,8,cream);p(a+2,y+5,8,2,cream);
      }else if(law){
        p(a,y,11,7,band);p(a,y,11,1,gold);
        for(let k=0;k<5;k++)p(a+k,y+7+k,11-2*k,1,gold);
        p(a+5,y+1,1,6,gold);p(a+2,y+3,7,1,gold);p(a+4,y+2,3,3,cream);
      }else if(fire){
        p(a,y,11,12,deep);
        for(let k=0;k<5;k++)p(a+k,y+9-2*k,10-2*k,2,k%2?gold:"#ac5435");
        p(a+4,y+6,3,5,cream);
      }else if(shed){
        p(a,y+2,12,8,ink);
        for(let k=0;k<3;k++)for(let d=0;d<6;d++)p(a+k*4+1+Math.floor(d/3),y+d+3,2,1,gold);
      }
    }
    for(let a=2;a<w-2;a+=3){
      let len=Math.floor(rng(a,44)*4);
      p(a,h-len,2,len,"#1219185b");
      if(rng(a,22)>.75)p(a,2,1,2+len,"#281e1761");
    }
    for(const a of spans){
      // Keep every original door pixel and lock marker visible.
      z.clearRect(a,ground,16,h-ground);
      for(const j of [a-2,a+16]){
        if(j<0||j>=w||doorAt(j))continue;
        p(j,ground,2,h-ground,deep);
        p(j,ground+3,1,h-ground-5,light);
        if(fire||shed)for(let i=0;i<4;i++)p(j,h-4-i*4,2,2,gold);
      }
    }
    return cv;
  }
  return function civico08(g,b,x,y,w,h){
    if(!b || b.barn || w<32 || h<16)return false;
    const style=b.t==="warehouse"&&/FACTORY|INDUSTR/i.test(b.sign||b.name||"")?"factory":b.t;
    if(!Object.hasOwn(colors,style))return false;
    let cv=cache.get(b);
    if(!cv || cv.width!==w || cv.height!==h){
      cv=build(b,w,h,style);
      cache.set(b,cv);
    }
    g.drawImage(cv,x,y);
    return true;
  };
})();
