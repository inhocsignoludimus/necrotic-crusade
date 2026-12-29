// Saltmarsh • marks painted onto existing surfaces. No new geometry or interaction.
(() => {
  "use strict";
  const local = (x,y) => window.WORLD?.mapId === "x" && x>=1540 && x<1698 && y>=860 && y<936;
  const oldTile=drawTile, oldObj=drawObj, oldRoof=makeRoof;
  const wet=t=>t===TL.SEA || t===TL.WATER;
  const black="#161d1d", amber="#c79548", cream="#cdbf96", iron="#647175";
  const paint=(g,x,y)=>(a,b,w,h,c)=>{g.fillStyle=c; g.fillRect(x+a,y+b,w,h);};
  // Hand-cut 3 by 5 alphabet, used both on the sheds and individual pier numbers.
  const glyph={
    S:"74717", A:"25755", L:"44447", T:"72222",
    M:"57755", R:"65655", H:"55755", P:"65644", O:"75557",
    1:"26227",2:"71747",3:"71717",4:"55711"
  };
  function stencil(p,label,x,y,s,c){
    for(let i=0;i<label.length;i++){
      const bitmap=glyph[label[i]];
      if(!bitmap) continue;
      for(let row=0;row<5;row++)for(let j=0;j<3;j++)
        if(+bitmap[row]&(4>>j))p(x+(4*i+j)*s,y+row*s,s,s,c);
    }
  }
  drawTile=function(g,x,y,u,v){
    oldTile(g,x,y,u,v);
    if(!local(x,y))return;
    const t=tileAt(x,y);
    if(t!==TL.CONC && t!==TL.PIER)return;
    const p=paint(g,u,v);
    if(t===TL.PIER){
      const n=Math.round((y-869)/13), bay=x-[1671,1645,1617,1595][n];
      for(let k=0;k<4;k++){
        p(k*4,0,1,16,"#211c1b8f");
        p(k*4+1,0,1,16,"#c19e6a52");
        p(k*4+2,Math.floor(th(x,y,k)*10),1,5,"#26212269");
      }
      for(const dy of [-1,1]){
        if(tileAt(x,y+dy)===TL.PIER)continue;
        const z=dy<0?0:12;
        p(0,z,16,4,"#242628");
        p(0,z,16,1,"#96866c");
        p(2,z+1,10,2,bay%2===0?amber:"#6e5941");
        if(bay%3===0){
          p(3,z-1,10,6,black);p(4,z-2,8,6,"#46504b");
          p(5,z-1,6,4,black);p(3,z-1,10,1,"#6e7266");
          p(4,z+1,1,2,iron);
        }else if(bay%3===1){
          p(5,z,6,4,black);p(6,z-1,4,4,iron);p(5,z-2,6,2,"#9b9882");
        }
      }
      if(y===869+n*13 && (bay===1 || bay===19)){
        p(1,1,14,14,"#2b4143");p(1,1,14,1,cream);p(1,14,14,1,cream);
        stencil(p,String(n+1),5,3,2,cream);
      }
      return;
    }
    if(x%2===0)p(0,0,1,16,"#242c3191");
    if(y%2===0)p(0,0,16,1,"#2026297a");
    if(x%8===0 && y%4!==0)p(1,0,2,15,"#c3a06477");
    if(y%8===0 && x%8!==7)p(0,1,15,2,"#baa26d69");
    if(x%12===3 || x%12===5){
      for(let k=0;k<4;k++)p(k%2,4*k,5,3,"#13191439");
    }
    if(th(x,y,307)<.064){
      p(2,4,12,8,black);p(3,5,10,6,"#484c4b");
      for(let i=4;i<13;i+=2)p(i,5,1,6,"#1a1d1f");
    }
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
      if(!wet(tileAt(x+a,y+b)))continue;
      const s=(a+b)>0?11:0;
      if(a)p(s,0,5,16,black);else p(0,s,16,5,black);
      for(let k=0;k<5;k++)for(let j=0;j<15;j+=8){
        if(a)p(s+k,j+k,1,4,amber);else p(j+k,s+k,4,1,amber);
      }
    }
  };
  drawObj=function(g,o,x,y,now){
    oldObj(g,o,x,y,now);
    if(o.type!=="shipping" || !local(o.x,o.y))return;
    const p=paint(g,x,y);
    p(0,-6,32,1,"#d0cab47b");p(0,-1,32,1,"#1c252ba0");
    for(let i=1;i<28;i+=3){
      p(i,-5,1,4,"#20232460");p(i,0,1,12,"#dac09a26");
      if(th(o.x,o.y,i)<.3)p(i,7,1,6,"#974b2880");
    }
    for(const a of [0,26]){
      p(a,-6,2,20,"#212423ab");p(a,-6,2,2,iron);p(a,11,2,2,iron);
    }
    p(4,2,8,4,"#d6c9a8"); p(5,3,6,1,black); p(6,4,3,1,iron);
    p(21,6,4,4,amber);p(22,7,2,2,black);
    if(!o.searched){p(29,0,1,11,"#b6afa1");p(28,6,3,1,black);}
  };
  makeRoof=function(b){
    const c=oldRoof(b);
    if(!local(b.x,b.y) || b.t!=="warehouse" || c.width<120 || c.height<60)return c;
    const p=paint(c.getContext("2d"),0,0);
    const port=b.x>=1572, w=c.width, h=c.height;
    for(let i=4;i<w-4;i+=5){
      p(i,3,1,h-8,"#13181b42");
      p(i+1,3,1,h-8,"#b6b29e30");
      p(i,h-6-Math.floor(th(i,b.y,38)*15),2,4,"#843b2761");
    }
    const label=port?"SALTMARSH":"PORT "+(1+Math.floor((b.y-860)/24));
    const s=port?4:3, x=(w-label.length*4*s+s)>>1, y=(h-5*s)>>1;
    p(x-7,y-6,w-2*x+14,5*s+14,"#162525a5");
    p(x-8,y-8,w-2*x+16,5*s+14,"#274143");
    for(const v of [y-7,y+5*s+4])p(x-8,v,w-2*x+16,1,amber);
    stencil(p,label,x,y,s,cream);
    for(let i=0;i<92;i++)p(x+Math.floor(th(i,b.id,17)*(w-2*x)),y+Math.floor(th(i,b.id,18)*5*s),2,1,"#39322e69");
    return c;
  };
})();
