// Cedar 09 • municipal roof atlas. Baked into the caller's canvas, no world writes.
function public09(b,c) {
  "use strict";
  const fire=b.t==="firestation", police=b.t==="police", hospital=b.t==="hospital",
        clinic=b.t==="clinic", office=b.t==="office";
  if(!(fire||police||hospital||clinic||office)) return c;
  const w=c.width,h=c.height,g=c.getContext("2d"),cx=w>>1,cy=h>>1;
  if(w<96||h<80)return c;
  const ink="#151c20", dark="#2d3737", bone="#cec8ad", steel="#87908d", amber="#c29c54";
  const p=(x,y,a,d,col)=>{g.fillStyle=col;g.fillRect(Math.floor(x),Math.floor(y),Math.floor(a),Math.floor(d));};
  const r=(x,y)=>th(x,y,b.id+9027);
  const disk=(x,y,v,col)=>{for(let a=-v;a<=v;a++){
    let s=Math.floor(Math.sqrt(v*v-a*a));p(x-s,y+a,s*2+1,1,col);
  }};
  function shadow(x,y,a,d,depth){
    for(let j=0;j<depth;j++)p(x+j,y+d+j,a,1,"#0d141a65");
    for(let j=0;j<depth;j++)p(x+a+j,y+j,1,d,"#0d141a65");
  }
  function lip(x,y,a,d,tone,edge,depth=5){
    shadow(x,y,a,d,depth);
    p(x,y,a,d+depth,ink);p(x+1,y+1,a-2,d+depth-2,dark);
    p(x,y,a,d,tone);p(x,y,a,2,edge);p(x,y,2,d,edge);
    p(x,y+d-2,a,2,"#10171780");p(x+a-2,y,2,d,"#12172055");
    for(let j=x+4;j<x+a-2;j+=14)p(j,y+d,2,depth-1,"#131c1d99");
  }
  function fan(x,y) {
    lip(x,y,22,22,"#697271","#969d92",4);
    disk(x+11,y+11,9,dark);disk(x+11,y+11,7,ink);
    for(let j=0;j<6;j++){
      let k=j*Math.PI/3;
      for(let a=2;a<7;a++)p(x+10+Math.cos(k+a*.08)*a,y+10+Math.sin(k+a*.08)*a,3,2,"#515957");
    }
    for(let j=5;j<19;j+=3)p(x+j,y+5,1,13,"#91938966");
    p(x+10,y+10,3,3,steel);
  }
  function glass(x,y,a,d,cols){
    lip(x,y,a,d,ink,steel,5);
    const step=Math.floor((a-4)/cols);
    for(let j=0;j<cols;j++){
      const l=x+2+j*step;
      p(l,y+2,step-1,d-5,"#30454b");
      p(l,y+3,step-2,d/2-3,"#4d666b");
      for(let q=0;q<step-4;q++)p(l+q,y+d/2-1-q,2,2,"#9cb5b03f");
      p(l,y+(d>>1),step,1,ink);p(l,y+d-5,step,1,"#121d23");
      p(l,y+2,1,d-5,"#b5c7bc66");
    }
  }
  function ridge(x,y,a,d,warm){
    const mid=d>>1;
    const pal=warm?["#512c26","#70372b","#8f4736","#aa5840","#c47753","#d68a59"]:
                    ["#203335","#304b49","#3e5b54","#4e6f63","#637e70","#809a85"];
    p(x,y,a,d,pal[0]);
    for(let j=1;j<d-3;j+=5){
      for(let k=(j%10===1?1:-4);k<a-1;k+=10){
        const x0=Math.max(1,k),width=Math.min(a-1,k+10)-x0;
        const side=k<Math.abs(j-mid)*.63||k>a-Math.abs(j-mid)*.63;
        let i=side?(k<a/2?3:1):(j<mid?3:2);
        if(r(k,j)<.27)i--;
        p(x+x0,y+j,width-1,4,pal[i]);p(x+x0,y+j,width-1,1,pal[i+1]);
        p(x+x0,y+j+1,1,2,pal[i+1]);
      }
    }
    for(let j=0;j<mid;j++){
      const s=Math.floor((mid-j)*.64);
      for(const yy of [y+j,y+d-j-1]){
        p(x+s,yy,3,1,pal[4]);p(x+a-s-3,yy,3,1,pal[1]);
      }
    }
    p(x+2,y+mid-1,a-4,5,pal[0]);p(x+2,y+mid-2,a-4,4,pal[3]);
    for(let j=3;j<a-12;j+=11)p(x+j,y+mid-2,10,2,pal[5]);
    p(x,y+d-3,a,3,ink);p(x+1,y+d-3,a-2,1,steel);
  }
  function vent(x,y,a,d){
    lip(x,y,a,d,"#80867c","#aaa992");
    for(let i=4;i<d-2;i+=3){p(x+3,y+i,a-6,2,dark);p(x+4,y+i,a-8,1,ink);}
  }
  g.save();
  // A mineral membrane with recessed parapets, slab joints and water stains.
  const base=hospital?"#797e77":police?"#424f5c":office?"#42494a":"#6c665a";
  p(0,0,w,h,ink);lip(1,1,w-2,h-7,base,hospital?"#b5b9a8":steel,5);
  for(let x=8;x<w-6;x+=23){p(x,4,1,h-11,"#151d203b");p(x+1,4,1,h-11,"#dadcc116");}
  for(let y=10;y<h-6;y+=23)p(4,y,w-9,1,"#151d203b");
  for(let i=0;i<w*h/16;i++)p(5+r(i,21)*(w-10),5+r(i,22)*(h-14),2,1,i%2?"#121c1e25":"#d9d2ac20");
  p(4,4,w-8,5,"#151a214d");p(4,9,5,h-20,"#111a2242");
  if(fire){
    // Red clay roof over apparatus bays. The drying tower casts its own long shadow.
    ridge(2,2,w-4,h-6,true);
    for(let i=0;i<3;i++){
      const x=12+i*Math.floor((w*.63-12)/3);
      glass(x,cy+12,Math.floor(w*.16),Math.min(28,h/6),4);
    }
    const a=Math.min(66,w>>2),x=w-a-22,y=Math.floor(h*.12),d=Math.floor(h*.65);
    const brick=["#7d4636","#8d5040","#9a5843","#733933"];
    shadow(x,y,a,d,24);
    p(x,y,a,d,ink);
    for(let j=0;j<d-3;j+=4)for(let k=(j%8?1:5);k<a-2;k+=9)
      p(x+k,y+j,Math.min(a-1-k,8),3,brick[Math.floor(r(k,j)*4)]);
    p(x+a-11,y,10,d,"#29171966");p(x+1,y,2,d,"#e6ac774b");
    for(let j=0;j<2;j++){
      const z=y+Math.floor(d*(.37+j*.30));
      p(x-2,z,a+4,5,"#352220");p(x-2,z,a+4,2,"#cdac86");
      for(let k=0;k<3;k++){
        const xx=x+Math.floor(a*(.2+.3*k)),hh=Math.floor(d*.16);
        p(xx-4,z+9,9,hh,ink);p(xx-3,z+7,7,2,ink);
        p(xx-2,z+6,5,1,bone);p(xx-5,z+9+hh,11,2,bone);
        for(let l=0;l<hh-1;l+=3)p(xx-3,z+9+l,7,1,"#594b3d");
      }
    }
    const cap=Math.floor(d*.35);
    p(x-5,y+cap,a+10,5,"#281b1b");p(x-5,y+cap,a+10,2,bone);
    ridge(x-6,y,a+12,cap,true);
    p(x+(a>>1),y-12,2,13,dark);p(x+(a>>1),y-12,6,3,"#9e4e3a");
  }else if(clinic){
    ridge(2,2,w-4,h-7,false);
    const a=Math.min(60,Math.floor(w*.34)),x=cx-(a>>1);
    lip(x,cy-30,a,60,"#a7a88e","#c9c4a4",7);
    p(x+4,cy-26,a-8,52,"#37584f");p(cx-5,cy-18,10,36,bone);p(cx-18,cy-5,36,10,bone);
    for(let x of [13,w-43])glass(x,cy+9,30,24,3);
  }else if(police){
    // Blue slate detention wings with barred roof lights, shield and radio mast.
    for(const x of [10,w-53]){
      lip(x,12,43,h-32,"#354352","#7b8993",8);
      for(let y=19;y<h-42;y+=30){
        glass(x+6,y,30,19,3);
        for(let j=0;j<6;j++)p(x+8+j*5,y+1,1,16,"#18232bcb");
      }
    }
    const s=Math.min(30,Math.floor((w-120)/2));
    if(s>10){
      for(let j=0;j<s*2;j++){
        let q=j<s? s:Math.floor(s*Math.sqrt((2*s-j)/s));
        p(cx-q,cy-s+j,2*q,1,amber);
        if(j>2 && q>3 && j<s*2-4)p(cx-q+3,cy-s+j,2*q-6,1,"#20364c");
      }
      for(let j=-11;j<=11;j++){
        let v=11-Math.abs(j);
        p(cx-v,cy+j,1+v*2,1,j<0?"#dcc083":amber);
      }
      disk(cx,cy,5,"#35475b");
    }
    const x=w-35;
    for(let i=0;i<42;i++){
      let q=Math.floor(i/5);
      p(x-q,9+i,2,1,steel);p(x+q,9+i,2,1,ink);
      if(i%7===0)p(x-q,9+i,2*q+1,1,steel);
    }
    p(x,6,1,43,steel);p(x-9,18,20,2,"#a2a69b");p(x-5,25,11,1,bone);
  }else{
    // Office mechanical galleries and hospital service wings.
    for(const x of [12,w-46]){
      lip(x,12,34,h-32,office?"#2c373c":"#596763",steel,7);
      for(let y=17;y<h-47;y+=30)fan(x+6,y);
    }
    const a=Math.max(26,w-124);
    for(const y of [12,h-43])glass(cx-(a>>1),y,a,24,Math.max(2,Math.floor(a/13)));
    if(hospital){
      const s=Math.min(45,Math.floor((h-90)*.48),Math.floor((w-116)*.47));
      if(b.heli && s>14){
        disk(cx+4,cy+5,s+3,"#292f3094");disk(cx,cy,s+3,ink);
        disk(cx,cy,s+1,"#405651");disk(cx,cy,s-4,amber);disk(cx,cy,s-6,"#3d534e");
        const d=Math.floor(s*.40),e=Math.floor(s*.25),f=Math.max(3,Math.floor(s*.13));
        for(const x of [cx-e-f,cx+e])p(x,cy-d,f,2*d,bone);
        p(cx-e,cy-(f>>1),2*e,f,bone);
      }
      for(const x of [16,w-42]){
        p(x,cy-13,26,26,"#31595a");p(x+10,cy-9,6,18,bone);p(x+4,cy-3,18,6,bone);
      }
    }else if(b.heli){
      // towers.js provides the H and its yellow outline.
      disk(cx,cy,23,ink);disk(cx,cy,21,"#3c5251");
    }else{
      const width=Math.max(26,w-140);
      lip(cx-(width>>1),cy-18,width,36,"#29363c",steel,7);
      for(let x=cx-(width>>1)+4;x<cx+(width>>1)-24;x+=28)vent(x,cy-12,22,22);
    }
  }
  for(let x=6;x<w-6;x+=19){p(x,h-6,2,5,ink);p(x,h-6,1,4,steel);}
  g.restore();
  return c;
}
