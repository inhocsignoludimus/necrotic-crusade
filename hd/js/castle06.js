// Ravenmoor Order. Pure rendering, cached at logical pixel size.
const drawCastleWall06 = (() => {
  const active = () => EXPANDED_WORLD && window.WORLD===EXPANDED_WORLD && window.WORLD.castle;
  const roof = makeRoof, nave = drawNaves04;
  function art(g){
    const p=(x,y,w,h,color)=>{
      g.fillStyle=color;
      g.fillRect(Math.floor(x),Math.floor(y),Math.floor(w),Math.floor(h));
    };
    function stone(x,y,w,h){
      p(x,y,w,h,"#2c2b2b");
      for(let j=0;j<h;j+=5) for(let i=(j%2?-5:0);i<w;i+=10){
        const q=th(x+i,y+j,612), left=Math.max(i,0);
        const len=Math.min(w,i+9)-left;
        p(x+left,y+j,len,Math.min(4,h-j),["#635e56","#504f4b","#67635e","#595653"][Math.floor(q*4)]);
        p(x+left,y+j,len,1,"#beb59c55");
      }
      p(x,y,w,3,"#1718207f");
      p(x+w-3,y,3,h,"#1e1a2245");
      p(x,y+h-4,w,4,"#1315185f");
    }
    function teeth(x,y,w){
      p(x,y,w,4,"#353437");
      p(x,y,w,1,"#a29d89");
      for(let i=0;i<w;i+=8){
        p(x+i,y-5,6,6,"#29292c");
        p(x+i,y-5,5,5,"#726e62");
        p(x+i,y-6,6,2,"#a29d8b");
      }
    }
    function standard(x,y){
      p(x-1,y-19,2,20,"#4c3526");
      p(x,y-20,1,20,"#c49e59");
      p(x-1,y-21,3,3,"#d6b16b");
      for(let i=1;i<22;i++){
        const wave=Math.round(1.5*Math.sin(i*.35));
        const h=i>15?11-(i-15):11;
        p(x+i,y-18+wave,1,h,i%12<6?"#5e2030":"#802c3e");
        p(x+i,y-18+wave,1,1,"#d8ab6b");
        p(x+i,y-8+wave,1,1,"#ae8053");
      }
      p(x+8,y-15,2,6,"#ecd6a6");
      p(x+6,y-13,6,1,"#ecd6a6");
    }
    function tower(x,y,w){
      const m=x+w/2, top=y-w-22;
      stone(x,top,w,w+22);
      p(x,top,5,w+22,"#b2a48644");
      p(x+w-10,top,10,w+22,"#12141c55");
      for(let i=8;i<w;i+=16){
        p(x+i-2,top+13,6,15,"#928977");
        p(x+i-2,top+12,5,14,"#29272a");
        p(x+i,top+14,2,11,"#101217");
        p(x+i-3,top+27,8,2,"#a8a18c");
      }
      p(x,top+35,w,3,"#2b2a2d");
      p(x,top+35,w,1,"#918977");
      for(let i=3;i<w;i+=8) p(x+i,top+2,3,5,"#383638");
      teeth(x,top,w);
      for(let j=0;j<34;j++){
        const d=Math.floor((w/2-5)*j/33);
        const k=top-39+j;
        p(m-d,k,2*d+1,1,j%4?"#30333b":"#1a1d28");
        p(m-d,k,d,1,j%4?"#51586a":"#353542");
        p(m-d,k,2,1,"#818689");
        p(m+d/2,k,1,1,"#646c79");
      }
      standard(m,top-38);
      p(m-6,top+38,12,25,"#471923");
      p(m-5,top+38,10,23,"#772b39");
      p(m-8,top+38,16,2,"#bd945b");
      p(m-1,top+44,2,12,"#d8bd82");
      p(m-4,top+47,8,2,"#d8bd82");
    }
    return {p,stone,teeth,standard,tower};
  }
  let current, atlas;
  function bake(C){
    const c=document.createElement("canvas");
    c.width=(C.R-C.L+8)*16;
    c.height=(C.B-C.T+11)*16;
    const g=c.getContext("2d"),{p,stone,teeth,tower}=art(g);
    const X=x=>(x-C.L+4)*16,Y=y=>(y-C.T+8)*16;
    const w=(C.R-C.L+1)*16;
    for(const y of [C.T,C.B]){
      stone(X(C.L),Y(y)-20,w,36);
      teeth(X(C.L),Y(y)-20,w);
      for(let i=3;i<C.R-C.L-2;i+=4){
        const x=X(C.L+i);
        p(x,Y(y)-11,4,14,"#25232a");
        p(x,Y(y)+3,5,1,"#a69880");
        stone(x+22,Y(y)-16,9,32);
      }
    }
    for(const x of [C.L,C.R]) for(let y=C.T+1;y<C.B;y++){
      if(x===C.L && y>=C.bridgeY-1 && y<=C.bridgeY+3) continue;
      stone(X(x),Y(y),16,16);
      p(X(x),Y(y),3,16,"#8d8877");
      p(X(x)+12,Y(y),4,16,"#2c292a");
      p(X(x)+10,Y(y),5,9,"#817967");
      p(X(x)+10,Y(y),5,1,"#b6aa8e");
    }
    for(const x of [C.L-1,C.R-2]) for(const y of [C.T+3,C.B+2]) tower(X(x),Y(y),64);
    for(const y of [C.bridgeY-1,C.bridgeY+7]) tower(X(C.L-3),Y(y),48);
    return c;
  }
  drawNaves04=function(g,cx,cy,w,h){
    nave(g,cx,cy,w,h);
    const C=active();
    if(!C || cx+w<(C.L-4)*16 || cy+h<(C.T-8)*16 || cx>(C.R+4)*16 || cy>(C.B+3)*16) return;
    if(current!==C){ atlas=bake(C); current=C; }
    g.drawImage(atlas,(C.L-4)*16-cx,(C.T-8)*16-cy);
  };
  makeRoof=function(b){
    const c=roof(b), C=active();
    if(!C || b.x<C.L || b.x>C.R || b.y<C.T || b.y>C.B) return c;
    const {p,stone,teeth,standard}=art(c.getContext("2d"));
    const w=c.width,h=c.height;
    const keep=b.t==="mansion";
    for(let j=5;j<h-6;j+=5){
      const d=Math.min(j,h-j,28);
      p(4,j,w-8,5,keep?"#282931":"#302622");
      for(let x=5+(j%2)*4;x<w-12;x+=8){
        const v=th(x,j,917);
        p(x,j,7,4,keep?(v>.5?"#424554":"#393d49"):(v>.5?"#634b40":"#533f38"));
        p(x,j,7,1,"#b3a79638");
      }
      p(4,j,d,5,"#c4bcac26");
      p(w-4-d,j,d,5,"#16141d55");
    }
    p(4,h/2,w-8,5,"#181920");
    p(4,h/2,w-8,2,"#847967");
    if(keep){
      stone(4,h-24,w-8,19);
      teeth(4,h-24,w-8);
      for(const x of [10,w-42]){
        stone(x,29,32,42);
        teeth(x,29,32);
        standard(x+12,24);
        p(x+13,43,5,14,"#14161c");
      }
    }
    return c;
  };
  return (g,x,y) => {
    const C=active();
    return C && x>=C.L-3 && x<=C.R+1 && y>=C.T-1 && y<=C.B+1 &&
      (x<=C.L || x>=C.R || y<=C.T || y>=C.B ||
       ((x<C.L+3 || x>C.R-3) && (y<C.T+3 || y>C.B-3))) && mat[idx(x,y)]===6;
  };
})();
